/* AUS Workspace — Collaborative whiteboard: one per board, same members and roles.
   Elements are saved one by one (server merges per element), the view polls for
   teammates' changes every 2 seconds while open and shows who else is here.
   Classic script: shares one global scope with the other js/*.js files. */

const WB_COLORS = ['#f4f4f2', '#25c19b', '#3176f4', '#b388ff', '#ff6b6b', '#ffd166', '#ff9f43', '#10101a'];
const WB_NOTE_FILLS = ['#ffd166', '#8ef5d4', '#b388ff', '#ff8a80', '#4dd0e1'];
const WB_POLL_MS = 2000;
const WB_OVERLAP_MS = 5000; // re-read recent changes: writes can commit out of order
const WB_TOOLS = [
  ['select', 'fa-arrow-pointer', 'Select & move (V)', 'v'],
  ['hand', 'fa-hand', 'Pan (H, or hold Space)', 'h'],
  ['pen', 'fa-pen', 'Pen (P)', 'p'],
  ['rect', 'fa-square', 'Rectangle (R)', 'r'],
  ['ellipse', 'fa-circle', 'Ellipse (O)', 'o'],
  ['arrow', 'fa-arrow-right-long', 'Arrow (A)', 'a'],
  ['text', 'fa-font', 'Text (T)', 't'],
  ['note', 'fa-note-sticky', 'Sticky note (N)', 'n'],
  ['eraser', 'fa-eraser', 'Eraser (E)', 'e'],
];

let wb = null; // the open whiteboard session

function wbBoardId() {
  if (wb && state.boards.some(b => b.id === wb.boardId)) return wb.boardId;
  return state.boards.some(b => b.id === activeBoardId) ? activeBoardId : state.boards[0]?.id || null;
}

function renderWhiteboard() {
  if (currentView !== 'whiteboard') return;
  const main = document.getElementById('mainContent');
  const boardId = wbBoardId();
  if (!boardId) {
    wbClose();
    main.innerHTML = `<div class="main-header"><div class="main-header-left"><div class="main-board-name">Whiteboard</div></div></div>
      <div class="wb-empty"><i class="fa-solid fa-chalkboard"></i><p>Create a board first: each board has its own whiteboard, shared with the board's members.</p></div>`;
    return;
  }
  if (!wb || wb.boardId !== boardId) { wbClose(); wb = wbNewSession(boardId); }
  const options = state.boards.map(b => `<option value="${esc(b.id)}" ${b.id === boardId ? 'selected' : ''}>${esc((b.icon || '') + ' ' + b.title)}</option>`).join('');
  main.innerHTML = `
    <div class="main-header">
      <div class="main-header-left">
        <div class="main-board-icon"><i class="fa-solid fa-chalkboard"></i></div>
        <div>
          <div class="main-board-name">Whiteboard</div>
          <div class="main-board-stats" id="wbStatus">Loading…</div>
        </div>
      </div>
      <div class="main-header-actions wb-header-actions">
        <div class="wb-viewers" id="wbViewers"></div>
        <select class="form-i wb-board-select" aria-label="Board" onchange="wbOpenBoard(this.value)">${options}</select>
        <button class="btn btn-ghost btn-sm" onclick="wbExportPng()" title="Download as PNG"><i class="fa-solid fa-download"></i></button>
        <button class="btn btn-ghost btn-sm wb-edit-only" onclick="wbClearAll()" title="Clear the whiteboard"><i class="fa-solid fa-trash-can"></i></button>
      </div>
    </div>
    <div class="wb-wrap" id="wbWrap">
      <div class="wb-toolbar" role="toolbar" aria-label="Whiteboard tools">
        ${WB_TOOLS.map(([id, icon, label]) => `<button class="wb-tool ${id === 'hand' || id === 'select' ? '' : 'wb-edit-only'}" data-tool="${id}" title="${label}" aria-label="${label}" onclick="wbSetTool('${id}')"><i class="fa-solid ${icon}"></i></button>`).join('')}
        <span class="wb-sep wb-edit-only"></span>
        ${WB_COLORS.map(c => `<button class="wb-swatch wb-edit-only" data-color="${c}" style="background:${c}" title="Colour" aria-label="Colour ${c}" onclick="wbSetColor('${c}')"></button>`).join('')}
        <span class="wb-sep wb-edit-only"></span>
        <select class="wb-width wb-edit-only" aria-label="Stroke width" onchange="wbSetWidth(this.value)">
          ${[2, 3, 5, 8, 12].map(n => `<option value="${n}" ${n === wb.width ? 'selected' : ''}>${n}px</option>`).join('')}
        </select>
        <span class="wb-sep wb-edit-only"></span>
        <button class="wb-tool wb-edit-only" onclick="wbUndo()" title="Undo (Ctrl+Z)" aria-label="Undo"><i class="fa-solid fa-rotate-left"></i></button>
        <button class="wb-tool wb-edit-only" onclick="wbRedo()" title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><i class="fa-solid fa-rotate-right"></i></button>
        <span class="wb-sep"></span>
        <button class="wb-tool" onclick="wbZoomBy(1.2)" title="Zoom in" aria-label="Zoom in"><i class="fa-solid fa-magnifying-glass-plus"></i></button>
        <button class="wb-tool" onclick="wbZoomBy(1 / 1.2)" title="Zoom out" aria-label="Zoom out"><i class="fa-solid fa-magnifying-glass-minus"></i></button>
        <button class="wb-tool" onclick="wbFit()" title="Fit everything" aria-label="Fit everything"><i class="fa-solid fa-expand"></i></button>
      </div>
      <canvas id="wbCanvas" class="wb-canvas" tabindex="0" aria-label="Whiteboard canvas"></canvas>
      <textarea id="wbEditor" class="wb-editor" hidden aria-label="Edit text"></textarea>
      <div class="wb-viewonly" id="wbViewOnly" hidden><i class="fa-solid fa-eye"></i> View only</div>
    </div>`;
  wbAttach();
  wbRefreshChrome();
  wbPoll(true);
}

