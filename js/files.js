/* AUS Workspace — Attachments: IndexedDB storage, image compression, upload handler.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ===== INDEXEDDB FILE STORAGE =====
let fileDb = null;

function openFileDB() {
  return new Promise((resolve, reject) => {
    if (fileDb) { resolve(fileDb); return; }
    const req = indexedDB.open(fileDbName(), FILE_DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('files')) {
        const store = db.createObjectStore('files', { keyPath: 'id' });
        store.createIndex('cardId', 'cardId', { unique: false });
      }
    };
    req.onsuccess = (e) => { fileDb = e.target.result; resolve(fileDb); };
    req.onerror = (e) => { reject(e.target.error); };
  });
}

function saveFileToDB(file) {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await openFileDB();
      const tx = db.transaction('files', 'readwrite');
      const store = tx.objectStore('files');
      const req = store.put(file);
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => reject(e.target.error);
    } catch(e) { reject(e); }
  });
}

function deleteFileFromDB(fileId) {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await openFileDB();
      const tx = db.transaction('files', 'readwrite');
      const store = tx.objectStore('files');
      const req = store.delete(fileId);
      req.onsuccess = () => resolve();
      req.onerror = (e) => reject(e.target.error);
    } catch(e) { reject(e); }
  });
}

function deleteFilesByCardId(cardId) {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await openFileDB();
      const tx = db.transaction('files', 'readwrite');
      const store = tx.objectStore('files');
      const index = store.index('cardId');
      const req = index.openCursor(IDBKeyRange.only(cardId));
      req.onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          store.delete(cursor.primaryKey);
          cursor.continue();
        } else {
          resolve();
        }
      };
      req.onerror = (e) => reject(e.target.error);
    } catch(e) { reject(e); }
  });
}

function getFilesByCardId(cardId) {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await openFileDB();
      const tx = db.transaction('files', 'readonly');
      const store = tx.objectStore('files');
      const index = store.index('cardId');
      const req = index.getAll(IDBKeyRange.only(cardId));
      req.onsuccess = (e) => resolve(e.target.result || []);
      req.onerror = (e) => reject(e.target.error);
    } catch(e) { reject(e); }
  });
}

function getFileById(fileId) {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await openFileDB();
      const tx = db.transaction('files', 'readonly');
      const store = tx.objectStore('files');
      const req = store.get(fileId);
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error);
    } catch(e) { reject(e); }
  });
}

// ===== IMAGE COMPRESSION =====
function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) { resolve(file); return; }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > IMG_MAX_DIM || h > IMG_MAX_DIM) {
          const ratio = Math.min(IMG_MAX_DIM / w, IMG_MAX_DIM / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);

        const isPng = file.type === 'image/png';
        const outType = isPng ? 'image/png' : 'image/jpeg';
        const quality = isPng ? undefined : 0.82;

        canvas.toBlob((blob) => {
          if (blob) {
            const compressed = new File([blob], file.name, {
              type: outType,
              lastModified: Date.now()
            });
            resolve(compressed);
          } else {
            resolve(file);
          }
        }, outType, quality);
      };
      img.onerror = () => resolve(file);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

// ===== FILE UPLOAD HANDLER =====
async function handleFileSelect(inputId, previewId) {
  const input = document.getElementById(inputId);
  if (!input || !input.files.length) return;

  const preview = document.getElementById(previewId);
  if (!preview) return;

  for (const file of input.files) {
    if (file.size > MAX_FILE_SIZE) {
      toast(`"${file.name}" exceeds the 20 MB limit!`, 'err');
      continue;
    }

    const processed = await compressImage(file);
    const finalSize = processed.size;

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      const sizeLabel = finalSize > 1024 * 1024 ?
        (finalSize / 1024 / 1024).toFixed(1) + ' MB' :
        (finalSize / 1024).toFixed(0) + ' KB';

      preview.innerHTML += `
        <div class="file-preview-item" data-name="${esc(file.name)}" data-size="${finalSize}" data-type="${file.type}" data-dataurl="${dataUrl}">
          <div class="file-preview-icon">
            ${file.type.startsWith('image/') ? `<img src="${dataUrl}" class="file-preview-thumb">` : '📎'}
          </div>
          <div class="file-preview-info">
            <div class="file-preview-name">${esc(file.name)}</div>
            <div class="file-preview-size">${esc(sizeLabel)}</div>
          </div>
          <button class="file-preview-remove" onclick="this.parentElement.remove()" title="Remove">✕</button>
        </div>
      `;
    };
    reader.readAsDataURL(processed);
  }

  input.value = '';
}

function getPendingFiles(previewId) {
  const container = document.getElementById(previewId);
  if (!container) return [];
  const items = container.querySelectorAll('.file-preview-item:not([data-file-id])');
  return Array.from(items).map(el => ({
    name: el.dataset.name,
    size: parseInt(el.dataset.size),
    type: el.dataset.type,
    dataUrl: el.dataset.dataurl
  }));
}

function formatFileSize(value) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes >= 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  if (bytes >= 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return bytes + ' B';
}
