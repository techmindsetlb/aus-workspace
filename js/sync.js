/* AUS Workspace — Accounts state and cloud sync (boards, workspace, attachments).
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ===== ACCOUNTS & SYNC =====
const BOARD_META_KEY = 'aus-sync-meta';
// Last synced version of each board that has unsynced edits (the base of a merge).
const SYNC_BASE_KEY = 'aus-sync-base';
function loadSyncBases() { try { return JSON.parse(getScopedStorage(SYNC_BASE_KEY) || '{}'); } catch (e) { return {}; } }
function updateSyncBases(fn) {
  const bases = loadSyncBases();
  fn(bases);
  try { setScopedStorage(SYNC_BASE_KEY, JSON.stringify(bases)); } catch (e) { /* storage full: merges fall back to copies */ }
}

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

function reloadAccountWorkspace() {
  fileDb = null; // reopen the attachment cache for this account
  settings = loadSettings();
  state = loadState();
  activeBoardId = state.boards[0]?.id || null;
  boardRoles = {};
}

const SYNC = {
  url: '',
  enabled: false,
  state: 'off', // off | syncing | synced | error
  lastSync: null,
  timer: null
};

function syncSettings() {
  SYNC.url = API_BASE;
  SYNC.enabled = !!AUTH.token && settings.syncEnabled !== false;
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

function boardMeta() { try { return JSON.parse(getScopedStorage(BOARD_META_KEY) || '{}'); } catch(e) { return {}; } }
function saveBoardMeta(m) { try { setScopedStorage(BOARD_META_KEY, JSON.stringify(m)); } catch(e) {} }

function scheduleSync() {
  if (!SYNC.enabled) return;
  if (SYNC.timer) clearTimeout(SYNC.timer);
  SYNC.timer = setTimeout(() => { SYNC.timer = null; syncPush(); }, 1200);
}

// Read-modify-write the sync bookkeeping in one synchronous step. Never keep a
// copy of it across an await: the user can keep editing while a sync is in
// flight, and save() records those edits in storage.
function updateBoardMeta(fn) {
  const m = boardMeta();
  if (!m.dirtyBoards || typeof m.dirtyBoards !== 'object') m.dirtyBoards = {};
  if (!m.deletedBoards || typeof m.deletedBoards !== 'object') m.deletedBoards = {};
  fn(m);
  saveBoardMeta(m);
  return m;
}

function hasPendingChanges() {
  const m = boardMeta();
  return Object.keys(m.dirtyBoards || {}).length > 0 || Object.keys(m.deletedBoards || {}).length > 0 || !!m.workspaceDirty;
}

function persistState() { try { setScopedStorage(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

// The server refused this board's local version: keep it as a new board of ours
// so unsynced work is never lost. The copy is pushed like any new board.
function keepAsCopy(board, suffix) {
  const copy = JSON.parse(JSON.stringify(board));
  copy.id = uid();
  copy.title = `${String(board.title).slice(0, 200 - suffix.length - 3)} · ${suffix}`;
  copy.owner = AUTH.username || '';
  state.boards.push(copy);
  updateBoardMeta(m => { m.dirtyBoards[copy.id] = Date.now(); });
  persistState();
  return copy;
}

// Drop a board from this device (deleted elsewhere, or our access was removed).
function forgetBoard(boardId) {
  state.boards = state.boards.filter(b => b.id !== boardId);
  updateSyncBases(bases => { delete bases[boardId]; });
  updateBoardMeta(m => { delete m[boardId]; delete m.dirtyBoards[boardId]; });
  delete boardRoles[boardId];
  if (boardId === activeBoardId) activeBoardId = state.boards.length ? state.boards[0].id : null;
  persistState();
}

// Someone else saved this board since our last sync: merge their version with
// ours card by card (js/merge.js). Returns false when a merge is not possible.
async function mergeWithServer(board, attempts) {
  const base = loadSyncBases()[board.id];
  attempts[board.id] = (attempts[board.id] || 0) + 1;
  if (!base || attempts[board.id] > 3) return false;
  const server = await fetchServerBoard(board.id);
  if (!server) return false;
  const local = state.boards.find(b => b.id === board.id) || board; // includes edits made during the push
  const { board: merged, conflicts } = mergeBoards(base, local, server.data);
  merged.owner = server.data.owner;
  setBoardRole(board.id, server.role);
  const idx = state.boards.findIndex(b => b.id === board.id);
  if (idx === -1) return false;
  state.boards[idx] = merged;
  updateBoardMeta(m => {
    m[board.id] = server.updatedAt;
    m.dirtyBoards[board.id] = Math.max(Date.now(), Number(m.dirtyBoards[board.id] || 0) + 1);
  });
  updateSyncBases(bases => { bases[board.id] = server.data; });
  persistState();
  toast(conflicts
    ? `⚠️ "${board.title}": ${conflicts} card${conflicts > 1 ? 's were' : ' was'} edited by someone else at the same time. Their version is shown, yours is kept next to it as "(your version)".`
    : `🔀 Merged your changes on "${board.title}" with a teammate's.`, conflicts ? 'err' : 'ok');
  return true;
}

async function syncPush() {
  if (!SYNC.enabled) return;
  setSyncState('syncing');
  try {
    let failed = false;
    const mergeAttempts = {};

    for (const boardId of Object.keys(boardMeta().deletedBoards || {})) {
      const res = await fetch(SYNC.url + '/api/board?boardId=' + encodeURIComponent(boardId), {
        method: 'DELETE', headers: authHeaders()
      });
      if (res.status === 401) { onAuthExpired(); return; }
      if (res.ok || res.status === 404 || res.status === 403) {
        updateBoardMeta(m => {
          delete m.deletedBoards[boardId];
          if (res.ok || res.status === 404) delete m[boardId];
        });
      } else failed = true;
    }

    // Index loop on purpose: copies appended below are pushed in this same run.
    for (let i = 0; i < state.boards.length; i++) {
      const board = state.boards[i];
      if (boardRoles[board.id] === 'viewer') continue; // view-only boards are never pushed back
      const meta = boardMeta();
      const at = Number((meta.dirtyBoards || {})[board.id] || 0);
      if (!at) continue;
      const res = await fetch(SYNC.url + '/api/board?boardId=' + encodeURIComponent(board.id), {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ data: board, updatedAt: at, baseUpdatedAt: Number(meta[board.id] || 0) })
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 401) { onAuthExpired(); return; }
      const lostAccess = res.status === 403 && !!board.owner && String(board.owner).toLowerCase() !== String(AUTH.username || '').toLowerCase();
      if (!res.ok && !lostAccess) { console.warn('board push failed:', board.id, j.error); failed = true; continue; }

      if (j.rejected || lostAccess) {
        // This board's local version will never be accepted as is; it becomes a copy.
        updateBoardMeta(m => { delete m.dirtyBoards[board.id]; });
        if (j.deleted || lostAccess) {
          keepAsCopy(board, 'Restored copy');
          forgetBoard(board.id);
          i--; // the board at index i was removed
          toast(j.deleted
            ? `🗑️ "${board.title}" was deleted elsewhere. Your unsynced changes were kept as a copy.`
            : `🔒 You no longer have access to "${board.title}". Your unsynced changes were kept as a copy.`, 'err');
        } else if (await mergeWithServer(board, mergeAttempts)) {
          i--; // push the merged board right away
        } else {
          keepAsCopy(board, 'Conflict copy');
          await pullBoard(board.id); // the original now shows the server version
          toast(`⚠️ Concurrent changes detected on ${board.title}. Your version was preserved as a conflict copy.`, 'err');
        }
        continue;
      }

      let synced = false;
      updateBoardMeta(m => {
        if (Number(m.dirtyBoards[board.id]) === at) { delete m.dirtyBoards[board.id]; synced = true; } // else: edited again mid-push
        m[board.id] = at;
      });
      if (synced) updateSyncBases(bases => { delete bases[board.id]; });
    }

    const wAt = Number(boardMeta().workspaceDirty || 0);
    if (wAt) {
      const wres = await fetch(SYNC.url + '/api/workspace', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ data: { settings, sessions: loadSessions() }, updatedAt: wAt })
      });
      const wj = await wres.json().catch(() => ({}));
      if (wres.status === 401) { onAuthExpired(); return; }
      if (!wres.ok) { console.warn('workspace push failed:', wj.error); failed = true; }
      else {
        if (wj.rejected) await pullWorkspace();
        updateBoardMeta(m => {
          if (Number(m.workspaceDirty || 0) === wAt) delete m.workspaceDirty;
          if (!wj.rejected) m.workspace = wAt;
        });
      }
    }
    setSyncState(failed ? 'error' : 'synced', Date.now());
  } catch (e) {
    console.warn('sync push failed:', e.message);
    setSyncState('error');
  }
}