function wbNewSession(boardId) {
  return {
    boardId, elements: new Map(), rev: 0, role: boardRoles[boardId] || 'owner', viewers: [],
    tool: 'pen', color: '#25c19b', width: 3, noteFill: WB_NOTE_FILLS[0],
    view: { x: 0, y: 0, zoom: 1 }, selected: null, action: null, space: false,
    pending: new Map(), sending: false, sendTimer: null, pollTimer: null, failures: 0,
    undo: [], redo: [], canvas: null, ctx: null, dpr: 1, editing: null, raf: 0, resize: null, fitted: false,
  };
}

function wbOpenBoard(boardId) {
  wbFlush();
  wbClose();
  wb = wbNewSession(boardId);
  renderWhiteboard();
}

function wbClose() {
  if (!wb) return;
  wbFlush();
  clearTimeout(wb.pollTimer);
  clearTimeout(wb.sendTimer);
  if (wb.resize) wb.resize.disconnect();
  wb = null;
}

const wbCanEdit = () => wb && wb.role !== 'viewer';

function wbRefreshChrome() {
  if (!wb) return;
  const wrap = document.getElementById('wbWrap');
  if (!wrap) return;
  wrap.classList.toggle('wb-readonly', !wbCanEdit());
  document.querySelectorAll('.wb-edit-only').forEach(el => { el.hidden = !wbCanEdit(); });
  const vo = document.getElementById('wbViewOnly'); if (vo) vo.hidden = wbCanEdit();
  if (!wbCanEdit() && !['hand', 'select'].includes(wb.tool)) wb.tool = 'hand';
  document.querySelectorAll('.wb-tool[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === wb.tool));
  document.querySelectorAll('.wb-swatch').forEach(b => b.classList.toggle('active', b.dataset.color === wb.color));
  const canvas = wb.canvas;
  if (canvas) canvas.style.cursor = wb.tool === 'hand' ? 'grab' : wb.tool === 'select' ? 'default' : wb.tool === 'text' ? 'text' : 'crosshair';
  const viewers = document.getElementById('wbViewers');
  if (viewers) viewers.innerHTML = wb.viewers.slice(0, 6).map(name =>
    `<span class="wb-avatar" style="background:${avatarColor(name)}" title="${esc(name)} is here">${esc(avatarInitial(name))}</span>`).join('');
  wbSetStatus();
}

function wbSetStatus(text) {
  const el = document.getElementById('wbStatus');
  if (!el || !wb) return;
  if (text) { el.textContent = text; return; }
  const n = [...wb.elements.values()].length;
  const others = wb.viewers.length ? ` · ${wb.viewers.length} other${wb.viewers.length > 1 ? 's' : ''} here` : '';
  el.textContent = (wb.failures ? '⚠️ Offline — changes will be sent when the connection is back · ' : '') + `${n} item${n === 1 ? '' : 's'}${others}`;
}

function wbSetTool(tool) { if (!wb) return; wbFinishEditing(); wb.tool = tool; wb.selected = null; wbRefreshChrome(); wbRender(); }
function wbSetColor(c) {
  if (!wb) return;
  wb.color = c;
  const sel = wb.selected && wb.elements.get(wb.selected);
  if (sel && wbCanEdit()) wbCommit(wb.selected, { ...sel, color: c });
  wbRefreshChrome();
}
function wbSetWidth(v) {
  if (!wb) return;
  wb.width = Number(v) || 3;
  const sel = wb.selected && wb.elements.get(wb.selected);
  if (sel && wbCanEdit() && sel.type !== 'text' && sel.type !== 'note') wbCommit(wb.selected, { ...sel, width: wb.width });
}

// ---------- geometry ----------
function wbToWorld(sx, sy) { return { x: (sx - wb.view.x) / wb.view.zoom, y: (sy - wb.view.y) / wb.view.zoom }; }
function wbNorm(el) {
  const x = Math.min(el.x, el.x + (el.w || 0)), y = Math.min(el.y, el.y + (el.h || 0));
  return { x, y, w: Math.abs(el.w || 0), h: Math.abs(el.h || 0) };
}
function wbTextLines(el) { return String(el.text || '').split('\n'); }
function wbBounds(el) {
  if (el.points) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [px, py] of el.points) { minX = Math.min(minX, px); minY = Math.min(minY, py); maxX = Math.max(maxX, px); maxY = Math.max(maxY, py); }
    return { x: el.x + minX, y: el.y + minY, w: maxX - minX, h: maxY - minY };
  }
  if (el.type === 'text') {
    const size = el.fontSize || 20;
    const lines = wbTextLines(el);
    let width = 0;
    if (wb?.ctx) { wb.ctx.font = `${size}px 'Space Grotesk', sans-serif`; for (const l of lines) width = Math.max(width, wb.ctx.measureText(l).width); }
    else width = Math.max(...lines.map(l => l.length)) * size * 0.6;
    return { x: el.x, y: el.y, w: Math.max(width, size), h: lines.length * size * 1.3 };
  }
  return wbNorm(el);
}
function wbDistToSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function wbHit(p) {
  const tol = 6 / wb.view.zoom;
  const sorted = [...wb.elements.entries()].sort((a, b) => (b[1].z || 0) - (a[1].z || 0));
  for (const [id, el] of sorted) {
    if (el.points) {
      for (let i = 0; i < el.points.length; i++) {
        const a = { x: el.x + el.points[i][0], y: el.y + el.points[i][1] };
        const b = el.points[i + 1] ? { x: el.x + el.points[i + 1][0], y: el.y + el.points[i + 1][1] } : a;
        if (wbDistToSegment(p, a, b) <= tol + (el.width || 3) / 2) return id;
      }
      continue;
    }
    const r = wbBounds(el);
    if (p.x >= r.x - tol && p.x <= r.x + r.w + tol && p.y >= r.y - tol && p.y <= r.y + r.h + tol) return id;
  }
  return null;
}
function wbNextZ() { let z = 0; for (const el of wb.elements.values()) z = Math.max(z, el.z || 0); return z + 1; }

