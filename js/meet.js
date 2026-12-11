/* AUS Workspace — "New meeting": create a Google Meet from the user's own Google account
   and invite any teammates. The server looks up the invitees' emails and asks Google
   Calendar to create the event with a Meet link; Google emails the invitations.
   Classic script: shares one global scope with the other js/*.js files. */

let meetMembers = [];          // every teammate's username (from /api/members)
let meetSelected = new Set();  // usernames picked for this meeting

async function openMeeting() {
  if (!SYNC.enabled) { toast('Log in to create meetings', 'err'); return; }
  meetSelected = new Set();
  const board = state.boards.find(b => b.id === activeBoardId);
  const pad = n => String(n).padStart(2, '0');
  const later = new Date(Date.now() + 60 * 60 * 1000);
  later.setMinutes(later.getMinutes() < 30 ? 30 : 60, 0, 0);
  const localValue = `${later.getFullYear()}-${pad(later.getMonth() + 1)}-${pad(later.getDate())}T${pad(later.getHours())}:${pad(later.getMinutes())}`;
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title"><i class="fa-solid fa-video"></i> New Google Meet</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l" for="meetTitle"><i class="fa-regular fa-heading"></i> Title</label>
        <input class="form-i" id="meetTitle" maxlength="200" value="${esc(board ? board.title + ' — sync' : 'Team meeting')}">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-regular fa-clock"></i> When</label>
        <div class="meet-when">
          <label class="meet-radio"><input type="radio" name="meetWhen" value="now" checked onchange="meetWhenChanged()"> Now</label>
          <label class="meet-radio"><input type="radio" name="meetWhen" value="later" onchange="meetWhenChanged()"> Schedule</label>
          <input class="form-i" type="datetime-local" id="meetStart" value="${localValue}" disabled>
          <select class="form-i meet-duration" id="meetDuration" aria-label="Duration">
            ${[15, 30, 45, 60, 90, 120].map(m => `<option value="${m}"${m === 30 ? ' selected' : ''}>${m < 60 ? m + ' min' : m / 60 + ' h'}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-g">
        <label class="form-l" for="meetSearch"><i class="fa-regular fa-user"></i> Invite <span class="meet-count" id="meetCount"></span></label>
        <div class="meet-pick-row">
          <input class="form-i" id="meetSearch" placeholder="Search teammates…" oninput="renderMeetMembers()" autocomplete="off">
          ${board ? '<button class="btn btn-ghost btn-sm" onclick="meetAddBoardMembers()" title="Invite everyone on this board"><i class="fa-solid fa-users"></i> This board</button>' : ''}
        </div>
        <div class="meet-members" id="meetMembers"><div class="comment-empty">Loading teammates…</div></div>
      </div>
      <div class="meet-hint">Invitations are sent by Google from your account. Each person gets the event and the Meet link.</div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" id="meetCreateBtn" onclick="createMeeting()"><i class="fa-solid fa-video"></i> Create meeting</button>
    </div>
  `);
  try {
    const res = await fetch(SYNC.url + '/api/members', { headers: authHeaders() });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || 'Could not load teammates');
    const me = String(AUTH.username || '').toLowerCase();
    meetMembers = (j.members || []).filter(u => String(u).toLowerCase() !== me);
  } catch (e) {
    meetMembers = [];
    toast(e.message, 'err');
  }
  renderMeetMembers();
}

function meetWhenChanged() {
  const later = document.querySelector('input[name="meetWhen"]:checked')?.value === 'later';
  const start = document.getElementById('meetStart');
  if (start) start.disabled = !later;
}

function renderMeetMembers() {
  const box = document.getElementById('meetMembers');
  if (!box) return;
  const q = (document.getElementById('meetSearch')?.value || '').trim().toLowerCase();
  const shown = meetMembers.filter(u => !q || u.toLowerCase().includes(q));
  box.innerHTML = shown.length
    ? shown.map(u => `
        <label class="meet-member${meetSelected.has(u) ? ' sel' : ''}">
          <input type="checkbox" data-user="${esc(u)}" ${meetSelected.has(u) ? 'checked' : ''} onchange="meetToggle(this)">
          <span class="meet-avatar">${esc(u.slice(0, 1).toUpperCase())}</span>
          <span>${esc(u)}</span>
        </label>`).join('')
    : `<div class="comment-empty">${meetMembers.length ? 'No teammate matches' : 'No other teammates have an account yet'}</div>`;
  const count = document.getElementById('meetCount');
  if (count) count.textContent = meetSelected.size ? `(${meetSelected.size} selected)` : '';
}

