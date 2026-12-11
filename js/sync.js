/* AUS Workspace — Accounts state and cloud sync (boards, workspace, attachments).
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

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

function reloadAccountWorkspace() {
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

function boardMeta() { try { return JSON.parse(getScopedStorage(BOARD_META_KEY) || '{}'); } catch(e) { return {}; } }
function saveBoardMeta(m) { try { setScopedStorage(BOARD_META_KEY, JSON.stringify(m)); } catch(e) {} }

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
    const dirtyBoards = meta.dirtyBoards || {};
    const deletedBoards = meta.deletedBoards || {};
    let failed = false;

    for (const boardId of Object.keys(deletedBoards)) {
      const res = await fetch(SYNC.url + '/api/board?boardId=' + encodeURIComponent(boardId), {
        method: 'DELETE', headers: authHeaders()
      });
      if (res.status === 401) { onAuthExpired(); return; }
      if (res.ok || res.status === 404 || res.status === 403) {
        delete deletedBoards[boardId];
        if (res.ok || res.status === 404) delete meta[boardId];
      } else failed = true;
    }

    for (const board of state.boards) {
      if (boardRoles[board.id] === 'viewer') continue; // view-only boards are never pushed back
      const at = Number(dirtyBoards[board.id] || 0);
      if (!at) continue;
      const res = await fetch(SYNC.url + '/api/board?boardId=' + encodeURIComponent(board.id), {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ data: board, updatedAt: at, baseUpdatedAt: Number(meta[board.id] || 0) })
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 401) { onAuthExpired(); return; }
      if (!res.ok) { console.warn('board push failed:', board.id, j.error); failed = true; continue; }
      if (j.rejected) {
        const conflictCopy = JSON.parse(JSON.stringify(board));
        conflictCopy.id = uid();
        conflictCopy.title = `${board.title} · Conflict copy`;
        conflictCopy.owner = AUTH.username || '';
        state.boards.push(conflictCopy);
        dirtyBoards[conflictCopy.id] = Date.now();
        try { setScopedStorage(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
        await pullBoard(board.id);
        // pullBoard updates its own metadata snapshot. Merge it back before the
        // final save below and persist the server version alongside the local
        // conflict copy so a page refresh cannot restore the stale original.
        Object.assign(meta, boardMeta());
        try { setScopedStorage(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
        toast(`⚠️ Concurrent changes detected on ${board.title}. Your version was preserved as a conflict copy.`, 'err');
      }
      if (Number((meta.dirtyBoards || {})[board.id]) === at) delete dirtyBoards[board.id];
      if (!j.rejected) meta[board.id] = at;
    }
    const wAt = Number(meta.workspaceDirty || 0);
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
        if (Number(meta.workspaceDirty || 0) === wAt) delete meta.workspaceDirty;
        if (!wj.rejected) meta.workspace = wAt;
      }
    }
    meta.dirtyBoards = dirtyBoards;
    meta.deletedBoards = deletedBoards;
    saveBoardMeta(meta);
    setSyncState(failed ? 'error' : 'synced', Date.now());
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
  if (meta.dirtyBoards) delete meta.dirtyBoards[boardId];
  if (meta.deletedBoards) delete meta.deletedBoards[boardId];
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
    const remoteDeleted = new Set((j.deletedBoards || []).map(b => b.boardId));
    let changed = false;
    let pruned = false;
    for (const board of state.boards.slice()) {
      const r = remote.get(board.id);
      const localAt = meta[board.id] || 0;
      if (r) {
        if (r.updatedAt > localAt && await pullBoard(board.id)) { Object.assign(meta, boardMeta()); changed = true; }
        remote.delete(board.id);
      } else {
        // Not in the server's authorized list (owner + shares). Keep boards we
        // own (a fresh board may not have been pushed yet), but drop shared
        // boards we no longer have access to — you only see boards you were added to.
        const owned = !board.owner || String(board.owner).toLowerCase() === String(AUTH.username || '').toLowerCase();
        if (!owned || remoteDeleted.has(board.id)) {
          state.boards = state.boards.filter(b => b.id !== board.id);
          delete meta[board.id];
          delete boardRoles[board.id];
          pruned = true;
          if (board.id === activeBoardId) activeBoardId = state.boards.length ? state.boards[0].id : null;
        } else if (!(meta.deletedBoards || {})[board.id]) {
          if (!meta.dirtyBoards || typeof meta.dirtyBoards !== 'object') meta.dirtyBoards = {};
          meta.dirtyBoards[board.id] = meta.dirtyBoards[board.id] || Date.now();
        }
      }
    }
    if (pruned) {
      try { setScopedStorage(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
      saveBoardMeta(meta);
      changed = true;
    }
    for (const [id] of remote) {
      if (!state.boards.some(b => b.id === id) && await pullBoard(id)) { Object.assign(meta, boardMeta()); changed = true; }
    }
    if (await pullWorkspace()) { Object.assign(meta, boardMeta()); changed = true; }
    if (changed) {
      try { setScopedStorage(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
    }
    saveBoardMeta(meta);
    if (Object.keys(meta.dirtyBoards || {}).length) scheduleSync();
    refreshUsers();
    setSyncState('synced', Date.now());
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