// ---------- rendering ----------
function wbRender() {
  if (!wb || !wb.ctx || wb.raf) return;
  wb.raf = requestAnimationFrame(() => { if (wb) { wb.raf = 0; wbDraw(); } });
}

function wbDrawElement(ctx, el) {
  ctx.save();
  ctx.strokeStyle = el.color; ctx.fillStyle = el.color;
  ctx.lineWidth = el.width || 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (el.type === 'pen') {
    ctx.beginPath();
    el.points.forEach(([px, py], i) => (i ? ctx.lineTo(el.x + px, el.y + py) : ctx.moveTo(el.x + px, el.y + py)));
    if (el.points.length === 1) ctx.lineTo(el.x + el.points[0][0] + 0.1, el.y + el.points[0][1]);
    ctx.stroke();
  } else if (el.type === 'rect' || el.type === 'ellipse') {
    const r = wbNorm(el);
    ctx.beginPath();
    if (el.type === 'rect') ctx.roundRect(r.x, r.y, r.w, r.h, 6);
    else ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
    if (el.fill) { ctx.fillStyle = el.fill; ctx.fill(); }
    ctx.stroke();
  } else if (el.type === 'line' || el.type === 'arrow') {
    const [a, b] = [el.points[0], el.points[el.points.length - 1]];
    const ax = el.x + a[0], ay = el.y + a[1], bx = el.x + b[0], by = el.y + b[1];
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    if (el.type === 'arrow' && (ax !== bx || ay !== by)) {
      const angle = Math.atan2(by - ay, bx - ax), head = 10 + (el.width || 3) * 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - head * Math.cos(angle - 0.45), by - head * Math.sin(angle - 0.45));
      ctx.lineTo(bx - head * Math.cos(angle + 0.45), by - head * Math.sin(angle + 0.45));
      ctx.closePath(); ctx.fill();
    }
  } else if (el.type === 'text') {
    const size = el.fontSize || 20;
    ctx.font = `${size}px 'Space Grotesk', sans-serif`; ctx.textBaseline = 'top';
    wbTextLines(el).forEach((line, i) => ctx.fillText(line, el.x, el.y + i * size * 1.3));
  } else if (el.type === 'note') {
    const r = wbNorm(el);
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.fillStyle = el.fill || WB_NOTE_FILLS[0];
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.shadowColor = 'transparent';
    const size = el.fontSize || 16, pad = 12;
    ctx.fillStyle = '#1a1a22';
    ctx.font = `${size}px 'Space Grotesk', sans-serif`; ctx.textBaseline = 'top';
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    let y = r.y + pad;
    for (const para of wbTextLines(el)) {
      let line = '';
      for (const word of para.split(' ')) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > r.w - pad * 2 && line) { ctx.fillText(line, r.x + pad, y); y += size * 1.3; line = word; }
        else line = test;
      }
      ctx.fillText(line, r.x + pad, y); y += size * 1.3;
    }
    ctx.restore();
  }
  ctx.restore();
}

