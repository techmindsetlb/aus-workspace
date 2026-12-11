/* AUS Workspace — Login, registration, 2FA, password reset, Google sign-in.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ===== AUTH (login / register) =====
// Full URL of the running app (path included, hash stripped) so the worker
// redirects OAuth / verify / reset callbacks back to the exact page. Using
// location.origin alone drops the subpath (e.g. /aus-workspace/) and lands on
// a 404 for sites hosted in a GitHub Pages subfolder.
function appOrigin() {
  return (location.origin && location.origin !== 'null') ? location.href.split('#')[0].replace(/\/+$/, '') : '';
}

// Redirect the browser to the worker's Google OAuth entry point. The worker
// exchanges the code server-side and bounces back with #google-token=...
// A per-attempt nonce stays in this tab's sessionStorage; the return is accepted only
// when the server echoes it, so a link carrying someone else's token is ignored.
const GOOGLE_NONCE_KEY = 'aus_google_nonce';
function googleLogin() {
  const btn = document.getElementById('googleBtn');
  if (btn) btn.disabled = true;
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  try { sessionStorage.setItem(GOOGLE_NONCE_KEY, nonce); } catch (e) {}
  const base = API_BASE;
  const origin = appOrigin();
  location.href = base + '/api/auth/google?nonce=' + nonce + (origin ? '&origin=' + encodeURIComponent(origin) : '');
}

// Called at boot: if Google bounced us back with #google-token=..., store the
// session and unlock. Returns true when it consumed a Google return.
function handleGoogleReturn() {
  const h = location.hash || '';
  if (!h || h.indexOf('google-token=') === -1) {
    if (h.indexOf('google-error=') !== -1) {
      const params = new URLSearchParams(h.slice(1));
      setAuthError(decodeURIComponent(params.get('google-error') || 'Google login failed'));
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
    }
    return false;
  }
  const params = new URLSearchParams(h.slice(1));
  const token = params.get('google-token');
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  if (!token) return false;
  let expected = '';
  try { expected = sessionStorage.getItem(GOOGLE_NONCE_KEY) || ''; sessionStorage.removeItem(GOOGLE_NONCE_KEY); } catch (e) {}
  if (!expected || params.get('nonce') !== expected) {
    // Not a sign-in this tab started (e.g. a link someone sent): ignore the token.
    checkAuth().then(() => { if (!AUTH.token) setAuthError('That Google sign-in link was not started here — sign in again'); });
    return true;
  }
  if (params.get('twofa')) {
    // Google user with 2FA enabled — finish with an authenticator code
    auth2fa = { tempToken: token, username: '' };
    showAuthScreen('');
    showAuthTab('login');
    set2faStep(true);
    return true;
  }
  finishGoogleLogin(token);
  return true;
}

// The account name comes from the server, never from the URL.
async function finishGoogleLogin(token) {
  try {
    const res = await fetch(API_BASE + '/api/me', { headers: { Authorization: 'Bearer ' + token } });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.username) { showAuthScreen('Google sign-in failed — try again'); return; }
    AUTH.token = token;
    AUTH.username = j.username;
  } catch (e) {
    showAuthScreen('Could not reach the server — try again');
    return;
  }
  saveAuth();
  reloadAccountWorkspace();
  settings.syncEnabled = true;
  saveSettings();
  syncSettings();
  unlockApp(true);
}

function deviceName() {
  try {
    const ua = navigator.userAgent || '';
    const browser = ua.includes('Firefox') ? 'Firefox' : ua.includes('Edg/') ? 'Edge' : ua.includes('Chrome') ? 'Chrome' : ua.includes('Safari') ? 'Safari' : 'Browser';
    const os = ua.includes('Windows') ? 'Windows' : ua.includes('Android') ? 'Android' : (ua.includes('iPhone') || ua.includes('iPad')) ? 'iOS' : ua.includes('Mac') ? 'macOS' : 'Device';
    return browser + ' · ' + os;
  } catch (e) { return 'This device'; }
}

let auth2fa = null; // { tempToken, username }

function set2faStep(on) {
  const wrap = document.getElementById('auth2faWrap');
  const tabs = document.getElementById('authTabs');
  const u = document.getElementById('authUsername');
  const e = document.getElementById('authEmail');
  const p = document.getElementById('authPassword');
  const btn = document.getElementById('authSubmitBtn');
  const g = document.getElementById('googleBtn');
  if (wrap) wrap.style.display = on ? '' : 'none';
  if (tabs) tabs.style.display = on ? 'none' : '';
  if (u) u.style.display = on ? 'none' : '';
  if (e) e.style.display = on ? 'none' : (authTab === 'register' ? '' : 'none');
  if (p) p.style.display = on ? 'none' : '';
  if (btn) btn.style.display = on ? 'none' : '';
  if (g) g.style.display = on ? 'none' : '';
  showForgotLink();
  if (on) {
    const code = document.getElementById('auth2faCode');
    if (code) { code.value = ''; setTimeout(() => code.focus(), 50); }
  }
}

async function submit2fa() {
  const code = document.getElementById('auth2faCode').value.trim();
  if (!code || !auth2fa) { setAuthError('Enter your 6-digit code'); return; }
  setAuthError('');
  const btn = document.getElementById('authSubmitBtn');
  try {
    const res = await fetch(API_BASE + '/api/2fa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device': deviceName() },
      body: JSON.stringify({ tempToken: auth2fa.tempToken, code })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setAuthError(j.error || 'Incorrect code'); return; }
    const username = j.username || auth2fa.username || '';
    auth2fa = null;
    AUTH.token = j.token;
    AUTH.username = username;
    saveAuth();
    reloadAccountWorkspace();
    settings.syncEnabled = true;
    saveSettings();
    syncSettings();
    unlockApp(true);
  } catch (e) {
    setAuthError(e.message === 'Failed to fetch' ? 'Cannot reach the server — check your connection and try again' : e.message);
  }
}

function cancel2fa() { auth2fa = null; set2faStep(false); showAuthTab(authTab); }

function showResend() { const el = document.getElementById('authResend'); if (el) el.style.display = ''; }
function hideResend() { const el = document.getElementById('authResend'); if (el) el.style.display = 'none'; }

async function resendVerify() {
  const username = (document.getElementById('authUsername').value || '').trim();
  if (!username) { setAuthError('Enter your username to resend'); return; }
  try {
    const base = API_BASE;
    await fetch(base + '/api/resend-verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, origin: appOrigin() }) });
    setAuthError('📧 Verification email sent — check your inbox');
    hideResend();
  } catch (e) { setAuthError('Could not resend — try again later'); }
}

function showForgotLink() {
  const fg = document.getElementById('authForgot');
  if (fg) fg.style.display = (authTab === 'login' && !auth2fa) ? '' : 'none';
}

async function forgotPassword() {
  const username = (document.getElementById('authUsername').value || '').trim();
  if (!username) { setAuthError('Enter your username to reset your password'); return; }
  setAuthError('');
  const btn = document.getElementById('authForgot')?.querySelector('button');
  if (btn) btn.disabled = true;
  try {
    const base = API_BASE;
    await fetch(base + '/api/forgot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, origin: appOrigin() }) });
    setAuthError('📧 If that account exists, a reset link is on its way — check your inbox');
  } catch (e) { setAuthError('Could not reach the server — try again later'); }
  finally { if (btn) btn.disabled = false; }
}

function showAuthTab(tab) {
  authTab = tab;
  auth2fa = null;
  set2faStep(false);
  const lt = document.getElementById('authTabLogin');
  const rt = document.getElementById('authTabRegister');
  if (lt) lt.classList.toggle('active', tab === 'login');
  if (rt) rt.classList.toggle('active', tab === 'register');
  const btn = document.getElementById('authSubmitBtn');
  if (btn) btn.textContent = tab === 'register' ? 'Sign up' : 'Log in';
  const email = document.getElementById('authEmail');
  if (email) email.style.display = tab === 'register' ? '' : 'none';
  const hint = document.getElementById('authHint');
  if (hint) hint.textContent = tab === 'register' ? 'Create an account — your boards sync to the cloud.' : 'New here? Create an account to get started.';
  setAuthError('');
  hideResend();
  showForgotLink();
}

function setAuthError(msg) { const el = document.getElementById('authError'); if (el) el.textContent = msg || ''; }

async function authSubmit() {
  const username = document.getElementById('authUsername').value.trim();
  const password = document.getElementById('authPassword').value;
  const email = document.getElementById('authEmail') ? document.getElementById('authEmail').value.trim() : '';
  setAuthError('');
  if (!username || !password) { setAuthError('Enter a username and password'); return; }
  const isRegister = authTab === 'register';
  if (isRegister && !email) { setAuthError('Enter your work email for verification and recovery'); return; }
  const btn = document.getElementById('authSubmitBtn');
  if (!btn) return;
  btn.disabled = true;
  btn.textContent = isRegister ? 'Creating…' : 'Logging in…';
  try {
    const body = isRegister ? { username, password, email, origin: appOrigin() } : { username, password };
    const res = await fetch(API_BASE + (isRegister ? '/api/register' : '/api/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device': deviceName() },
      body: JSON.stringify(body)
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (j.code === 'UNVERIFIED') { setAuthError(j.error + (j.email ? ' (' + j.email + ')' : '')); showResend(); }
      else setAuthError(j.error || 'Something went wrong (' + res.status + ')');
      return;
    }
    if (j.twoFactorRequired) {
      auth2fa = { tempToken: j.tempToken, username };
      set2faStep(true);
      return;
    }
    if (isRegister && j.requiresVerification) {
      showAuthTab('login');
      const userInput = document.getElementById('authUsername');
      const passInput = document.getElementById('authPassword');
      if (userInput) userInput.value = username;
      if (passInput) passInput.value = '';
      setAuthError(j.verifySent === false
        ? 'Account created, but the verification email could not be sent. Ask an administrator to check email delivery, then resend.'
        : 'Account created — check your email, verify the account, then log in.');
      showResend();
      return;
    }
    AUTH.token = j.token;
    AUTH.username = j.username;
    saveAuth();
    reloadAccountWorkspace();
    settings.syncEnabled = true;
    saveSettings();
    syncSettings();
    if (isRegister && email && j.verifySent === false) toast('⚠️ Could not send the verification email — check the Worker email settings', 'err');
    else if (isRegister && email && j.verifySent === true) toast('📧 Verification email sent — check your inbox', 'ok');
    unlockApp(true);
  } catch (e) {
    setAuthError(e.message === 'Failed to fetch' ? 'Cannot reach the server — check your connection and try again' : e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = authTab === 'register' ? 'Sign up' : 'Log in';
  }
}

function showAuthScreen(msg) {
  if (msg) setAuthError(msg);
  const s = document.getElementById('authScreen');
  if (s) s.classList.remove('hidden');
}

function unlockApp(justLoggedIn) {
  const s = document.getElementById('authScreen');
  if (s) s.classList.add('hidden');
  initApp(true); // initApp already starts the first sync pull
}

function logout() {
  if (AUTH.token) {
    // keepalive: the request completes even though the page reloads right away.
    fetch(SYNC.url + '/api/logout', { method: 'POST', headers: authHeaders(), keepalive: true }).catch(() => {});
  }
  clearAuth();
  // Reload for a clean slate: no state, caches or timers of this account survive
  // into the next login on this browser. Unsynced edits stay queued in this
  // account's storage and are pushed at its next login.
  location.reload();
}

// Boot-time hash handling for the account flows: #verified, #auth-error, #reset-token
function handleAuthHash() {
  const h = location.hash || '';
  const params = new URLSearchParams(h.slice(1));
  const clear = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } };
  if (h.indexOf('#verified') !== -1) { clear(); toast('✅ Email verified — you can log in now!', 'ok'); return true; }
  if (h.indexOf('#auth-error=') !== -1) { clear(); setAuthError(decodeURIComponent(params.get('auth-error') || 'Something went wrong')); return true; }
  if (h.indexOf('#reset-token=') !== -1) {
    resetToken = params.get('reset-token');
    clear();
    showResetModal();
    return true;
  }
  return false;
}

let resetToken = null;
function showResetModal() {
  showModal(`
    <div class="modal-h">
      <div class="modal-h-title">🔑 Set a new password</div>
      <button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="modal-b">
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-lock"></i> New password</label>
        <input class="form-i" type="password" id="resetPass" placeholder="At least 10 characters">
      </div>
      <div class="form-g">
        <label class="form-l"><i class="fa-solid fa-lock"></i> Confirm password</label>
        <input class="form-i" type="password" id="resetPass2" placeholder="Repeat the password" onkeydown="if(event.key==='Enter')submitReset()">
      </div>
      <div class="auth-error" id="resetErr"></div>
    </div>
    <div class="modal-f">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" onclick="submitReset()">Set password</button>
    </div>
  `);
}

async function submitReset() {
  const p1 = document.getElementById('resetPass')?.value || '';
  const p2 = document.getElementById('resetPass2')?.value || '';
  const err = document.getElementById('resetErr');
  if (p1.length < 10) { if (err) err.textContent = 'Password must be at least 10 characters'; return; }
  if (p1 !== p2) { if (err) err.textContent = 'Passwords do not match'; return; }
  if (!resetToken) { if (err) err.textContent = 'Reset link is invalid or expired'; return; }
  try {
    const base = API_BASE;
    const res = await fetch(base + '/api/reset', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: resetToken, password: p1 })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { if (err) err.textContent = j.error || 'Reset failed'; return; }
    resetToken = null;
    closeModal();
    toast('🔑 Password updated — log in with your new password', 'ok');
    showAuthScreen('');
  } catch (e) { if (err) err.textContent = 'Could not reach the server'; }
}

async function checkAuth() {
  const hasToken = loadAuth();
  if (!hasToken) return; // auth screen stays visible
  syncSettings();
  try {
    const res = await fetch(SYNC.url + '/api/me', { headers: authHeaders() });
    if (res.ok) { unlockApp(false); return; }
    if (res.status === 401) {
      clearAuth();
      setSyncState('off');
      showAuthScreen('Session expired — log in again');
      return;
    }
    unlockApp(false); // server hiccup — continue offline with cached data
  } catch (e) {
    unlockApp(false); // offline — use cached session
  }
}
