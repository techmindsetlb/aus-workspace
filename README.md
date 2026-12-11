# 🚀 AUS Workspace — Team Task Manager

A team task manager for AUS: kanban boards, sharing with roles, calendar planning, a shared whiteboard per board, one-click Google Meet meetings, and focus sessions. The app keeps working offline and syncs each board in the background when the connection is back.

It runs as one Node.js server (Infomaniak Node.js hosting) that serves the app and its API from the same address, with MariaDB or MySQL 5.7+ for data, the disk for attachments, and SMTP for email.

## 📋 Boards & visibility

- **You only see boards you own or were added to.** Every account starts with an empty workspace. Boards you create are private until you share them.
- 🎓 **AIAAS · American Institute of Applied Sciences** is preloaded only for the owner account (`abbass`; change `AIAAS_OWNER` in `js/config.js` if the username differs). Share it with colleagues via **Edit Board → Share with**.
- Sharing roles: **Editor** (can change cards, lists and the whiteboard) or **Viewer** (read-only: the app hides editing controls and the server rejects writes).
- If someone unshares you, the board disappears from your app on the next sync.

## ✨ Features

- **📋 Kanban boards**: lists, drag & drop between lists and boards, quick add, archive and restore, copy cards and lists, card covers, custom fields (text / number / date / dropdown), filters (label, assignee, priority, due date).
- **🃏 Cards**: labels, assignees (registered users only), priority, due dates, checklists, rich notes, comments, attachments, and an automatic activity log.
- **🖍️ Whiteboard**: one shared canvas per board, in the **Whiteboard** tab. Pen, rectangle, ellipse, arrow, text, sticky notes, select / move / resize, eraser, undo / redo, zoom, PNG export. Teammates' changes appear within about 2 seconds, and avatars show who else has it open. Shortcuts: `V` select, `H` hand, `P` pen, `R` rectangle, `O` ellipse, `A` arrow, `T` text, `N` note, `E` eraser, `Ctrl+Z` / `Ctrl+Y`, `Delete`, hold `Space` to pan, scroll wheel to zoom.
- **🎥 New meeting (Google Meet)**: the sidebar button creates a meeting in **your own** Google Calendar with a Meet link, now or at a set time, and invites any teammates you pick (or everyone on the current board). Google emails the invitations from your account. The first time, the app asks you to connect your Google account.
- **📅 Calendar view** and **Google Calendar sync** of due dates (per user, optional).
- **🔔 Reminders and integrations**: browser reminders for overdue and due-today cards; per-board Slack / Discord / Microsoft Teams webhooks and email alerts.
- **🚀 Focus timer**, **🎨 themes** (Midnight, Terminal, Deep Ocean, Light Slate), keyboard shortcuts (`Ctrl+K` new task, `Ctrl+Shift+N` new board, `Esc` close), and a responsive layout for phone, tablet and desktop.

## 🔐 Accounts & security

- **Sign-up** needs a username, a work email (restricted to `ALLOWED_EMAIL_DOMAINS`) and a password of at least 10 characters. The account works only after the emailed verification link is opened. **Continue with Google** is also available.
- **Two-factor authentication**: **Settings → Security → Enable 2FA** (Google Authenticator, Authy, 1Password…). Once on, every login asks for the code, including Google logins. To change authenticator, turn 2FA off with the current code, then enable it again.
- **Sessions**: Settings → Security lists every signed-in device and lets you sign them out. Sessions expire after 30 days.
- **Password reset** by emailed link (30 minutes); a reset signs out every device.
- **Account deletion** (password confirmed) removes your boards, files, shares and whiteboards.

How it is protected:
- Passwords are hashed with salted PBKDF2. Session tokens and one-time tokens are stored only as SHA-256 hashes, so a database copy cannot be replayed as logins.
- Login, sign-up and email endpoints are rate-limited.
- Links in emails and Google redirects are built from `PUBLIC_URL`, never from the request.
- OAuth state is single-use and expires after 10 minutes.
- Rich notes are sanitized.
- Every board, file and whiteboard request is checked against the board's roles.
- Pages are sent with a Content-Security-Policy and HSTS. Attachments are always downloaded, never rendered in the app's origin.

## ☁️ Sync

- Changes are saved locally first. Only boards changed on this device are pushed, and each push carries the server revision it was based on.
- **Concurrent edits are merged card by card.** If two people change different cards, both changes are kept. If both change the same card, the server's version stays and yours is added next to it as "(your version)", so nothing is lost silently.
- Unsynced edits are never overwritten by a download. If a board is deleted elsewhere, or your access is removed, while you have unsynced edits, they are kept as a "Restored copy" board of your own.
- Settings, focus sessions and attachments sync too. `tests/sync.test.js` and `tests/merge.test.js` cover these cases end-to-end.