function wbDraw() {
  const { ctx, canvas, view, dpr } = wb;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr * view.zoom, 0, 0, dpr * view.zoom, dpr * view.x, dpr * view.y);
  // dotted grid
  const step = 32, tl = wbToWorld(0, 0), br = wbToWorld(canvas.width / dpr, canvas.height / dpr);
  if (view.zoom > 0.35) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    for (let x = Math.floor(tl.x / step) * step; x < br.x; x += step)
      for (let y = Math.floor(tl.y / step) * step; y < br.y; y += step) ctx.fillRect(x - 1 / view.zoom, y - 1 / view.zoom, 2 / view.zoom, 2 / view.zoom);
  }
  const sorted = [...wb.elements.values()].sort((a, b) => (a.z || 0) - (b.z || 0));
  for (const el of sorted) if (!(wb.editing && wb.editing.id && wb.elements.get(wb.editing.id) === el && el.type === 'text')) wbDrawElement(ctx, el);
  const sel = wb.selected && wb.elements.get(wb.selected);
  if (sel) {
    const r = wbBounds(sel), pad = 6 / view.zoom;
    ctx.save();
    ctx.strokeStyle = '#8ef5d4'; ctx.lineWidth = 1.5 / view.zoom; ctx.setLineDash([6 / view.zoom, 4 / view.zoom]);
    ctx.strokeRect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);
    if (wbResizable(sel)) { ctx.setLineDash([]); ctx.fillStyle = '#8ef5d4'; const h = 10 / view.zoom; ctx.fillRect(r.x + r.w + pad - h / 2, r.y + r.h + pad - h / 2, h, h); }
    ctx.restore();
  }
}
const wbResizable = el => el && ['rect', 'ellipse', 'note'].includes(el.type);
function wbOnResizeHandle(p) {
  const sel = wb.selected && wb.elements.get(wb.selected);
  if (!wbResizable(sel)) return false;
  const r = wbBounds(sel), pad = 6 / wb.view.zoom, h = 10 / wb.view.zoom;
  return Math.abs(p.x - (r.x + r.w + pad)) <= h && Math.abs(p.y - (r.y + r.h + pad)) <= h;
}

