/* AUS Workspace — Event relay, filter panel, archive, copy, covers, custom fields, reminders.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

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
    const today = localDateKey();
    const weekEnd = localDateKey(new Date(Date.now() + 7 * 86400000));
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
function toggleFilter(kind, val, encoded = false) {
  if (encoded) val = decodeURIComponent(val);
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
function loadReminded() { try { return JSON.parse(getScopedStorage(REMIND_KEY) || '{}'); } catch(e) { return {}; } }
function saveReminded(m) { try { setScopedStorage(REMIND_KEY, JSON.stringify(m)); } catch(e) {} }
function requestNotificationPermission() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') Notification.requestPermission();
}
function checkDueReminders(force = false) {
  if (settings.reminders === false) return;
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted' && !force) return;
  const today = localDateKey();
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