## 🖥️ Deploying on Infomaniak

You need Infomaniak **Node.js hosting**, a **MariaDB or MySQL (5.7 or newer) database**, and a **mailbox** for sending (for example `noreply@aus.swiss`).

1. **Database**: in the Infomaniak manager → Databases, create a database and a user with full rights on it. Note the host (e.g. `xxxx.myd.infomaniak.com`), name, user and password. MariaDB and MySQL 5.7+ both work, so there is no need to migrate an existing MySQL 5.7 server. The tables are created automatically when the app starts.
2. **Mailbox**: create `noreply@aus.swiss` (or similar) and note its password. Mail is sent through `mail.infomaniak.com:587` (STARTTLS).
3. **Node.js site**: create it with Node.js 24, point it at this repository (or upload the files), and set:
   - build command: `npm ci`
   - start command: `npm start`
   - port: `3000` (or whatever Infomaniak assigns; the server reads `PORT`)
4. **Environment variables**: copy them from `.env.example` into the Infomaniak manager, or into a `.env` file next to `package.json`. Never commit `.env`. The important ones:

   | Variable | Value |
   |----------|-------|
   | `NODE_ENV` | `production` |
   | `PUBLIC_URL` | The public https address, e.g. `https://tasks.aus.swiss` (required in production) |
   | `TRUST_PROXY` | `true` behind Infomaniak's proxy (correct client IPs for rate limiting) |
   | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | From step 1 (required in production) |
   | `DATA_DIR` | A folder on persistent disk for attachments and backups (default `./data`) |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | From step 2 |
   | `ALLOWED_EMAIL_DOMAINS` | `aus.swiss`, so only AUS addresses can sign up and appear in the meeting invite list |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional; see below |

5. **Domain and HTTPS**: attach the domain (e.g. `tasks.aus.swiss`) to the site and enable the free Let's Encrypt certificate.
6. **Check the database once**: before anyone signs up, run `npm run db-check` from the app folder (over SSH). It creates two throwaway users and tries every kind of query the app makes (sign-up, boards, sharing, attachments, whiteboard, settings, deletion), then removes them. It only runs on an empty database. If a line says FAIL, send the output to the developer.
7. **Backups**: add a scheduled task (Infomaniak cron) that runs `npm run backup` from the app folder every night. It writes a gzipped database dump plus a copy of the attachments to `BACKUP_DIR` (default `DATA_DIR/backups`) and keeps the last 14 (`BACKUP_KEEP`). Copy the backup folder off the server regularly too. To restore, stop the app and run `npm run restore -- <path to a backup .json.gz file>` (add `--force` to replace a database that already has users).

### Google sign-in, Calendar sync and Meet (optional)