// ---------- input ----------
function wbAttach() {
  const canvas = document.getElementById('wbCanvas');
  wb.canvas = canvas;
  wb.ctx = canvas.getContext('2d');
  const fit = () => {
    if (!wb) return;
    wb.dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * wb.dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * wb.dpr));
    wbDraw();
  };
  wb.resize = new ResizeObserver(fit);
  wb.resize.observe(canvas);
  fit();
  canvas.addEventListener('pointerdown', wbPointerDown);
  canvas.addEventListener('pointermove', wbPointerMove);
  canvas.addEventListener('pointerup', wbPointerUp);
  canvas.addEventListener('pointercancel', wbPointerUp);
  canvas.addEventListener('dblclick', wbDoubleClick);
  canvas.addEventListener('wheel', wbWheel, { passive: false });
  const editor = document.getElementById('wbEditor');
  editor.addEventListener('blur', () => wbFinishEditing());
  editor.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); wbFinishEditing(); }
  });
}

function wbPoint(e) { const r = wb.canvas.getBoundingClientRect(); return { sx: e.clientX - r.left, sy: e.clientY - r.top }; }

function wbPointerDown(e) {
  if (!wb) return;
  wbFinishEditing();
  wb.canvas.focus();
  wb.canvas.setPointerCapture(e.pointerId);
  const { sx, sy } = wbPoint(e);
  const p = wbToWorld(sx, sy);
  if (wb.tool === 'hand' || wb.space || e.button === 1 || !wbCanEdit() && wb.tool !== 'select') {
    wb.action = { kind: 'pan', sx, sy, vx: wb.view.x, vy: wb.view.y };
    wb.canvas.style.cursor = 'grabbing';
    return;
  }
  if (e.button !== 0) return;
  const style = { color: wb.color, width: wb.width, z: wbNextZ() };
  switch (wb.tool) {
    case 'select': {
      if (wbCanEdit() && wbOnResizeHandle(p)) {
        const el = wb.elements.get(wb.selected);
        wb.action = { kind: 'resize', id: wb.selected, before: structuredClone(el), start: p };
        return;
      }
      const id = wbHit(p);
      wb.selected = id;
      if (id && wbCanEdit()) wb.action = { kind: 'move', id, before: structuredClone(wb.elements.get(id)), start: p };
      else if (!id) wb.action = { kind: 'pan', sx, sy, vx: wb.view.x, vy: wb.view.y };
      wbRender();
      return;
    }
    case 'pen': wbStartDraw({ type: 'pen', x: p.x, y: p.y, points: [[0, 0]], ...style }); return;
    case 'rect': case 'ellipse': wbStartDraw({ type: wb.tool, x: p.x, y: p.y, w: 0, h: 0, ...style }); return;
    case 'arrow': wbStartDraw({ type: 'arrow', x: p.x, y: p.y, points: [[0, 0], [0, 0]], ...style }); return;
    case 'text': {
      const hit = wbHit(p), el = hit && wb.elements.get(hit);
      if (el && (el.type === 'text' || el.type === 'note')) { wbEditText(hit); return; }
      const id = uid();
      wb.elements.set(id, { type: 'text', x: p.x, y: p.y, text: '', fontSize: 20, color: wb.color === '#10101a' ? '#f4f4f2' : wb.color, z: style.z });
      wbEditText(id, true);
      return;
    }
    case 'note': {
      const id = uid();
      wb.elements.set(id, { type: 'note', x: p.x - 90, y: p.y - 70, w: 180, h: 140, text: '', fontSize: 16, color: '#1a1a22', fill: wb.noteFill, z: style.z });
      wb.noteFill = WB_NOTE_FILLS[(WB_NOTE_FILLS.indexOf(wb.noteFill) + 1) % WB_NOTE_FILLS.length];
      wbEditText(id, true);
      return;
    }
    case 'eraser': wb.action = { kind: 'erase' }; wbEraseAt(p); return;
  }
}

function wbStartDraw(el) {
  const id = uid();
  wb.elements.set(id, el);
  wb.action = { kind: 'draw', id };
  wbRender();
}

function wbPointerMove(e) {
  if (!wb || !wb.action) return;
  const { sx, sy } = wbPoint(e);
  const p = wbToWorld(sx, sy);
  const a = wb.action;
  if (a.kind === 'pan') { wb.view.x = a.vx + (sx - a.sx); wb.view.y = a.vy + (sy - a.sy); wbRender(); return; }
  if (a.kind === 'erase') { wbEraseAt(p); return; }
  const el = wb.elements.get(a.id);
  if (!el) return;
  if (a.kind === 'draw') {
    if (el.type === 'pen') {
      const last = el.points[el.points.length - 1];
      const nx = p.x - el.x, ny = p.y - el.y;
      if (Math.hypot(nx - last[0], ny - last[1]) * wb.view.zoom > 1.5 && el.points.length < 9999) el.points.push([nx, ny]);
    } else if (el.points) el.points[1] = [p.x - el.x, p.y - el.y];
    else { el.w = p.x - el.x; el.h = p.y - el.y; }
  } else if (a.kind === 'move') {
    el.x = a.before.x + (p.x - a.start.x);
    el.y = a.before.y + (p.y - a.start.y);
  } else if (a.kind === 'resize') {
    const r = wbNorm(a.before);
    el.x = r.x; el.y = r.y;
    el.w = Math.max(20, r.w + (p.x - a.start.x));
    el.h = Math.max(20, r.h + (p.y - a.start.y));
  }
  wbRender();
}

