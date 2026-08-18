/* =============================================================
   AUS WORKSPACE (TRELLO-STYLE) - Personal Dev Task Manager
   Features: Trello-style boards with lists, Calendar, Focus Timer, Accounts + sharing
   Design DNA: abbassmokashar.github.io/website
   Note: this is a separate test copy - storage keys are prefixed
   with '-trello' so it never touches the original app's data.
   ============================================================= */

// ===== DATA =====
const DATA = {
  boards: [
    { id: 'aiaas', title: 'AIAAS · American Institute of Applied Sciences', icon: '🎓', color: 'blue', bg: 'ocean',
      lists: [
        { id: 'aib1', title: 'Backlog', cards: [
          { id: 'ai1', title: 'Refresh program pages with new course data', desc: 'Update BSc/MSc program details from the registrar spreadsheet', prio: 'medium', tags: ['dev'], due: null },
          { id: 'ai2', title: 'Add multilingual switcher EN / FR / DE', desc: 'Language toggle across the WordPress site', prio: 'medium', tags: ['dev'], due: null },
          { id: 'ai3', title: 'Improve admissions form UX & validation', desc: 'Reduce drop-off on the apply form — clearer steps + inline errors', prio: 'high', tags: ['dev', 'client'], due: '2026-09-05' },
          { id: 'ai4', title: 'Collect 3 new student testimonials', desc: 'Interview alumni for the testimonial carousel', prio: 'medium', tags: ['content'], due: null },
          { id: 'ai5', title: 'Build open-days landing page', desc: 'Hero, program cards + registration form for the autumn open days', prio: 'high', tags: ['design', 'dev'], due: '2026-09-20' }
        ] },
        { id: 'aib2', title: 'To Do', cards: [
          { id: 'ai6', title: 'Update faculty directory', desc: 'Add 4 new professors + photos', prio: 'medium', tags: ['content'], due: '2026-08-22' },
          { id: 'ai7', title: 'Publish research highlights post', desc: 'Write-up of the applied research showcase', prio: 'low', tags: ['content'], due: null },
          { id: 'ai8', title: 'Fix broken links in accreditation section', desc: 'Crawl + repair the accreditation pages', prio: 'medium', tags: ['dev'], due: null }
        ] },
        { id: 'aib3', title: 'In Progress', cards: [
          { id: 'ai9', title: 'Redesign program finder (Framer)', desc: 'Interactive finder by field of study + campus', prio: 'high', tags: ['design', 'dev'], due: '2026-08-28',
            labels: [{ name: 'Design', color: '#B388FF' }, { name: 'Website', color: '#3176F4' }],
            assignees: ['Sara'],
            activity: [
              { id: 'aia1', text: 'Created in "Backlog"', at: 1786406400000 },
              { id: 'aia2', text: 'Moved from "To Do" to "In Progress"', at: 1786492800000 },
              { id: 'aia3', text: 'Edited: title, labels, assignees', at: 1786665600000 }
            ] },
          { id: 'ai10', title: 'Set up event booking for open days', desc: 'Calendar + registration flow on the events page', prio: 'high', tags: ['dev'], due: '2026-08-30' }
        ] },
        { id: 'aib4', title: 'Review', cards: [
          { id: 'ai11', title: 'New site hero + brand refresh', desc: 'Modern hero with the new institute branding', prio: 'medium', tags: ['design'], due: null,
            labels: [{ name: 'Design', color: '#B388FF' }],
            assignees: ['Marc'],
            comments: [{ id: 'aic1', text: 'Looks strong — ready to push live after the Dean approves.', at: 1786924800000 }],
            activity: [
              { id: 'aia4', text: 'Created in "To Do"', at: 1786406400000 },
              { id: 'aia5', text: 'Moved from "To Do" to "Review"', at: 1786665600000 },
              { id: 'aia6', text: 'Edited: labels, assignees', at: 1786838400000 },
              { id: 'aia7', text: 'Added a comment', at: 1786924800000 }
            ] },
          { id: 'ai12', title: 'Accreditation news page draft', desc: 'First draft for the newsroom', prio: 'low', tags: ['content'], due: null }
        ] },
        { id: 'aib5', title: 'Done', cards: [
          { id: 'ai13', title: 'Launch events calendar', desc: 'Public events calendar on the site', prio: 'medium', tags: ['dev'], due: null, done: true },
          { id: 'ai14', title: 'Analytics + cookie consent rollout', desc: 'GA4 + consent banner for EU compliance', prio: 'high', tags: ['dev'], due: null, done: true },
          { id: 'ai15', title: 'Migrate site to new hosting', desc: 'Moved to faster EU hosting with SSL', prio: 'high', tags: ['dev'], due: null, done: true }
        ] }
      ] },
    { id: 'cp', title: 'Client Projects', icon: '💼', color: 'mint',
      cards: [
        { id: 'c1', title: 'Finish e-commerce build — Shopify', desc: 'Product pages, checkout flow, payment gateway setup', prio: 'high', tags: ['dev', 'client'], done: false, due: '2026-08-15' },
        { id: 'c2', title: 'Framer landing page for SaaS client', desc: 'Hero, pricing section, conversion-focused copy', prio: 'medium', tags: ['design', 'client'], done: false, due: '2026-08-18' },
        { id: 'c3', title: 'WordPress speed optimization', desc: 'Image compression, caching, Core Web Vitals targets', prio: 'high', tags: ['dev'], done: false, due: '2026-08-13' },
        { id: 'c4', title: 'Fix mobile nav on client site', desc: 'Hamburger menu + smooth scroll issues', prio: 'low', tags: ['dev'], done: false, due: null },
        { id: 'c5', title: 'Set up client staging environment', desc: 'Subdomain + DB clone for testing', prio: 'low', tags: ['dev'], done: false, due: null }
      ] },
    { id: 'sa', title: 'SaaS Products', icon: '🚀', color: 'teal',
      cards: [
        { id: 'c6', title: 'Cafe/POS — delivery orders module', desc: 'Online ordering integration for the POS system', prio: 'high', tags: ['dev'], done: false, due: '2026-08-20' },
        { id: 'c7', title: 'Clinic system — appointment reminders', desc: 'WhatsApp/SMS reminders for bookings', prio: 'medium', tags: ['dev'], done: false, due: '2026-08-25' },
        { id: 'c8', title: 'Update pricing page', desc: 'New plan tiers + FAQ section', prio: 'medium', tags: ['content', 'design'], done: false, due: '2026-08-14' },
        { id: 'c9', title: 'User dashboard analytics', desc: 'Revenue + usage charts for admins', prio: 'low', tags: ['dev', 'idea'], done: false, due: null }
      ] },
    { id: 'mw', title: 'Maintenance', icon: '🛠️', color: 'warm',
      cards: [
        { id: 'c10', title: 'Monthly plugin updates', desc: 'All WordPress client sites', prio: 'high', tags: ['dev', 'urgent'], done: false, due: '2026-08-12' },
        { id: 'c11', title: 'Security hardening check', desc: '2FA, login attempts, malware scan', prio: 'medium', tags: ['dev'], done: false, due: '2026-08-17' },
        { id: 'c12', title: 'Uptime report review', desc: 'Check monitoring dashboards for all clients', prio: 'low', tags: ['meeting'], done: false, due: null },
        { id: 'c13', title: 'Backup verification', desc: 'Test restore on staging for 2 clients', prio: 'low', tags: ['dev'], done: false, due: null }
      ] },
    { id: 'lp', title: 'Leads & Pitches', icon: '📈', color: 'blue',
      cards: [
        { id: 'c14', title: 'Follow up — cafe website inquiry', desc: 'Sent quote Monday, follow up today', prio: 'high', tags: ['client', 'meeting'], done: false, due: '2026-08-12' },
        { id: 'c15', title: 'Send proposal — clinic management', desc: 'LMS + booking system package', prio: 'medium', tags: ['client'], done: false, due: '2026-08-14' },
        { id: 'c16', title: 'Book discovery call', desc: 'UAE e-commerce lead — Thursday', prio: 'high', tags: ['meeting'], done: false, due: '2026-08-13' },
        { id: 'c17', title: 'Prepare case study', desc: 'Dental clinic — before/after metrics', prio: 'low', tags: ['content'], done: false, due: null }
      ] },
    { id: 'il', title: 'Ideas & Learning', icon: '💡', color: 'purple',
      cards: [
        { id: 'c18', title: 'Try new AI dev tool', desc: 'Evaluate for client workflow', prio: 'medium', tags: ['idea'], done: false, due: null },
        { id: 'c19', title: 'Side project — portfolio v2', desc: 'New sections + SaaS showcase', prio: 'medium', tags: ['design', 'idea'], done: false, due: '2026-09-01' },
        { id: 'c20', title: 'Learn WebGL basics', desc: 'For interactive product demos', prio: 'low', tags: ['idea'], done: false, due: null }
      ] },
    { id: 'pe', title: 'Personal', icon: '🏠', color: 'green',
      cards: [
        { id: 'c21', title: 'Gym — push day', desc: 'Evening session', prio: 'medium', tags: ['personal'], done: false, due: '2026-08-11' },
        { id: 'c22', title: 'Call family', desc: 'Weekly catch-up', prio: 'low', tags: ['personal'], done: false, due: null },
        { id: 'c23', title: 'Grocery run', desc: 'Stock up for the week', prio: 'low', tags: ['personal'], done: false, due: null }
      ] }
  ],
  // SaaS license tracking: one entry per client+product license.
  // hwId = the hardware ID the client sends once, used to activate the license.
  licenses: [
    { id: 'lc1', client: 'Cafe Beirut', product: 'Cafe/POS', key: 'CB-POS-2026-8F3K', hwId: 'HW-A1B2C3D4', start: '2026-01-15', expires: '2026-08-20', notes: 'Annual plan — renewal due' },
    { id: 'lc2', client: 'Dr. Haddad Clinic', product: 'Clinic Manager', key: 'CM-DH-2026-9Q2X', hwId: 'HW-E5F6G7H8', start: '2026-07-01', expires: '2026-09-01', notes: 'Monthly billing' },
    { id: 'lc3', client: 'Online Store Co.', product: 'POS + Delivery', key: 'OS-POS-2026-7V1T', hwId: 'HW-I9J0K1L2', start: '2026-03-01', expires: '2027-03-01', notes: '' }
  ]
};

const TAG_LABELS = { dev: '💻 Dev', client: '🤝 Client', design: '🎨 Design', content: '📝 Content', meeting: '📅 Meeting', urgent: '⚡ Urgent', idea: '💡 Idea', personal: '🏠 Personal' };
const COLORS = ['mint','teal','blue','cyan','warm','coral','purple','green'];
const COLOR_HEX = { mint:'#25C19B', teal:'#8EF5D4', blue:'#3176F4', cyan:'#4DD0E1', warm:'#FFD166', coral:'#FF8A80', purple:'#B388FF', green:'#69F0AE' };
const LABEL_COLORS = ['#25C19B', '#3176F4', '#B388FF', '#FF8A80', '#FFD166', '#4DD0E1', '#FF7A00', '#8B9BB4', '#69F0AE', '#FF5C8A'];
const AVATAR_COLORS = ['#25C19B', '#3176F4', '#B388FF', '#FF8A80', '#FFD166', '#4DD0E1', '#69F0AE', '#FF9E80'];

// Per-board backgrounds (Trello-style). Dark gradients that keep the dark UI readable.
const BOARD_BGS = {
  default: '',
  mint: 'linear-gradient(160deg,#0e2a20 0%,#08130f 55%,#12241c 100%)',
  ocean: 'linear-gradient(160deg,#0d2440 0%,#081120 55%,#10233c 100%)',
  purple: 'linear-gradient(160deg,#251540 0%,#0f0a1c 55%,#1e1233 100%)',
  sunset: 'linear-gradient(160deg,#3a2210 0%,#160f08 55%,#2f1b0d 100%)',
  coral: 'linear-gradient(160deg,#3a1620 0%,#160a0d 55%,#2e1117 100%)',
  forest: 'linear-gradient(160deg,#14301c 0%,#0a140c 55%,#112a17 100%)',
  slate: 'linear-gradient(160deg,#232b3d 0%,#10141c 55%,#1c2333 100%)',
  gold: 'linear-gradient(160deg,#3a2e0e 0%,#171207 55%,#2e2410 100%)'
};
const BG_LABELS = { default: 'Default', mint: 'Mint', ocean: 'Ocean', purple: 'Purple', sunset: 'Sunset', coral: 'Coral', forest: 'Forest', slate: 'Slate', gold: 'Gold' };

const STORAGE_KEY = 'abbass-workspace-trello';
const SETTINGS_KEY = 'abbass-settings-trello';
const SESSIONS_KEY = 'abbass-sessions-trello';

// The only account that receives the preloaded AIAAS company board.
// Every other account starts empty and sees only boards shared with them.
// Change this if your own username differs from 'abbass'.
const AIAAS_OWNER = 'abbass';
const FILE_DB_NAME = 'abbass-files-trello';
const FILE_DB_VERSION = 1;
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const IMG_MAX_DIM = 1920; // max image dimension for compression

// ===== INDEXEDDB FILE STORAGE =====
let fileDb = null;

function openFileDB() {
  return new Promise((resolve, reject) => {
    if (fileDb) { resolve(fileDb); return; }
    const req = indexedDB.open(FILE_DB_NAME, FILE_DB_VERSION);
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
      toast(`"${file.name}" exceeds 50MB limit!`, 'err');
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

function formatFileSize(bytes) {
  if (bytes >= 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  if (bytes >= 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return bytes + ' B';
}

// ===== THEMES =====
const THEMES = {
  midnight: { name: 'Midnight', emoji: '🌑', icon: '🚀',
    swatches: ['#060609','#25C19B','#8EF5D4','#F4F4F2'] },
  terminal: { name: 'Terminal', emoji: '⌨️', icon: '⚡',
    swatches: ['#000000','#3DFF8A','#B6FFD9','#0A0A0A'] },
  ocean: { name: 'Deep Ocean', emoji: '🌊', icon: '🌊',
    swatches: ['#050B1A','#3176F4','#4DD0E1','#F4F4F2'] },
  slate: { name: 'Light Slate', emoji: '☀️', icon: '☀️',
    swatches: ['#F4F6F8','#0D7A63','#25C19B','#101820'] }
};

// ===== MOTIVATIONAL QUOTES =====
const MOTIVATIONS = [
  "Ship it. One task at a time 🚀",
  "Commit to the task — push it live ✅",
  "Stay in the flow state 🧠",
  "Debug your day, fix the blockers 🐛",
  "Clean focus, clean code ✨",
  "One more task, then deploy 🚀",
  "Deep work > deep scrolling 📵",
  "Build momentum, ship value ⚡",
  "Your stack is ready — you just focus 🛠️",
  "Block out noise, write output ✍️",
  "Consistency beats intensity 📈",
  "Every session ships a feature ⚙️",
  "You're the architect of your day 🏗️",
  "Zero distractions. Full throttle. 🔥",
  "Focus is the ultimate framework 💪"
];

// ===== SETTINGS =====
let settings = loadSettings();

function loadSettings() {
  try {
    const s = localStorage.getItem(SETTINGS_KEY);
    if (s) { const p = JSON.parse(s); if (p.theme) return p; }
  } catch(e) {}
  return { theme: 'midnight', logoStyle: 'emoji-name', quote: 'ship it — one task at a time 🚀', syncEnabled: true, syncUrl: 'https://abbass-workspace-accounts.techmindset-leb.workers.dev', reminders: true, calendarSync: false };
}

function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch(e) {}
  bumpWorkspaceSync();
}

// Mark the per-user cloud data (settings / focus sessions) as changed so it syncs.
function bumpWorkspaceSync() {
  try {
    const m = boardMeta();
    const now = Date.now();
    if (!m.workspace || m.workspace < now) m.workspace = now;
    saveBoardMeta(m);
  } catch(e) {}
  scheduleSync();
}

function applyTheme(themeId) {
  document.documentElement.setAttribute('data-theme', themeId);
  settings.theme = themeId;
  saveSettings();
  renderSidebarHeader();
}

// ===== STATE =====
let state = loadState();
let activeBoardId = state.boards[0]?.id || null;
let currentView = 'tasks';
let confirmCb = null;
let focusHandler = null;

// ===== BOARD ROLES (per-board: 'owner' | 'editor' | 'viewer') =====
// boardId -> role, populated from the server on sync. Boards never seen on the
// server (local / offline) are treated as owned, so fully editable.
let boardRoles = {};
function setBoardRole(boardId, role) { if (role) boardRoles[boardId] = role; }
function activeBoardRole() {
  const b = state.boards.find(x => x.id === activeBoardId);
  return b ? (boardRoles[b.id] || 'owner') : 'owner';
}
function isViewer() { return activeBoardRole() === 'viewer'; }
function requireEdit() {
  if (isViewer()) { toast('🔒 This board is view-only for you', 'err'); return false; }
  return true;
}

// Registered usernames from the server — used to restrict card assignees to real accounts.
let KNOWN_USERS = [];
async function refreshUsers() {
  if (!SYNC.enabled) return;
  try {
    const res = await fetch(SYNC.url + '/api/users', { headers: authHeaders() });
    if (res.ok) { const j = await res.json(); KNOWN_USERS = Array.isArray(j.users) ? j.users : []; }
  } catch (e) { /* offline — keep last known list */ }
}

// ===== FOCUS TIMER STATE =====
let timerState = {
  duration: 25 * 60,
  remaining: 25 * 60,
  total: 25 * 60,
  running: false,
  paused: false,
  interval: null,
  growth: 0,
  completed: false,
  selectedDuration: 25 * 60,
  showingCustom: false,
  customMinutes: 10,
  customActive: false,
  launchedAt: null,
  launchAnim: null
};

// ===== CALENDAR STATE =====
let calendarState = {
  year: new Date().getFullYear(),
  month: new Date().getMonth(),
  selectedDate: null
};

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function loadState() {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (s) { const p = JSON.parse(s); if (p?.boards?.length) { if (!Array.isArray(p.licenses)) p.licenses = []; p.boards = migrateBoards(p.boards); return p; } }
  } catch(e) {}
  // Fresh accounts start EMPTY — no demo boards. You only see boards you own
  // or that were shared with you (the AIAAS board seeds for the owner account).
  return { boards: [], licenses: [] };
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
  try {
    const m = boardMeta();
    const now = Date.now();
    state.boards.forEach(b => { if (!m[b.id] || m[b.id] < now) m[b.id] = now; });
    if (!m.workspace || m.workspace < now) m.workspace = now;
    saveBoardMeta(m);
  } catch(e) {}
  scheduleSync();
}

// Preload the AIAAS company board once for the owner account only — so it
// appears even if this test copy already has saved data, without ever
// re-adding it if the owner deletes it. Other accounts never get it.
function seedAIAASBoard() {
  try {
    const me = String(AUTH.username || '').toLowerCase();
    if (me !== AIAAS_OWNER) return;
    const flag = 'abbass-aiaas-seeded-' + me;
    if (localStorage.getItem(flag)) return;
    if (state.boards.some(b => b.id === 'aiaas')) { localStorage.setItem(flag, '1'); return; }
    const src = DATA.boards.find(b => b.id === 'aiaas');
    if (!src) return;
    state.boards.unshift(JSON.parse(JSON.stringify(src)));
    localStorage.setItem(flag, '1');
    save();
  } catch(e) {}
}

function loadSessions() {
  try {
    const s = localStorage.getItem(SESSIONS_KEY);
    if (s) { const p = JSON.parse(s); if (Array.isArray(p)) return p; }
  } catch(e) {}
  return [];
}

function saveSessions(sessions) {
  try { localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions)); } catch(e) {}
  bumpWorkspaceSync();
}function uid() { return '_' + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function esc(t) { if(!t)return ''; const d=document.createElement('div'); d.textContent=t; return d.innerHTML; }

// ===== TRELLO-STYLE LISTS HELPERS =====
// A board is now made of lists (columns); each list has its own cards array.
function listIsDone(title) { return /^(done|completed|complete|finished)$/i.test(String(title || '').trim()); }
function boardCardCount(b) { return (b.lists || []).reduce((n, l) => n + (l.cards || []).length, 0); }
function boardAllCards(b) { const out = []; (b.lists || []).forEach(l => (l.cards || []).forEach(c => out.push({ card: c, list: l }))); return out; }
function findCardInBoard(board, cardId) { for (const list of (board.lists || [])) { const c = (list.cards || []).find(x => x.id === cardId); if (c) return { card: c, list }; } return null; }
function cardIsDone(card, list) { return !!(card && card.done) || listIsDone(list && list.title); }
function matchesQuery(c, q) {
  return c.title.toLowerCase().includes(q) ||
    (c.desc || '').toLowerCase().includes(q) ||
    (c.tags || []).some(t => t.toLowerCase().includes(q));
}
function ensureLists(board) {
  if (!Array.isArray(board.lists) || board.lists.length === 0) {
    const cards = Array.isArray(board.cards) ? board.cards : [];
    board.lists = [{ id: uid(), title: 'Backlog', cards }];
  } else {
    board.lists.forEach(l => { if (!Array.isArray(l.cards)) l.cards = []; });
  }
  delete board.cards;
  return board;
}
function migrateBoards(boards) { return (boards || []).map(ensureLists); }

// ===== AVATARS (assignees) =====
function avatarColor(name) { let h = 0; for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return AVATAR_COLORS[h % AVATAR_COLORS.length]; }
function avatarInitial(name) { return String(name || '?').trim().charAt(0).toUpperCase(); }

// ===== CARD LABELS / ASSIGNEES / COMMENTS / ACTIVITY (modal editing state) =====
let editingLabels = [];
let editingLabelColor = LABEL_COLORS[0];
let editingAssignees = [];
let editingComments = [];
let editingActivity = [];

// ===== ACTIVITY LOG =====
// Records every card move/edit automatically, Trello-style.
function logActivity(card, text) {
  if (!card) return;
  if (!Array.isArray(card.activity)) card.activity = [];
  card.activity.push({ id: uid(), text, at: Date.now() });
  if (card.activity.length > 100) card.activity = card.activity.slice(-100);
}

// ===== INTEGRATIONS (Slack/Discord/Teams + email via the worker relay) =====
function notifyEvent(type, board, card, extra) {
  if (!SYNC.enabled || !SYNC.url || !board) return;
  const payload = {
    boardId: board.id,
    type,
    cardTitle: card && card.title ? card.title : '',
    boardTitle: board.title || '',
    text: (extra && extra.text) || '',
  };
  fetch(SYNC.url + '/api/event', { method: 'POST', headers: authHeaders(), body: JSON.stringify(payload) }).catch(() => {});
}

// Push a card's due date to the connected Google Calendar (per user).
async function syncCalendarEvent(board, card) {
  if (!SYNC.enabled || !SYNC.url || !settings.calendarSync) return;
  const username = AUTH.username;
  const gcal = card.gcal || {};
  const eventId = gcal[username] || '';
  try {
    const res = await fetch(SYNC.url + '/api/calendar/upsert', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ boardId: board.id, cardId: card.id, title: card.title, due: card.due || '', eventId })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return;
    if (j.removed) { if (gcal[username]) delete gcal[username]; }
    else if (j.eventId) gcal[username] = j.eventId;
    card.gcal = gcal;
    save();
  } catch (e) {}
}

async function removeCalendarEvent(board, card) {
  if (!SYNC.enabled || !SYNC.url || !settings.calendarSync) return;
  const username = AUTH.username;
  const eventId = (card.gcal || {})[username] || '';
  if (!eventId) return;
  try {
    await fetch(SYNC.url + '/api/calendar/upsert', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ boardId: board.id, cardId: card.id, title: card.title, due: '', eventId })
    });
  } catch (e) {}
}

