/* AUS Workspace — Board CRUD, integrations config, sharing, lists, activity feed, list menu.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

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
  const isOwner = activeBoardRole() === 'owner';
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
        <input class="form-i" id="editBoardIcon" value="${esc(board.icon)}" maxlength="2">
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
  if (activeBoardRole() !== 'owner') { toast('Only the board owner can delete this board', 'err'); return; }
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
    (card.activity || []).forEach(a => entries.push({ text: a.text, card: card.title, list: list.title, at: a.at, actor: a.actor || 'Unknown' }))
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
            <div class="comment-meta">${esc(e.actor)} · ${esc(e.list)} · ${fmtCommentTime(e.at)}</div>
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