function wbPointerUp() {
  if (!wb || !wb.action) return;
  const a = wb.action;
  wb.action = null;
  wbRefreshChrome();
  if (a.kind === 'draw') {
    const el = wb.elements.get(a.id);
    const r = wbBounds(el);
    const tiny = el.type !== 'pen' && r.w < 3 && r.h < 3;
    wb.elements.delete(a.id);
    if (!tiny) wbCommit(a.id, el, null);
  } else if (a.kind === 'move' || a.kind === 'resize') {
    const el = wb.elements.get(a.id);
    if (el && JSON.stringify(el) !== JSON.stringify(a.before)) wbCommit(a.id, el, a.before);
  }
  wbRender();
}

function wbEraseAt(p) {
  const id = wbHit(p);
  if (id) wbCommit(id, null);
}

function wbDoubleClick(e) {
  if (!wb || !wbCanEdit()) return;
  const { sx, sy } = wbPoint(e);
  const id = wbHit(wbToWorld(sx, sy));
  const el = id && wb.elements.get(id);
  if (el && (el.type === 'text' || el.type === 'note')) wbEditText(id);
}

function wbWheel(e) {
  if (!wb) return;
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) {
    const { sx, sy } = wbPoint(e);
    wbZoomAt(Math.exp(-e.deltaY * 0.0015), sx, sy);
  } else {
    wb.view.x -= e.deltaX; wb.view.y -= e.deltaY; wbRender();
  }
}

function wbZoomAt(factor, sx, sy) {
  const zoom = Math.min(4, Math.max(0.1, wb.view.zoom * factor));
  const p = wbToWorld(sx, sy);
  wb.view.zoom = zoom;
  wb.view.x = sx - p.x * zoom;
  wb.view.y = sy - p.y * zoom;
  wbRender();
}
function wbZoomBy(factor) { if (wb?.canvas) wbZoomAt(factor, wb.canvas.clientWidth / 2, wb.canvas.clientHeight / 2); }

function wbFit() {
  if (!wb?.canvas) return;
  const els = [...wb.elements.values()];
  const cw = wb.canvas.clientWidth, ch = wb.canvas.clientHeight;
  if (!els.length) { wb.view = { x: cw / 2, y: ch / 2, zoom: 1 }; wbRender(); return; }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const el of els) { const r = wbBounds(el); minX = Math.min(minX, r.x); minY = Math.min(minY, r.y); maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h); }
  const zoom = Math.min(2, Math.max(0.1, Math.min((cw - 80) / Math.max(1, maxX - minX), (ch - 80) / Math.max(1, maxY - minY))));
  wb.view = { zoom, x: cw / 2 - ((minX + maxX) / 2) * zoom, y: ch / 2 - ((minY + maxY) / 2) * zoom };
  wbRender();
}

// ---------- text editing ----------
function wbEditText(id, isNew = false) {
  if (!wbCanEdit()) return;
  const el = wb.elements.get(id);
  const editor = document.getElementById('wbEditor');
  if (!el || !editor) return;
  wb.editing = { id, before: isNew ? null : structuredClone(el) };
  wb.selected = null;
  const r = wbBounds(el), z = wb.view.zoom;
  const size = (el.fontSize || 16) * z;
  Object.assign(editor.style, {
    left: `${r.x * z + wb.view.x}px`, top: `${r.y * z + wb.view.y}px`,
    width: `${Math.max(el.type === 'note' ? r.w * z : 240, 120)}px`, height: `${Math.max(el.type === 'note' ? r.h * z : size * 2.6, 40)}px`,
    fontSize: `${size}px`, color: el.type === 'note' ? '#1a1a22' : el.color,
    background: el.type === 'note' ? (el.fill || WB_NOTE_FILLS[0]) : 'rgba(10,10,16,0.85)',
  });
  editor.value = el.text || '';
  editor.hidden = false;
  wbRender();
  setTimeout(() => editor.focus(), 0);
}