// ===== BOARD FILTER (Trello-style filter panel) =====
let boardFilter = { labels: [], assignees: [], prio: [], due: [] };
let filterOpen = false;
function filterActive() { return boardFilter.labels.length || boardFilter.assignees.length || boardFilter.prio.length || boardFilter.due.length; }
function filterCount() { return boardFilter.labels.length + boardFilter.assignees.length + boardFilter.prio.length + boardFilter.due.length; }
function cardMatchesFilter(c, list, q) {
  if (q && !matchesQuery(c, q)) return false;
  if (boardFilter.labels.length) {
    const names = (c.labels || []).map(l => l.name.toLowerCase());
    if (!boardFilter.labels.some(n => names.includes(n))) return false;
  }
  if (boardFilter.assignees.length) {
    const as = (c.assignees || []).map(a => a.toLowerCase());
    if (!boardFilter.assignees.some(n => as.includes(n))) return false;
  }
  if (boardFilter.prio.length && !boardFilter.prio.includes(c.prio)) return false;
  if (boardFilter.due.length) {
    const done = cardIsDone(c, list);
    const today = new Date().toISOString().split('T')[0];
    const weekEnd = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    const isOver = !!c.due && c.due < today && !done;
    const isToday = !!c.due && c.due === today && !done;
    const isWeek = !!c.due && c.due >= today && c.due <= weekEnd && !done;
    const isNone = !c.due;
    const matches = boardFilter.due.some(d =>
      (d === 'overdue' && isOver) || (d === 'today' && isToday) || (d === 'week' && isWeek) || (d === 'none' && isNone)
    );
    if (!matches) return false;
  }
  return true;
}
function toggleFilter(kind, val) {
  const arr = boardFilter[kind];
  const i = arr.indexOf(val);
  if (i === -1) arr.push(val); else arr.splice(i, 1);
  renderMain();
}
function clearBoardFilter() { boardFilter = { labels: [], assignees: [], prio: [], due: [] }; filterOpen = false; renderMain(); }
function toggleFilterPanel() { filterOpen = !filterOpen; renderMain(); }

// ===== ARCHIVE (recoverable, Trello-style) =====
function archiveCard(boardId, cardId) {
  if (boardRoles[boardId] === 'viewer') { toast('🔒 This board is view-only for you', 'err'); return; }
  const board = state.boards.find(b => b.id === boardId);
  if (!board) return;
  const found = findCardInBoard(board, cardId);
  if (!found) return;
  found.list.cards = found.list.cards.filter(c => c.id !== cardId);
  if (!Array.isArray(board.archive)) board.archive = [];
  logActivity(found.card, 'Archived');
  board.archive.unshift({ card: found.card, fromList: found.list.title, at: Date.now() });
  save();
  renderMain();
  toast('📦 Card archived', 'ok');
}
function archiveListCards(listId) {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const list = board.lists.find(l => l.id === listId);
  if (!list) return;
  const n = list.cards.length;
  if (!n) { toast('List is empty', 'err'); return; }
  confirm('📦', 'Archive all cards?', `All ${n} card${n > 1 ? 's' : ''} in "${esc(list.title)}" move to the archive (recoverable).`, () => {
    if (!Array.isArray(board.archive)) board.archive = [];
    list.cards.forEach(c => { logActivity(c, 'Archived'); board.archive.unshift({ card: c, fromList: list.title, at: Date.now() }); });
    list.cards = [];
    save();
    closeModal();
    renderMain();
    toast('📦 Cards archived', 'ok');
  });
}
function openArchive() {
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const items = board.archive || [];
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">📦 Archive · ${esc(board.title)}</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      ${items.length ? `
        <div class="archive-list">
          ${items.map((it, i) => `
            <div class="archive-item">
              <div class="archive-body">
                <div class="archive-title">${esc(it.card.title)}</div>
                <div class="archive-meta">From "${esc(it.fromList)}" · ${fmtCommentTime(it.at)}</div>
              </div>
              ${isViewer() ? '' : `
              <div class="archive-actions">
                <button class="btn btn-accent btn-sm" onclick="restoreArchivedCard(${i})"><i class="fa-solid fa-rotate-left"></i> Restore</button>
                <button class="btn btn-ghost btn-sm" onclick="confirmDeleteArchived(${i})" title="Delete forever"><i class="fa-solid fa-trash-can"></i></button>
              </div>`}
            </div>
          `).join('')}
        </div>
        ${isViewer() ? '' : `<div class="form-g" style="margin-top:12px">
          <button class="btn btn-ghost btn-sm" onclick="clearArchive()"><i class="fa-solid fa-trash-can"></i> Clear all archived</button>
        </div>`}`
      : '<div class="comment-empty">The archive is empty — archived cards are recoverable here.</div>'}
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Close</button>
    </div>
  `);
}
function restoreArchivedCard(i) {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const items = board.archive || [];
  const it = items[i];
  if (!it) return;
  items.splice(i, 1);
  let target = board.lists.find(l => l.title === it.fromList) || board.lists[0];
  if (!target) { target = { id: uid(), title: it.fromList || 'Backlog', cards: [] }; board.lists.push(target); }
  it.card.done = listIsDone(target.title);
  target.cards.unshift(it.card);
  logActivity(it.card, `Restored from archive to "${target.title}"`);
  save();
  closeModal();
  renderMain();
  toast('♻️ Card restored', 'ok');
}
function confirmDeleteArchived(i) {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  const it = (board && board.archive ? board.archive : [])[i];
  if (!it) return;
  confirm('🗑️', 'Delete forever?', `"${esc(it.card.title)}" will be permanently removed.`, async () => {
    try { await deleteFilesByCardId(it.card.id); } catch(e) {}
    (it.card.files || []).forEach(f => deleteFileRemote(f.id, board.id));
    (board.archive || []).splice(i, 1);
    save();
    closeModal();
    openArchive();
    toast('Card deleted forever');
  });
}
function clearArchive() {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const n = (board.archive || []).length;
  if (!n) { toast('Archive is already empty', 'info'); return; }
  confirm('🗑️', 'Clear archive?', `All ${n} archived card${n > 1 ? 's' : ''} will be permanently deleted.`, async () => {
    for (const it of (board.archive || [])) {
      try { await deleteFilesByCardId(it.card.id); } catch(e) {}
      (it.card.files || []).forEach(f => deleteFileRemote(f.id, board.id));
    }
    board.archive = [];
    save();
    closeModal();
    openArchive();
    toast('Archive cleared');
  });
}

// ===== COPY CARD / LIST =====
async function copyCard(boardId, cardId) {
  if (boardRoles[boardId] === 'viewer') { toast('🔒 This board is view-only for you', 'err'); return; }
  const board = state.boards.find(b => b.id === boardId);
  if (!board) return;
  const found = findCardInBoard(board, cardId);
  if (!found) return;
  const src = found.card;
  const copy = {
    id: uid(), title: src.title, desc: src.desc, notes: src.notes || '', prio: src.prio || 'medium',
    tags: (src.tags || []).slice(), done: false, due: src.due || null,
    checklist: JSON.parse(JSON.stringify(src.checklist || [])),
    labels: JSON.parse(JSON.stringify(src.labels || [])),
    assignees: (src.assignees || []).slice(),
    comments: [], fieldValues: JSON.parse(JSON.stringify(src.fieldValues || {})),
    cover: src.cover ? JSON.parse(JSON.stringify(src.cover)) : null,
    files: [], fileCount: 0
  };
  // Copy attachments too (blobs live in IndexedDB)
  try {
    const blobs = await getFilesByCardId(cardId);
    const newMetas = [];
    for (const f of blobs) {
      const nf = { id: uid(), cardId: copy.id, name: f.name, size: f.size, type: f.type, dataUrl: f.dataUrl };
      await saveFileToDB(nf);
      await pushFileToRemote(nf, board.id);
      newMetas.push({ id: nf.id, name: nf.name, size: nf.size, type: nf.type });
    }
    copy.files = newMetas;
    copy.fileCount = newMetas.length;
    if (copy.cover && copy.cover.fileId) {
      const idx = blobs.findIndex(b => b.id === src.cover.fileId);
      copy.cover = idx !== -1 ? { fileId: newMetas[idx].id } : null;
    }
  } catch(e) { console.warn('copy attachments failed:', e.message); }
  const atIdx = found.list.cards.findIndex(c => c.id === cardId);
  found.list.cards.splice(atIdx + 1, 0, copy);
  logActivity(copy, `Copied from "${src.title}"`);
  save();
  renderMain();
  toast('📄 Card copied', 'ok');
}
function copyList(listId) {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const list = board.lists.find(l => l.id === listId);
  if (!list) return;
  const newList = { id: uid(), title: list.title + ' (copy)', cards: [] };
  const idx = board.lists.findIndex(l => l.id === listId);
  board.lists.splice(idx + 1, 0, newList);
  list.cards.forEach(c => {
    newList.cards.push({
      id: uid(), title: c.title, desc: c.desc, notes: c.notes || '', prio: c.prio || 'medium',
      tags: (c.tags || []).slice(), done: false, due: c.due || null,
      checklist: JSON.parse(JSON.stringify(c.checklist || [])),
      labels: JSON.parse(JSON.stringify(c.labels || [])),
      assignees: (c.assignees || []).slice(),
      comments: [], fieldValues: JSON.parse(JSON.stringify(c.fieldValues || {})),
      cover: c.cover ? JSON.parse(JSON.stringify(c.cover)) : null,
      files: [], fileCount: 0
    });
  });
  save();
  renderMain();
  toast('📋 List copied', 'ok');
}

// ===== CARD COVERS =====
let editingCover = null;
function selCoverColor(el) {
  editingCover = { color: el.dataset.c };
  document.querySelectorAll('.cover-color-opt').forEach(x => x.classList.remove('sel'));
  el.classList.add('sel');
  updateCoverPreview();
}
function selCoverImage(select) {
  editingCover = select.value ? { fileId: select.value } : null;
  document.querySelectorAll('.cover-color-opt').forEach(x => x.classList.remove('sel'));
  updateCoverPreview();
}
function removeCover() {
  editingCover = null;
  document.querySelectorAll('.cover-color-opt').forEach(x => x.classList.remove('sel'));
  const sel = document.getElementById('editCoverImage');
  if (sel) sel.value = '';
  updateCoverPreview();
}
function updateCoverPreview() {
  const p = document.getElementById('coverPreview');
  if (!p) return;
  if (!editingCover) { p.style.display = 'none'; p.style.background = ''; p.textContent = ''; return; }
  p.style.display = 'block';
  if (editingCover.color) { p.style.background = editingCover.color; p.textContent = ''; }
  else { p.style.background = ''; p.textContent = '🖼️ Image cover'; }
}
async function fillCardCovers() {
  const imgs = document.querySelectorAll('.card-cover-img img[data-cover-file]');
  for (const img of imgs) {
    if (img.src) continue;
    try {
      const f = await getFileById(img.dataset.coverFile);
      if (f) img.src = f.dataUrl;
    } catch(e) {}
  }
}

// ===== CUSTOM FIELDS =====
const FIELD_TYPES = { text: 'Text', number: 'Number', date: 'Date', dropdown: 'Dropdown' };
let editingFields = [];
function addField() {
  const name = document.getElementById('newFieldName').value.trim();
  if (!name) { toast('Enter a field name', 'err'); return; }
  const type = document.getElementById('newFieldType').value;
  const options = type === 'dropdown' ? document.getElementById('newFieldOptions').value.split(',').map(s => s.trim()).filter(Boolean) : [];
  editingFields.push({ id: uid(), name, type, options });
  document.getElementById('newFieldName').value = '';
  document.getElementById('newFieldOptions').value = '';
  renderFieldsList('editFieldsList');
}
function removeField(i) { editingFields.splice(i, 1); renderFieldsList('editFieldsList'); }
function renderFieldsList(listId) {
  const el = document.getElementById(listId);
  if (!el) return;
  el.innerHTML = editingFields.length ? editingFields.map((f, i) => `
    <div class="field-item">
      <span class="field-name">${esc(f.name)}</span>
      <span class="field-type">${esc(FIELD_TYPES[f.type] || f.type)}${f.type === 'dropdown' && f.options.length ? ': ' + esc(f.options.join(', ')) : ''}</span>
      <button onclick="removeField(${i})" title="Remove field"><i class="fa-solid fa-xmark"></i></button>
    </div>
  `).join('') : '<div class="comment-empty">No custom fields yet.</div>';
}

// ===== DUE-DATE REMINDERS =====
const REMIND_KEY = 'abbass-reminded';
function loadReminded() { try { return JSON.parse(localStorage.getItem(REMIND_KEY) || '{}'); } catch(e) { return {}; } }
function saveReminded(m) { try { localStorage.setItem(REMIND_KEY, JSON.stringify(m)); } catch(e) {} }
function requestNotificationPermission() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') Notification.requestPermission();
}
function checkDueReminders(force = false) {
  if (settings.reminders === false) return;
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted' && !force) return;
  const today = new Date().toISOString().split('T')[0];
  const reminded = loadReminded();
  let changed = false;
  state.boards.forEach(board => (board.lists || []).forEach(list => (list.cards || []).forEach(card => {
    if (!card.due || cardIsDone(card, list)) return;
    const key = card.id + '|' + card.due;
    if (reminded[key]) return;
    let label = '';
    if (card.due < today) label = '⚠️ Overdue: ' + card.title;
    else if (card.due === today) label = '🔔 Due today: ' + card.title;
    else return;
    reminded[key] = 1;
    changed = true;
    notifyEvent('due', board, card, { text: label });
    try { if (Notification.permission === 'granted') new Notification(label); } catch(e) {}
    toast(label, 'info');
  })));
  if (changed) saveReminded(reminded);
}

// ===== TOAST =====
function toast(msg, type='') {
  const c = document.getElementById('toastC');
  const t = document.createElement('div');
  t.className = 'toast' + (type ? ' '+type : '');
  t.innerHTML = '<i class="fa-regular fa-circle-'+ (type==='ok'?'check':type==='err'?'xmark':'info') +'"></i> ' + msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ===== ACCOUNTS & SYNC =====
const AUTH_KEY = 'abbass-auth';
const BOARD_META_KEY = 'abbass-board-meta';

let AUTH = { token: '', username: '' };
let authTab = 'login';

function loadAuth() {
  try {
    const a = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    if (a && a.token) { AUTH = { token: a.token, username: a.username || '' }; return true; }
  } catch(e) {}
  AUTH = { token: '', username: '' };
  return false;
}
function saveAuth() { try { localStorage.setItem(AUTH_KEY, JSON.stringify(AUTH)); } catch(e) {} }
function clearAuth() {
  AUTH = { token: '', username: '' };
  try { localStorage.removeItem(AUTH_KEY); } catch(e) {}
}

const SYNC = {
  url: '',
  enabled: false,
  state: 'off', // off | syncing | synced | error
  lastSync: null,
  timer: null
};

function syncSettings() {
  SYNC.url = (settings.syncUrl || '').trim().replace(/\/+$/, '');
  SYNC.enabled = !!AUTH.token && !!SYNC.url && settings.syncEnabled !== false;
}

function authHeaders() {
  return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + AUTH.token };
}

function setSyncState(s, at) {
  SYNC.state = s;
  if (at) SYNC.lastSync = at;
  const el = document.getElementById('syncStatus');
  if (!el) return;
  if (s === 'off') el.textContent = '☁️ Sync off';
  else if (s === 'syncing') el.textContent = '☁️ Syncing…';
  else if (s === 'synced') {
    el.textContent = '☁️ Synced' + (SYNC.lastSync ? ' · ' + new Date(SYNC.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
  } else el.textContent = '☁️ Sync error';
}

function boardMeta() { try { return JSON.parse(localStorage.getItem(BOARD_META_KEY) || '{}'); } catch(e) { return {}; } }
function saveBoardMeta(m) { try { localStorage.setItem(BOARD_META_KEY, JSON.stringify(m)); } catch(e) {} }

function scheduleSync() {
  if (!SYNC.enabled) return;
  if (SYNC.timer) clearTimeout(SYNC.timer);
  SYNC.timer = setTimeout(() => { SYNC.timer = null; syncPush(); }, 1200);
}

async function syncPush() {
  if (!SYNC.enabled) return;
  setSyncState('syncing');
  try {
    const meta = boardMeta();
    const now = Date.now();
    for (const board of state.boards) {
      if (boardRoles[board.id] === 'viewer') continue; // view-only boards are never pushed back
      const at = Math.max(meta[board.id] || 0, now);
      const res = await fetch(SYNC.url + '/api/board?boardId=' + encodeURIComponent(board.id), {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ data: board, updatedAt: at })
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 401) { onAuthExpired(); return; }
      if (!res.ok) { console.warn('board push failed:', board.id, j.error); continue; }
      if (j.rejected) { await pullBoard(board.id); }
    }
    // Per-user extra data (licenses, settings, focus sessions)
    const wAt = Math.max(meta.workspace || 0, now);
    const wres = await fetch(SYNC.url + '/api/workspace', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ data: { licenses: state.licenses || [], settings, sessions: loadSessions() }, updatedAt: wAt })
    });
    const wj = await wres.json().catch(() => ({}));
    if (wres.status === 401) { onAuthExpired(); return; }
    if (!wres.ok) console.warn('workspace push failed:', wj.error);
    else if (wj.rejected) await pullWorkspace();
    setSyncState('synced', now);
  } catch (e) {
    console.warn('sync push failed:', e.message);
    setSyncState('error');
  }
}

async function pullBoard(boardId) {
  const res = await fetch(SYNC.url + '/api/board?boardId=' + encodeURIComponent(boardId), { headers: authHeaders() });
  if (!res.ok) return false;
  const j = await res.json();
  if (!j.data) return false;
  j.data.owner = j.owner || j.data.owner || '';
  setBoardRole(boardId, j.role);
  const idx = state.boards.findIndex(b => b.id === boardId);
  if (idx === -1) state.boards.push(j.data);
  else state.boards[idx] = j.data;
  const meta = boardMeta();
  meta[boardId] = j.updatedAt;
  saveBoardMeta(meta);
  return true;
}

async function pullWorkspace() {
  const res = await fetch(SYNC.url + '/api/workspace', { headers: authHeaders() });
  if (!res.ok) return false;
  const j = await res.json();
  if (!j.data) return false;
  const d = j.data;
  let changed = false;
  if (Array.isArray(d.licenses) && JSON.stringify(state.licenses || []) !== JSON.stringify(d.licenses)) {
    state.licenses = d.licenses;
    changed = true;
  }
  if (d.settings && typeof d.settings === 'object') {
    const before = JSON.stringify(settings);
    Object.assign(settings, d.settings);
    if (before !== JSON.stringify(settings)) {
      changed = true;
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch(e) {}
      document.documentElement.setAttribute('data-theme', settings.theme || 'midnight');
      renderSidebarHeader();
    }
  }
  if (Array.isArray(d.sessions)) {
    const local = JSON.stringify(loadSessions());
    if (local !== JSON.stringify(d.sessions)) {
      try { localStorage.setItem(SESSIONS_KEY, JSON.stringify(d.sessions)); } catch(e) {}
      changed = true;
    }
  }
  const meta = boardMeta();
  meta.workspace = j.updatedAt;
  saveBoardMeta(meta);
  updateLicenseBadge();
  return changed;
}