async function fetchServerBoard(boardId) {
  const res = await fetch(SYNC.url + '/api/board?boardId=' + encodeURIComponent(boardId), { headers: authHeaders() });
  if (!res.ok) return null;
  const j = await res.json();
  if (!j.data) return null;
  j.data.owner = j.owner || j.data.owner || '';
  return j;
}

async function pullBoard(boardId) {
  const j = await fetchServerBoard(boardId);
  if (!j) return false;
  setBoardRole(boardId, j.role);
  const idx = state.boards.findIndex(b => b.id === boardId);
  if (idx === -1) state.boards.push(j.data);
  else state.boards[idx] = j.data;
  const meta = boardMeta();
  meta[boardId] = j.updatedAt;
  if (meta.dirtyBoards) delete meta.dirtyBoards[boardId];
  if (meta.deletedBoards) delete meta.deletedBoards[boardId];
  saveBoardMeta(meta);
  updateSyncBases(bases => { delete bases[boardId]; });
  persistState(); // storage must always match state, or save() would see phantom edits
  return true;
}

async function pullWorkspace() {
  const res = await fetch(SYNC.url + '/api/workspace', { headers: authHeaders() });
  if (!res.ok) return false;
  const j = await res.json();
  if (!j.data) return false;
  const d = j.data;
  let changed = false;
  if (d.settings && typeof d.settings === 'object') {
    const before = JSON.stringify(settings);
    Object.assign(settings, d.settings);
    if (before !== JSON.stringify(settings)) {
      changed = true;
      try { setScopedStorage(SETTINGS_KEY, JSON.stringify(settings)); } catch(e) {}
      document.documentElement.setAttribute('data-theme', settings.theme || 'midnight');
      renderSidebarHeader();
    }
  }
  if (Array.isArray(d.sessions)) {
    const local = JSON.stringify(loadSessions());
    if (local !== JSON.stringify(d.sessions)) {
      try { setScopedStorage(SESSIONS_KEY, JSON.stringify(d.sessions)); } catch(e) {}
      changed = true;
    }
  }
  const meta = boardMeta();
  meta.workspace = j.updatedAt;
  saveBoardMeta(meta);
  return changed;
}

