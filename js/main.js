/* AUS Workspace — Keyboard shortcuts and app start-up (load this file last).
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ===== KEYBOARD =====
document.addEventListener('keydown', e => {
  const locked = !document.getElementById('authScreen').classList.contains('hidden');
  if (e.key === 'Escape') closeModal();
  if (locked) return; // ignore app shortcuts while the lock screen is showing
  if (e.key === 'Enter') {
    const o = document.getElementById('modalOverlay');
    if (o.classList.contains('active')) {
      const a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) {
        const btn = o.querySelector('.modal-f .btn-accent');
        if (btn) btn.click();
      }
    }
  }
  if ((e.ctrlKey||e.metaKey) && e.key === 'k') { e.preventDefault(); addCard(); }
  if ((e.ctrlKey||e.metaKey) && e.shiftKey && e.key === 'N') { e.preventDefault(); addBoard(); }
});

document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

// ===== INIT =====
// initApp runs again on every re-login (logout does not reload the page),
// so background intervals must be registered only once.
let backgroundTimersStarted = false;

function initApp(showToast = true) {
  applyTheme(settings.theme);
  syncSettings();
  seedAIAASBoard();
  renderSidebar();
  switchView('tasks');
  if (showToast) {
    toast('🚀 Welcome back, ' + (AUTH.username || '') + '!', 'ok');
    requestNotificationPermission();
    checkDueReminders(true);
  }
  if (!backgroundTimersStarted) {
    backgroundTimersStarted = true;
    setInterval(() => { if (AUTH.token) checkDueReminders(false); }, 300000);
    setInterval(() => { if (SYNC.enabled && SYNC.state !== 'off') syncPull(); }, 60000);
  }
  if (SYNC.enabled) syncPull();
}

// Flush pending sync when the tab is hidden or closed
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkDueReminders(false);
});

['visibilitychange', 'pagehide'].forEach(evt => {
  document.addEventListener(evt, () => {
    if (document.visibilityState === 'hidden' && SYNC.timer) {
      clearTimeout(SYNC.timer);
      SYNC.timer = null;
      syncPush();
    }
  });
});

document.addEventListener('DOMContentLoaded', () => {
  if (!handleCalendarReturn() && !handleAuthHash() && !handleGoogleReturn()) checkAuth();
});