async function syncPull() {
  if (!SYNC.enabled) return;
  setSyncState('syncing');
  // Flush any pending local change first so an adopt can't clobber it
  if (SYNC.timer) {
    clearTimeout(SYNC.timer);
    SYNC.timer = null;
    await syncPush();
    if (SYNC.state === 'error') return;
  }
  try {
    const meta = boardMeta();
    const res = await fetch(SYNC.url + '/api/boards', { headers: authHeaders() });
    if (res.status === 401) { onAuthExpired(); return; }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const j = await res.json();
    (j.boards || []).forEach(b => setBoardRole(b.boardId, b.role));
    const remote = new Map((j.boards || []).map(b => [b.boardId, b]));
    let changed = false;
    let pruned = false;
    for (const board of state.boards.slice()) {
      const r = remote.get(board.id);
      const localAt = meta[board.id] || 0;
      if (r) {
        if (r.updatedAt > localAt && await pullBoard(board.id)) changed = true;
        remote.delete(board.id);
      } else {
        // Not in the server's authorized list (owner + shares). Keep boards we
        // own (a fresh board may not have been pushed yet), but drop shared
        // boards we no longer have access to — you only see boards you were added to.
        const owned = !board.owner || String(board.owner).toLowerCase() === String(AUTH.username || '').toLowerCase();
        if (!owned) {
          state.boards = state.boards.filter(b => b.id !== board.id);
          delete meta[board.id];
          delete boardRoles[board.id];
          pruned = true;
          if (board.id === activeBoardId) activeBoardId = state.boards.length ? state.boards[0].id : null;
        }
      }
    }
    if (pruned) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
      saveBoardMeta(meta);
      changed = true;
    }
    for (const [id] of remote) {
      if (!state.boards.some(b => b.id === id) && await pullBoard(id)) changed = true;
    }
    if (await pullWorkspace()) changed = true;
    refreshUsers();
    setSyncState('synced', Date.now());
    renderSidebar();
    if (currentView === 'tasks') renderMain();
    else if (currentView === 'calendar') renderCalendar();
    else if (currentView === 'licenses') renderLicenses();
    updateLicenseBadge();
    if (changed) toast('☁️ Synced — new changes received', 'ok');
    pullAttachments();
  } catch (e) {
    console.warn('sync pull failed:', e.message);
    setSyncState('error');
  }
}

async function syncNow() {
  if (!SYNC.enabled) { toast('☁️ Log in and enable sync in settings first', 'err'); return; }
  setSyncState('syncing');
  try {
    await syncPush();
    if (SYNC.state !== 'error') {
      await syncPull();
      if (SYNC.state !== 'error') toast('☁️ Sync complete', 'ok');
    }
  } catch (e) {
    setSyncState('error');
    toast('☁️ Sync failed: ' + e.message, 'err');
  }
}

function onAuthExpired() {
  if (SYNC.state === 'off') return;
  clearAuth();
  syncSettings();
  setSyncState('off');
  showAuthScreen('Session expired — log in again');
}

// ===== FILE SYNC (Workers KV, namespaced per board) =====
function dataUrlToBlob(dataUrl) {
  return fetch(dataUrl).then(r => r.blob());
}

function fileHeaders(extra) {
  return { 'Authorization': 'Bearer ' + AUTH.token, ...(extra || {}) };
}

async function pushFileToRemote(fileRecord, boardId) {
  if (!SYNC.enabled || !boardId) return;
  try {
    const blob = await dataUrlToBlob(fileRecord.dataUrl);
    const res = await fetch(SYNC.url + '/api/files?boardId=' + encodeURIComponent(boardId) + '&id=' + encodeURIComponent(fileRecord.id), {
      method: 'PUT',
      headers: fileHeaders({ 'Content-Type': fileRecord.type || 'application/octet-stream' }),
      body: blob
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
  } catch (e) {
    console.warn('file push failed:', fileRecord.name, e.message);
  }
}

async function deleteFileRemote(fileId, boardId) {
  if (!SYNC.enabled || !boardId) return;
  try {
    await fetch(SYNC.url + '/api/files?boardId=' + encodeURIComponent(boardId) + '&id=' + encodeURIComponent(fileId), {
      method: 'DELETE',
      headers: fileHeaders()
    });
  } catch (e) {
    console.warn('file delete failed:', fileId, e.message);
  }
}

async function pullAttachments() {
  if (!SYNC.enabled) return;
  try {
    for (const board of state.boards) {
      for (const list of (board.lists || [])) {
        for (const card of (list.cards || [])) {
          const metas = card.files || [];
          if (!metas.length) continue;
          const local = await getFilesByCardId(card.id);
          const localIds = new Set(local.map(f => f.id));
          for (const meta of metas) {
            if (localIds.has(meta.id)) continue;
            try {
              const res = await fetch(SYNC.url + '/api/files?boardId=' + encodeURIComponent(board.id) + '&id=' + encodeURIComponent(meta.id), { headers: fileHeaders() });
              if (!res.ok) continue;
              const blob = await res.blob();
              const reader = new FileReader();
              const dataUrl = await new Promise((resolve, reject) => {
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
              });
              await saveFileToDB({ id: meta.id, cardId: card.id, name: meta.name, size: meta.size, type: meta.type, dataUrl });
            } catch (e) {
              console.warn('attachment pull failed:', meta.name, e.message);
            }
          }
        }
      }
    }
    if (currentView === 'tasks') renderMain();
  } catch (e) {
    console.warn('pullAttachments failed:', e.message);
  }
}

// ===== NAVIGATION =====
function switchView(view) {
  currentView = view;
  document.querySelectorAll('.sidebar-nav-item').forEach(b => {
    b.classList.toggle('active', b.dataset.view === view);
  });
  const boards = document.getElementById('sidebarBoards');
  if (boards) {
    boards.style.display = view === 'tasks' ? 'flex' : 'none';
  }
  if (view === 'tasks') renderMain();
  else if (view === 'calendar') renderCalendar();
  else if (view === 'focus') renderFocus();
  else if (view === 'licenses') renderLicenses();
}

// ===== RENDER SIDEBAR HEADER =====
function renderSidebarHeader() {
  const h = document.getElementById('sidebarHeader');
  const theme = THEMES[settings.theme] || THEMES.midnight;
  let iconHtml = '';
  if (settings.logoStyle === 'emoji-name') iconHtml = theme.icon;
  else if (settings.logoStyle === 'both') iconHtml = '🚀⚡';

  h.innerHTML = `
    <div class="sidebar-title">
      ${iconHtml ? `<span>${iconHtml}</span>` : ''}
      <span class="sidebar-title-text">AUS Workspace</span>
    </div>
    <div class="sidebar-sub">${esc(settings.quote)}</div>
    <div class="sidebar-sync" id="syncStatus" onclick="openSettings()" title="Sync settings — click to manage"></div>
  `;
  setSyncState(SYNC.state);
}

// ===== RENDER SIDEBAR BOARDS =====
function renderSidebar() {
  renderSidebarHeader();
  const list = document.getElementById('boardList');
  list.innerHTML = state.boards.map(b => `
    <button class="board-item${b.id === activeBoardId ? ' active' : ''}" data-board-id="${b.id}" onclick="switchBoard('${b.id}')">
      <span class="board-item-icon" style="background:${COLOR_HEX[b.color]}22">${b.icon}</span>
      <span class="board-item-text">${esc(b.title)}</span>
      <span class="board-item-count">${boardCardCount(b)}</span>
    </button>
  `).join('');
}

// ===== SWITCH BOARD =====
function switchBoard(id) {
  activeBoardId = id;
  searchQuery = '';
  boardFilter = { labels: [], assignees: [], prio: [], due: [] };
  filterOpen = false;
  renderSidebar();
  renderMain();
}

// ===== TASKS VIEW =====
let searchQuery = '';

function renderMain() {
  if (currentView !== 'tasks') return;

  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) { document.getElementById('mainContent').innerHTML = '<div class="empty-state"><div class="empty-state-icon">🚀</div><div class="empty-state-text">Create a board to get started!</div></div>'; return; }

  const total = boardCardCount(board);
  const done = boardAllCards(board).filter(({ card, list }) => cardIsDone(card, list)).length;

  const q = searchQuery.toLowerCase().trim();

  const fields = board.fields || [];
  const viewer = isViewer();
  const listsHTML = board.lists.map((list, li) => {
    let cards = list.cards || [];
    let hidden = 0;
    const filtered = cards.filter(c => cardMatchesFilter(c, list, q));
    hidden = cards.length - filtered.length;
    cards = filtered;
    return `
      <div class="kanban-list" data-list-id="${list.id}">
        <div class="kanban-list-head">
          <span class="kanban-list-title" title="${viewer ? '' : 'Double-click to rename'}" ${viewer ? '' : `ondblclick="renameList('${list.id}')"`}>${esc(list.title)}</span>
          <span class="kanban-list-count">${cards.length}</span>
          ${viewer ? '' : `
          <div class="kanban-list-menu">
            <button class="kanban-list-menu-btn" onclick="toggleListMenu(event,'${list.id}')" title="List actions"><i class="fa-solid fa-ellipsis"></i></button>
            <div class="kanban-list-menu-pop" id="listMenu_${list.id}" style="display:none">
              <button onclick="archiveListCards('${list.id}')"><i class="fa-solid fa-box-archive"></i> Archive all cards</button>
              <button onclick="copyList('${list.id}')"><i class="fa-regular fa-clone"></i> Copy list</button>
              <button onclick="renameList('${list.id}')"><i class="fa-solid fa-pen"></i> Rename list</button>
              <button onclick="delList('${list.id}')"><i class="fa-solid fa-trash-can"></i> Delete list</button>
            </div>
          </div>`}
        </div>
        <div class="kanban-cards" data-list-id="${list.id}">
          ${cards.length === 0 && !q && !filterActive() ? '<div class="kanban-empty">' + (viewer ? 'No cards here' : 'Drop cards here') + '</div>' : ''}
          ${cards.map((c, i) => cardHTML(c, board.id, list, i, fields)).join('')}
        </div>
        ${viewer ? '' : `
        <div class="kanban-add-card">
          <button class="kanban-add-card-btn" onclick="toggleQuickAdd('${list.id}')">
            ${hidden > 0 ? `<span class="kanban-hidden-count">${hidden} hidden</span>` : ''}
            <i class="fa-solid fa-plus"></i> Add a card
          </button>
          <div class="kanban-quick-add" id="quickAdd_${list.id}" style="display:none">
            <textarea id="quickTitle_${list.id}" class="kanban-quick-input" placeholder="Enter a title for this card…" rows="2" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();quickAddCard('${list.id}')}"></textarea>
            <div class="kanban-quick-actions">
              <button class="btn btn-accent btn-sm" onclick="quickAddCard('${list.id}')">Add card</button>
              <button class="btn btn-ghost btn-sm" onclick="toggleQuickAdd('${list.id}')">✕</button>
            </div>
          </div>
        </div>`}
      </div>
    `;
  }).join('');

  document.getElementById('mainContent').innerHTML = `
    <div class="main-header">
      <div class="main-header-left">
        <div class="main-board-icon" style="background:${COLOR_HEX[board.color]}22">${board.icon}</div>
        <div>
          <div class="main-board-name">${esc(board.title)}</div>
          <div class="main-board-stats">${total} tasks · ${done} done · ${board.lists.length} lists</div>
        </div>
      </div>
      <div class="main-header-actions">
        <button class="btn btn-ghost btn-sm${filterActive() ? ' filter-on' : ''}" onclick="toggleFilterPanel()" title="Filter cards"><i class="fa-solid fa-filter"></i>${filterActive() ? ` <span class="filter-count">${filterCount()}</span>` : ''}</button>
        ${viewer ? '' : `<button class="btn btn-ghost btn-sm" onclick="addList()" title="Add a list (column)"><i class="fa-solid fa-plus"></i> List</button>
        <button class="btn btn-accent btn-sm" onclick="addCard()"><i class="fa-solid fa-plus"></i> Add Task</button>`}
        <button class="btn btn-ghost btn-sm" onclick="openActivityFeed()" title="Board activity log"><i class="fa-solid fa-clock-rotate-left"></i></button>
        <button class="btn btn-ghost btn-sm" onclick="openArchive()" title="Archive — recover deleted cards"><i class="fa-solid fa-box-archive"></i>${(board.archive || []).length ? ` <span class="filter-count">${board.archive.length}</span>` : ''}</button>
        ${viewer ? '' : `<button class="btn btn-ghost btn-sm" onclick="editBoard()"><i class="fa-solid fa-pen"></i></button>
        <button class="btn btn-ghost btn-sm" onclick="delBoard()"><i class="fa-solid fa-trash-can"></i></button>`}
      </div>
    </div>
    ${filterOpen ? filterPanelHTML(board) : ''}
    <div class="cards-area" style="background:${BOARD_BGS[board.bg] || ''}">
      <div class="search-bar">
        <i class="fa-solid fa-magnifying-glass" onclick="submitSearch()" style="cursor:pointer"></i>
        <input class="search-input" id="searchInput" placeholder="Search tasks... (press Enter)" value="${esc(searchQuery)}" onkeydown="if(event.key==='Enter')submitSearch()">
        ${q ? '<button class="search-clear" onclick="clearSearch()"><i class="fa-solid fa-xmark"></i></button>' : ''}
      </div>
      ${board.lists.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <div class="empty-state-text">No lists yet</div>
          ${viewer ? '' : '<div class="empty-state-sub">Add your first list to start organizing cards 🚀</div>'}
        </div>
      ` : `
        <div class="kanban" id="kanban">
          ${listsHTML}
          ${viewer ? '' : `
          <div class="kanban-list kanban-add-list">
            <button class="kanban-add-list-btn" onclick="addList()"><i class="fa-solid fa-plus"></i> Add another list</button>
          </div>`}
        </div>
      `}
    </div>
  `;

  if (!q && !filterActive() && !viewer) bindDragDrop();
  fillCardCovers();
}

function filterPanelHTML(board) {
  const labelMap = {};
  boardAllCards(board).forEach(({ card }) => (card.labels || []).forEach(l => { if (!(l.name in labelMap)) labelMap[l.name] = l.color; }));
  const labels = Object.keys(labelMap);
  const assignees = [...new Set(boardAllCards(board).map(({ card }) => (card.assignees || [])).flat())];
  const chk = (kind, val, label) => `<label class="filter-opt"><input type="checkbox" ${boardFilter[kind].includes(val) ? 'checked' : ''} onchange="toggleFilter('${kind}','${val}')"><span>${label}</span></label>`;
  return `
    <div class="filter-panel" id="filterPanel">
      <div class="filter-head">
        <span><i class="fa-solid fa-filter"></i> Filter cards</span>
        <button class="filter-clear" onclick="clearBoardFilter()">Clear all</button>
      </div>
      ${labels.length ? `<div class="filter-group"><div class="filter-group-title">Labels</div>${labels.map(l => chk('labels', l.toLowerCase(), `<span class="filter-label-dot" style="background:${labelMap[l]}"></span>${esc(l)}`)).join('')}</div>` : ''}
      ${assignees.length ? `<div class="filter-group"><div class="filter-group-title">Assignees</div>${assignees.map(a => chk('assignees', a.toLowerCase(), esc(a))).join('')}</div>` : ''}
      <div class="filter-group"><div class="filter-group-title">Priority</div>${chk('prio', 'high', '🔴 High')}${chk('prio', 'medium', '🟡 Medium')}${chk('prio', 'low', '🟢 Low')}</div>
      <div class="filter-group"><div class="filter-group-title">Due date</div>${chk('due', 'overdue', '⚠️ Overdue')}${chk('due', 'today', '🔔 Due today')}${chk('due', 'week', '📅 Next 7 days')}${chk('due', 'none', 'No due date')}</div>
    </div>`;
}

function submitSearch() {
  const val = document.getElementById('searchInput')?.value || '';
  searchQuery = val;
  renderMain();
}

function clearSearch() {
  searchQuery = '';
  renderMain();
}

function cardHTML(c, boardId, list, idx, fields) {
  const viewer = isViewer();
  const done = cardIsDone(c, list);
  const tags = c.tags?.length ? c.tags.map(t => `<span class="card-tag ${t}">${TAG_LABELS[t]||t}</span>`).join('') : '';
  const prio = c.prio === 'high' ? '🔴 High' : c.prio === 'medium' ? '🟡 Med' : c.prio === 'low' ? '🟢 Low' : '';
  const fileCount = (c.files && c.files.length) ? c.files.length : (c.fileCount || 0);
  let coverHTML = '';
  if (c.cover && c.cover.color) coverHTML = `<div class="card-cover" style="background:${c.cover.color}"></div>`;
  else if (c.cover && c.cover.fileId) coverHTML = `<div class="card-cover-img"><img data-cover-file="${c.cover.fileId}" alt="" loading="lazy"></div>`;
  const cfChips = fields && fields.length ? fields.map(f => {
    const v = (c.fieldValues || {})[f.id];
    if (v === undefined || v === null || v === '') return '';
    const icon = f.type === 'date' ? '<i class="fa-regular fa-calendar"></i>' : f.type === 'number' ? '<i class="fa-solid fa-hashtag"></i>' : '';
    return `<span class="cf-chip" title="${esc(f.name)}">${icon}${esc(f.name)}: ${esc(v)}</span>`;
  }).join('') : '';
  const labels = (c.labels && c.labels.length) ? `<div class="card-labels">${c.labels.map(l => `<span class="card-label" style="background:${l.color}22;color:${l.color};border-color:${l.color}66">${esc(l.name)}</span>`).join('')}</div>` : '';
  const assignees = (c.assignees && c.assignees.length) ? `<div class="card-assignees">${c.assignees.map(n => `<span class="assignee-avatar" style="background:${avatarColor(n)}" title="${esc(n)}">${esc(avatarInitial(n))}</span>`).join('')}</div>` : '';
  const commentCount = (c.comments && c.comments.length) ? `<span class="card-comment-count" title="${c.comments.length} comment${c.comments.length > 1 ? 's' : ''}"><i class="fa-regular fa-comment"></i> ${c.comments.length}</span>` : '';

  let dueHTML = '';
  if (c.due) {
    const today = new Date().toISOString().split('T')[0];
    let dueClass = '';
    let dueLabel = '';
    if (c.due < today && !done) {
      const diff = Math.ceil((new Date(today) - new Date(c.due)) / (1000*60*60*24));
      dueClass = 'overdue';
      dueLabel = diff === 1 ? '⚠️ Due yesterday' : '⚠️ ' + diff + ' days overdue';
    } else if (c.due === today && !done) {
      dueClass = 'due-today';
      dueLabel = '🔔 Due today';
    } else {
      const diff = Math.ceil((new Date(c.due) - new Date(today)) / (1000*60*60*24));
      if (diff === 1 && !done) { dueClass = 'due-soon'; dueLabel = '📅 Due tomorrow'; }
      else if (diff <= 3 && !done) { dueClass = 'due-soon'; dueLabel = '📅 Due in ' + diff + ' days'; }
      else { dueLabel = '📅 ' + c.due; }
    }
    dueHTML = `<span class="card-due ${dueClass}">${dueLabel}</span>`;
  }

  return `
    <div class="card${done ? ' done' : ''}" draggable="${viewer ? 'false' : 'true'}" data-id="${c.id}" data-list-id="${list ? list.id : ''}" style="animation-delay:${idx*0.05}s" onclick="${viewer ? `viewCard('${boardId}','${c.id}')` : `editCard('${boardId}','${c.id}')`}">
      ${coverHTML}
      <div class="card-inner">
        ${viewer ? '' : `<div class="card-check${done?' done':''}" onclick="event.stopPropagation();toggleDone('${boardId}','${c.id}')"></div>`}
        <div class="card-body">
          ${labels}
          <div class="card-title">${esc(c.title)}</div>
          ${c.desc ? `<div class="card-desc">${esc(c.desc)}</div>` : ''}
          ${c.notes && c.notes !== '<br>' ? `<div class="card-notes-preview">${c.notes}</div>` : ''}
          ${c.checklist && c.checklist.length > 0 ? (() => { const d = c.checklist.filter(i => i.done).length; const total = c.checklist.length; return `<div class="card-checklist-progress"><i class="fa-regular fa-list-check"></i> ${d}/${total}</div>`; })() : ''}
          <div class="card-meta">
            ${tags}
            ${prio ? `<span class="card-priority">${prio}</span>` : ''}
            ${dueHTML}
            ${commentCount}
            ${fileCount > 0 ? `<span class="card-file-badge" onclick="event.stopPropagation();viewCardFiles('${boardId}','${c.id}')"><i class="fa-solid fa-paperclip"></i> ${fileCount}</span>` : ''}
          </div>
          ${cfChips ? `<div class="card-cf">${cfChips}</div>` : ''}
          ${assignees}
        </div>
        ${viewer ? '' : `
        <div class="card-actions">
          <button class="card-action-btn" onclick="event.stopPropagation();editCard('${boardId}','${c.id}')" title="Edit"><i class="fa-regular fa-pen-to-square"></i></button>
          <button class="card-action-btn" onclick="event.stopPropagation();copyCard('${boardId}','${c.id}')" title="Copy card"><i class="fa-regular fa-clone"></i></button>
          <button class="card-action-btn" onclick="event.stopPropagation();archiveCard('${boardId}','${c.id}')" title="Archive card"><i class="fa-solid fa-box-archive"></i></button>
          <button class="card-action-btn del" onclick="event.stopPropagation();delCard('${boardId}','${c.id}')" title="Delete"><i class="fa-regular fa-trash-can"></i></button>
        </div>`}
      </div>
    </div>
  `;
}

// ===== DRAG & DROP (Trello-style: within a list & between lists) =====
let dragSrcId = null;
let dragSrcBoardId = null;
let dragSrcListId = null;

function bindDragDrop() {
  const kanban = document.getElementById('kanban');
  if (!kanban) return;

  kanban.querySelectorAll('.card[draggable]').forEach(card => {
    card.addEventListener('dragstart', dragStart);
    card.addEventListener('dragend', dragEnd);
    card.addEventListener('dragover', dragOver);
    card.addEventListener('dragenter', dragEnter);
    card.addEventListener('dragleave', dragLeave);
    card.addEventListener('drop', dragDrop);
  });

  // Drop targets: each list's card container (move card into this list)
  kanban.querySelectorAll('.kanban-cards').forEach(col => {
    col.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; });
    col.addEventListener('dragenter', colDragEnter);
    col.addEventListener('dragleave', colDragLeave);
    col.addEventListener('drop', colDrop);
  });

  // Sidebar boards are drop targets for moving cards between boards
  document.querySelectorAll('.board-item').forEach(item => {
    item.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; });
    item.addEventListener('dragenter', boardDragEnter);
    item.addEventListener('dragleave', boardDragLeave);
    item.addEventListener('drop', boardDrop);
  });
}

function dragStart(e) {
  dragSrcId = this.dataset.id;
  dragSrcBoardId = activeBoardId;
  dragSrcListId = this.dataset.listId;
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', this.dataset.id);
  const ghost = this.cloneNode(true);
  ghost.style.opacity = '0.5';
  ghost.style.position = 'absolute';
  ghost.style.top = '-1000px';
  document.body.appendChild(ghost);
  e.dataTransfer.setDragImage(ghost, 0, 0);
  setTimeout(() => ghost.remove(), 0);
}

function dragOver(e) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }

function dragEnter(e) {
  e.preventDefault();
  if (this.dataset.id !== dragSrcId) this.classList.add('drag-over');
}

function dragLeave() { this.classList.remove('drag-over'); }

function dragDrop(e) {
  e.stopPropagation();
  this.classList.remove('drag-over');
  const fromId = dragSrcId;
  const toId = this.dataset.id;
  if (!fromId || fromId === toId) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const fromList = board.lists.find(l => l.id === dragSrcListId);
  const toList = board.lists.find(l => l.id === this.dataset.listId);
  if (!fromList || !toList) return;
  const fromIdx = fromList.cards.findIndex(c => c.id === fromId);
  const toIdx = toList.cards.findIndex(c => c.id === toId);
  if (fromIdx === -1 || toIdx === -1) return;
  const [moved] = fromList.cards.splice(fromIdx, 1);
  let insertIdx = toIdx;
  if (fromList === toList && fromIdx < toIdx) insertIdx = toIdx - 1;
  toList.cards.splice(Math.min(insertIdx, toList.cards.length), 0, moved);
  if (fromList !== toList) {
    moved.done = listIsDone(toList.title);
    logActivity(moved, `Moved from "${fromList.title}" to "${toList.title}"`);
    notifyEvent('move', board, moved, { text: `Moved from "${fromList.title}" to "${toList.title}"` });
  }
  save();
  renderMain();
  toast(fromList === toList ? '✨ Task reordered!' : `🚀 Moved to ${toList.title}!`, 'ok');
}

// Dropping on a list's empty space appends the card to that list
function colDragEnter(e) {
  e.preventDefault();
  this.classList.add('drag-over');
}
function colDragLeave() { this.classList.remove('drag-over'); }
function colDrop(e) {
  e.stopPropagation();
  e.preventDefault();
  this.classList.remove('drag-over');
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board || !dragSrcId) return;
  const fromList = board.lists.find(l => l.id === dragSrcListId);
  const toList = board.lists.find(l => l.id === this.dataset.listId);
  if (!fromList || !toList) return;
  const fromIdx = fromList.cards.findIndex(c => c.id === dragSrcId);
  if (fromIdx === -1) return;
  const [moved] = fromList.cards.splice(fromIdx, 1);
  toList.cards.push(moved);
  if (fromList !== toList) {
    moved.done = listIsDone(toList.title);
    logActivity(moved, `Moved from "${fromList.title}" to "${toList.title}"`);
    notifyEvent('move', board, moved, { text: `Moved from "${fromList.title}" to "${toList.title}"` });
  }
  save();
  renderMain();
  toast(fromList === toList ? '✨ Task reordered!' : `🚀 Moved to ${toList.title}!`, 'ok');
}

function dragEnd() {
  this.classList.remove('dragging');
  document.querySelectorAll('.card.drag-over, .kanban-cards.drag-over, .board-item.drag-target').forEach(el => el.classList.remove('drag-over', 'drag-target'));
  dragSrcId = null;
  dragSrcBoardId = null;
  dragSrcListId = null;
}

// ===== MOVE CARD BETWEEN BOARDS (drop on sidebar board) =====
function boardDragEnter(e) {
  e.preventDefault();
  const targetId = this.dataset.boardId;
  if (targetId && targetId !== dragSrcBoardId) this.classList.add('drag-target');
}

function boardDragLeave() {
  this.classList.remove('drag-target');
}

function boardDrop(e) {
  e.stopPropagation();
  e.preventDefault();
  this.classList.remove('drag-target');
  const targetId = this.dataset.boardId;
  if (targetId) moveCardToBoard(dragSrcId, dragSrcBoardId, targetId);
}

function moveCardToBoard(cardId, srcBoardId, targetBoardId) {
  if (!cardId || !srcBoardId || !targetBoardId || srcBoardId === targetBoardId) return false;
  if (boardRoles[srcBoardId] === 'viewer' || boardRoles[targetBoardId] === 'viewer') { toast('🔒 A view-only board is involved', 'err'); return false; }
  const srcBoard = state.boards.find(b => b.id === srcBoardId);
  const dstBoard = state.boards.find(b => b.id === targetBoardId);
  if (!srcBoard || !dstBoard || !dstBoard.lists.length) return false;
  const found = findCardInBoard(srcBoard, cardId);
  if (!found) return false;
  const targetList = dstBoard.lists[0];
  found.list.cards = found.list.cards.filter(c => c.id !== cardId);
  targetList.cards.unshift(found.card);
  found.card.done = listIsDone(targetList.title);
  logActivity(found.card, `Moved to board "${dstBoard.title}"`);
  notifyEvent('move', dstBoard, found.card, { text: `Moved from "${srcBoard.title}"` });
  save();
  activeBoardId = targetBoardId;
  searchQuery = '';
  renderSidebar();
  renderMain();
  toast(`🚀 Moved to ${dstBoard.title}!`, 'ok');
  return true;
}

// ===== TOGGLE DONE =====
// Checking the circle moves the card to a "Done"-named list (if one exists);
// unchecking moves it back to the first non-done list.
function toggleDone(boardId, cardId) {
  if (!requireEdit()) return;
  const b = state.boards.find(x => x.id === boardId);
  if (!b) return;
  const found = findCardInBoard(b, cardId);
  if (!found) return;
  const { card, list } = found;
  const doneList = b.lists.find(l => listIsDone(l.title));
  if (cardIsDone(card, list)) {
    card.done = false;
    if (doneList && list === doneList) {
      const target = b.lists.find(l => !listIsDone(l.title));
      if (target) {
        doneList.cards = doneList.cards.filter(c => c.id !== cardId);
        target.cards.unshift(card);
        logActivity(card, `Moved from "${doneList.title}" to "${target.title}"`);
      }
    } else {
      logActivity(card, 'Unmarked as done');
    }
    notifyEvent('done', b, card, { text: 'Unmarked as done' });
    save();
    renderMain();
  } else {
    card.done = true;
    if (doneList) {
      list.cards = list.cards.filter(c => c.id !== cardId);
      doneList.cards.push(card);
      logActivity(card, `Marked as done — moved to "${doneList.title}"`);
    } else {
      logActivity(card, 'Marked as done');
    }
    notifyEvent('done', b, card, { text: 'Marked as done' });
    save();
    renderMain();
    toast("✅ Task done!", 'ok');
  }
}

// ===== ADD CARD =====
let addCardListId = null;
function addCard(listId) {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  addCardListId = listId || null;
  const targetList = board.lists.find(l => l.id === addCardListId) || board.lists[0] || null;
  const listLabel = targetList ? ` · ${esc(targetList.title)}` : '';

  const tagsHTML = Object.entries(TAG_LABELS).map(([k,v]) =>
    `<button class="form-tag" data-t="${k}" onclick="togTag(this)">${v}</button>`
  ).join('');

  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">🚀 New Task${listLabel}</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-heading"></i> Title</label>
        <input class="form-i" id="inpTitle" placeholder="What needs to be done?">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-pen"></i> Notes</label>
        <div class="editor-toolbar" id="inpToolbar">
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
        <div class="editor-area" id="inpNotes" contenteditable="true" data-placeholder="Write your notes here..."></div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-tags"></i> Tags</label>
        <div class="form-tags">${tagsHTML}</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-flag"></i> Priority</label>
        <div class="form-prios">
          <button class="form-prio" data-p="low" onclick="togPrio(this)">🟢 Low</button>
          <button class="form-prio sel medium" data-p="medium" onclick="togPrio(this)">🟡 Medium</button>
          <button class="form-prio" data-p="high" onclick="togPrio(this)">🔴 High</button>
        </div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-calendar"></i> Due Date <span style="color:var(--text-faint);font-weight:400">(optional)</span></label>
        <input class="form-i" type="date" id="inpDate">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-list-check"></i> Checklist <span style="color:var(--text-faint);font-weight:400">(optional)</span></label>
        <div class="cl-input-wrap">
          <input class="form-i cl-input" id="inpClInput" placeholder="Add an item..." onkeydown="if(event.key==='Enter')addChecklistItem('inpClInput','inpClList')">
          <button class="cl-add-btn" onclick="addChecklistItem('inpClInput','inpClList')">+</button>
        </div>
        <div class="cl-list" id="inpClList"></div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-paperclip"></i> Attachments <span style="color:var(--text-faint);font-weight:400">(max 50MB each)</span></label>
        <div class="file-upload-zone" onclick="document.getElementById('inpFiles').click()" ondragover="this.classList.add('drag-over');event.preventDefault()" ondragleave="this.classList.remove('drag-over')" ondrop="event.preventDefault();this.classList.remove('drag-over');document.getElementById('inpFiles').files=event.dataTransfer.files;handleFileSelect('inpFiles','inpFilePreview')">
          <i class="fa-solid fa-cloud-arrow-up"></i>
          <span>Click or drag files here</span>
        </div>
        <input type="file" id="inpFiles" multiple style="display:none" onchange="handleFileSelect('inpFiles','inpFilePreview')" accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.mp4,.mp3">
        <div id="inpFilePreview"></div>
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="saveNewCard()">🚀 Add</button>
    </div>
  `);
  setTimeout(() => document.getElementById('inpTitle')?.focus(), 100);
}

