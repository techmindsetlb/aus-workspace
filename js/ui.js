/* AUS Workspace — Toasts, modal, rich text editor, checklist/label/comment helpers, confirm dialog.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ===== TOAST =====
function toast(msg, type='') {
  const c = document.getElementById('toastC');
  const t = document.createElement('div');
  t.className = 'toast' + (type ? ' '+type : '');
  const icon = document.createElement('i');
  icon.className = 'fa-regular fa-circle-' + (type === 'ok' ? 'check' : type === 'err' ? 'xmark' : 'info');
  t.append(icon, document.createTextNode(' ' + String(msg ?? '')));
  c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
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
  editingComments.push({ id: uid(), text, at, actor: AUTH.username || 'AUS' });
  if (!Array.isArray(editingActivity)) editingActivity = [];
  editingActivity.push({ id: uid(), text: 'Added a comment', at, actor: AUTH.username || 'AUS' });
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
  editingComments.forEach(c => items.push({ kind: 'comment', id: c.id, text: c.text, at: c.at, actor: c.actor || 'Unknown' }));
  (editingActivity || []).forEach(a => items.push({ kind: 'activity', id: a.id, text: a.text, at: a.at, actor: a.actor || 'Unknown' }));
  items.sort((a, b) => (b.at || 0) - (a.at || 0));
  el.innerHTML = items.length ? items.map(it => it.kind === 'comment'
    ? `
    <div class="comment-item">
      <span class="comment-avatar">A</span>
      <div class="comment-body">
        <div class="comment-text">${esc(it.text)}</div>
        <div class="comment-meta">${esc(it.actor)} · ${fmtCommentTime(it.at)}</div>
      </div>
      ${(it.actor === (AUTH.username || 'AUS') || activeBoardRole() === 'owner') ? `<button class="comment-del" onclick="delComment('${it.id}')" title="Delete comment"><i class="fa-regular fa-trash-can"></i></button>` : ''}
    </div>`
    : `
    <div class="activity-item">
      <span class="activity-icon"><i class="fa-solid fa-clock-rotate-left"></i></span>
      <div class="comment-body">
        <div class="activity-text">${esc(it.text)}</div>
        <div class="comment-meta">${esc(it.actor)} · ${fmtCommentTime(it.at)}</div>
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
