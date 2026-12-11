# 🚀 AUS Workspace — Team Task Manager

> ⚠️ **This is a test copy.** It uses its own storage keys (`abbass-workspace-trello`,
> `abbass-settings-trello`, …) so it **never touches the data of the original app**.
> Open it side-by-side with the original to compare. If you like it, swap it in.

A local-first team task manager for AUS, with kanban boards, shared work, calendar planning, focus sessions and optional cloud synchronization.

Designed to match [abbassmokashar.github.io/website](https://abbassmokashar.github.io/website) — dark developer aesthetic with the signature mint-to-teal gradient, **Syne + Space Grotesk** typography.

## 📋 Boards & Visibility

- **You only see boards you own or were added to.** Every account starts with an **empty workspace** — no demo boards, nothing shared by default. Boards you create are private to you until you share them.
- 🎓 **AIAAS · American Institute of Applied Sciences** — the company board (with a **Backlog → To Do → In Progress → Review → Done** workflow and an ocean background) is preloaded **only for the owner account** (`abbass` by default — change `AIAAS_OWNER` in `js/config.js` if your username differs). Share it with colleagues via **Edit Board → Share with**.
- If someone **unshares** you from a board, the board disappears from your app on the next sync (it's removed locally too, not just hidden).

> Existing tasks were migrated automatically into a single **Backlog** list per
> board — organize them into columns whenever you're ready. New boards start with
> the classic **To Do → In Progress → Done** columns.

## 📁 Project Structure

```
aus-workspace/
├── index.html              # App shell — sidebar, auth screen, modals (UI is rendered by JS)
├── css/
│   └── style.css           # All styling — dark theme, mint gradient, responsive layout
├── js/
│   ├── config.js           # Seed data, constants, storage keys, worker URL (loaded first)
│   ├── files.js            # Attachments — IndexedDB, image compression, uploads
│   ├── state.js            # Themes, settings, app state, board roles, shared helpers
│   ├── board-features.js   # Filter, archive, copy, covers, custom fields, reminders
│   ├── sync.js             # Accounts state + cloud sync (boards, workspace, files)
│   ├── board-view.js       # Navigation, sidebar, board view, drag & drop, add card
│   ├── card-editor.js      # Card editor modal
│   ├── account.js          # Settings, profile, Google Calendar, security
│   ├── boards.js           # Board CRUD, sharing, integrations, lists, activity feed
│   ├── ui.js               # Toasts, modal, rich text editor, checklist/label helpers
│   ├── calendar.js         # Calendar view
│   ├── focus.js            # Rocket focus timer
│   ├── auth.js             # Login, sign-up, 2FA, password reset, Google sign-in
│   └── main.js             # Keyboard shortcuts + start-up (loaded last)
├── tests/
│   ├── helpers/            # Test harness: stubbed-DOM "devices" + the real worker on in-memory SQLite
│   ├── sync.test.js        # End-to-end sync: conflicts, deletions, sharing, account switching
│   ├── security.test.js    # Worker security and validation regression tests
│   ├── token-migration.test.js # Legacy raw tokens are hashed in place on deploy
│   ├── calendar.test.js    # Google Calendar connect flow
│   └── frontend-load.test.js # Loads js/*.js in index.html order; checks inline handlers exist
├── scripts/
│   ├── dev-server.js       # Static server for local runs / Node hosting
│   └── check.js            # Syntax-checks every script (npm run check)
├── package.json            # Node 24 syntax-check and test commands
├── worker/                 # Cloudflare Worker backend (accounts, cloud sync, attachments)
│   ├── index.js            # API routes — auth, boards, shares, files, integrations, calendar
│   ├── schema.sql          # D1 schema — users, sessions, boards, shares, integrations
│   ├── wrangler.toml       # Worker config — name, D1 + KV bindings
│   └── .gitignore          # Ignores .wrangler / node_modules
└── .nojekyll               # Tells GitHub Pages to serve the site without Jekyll
```

The frontend is a **single-page app with zero build step** — plain HTML/CSS/JS, no npm install, no bundler. The code in `js/` is split by feature; `index.html` only provides the shell.

### Frontend scripts

The `js/*.js` files are **classic scripts, not ES modules**: they share one global scope, exactly as if they were one file, so inline handlers such as `onclick="openSettings()"` keep working. Rules of thumb:

- **Order matters only for code that runs at load time.** Function declarations can call each other across files freely (everything is loaded before the user can click). Top-level statements like `let settings = loadSettings()` need their dependencies loaded *earlier*. Keep `config.js` first and `main.js` last.
- **Adding a file:** add a `<script>` tag in `index.html` in the right place. The dev server and `npm run check` pick up any `js/*.js` file automatically.
- **`npm test` catches mistakes:** `tests/frontend-load.test.js` loads the scripts in `index.html` order in a stubbed DOM and fails on load-order errors or on inline handlers that call a missing function. The `worker/` folder is an optional backend that adds accounts, sharing, and cross-device sync.

## 🚀 Getting Started

The app is **local-first**: it works completely offline in the browser with no server. Cloud sync and accounts are optional extras on top.

**Quickest way — just open it:**

```bash
# open index.html directly, or serve the folder locally:
python -m http.server 8000     # then visit http://localhost:8000
```

or with Node:

```bash
npx serve .
```

**On the web:** host the folder on GitHub Pages (the included `.nojekyll` keeps Jekyll from touching it), Netlify, Cloudflare Pages, or any static host — no server-side code is required for the frontend to work.

**Accounts & cloud sync (optional):** to enable login, sharing, and cross-device sync, deploy the `worker/` folder to Cloudflare Workers — see the **Cloud Sync & Accounts** section below.

## ✨ Trello-style Features

- **📋 Lists (Columns) per Board** — Each board is a kanban: add, rename & delete lists (click `+ List` or the `…` on a list)
- **🖼️ Board Backgrounds** — Pick a gradient background per board (Edit Board → Background): Mint, Ocean, Purple, Sunset, Coral, Forest, Slate, Gold
- **↔️ Drag & Drop between Lists** — Drag a card onto another column to move it; drop on a list's empty space to append. A card dropped into a list named *Done* (or *Completed/Finished*) is marked done automatically
- **⚡ Quick Add** — "Add a card" on every column creates a card in place, Trello-style
- **🏷️ Colored Labels** — Trello-style label chips with a color picker + custom name
- **👤 Assignees** — Assign cards to registered users only (picked from the account list); avatars show on the card face
- **💬 Comments & Activity** — Comment thread on each card with timestamps
- **🕘 Automatic Activity Log** — Every card creation, move between lists, done-toggle and edit is recorded automatically (Trello-style). See it per-card in the editor, or open the whole board's feed via the 🕘 button in the board header
- **🔽 Filter Panel** — Filter a board by label, assignee, priority, or due date (overdue / today / next 7 days / no date) with a live count badge
- **📦 Archive** — Archive cards or whole lists instead of deleting (recoverable). Restore or permanently delete from the 📦 Archive view in the board header; deleting a list now moves its cards instead of losing them
- **📄 Copy Card & List** — Duplicate any card (attachments included) or copy a whole list with its cards
- **🖼️ Card Covers** — Add a color band or an attached image as the card's cover, right from the card editor
- **📋 Custom Fields** — Per-board fields (Text / Number / Date / Dropdown) for CRM-style data on cards, e.g. Client, Budget, Status
- **🔔 Due-Date Reminders** — Browser notifications + toasts for overdue and due-today cards (toggle in Settings; one-time permission prompt)
- **↔️ Cross-Board Drag & Drop** — Drag a task and drop it on another board in the sidebar to move it
- **🏷️ Smart Tags** — Dev, Client, Design, Content, Meeting, Urgent, Idea, Personal
- **🔴 Priority Levels** — High / Medium / Low with color indicators
- **📅 Calendar View** — See all due tasks on one calendar
- **🚀 Rocket Focus Timer** — A rocket fuels up as you focus, then launches with confetti
- **📎 Attachments** — Files saved in IndexedDB (images auto-compressed)
- **✅ Checklists** — Subtasks with progress on each card
- **📝 Rich Notes** — Bold, italic, lists, headings per task
- **🔐 Accounts & Sharing** — Real username + password accounts (PBKDF2-hashed server-side) with session tokens. **Sign in with Google** is also supported. Share any board with colleagues by username — pick a role per person: **Editor** (can add/edit/move cards and lists) or **Viewer** (read-only — the app hides all editing controls and the server rejects writes). The PIN lock is replaced by this login screen
- **🔔 Integrations** — Per-board Slack / Discord / Microsoft Teams webhooks + email alerts (card created, moved, assigned, due soon / overdue) — **Edit Board → Integrations**, with a test button
- **📅 Google Calendar sync** — Connect your Google account once in **Settings → Google Calendar**; card due dates become all-day events in your calendar (toggle on/off, per user)
- **🎨 Themes** — Midnight (default), Terminal, Deep Ocean, Light Slate
- **💾 Auto-Save** — Everything persists in localStorage
- **☁️ Cloud Sync** — Boards, settings, focus sessions & attachments sync across all your devices via Cloudflare Workers (D1 + KV)
- **⌨️ Shortcuts** — `Ctrl+K` new task · `Ctrl+Shift+N` new board · `Esc` close modal
- **📱 Fully Responsive** — Phone, tablet & desktop (columns scroll horizontally on mobile, like Trello)

## 🛠️ How to Use

1. Open `index.html` in any browser — or better, host it on GitHub Pages / serve it locally
2. **Log in** (or **Sign up** — username + required work email + a password of at least 10 characters; verify the emailed link before logging in)
3. Click a board, then **Add a card** on any column (or the header's **Add Task**)
4. Drag cards between columns to move them; double-click a list title (or use `…`) to rename/delete it
5. Open a card to add labels, assignees, comments, checklist, due date & attachments
6. Share a board with colleagues: **Edit Board (✏️) → Share with** (they must have an account)
7. Everything auto-saves and syncs to the cloud per board

## 🔐 Account security

- **Email verification** — a work email is required for password-based signup. A 24-hour verification link is sent, and no authenticated session is issued until the address is verified. Google sign-ins are verified automatically by Google.
- **Forgot password** — on the login screen: simply use the login screen's **Resend verification email** flow for verification, and for passwords use the emailed **reset link** (30 min). Resetting a password logs out every device.
- **Two-factor authentication (2FA)** — **Settings → Security → Enable 2FA** shows a TOTP secret you add to Google Authenticator / Authy / 1Password. After that, every login (password *and* Google) asks for the 6-digit code. Disable with a code.
- **Active sessions** — **Settings → Security** lists every logged-in device (browser + OS), shows last-seen, and lets you revoke sessions remotely. The current session can't be revoked from the list (use Log out).
- **Account deletion** — **Settings → Security → Delete my account** asks for your password and permanently removes your boards, files, shares and data.
- **Device names** — login/register sends a friendly device label (e.g. `Chrome · Windows`) so the sessions list is readable.

## 💻 Tech Stack

- Pure HTML, CSS & JavaScript — no frameworks
- localStorage + IndexedDB for local persistence & cache
- **Cloudflare Workers + D1** for cloud state sync (optional)
- **Cloudflare Workers KV** for synced file attachments (optional — no payment method needed)
- Google Fonts: Syne + Space Grotesk
- Font Awesome Icons

## ☁️ Cloud Sync & Accounts (Cloudflare Workers)

The app is **local-first**: it always works offline, and syncs per board in the background when you're logged in. Accounts live on the worker:

- **Sign up / Log in** — the login screen replaces the old PIN lock. Passwords are hashed with **PBKDF2 + salt** on the worker (the raw password never leaves your device); you get a session token stored locally.
- **Per-board sync (D1)** — only boards changed on the current device are pushed. Each update carries the server revision it was based on; concurrent changes are rejected and the local work is preserved as a clearly named conflict copy instead of silently overwriting another user's work. Unsynced local edits are never overwritten by a pull: pending changes are always pushed first. If a board was deleted elsewhere, or your access was removed, while you had unsynced edits, those edits are kept as a "Restored copy" board of your own, and the deleted board is never resurrected. `tests/sync.test.js` covers these cases end-to-end.
- **Everything syncs** — not just boards: **settings** (theme, logo, quote, reminders), **focus-timer sessions**, and **attachments** all sync too. The only device-local data are your session token and per-day reminder flags (by design).
- **Sharing** — the board owner can share with any registered username (Edit Board → Share with). Shared boards appear in the other user's sidebar; owners can unshare anytime. Boards are private by default — only you (and people you share with) can see them.
- **Attachments (KV)** — files sync under per-board namespaces, and only authorized users of that board can download them.

### One-time deployment (you need a Cloudflare account)

```bash
cd worker
npx wrangler login
npx wrangler d1 create abbass-workspace-accounts   # copy the returned database_id
# paste database_id into wrangler.toml
npx wrangler d1 execute abbass-workspace-accounts --remote --file schema.sql
npx wrangler deploy
```

> The worker deploys under the name `abbass-workspace-accounts` (see `wrangler.toml`)
> so it never clashes with the original app's sync worker.

**Security notes:** passwords are salted and PBKDF2-hashed server-side with a per-account iteration count and automatic upgrade for legacy hashes. New passwords require at least 10 characters. Sessions expire after 30 days and can be revoked remotely. Session tokens and one-time tokens (email verification, password reset, 2FA step) are stored only as SHA-256 hashes, so a database leak cannot be replayed as logins; existing raw tokens are hashed in place on first start, without logging anyone out. Authentication endpoints are rate-limited, OAuth/recovery redirects use an explicit allowlist, 2FA is activated only after TOTP confirmation, and rich notes are sanitized before storage and display.

Set `APP_URLS` in `worker/wrangler.toml` to the exact comma-separated application URLs allowed to receive authentication callbacks. Production currently allows the GitHub Pages application and `https://tasks.aus.swiss`; add staging URLs explicitly rather than accepting arbitrary redirect destinations.

### Verification before deployment

With Node.js 24 or newer:

```bash
npm run check
npm test
```

These commands validate both JavaScript entry points and run the security regression suite.

For Infomaniak Node.js hosting, use Node.js 24, `npm i` as the build command,
`npm start` as the run command, and listening port `3000`. The included server
uses the host-provided `PORT` automatically and exposes only the public app files.

### Google Sign-In (optional)

Google login is a **redirect flow handled by the worker** (the callback lives on the worker URL, so GitHub Pages hosting needs no changes). To enable it:

1. **Create a Google OAuth client** at [console.cloud.google.com/apis/credentials](https://console.cloud.google.com/apis/credentials) → **Create Credentials → OAuth client ID** → type **Web application**.
2. Under **Authorized redirect URIs** add exactly:
   `https://<your-worker>.workers.dev/api/auth/google/callback`
   (e.g. `https://abbass-workspace-accounts.techmindset-leb.workers.dev/api/auth/google/callback`).
3. Save the **Client ID** and **Client secret**.
4. Store them as worker secrets (never in code):
   ```bash
   cd worker
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   npx wrangler deploy
   ```
5. The **Continue with Google** button now appears on the login screen.

How it works: the worker redirects you to Google, exchanges the returned code **server-side** (your secret never touches the browser), then links the account by **verified email** — logging into an existing account with that email or creating one (username derived from the email, e.g. `john.doe`).

### Integrations (Slack / Discord / Teams + email)

No extra account needed on the worker side — just paste a webhook URL:

1. **Slack**: In a channel → **Settings → Integrations → Add an app → Incoming Webhooks** → copy the webhook URL (`https://hooks.slack.com/services/…`).
2. **Discord**: Server → **Server Settings → Integrations → Webhooks → New Webhook** → copy the URL (`https://discord.com/api/webhooks/…`).
3. **Teams**: In a channel → **… → Workflows → New → Post to a channel when a webhook request is received** → copy the URL.
4. **Email**: any address you want alerts at (sent through your `RESEND_API_KEY` below).

Then open **Edit Board (✏️) → Integrations**, pick the platform, paste the URL, tick which events to notify about, and hit **Save** (use **Send test** to verify). Events are relayed through your worker, so webhook URLs and email addresses stay server-side — only the board owner can edit them.

### Email sending (Resend)

Email alerts are sent through [Resend](https://resend.com) (free tier: 100/day):

```bash
npx wrangler secret put RESEND_API_KEY      # e.g. re_xxxxxxxx
npx wrangler secret put NOTIFY_EMAIL_FROM   # e.g. "AUS Workspace <noreply@yourdomain.com>"
npx wrangler deploy
```

> For testing you can use Resend's sandbox sender `onboarding@resend.dev` (you'll need to verify your address in the Resend dashboard to receive). For a real domain, add and verify it in Resend.

### Google Calendar sync

Reuses the same Google OAuth client (step 1–4 above). One extra authorized redirect URI is needed:

1. In the Google Cloud console, add `https://<your-worker>.workers.dev/api/calendar/callback` to **Authorized redirect URIs**.
2. In the app: **Settings → Google Calendar → Connect Google Calendar** (asks for calendar permission, one time).
3. Toggle **Sync due dates to Google Calendar** on.

Now whenever you set, change, or remove a due date on a card, the matching all-day event is created / updated / removed in your calendar. It's per-user: each person who connects gets their own calendar events (the event link is stored on the card).

### API (worker/index.js)

| Endpoint | Purpose |
|----------|---------|
| `POST /api/register` | Create an account and send the required email-verification link |
| `POST /api/login` | Log in → returns session token |
| `GET /api/auth/google` | Redirect to Google consent screen |
| `GET /api/auth/google/callback` | Google bounce-back: exchanges code, returns `#google-token=` to the app |
| `POST /api/logout` | Invalidate the session token |
| `GET /api/me` | Validate token — returns username, email, verified, 2FA status, member-since date |
| `POST /api/change-password` | Change password (verifies current one; signs out other devices) |
| `GET /api/users` | List registered usernames (for card assignees) |
| `GET /api/verify?token=` | Email-verification link (public) → redirects `#verified` |
| `POST /api/resend-verify` | Resend the verification email |
| `POST /api/forgot` | Send a password-reset email (always succeeds) |
| `GET/POST /api/reset` | Reset link validation / set a new password (kills all sessions) |
| `POST /api/2fa/enable` · `confirm` · `disable` | TOTP 2FA management (authenticated) |
| `POST /api/2fa/verify` | Finish login with the 6-digit code |
| `GET/DELETE /api/sessions` | List / revoke sessions (device + last-seen) |
| `POST /api/account/delete` | Delete account (password confirmed) |
| `GET /api/boards` | List boards you own or that are shared with you |
| `GET /api/board?boardId=` | Fetch one board (access-checked) |
| `PUT /api/board?boardId=` | Push a validated board with optimistic-concurrency protection |
| `DELETE /api/board?boardId=` | Delete a board (owner only) |
| `GET /api/shares?boardId=` | List who a board is shared with |
| `POST /api/share` | Share a board with a username (owner only) |
| `DELETE /api/share?boardId=&username=` | Unshare (owner only) |
| `PUT/GET/DELETE /api/files?boardId=&id=` | Upload / download / delete attachments (KV, access-checked) |
| `PUT/GET /api/workspace` | Per-user extra data (settings, focus sessions) |
| `GET/PUT /api/integrations?boardId=` | Read / save a board's webhook + email config (owner only) |
| `POST /api/event` | Relay a board event to webhooks + email |
| `GET /api/calendar/connect` | Start Google Calendar connect → `{ url }` |
| `GET /api/calendar/callback` | Google bounce-back (stores refresh token) |
| `GET /api/calendar/status` · `POST /api/calendar/disconnect` | Calendar connection state / revoke |
| `POST /api/calendar/upsert` | Create / update / delete a due-date event |

## 🎨 Design System

| Token | Value |
|-------|-------|
| Background | `#060609` |
| Surface | `rgba(255,255,255,0.03)` |
| Text | `#f4f4f2` |
| Accent | `#25c19b` |
| Accent 2 | `#8ef5d4` |
| Gradient | `120deg #25c19b → #8ef5d4` |

Made for Abbass by Abbass 🚀
