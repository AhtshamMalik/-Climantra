# Climantra — Full-Stack Website Recreation & Dynamic CMS Platform

A complete, responsive, database-driven recreation of **Climantra** (`https://climantra.com/`) built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **SQLite**, featuring a WordPress-like **20-module Admin Dashboard**, **19-block Visual Drag-and-Drop Page Builder** with live responsive preview, **Reference-Protected Media Library**, **RBAC Authentication**, and **Dynamic SEO**.

---

## Architecture

```text
D:\climantra
├── client/                  # React 19 + Vite 6 + Tailwind CSS v4 + Framer Motion + Recharts
│   └── src/
│       ├── admin/           # 20-module CMS Dashboard, Visual Page Builder, Media Library
│       ├── components/      # Header, Footer, ErrorBoundary, 19 Section Renderers
│       ├── context/         # SiteContext (global branding/menus) & AuthContext
│       ├── hooks/           # Dynamic SEO document meta & JSON-LD hook
│       ├── layouts/         # PublicLayout
│       ├── pages/           # DynamicCmsPage, BlogDetailPage, SearchPage, NotFoundPage
│       ├── services/        # Centralized fetch API client
│       └── styles/          # Climantra brand design tokens & typography
├── server/                  # Express REST API + built-in Node.js SQLite (WAL + Foreign Keys)
│   ├── config/              # Environment loader & auto directory provisioning
│   ├── database/            # connection.js, migrate.js (24 tables), seed.js, backups/
│   ├── middleware/          # JWT auth, RBAC guards, Multer v2 uploads, rate limiting
│   ├── routes/              # auth, public, dashboard, pages/sections, media, content, site
│   ├── uploads/             # original/ (59 authentic Climantra assets) & custom/
│   └── utils/               # HTML/SVG sanitization, media reference tracker, CSV, activity logs
├── scripts/                 # create-admin.js, backup-db.js, restore-db.js, test-api-persistence.mjs
├── .env.example
└── package.json
```

---

## Local Windows Setup & Startup

### Prerequisites
- **Node.js 22.13+** (tested on Node.js `v26.15.0` with built-in `node:sqlite`)
- **npm 10+**

### 1. Install Dependencies & Initialize Database
```powershell
cd D:\climantra
copy .env.example .env
# Edit .env and set a secure random JWT_SECRET (min 32 characters)
npm run setup
```
`npm run setup` installs root, `server/`, and `client/` dependencies, executes SQLite migrations (`24` relational tables), and seeds all authentic Climantra pages, sections, services, experts, volunteers, trainings, testimonials, blog post, menus, settings, and 59 original media assets.

### 2. Create Your Initial SUPER_ADMIN Account
Credentials are never hardcoded in source code. Create your administrator securely via CLI:
```powershell
npm run db:create-admin
```
Or non-interactively via flags / environment variables:
```powershell
node scripts/create-admin.js --name="Climantra Admin" --email="admin@climantra.com" --password="YourStrongPassword123!"
```

### 3. Start Development Servers (Frontend + Backend)
```powershell
npm run dev
```
- **Public Website:** `http://localhost:5173`
- **Admin Dashboard:** `http://localhost:5173/admin`
- **Admin Login:** `http://localhost:5173/admin/login`
- **Backend API:** `http://localhost:5000` (or `PORT` configured in `.env`; Vite automatically proxies `/api`, `/uploads`, `/sitemap.xml`, and `/robots.txt` to `.env`'s `PORT`)

### 4. Production Build & Serve
```powershell
npm run build
npm start
```
When `client/dist` is built, Express automatically serves the production bundle with **server-side dynamic SEO `<title>` and `<meta description>` injection** for search engine crawlers alongside `/sitemap.xml` and `/robots.txt`.

---

## Automated Testing
Run the 22-check backend API, RBAC, Media Library, Page Builder, XSS sanitization, and SQLite persistence suite:
```powershell
npm test
```

---

## Database Backup & Restore

### Create an Online SQLite Backup
```powershell
npm run db:backup
```
Backups are stored in `server/database/backups/climantra-backup-<timestamp>.db`.

### Restore from Latest (or Specific) Backup
```powershell
# Restores the most recent backup (saves a safety copy of current DB first)
npm run db:restore

# Or restore a specific backup file
node scripts/restore-db.js server/database/backups/climantra-backup-YYYY-MM-DD.db
```

---

## Troubleshooting (Windows)

### `Error: listen EACCES: permission denied 0.0.0.0:5000`
Windows Hyper-V / WinNAT sometimes excludes TCP port `5000` (`netsh interface ipv4 show excludedportrange protocol=tcp`).
- **Quick Fix:** Set `PORT=5001` in your local `.env` file. `client/vite.config.js` automatically reads `PORT` from `.env`, so `http://localhost:5173` continues proxying `/api` and `/uploads` with zero frontend changes.
- **Alternative (Admin PowerShell):** Restart `winnat` (`net stop winnat` / `net start winnat`) or reserve port `5000` if desired.

---

## Acceptance & Audit Reports
All 12 audit and verification reports are included in the project root:
1. `PROJECT-AUDIT.md`
2. `ORIGINAL-WEBSITE-AUDIT.md`
3. `ORIGINAL-CONTENT-INVENTORY.md`
4. `ORIGINAL-ASSET-INVENTORY.md`
5. `ORIGINAL-PAGE-STRUCTURE.md`
6. `CMS-FRONTEND-MAPPING.md`
7. `VISUAL-COMPARISON-REPORT.md`
8. `PAGE-COMPLETION-REPORT.md`
9. `CMS-FUNCTIONALITY-REPORT.md`
10. `API-TEST-REPORT.md`
11. `RESPONSIVE-TEST-REPORT.md`
12. `DEVELOPMENT_PROGRESS.md`