async function saveNewCard() {
  const title = document.getElementById('inpTitle').value.trim();
  if (!title) { toast('Please enter a title!', 'err'); return; }
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const list = board.lists.find(l => l.id === addCardListId) || board.lists[0];
  if (!list) { toast('Add a list first!', 'err'); return; }
  const notesEl = document.getElementById('inpNotes');
  const notes = notesEl ? notesEl.innerHTML.trim() : '';
  const desc = notes ? notes.replace(/<[^>]+>/g,'').trim().substring(0,120) : '';
  const tags = [...document.querySelectorAll('.form-tag.sel')].map(el => el.dataset.t);
  const prio = document.querySelector('.form-prio.sel')?.dataset.p || 'medium';
  const due = document.getElementById('inpDate').value || null;

  const cardId = uid();
  const pendingFiles = getPendingFiles('inpFilePreview');
  const checklist = collectChecklist('inpClList');
  const fileRecords = pendingFiles.map(f => ({ id: uid(), cardId, name: f.name, size: f.size, type: f.type, dataUrl: f.dataUrl }));
  const card = {
    id: cardId, title, desc, notes, prio, tags, done: false, due, checklist,
    labels: [], assignees: [], comments: [], fieldValues: {},
    files: fileRecords.map(({ id, name, size, type }) => ({ id, name, size, type })),
    fileCount: fileRecords.length
  };
  list.cards.push(card);
  logActivity(card, `Created in "${list.title}"`);
  notifyEvent('create', board, card, { text: `Created in "${list.title}"` });
  if (card.due && settings.calendarSync) syncCalendarEvent(board, card);
  for (const fileRecord of fileRecords) {
    try {
      await saveFileToDB(fileRecord);
    } catch(e) {
      console.error('Failed to save file:', e);
    }
  }
  // Upload attachments before pushing state, so other devices never see metadata for files that aren't on the server yet
  await Promise.all(fileRecords.map(r => pushFileToRemote(r, board.id)));
  
  save();
  closeModal();
  renderMain();
  toast(`🚀 Added to ${list.title}!`, 'ok');
}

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
          <div class="file-preview-size">${formatFileSize(f.size)}</div>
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
        <div class="editor-area" id="editNotes" contenteditable="true" data-placeholder="Write your notes here...">${card.notes||''}</div>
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
        <input class="form-i" type="date" id="editDue" value="${card.due||''}">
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
        <label class="form-l"><i class="fa-solid fa-paperclip"></i> Attachments <span style="color:var(--text-faint);font-weight:400">(max 50MB each)</span></label>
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
  const due = card.due ? `<span class="card-due">📅 ${card.due}</span>` : '';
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
      ${card.notes ? `<div class="form-g"><label class="form-l">Notes</label><div class="card-notes-preview">${card.notes}</div></div>` : ''}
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
            <div class="file-viewer-size">${formatFileSize(f.size)}</div>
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
      win.document.write(`<div class="fallback"><h2>📎 ${esc(file.name)}</h2><p>${formatFileSize(file.size)}</p><a href="${file.dataUrl}" download="${esc(file.name)}">⬇️ Click to Download</a></div>`);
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
  card.notes = notesEl ? notesEl.innerHTML.trim() : '';
  card.desc = card.notes ? card.notes.replace(/<[^>]+>/g,'').trim().substring(0,120) : '';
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

// ===== SETTINGS =====
function openSettings() {
  const themeCards = Object.entries(THEMES).map(([id, t]) => `
    <div class="theme-card${settings.theme === id ? ' active' : ''}" data-theme-id="${id}" onclick="selectTheme('${id}')">
      <div class="theme-card-emoji">${t.emoji}</div>
      <div class="theme-card-swatches">
        ${t.swatches.map(s => `<div class="theme-card-swatch" style="background:${s}"></div>`).join('')}
      </div>
      <div class="theme-card-name">${t.name}</div>
    </div>
  `).join('');

  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">⚙️ Settings</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-palette"></i> Theme</label>
        <div class="theme-grid">${themeCards}</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-face-smile"></i> Logo Style</label>
        <div class="logo-style-grid">
          <div class="logo-opt${settings.logoStyle==='emoji-name'?' sel':''}" onclick="selLogo(this,'emoji-name')">
            ${THEMES[settings.theme]?.icon || '🚀'} AUS<span class="logo-opt-label">Icon + Name</span>
          </div>
          <div class="logo-opt${settings.logoStyle==='text'?' sel':''}" onclick="selLogo(this,'text')">
            📝<span class="logo-opt-label">Text Only</span>
          </div>
          <div class="logo-opt${settings.logoStyle==='both'?' sel':''}" onclick="selLogo(this,'both')">
            🚀⚡<span class="logo-opt-label">Both Emojis</span>
          </div>
        </div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-quote-right"></i> Personal Quote</label>
        <input class="form-i" id="editQuote" value="${esc(settings.quote)}" placeholder="A line that keeps you shipping...">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-user"></i> Account</label>
        <div class="form-hint" style="margin-bottom:8px">Signed in as <b>${esc(AUTH.username || '—')}</b></div>
        <button class="btn btn-ghost btn-sm" onclick="logout()"><i class="fa-solid fa-right-from-bracket"></i> Log out</button>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-shield-halved"></i> Security</label>
        <div id="secWrap"><div class="form-hint">Loading…</div></div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-cloud-arrow-up"></i> Sync Across Devices</label>
        <label class="switch">
          <input type="checkbox" id="editSync" ${settings.syncEnabled ? 'checked' : ''}>
          <span class="track"></span>
          <span>Cloudflare sync</span>
        </label>
        <div class="form-hint">Boards sync per-account — log in with your username on any device. Turning this off keeps this device local-only.</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-bell"></i> Due-Date Reminders</label>
        <label class="switch">
          <input type="checkbox" id="editReminders" ${settings.reminders !== false ? 'checked' : ''}>
          <span class="track"></span>
          <span>Notify me about overdue &amp; due-today cards</span>
        </label>
        <div class="form-hint">Your browser will ask permission once — reminders fire when you open the app.</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-brands fa-google"></i> Google Calendar</label>
        <div class="form-hint" id="calStatus">Checking…</div>
        <div id="calActions" style="margin:6px 0 10px"></div>
        <label class="switch">
          <input type="checkbox" id="editCalSync" ${settings.calendarSync ? 'checked' : ''}>
          <span class="track"></span>
          <span>Sync due dates to Google Calendar</span>
        </label>
        <div class="form-hint">Card due dates become all-day events in your calendar. Connect once, then toggle this on.</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-link"></i> Worker URL</label>
        <input class="form-i" id="editSyncUrl" value="${esc(settings.syncUrl || '')}" placeholder="https://abbass-workspace-accounts.techmindset-leb.workers.dev">
      </div>
      <div class="form-g">
        <div class="form-hint" style="margin-bottom:6px">${syncStatusText()}</div>
        <button class="btn btn-ghost btn-sm" onclick="syncNow()"><i class="fa-solid fa-rotate"></i> Sync now</button>
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Close</button>
      <button class="btn btn-accent" onclick="saveSettingsModal()">💾 Save</button>
    </div>
  `);
  loadCalendarStatus();
  loadSecurity();
}

// ===== PROFILE (account info · change password) =====
function openProfile() {
  const u = AUTH.username || '';
  const initial = avatarInitial(u);
  const color = avatarColor(u);
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">👤 Profile</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="profile-card">
        <span class="assignee-avatar profile-avatar" style="background:${color}">${esc(initial)}</span>
        <div class="profile-info">
          <div class="profile-name">${esc(u)}</div>
          <div class="form-hint" id="profileEmail">Loading…</div>
          <div class="form-hint" id="profileJoined"></div>
        </div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-key"></i> Change Password</label>
        <input class="form-i" type="password" id="cpCurrent" placeholder="Current password" autocomplete="current-password">
        <input class="form-i" type="password" id="cpNew" placeholder="New password (min 6 characters)" autocomplete="new-password" style="margin-top:8px">
        <input class="form-i" type="password" id="cpConfirm" placeholder="Confirm new password" autocomplete="new-password" style="margin-top:8px" onkeydown="if(event.key==='Enter')changePassword()">
        <button class="btn btn-accent btn-sm" style="margin-top:10px" onclick="changePassword()"><i class="fa-solid fa-key"></i> Update password</button>
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="logout()"><i class="fa-solid fa-right-from-bracket"></i> Log out</button>
      <button class="btn btn-ghost" onclick="closeModal()">Close</button>
    </div>
  `);
  loadProfileInfo();
}

async function loadProfileInfo() {
  const em = document.getElementById('profileEmail');
  const jd = document.getElementById('profileJoined');
  if (!em || !jd) return;
  if (!SYNC.enabled) { em.textContent = 'Offline — log in to see account details'; jd.textContent = ''; return; }
  try {
    const res = await fetch(SYNC.url + '/api/me', { headers: authHeaders() });
    const j = await res.json().catch(() => ({}));
    if (j.email) {
      em.innerHTML = '📧 ' + esc(j.email) + (j.verified
        ? ' <span class="profile-badge ok">✓ verified</span>'
        : ' <span class="profile-badge warn">unverified</span> <button class="btn btn-ghost btn-sm" onclick="resendVerifyFromSettings()">Resend verification email</button>');
    } else {
      em.textContent = 'No email on this account';
    }
    if (j.createdAt) {
      jd.textContent = 'Member since ' + new Date(j.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long' });
    }
  } catch (e) {
    em.textContent = 'Could not reach the sync server';
  }
}

async function changePassword() {
  if (!SYNC.enabled) { toast('Log in to change your password', 'err'); return; }
  const cur = document.getElementById('cpCurrent')?.value || '';
  const nw = document.getElementById('cpNew')?.value || '';
  const cf = document.getElementById('cpConfirm')?.value || '';
  if (!cur || !nw || !cf) { toast('Fill in all three password fields', 'err'); return; }
  if (nw.length < 6) { toast('New password must be at least 6 characters', 'err'); return; }
  if (nw !== cf) { toast('New passwords do not match', 'err'); return; }
  try {
    const res = await fetch(SYNC.url + '/api/change-password', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ currentPassword: cur, newPassword: nw })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { toast(j.error || 'Could not change password', 'err'); return; }
    ['cpCurrent', 'cpNew', 'cpConfirm'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    toast('🔑 Password updated — other devices were signed out', 'ok');
  } catch (e) { toast('Failed: ' + e.message, 'err'); }
}

// ===== GOOGLE CALENDAR (per-user) =====
async function loadCalendarStatus() {
  const st = document.getElementById('calStatus');
  const act = document.getElementById('calActions');
  if (!st || !act) return;
  if (!SYNC.enabled) { st.textContent = 'Log in to use Google Calendar sync'; act.innerHTML = ''; return; }
  try {
    const res = await fetch(SYNC.url + '/api/calendar/status', { headers: authHeaders() });
    const j = await res.json().catch(() => ({}));
    if (j.connected) {
      st.textContent = '✅ Connected' + (j.email ? ' (' + j.email + ')' : '');
      act.innerHTML = '<button class="btn btn-ghost btn-sm" onclick="disconnectCalendar()"><i class="fa-solid fa-unlink"></i> Disconnect</button>';
    } else {
      st.textContent = 'Not connected';
      act.innerHTML = '<button class="btn btn-ghost btn-sm" onclick="connectCalendar()"><i class="fa-brands fa-google"></i> Connect Google Calendar</button>';
    }
  } catch (e) {
    st.textContent = 'Could not reach the sync server';
  }
}

async function connectCalendar() {
  if (!SYNC.url) return;
  const origin = location.origin && location.origin !== 'null' ? location.origin : '';
  try {
    const res = await fetch(SYNC.url + '/api/calendar/connect' + (origin ? '?origin=' + encodeURIComponent(origin) : ''), { headers: authHeaders() });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { toast(j.error || 'Could not start Google Calendar connect', 'err'); return; }
    if (j.url) location.href = j.url;
    else toast('Could not start Google Calendar connect', 'err');
  } catch (e) {
    toast('Connect failed: ' + e.message, 'err');
  }
}

async function disconnectCalendar() {
  try {
    await fetch(SYNC.url + '/api/calendar/disconnect', { method: 'POST', headers: authHeaders() });
    toast('📅 Google Calendar disconnected', 'ok');
  } catch (e) {}
  loadCalendarStatus();
}

// Called at boot: handle the worker's #calendar-connected / #calendar-error bounce-back.
function handleCalendarReturn() {
  const h = location.hash || '';
  if (h.indexOf('calendar-connected') !== -1) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
    toast('📅 Google Calendar connected!', 'ok');
    return true;
  }
  if (h.indexOf('calendar-error=') !== -1) {
    const params = new URLSearchParams(h.slice(1));
    const msg = decodeURIComponent(params.get('calendar-error') || 'Calendar connect failed');
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
    toast(msg, 'err');
    return true;
  }
  return false;
}

