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

// localStorage keys; each is suffixed with ":<username>" (see scopedStorageKey).
const STORAGE_KEY = 'aus-boards';
const SETTINGS_KEY = 'aus-settings';
const SESSIONS_KEY = 'aus-focus-sessions';

// The API is served by the same server as the app: all requests go to /api/... on this origin.
const API_BASE = '';

const AUTH_KEY = 'aus-auth'; // { token, username } of the signed-in account

function storedAccountName() {
  try {
    const saved = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    return String(saved?.username || '').trim().toLowerCase();
  } catch (e) { return ''; }
}

function scopedStorageKey(base) {
  return `${base}:${storedAccountName() || 'anonymous'}`;
}

function getScopedStorage(base) {
  return localStorage.getItem(scopedStorageKey(base));
}

function setScopedStorage(base, value) {
  localStorage.setItem(scopedStorageKey(base), value);
}

// The only account that receives the preloaded AIAAS company board.
// Every other account starts empty and sees only boards shared with them.
// Change this if your own username differs from 'abbass'.
const AIAAS_OWNER = 'abbass';
// Attachment cache (IndexedDB), one database per account: aus-files:<username>
function fileDbName() { return 'aus-files:' + (storedAccountName() || 'anonymous'); }
const FILE_DB_VERSION = 1;
const MAX_FILE_SIZE = 20 * 1024 * 1024; // Cloud sync-safe maximum
const IMG_MAX_DIM = 1920; // max image dimension for compression