1. In [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type **Web application**.
2. Add these **Authorized redirect URIs** (with your `PUBLIC_URL`):
   - `https://tasks.aus.swiss/api/auth/google/callback` (sign-in)
   - `https://tasks.aus.swiss/api/calendar/callback` (Calendar sync and Meet)
3. Enable the **Google Calendar API** for the project. On the OAuth consent screen, add the scope `…/auth/calendar.events`. Choose **Internal** if AUS uses Google Workspace; otherwise publish the app or add the team as test users.
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and restart the app.

Each person connects once (**Settings → Google Calendar**, or the prompt shown by **New meeting**). The server keeps their refresh token and creates events and Meet links in that person's own calendar. Teammates' email addresses never reach the browser: you pick people by username, and the server looks up their emails.

### Integrations (Slack / Discord / Teams + email)

Open **Edit Board → Integrations**, pick the platform, paste the webhook URL, tick the events, and **Save** (use **Send test** to check). Webhook URLs and email addresses stay on the server; only the board owner can change them. Email alerts go through the SMTP mailbox above, only to addresses allowed by `ALLOWED_EMAIL_DOMAINS`, and at most 60 per user per hour. Webhook requests never follow redirects and time out after 10 seconds.

## 🧑‍💻 Development

With Node.js 24 or newer:

```bash
npm install
npm run dev        # http://localhost:3000. Without DB_HOST it uses a local SQLite file in ./data
npm run check      # syntax-checks every script
npm test           # API, sync, merge, whiteboard, Meet and security tests (in-memory SQLite)
```

Without `SMTP_HOST`, emails (including verification links) are printed in the server console instead of being sent.

### Project structure

```
├── index.html              # App shell (sidebar, auth screen, modals); the UI is rendered by JS
├── css/style.css           # All styling
├── js/                     # Frontend: classic scripts sharing one global scope (load order in index.html)
│   ├── config.js           # Seed data, constants, storage keys (loaded first)
│   ├── files.js            # Attachments: IndexedDB, image compression, uploads
│   ├── state.js            # Themes, settings, app state, board roles, helpers
│   ├── board-features.js   # Filter, archive, copy, covers, custom fields, reminders
│   ├── merge.js            # Card-by-card three-way merge of concurrent board edits
│   ├── sync.js             # Account state and background sync
│   ├── board-view.js       # Navigation, sidebar, board view, drag & drop
│   ├── card-editor.js      # Card editor
│   ├── account.js          # Settings, profile, Google Calendar, security
│   ├── boards.js           # Boards, sharing, integrations, lists, activity feed
│   ├── ui.js               # Toasts, modals, editor and confirm helpers
│   ├── calendar.js         # Calendar view
│   ├── focus.js            # Focus timer
│   ├── whiteboard.js       # Collaborative whiteboard
│   ├── meet.js             # "New meeting" (Google Meet) dialog
│   ├── auth.js             # Login, sign-up, 2FA, password reset, Google sign-in
│   └── main.js             # Shortcuts and start-up (loaded last)
├── server/
│   ├── index.js            # HTTP server: config, static files, security headers, /api
│   ├── api.js              # API routes
│   ├── db.js               # MariaDB / MySQL 5.7+ (production) or SQLite (dev, tests) behind one interface
│   ├── schema.sql          # Tables (MariaDB/MySQL syntax; adapted automatically for SQLite)
│   ├── files.js            # Attachment storage on disk
│   ├── mail.js             # SMTP mailer
│   └── backup.js           # Database + attachments backup and restore
├── scripts/                # npm run check / backup / restore / db-check
├── tests/                  # node --test suites and helpers
└── .env.example            # Configuration reference
```

**Frontend rules of thumb:** the `js/*.js` files are not ES modules. They share one global scope so that inline handlers like `onclick="openSettings()"` work. Function declarations can call each other across files. Top-level statements need their dependencies loaded earlier, so keep `config.js` first and `main.js` last. When adding a file, add its `<script>` tag in `index.html`; `tests/frontend-load.test.js` fails on load-order mistakes or on handlers that call a missing function.

### API

All routes except sign-up, login, verification, password reset and the Google callbacks need `Authorization: Bearer <token>`.

| Endpoint | Purpose |
|----------|---------|
| `POST /api/register` · `POST /api/login` · `POST /api/logout` | Accounts (sign-up sends the verification link) |
| `GET /api/verify` · `POST /api/resend-verify` | Email verification |
| `POST /api/forgot` · `GET/POST /api/reset` | Password reset |
| `POST /api/2fa/enable` · `confirm` · `disable` · `verify` | Two-factor authentication |
| `GET /api/auth/google` · `GET /api/auth/google/callback` | Google sign-in |
| `GET /api/me` · `POST /api/change-password` · `POST /api/account/delete` | Profile and account |
| `GET/DELETE /api/sessions` | Signed-in devices |
| `GET /api/users?boardId=` | People on a board (for assignees) |
| `GET /api/members` | Every verified username (for meeting invites; no emails) |
| `GET /api/boards` · `GET/PUT/DELETE /api/board?boardId=` | Boards, with optimistic concurrency and deletion tombstones |
| `GET /api/shares` · `POST /api/share` · `DELETE /api/share` | Sharing (owner only) |
| `PUT/GET/DELETE /api/files?boardId=&id=` | Attachments |
| `PUT/GET /api/workspace` | Per-user settings and focus sessions |
| `GET/PUT /api/integrations?boardId=` · `POST /api/event` | Webhooks and email alerts |
| `GET /api/whiteboard?boardId=&since=` · `POST /api/whiteboard` | Whiteboard changes since a revision, presence; save changes (editors) |
| `GET /api/calendar/connect` · `callback` · `status` · `POST disconnect` · `POST upsert` | Google Calendar connection and due-date events |
| `POST /api/meet` | Create a Google Meet event and invite members by username |

## 🎨 Design system

| Token | Value |
|-------|-------|
| Background | `#060609` |
| Surface | `rgba(255,255,255,0.03)` |
| Text | `#f4f4f2` |
| Accent | `#25c19b` |
| Accent 2 | `#8ef5d4` |
| Gradient | `120deg #25c19b → #8ef5d4` |
| Fonts | Syne + Space Grotesk |

Made for AUS by Abbass 🚀