// ===== ACCOUNT SECURITY (2FA · sessions · delete) =====
let sec2fa = null; // { secret, otpauth } while confirming
let sec2faOn = false;

async function loadSecurity() {
  const wrap = document.getElementById('secWrap');
  if (!wrap) return;
  const parts = [];
  // 2FA status + active sessions come from /api/me + /api/sessions
  let verified = true, email = '';
  try {
    const res = await fetch(SYNC.url + '/api/me', { headers: authHeaders() });
    const j = await res.json().catch(() => ({}));
    verified = !!j.verified; email = j.email || '';
  } catch (e) {}
  if (!verified && email) {
    parts.push(`<div class="form-hint" style="margin-bottom:8px">⚠️ Email <b>${esc(email)}</b> is not verified yet.</div>
      <button class="btn btn-ghost btn-sm" onclick="resendVerifyFromSettings()"><i class="fa-solid fa-envelope-circle-check"></i> Resend verification email</button>`);
  }
  // 2FA block
  parts.push(`<div class="form-hint" style="margin:10px 0 8px"><b>Two-factor authentication</b> — <span id="sec2faStatus">…</span></div>
    <div id="sec2faArea"></div>`);
  // Sessions block
  parts.push(`<div class="form-hint" style="margin:10px 0 6px"><b>Active sessions</b></div>
    <div id="secSessions"><div class="form-hint">Loading…</div></div>`);
  // Delete block
  parts.push(`<div style="margin-top:12px;border-top:1px solid var(--surface-3);padding-top:10px">
    <button class="btn btn-ghost btn-sm" style="color:#ff6b6b" onclick="openDeleteAccount()"><i class="fa-solid fa-trash-can"></i> Delete my account</button>
  </div>`);
  wrap.innerHTML = parts.join('');
  load2faStatus();
  loadSessions();
}

async function load2faStatus() {
  const st = document.getElementById('sec2faStatus');
  const area = document.getElementById('sec2faArea');
  if (!st || !area) return;
  const res = await fetch(SYNC.url + '/api/me', { headers: authHeaders() }).catch(() => null);
  const j = res ? await res.json().catch(() => ({})) : {};
  sec2faOn = !!j.twofaEnabled;
  st.textContent = sec2faOn ? 'enabled ✅' : 'disabled';
  area.innerHTML = sec2faOn
    ? `<button class="btn btn-ghost btn-sm" onclick="startDisable2fa()"><i class="fa-solid fa-shield"></i> Disable 2FA</button>`
    : `<button class="btn btn-ghost btn-sm" onclick="startEnable2fa()"><i class="fa-solid fa-shield-halved"></i> Enable 2FA</button>`;
}

async function startEnable2fa() {
  try {
    const res = await fetch(SYNC.url + '/api/2fa/enable', { method: 'POST', headers: authHeaders() });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { toast(j.error || 'Could not enable 2FA', 'err'); return; }
    sec2fa = { secret: j.secret, otpauth: j.otpauth };
    const area = document.getElementById('sec2faArea');
    if (area) area.innerHTML = `
      <div class="form-hint" style="margin:6px 0">Scan or type this secret into your authenticator app (Google Authenticator, Authy, 1Password…):</div>
      <code class="sec-secret">${esc(j.secret)}</code>
      <div class="form-hint" style="margin:6px 0"><a href="${esc(j.otpauth)}" style="color:var(--accent)">otpauth:// link</a> · <button class="auth-back" onclick="copy2faSecret()">Copy secret</button></div>
      <input class="form-i" id="sec2faCode" placeholder="6-digit code" inputmode="numeric" maxlength="6" onkeydown="if(event.key==='Enter')confirm2fa()">
      <button class="btn btn-accent btn-sm" onclick="confirm2fa()">Confirm &amp; enable</button>
      <button class="btn btn-ghost btn-sm" onclick="load2faStatus()">Cancel</button>
    `;
  } catch (e) { toast('Enable failed: ' + e.message, 'err'); }
}

function copy2faSecret() {
  if (!sec2fa) return;
  try { navigator.clipboard.writeText(sec2fa.secret); toast('Secret copied', 'ok'); } catch (e) { toast('Copy failed', 'err'); }
}

async function confirm2fa() {
  const code = document.getElementById('sec2faCode')?.value.trim();
  if (!code) return;
  try {
    const res = await fetch(SYNC.url + '/api/2fa/confirm', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ code }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { toast(j.error || 'Incorrect code', 'err'); return; }
    sec2fa = null;
    toast('🔐 2FA enabled!', 'ok');
    load2faStatus();
  } catch (e) { toast('Failed: ' + e.message, 'err'); }
}

async function startDisable2fa() {
  const code = prompt('Enter your current 6-digit code to disable 2FA:');
  if (!code) return;
  try {
    const res = await fetch(SYNC.url + '/api/2fa/disable', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ code }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { toast(j.error || 'Incorrect code', 'err'); return; }
    toast('2FA disabled', 'ok');
    load2faStatus();
  } catch (e) { toast('Failed: ' + e.message, 'err'); }
}

async function loadSessions() {
  const el = document.getElementById('secSessions');
  if (!el) return;
  try {
    const res = await fetch(SYNC.url + '/api/sessions', { headers: authHeaders() });
    const j = await res.json().catch(() => ({}));
    const list = j.sessions || [];
    el.innerHTML = list.length
      ? list.map(s => `
          <div class="share-item">
            <span class="share-name">${esc(s.device)}${s.current ? ' <b>(this device)</b>' : ''}</span>
            <span class="archive-meta">last seen ${new Date(s.lastSeen).toLocaleString()}</span>
            ${s.current ? '' : `<button onclick="revokeSession('${esc(s.token)}')" title="Log out this device"><i class="fa-solid fa-xmark"></i></button>`}
          </div>`).join('')
      : '<div class="form-hint">No active sessions.</div>';
  } catch (e) { el.innerHTML = '<div class="form-hint">Could not load sessions</div>'; }
}

async function revokeSession(token) {
  try {
    const res = await fetch(SYNC.url + '/api/sessions?token=' + encodeURIComponent(token), { method: 'DELETE', headers: authHeaders() });
    if (res.ok) { toast('Session revoked', 'ok'); loadSessions(); }
    else toast('Could not revoke session', 'err');
  } catch (e) { toast('Failed: ' + e.message, 'err'); }
}

async function resendVerifyFromSettings() {
  try {
    await fetch(SYNC.url + '/api/resend-verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: AUTH.username, origin: appOrigin() }) });
    toast('📧 Verification email sent', 'ok');
  } catch (e) { toast('Could not send', 'err'); }
}

function openDeleteAccount() {
  confirm('🗑️', 'Delete your account?', 'All your boards, files and data will be permanently deleted. This cannot be undone.', async () => {
    const pwd = prompt('Type your password to confirm deletion:');
    if (!pwd) return;
    try {
      const res = await fetch(SYNC.url + '/api/account/delete', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ password: pwd }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { toast(j.error || 'Could not delete account', 'err'); return; }
      toast('Account deleted', 'ok');
      clearAuth();
      syncSettings();
      setSyncState('off');
      closeModal();
      showAuthScreen('');
    } catch (e) { toast('Delete failed: ' + e.message, 'err'); }
  });
}

function syncStatusText() {
  if (!SYNC.enabled) return '☁️ Sync is off';
  if (SYNC.state === 'syncing') return '☁️ Syncing…';
  if (SYNC.state === 'error') return '☁️ Last sync failed — check the Worker URL';
  return '☁️ Last synced: ' + (SYNC.lastSync ? new Date(SYNC.lastSync).toLocaleString() : 'never');
}

function selectTheme(id) {
  document.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
  document.querySelector(`.theme-card[data-theme-id="${id}"]`)?.classList.add('active');
  applyTheme(id);
}

function selLogo(el, style) {
  document.querySelectorAll('.logo-opt').forEach(e => e.classList.remove('sel'));
  el.classList.add('sel');
  settings.logoStyle = style;
  renderSidebarHeader();
}

function saveSettingsModal() {
  const q = document.getElementById('editQuote').value.trim();
  if (q) settings.quote = q;

  const remInput = document.getElementById('editReminders');
  if (remInput) {
    settings.reminders = remInput.checked;
    if (remInput.checked) requestNotificationPermission();
  }

  const calSyncInput = document.getElementById('editCalSync');
  if (calSyncInput) settings.calendarSync = calSyncInput.checked;

  const syncInput = document.getElementById('editSync');
  const syncUrlInput = document.getElementById('editSyncUrl');
  if (syncInput) {
    settings.syncEnabled = syncInput.checked;
    settings.syncUrl = (syncUrlInput ? syncUrlInput.value : '').trim();
    const wasOn = SYNC.enabled;
    syncSettings();
    if (SYNC.enabled && !wasOn) {
      setTimeout(() => { syncPull(); }, 300);
    } else if (!SYNC.enabled) {
      setSyncState('off');
    }
  }

  saveSettings();
  renderSidebarHeader();
  closeModal();
  toast('💾 Settings saved!', 'ok');
}

// ===== BOARD CRUD =====
function addBoard() {
  const colorsHTML = COLORS.map(c =>
    `<div class="color-opt" style="background:${COLOR_HEX[c]}" data-c="${c}" onclick="selCol(this)"></div>`
  ).join('');

  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">🚀 New Board</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-heading"></i> Name</label>
        <input class="form-i" id="newBoardName" placeholder="e.g., New Project">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-face-smile"></i> Icon</label>
        <input class="form-i" id="newBoardIcon" value="📋" maxlength="2">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-palette"></i> Color</label>
        <div class="color-picker">${colorsHTML}</div>
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="saveNewBoard()">✨ Create</button>
    </div>
  `);
  document.querySelector('.color-opt')?.classList.add('sel');
}

function saveNewBoard() {
  const name = document.getElementById('newBoardName').value.trim();
  if (!name) { toast('Please enter a name!', 'err'); return; }
  const icon = document.getElementById('newBoardIcon').value.trim() || '📋';
  const color = document.querySelector('.color-opt.sel')?.dataset.c || 'mint';
  const b = {
    id: uid(), title: name, icon, color, bg: 'default', fields: [], owner: AUTH.username || '',
    lists: [
      { id: uid(), title: 'To Do', cards: [] },
      { id: uid(), title: 'In Progress', cards: [] },
      { id: uid(), title: 'Done', cards: [] }
    ]
  };
  state.boards.push(b);
  save();
  closeModal();
  activeBoardId = b.id;
  renderSidebar();
  if (currentView === 'tasks') renderMain();
}

async function editBoard() {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  editingFields = JSON.parse(JSON.stringify(board.fields || []));
  const isOwner = !board.owner || board.owner === AUTH.username;
  const shares = isOwner ? await fetchBoardShares(board.id) : [];
  const colorsHTML = COLORS.map(c =>
    `<div class="color-opt${board.color===c?' sel':''}" style="background:${COLOR_HEX[c]}" data-c="${c}" onclick="selCol(this)"></div>`
  ).join('');
  const bgHTML = Object.entries(BOARD_BGS).map(([k, v]) =>
    `<button class="board-bg-opt${(board.bg || 'default') === k ? ' sel' : ''}" data-bg="${k}" style="${v ? `background:${v}` : 'background:var(--bg-2)'}" onclick="selBoardBg(this)" title="${BG_LABELS[k] || k}"></button>`
  ).join('');

  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">✏️ Edit Board</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-heading"></i> Name</label>
        <input class="form-i" id="editBoardName" value="${esc(board.title)}">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-face-smile"></i> Icon</label>
        <input class="form-i" id="editBoardIcon" value="${board.icon}" maxlength="2">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-palette"></i> Color</label>
        <div class="color-picker">${colorsHTML}</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-image"></i> Background</label>
        <div class="board-bg-picker">${bgHTML}</div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-table-columns"></i> Custom Fields <span style="color:var(--text-faint);font-weight:400">(CRM-style data on cards)</span></label>
        <div class="field-list" id="editFieldsList"></div>
        <div class="field-add">
          <input class="form-i" id="newFieldName" placeholder="Field name (e.g., Client, Budget, Status)" onkeydown="if(event.key==='Enter')addField()">
          <select class="form-i" id="newFieldType">
            <option value="text">Text</option>
            <option value="number">Number</option>
            <option value="date">Date</option>
            <option value="dropdown">Dropdown</option>
          </select>
          <input class="form-i" id="newFieldOptions" placeholder="Dropdown options (comma-separated)">
          <button class="cl-add-btn" onclick="addField()" title="Add field">+</button>
        </div>
      </div>
      ${isOwner ? `
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-user-group"></i> Share Board</label>
        <div class="cl-input-wrap">
          <input class="form-i cl-input" id="shareUsername" placeholder="Username to share with…" onkeydown="if(event.key==='Enter')shareBoardWith()">
          <select class="form-i share-role-select" id="shareRole" title="Role for the new member">
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
          </select>
          <button class="cl-add-btn" onclick="shareBoardWith()">+</button>
        </div>
        <div class="share-list" id="shareList"></div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-paper-plane"></i> Integrations <span style="color:var(--text-faint);font-weight:400">(Slack · Discord · Teams · email)</span></label>
        <div id="intgWrap"><div class="form-hint">Loading…</div></div>
      </div>` : `<div class="form-hint">Shared with you by <b>${esc(board.owner || '')}</b></div>`}
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="saveEditBoard()">💾 Save</button>
    </div>
  `);
  renderFieldsList('editFieldsList');
  if (isOwner) {
    renderShareList('shareList', shares);
    if (SYNC.enabled) loadIntegrations(board.id);
  }
}

// ===== INTEGRATIONS (webhook + email config for a board) =====
async function loadIntegrations(boardId) {
  const wrap = document.getElementById('intgWrap');
  if (!wrap) return;
  const cfg = { webhookUrl: '', webhookType: 'slack', notifyEmail: '', notifyCreate: 1, notifyMove: 1, notifyAssign: 1, notifyDue: 1 };
  try {
    const res = await fetch(SYNC.url + '/api/integrations?boardId=' + encodeURIComponent(boardId), { headers: authHeaders() });
    if (res.ok) Object.assign(cfg, await res.json());
  } catch (e) {}
  wrap.innerHTML = `
    <select class="form-i" id="intgType" style="margin-bottom:8px">
      <option value="slack"${cfg.webhookType === 'slack' ? ' selected' : ''}>Slack</option>
      <option value="discord"${cfg.webhookType === 'discord' ? ' selected' : ''}>Discord</option>
      <option value="teams"${cfg.webhookType === 'teams' ? ' selected' : ''}>Microsoft Teams</option>
    </select>
    <input class="form-i" id="intgWebhook" value="${esc(cfg.webhookUrl || '')}" placeholder="Webhook URL (Slack / Discord / Teams)" style="margin-bottom:8px">
    <input class="form-i" id="intgEmail" value="${esc(cfg.notifyEmail || '')}" placeholder="Email for alerts (optional)" style="margin-bottom:8px">
    <div class="intg-toggles">
      ${[['notifyCreate', 'Card created'], ['notifyMove', 'Card moved'], ['notifyAssign', 'Assigned'], ['notifyDue', 'Due soon / overdue']].map(([k, label]) => `
        <label class="switch"><input type="checkbox" id="${k}" ${cfg[k] ? 'checked' : ''}><span class="track"></span><span>${label}</span></label>`).join('')}
    </div>
    <button class="btn btn-ghost btn-sm" onclick="saveIntegrations()"><i class="fa-solid fa-floppy-disk"></i> Save</button>
    <button class="btn btn-ghost btn-sm" onclick="testIntegrations()"><i class="fa-solid fa-paper-plane"></i> Send test</button>
  `;
}

async function saveIntegrations() {
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board || !SYNC.enabled) { toast('Cloud sync is off — log in first', 'err'); return; }
  const body = {
    boardId: board.id,
    webhookUrl: document.getElementById('intgWebhook')?.value || '',
    webhookType: document.getElementById('intgType')?.value || 'slack',
    notifyEmail: document.getElementById('intgEmail')?.value || '',
    notifyCreate: document.getElementById('notifyCreate')?.checked ? 1 : 0,
    notifyMove: document.getElementById('notifyMove')?.checked ? 1 : 0,
    notifyAssign: document.getElementById('notifyAssign')?.checked ? 1 : 0,
    notifyDue: document.getElementById('notifyDue')?.checked ? 1 : 0,
  };
  try {
    const res = await fetch(SYNC.url + '/api/integrations', { method: 'PUT', headers: authHeaders(), body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { toast(j.error || 'Could not save integrations', 'err'); return; }
    toast('🔔 Integrations saved!', 'ok');
  } catch (e) { toast('Save failed: ' + e.message, 'err'); }
}

async function testIntegrations() {
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board || !SYNC.enabled) { toast('Cloud sync is off — log in first', 'err'); return; }
  await saveIntegrations();
  try {
    const res = await fetch(SYNC.url + '/api/event', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ boardId: board.id, type: 'create', cardTitle: 'Test notification', boardTitle: board.title, text: 'This is a test from the Integrations panel' })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { toast(j.error || 'Test failed', 'err'); return; }
    if (j.delivered && (j.delivered.webhook || j.delivered.email)) toast('✅ Test notification sent!', 'ok');
    else toast('No channels configured yet — add a webhook or email', 'info');
  } catch (e) { toast('Test failed: ' + e.message, 'err'); }
}

// ===== BOARD SHARING =====
async function fetchBoardShares(boardId) {
  if (!SYNC.enabled) return [];
  try {
    const res = await fetch(SYNC.url + '/api/shares?boardId=' + encodeURIComponent(boardId), { headers: authHeaders() });
    if (!res.ok) return [];
    const j = await res.json();
    return j.shares || [];
  } catch (e) { return []; }
}
function renderShareList(listId, shares) {
  const el = document.getElementById(listId);
  if (!el) return;
  el.innerHTML = shares.length ? shares.map(u => {
    const name = u.username || u;
    const role = u.role || 'editor';
    return `
    <div class="share-item">
      <span class="assignee-avatar" style="background:${avatarColor(name)}">${esc(avatarInitial(name))}</span>
      <span class="share-name">${esc(name)}</span>
      <select class="share-role" onchange="setShareRole('${esc(name)}', this.value)" title="Role">
        <option value="editor"${role === 'editor' ? ' selected' : ''}>Editor</option>
        <option value="viewer"${role === 'viewer' ? ' selected' : ''}>Viewer</option>
      </select>
      <button onclick="removeShare('${esc(name)}')" title="Unshare"><i class="fa-solid fa-xmark"></i></button>
    </div>
  `;
  }).join('') : '<div class="comment-empty">Not shared with anyone yet.</div>';
}
async function setShareRole(username, role) {
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const res = await fetch(SYNC.url + '/api/share', {
    method: 'POST', headers: authHeaders(),
    body: JSON.stringify({ boardId: board.id, username, role })
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) { toast(j.error || 'Could not update role', 'err'); renderShareList('shareList', await fetchBoardShares(board.id)); return; }
  toast('👥 ' + username + ' is now ' + (role === 'viewer' ? 'a Viewer' : 'an Editor'), 'ok');
}
async function shareBoardWith() {
  const inp = document.getElementById('shareUsername');
  if (!inp) return;
  const username = inp.value.trim();
  if (!username) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const role = document.getElementById('shareRole')?.value === 'viewer' ? 'viewer' : 'editor';
  try {
    const res = await fetch(SYNC.url + '/api/share', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ boardId: board.id, username, role })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { toast(j.error || 'Share failed', 'err'); return; }
    inp.value = '';
    toast('👥 Shared with ' + username + ' (' + (role === 'viewer' ? 'Viewer' : 'Editor') + ')', 'ok');
    renderShareList('shareList', await fetchBoardShares(board.id));
  } catch (e) { toast('Share failed: ' + e.message, 'err'); }
}
async function removeShare(username) {
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const res = await fetch(SYNC.url + '/api/share?boardId=' + encodeURIComponent(board.id) + '&username=' + encodeURIComponent(username), {
    method: 'DELETE', headers: authHeaders()
  });
  if (res.ok) renderShareList('shareList', await fetchBoardShares(board.id));
  else toast('Could not unshare', 'err');
}