function wbFinishEditing() {
  if (!wb || !wb.editing) return;
  const { id, before } = wb.editing;
  wb.editing = null;
  const editor = document.getElementById('wbEditor');
  const el = wb.elements.get(id);
  if (editor) editor.hidden = true;
  if (!el) return;
  const text = (editor?.value || '').slice(0, 5000);
  if (el.type === 'text' && !text.trim()) {             // empty text: remove it
    wb.elements.delete(id);
    if (before) wbCommit(id, null, before);
  } else {
    const after = { ...el, text };
    if (!before) { wb.elements.delete(id); wbCommit(id, after, null); }
    else if (before.text !== text) wbCommit(id, after, before);
  }
  wbRender();
}

// ---------- changes, undo, sync ----------
/** Apply a change locally, record it for undo, and queue it for the server.
 *  `before` defaults to the current element (pass null for a newly created one). */
function wbCommit(id, after, before = wb.elements.get(id) ?? null, fromHistory = false) {
  if (!wbCanEdit()) return;
  before = before ? structuredClone(before) : null;
  if (after) wb.elements.set(id, structuredClone(after)); else wb.elements.delete(id);
  if (!after && wb.selected === id) wb.selected = null;
  if (!fromHistory) { wb.undo.push({ id, before, after: after ? structuredClone(after) : null }); if (wb.undo.length > 200) wb.undo.shift(); wb.redo = []; }
  wb.pending.set(id, after ? structuredClone(after) : null);
  clearTimeout(wb.sendTimer);
  wb.sendTimer = setTimeout(wbSend, 250);
  wbSetStatus();
  wbRender();
}

function wbUndo() {
  if (!wb || !wbCanEdit()) return;
  const step = wb.undo.pop();
  if (!step) return;
  wb.redo.push(step);
  wbCommit(step.id, step.before, undefined, true);
}
function wbRedo() {
  if (!wb || !wbCanEdit()) return;
  const step = wb.redo.pop();
  if (!step) return;
  wb.undo.push(step);
  wbCommit(step.id, step.after, undefined, true);
}

async function wbSend() {
  if (!wb || wb.sending || !wb.pending.size || !SYNC.enabled) return;
  const session = wb;
  const batch = [...session.pending.entries()].slice(0, 300);
  session.sending = true;
  try {
    const res = await fetch(SYNC.url + '/api/whiteboard', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ boardId: session.boardId, changes: batch.map(([id, data]) => (data ? { id, data } : { id, deleted: true })) }),
    });
    if (res.status === 401) { onAuthExpired(); return; }
    if (res.status === 403) { session.role = 'viewer'; session.pending.clear(); toast('🔒 This whiteboard is view-only for you', 'err'); wbRefreshChrome(); return; }
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      if (res.status === 400 || res.status === 413) {        // will never be accepted: drop and say so
        for (const [id] of batch) session.pending.delete(id);
        toast('⚠️ Whiteboard: ' + (j.error || 'change rejected'), 'err');
        return;
      }
      throw new Error('HTTP ' + res.status);
    }
    for (const [id, data] of batch) if (JSON.stringify(session.pending.get(id)) === JSON.stringify(data)) session.pending.delete(id);
    session.failures = 0;
  } catch (e) {
    session.failures++;
  } finally {
    session.sending = false;
    if (wb === session) {
      wbSetStatus();
      if (session.pending.size) session.sendTimer = setTimeout(wbSend, session.failures ? Math.min(30000, 2000 * session.failures) : 50);
    }
  }
}

/** Send queued changes now (leaving the whiteboard, switching board, hiding the tab). */
function wbFlush() {
  if (!wb || !wb.pending.size) return;
  wbFinishEditing();
  const changes = [...wb.pending.entries()].slice(0, 300).map(([id, data]) => (data ? { id, data } : { id, deleted: true }));
  const body = JSON.stringify({ boardId: wb.boardId, changes });
  // keepalive lets the request finish if the page is closing, but browsers cap it at 64 KB.
  fetch(SYNC.url + '/api/whiteboard', { method: 'POST', headers: authHeaders(), keepalive: body.length < 60000, body }).catch(() => {});
  wb.pending.clear();
}

