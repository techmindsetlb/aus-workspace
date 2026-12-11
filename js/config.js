/* AUS Workspace — Seed data, constants, storage keys, per-account localStorage helpers.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ===== DATA =====
const DATA = {
  boards: [
    { id: 'aiaas', title: 'AIAAS · American Institute of Applied Sciences', icon: '🎓', color: 'blue', bg: 'ocean',
      lists: [
        { id: 'aib1', title: 'Backlog', cards: [
          { id: 'ai1', title: 'Refresh program pages with new course data', desc: 'Update BSc/MSc program details from the registrar spreadsheet', prio: 'medium', tags: ['dev'], due: null },
          { id: 'ai2', title: 'Add multilingual switcher EN / FR / DE', desc: 'Language toggle across the WordPress site', prio: 'medium', tags: ['dev'], due: null },
          { id: 'ai3', title: 'Improve admissions form UX & validation', desc: 'Reduce drop-off on the apply form — clearer steps + inline errors', prio: 'high', tags: ['dev', 'client'], due: '2026-09-05' },
          { id: 'ai4', title: 'Collect 3 new student testimonials', desc: 'Interview alumni for the testimonial carousel', prio: 'medium', tags: ['content'], due: null },
          { id: 'ai5', title: 'Build open-days landing page', desc: 'Hero, program cards + registration form for the autumn open days', prio: 'high', tags: ['design', 'dev'], due: '2026-09-20' }
        ] },
        { id: 'aib2', title: 'To Do', cards: [
          { id: 'ai6', title: 'Update faculty directory', desc: 'Add 4 new professors + photos', prio: 'medium', tags: ['content'], due: '2026-08-22' },
          { id: 'ai7', title: 'Publish research highlights post', desc: 'Write-up of the applied research showcase', prio: 'low', tags: ['content'], due: null },
          { id: 'ai8', title: 'Fix broken links in accreditation section', desc: 'Crawl + repair the accreditation pages', prio: 'medium', tags: ['dev'], due: null }
        ] },
        { id: 'aib3', title: 'In Progress', cards: [
          { id: 'ai9', title: 'Redesign program finder (Framer)', desc: 'Interactive finder by field of study + campus', prio: 'high', tags: ['design', 'dev'], due: '2026-08-28',
            labels: [{ name: 'Design', color: '#B388FF' }, { name: 'Website', color: '#3176F4' }],
            assignees: ['Sara'],
            activity: [
              { id: 'aia1', text: 'Created in "Backlog"', at: 1786406400000 },
              { id: 'aia2', text: 'Moved from "To Do" to "In Progress"', at: 1786492800000 },
              { id: 'aia3', text: 'Edited: title, labels, assignees', at: 1786665600000 }
            ] },
          { id: 'ai10', title: 'Set up event booking for open days', desc: 'Calendar + registration flow on the events page', prio: 'high', tags: ['dev'], due: '2026-08-30' }
        ] },
        { id: 'aib4', title: 'Review', cards: [
          { id: 'ai11', title: 'New site hero + brand refresh', desc: 'Modern hero with the new institute branding', prio: 'medium', tags: ['design'], due: null,
            labels: [{ name: 'Design', color: '#B388FF' }],
            assignees: ['Marc'],
            comments: [{ id: 'aic1', text: 'Looks strong — ready to push live after the Dean approves.', at: 1786924800000 }],
            activity: [
              { id: 'aia4', text: 'Created in "To Do"', at: 1786406400000 },
              { id: 'aia5', text: 'Moved from "To Do" to "Review"', at: 1786665600000 },
              { id: 'aia6', text: 'Edited: labels, assignees', at: 1786838400000 },
              { id: 'aia7', text: 'Added a comment', at: 1786924800000 }
            ] },
          { id: 'ai12', title: 'Accreditation news page draft', desc: 'First draft for the newsroom', prio: 'low', tags: ['content'], due: null }
        ] },
        { id: 'aib5', title: 'Done', cards: [
          { id: 'ai13', title: 'Launch events calendar', desc: 'Public events calendar on the site', prio: 'medium', tags: ['dev'], due: null, done: true },
          { id: 'ai14', title: 'Analytics + cookie consent rollout', desc: 'GA4 + consent banner for EU compliance', prio: 'high', tags: ['dev'], due: null, done: true },
          { id: 'ai15', title: 'Migrate site to new hosting', desc: 'Moved to faster EU hosting with SSL', prio: 'high', tags: ['dev'], due: null, done: true }
        ] }
      ] },
    { id: 'cp', title: 'Client Projects', icon: '💼', color: 'mint',
      cards: [
        { id: 'c1', title: 'Finish e-commerce build — Shopify', desc: 'Product pages, checkout flow, payment gateway setup', prio: 'high', tags: ['dev', 'client'], done: false, due: '2026-08-15' },
        { id: 'c2', title: 'Framer landing page for SaaS client', desc: 'Hero, pricing section, conversion-focused copy', prio: 'medium', tags: ['design', 'client'], done: false, due: '2026-08-18' },
        { id: 'c3', title: 'WordPress speed optimization', desc: 'Image compression, caching, Core Web Vitals targets', prio: 'high', tags: ['dev'], done: false, due: '2026-08-13' },
        { id: 'c4', title: 'Fix mobile nav on client site', desc: 'Hamburger menu + smooth scroll issues', prio: 'low', tags: ['dev'], done: false, due: null },
        { id: 'c5', title: 'Set up client staging environment', desc: 'Subdomain + DB clone for testing', prio: 'low', tags: ['dev'], done: false, due: null }
      ] },
    { id: 'sa', title: 'SaaS Products', icon: '🚀', color: 'teal',
      cards: [
        { id: 'c6', title: 'Cafe/POS — delivery orders module', desc: 'Online ordering integration for the POS system', prio: 'high', tags: ['dev'], done: false, due: '2026-08-20' },
        { id: 'c7', title: 'Clinic system — appointment reminders', desc: 'WhatsApp/SMS reminders for bookings', prio: 'medium', tags: ['dev'], done: false, due: '2026-08-25' },
        { id: 'c8', title: 'Update pricing page', desc: 'New plan tiers + FAQ section', prio: 'medium', tags: ['content', 'design'], done: false, due: '2026-08-14' },
        { id: 'c9', title: 'User dashboard analytics', desc: 'Revenue + usage charts for admins', prio: 'low', tags: ['dev', 'idea'], done: false, due: null }
      ] },
    { id: 'mw', title: 'Maintenance', icon: '🛠️', color: 'warm',
      cards: [
        { id: 'c10', title: 'Monthly plugin updates', desc: 'All WordPress client sites', prio: 'high', tags: ['dev', 'urgent'], done: false, due: '2026-08-12' },
        { id: 'c11', title: 'Security hardening check', desc: '2FA, login attempts, malware scan', prio: 'medium', tags: ['dev'], done: false, due: '2026-08-17' },
        { id: 'c12', title: 'Uptime report review', desc: 'Check monitoring dashboards for all clients', prio: 'low', tags: ['meeting'], done: false, due: null },
        { id: 'c13', title: 'Backup verification', desc: 'Test restore on staging for 2 clients', prio: 'low', tags: ['dev'], done: false, due: null }
      ] },
    { id: 'lp', title: 'Leads & Pitches', icon: '📈', color: 'blue',
      cards: [
        { id: 'c14', title: 'Follow up — cafe website inquiry', desc: 'Sent quote Monday, follow up today', prio: 'high', tags: ['client', 'meeting'], done: false, due: '2026-08-12' },
        { id: 'c15', title: 'Send proposal — clinic management', desc: 'LMS + booking system package', prio: 'medium', tags: ['client'], done: false, due: '2026-08-14' },
        { id: 'c16', title: 'Book discovery call', desc: 'UAE e-commerce lead — Thursday', prio: 'high', tags: ['meeting'], done: false, due: '2026-08-13' },
        { id: 'c17', title: 'Prepare case study', desc: 'Dental clinic — before/after metrics', prio: 'low', tags: ['content'], done: false, due: null }
      ] },
    { id: 'il', title: 'Ideas & Learning', icon: '💡', color: 'purple',
      cards: [
        { id: 'c18', title: 'Try new AI dev tool', desc: 'Evaluate for client workflow', prio: 'medium', tags: ['idea'], done: false, due: null },
        { id: 'c19', title: 'Side project — portfolio v2', desc: 'New sections + SaaS showcase', prio: 'medium', tags: ['design', 'idea'], done: false, due: '2026-09-01' },
        { id: 'c20', title: 'Learn WebGL basics', desc: 'For interactive product demos', prio: 'low', tags: ['idea'], done: false, due: null }
      ] },
    { id: 'pe', title: 'Personal', icon: '🏠', color: 'green',
      cards: [
        { id: 'c21', title: 'Gym — push day', desc: 'Evening session', prio: 'medium', tags: ['personal'], done: false, due: '2026-08-11' },
        { id: 'c22', title: 'Call family', desc: 'Weekly catch-up', prio: 'low', tags: ['personal'], done: false, due: null },
        { id: 'c23', title: 'Grocery run', desc: 'Stock up for the week', prio: 'low', tags: ['personal'], done: false, due: null }
      ] }
  ]
};

const TAG_LABELS = { dev: '💻 Dev', client: '🤝 Client', design: '🎨 Design', content: '📝 Content', meeting: '📅 Meeting', urgent: '⚡ Urgent', idea: '💡 Idea', personal: '🏠 Personal' };
const COLORS = ['mint','teal','blue','cyan','warm','coral','purple','green'];
const COLOR_HEX = { mint:'#25C19B', teal:'#8EF5D4', blue:'#3176F4', cyan:'#4DD0E1', warm:'#FFD166', coral:'#FF8A80', purple:'#B388FF', green:'#69F0AE' };
const LABEL_COLORS = ['#25C19B', '#3176F4', '#B388FF', '#FF8A80', '#FFD166', '#4DD0E1', '#FF7A00', '#8B9BB4', '#69F0AE', '#FF5C8A'];
const AVATAR_COLORS = ['#25C19B', '#3176F4', '#B388FF', '#FF8A80', '#FFD166', '#4DD0E1', '#69F0AE', '#FF9E80'];

// Per-board backgrounds (Trello-style). Dark gradients that keep the dark UI readable.
const BOARD_BGS = {
  default: '',
  mint: 'linear-gradient(160deg,#0e2a20 0%,#08130f 55%,#12241c 100%)',
  ocean: 'linear-gradient(160deg,#0d2440 0%,#081120 55%,#10233c 100%)',
  purple: 'linear-gradient(160deg,#251540 0%,#0f0a1c 55%,#1e1233 100%)',
  sunset: 'linear-gradient(160deg,#3a2210 0%,#160f08 55%,#2f1b0d 100%)',
  coral: 'linear-gradient(160deg,#3a1620 0%,#160a0d 55%,#2e1117 100%)',
  forest: 'linear-gradient(160deg,#14301c 0%,#0a140c 55%,#112a17 100%)',
  slate: 'linear-gradient(160deg,#232b3d 0%,#10141c 55%,#1c2333 100%)',
  gold: 'linear-gradient(160deg,#3a2e0e 0%,#171207 55%,#2e2410 100%)'
};
const BG_LABELS = { default: 'Default', mint: 'Mint', ocean: 'Ocean', purple: 'Purple', sunset: 'Sunset', coral: 'Coral', forest: 'Forest', slate: 'Slate', gold: 'Gold' };

const STORAGE_KEY = 'abbass-workspace-trello';
const SETTINGS_KEY = 'abbass-settings-trello';
const SESSIONS_KEY = 'abbass-sessions-trello';

// Cloudflare Worker that provides accounts + sync (overridable in Settings).
const DEFAULT_SYNC_URL = 'https://abbass-workspace-accounts.techmindset-leb.workers.dev';
function apiBase() { return (settings.syncUrl || DEFAULT_SYNC_URL).trim().replace(/\/+$/, ''); }

function storedAccountName() {
  try {
    const saved = JSON.parse(localStorage.getItem('abbass-auth') || 'null');
    return String(saved?.username || '').trim().toLowerCase();
  } catch (e) { return ''; }
}

function scopedStorageKey(base) {
  return `${base}:${storedAccountName() || 'anonymous'}`;
}

function getScopedStorage(base) {
  const key = scopedStorageKey(base);
  let value = localStorage.getItem(key);
  // One-time compatibility migration for the original single-account storage.
  const account = storedAccountName();
  if (value === null && account) {
    const markerKey = 'aus-storage-migration-owner';
    let migrationOwner = localStorage.getItem(markerKey);
    if (!migrationOwner) {
      migrationOwner = account;
      localStorage.setItem(markerKey, account);
    }
    if (migrationOwner === account) {
      value = localStorage.getItem(base);
      if (value !== null) localStorage.setItem(key, value);
    }
  }
  return value;
}

function setScopedStorage(base, value) {
  localStorage.setItem(scopedStorageKey(base), value);
}

// The only account that receives the preloaded AIAAS company board.
// Every other account starts empty and sees only boards shared with them.
// Change this if your own username differs from 'abbass'.
const AIAAS_OWNER = 'abbass';
const FILE_DB_NAME = 'abbass-files-trello';
const FILE_DB_VERSION = 1;
const MAX_FILE_SIZE = 20 * 1024 * 1024; // Cloud sync-safe maximum
const IMG_MAX_DIM = 1920; // max image dimension for compression