function selBoardBg(el) {
  el.parentElement.querySelectorAll('.board-bg-opt').forEach(e => e.classList.remove('sel'));
  el.classList.add('sel');
}

function saveEditBoard() {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const name = document.getElementById('editBoardName').value.trim();
  if (!name) { toast('Name cannot be empty!', 'err'); return; }
  board.title = name;
  board.icon = document.getElementById('editBoardIcon').value.trim() || '📋';
  board.color = document.querySelector('.color-picker .color-opt.sel')?.dataset.c || board.color;
  board.bg = document.querySelector('.board-bg-picker .board-bg-opt.sel')?.dataset.bg || board.bg || 'default';
  board.fields = editingFields;
  save();
  closeModal();
  renderSidebar();
  if (currentView === 'tasks') renderMain();
}

function delBoard() {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  if (board.owner && board.owner !== AUTH.username) { toast('Only the owner can delete a shared board', 'err'); return; }
  confirm('🗑️', 'Delete this board?', `"${esc(board.title)}" and its ${boardCardCount(board)} tasks will be lost.`, () => {
    if (SYNC.enabled && board.id) {
      fetch(SYNC.url + '/api/board?boardId=' + encodeURIComponent(board.id), { method: 'DELETE', headers: authHeaders() }).catch(() => {});
    }
    state.boards = state.boards.filter(b => b.id !== activeBoardId);
    activeBoardId = state.boards[0]?.id || null;
    save();
    closeModal();
    renderSidebar();
    if (currentView === 'tasks') renderMain();
  });
}

// ===== LISTS (Trello columns) =====
function addList() {
  if (!requireEdit()) return;
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">📋 New List</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-heading"></i> List name</label>
        <input class="form-i" id="newListName" placeholder="e.g., To Do, In Progress, Review, Done" onkeydown="if(event.key==='Enter')saveNewList()">
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="saveNewList()">📋 Add list</button>
    </div>
  `);
  setTimeout(() => document.getElementById('newListName')?.focus(), 100);
}

function saveNewList() {
  if (!requireEdit()) return;
  const name = document.getElementById('newListName').value.trim();
  if (!name) { toast('Please enter a name!', 'err'); return; }
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  board.lists.push({ id: uid(), title: name, cards: [] });
  save();
  closeModal();
  renderMain();
  toast('📋 List added!', 'ok');
}

function renameList(listId) {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const list = board.lists.find(l => l.id === listId);
  if (!list) return;
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">✏️ Rename List</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-heading"></i> List name</label>
        <input class="form-i" id="renameListName" value="${esc(list.title)}" onkeydown="if(event.key==='Enter')saveRenameList('${listId}')">
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="saveRenameList('${listId}')">💾 Save</button>
    </div>
  `);
  setTimeout(() => { const el = document.getElementById('renameListName'); if (el) { el.focus(); el.select(); } }, 100);
}

function saveRenameList(listId) {
  if (!requireEdit()) return;
  const name = document.getElementById('renameListName').value.trim();
  if (!name) { toast('Name cannot be empty!', 'err'); return; }
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const list = board.lists.find(l => l.id === listId);
  if (!list) return;
  list.title = name;
  save();
  closeModal();
  renderMain();
  toast('📋 List renamed!', 'ok');
}

function delList(listId) {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const list = board.lists.find(l => l.id === listId);
  if (!list) return;
  const n = list.cards.length;
  const extra = n > 0 ? ` Its ${n} card${n > 1 ? 's' : ''} will move to the first list.` : '';
  confirm('🗑️', 'Delete this list?', `"${esc(list.title)}" will be removed.${extra}`, () => {
    const idx = board.lists.findIndex(l => l.id === listId);
    if (idx === -1) return;
    const [removed] = board.lists.splice(idx, 1);
    if (removed.cards.length && board.lists.length) {
      board.lists[0].cards.push(...removed.cards);
    }
    save();
    closeModal();
    renderMain();
    toast('List deleted');
  });
}