function meetToggle(input) {
  const u = input.dataset.user;
  if (input.checked) meetSelected.add(u); else meetSelected.delete(u);
  renderMeetMembers();
}

async function meetAddBoardMembers() {
  if (!activeBoardId) return;
  try {
    const res = await fetch(SYNC.url + '/api/users?boardId=' + encodeURIComponent(activeBoardId), { headers: authHeaders() });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || 'Could not load board members');
    const known = new Set(meetMembers);
    for (const u of j.users || []) if (known.has(u)) meetSelected.add(u);
    renderMeetMembers();
  } catch (e) { toast(e.message, 'err'); }
}

async function createMeeting() {
  const btn = document.getElementById('meetCreateBtn');
  const later = document.querySelector('input[name="meetWhen"]:checked')?.value === 'later';
  const startValue = document.getElementById('meetStart')?.value;
  if (later && !startValue) { toast('Pick a start time', 'err'); return; }
  const body = {
    title: document.getElementById('meetTitle')?.value.trim() || 'Team meeting',
    start: later ? new Date(startValue).toISOString() : 'now',
    durationMinutes: Number(document.getElementById('meetDuration')?.value || 30),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    attendees: [...meetSelected],
  };
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating…'; }
  try {
    const res = await fetch(SYNC.url + '/api/meet', {
      method: 'POST', headers: { ...authHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const j = await res.json().catch(() => ({}));
    if (j.needsGoogle) { showMeetConnect(j.error); return; }
    if (!res.ok) throw new Error(j.error || 'Could not create the meeting');
    showMeetCreated(j, body, later);
  } catch (e) {
    toast(e.message, 'err');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-video"></i> Create meeting'; }
  }
}

function showMeetConnect(reason) {
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title"><i class="fa-brands fa-google"></i> Connect your Google account</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <p class="meet-hint">${esc(reason || 'Connect your Google account first')}. Meetings are created in your own Google Calendar, so AUS Workspace needs permission to add events to it. You only do this once.</p>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="connectCalendar()"><i class="fa-brands fa-google"></i> Connect Google</button>
    </div>
  `);
}

function showMeetCreated(result, body, later) {
  const when = later ? new Date(body.start).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'now';
  const safeMeet = /^https:\/\/meet\.google\.com\//.test(result.meetUrl || '') ? result.meetUrl : '';
  const safeEvent = /^https:\/\/(www\.)?google\.com\/calendar\//.test(result.eventUrl || '') ? result.eventUrl : '';
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">✅ Meeting created</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="meet-result-title">${esc(body.title)}</div>
      <div class="meet-hint">Starts ${esc(when)} · ${result.invited ? `${result.invited} invitation${result.invited > 1 ? 's' : ''} sent` : 'no one invited'}</div>
      <div class="meet-link-row">
        <input class="form-i" id="meetLink" value="${esc(safeMeet)}" readonly>
        <button class="btn btn-ghost btn-sm" onclick="copyMeetLink()" title="Copy link"><i class="fa-regular fa-copy"></i></button>
      </div>
    </div>
    <div class="modal-f">
      ${safeEvent ? `<a class="btn btn-ghost" href="${esc(safeEvent)}" target="_blank" rel="noopener noreferrer"><i class="fa-regular fa-calendar"></i> Open in Calendar</a>` : ''}
      <a class="btn btn-accent" href="${esc(safeMeet)}" target="_blank" rel="noopener noreferrer" onclick="closeModal()"><i class="fa-solid fa-video"></i> ${later ? 'Open Meet' : 'Join now'}</a>
    </div>
  `);
}

async function copyMeetLink() {
  const v = document.getElementById('meetLink')?.value || '';
  try { await navigator.clipboard.writeText(v); toast('Link copied', 'ok'); }
  catch (e) { document.getElementById('meetLink')?.select(); }
}