async function syncPull() {
  if (!SYNC.enabled) return;
  setSyncState('syncing');
  // Push local changes first (a pending timer, or edits left from an offline
  // period) so conflicts become copies instead of being overwritten below.
  if (SYNC.timer) { clearTimeout(SYNC.timer); SYNC.timer = null; }
  let pushFailed = false;
  if (hasPendingChanges()) {
    await syncPush();
    if (SYNC.state === 'off') return; // logged out
    pushFailed = SYNC.state === 'error';
    setSyncState('syncing');
  }
  try {
    const res = await fetch(SYNC.url + '/api/boards', { headers: authHeaders() });
    if (res.status === 401) { onAuthExpired(); return; }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const j = await res.json();
    (j.boards || []).forEach(b => setBoardRole(b.boardId, b.role));
    const remote = new Map((j.boards || []).map(b => [b.boardId, b]));
    const remoteDeleted = new Set((j.deletedBoards || []).map(b => b.boardId));
    let changed = false;
    for (const board of state.boards.slice()) {
      const r = remote.get(board.id);
      const meta = boardMeta();
      const dirty = !!(meta.dirtyBoards || {})[board.id];
      if (r) {
        remote.delete(board.id);
        // Never replace a board with unsynced local edits; the next push settles it.
        if (!dirty && r.updatedAt > Number(meta[board.id] || 0) && await pullBoard(board.id)) changed = true;
      } else {
        // Not in the server's authorized list (owner + shares). Keep boards we
        // own (a fresh board may not have been pushed yet), but drop shared
        // boards we no longer have access to — you only see boards you were added to.
        const owned = !board.owner || String(board.owner).toLowerCase() === String(AUTH.username || '').toLowerCase();
        if ((!owned || remoteDeleted.has(board.id)) && !dirty) {
          forgetBoard(board.id);
          changed = true;
        } else if (!(meta.deletedBoards || {})[board.id]) {
          updateBoardMeta(m => { m.dirtyBoards[board.id] = m.dirtyBoards[board.id] || Date.now(); });
        }
      }
    }
    for (const [id] of remote) {
      if (state.boards.some(b => b.id === id)) continue;
      if ((boardMeta().deletedBoards || {})[id]) continue; // deleted here, delete not pushed yet
      if (await pullBoard(id)) changed = true;
    }
    if (!boardMeta().workspaceDirty && await pullWorkspace()) changed = true;
    if (changed) persistState();
    if (hasPendingChanges()) scheduleSync();
    refreshUsers();
    setSyncState(pushFailed ? 'error' : 'synced', Date.now());
    renderSidebar();
    if (currentView === 'tasks') renderMain();
    else if (currentView === 'calendar') renderCalendar();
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
              // Size and type come from the downloaded bytes, not from another member's board JSON.
              await saveFileToDB({ id: meta.id, cardId: card.id, name: String(meta.name || 'file'), size: blob.size, type: (typeof meta.type === 'string' && meta.type) ? meta.type.slice(0, 200) : (blob.type || 'application/octet-stream'), dataUrl });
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
