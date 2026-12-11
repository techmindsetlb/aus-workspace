/* AUS Workspace — Card editor modal and card deletion.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ===== EDIT CARD =====
async function editCard(boardId, cardId) {
  const board = state.boards.find(b => b.id === boardId);
  if (!board) return;
  const found = findCardInBoard(board, cardId);
  if (!found) return;
  const card = found.card;
  editingLabels = JSON.parse(JSON.stringify(card.labels || []));
  editingAssignees = (card.assignees || []).slice();
  editingComments = JSON.parse(JSON.stringify(card.comments || []));
  editingActivity = JSON.parse(JSON.stringify(card.activity || []));
  editingCover = card.cover ? JSON.parse(JSON.stringify(card.cover)) : null;
  editingLabelColor = editingLabels.length ? editingLabels[0].color : LABEL_COLORS[0];

  const tagsHTML = Object.entries(TAG_LABELS).map(([k,v]) =>
    `<button class="form-tag${card.tags?.includes(k)?' sel':''}" data-t="${k}" onclick="togTag(this)">${v}</button>`
  ).join('');

  const existingFiles = await getFilesByCardId(cardId);
  let existingFilesHTML = '';
  if (existingFiles.length > 0) {
    existingFilesHTML = existingFiles.map(f => `
      <div class="file-preview-item" data-file-id="${f.id}" data-name="${esc(f.name)}">
        <div class="file-preview-icon">
          ${f.type.startsWith('image/') ? `<img src="${f.dataUrl}" class="file-preview-thumb">` : '📎'}
        </div>
        <div class="file-preview-info">
          <div class="file-preview-name">${esc(f.name)}</div>
          <div class="file-preview-size">${esc(formatFileSize(f.size))}</div>
        </div>
        <button class="file-preview-remove" onclick="removeExistingFile('${boardId}','${cardId}','${f.id}')" title="Remove">✕</button>
      </div>
    `).join('');
  }
  const imageFiles = existingFiles.filter(f => f.type.startsWith('image/'));

  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">✏️ Edit Task</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b" id="editModal">
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-heading"></i> Title</label>
        <input class="form-i" id="editTitle" value="${esc(card.title)}">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-pen"></i> Notes</label>
        <div class="editor-toolbar" id="editToolbar">
          <button class="editor-btn" onclick="fmtCmd('bold')" title="Bold"><i class="fa-solid fa-bold"></i></button>
          <button class="editor-btn" onclick="fmtCmd('italic')" title="Italic"><i class="fa-solid fa-italic"></i></button>
          <button class="editor-btn" onclick="fmtCmd('underline')" title="Underline"><i class="fa-solid fa-underline"></i></button>
          <button class="editor-btn" onclick="fmtCmd('strikeThrough')" title="Strikethrough"><i class="fa-solid fa-strikethrough"></i></button>
          <span class="editor-sep"></span>
          <button class="editor-btn" onclick="fmtCmd('formatBlock','h3')" title="Heading"><i class="fa-solid fa-heading"></i></button>
          <button class="editor-btn" onclick="fmtCmd('formatBlock','p')" title="Paragraph"><i class="fa-solid fa-paragraph"></i></button>
          <span class="editor-sep"></span>
          <button class="editor-btn" onclick="fmtCmd('insertUnorderedList')" title="Bullet List"><i class="fa-solid fa-list-ul"></i></button>
          <button class="editor-btn" onclick="fmtCmd('insertOrderedList')" title="Numbered List"><i class="fa-solid fa-list-ol"></i></button>
          <span class="editor-sep"></span>
          <button class="editor-btn" onclick="fmtCmd('removeFormat')" title="Clear Formatting"><i class="fa-solid fa-eraser"></i></button>
        </div>
        <div class="editor-area" id="editNotes" contenteditable="true" data-placeholder="Write your notes here...">${sanitizeRichHTML(card.notes || '')}</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-tags"></i> Tags</label>
        <div class="form-tags">${tagsHTML}</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-flag"></i> Priority</label>
        <div class="form-prios">
          <button class="form-prio${card.prio==='low'?' sel low':''}" data-p="low" onclick="togPrio(this)">🟢 Low</button>
          <button class="form-prio${card.prio==='medium'?' sel medium':''}" data-p="medium" onclick="togPrio(this)">🟡 Medium</button>
          <button class="form-prio${card.prio==='high'?' sel high':''}" data-p="high" onclick="togPrio(this)">🔴 High</button>
        </div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-calendar"></i> Due Date <span style="color:var(--text-faint);font-weight:400">(optional)</span></label>
        <input class="form-i" type="date" id="editDue" value="${esc(card.due||'')}">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-list-check"></i> Checklist <span style="color:var(--text-faint);font-weight:400">(optional)</span></label>
        <div class="cl-input-wrap">
          <input class="form-i cl-input" id="editClInput" placeholder="Add an item..." onkeydown="if(event.key==='Enter')addChecklistItem('editClInput','editClList')">
          <button class="cl-add-btn" onclick="addChecklistItem('editClInput','editClList')">+</button>
        </div>
        <div class="cl-list" id="editClList"></div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-paperclip"></i> Attachments <span style="color:var(--text-faint);font-weight:400">(max 20 MB each)</span></label>
        <div class="file-upload-zone" onclick="document.getElementById('editFiles').click()" ondragover="this.classList.add('drag-over');event.preventDefault()" ondragleave="this.classList.remove('drag-over')" ondrop="event.preventDefault();this.classList.remove('drag-over');document.getElementById('editFiles').files=event.dataTransfer.files;handleFileSelect('editFiles','editFilePreview')">
          <i class="fa-solid fa-cloud-arrow-up"></i>
          <span>Click or drag files here</span>
        </div>
        <input type="file" id="editFiles" multiple style="display:none" onchange="handleFileSelect('editFiles','editFilePreview')" accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.mp4,.mp3">
        <div id="editFilePreview">${existingFilesHTML}</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-window-restore"></i> Cover</label>
        <div class="cover-colors">
          <button class="cover-color-opt${editingCover && !editingCover.color && !editingCover.fileId ? ' sel' : ''}" data-c="" onclick="removeCover()" title="No cover" style="background:var(--bg-2)"></button>
          ${LABEL_COLORS.map(c => `<button class="cover-color-opt${editingCover && editingCover.color === c ? ' sel' : ''}" data-c="${c}" style="background:${c}" onclick="selCoverColor(this)" title="Cover ${c}"></button>`).join('')}
        </div>
        ${imageFiles.length ? `<select class="form-i" id="editCoverImage" onchange="selCoverImage(this)">
          <option value="">Use an attachment image…</option>
          ${imageFiles.map(f => `<option value="${f.id}" ${editingCover && editingCover.fileId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}
        </select>` : ''}
        <div class="cover-preview" id="coverPreview" style="display:${editingCover ? 'block' : 'none'};${editingCover && editingCover.color ? `background:${editingCover.color}` : ''}">${editingCover && editingCover.fileId ? '🖼️ Image cover' : ''}</div>
      </div>
      ${(board.fields || []).length ? `
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-table-columns"></i> Custom Fields</label>
        <div class="cf-fields">
          ${board.fields.map(f => {
            const raw = (card.fieldValues || {})[f.id];
            const v = raw === undefined || raw === null ? '' : String(raw);
            if (f.type === 'dropdown') {
              return `<label class="cf-field"><span>${esc(f.name)}</span><select class="form-i" data-fid="${f.id}"><option value="">—</option>${(f.options || []).map(o => `<option value="${esc(o)}" ${v === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
            }
            const type = f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text';
            return `<label class="cf-field"><span>${esc(f.name)}</span><input class="form-i" type="${type}" data-fid="${f.id}" value="${esc(v)}"></label>`;
          }).join('')}
        </div>
      </div>` : ''}
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-tag"></i> Labels</label>
        <div class="labels-picker">
          ${LABEL_COLORS.map(c => `<button class="label-color-opt${editingLabelColor === c ? ' sel' : ''}" data-c="${c}" style="background:${c}" onclick="selLabelColor(this)" title="Pick color"></button>`).join('')}
        </div>
        <div class="labels-input-wrap">
          <input class="form-i" id="editLabelName" placeholder="Label name (e.g., Client work)" onkeydown="if(event.key==='Enter')addLabelChip()">
          <button class="cl-add-btn" onclick="addLabelChip()" title="Add label">+</button>
        </div>
        <div class="labels-list" id="editLabelsList"></div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-user"></i> Assignees</label>
        <div class="cl-input-wrap">
          ${KNOWN_USERS.length ? `
          <select class="form-i cl-input" id="editAssigneeInput" onchange="addAssignee()">
            <option value="">Assign a user…</option>
            ${KNOWN_USERS.filter(n => !(card.assignees || []).includes(n)).map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}
          </select>` : `
          <input class="form-i cl-input" id="editAssigneeInput" placeholder="Add a person…" onkeydown="if(event.key==='Enter')addAssignee()">`}
          <button class="cl-add-btn" onclick="addAssignee()">+</button>
        </div>
        <div class="assignees-list" id="editAssigneesList"></div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-comment"></i> Comments &amp; Activity</label>
        <div class="comments-list" id="editCommentsList"></div>
        <div class="cl-input-wrap">
          <input class="form-i cl-input" id="editCommentInput" placeholder="Write a comment…" onkeydown="if(event.key==='Enter')addComment()">
          <button class="cl-add-btn" onclick="addComment()">+</button>
        </div>
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-ghost" onclick="archiveCard('${boardId}','${cardId}');closeModal()"><i class="fa-solid fa-box-archive"></i> Archive</button>
      <button class="btn btn-accent" onclick="saveEdit('${boardId}','${cardId}')">💾 Save</button>
    </div>
  `);
  renderChecklistItems(card.checklist || [], 'editClList');
  renderLabelsList('editLabelsList');
  renderAssigneesList('editAssigneesList');
  renderCommentsList('editCommentsList');
}

// Read-only card view for viewers — shows everything, edits nothing.
async function viewCard(boardId, cardId) {
  const board = state.boards.find(b => b.id === boardId);
  if (!board) return;
  const found = findCardInBoard(board, cardId);
  if (!found) return;
  const card = found.card;
  editingComments = JSON.parse(JSON.stringify(card.comments || []));
  editingActivity = JSON.parse(JSON.stringify(card.activity || []));
  const tags = (card.tags || []).map(t => `<span class="card-tag ${t}">${TAG_LABELS[t] || t}</span>`).join('');
  const labels = (card.labels || []).length ? `<div class="form-g"><label class="form-l">Labels</label><div class="card-labels">${(card.labels || []).map(l => `<span class="card-label" style="background:${l.color}22;color:${l.color};border-color:${l.color}66">${esc(l.name)}</span>`).join('')}</div></div>` : '';
  const assignees = (card.assignees || []).length ? `<div class="form-g"><label class="form-l">Assignees</label><div class="card-assignees">${(card.assignees || []).map(n => `<span class="assignee-avatar" style="background:${avatarColor(n)}" title="${esc(n)}">${esc(avatarInitial(n))}</span>`).join('')}</div></div>` : '';
  const prio = card.prio === 'high' ? '🔴 High' : card.prio === 'medium' ? '🟡 Medium' : card.prio === 'low' ? '🟢 Low' : '';
  const due = card.due ? `<span class="card-due">📅 ${esc(card.due)}</span>` : '';
  const meta = (prio || due || tags) ? `<div class="form-g"><label class="form-l">Details</label><div class="card-meta">${prio ? `<span class="card-priority">${prio}</span>` : ''}${due}${tags}</div></div>` : '';
  const checklist = (card.checklist || []).length ? (() => {
    const d = card.checklist.filter(i => i.done).length;
    return `<div class="form-g"><label class="form-l">Checklist · ${d}/${card.checklist.length}</label><div class="cl-list">${card.checklist.map(i => `<div class="cl-item${i.done ? ' done' : ''}"><div class="cl-check${i.done ? ' done' : ''}"></div><span class="cl-text">${esc(i.text)}</span></div>`).join('')}</div></div>`;
  })() : '';
  const cf = (board.fields || []).length ? (() => {
    const chips = board.fields.map(f => {
      const v = (card.fieldValues || {})[f.id];
      return (v === undefined || v === null || v === '') ? '' : `<span class="cf-chip" title="${esc(f.name)}">${esc(f.name)}: ${esc(v)}</span>`;
    }).filter(Boolean).join('');
    return chips ? `<div class="form-g"><label class="form-l">Custom Fields</label><div class="card-cf">${chips}</div></div>` : '';
  })() : '';
  const files = (card.files || []).length ? `<div class="form-g"><label class="form-l">Attachments</label><button class="btn btn-ghost btn-sm" onclick="viewCardFiles('${boardId}','${cardId}')"><i class="fa-solid fa-paperclip"></i> ${card.files.length} file${card.files.length > 1 ? 's' : ''}</button></div>` : '';
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">📋 ${esc(card.title)}</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      ${card.notes ? `<div class="form-g"><label class="form-l">Notes</label><div class="card-notes-preview">${sanitizeRichHTML(card.notes)}</div></div>` : ''}
      ${meta}${labels}${assignees}${checklist}${cf}${files}
      <div class="form-g">
        <label class="form-l">Comments &amp; Activity</label>
        <div class="comments-list" id="viewCommentsList"></div>
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Close</button>
    </div>
  `);
  renderCommentsList('viewCommentsList');
  document.querySelectorAll('#viewCommentsList .comment-del').forEach(b => b.remove());
}

async function viewCardFiles(boardId, cardId) {
  const files = await getFilesByCardId(cardId);
  if (!files.length) return;

  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">📎 Attachments</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      ${files.map(f => `
        <div class="file-viewer-item">
          <div class="file-viewer-icon" onclick="${f.type.startsWith('image/') ? `openFileViewer('${f.id}')` : `viewFile('${f.id}')`}">
            ${f.type.startsWith('image/') ? `<img src="${f.dataUrl}" class="file-viewer-thumb">` : `<span class="file-viewer-fallback">📎</span>`}
          </div>
          <div class="file-viewer-info">
            <div class="file-viewer-name" onclick="${f.type.startsWith('image/') ? `openFileViewer('${f.id}')` : `viewFile('${f.id}')`}">${esc(f.name)}</div>
            <div class="file-viewer-size">${esc(formatFileSize(f.size))}</div>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="downloadFile('${f.id}')" title="Download">
            <i class="fa-solid fa-download"></i>
          </button>
          <button class="btn btn-accent btn-sm" onclick="${f.type.startsWith('image/') ? `openFileViewer('${f.id}')` : `viewFile('${f.id}')`}">
            <i class="fa-solid fa-eye"></i>
          </button>
        </div>
      `).join('')}
    </div>
  `);
}

async function downloadFile(fileId) {
  const file = await getFileById(fileId);
  if (!file) return;
  const a = document.createElement('a');
  a.href = file.dataUrl;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function viewFile(fileId) {
  const file = await getFileById(fileId);
  if (!file) return;
  const win = window.open();
  if (win) {
    win.document.write(`<style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#0a0a10;font-family:'Space Grotesk',sans-serif;color:#f4f4f2}img,video,embed{max-width:100%;max-height:100vh;box-shadow:0 4px 24px rgba(0,0,0,0.5);border-radius:8px}iframe{width:100vw;height:100vh;border:none}.fallback{color:#f4f4f2;text-align:center}.fallback h2{margin-bottom:8px}.fallback a{color:#25c19b;font-size:14px}</style>`);
    if (file.type.startsWith('image/')) {
      win.document.write(`<img src="${file.dataUrl}" alt="${esc(file.name)}">`);
    } else if (file.type.startsWith('video/')) {
      win.document.write(`<video src="${file.dataUrl}" controls autoplay style="max-width:100%;max-height:100vh"></video>`);
    } else if (file.type === 'application/pdf') {
      win.document.write(`<iframe src="${file.dataUrl}"></iframe>`);
    } else {
      win.document.write(`<div class="fallback"><h2>📎 ${esc(file.name)}</h2><p>${esc(formatFileSize(file.size))}</p><a href="${file.dataUrl}" download="${esc(file.name)}">⬇️ Click to Download</a></div>`);
    }
    win.document.title = file.name;
  } else {
    downloadFile(fileId);
  }
}

async function openFileViewer(fileId) {
  const file = await getFileById(fileId);
  if (!file || !file.type.startsWith('image/')) return;
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">🖼️ ${esc(file.name)}</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b" style="text-align:center">
      <img src="${file.dataUrl}" style="max-width:100%;max-height:60vh;border-radius:var(--radius-sm);box-shadow:var(--shadow-md)">
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Close</button>
      <button class="btn btn-accent" onclick="downloadFile('${fileId}');closeModal()"><i class="fa-solid fa-download"></i> Download</button>
    </div>
  `);
}

function removeExistingFile(boardId, cardId, fileId) {
  deleteFileFromDB(fileId);
  deleteFileRemote(fileId, boardId);
  const board = state.boards.find(b => b.id === boardId);
  if (board) {
    const found = findCardInBoard(board, cardId);
    if (found) {
      const card = found.card;
      card.files = (card.files || []).filter(f => f.id !== fileId);
      card.fileCount = card.files.length;
      if (card.cover && card.cover.fileId === fileId) card.cover = null;
      save(); // persist + sync the metadata change immediately
    }
  }
  const el = document.querySelector(`.file-preview-item[data-file-id="${fileId}"]`);
  if (el) el.remove();
}

async function saveEdit(boardId, cardId) {
  if (boardRoles[boardId] === 'viewer') { toast('🔒 This board is view-only for you', 'err'); return; }
  const board = state.boards.find(b => b.id === boardId);
  if (!board) return;
  const found = findCardInBoard(board, cardId);
  if (!found) return;
  const card = found.card;
  const title = document.getElementById('editTitle').value.trim();
  if (!title) { toast('Title cannot be empty!', 'err'); return; }
  const old = {
    title: card.title, notes: card.notes, prio: card.prio, due: card.due,
    tags: (card.tags || []).join(','), checklist: JSON.stringify(card.checklist || []),
    labels: JSON.stringify(card.labels || []), assignees: JSON.stringify(card.assignees || []),
    fields: JSON.stringify(card.fieldValues || {}), cover: JSON.stringify(card.cover || null),
    files: (card.files || []).length
  };
  card.title = title;
  const notesEl = document.getElementById('editNotes');
  card.notes = notesEl ? sanitizeRichHTML(notesEl.innerHTML.trim()) : '';
  card.desc = card.notes ? richTextSummary(card.notes) : '';
  card.tags = [...document.querySelectorAll('#editModal .form-tag.sel')].map(el => el.dataset.t);
  card.prio = document.querySelector('.form-prio.sel')?.dataset.p || 'medium';
  card.due = document.getElementById('editDue').value || null;
  card.checklist = collectChecklist('editClList');
  card.labels = editingLabels;
  card.assignees = editingAssignees;
  card.comments = editingComments;
  card.activity = editingActivity;
  const fieldValues = {};
  document.querySelectorAll('#editModal [data-fid]').forEach(el => {
    const v = el.value.trim();
    if (v !== '') fieldValues[el.dataset.fid] = v;
  });
  card.fieldValues = fieldValues;
  card.cover = editingCover && (editingCover.color || editingCover.fileId) ? editingCover : null;

  // Save new pending files to IndexedDB, then push them to Cloudflare before state
  const pendingFiles = getPendingFiles('editFilePreview');
  const fileRecords = [];
  for (const f of pendingFiles) {
    const fileRecord = {
      id: uid(),
      cardId: cardId,
      name: f.name,
      size: f.size,
      type: f.type,
      dataUrl: f.dataUrl
    };
    fileRecords.push(fileRecord);
    try {
      await saveFileToDB(fileRecord);
    } catch(e) {
      console.error('Failed to save file:', e);
    }
  }
  await Promise.all(fileRecords.map(r => pushFileToRemote(r, board.id)));

  // Rebuild file metadata from IndexedDB (source of truth)
  const existingFiles = await getFilesByCardId(cardId);
  card.files = existingFiles.map(f => ({ id: f.id, name: f.name, size: f.size, type: f.type }));
  card.fileCount = card.files.length;

  // Log which fields actually changed (Trello-style edit history)
  const changes = [];
  if (old.title !== card.title) changes.push('title');
  if (old.notes !== card.notes) changes.push('description');
  if (old.prio !== card.prio) changes.push('priority');
  if (old.due !== card.due) changes.push('due date');
  if (old.tags !== (card.tags || []).join(',')) changes.push('tags');
  if (old.checklist !== JSON.stringify(card.checklist || [])) changes.push('checklist');
  if (old.labels !== JSON.stringify(card.labels || [])) changes.push('labels');
  if (old.assignees !== JSON.stringify(card.assignees || [])) changes.push('assignees');
  if (old.fields !== JSON.stringify(fieldValues)) changes.push('custom fields');
  if (old.cover !== JSON.stringify(card.cover || null)) changes.push('cover');
  if (old.files !== (card.files || []).length) changes.push('attachments');
  if (changes.length) logActivity(card, 'Edited: ' + changes.join(', '));

  if (old.assignees !== JSON.stringify(card.assignees || [])) notifyEvent('assign', board, card);
  if (old.due !== card.due && settings.calendarSync) syncCalendarEvent(board, card);

  save();
  closeModal();
  renderMain();
  toast('✨ Task updated!', 'ok');
}

// ===== DELETE CARD =====
function delCard(boardId, cardId) {
  if (boardRoles[boardId] === 'viewer') { toast('🔒 This board is view-only for you', 'err'); return; }
  const board = state.boards.find(b => b.id === boardId);
  if (!board) return;
  const found = findCardInBoard(board, cardId);
  if (!found) return;
  const card = found.card;
  confirm('🗑️', 'Delete this task?', `"${esc(card.title)}" will be removed forever.`, async () => {
    // Delete associated files from IndexedDB + Cloudflare
    try {
      await deleteFilesByCardId(cardId);
    } catch(e) {}
    (card.files || []).forEach(f => deleteFileRemote(f.id, boardId));
    removeCalendarEvent(board, card);
    found.list.cards = found.list.cards.filter(c => c.id !== cardId);
    save();
    closeModal();
    renderMain();
    toast('Task deleted');
  });
}
