/* AUS Workspace — Navigation, sidebar, board view, drag & drop, add card.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ===== NAVIGATION =====
function switchView(view) {
  if (view !== 'whiteboard') wbClose();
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
  else if (view === 'whiteboard') renderWhiteboard();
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
      <span class="board-item-icon" style="background:${COLOR_HEX[b.color]}22">${esc(b.icon)}</span>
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
  refreshUsers(id);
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
  const owner = activeBoardRole() === 'owner';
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
        <div class="main-board-icon" style="background:${COLOR_HEX[board.color]}22">${esc(board.icon)}</div>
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
        ${viewer ? '' : `<button class="btn btn-ghost btn-sm" onclick="editBoard()"><i class="fa-solid fa-pen"></i></button>`}
        ${owner ? `<button class="btn btn-ghost btn-sm" onclick="delBoard()"><i class="fa-solid fa-trash-can"></i></button>` : ''}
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
  const chk = (kind, val, label) => `<label class="filter-opt"><input type="checkbox" ${boardFilter[kind].includes(val) ? 'checked' : ''} onchange="toggleFilter('${kind}','${encodeURIComponent(val)}',true)"><span>${label}</span></label>`;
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
    const today = localDateKey();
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
      else { dueLabel = '📅 ' + esc(c.due); }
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
          ${c.notes && c.notes !== '<br>' ? `<div class="card-notes-preview">${sanitizeRichHTML(c.notes)}</div>` : ''}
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
        <label class="form-l"><i class="fa-solid fa-paperclip"></i> Attachments <span style="color:var(--text-faint);font-weight:400">(max 20 MB each)</span></label>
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
  const notes = notesEl ? sanitizeRichHTML(notesEl.innerHTML.trim()) : '';
  const desc = notes ? richTextSummary(notes) : '';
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
