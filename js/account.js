/* AUS Workspace — Settings, profile, Google Calendar, account security.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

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
        <input class="form-i" id="editSyncUrl" value="${esc(settings.syncUrl || '')}" placeholder="${DEFAULT_SYNC_URL}">
      </div>
      <div class="form-g">
        <div class="form-hint" style="margin-bottom:6px">${syncStatusText()}</div>
        <button class="btn btn-ghost btn-sm" onclick="syncNow()"><i class="fa-solid fa-rotate"></i> Sync now</button>
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-file-export"></i> Data backup</label>
        <button class="btn btn-ghost btn-sm" onclick="exportWorkspaceData()"><i class="fa-solid fa-download"></i> Export workspace JSON</button>
        <div class="form-hint">Exports boards, tasks, settings and focus history. Attachment metadata is included; file contents remain in cloud/local attachment storage.</div>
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

function exportWorkspaceData() {
  const payload = {
    format: 'aus-workspace-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    account: AUTH.username || null,
    state,
    settings,
    focusSessions: loadSessions()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `aus-workspace-${AUTH.username || 'local'}-${date}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Workspace backup exported', 'ok');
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
        <input class="form-i" type="password" id="cpNew" placeholder="New password (min 10 characters)" autocomplete="new-password" style="margin-top:8px">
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
  if (nw.length < 10) { toast('New password must be at least 10 characters', 'err'); return; }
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
  loadActiveSessions();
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

async function loadActiveSessions() {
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
            ${s.current ? '' : `<button onclick="revokeSession('${esc(s.id)}')" title="Log out this device"><i class="fa-solid fa-xmark"></i></button>`}
          </div>`).join('')
      : '<div class="form-hint">No active sessions.</div>';
  } catch (e) { el.innerHTML = '<div class="form-hint">Could not load sessions</div>'; }
}

async function revokeSession(sessionId) {
  try {
    const res = await fetch(SYNC.url + '/api/sessions?id=' + encodeURIComponent(sessionId), { method: 'DELETE', headers: authHeaders() });
    if (res.ok) { toast('Session revoked', 'ok'); loadActiveSessions(); }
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