// ===== BOARD ACTIVITY FEED =====
function openActivityFeed() {
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const entries = [];
  board.lists.forEach(list => (list.cards || []).forEach(card =>
    (card.activity || []).forEach(a => entries.push({ text: a.text, card: card.title, list: list.title, at: a.at }))
  ));
  entries.sort((a, b) => (b.at || 0) - (a.at || 0));
  const top = entries.slice(0, 100);
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">🕘 Board Activity · ${esc(board.title)}</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      ${top.length ? `<div class="feed-list">${top.map(e => `
        <div class="feed-item">
          <span class="feed-icon"><i class="fa-solid fa-clock-rotate-left"></i></span>
          <div class="comment-body">
            <div class="feed-text"><strong>${esc(e.card)}</strong> — ${esc(e.text)}</div>
            <div class="comment-meta">${esc(e.list)} · ${fmtCommentTime(e.at)}</div>
          </div>
        </div>
      `).join('')}</div>`
      : '<div class="comment-empty">No activity yet — moves, edits and comments will show up here automatically.</div>'}
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Close</button>
    </div>
  `);
}

// ===== LIST MENU & QUICK ADD =====
function toggleListMenu(ev, listId) {
  ev.stopPropagation();
  document.querySelectorAll('.kanban-list-menu-pop').forEach(p => {
    p.style.display = (p.id === 'listMenu_' + listId && p.style.display === 'none') ? 'block' : 'none';
  });
}

document.addEventListener('click', () => {
  document.querySelectorAll('.kanban-list-menu-pop').forEach(p => { p.style.display = 'none'; });
});

function toggleQuickAdd(listId) {
  const box = document.getElementById('quickAdd_' + listId);
  if (!box) return;
  const show = box.style.display === 'none';
  box.style.display = show ? 'block' : 'none';
  if (show) setTimeout(() => document.getElementById('quickTitle_' + listId)?.focus(), 50);
}

function quickAddCard(listId) {
  if (!requireEdit()) return;
  const board = state.boards.find(b => b.id === activeBoardId);
  if (!board) return;
  const list = board.lists.find(l => l.id === listId);
  if (!list) return;
  const title = document.getElementById('quickTitle_' + listId).value.trim();
  if (!title) { toast('Please enter a title!', 'err'); return; }
  const card = { id: uid(), title, desc: '', prio: 'medium', tags: [], done: false, due: null, checklist: [], notes: '', labels: [], assignees: [], comments: [], fieldValues: {} };
  list.cards.push(card);
  logActivity(card, `Created in "${list.title}"`);
  notifyEvent('create', board, card, { text: `Created in "${list.title}"` });
  save();
  renderMain();
  toast('✨ Card added!', 'ok');
}

// ===== MODAL =====
function showModal(html) {
  const o = document.getElementById('modalOverlay');
  const content = document.getElementById('modalContent');
  content.innerHTML = html;
  content.setAttribute('role', 'dialog');
  content.setAttribute('aria-modal', 'true');
  o.classList.add('active');
  document.body.style.overflow = 'hidden';
  trapFocus(o);
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
  document.body.style.overflow = '';
  releaseFocus();
}

// ===== RICH TEXT EDITOR =====
function fmtCmd(cmd, val) {
  document.execCommand(cmd, false, val || null);
  const active = document.activeElement;
  if (active && active.classList.contains('editor-area')) {
    active.focus();
  }
}

function trapFocus(c) {
  if (focusHandler) { document.removeEventListener('keydown', focusHandler); focusHandler = null; }
  const f = c.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])');
  if (!f.length) return;
  const first = f[0], last = f[f.length-1];
  setTimeout(() => first.focus(), 50);
  focusHandler = function(e) {
    if (e.key !== 'Tab') return;
    if (!document.getElementById('modalOverlay').classList.contains('active')) return;
    if (e.shiftKey) { if (document.activeElement === first) { e.preventDefault(); last.focus(); } }
    else { if (document.activeElement === last) { e.preventDefault(); first.focus(); } }
  };
  document.addEventListener('keydown', focusHandler);
}

function releaseFocus() {
  if (focusHandler) { document.removeEventListener('keydown', focusHandler); focusHandler = null; }
}

function togTag(el) { el.classList.toggle('sel'); }

// ===== CHECKLIST HELPERS =====
function addChecklistItem(inputId, listId) {
  const input = document.getElementById(inputId);
  const text = input.value.trim();
  if (!text) return;
  const list = document.getElementById(listId);
  if (!list) return;
  const id = uid();
  list.insertAdjacentHTML('beforeend', `<div class="cl-item" data-cl-id="${id}">
    <div class="cl-check" onclick="toggleClItem(this)"></div>      <span class="cl-text" ondblclick="editClItem(this.closest('.cl-item'))">${esc(text)}</span>
    <button class="cl-remove" onclick="removeClItem(this)" title="Remove"><i class="fa-solid fa-xmark"></i></button>
  </div>`);
  input.value = '';
  input.focus();
}

function toggleClItem(el) {
  if (!requireEdit()) return;
  el.classList.toggle('done');
  el.closest('.cl-item').classList.toggle('done');
}

function editClItem(el) {
  const span = el.querySelector('.cl-text');
  if (!span) return;
  const old = span.textContent;
  const input = document.createElement('input');
  input.className = 'cl-edit-input';
  input.value = old;
  input.setAttribute('data-cl-original', old);
  span.replaceWith(input);
  input.focus();
  input.select();

  function saveEdit() {
    const val = input.value.trim();
    const newSpan = document.createElement('span');
    newSpan.className = 'cl-text';
    newSpan.textContent = val || old;
    newSpan.ondblclick = function() { editClItem(this.closest('.cl-item')); };
    input.replaceWith(newSpan);
  }

  input.addEventListener('blur', saveEdit);
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
    if (e.key === 'Escape') { input.value = input.getAttribute('data-cl-original'); input.blur(); }
  });
}

function removeClItem(el) {
  el.closest('.cl-item').remove();
}

function collectChecklist(listId) {
  const list = document.getElementById(listId);
  if (!list) return [];
  return Array.from(list.querySelectorAll('.cl-item')).map(el => {
    const textEl = el.querySelector('.cl-text') || el.querySelector('.cl-edit-input');
    return {
      id: el.dataset.clId,
      text: textEl ? (textEl.value || textEl.textContent || '').trim() : '',
      done: el.querySelector('.cl-check').classList.contains('done')
    };
  });
}

function renderChecklistItems(items, listId) {
  const list = document.getElementById(listId);
  if (!list) return;
  list.innerHTML = (items || []).map(item =>
    `<div class="cl-item${item.done ? ' done' : ''}" data-cl-id="${item.id}">
      <div class="cl-check${item.done ? ' done' : ''}" onclick="toggleClItem(this)"></div>
      <span class="cl-text" ondblclick="editClItem(this.closest('.cl-item'))">${esc(item.text)}</span>
      <button class="cl-remove" onclick="removeClItem(this)" title="Remove"><i class="fa-solid fa-xmark"></i></button>
    </div>`
  ).join('');
}

function togPrio(el) { el.parentElement.querySelectorAll('.form-prio').forEach(e => e.classList.remove('sel','high','medium','low')); el.classList.add('sel',el.dataset.p); }
function selCol(el) { el.parentElement.querySelectorAll('.color-opt').forEach(e => e.classList.remove('sel')); el.classList.add('sel'); }

// ===== LABELS / ASSIGNEES / COMMENTS HELPERS =====
function selLabelColor(el) {
  editingLabelColor = el.dataset.c;
  el.parentElement.querySelectorAll('.label-color-opt').forEach(x => x.classList.remove('sel'));
  el.classList.add('sel');
}
function addLabelChip() {
  const inp = document.getElementById('editLabelName');
  if (!inp) return;
  const name = inp.value.trim();
  if (!name) return;
  editingLabels.push({ name, color: editingLabelColor });
  inp.value = '';
  renderLabelsList('editLabelsList');
}
function removeLabelChip(i) {
  editingLabels.splice(i, 1);
  renderLabelsList('editLabelsList');
}
function renderLabelsList(listId) {
  const el = document.getElementById(listId);
  if (!el) return;
  el.innerHTML = editingLabels.length ? editingLabels.map((l, i) =>
    `<span class="card-label" style="background:${l.color}22;color:${l.color};border-color:${l.color}66">${esc(l.name)}<button onclick="removeLabelChip(${i})" title="Remove label">✕</button></span>`
  ).join('') : '';
}
function addAssignee() {
  const inp = document.getElementById('editAssigneeInput');
  if (!inp) return;
  const name = inp.value.trim();
  if (!name) return;
  if (!editingAssignees.includes(name)) editingAssignees.push(name);
  renderAssigneesList('editAssigneesList');
  if (inp.tagName === 'SELECT') {
    // Rebuild the dropdown so already-assigned users can't be picked twice
    const remaining = KNOWN_USERS.filter(n => !editingAssignees.includes(n));
    inp.innerHTML = `<option value="">Assign a user…</option>` + remaining.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
  } else {
    inp.value = '';
  }
}
function removeAssignee(i) {
  editingAssignees.splice(i, 1);
  renderAssigneesList('editAssigneesList');
}
function renderAssigneesList(listId) {
  const el = document.getElementById(listId);
  if (!el) return;
  el.innerHTML = editingAssignees.length ? editingAssignees.map((n, i) =>
    `<span class="assignee-chip"><span class="assignee-avatar" style="background:${avatarColor(n)}">${esc(avatarInitial(n))}</span>${esc(n)}<button onclick="removeAssignee(${i})" title="Remove">✕</button></span>`
  ).join('') : '';
}
function addComment() {
  if (!requireEdit()) return;
  const inp = document.getElementById('editCommentInput');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return;
  const at = Date.now();
  editingComments.push({ id: uid(), text, at });
  if (!Array.isArray(editingActivity)) editingActivity = [];
  editingActivity.push({ id: uid(), text: 'Added a comment', at });
  inp.value = '';
  renderCommentsList('editCommentsList');
}
function delComment(id) {
  editingComments = editingComments.filter(c => c.id !== id);
  renderCommentsList('editCommentsList');
}
function fmtCommentTime(at) {
  const diff = Date.now() - at;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
  if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
  const d = new Date(at);
  const opts = { month: 'short', day: 'numeric' };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString(undefined, opts);
}
function renderCommentsList(listId) {
  const el = document.getElementById(listId);
  if (!el) return;
  // Merge comments + automatic activity into one timeline (newest first, like Trello)
  const items = [];
  editingComments.forEach(c => items.push({ kind: 'comment', id: c.id, text: c.text, at: c.at }));
  (editingActivity || []).forEach(a => items.push({ kind: 'activity', id: a.id, text: a.text, at: a.at }));
  items.sort((a, b) => (b.at || 0) - (a.at || 0));
  el.innerHTML = items.length ? items.map(it => it.kind === 'comment'
    ? `
    <div class="comment-item">
      <span class="comment-avatar">A</span>
      <div class="comment-body">
        <div class="comment-text">${esc(it.text)}</div>
        <div class="comment-meta">${esc(AUTH.username || 'AUS')} · ${fmtCommentTime(it.at)}</div>
      </div>
      <button class="comment-del" onclick="delComment('${it.id}')" title="Delete comment"><i class="fa-regular fa-trash-can"></i></button>
    </div>`
    : `
    <div class="activity-item">
      <span class="activity-icon"><i class="fa-solid fa-clock-rotate-left"></i></span>
      <div class="comment-body">
        <div class="activity-text">${esc(it.text)}</div>
        <div class="comment-meta">${esc(AUTH.username || 'AUS')} · ${fmtCommentTime(it.at)}</div>
      </div>
    </div>`
  ).join('') : '<div class="comment-empty">No activity yet — moves and edits show up here automatically.</div>';
}

function confirm(icon, title, text, cb) {
  showModal(`
    <div class="confirm">
      <div class="modal-b">
        <div class="confirm-icon">${icon}</div>
        <div class="confirm-title">${title}</div>
        <div class="confirm-text">${text}</div>
      </div>
      <div class="modal-f">
        <button class="btn btn-ghost" onclick="cancelConfirm()">Cancel</button>
        <button class="btn btn-danger" onclick="execConfirm()">Delete</button>
      </div>
    </div>
  `);
  confirmCb = cb;
}
function execConfirm() { if (confirmCb) confirmCb(); confirmCb = null; }
function cancelConfirm() { confirmCb = null; closeModal(); }

// ====================================================================
// 📅 CALENDAR VIEW
// ====================================================================

function renderCalendar() {
  if (currentView !== 'calendar') return;

  const { year, month, selectedDate } = calendarState;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const dateTasks = {};
  state.boards.forEach(board => {
    board.lists.forEach(list => {
      list.cards.forEach(card => {
        if (card.due) {
          if (!dateTasks[card.due]) dateTasks[card.due] = [];
          dateTasks[card.due].push({ ...card, done: cardIsDone(card, list), boardName: board.title, boardIcon: board.icon, boardColor: board.color, boardId: board.id });
        }
      });
    });
  });

  const today = new Date().toISOString().split('T')[0];

  let dayCells = '';
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  for (let i = 0; i < totalCells; i++) {
    let dayNum, dateStr, isOtherMonth = false;

    if (i < firstDay) {
      dayNum = daysInPrevMonth - firstDay + i + 1;
      const prevMonth = month - 1;
      const prevYear = prevMonth < 0 ? year - 1 : year;
      const actualMonth = prevMonth < 0 ? 11 : prevMonth;
      dateStr = `${prevYear}-${String(actualMonth + 1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`;
      isOtherMonth = true;
    } else if (i >= firstDay + daysInMonth) {
      dayNum = i - firstDay - daysInMonth + 1;
      const nextMonth = month + 1;
      const nextYear = nextMonth > 11 ? year + 1 : year;
      const actualMonth = nextMonth > 11 ? 0 : nextMonth;
      dateStr = `${nextYear}-${String(actualMonth + 1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`;
      isOtherMonth = true;
    } else {
      dayNum = i - firstDay + 1;
      dateStr = `${year}-${String(month + 1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`;
    }

    const isToday = dateStr === today;
    const isSelected = selectedDate === dateStr;
    const tasksForDate = dateTasks[dateStr] || [];

    let dotsHTML = '';
    if (tasksForDate.length > 0) {
      const showDots = tasksForDate.slice(0, 4);
      dotsHTML = `<div class="calendar-day-tasks">${showDots.map(t => {
        let dotClass = t.prio === 'high' ? 'high' : t.prio === 'medium' ? 'medium' : 'low';
        if (t.done) dotClass = 'done';
        if (dateStr < today && !t.done) dotClass = 'overdue';
        return `<span class="calendar-day-dot ${dotClass}" title="${esc(t.title)}"></span>`;
      }).join('')}${tasksForDate.length > 4 ? '<span style="font-size:9px;color:var(--text-faint)">+'+(tasksForDate.length-4)+'</span>' : ''}</div>`;
    }

    dayCells += `
      <div class="calendar-day${isOtherMonth ? ' other-month' : ''}${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}" onclick="selectDate('${dateStr}')">
        <span class="day-number">${dayNum}</span>
        ${dotsHTML}
      </div>
    `;
  }

  let taskListHTML = '';
  if (selectedDate && dateTasks[selectedDate]) {
    const tasks = dateTasks[selectedDate];
    taskListHTML = `
      <div class="calendar-task-list">
        <div class="calendar-task-list-title">📅 Tasks for ${selectedDate}</div>
        ${tasks.length === 0 ? '<div class="empty-state" style="padding:20px"><div class="empty-state-icon" style="font-size:24px">🚀</div><div class="empty-state-text" style="font-size:13px">No tasks due this day</div></div>' : tasks.map(t => `
          <div class="calendar-task-card" onclick="switchView('tasks');switchBoard('${t.boardId}')">
            <span class="board-icon">${t.boardIcon}</span>
            <span class="task-card-title${t.done ? ' task-card-done' : ''}">${esc(t.title)}</span>
            <span class="task-card-board">${esc(t.boardName)}</span>
          </div>
        `).join('')}
      </div>
    `;
  } else if (selectedDate) {
    taskListHTML = `
      <div class="calendar-task-list">
        <div class="calendar-task-list-title">📅 Tasks for ${selectedDate}</div>
        <div class="empty-state" style="padding:20px"><div class="empty-state-icon" style="font-size:24px">🚀</div><div class="empty-state-text" style="font-size:13px">No tasks due this day</div></div>
      </div>
    `;
  }

  document.getElementById('mainContent').innerHTML = `
    <div class="calendar-view">
      <div class="calendar-header">
        <div class="calendar-header-left">
          <button class="calendar-nav-btn" onclick="calendarMonth(-1)"><i class="fa-solid fa-chevron-left"></i></button>
          <div class="calendar-title">${MONTHS[month]} ${year}</div>
          <button class="calendar-nav-btn" onclick="calendarMonth(1)"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
        <button class="calendar-today-btn" onclick="calendarToday()">Today</button>
      </div>
      <div class="calendar-grid">
        <div class="calendar-weekdays">
          ${WEEKDAYS.map(d => `<div class="calendar-weekday">${d}</div>`).join('')}
        </div>
        <div class="calendar-days">${dayCells}</div>
      </div>
      ${taskListHTML}
    </div>
  `;
}

function calendarMonth(delta) {
  calendarState.month += delta;
  if (calendarState.month > 11) { calendarState.month = 0; calendarState.year++; }
  else if (calendarState.month < 0) { calendarState.month = 11; calendarState.year--; }
  renderCalendar();
}

function calendarToday() {
  const now = new Date();
  calendarState.year = now.getFullYear();
  calendarState.month = now.getMonth();
  calendarState.selectedDate = now.toISOString().split('T')[0];
  renderCalendar();
}

function selectDate(dateStr) {
  calendarState.selectedDate = calendarState.selectedDate === dateStr ? null : dateStr;
  renderCalendar();
}

// ====================================================================
// 🔑 LICENSES — SaaS license & hardware-ID tracking
// ====================================================================

const LICENSE_WARN_DAYS = 14; // flag a license as "expiring" this many days before expiry

function licenseStatus(l) {
  if (!l.expires) return { key: 'none', label: 'No expiry', cls: 'st-life' };
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const exp = new Date(l.expires + 'T00:00:00');
  const days = Math.round((exp - now) / 86400000);
  if (days < 0) return { key: 'expired', label: `Expired ${-days}d ago`, cls: 'st-expired', days };
  if (days === 0) return { key: 'expiring', label: 'Expires today', cls: 'st-expiring', days };
  if (days <= LICENSE_WARN_DAYS) return { key: 'expiring', label: `Expires in ${days}d`, cls: 'st-expiring', days };
  return { key: 'active', label: `${days}d left`, cls: 'st-active', days };
}

function renderLicenses() {
  if (currentView !== 'licenses') return;
  const lic = state.licenses || [];

  const stats = { total: lic.length, active: 0, expiring: 0, expired: 0, none: 0 };
  lic.forEach(l => { stats[licenseStatus(l).key]++; });

  const sorted = [...lic].sort((a, b) => {
    const o = { expired: 0, expiring: 1, none: 2, active: 3 };
    const d = (o[licenseStatus(a).key] ?? 4) - (o[licenseStatus(b).key] ?? 4);
    if (d !== 0) return d;
    return (a.expires || '9999').localeCompare(b.expires || '9999');
  });

  const banner = (stats.expired > 0 || stats.expiring > 0) ? `
    <div class="lic-banner">
      <i class="fa-solid fa-triangle-exclamation"></i>
      <div class="lic-banner-t">
        <strong>${stats.expired > 0 ? stats.expired + ' license' + (stats.expired > 1 ? 's' : '') + ' expired' : ''}${stats.expired > 0 && stats.expiring > 0 ? ' · ' : ''}${stats.expiring > 0 ? stats.expiring + ' expiring within ' + LICENSE_WARN_DAYS + ' days' : ''}</strong>
        <span>Renew before they lapse — see the list below.</span>
      </div>
    </div>
  ` : '';

  const rows = sorted.length ? sorted.map(l => {
    const st = licenseStatus(l);
    return `
      <div class="lic-row">
        <div class="lic-main">
          <div class="lic-client">${esc(l.client)} <span class="lic-prod">${esc(l.product)}</span></div>
          <div class="lic-meta">
            <span class="lic-chip" title="License key (click to copy)" onclick="copyLicenseKey('${l.id}')"><i class="fa-solid fa-copy"></i> <code>${esc(l.key)}</code></span>
            ${l.hwId ? `<span class="lic-chip lic-chip-hw" title="Hardware ID (click to copy)" onclick="copyHwId('${l.id}')"><i class="fa-solid fa-microchip"></i> <code>${esc(l.hwId)}</code></span>` : ''}
            ${l.start ? `<span class="lic-chip"><i class="fa-regular fa-calendar"></i> ${esc(l.start)} → ${l.expires ? esc(l.expires) : '—'}</span>` : ''}
          </div>
          ${l.notes ? `<div class="lic-notes">${esc(l.notes)}</div>` : ''}
        </div>
        <div class="lic-side">
          <span class="lic-status ${st.cls}">${st.label}</span>
          <div class="lic-actions">
            <button class="btn btn-ghost btn-sm" onclick="editLicense('${l.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
            <button class="btn btn-ghost btn-sm" onclick="confirmLicenseDelete('${l.id}')" title="Delete"><i class="fa-solid fa-trash-can"></i></button>
          </div>
        </div>
      </div>
    `;
  }).join('') : `<div class="empty-state"><div class="empty-state-icon">🔑</div><div class="empty-state-text">No licenses yet — add your first one to start tracking renewals.</div></div>`;

  document.getElementById('mainContent').innerHTML = `
    <div class="main-header">
      <div class="main-header-left">
        <div class="main-board-icon lic-icon">🔑</div>
        <div>
          <div class="main-board-name">Licenses</div>
          <div class="main-board-stats">${stats.total} licenses · ${stats.active} active · ${stats.expiring} expiring · ${stats.expired} expired</div>
        </div>
      </div>
      <div class="main-header-actions">
        <button class="btn btn-accent btn-sm" onclick="addLicense()"><i class="fa-solid fa-plus"></i> Add License</button>
      </div>
    </div>
    ${banner}
    <div class="lic-list">${rows}</div>
  `;
  updateLicenseBadge();
}

function addLicense() {
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">🔑 New License</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-user"></i> Client</label>
        <input class="form-i" id="licClient" placeholder="Client name" list="licClientsList">
        <datalist id="licClientsList">${(state.licenses||[]).map(l => `<option value="${esc(l.client)}">`).join('')}</datalist>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-box"></i> Product / Software</label>
        <input class="form-i" id="licProduct" placeholder="e.g. Cafe/POS, Clinic Manager">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-key"></i> License Key</label>
        <input class="form-i" id="licKey" placeholder="LIC-KEY-XXXX-XXXX">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-microchip"></i> Hardware ID <span style="color:var(--text-faint);font-weight:400">(client sends this once to activate)</span></label>
        <input class="form-i" id="licHw" placeholder="HW-XXXXXXXX">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-calendar"></i> Start — Expiry</label>
        <div class="lic-date-row">
          <input type="date" class="form-i" id="licStart">
          <input type="date" class="form-i" id="licExpires">
        </div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-note-sticky"></i> Notes</label>
        <input class="form-i" id="licNotes" placeholder="Plan, price, renewal notes…">
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="saveNewLicense()">💾 Add License</button>
    </div>
  `);
}

function saveNewLicense() {
  const client = document.getElementById('licClient').value.trim();
  if (!client) { toast('Client name is required!', 'err'); return; }
  const key = document.getElementById('licKey').value.trim();
  if (!key) { toast('License key is required!', 'err'); return; }
  const l = {
    id: uid(),
    client,
    product: document.getElementById('licProduct').value.trim(),
    key,
    hwId: document.getElementById('licHw').value.trim(),
    start: document.getElementById('licStart').value || null,
    expires: document.getElementById('licExpires').value || null,
    notes: document.getElementById('licNotes').value.trim()
  };
  if (!Array.isArray(state.licenses)) state.licenses = [];
  state.licenses.push(l);
  save();
  closeModal();
  renderLicenses();
  toast('🔑 License added!', 'ok');
  checkLicenseAlerts(true);
}

function editLicense(id) {
  const l = (state.licenses || []).find(x => x.id === id);
  if (!l) return;
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">🔑 Edit License</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-user"></i> Client</label>
        <input class="form-i" id="licClient" value="${esc(l.client)}">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-box"></i> Product / Software</label>
        <input class="form-i" id="licProduct" value="${esc(l.product || '')}">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-key"></i> License Key</label>
        <input class="form-i" id="licKey" value="${esc(l.key)}">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-microchip"></i> Hardware ID</label>
        <input class="form-i" id="licHw" value="${esc(l.hwId || '')}">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-calendar"></i> Start — Expiry</label>
        <div class="lic-date-row">
          <input type="date" class="form-i" id="licStart" value="${esc(l.start || '')}">
          <input type="date" class="form-i" id="licExpires" value="${esc(l.expires || '')}">
        </div>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-note-sticky"></i> Notes</label>
        <input class="form-i" id="licNotes" value="${esc(l.notes || '')}">
      </div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="saveEditLicense('${id}')">💾 Save</button>
    </div>
  `);
}

function saveEditLicense(id) {
  const l = (state.licenses || []).find(x => x.id === id);
  if (!l) return;
  const client = document.getElementById('licClient').value.trim();
  const key = document.getElementById('licKey').value.trim();
  if (!client) { toast('Client name is required!', 'err'); return; }
  if (!key) { toast('License key is required!', 'err'); return; }
  l.client = client;
  l.product = document.getElementById('licProduct').value.trim();
  l.key = key;
  l.hwId = document.getElementById('licHw').value.trim();
  l.start = document.getElementById('licStart').value || null;
  l.expires = document.getElementById('licExpires').value || null;
  l.notes = document.getElementById('licNotes').value.trim();
  save();
  closeModal();
  renderLicenses();
  toast('💾 License updated!', 'ok');
}

function confirmLicenseDelete(id) {
  const l = (state.licenses || []).find(x => x.id === id);
  if (!l) return;
  confirm('🔑', 'Delete license?', `"${esc(l.client)} — ${esc(l.product)}" will be removed.`, () => {
    state.licenses = (state.licenses || []).filter(x => x.id !== id);
    save();
    renderLicenses();
    toast('🗑️ License deleted', 'ok');
  });
}

// Copy handlers resolve values from state by id — never interpolate user data
// into inline JS (avoids broken attributes / XSS).
function copyLicenseKey(id) {
  const l = (state.licenses || []).find(x => x.id === id);
  if (l) copyText(l.key, 'License key');
}
function copyHwId(id) {
  const l = (state.licenses || []).find(x => x.id === id);
  if (l && l.hwId) copyText(l.hwId, 'Hardware ID');
}

function copyText(text, label) {
  const done = () => toast(`📋 ${label} copied!`, 'ok');
  const fail = () => toast('❌ Copy failed — select & copy manually', 'err');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text) ? done() : fail());
    return;
  }
  fallbackCopy(text) ? done() : fail();
}
function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}

// Update the sidebar badge + banner; called on boot, unlock and after changes.
function updateLicenseBadge() {
  const badge = document.getElementById('licenseBadge');
  if (!badge) return;
  const lic = state.licenses || [];
  const alerts = lic.filter(l => ['expired', 'expiring'].includes(licenseStatus(l).key)).length;
  if (alerts > 0) {
    badge.textContent = alerts;
    badge.style.display = 'inline-flex';
  } else {
    badge.style.display = 'none';
  }
}

// Toast a warning on unlock if any licenses are expiring or expired.
// Only fires when the alert situation CHANGES vs. the last seen state, so
// reloading the page doesn't spam the same toast.
function checkLicenseAlerts(show = true) {
  updateLicenseBadge();
  if (!show) return;
  const lic = state.licenses || [];
  const expired = lic.filter(l => licenseStatus(l).key === 'expired').length;
  const expiring = lic.filter(l => licenseStatus(l).key === 'expiring').length;
  if (expired === 0 && expiring === 0) {
    sessionStorage.removeItem('abbass-lic-alerts');
    return;
  }
  const sig = `${expired}-${expiring}`;
  if (sessionStorage.getItem('abbass-lic-alerts') === sig) return; // already shown
  sessionStorage.setItem('abbass-lic-alerts', sig);
  if (expired > 0 && expiring > 0) toast(`⚠️ ${expired} license(s) expired · ${expiring} expiring within ${LICENSE_WARN_DAYS}d — check Licenses`, 'err');
  else if (expired > 0) toast(`⚠️ ${expired} license(s) expired — check Licenses`, 'err');
  else if (expiring > 0) toast(`⏳ ${expiring} license(s) expiring within ${LICENSE_WARN_DAYS}d — check Licenses`, 'ok');
}

// ====================================================================
// 🚀 FOCUS TIMER — ROCKET LAUNCH
// ====================================================================

function renderFocus() {
  if (currentView !== 'focus') return;

  const mins = Math.floor(timerState.remaining / 60);
  const secs = timerState.remaining % 60;
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const phase = timerState.running && !timerState.paused ? 'Igniting... 🔥' :
                timerState.completed ? 'Liftoff! 🚀' :
                timerState.paused ? 'Paused ⏸️' : 'Ready on pad 🚀';

  const sessions = loadSessions();
  const sessionLog = sessions.length > 0 ? `
    <div class="focus-sessions">
      <div class="focus-sessions-title">🚀 Launched Sessions</div>
      ${sessions.slice().reverse().slice(0, 10).map(s => `
        <div class="focus-session-item">
          🚀 <span>${s.duration} min deep work</span>
          <span class="s-date">${s.date}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  const quoteIndex = Math.floor(Math.random() * MOTIVATIONS.length);

  document.getElementById('mainContent').innerHTML = `
    <div class="focus-view">
      <div class="focus-header">
        <div class="focus-title">🚀 Focus Timer</div>
        <div class="focus-subtitle">${timerState.completed ? '✨ Mission complete! ✨' : 'Fuel a session, launch the rocket'}</div>
      </div>

      <div class="focus-canvas-wrap ${timerState.completed ? 'focus-complete' : ''}">
        <canvas class="focus-canvas" id="focusCanvas" width="320" height="320"></canvas>
        <div class="focus-timer-display">
          <div class="focus-time">${timeStr}</div>
          <div class="focus-phase">${phase}</div>
        </div>
      </div>

      <div class="focus-motivation" id="focusMotivation">
        ${timerState.completed ? '🚀 Liftoff! Mission accomplished, ' + (AUTH.username || '') + '! 🎉' : MOTIVATIONS[quoteIndex]}
      </div>

      <div class="focus-controls">
        ${!timerState.running && !timerState.completed ? [15, 25, 45].map(d => `
          <button class="focus-duration-btn${timerState.selectedDuration === d * 60 && !timerState.showingCustom ? ' active' : ''}" onclick="selectDuration(${d * 60})">
            ${d === 15 ? '🚀' : d === 25 ? '⚡' : '🔥'} ${d} min
          </button>
        `).join('') : ''}
        ${!timerState.running && !timerState.completed ? `
          <span class="focus-custom-wrap" id="focusCustomWrap">
            ${timerState.showingCustom ? `
              <input class="focus-custom-input" id="focusCustomInput" type="number" min="1" max="180" value="${Math.floor(timerState.customMinutes || 10)}" placeholder="min" onkeydown="if(event.key==='Enter')applyCustomDuration()">
              <button class="focus-duration-btn active" onclick="applyCustomDuration()" title="Apply">✓</button>
            ` : `
              <button class="focus-duration-btn${timerState.customActive ? ' active' : ''}" onclick="showCustomDuration()">⏱️ Custom</button>
            `}
          </span>
        ` : ''}
      </div>

      <div class="focus-controls">
        ${timerState.completed ? `
          <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Start new session">
            <i class="fa-solid fa-rotate"></i>
          </button>
        ` : timerState.running && timerState.paused ? `
          <button class="focus-action-btn focus-start-btn" onclick="resumeTimer()" title="Resume"><i class="fa-solid fa-play"></i></button>
          <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Reset"><i class="fa-solid fa-stop"></i></button>
        ` : timerState.running ? `
          <button class="focus-action-btn focus-pause-btn" onclick="pauseTimer()" title="Pause"><i class="fa-solid fa-pause"></i></button>
          <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Reset"><i class="fa-solid fa-stop"></i></button>
        ` : `
          <button class="focus-action-btn focus-start-btn" onclick="startTimer()" title="Start Focus">
            <i class="fa-solid fa-play"></i>
          </button>
        `}
      </div>

      ${sessionLog}
    </div>
  `;

  drawRocket(timerState.growth);
}

// ===== ROCKET CANVAS DRAWING =====
const ROCKET_STARS = [
  [30,40],[60,90],[90,30],[130,70],[180,25],[210,80],[250,45],[280,95],
  [40,130],[120,110],[200,120],[260,130],[70,160],[150,150],[230,160]
];

function drawRocket(growth) {
  const canvas = document.getElementById('focusCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;

  ctx.clearRect(0, 0, w, h);

  // Deep space background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#07070d');
  bg.addColorStop(1, '#0d1117');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Stars (deterministic)
  ROCKET_STARS.forEach(([sx, sy], i) => {
    const tw = 0.5 + ((i * 37) % 10) / 10;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + tw * 0.4})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  });

  // Distant planet
  ctx.fillStyle = 'rgba(49,118,244,0.35)';
  ctx.beginPath();
  ctx.arc(268, 40, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(49,118,244,0.18)';
  ctx.beginPath();
  ctx.arc(250, 32, 6, 0, Math.PI * 2);
  ctx.fill();

  // Launchpad
  const padY = h - 34;
  ctx.fillStyle = '#161b22';
  roundRectPath(ctx, cx - 70, padY, 140, 16, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(37,193,155,0.25)';
  ctx.fillRect(cx - 70, padY, 140, 3);
  ctx.strokeStyle = '#2d333b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 50, padY); ctx.lineTo(cx - 50, padY + 12);
  ctx.moveTo(cx + 50, padY); ctx.lineTo(cx + 50, padY + 12);
  ctx.stroke();

  // Fuel gauge
  const barX = 24, barBottomY = h - 24, barH = h - 90, barW = 10;
  ctx.fillStyle = '#161b22';
  roundRectPath(ctx, barX, barBottomY - barH, barW, barH, 5);
  ctx.fill();
  const fuelH = barH * (growth / 100);
  if (fuelH > 1) {
    const fg = ctx.createLinearGradient(0, barBottomY, 0, barBottomY - fuelH);
    fg.addColorStop(0, '#25c19b');
    fg.addColorStop(1, '#8ef5d4');
    ctx.fillStyle = fg;
    roundRectPath(ctx, barX, barBottomY - fuelH, barW, fuelH, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#9a9aa6';
  ctx.font = '11px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(growth) + '%', barX + barW + 16, barBottomY - barH / 2 + 4);

  // Launch progress (rocket rises after completion)
  let launchProgress = 0;
  if (timerState.completed && timerState.launchedAt) {
    launchProgress = Math.min(1, (Date.now() - timerState.launchedAt) / 1300);
  }
  const rise = launchProgress * (h * 0.72);
  const rocketY = padY - rise;

  // Flame under rocket
  if (growth > 2 || launchProgress > 0) {
    const flameSize = Math.max(6, 8 + (growth / 100) * 30);
    const fl = ctx.createLinearGradient(0, rocketY, 0, rocketY + flameSize + 24);
    fl.addColorStop(0, '#8ef5d4');
    fl.addColorStop(0.35, '#25c19b');
    fl.addColorStop(1, 'rgba(37,193,155,0)');
    ctx.fillStyle = fl;
    ctx.beginPath();
    ctx.moveTo(cx - 9, rocketY);
    ctx.quadraticCurveTo(cx - 15, rocketY + flameSize * 0.6, cx - 4, rocketY + flameSize);
    ctx.quadraticCurveTo(cx, rocketY + flameSize + 14 + flameSize * 0.3, cx + 4, rocketY + flameSize);
    ctx.quadraticCurveTo(cx + 15, rocketY + flameSize * 0.6, cx + 9, rocketY);
    ctx.closePath();
    ctx.fill();
  }

  // Smoke puffs while launching
  if (launchProgress > 0 && launchProgress < 0.55) {
    ctx.fillStyle = `rgba(156,163,175,${0.4 * (1 - launchProgress)})`;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(cx + (i - 1.5) * 26, padY + 6 + (i % 2) * 6, 8 + (i * 3) * (1 - launchProgress), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Speed lines while launching
  if (launchProgress > 0) {
    ctx.strokeStyle = `rgba(142,245,212,${0.6 * launchProgress})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const sx = cx - 40 + i * 18;
      ctx.beginPath();
      ctx.moveTo(sx, padY + 8 + (i % 3) * 8);
      ctx.lineTo(sx, padY - 20 - launchProgress * 60);
      ctx.stroke();
    }
  }

  // Rocket
  const rw = 30, rh = 62;
  const bodyTop = rocketY - rh;

  // Fins
  ctx.fillStyle = '#2d333b';
  ctx.beginPath();
  ctx.moveTo(cx - rw/2, rocketY - 16);
  ctx.lineTo(cx - rw/2 - 12, rocketY);
  ctx.lineTo(cx - rw/2 + 4, rocketY - 2);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + rw/2, rocketY - 16);
  ctx.lineTo(cx + rw/2 + 12, rocketY);
  ctx.lineTo(cx + rw/2 - 4, rocketY - 2);
  ctx.closePath(); ctx.fill();

  // Body
  const bodyGrad = ctx.createLinearGradient(cx - rw/2, 0, cx + rw/2, 0);
  bodyGrad.addColorStop(0, '#c9d1d9');
  bodyGrad.addColorStop(0.5, '#f4f4f2');
  bodyGrad.addColorStop(1, '#9aa0a8');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx, bodyTop);
  ctx.quadraticCurveTo(cx + rw/2, bodyTop + 10, cx + rw/2, rocketY - 18);
  ctx.lineTo(cx + rw/2, rocketY - 2);
  ctx.lineTo(cx - rw/2, rocketY - 2);
  ctx.lineTo(cx - rw/2, rocketY - 18);
  ctx.quadraticCurveTo(cx - rw/2, bodyTop + 10, cx, bodyTop);
  ctx.closePath(); ctx.fill();

  // Nose cone accent
  ctx.fillStyle = '#25c19b';
  ctx.beginPath();
  ctx.moveTo(cx, bodyTop);
  ctx.quadraticCurveTo(cx + rw/2, bodyTop + 10, cx + rw/2, rocketY - 18);
  ctx.lineTo(cx + rw/2 - 2, rocketY - 20);
  ctx.lineTo(cx - rw/2 + 2, rocketY - 20);
  ctx.lineTo(cx - rw/2, rocketY - 18);
  ctx.quadraticCurveTo(cx - rw/2, bodyTop + 10, cx, bodyTop);
  ctx.closePath(); ctx.fill();

  // Window
  ctx.fillStyle = '#0a0a10';
  ctx.beginPath();
  ctx.arc(cx, rocketY - 24, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8ef5d4';
  ctx.beginPath();
  ctx.arc(cx - 2, rocketY - 26, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Glow ring around window while running
  if (timerState.running && !timerState.paused) {
    ctx.strokeStyle = `rgba(142,245,212,${0.4 + 0.3 * Math.sin(Date.now() / 250)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, rocketY - 24, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ===== TIMER CONTROLS =====
function selectDuration(seconds) {
  timerState.selectedDuration = seconds;
  timerState.duration = seconds;
  timerState.total = seconds;
  timerState.remaining = seconds;
  timerState.growth = 0;
  timerState.completed = false;
  timerState.showingCustom = false;
  timerState.customActive = false;
  stopLaunchAnim();
  renderFocus();
}

function showCustomDuration() {
  timerState.showingCustom = true;
  timerState.customActive = true;
  renderFocus();
  setTimeout(() => {
    const inp = document.getElementById('focusCustomInput');
    if (inp) { inp.focus(); inp.select(); }
  }, 100);
}

function applyCustomDuration() {
  const inp = document.getElementById('focusCustomInput');
  if (!inp) return;
  const mins = parseInt(inp.value);
  if (!mins || mins < 1 || mins > 180) {
    toast('Please enter 1-180 minutes!', 'err');
    return;
  }
  timerState.customMinutes = mins;
  const secs = mins * 60;
  timerState.selectedDuration = secs;
  timerState.duration = secs;
  timerState.total = secs;
  timerState.remaining = secs;
  timerState.growth = 0;
  timerState.completed = false;
  timerState.showingCustom = false;
  timerState.customActive = true;
  stopLaunchAnim();
  renderFocus();
  toast(`⏱️ ${mins} min custom session!`, 'ok');
}

function tickTimer() {
  timerState.remaining--;
  timerState.growth = ((timerState.total - timerState.remaining) / timerState.total) * 100;

  if (timerState.remaining <= 0) {
    clearInterval(timerState.interval);
    timerState.interval = null;
    timerState.remaining = 0;
    timerState.growth = 100;
    timerState.running = false;
    timerState.completed = true;
    completeTimer();
    return;
  }

  updateTimerDisplay();
}

function updateTimerDisplay() {
  const mins = Math.floor(timerState.remaining / 60);
  const secs = timerState.remaining % 60;
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const timeEl = document.querySelector('.focus-time');
  if (timeEl) timeEl.textContent = timeStr;

  const phaseEl = document.querySelector('.focus-phase');
  if (phaseEl) {
    phaseEl.textContent = timerState.paused ? 'Paused ⏸️' : 'Igniting... 🔥';
  }

  if (Math.random() < 0.05) {
    const motEl = document.getElementById('focusMotivation');
    if (motEl) motEl.textContent = MOTIVATIONS[Math.floor(Math.random() * MOTIVATIONS.length)];
  }

  drawRocket(timerState.growth);
}

function startTimer() {
  if (timerState.running) return;
  timerState.running = true;
  timerState.paused = false;
  timerState.completed = false;
  timerState.duration = timerState.selectedDuration;
  timerState.total = timerState.selectedDuration;
  timerState.remaining = timerState.selectedDuration;
  timerState.growth = 0;

  const timeEl = document.querySelector('.focus-time');
  const mins = Math.floor(timerState.remaining / 60);
  const secs = timerState.remaining % 60;
  if (timeEl) timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const phaseEl = document.querySelector('.focus-phase');
  if (phaseEl) phaseEl.textContent = 'Igniting... 🔥';

  updateFocusControls();

  timerState.interval = setInterval(tickTimer, 1000);
}

function updateFocusControls() {
  const allControls = document.querySelectorAll('.focus-controls');
  const lastControls = allControls[allControls.length - 1];
  if (!lastControls) return;

  if (timerState.completed) {
    lastControls.innerHTML = `
      <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Start new session">
        <i class="fa-solid fa-rotate"></i>
      </button>
    `;
  } else if (timerState.running && timerState.paused) {
    lastControls.innerHTML = `
      <button class="focus-action-btn focus-start-btn" onclick="resumeTimer()" title="Resume"><i class="fa-solid fa-play"></i></button>
      <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Reset"><i class="fa-solid fa-stop"></i></button>
    `;
  } else if (timerState.running) {
    lastControls.innerHTML = `
      <button class="focus-action-btn focus-pause-btn" onclick="pauseTimer()" title="Pause"><i class="fa-solid fa-pause"></i></button>
      <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Reset"><i class="fa-solid fa-stop"></i></button>
    `;
  } else {
    lastControls.innerHTML = `
      <button class="focus-action-btn focus-start-btn" onclick="startTimer()" title="Start Focus">
        <i class="fa-solid fa-play"></i>
      </button>
    `;
  }
}

function pauseTimer() {
  timerState.paused = true;
  if (timerState.interval) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }
  updateTimerDisplay();
  updateFocusControls();
}

function resumeTimer() {
  timerState.paused = false;
  updateFocusControls();
  timerState.interval = setInterval(tickTimer, 1000);
}

function resetTimer() {
  if (timerState.interval) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }
  timerState.running = false;
  timerState.paused = false;
  timerState.completed = false;
  timerState.remaining = timerState.selectedDuration;
  timerState.duration = timerState.selectedDuration;
  timerState.total = timerState.selectedDuration;
  timerState.growth = 0;
  timerState.showingCustom = false;
  stopLaunchAnim();
  renderFocus();
}

function completeTimer() {
  const sessions = loadSessions();
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  sessions.push({
    id: uid(),
    duration: Math.floor(timerState.duration / 60),
    date: dateStr,
    timestamp: now.toISOString()
  });
  saveSessions(sessions);

  renderFocus();

  toast('🚀 Liftoff! Mission accomplished! 🎉', 'ok');

  launchConfetti();
  startLaunchAnim();

  setTimeout(() => {
    const msg = document.getElementById('focusMotivation');
    if (msg) msg.textContent = '🚀 Liftoff! Mission accomplished, ' + (AUTH.username || '') + '! 🎉';
  }, 100);
}

// ===== LAUNCH ANIMATION =====
function startLaunchAnim() {
  stopLaunchAnim();
  timerState.launchedAt = Date.now();
  const draw = () => {
    drawRocket(100);
    if (Date.now() - timerState.launchedAt < 1350) {
      timerState.launchAnim = requestAnimationFrame(draw);
    }
  };
  draw();
}

function stopLaunchAnim() {
  if (timerState.launchAnim) {
    cancelAnimationFrame(timerState.launchAnim);
    timerState.launchAnim = null;
  }
  timerState.launchedAt = null;
}

// ===== CONFETTI =====
function launchConfetti() {
  const container = document.createElement('div');
  container.className = 'confetti-container';
  document.body.appendChild(container);

  const colors = ['#25C19B', '#8EF5D4', '#FFD166', '#3176F4', '#B388FF', '#4DD0E1', '#69F0AE', '#FF8A80'];

  for (let i = 0; i < 70; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.width = (5 + Math.random() * 8) + 'px';
    piece.style.height = (5 + Math.random() * 8) + 'px';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
    piece.style.animationDuration = (2 + Math.random() * 2) + 's';
    piece.style.animationDelay = (Math.random() * 0.5) + 's';
    container.appendChild(piece);
  }

  setTimeout(() => container.remove(), 4000);
}

// ===== KEYBOARD =====
document.addEventListener('keydown', e => {
  const locked = !document.getElementById('authScreen').classList.contains('hidden');
  if (e.key === 'Escape') closeModal();
  if (locked) return; // ignore app shortcuts while the lock screen is showing
  if (e.key === 'Enter') {
    const o = document.getElementById('modalOverlay');
    if (o.classList.contains('active')) {
      const a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) {
        const btn = o.querySelector('.modal-f .btn-accent');
        if (btn) btn.click();
      }
    }
  }
  if ((e.ctrlKey||e.metaKey) && e.key === 'k') { e.preventDefault(); addCard(); }
  if ((e.ctrlKey||e.metaKey) && e.shiftKey && e.key === 'N') { e.preventDefault(); addBoard(); }
});

document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

// ===== AUTH (login / register) =====
// Full URL of the running app (path included, hash stripped) so the worker
// redirects OAuth / verify / reset callbacks back to the exact page. Using
// location.origin alone drops the subpath (e.g. /aus-workspace/) and lands on
// a 404 for sites hosted in a GitHub Pages subfolder.
function appOrigin() {
  return (location.origin && location.origin !== 'null') ? location.href.split('#')[0].replace(/\/+$/, '') : '';
}

// Redirect the browser to the worker's Google OAuth entry point. The worker
// exchanges the code server-side and bounces back with #google-token=...
function googleLogin() {
  const btn = document.getElementById('googleBtn');
  if (btn) btn.disabled = true;
  if (!settings.syncUrl) settings.syncUrl = 'https://abbass-workspace-accounts.techmindset-leb.workers.dev';
  const base = (settings.syncUrl || '').trim().replace(/\/+$/, '');
  const origin = appOrigin();
  location.href = base + '/api/auth/google' + (origin ? '?origin=' + encodeURIComponent(origin) : '');
}

// Called at boot: if Google bounced us back with #google-token=..., store the
// session and unlock. Returns true when it consumed a Google return.
function handleGoogleReturn() {
  const h = location.hash || '';
  if (!h || h.indexOf('google-token=') === -1) {
    if (h.indexOf('google-error=') !== -1) {
      const params = new URLSearchParams(h.slice(1));
      setAuthError(decodeURIComponent(params.get('google-error') || 'Google login failed'));
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
    }
    return false;
  }
  const params = new URLSearchParams(h.slice(1));
  const token = params.get('google-token');
  const username = params.get('username') || '';
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  if (!token) return false;
  if (params.get('twofa')) {
    // Google user with 2FA enabled — finish with an authenticator code
    auth2fa = { tempToken: token, username };
    showAuthScreen('');
    showAuthTab('login');
    set2faStep(true);
    return true;
  }
  AUTH.token = token;
  AUTH.username = username;
  saveAuth();
  settings.syncEnabled = true;
  saveSettings();
  syncSettings();
  unlockApp(true);
  return true;
}

function deviceName() {
  try {
    const ua = navigator.userAgent || '';
    const browser = ua.includes('Firefox') ? 'Firefox' : ua.includes('Edg/') ? 'Edge' : ua.includes('Chrome') ? 'Chrome' : ua.includes('Safari') ? 'Safari' : 'Browser';
    const os = ua.includes('Windows') ? 'Windows' : ua.includes('Android') ? 'Android' : (ua.includes('iPhone') || ua.includes('iPad')) ? 'iOS' : ua.includes('Mac') ? 'macOS' : 'Device';
    return browser + ' · ' + os;
  } catch (e) { return 'This device'; }
}

let auth2fa = null; // { tempToken, username }

function set2faStep(on) {
  const wrap = document.getElementById('auth2faWrap');
  const tabs = document.getElementById('authTabs');
  const u = document.getElementById('authUsername');
  const e = document.getElementById('authEmail');
  const p = document.getElementById('authPassword');
  const btn = document.getElementById('authSubmitBtn');
  const g = document.getElementById('googleBtn');
  if (wrap) wrap.style.display = on ? '' : 'none';
  if (tabs) tabs.style.display = on ? 'none' : '';
  if (u) u.style.display = on ? 'none' : '';
  if (e) e.style.display = on ? 'none' : (authTab === 'register' ? '' : 'none');
  if (p) p.style.display = on ? 'none' : '';
  if (btn) btn.style.display = on ? 'none' : '';
  if (g) g.style.display = on ? 'none' : '';
  showForgotLink();
  if (on) {
    const code = document.getElementById('auth2faCode');
    if (code) { code.value = ''; setTimeout(() => code.focus(), 50); }
  }
}

async function submit2fa() {
  const code = document.getElementById('auth2faCode').value.trim();
  if (!code || !auth2fa) { setAuthError('Enter your 6-digit code'); return; }
  setAuthError('');
  if (!settings.syncUrl) settings.syncUrl = 'https://abbass-workspace-accounts.techmindset-leb.workers.dev';
  const btn = document.getElementById('authSubmitBtn');
  try {
    const res = await fetch((settings.syncUrl || '').trim().replace(/\/+$/, '') + '/api/2fa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device': deviceName() },
      body: JSON.stringify({ tempToken: auth2fa.tempToken, code })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setAuthError(j.error || 'Incorrect code'); return; }
    const username = j.username || auth2fa.username || '';
    auth2fa = null;
    AUTH.token = j.token;
    AUTH.username = username;
    saveAuth();
    settings.syncEnabled = true;
    saveSettings();
    syncSettings();
    unlockApp(true);
  } catch (e) {
    setAuthError(e.message === 'Failed to fetch' ? 'Cannot reach the sync server — check the Worker URL' : e.message);
  }
}

function cancel2fa() { auth2fa = null; set2faStep(false); showAuthTab(authTab); }

function showResend() { const el = document.getElementById('authResend'); if (el) el.style.display = ''; }
function hideResend() { const el = document.getElementById('authResend'); if (el) el.style.display = 'none'; }

async function resendVerify() {
  const username = (document.getElementById('authUsername').value || '').trim();
  if (!username) { setAuthError('Enter your username to resend'); return; }
  try {
    const base = (settings.syncUrl || 'https://abbass-workspace-accounts.techmindset-leb.workers.dev').trim().replace(/\/+$/, '');
    await fetch(base + '/api/resend-verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, origin: appOrigin() }) });
    setAuthError('📧 Verification email sent — check your inbox');
    hideResend();
  } catch (e) { setAuthError('Could not resend — try again later'); }
}

function showForgotLink() {
  const fg = document.getElementById('authForgot');
  if (fg) fg.style.display = (authTab === 'login' && !auth2fa) ? '' : 'none';
}

async function forgotPassword() {
  const username = (document.getElementById('authUsername').value || '').trim();
  if (!username) { setAuthError('Enter your username to reset your password'); return; }
  setAuthError('');
  const btn = document.getElementById('authForgot')?.querySelector('button');
  if (btn) btn.disabled = true;
  try {
    const base = (settings.syncUrl || 'https://abbass-workspace-accounts.techmindset-leb.workers.dev').trim().replace(/\/+$/, '');
    await fetch(base + '/api/forgot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, origin: appOrigin() }) });
    setAuthError('📧 If that account exists, a reset link is on its way — check your inbox');
  } catch (e) { setAuthError('Could not reach the server — try again later'); }
  finally { if (btn) btn.disabled = false; }
}

function showAuthTab(tab) {
  authTab = tab;
  auth2fa = null;
  set2faStep(false);
  const lt = document.getElementById('authTabLogin');
  const rt = document.getElementById('authTabRegister');
  if (lt) lt.classList.toggle('active', tab === 'login');
  if (rt) rt.classList.toggle('active', tab === 'register');
  const btn = document.getElementById('authSubmitBtn');
  if (btn) btn.textContent = tab === 'register' ? 'Sign up' : 'Log in';
  const email = document.getElementById('authEmail');
  if (email) email.style.display = tab === 'register' ? '' : 'none';
  const hint = document.getElementById('authHint');
  if (hint) hint.textContent = tab === 'register' ? 'Create an account — your boards sync to the cloud.' : 'New here? Create an account to get started.';
  setAuthError('');
  hideResend();
  showForgotLink();
}

function setAuthError(msg) { const el = document.getElementById('authError'); if (el) el.textContent = msg || ''; }

async function authSubmit() {
  const username = document.getElementById('authUsername').value.trim();
  const password = document.getElementById('authPassword').value;
  const email = document.getElementById('authEmail') ? document.getElementById('authEmail').value.trim() : '';
  setAuthError('');
  if (!username || !password) { setAuthError('Enter a username and password'); return; }
  if (!settings.syncUrl) settings.syncUrl = 'https://abbass-workspace-accounts.techmindset-leb.workers.dev';
  const isRegister = authTab === 'register';
  const btn = document.getElementById('authSubmitBtn');
  if (!btn) return;
  btn.disabled = true;
  btn.textContent = isRegister ? 'Creating…' : 'Logging in…';
  try {
    const body = isRegister ? { username, password, email, origin: appOrigin() } : { username, password };
    const res = await fetch((settings.syncUrl || '').trim().replace(/\/+$/, '') + (isRegister ? '/api/register' : '/api/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device': deviceName() },
      body: JSON.stringify(body)
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (j.code === 'UNVERIFIED') { setAuthError(j.error + (j.email ? ' (' + j.email + ')' : '')); showResend(); }
      else setAuthError(j.error || 'Something went wrong (' + res.status + ')');
      return;
    }
    if (j.twoFactorRequired) {
      auth2fa = { tempToken: j.tempToken, username };
      set2faStep(true);
      return;
    }
    AUTH.token = j.token;
    AUTH.username = j.username;
    saveAuth();
    settings.syncEnabled = true;
    saveSettings();
    syncSettings();
    if (isRegister && email && j.verifySent === false) toast('⚠️ Could not send the verification email — check the Worker email settings', 'err');
    else if (isRegister && email && j.verifySent === true) toast('📧 Verification email sent — check your inbox', 'ok');
    unlockApp(true);
  } catch (e) {
    setAuthError(e.message === 'Failed to fetch' ? 'Cannot reach the sync server — check the Worker URL in Customize, or try again later' : e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = isRegister ? 'Sign up' : 'Log in';
  }
}

function showAuthScreen(msg) {
  if (msg) setAuthError(msg);
  const s = document.getElementById('authScreen');
  if (s) s.classList.remove('hidden');
}

function unlockApp(justLoggedIn) {
  const s = document.getElementById('authScreen');
  if (s) s.classList.add('hidden');
  initApp(true);
  if (SYNC.enabled) syncPull();
}

function logout() {
  if (AUTH.token && SYNC.url) {
    fetch(SYNC.url + '/api/logout', { method: 'POST', headers: authHeaders() }).catch(() => {});
  }
  clearAuth();
  syncSettings();
  setSyncState('off');
  closeModal();
  const u = document.getElementById('authUsername');
  const p = document.getElementById('authPassword');
  if (u) u.value = '';
  if (p) p.value = '';
  setAuthError('');
  showAuthTab('login');
  showAuthScreen('');
}

// Boot-time hash handling for the account flows: #verified, #auth-error, #reset-token
function handleAuthHash() {
  const h = location.hash || '';
  const params = new URLSearchParams(h.slice(1));
  const clear = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } };
  if (h.indexOf('#verified') !== -1) { clear(); toast('✅ Email verified — you can log in now!', 'ok'); return true; }
  if (h.indexOf('#auth-error=') !== -1) { clear(); setAuthError(decodeURIComponent(params.get('auth-error') || 'Something went wrong')); return true; }
  if (h.indexOf('#reset-token=') !== -1) {
    resetToken = params.get('reset-token');
    clear();
    showResetModal();
    return true;
  }
  return false;
}

let resetToken = null;
function showResetModal() {
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">🔑 Set a new password</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-lock"></i> New password</label>
        <input class="form-i" type="password" id="resetPass" placeholder="At least 6 characters">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-lock"></i> Confirm password</label>
        <input class="form-i" type="password" id="resetPass2" placeholder="Repeat the password" onkeydown="if(event.key==='Enter')submitReset()">
      </div>
      <div class="auth-error" id="resetErr"></div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="submitReset()">Set password</button>
    </div>
  `);
}

async function submitReset() {
  const p1 = document.getElementById('resetPass')?.value || '';
  const p2 = document.getElementById('resetPass2')?.value || '';
  const err = document.getElementById('resetErr');
  if (p1.length < 6) { if (err) err.textContent = 'Password must be at least 6 characters'; return; }
  if (p1 !== p2) { if (err) err.textContent = 'Passwords do not match'; return; }
  if (!resetToken) { if (err) err.textContent = 'Reset link is invalid or expired'; return; }
  try {
    const base = (settings.syncUrl || 'https://abbass-workspace-accounts.techmindset-leb.workers.dev').trim().replace(/\/+$/, '');
    const res = await fetch(base + '/api/reset', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: resetToken, password: p1 })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { if (err) err.textContent = j.error || 'Reset failed'; return; }
    resetToken = null;
    closeModal();
    toast('🔑 Password updated — log in with your new password', 'ok');
    showAuthScreen('');
  } catch (e) { if (err) err.textContent = 'Could not reach the server'; }
}

async function checkAuth() {
  const hasToken = loadAuth();
  if (!hasToken) return; // auth screen stays visible
  syncSettings();
  if (!SYNC.url) { unlockApp(false); return; }
  try {
    const res = await fetch(SYNC.url + '/api/me', { headers: authHeaders() });
    if (res.ok) { unlockApp(false); return; }
    if (res.status === 401) {
      clearAuth();
      setSyncState('off');
      showAuthScreen('Session expired — log in again');
      return;
    }
    unlockApp(false); // server hiccup — continue offline with cached data
  } catch (e) {
    unlockApp(false); // offline — use cached session
  }
}

// ===== INIT =====
function initApp(showToast = true) {
  applyTheme(settings.theme);
  syncSettings();
  seedAIAASBoard();
  renderSidebar();
  updateLicenseBadge();
  switchView('tasks');
  if (showToast) {
    toast('🚀 Welcome back, ' + (AUTH.username || '') + '!', 'ok');
    checkLicenseAlerts(true);
    requestNotificationPermission();
    checkDueReminders(true);
  }
  setInterval(() => checkDueReminders(false), 300000);
  setInterval(() => { if (SYNC.enabled && SYNC.state !== 'off') syncPull(); }, 60000);
  if (SYNC.enabled) syncPull();
}

// Flush pending sync when the tab is hidden or closed
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkDueReminders(false);
});

['visibilitychange', 'pagehide'].forEach(evt => {
  document.addEventListener(evt, () => {
    if (document.visibilityState === 'hidden' && SYNC.timer) {
      clearTimeout(SYNC.timer);
      SYNC.timer = null;
      syncPush();
    }
  });
});

document.addEventListener('DOMContentLoaded', () => {
  if (!handleCalendarReturn() && !handleAuthHash() && !handleGoogleReturn()) checkAuth();
});
