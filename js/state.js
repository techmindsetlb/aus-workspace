/* AUS Workspace — Themes, settings, app state, board roles, list/avatar helpers, activity log.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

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
    const s = getScopedStorage(SETTINGS_KEY);
    if (s) { const p = JSON.parse(s); if (p.theme) return p; }
  } catch(e) {}
  return { theme: 'midnight', logoStyle: 'emoji-name', quote: 'ship it — one task at a time 🚀', syncEnabled: true, reminders: true, calendarSync: false };
}

function saveSettings() {
  try { setScopedStorage(SETTINGS_KEY, JSON.stringify(settings)); } catch(e) {}
  bumpWorkspaceSync();
}

// Mark the per-user cloud data (settings / focus sessions) as changed so it syncs.
function bumpWorkspaceSync() {
  try {
    const m = boardMeta();
    const now = Date.now();
    m.workspaceDirty = Math.max(Number(m.workspaceDirty || 0), now);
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
async function refreshUsers(boardId = activeBoardId) {
  if (!SYNC.enabled) return;
  try {
    const suffix = boardId ? '?boardId=' + encodeURIComponent(boardId) : '';
    const res = await fetch(SYNC.url + '/api/users' + suffix, { headers: authHeaders() });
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
    const s = getScopedStorage(STORAGE_KEY);
    if (s) { const p = JSON.parse(s); if (p?.boards?.length) { p.boards = migrateBoards(p.boards); return p; } }
  } catch(e) {}
  // Fresh accounts start EMPTY — no demo boards. You only see boards you own
  // or that were shared with you (the AIAAS board seeds for the owner account).
  return { boards: [] };
}

function save() {
  try {
    let previous = { boards: [] };
    try { previous = JSON.parse(getScopedStorage(STORAGE_KEY) || '{"boards":[]}'); } catch (e) {}
    const previousById = new Map((previous.boards || []).map(b => [b.id, JSON.stringify(b)]));
    const currentIds = new Set(state.boards.map(b => b.id));
    const m = boardMeta();
    if (!m.dirtyBoards || typeof m.dirtyBoards !== 'object') m.dirtyBoards = {};
    if (!m.deletedBoards || typeof m.deletedBoards !== 'object') m.deletedBoards = {};
    const now = Date.now();
    const newBases = {};
    state.boards.forEach(b => {
      if (previousById.get(b.id) !== JSON.stringify(b)) {
        // First unsynced edit: remember the last synced version as the merge base.
        if (!m.dirtyBoards[b.id] && previousById.has(b.id)) newBases[b.id] = JSON.parse(previousById.get(b.id));
        // Strictly increasing per board: syncPush compares this value to tell
        // whether the board was edited again while its push was in flight.
        m.dirtyBoards[b.id] = Math.max(now, Number(m.dirtyBoards[b.id] || 0) + 1);
        delete m.deletedBoards[b.id];
      }
    });
    (previous.boards || []).forEach(b => {
      if (!currentIds.has(b.id)) {
        m.deletedBoards[b.id] = now;
        delete m.dirtyBoards[b.id];
        newBases[b.id] = null;
      }
    });
    saveBoardMeta(m);
    if (Object.keys(newBases).length) updateSyncBases(bases => {
      for (const [id, board] of Object.entries(newBases)) { if (board) bases[id] = board; else delete bases[id]; }
    });
  } catch(e) {}
  try { setScopedStorage(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
  scheduleSync();
}

// Preload the AIAAS company board once for the owner account only — so it
// appears even if this test copy already has saved data, without ever
// re-adding it if the owner deletes it. Other accounts never get it.
function seedAIAASBoard() {
  try {
    const me = String(AUTH.username || '').toLowerCase();
    if (me !== AIAAS_OWNER) return;
    const flag = 'aus-aiaas-seeded-' + me;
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
    const s = getScopedStorage(SESSIONS_KEY);
    if (s) { const p = JSON.parse(s); if (Array.isArray(p)) return p; }
  } catch(e) {}
  return [];
}

function saveSessions(sessions) {
  try { setScopedStorage(SESSIONS_KEY, JSON.stringify(sessions)); } catch(e) {}
  bumpWorkspaceSync();
}
function uid() { return '_' + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function esc(t) {
  return String(t ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

function sanitizeRichHTML(value) {
  const template = document.createElement('template');
  template.innerHTML = String(value || '');
  const allowed = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'UL', 'OL', 'LI', 'H3']);
  const dangerous = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH', 'LINK', 'META']);
  const clean = node => {
    [...node.childNodes].forEach(child => {
      if (child.nodeType === Node.COMMENT_NODE) { child.remove(); return; }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      if (dangerous.has(child.tagName)) { child.remove(); return; }
      clean(child);
      if (!allowed.has(child.tagName)) { child.replaceWith(...child.childNodes); return; }
      [...child.attributes].forEach(attr => child.removeAttribute(attr.name));
    });
  };
  clean(template.content);
  return template.innerHTML;
}

function richTextSummary(value, maxLength = 120) {
  const div = document.createElement('div');
  div.innerHTML = sanitizeRichHTML(value);
  return (div.textContent || '').trim().substring(0, maxLength);
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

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
  card.activity.push({ id: uid(), text, at: Date.now(), actor: AUTH.username || 'AUS' });
  if (card.activity.length > 100) card.activity = card.activity.slice(-100);
}