async function wbPoll(first = false) {
  if (!wb || currentView !== 'whiteboard') return;
  const session = wb;
  clearTimeout(session.pollTimer);
  if (document.visibilityState === 'visible' && SYNC.enabled) {
    try {
      const since = first ? 0 : Math.max(0, session.rev - WB_OVERLAP_MS);
      const res = await fetch(`${SYNC.url}/api/whiteboard?boardId=${encodeURIComponent(session.boardId)}&since=${since}`, { headers: authHeaders() });
      if (res.status === 401) { onAuthExpired(); return; }
      if (res.status === 403) { if (wb === session) { toast('🔒 You no longer have access to this board', 'err'); wbClose(); switchView('tasks'); } return; }
      if (res.ok && wb === session) {
        const j = await res.json();
        const busy = new Set([session.action?.id, session.editing?.id].filter(Boolean));
        for (const e of j.elements || []) {
          if (session.pending.has(e.id) || busy.has(e.id)) continue; // local, unsent work wins until sent
          if (e.deleted || !e.data) session.elements.delete(e.id); else session.elements.set(e.id, e.data);
        }
        session.rev = Math.max(session.rev, Number(j.rev) || 0);
        session.viewers = Array.isArray(j.viewers) ? j.viewers : [];
        if (j.role && j.role !== session.role) { session.role = j.role; setBoardRole(session.boardId, j.role); }
        session.failures = 0;
        if (first && !session.fitted) { session.fitted = true; wbFit(); }
        wbRefreshChrome();
        wbRender();
      }
    } catch (e) {
      session.failures++;
      wbSetStatus();
    }
  }
  if (wb === session) session.pollTimer = setTimeout(() => wbPoll(), WB_POLL_MS);
}

function wbClearAll() {
  if (!wb || !wbCanEdit() || !wb.elements.size) return;
  confirm('🧹', 'Clear the whiteboard?', 'Everything on this board\'s whiteboard is removed for all members.', () => {
    closeModal();
    if (!wb) return;
    for (const id of [...wb.elements.keys()]) wbCommit(id, null);
    toast('🧹 Whiteboard cleared — Undo (Ctrl+Z) brings items back one by one', 'ok');
  });
}

function wbExportPng() {
  if (!wb) return;
  const els = [...wb.elements.values()].sort((a, b) => (a.z || 0) - (b.z || 0));
  if (!els.length) { toast('The whiteboard is empty', 'err'); return; }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const el of els) { const r = wbBounds(el); minX = Math.min(minX, r.x); minY = Math.min(minY, r.y); maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h); }
  const pad = 40, scale = Math.min(2, 8000 / Math.max(maxX - minX + pad * 2, maxY - minY + pad * 2));
  const out = document.createElement('canvas');
  out.width = Math.ceil((maxX - minX + pad * 2) * scale);
  out.height = Math.ceil((maxY - minY + pad * 2) * scale);
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#0a0a10'; ctx.fillRect(0, 0, out.width, out.height);
  ctx.setTransform(scale, 0, 0, scale, (pad - minX) * scale, (pad - minY) * scale);
  for (const el of els) wbDrawElement(ctx, el);
  const board = state.boards.find(b => b.id === wb.boardId);
  const name = String(board?.title || 'whiteboard').replace(/[^\w\- ]+/g, '').trim().slice(0, 60) || 'whiteboard';
  out.toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name} - whiteboard.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, 'image/png');
}

// Shortcuts while the whiteboard is open (ignored while typing in a field).
document.addEventListener('keydown', e => {
  if (!wb || currentView !== 'whiteboard') return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (document.getElementById('modalOverlay')?.classList.contains('active')) return;
  if (e.key === ' ') { wb.space = true; if (wb.canvas) wb.canvas.style.cursor = 'grab'; e.preventDefault(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? wbRedo() : wbUndo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); wbRedo(); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && wb.selected && wbCanEdit()) { e.preventDefault(); wbCommit(wb.selected, null); return; }
  if (e.key === 'Escape') { wb.selected = null; wbRender(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tool = WB_TOOLS.find(([, , , key]) => key === e.key.toLowerCase());
  if (tool && (wbCanEdit() || ['hand', 'select'].includes(tool[0]))) wbSetTool(tool[0]);
});
document.addEventListener('keyup', e => {
  if (wb && e.key === ' ') { wb.space = false; wbRefreshChrome(); }
});
document.addEventListener('visibilitychange', () => {
  if (!wb) return;
  if (document.visibilityState === 'hidden') wbFlush();
  else wbPoll();
});
