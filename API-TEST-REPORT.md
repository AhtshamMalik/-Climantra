# API & DATABASE PERSISTENCE TEST REPORT

**Test Runner:** `npm test` (`scripts/test-api-persistence.mjs`)  
**Database Engine:** SQLite via Node.js `v26.15.0` built-in `node:sqlite` (`WAL` mode + `PRAGMA foreign_keys = ON`)  
**Overall Result:** **PASS (`22 / 22` automated API, RBAC, Media, Page Builder & Persistence checks passed + verified SQLite backup)**

---

## Automated Test Results

| # | Test Suite Check | Result | Observed Evidence |
| --- | --- | --- | --- |
| 1 | Health Check (`GET /api/health`) | **PASS** | HTTP 200 JSON |
| 2 | Dynamic XML Sitemap (`GET /sitemap.xml`) | **PASS** | HTTP 200 valid `<urlset>` from published pages & blogs |
| 3 | Dynamic Robots (`GET /robots.txt`) | **PASS** | Disallows `/admin/` & `/api/admin/`, links `Sitemap` |
| 4 | Public Bootstrap (`GET /api/public/bootstrap`) | **PASS** | Returns Climantra branding, settings & dynamic menus |
| 5 | All 10 Public CMS Pages (`GET /api/public/pages/:slug`) | **PASS** | All 10 pages return HTTP 200 with real SQLite `page_sections` |
| 6 | Original Blog & Legacy `/hello-world` Slug | **PASS** | Returns full *Environmental Education* article |
| 7 | Protected Admin API Guard | **PASS** | Unauthenticated `GET /api/admin/dashboard/stats` blocked with HTTP 401 |
| 8 | Admin Authentication (`POST /api/auth/login`) | **PASS** | bcrypt password verification + HTTP-only JWT cookie |
| 9 | Real SQLite Dashboard Statistics | **PASS** | `Pages=10`, `Experts=8`, `Volunteers=7`, `Services=6`, `Media=59` |
| 10 | Draft Page Privacy Enforcement | **PASS** | Draft page returns HTTP 404 to public visitors |
| 11 | Secure Live Draft Preview Token | **PASS** | Signed preview token renders draft with `isPreview: true` |
| 12 | Custom HTML XSS Sanitization | **PASS** | Stripped `<script>` tag on section save |
| 13 | Page Builder CRUD, Duplicate & Drag Reorder | **PASS** | Verified section creation, duplication & reordered `display_order` in SQLite |
| 14 | Page Publish / Unpublish / Delete Lifecycle | **PASS** | Published page visible publicly (200), cleanly deleted after test |
| 15 | Full CRUD Persistence (Services, Experts, Volunteers, Trainings, Blogs, Testimonials) | **PASS** | Create → Update → Delete verified across all 6 content modules |
| 16 | Contact Form + Admin Inbox + CSV Export | **PASS** | Public POST (201) → mark read → CSV export → delete |
| 17 | Newsletter Subscription + Admin CSV Export | **PASS** | Public POST (201) → CSV export → remove |
| 18 | Media Reference Deletion Protection | **PASS** | Deleting published asset `#59` blocked with HTTP 409 |
| 19 | Media Upload, Edit, Replace In-Place & Delete | **PASS** | Upload → metadata update → replace keeping stable ID `#60` → delete |
| 20 | Unified Search API (`GET /api/public/search?q=ESG`) | **PASS** | Returned matching services, experts & pages from SQLite |
| 21 | Admin Activity Audit Trail | **PASS** | 33 real admin activity entries persisted in `activity_logs` |
| 22 | RBAC Role Enforcement (`EDITOR` vs `SUPER_ADMIN`) | **PASS** | `EDITOR` blocked with HTTP 403 on `/api/admin/users` and `PUT /api/admin/settings/branding` |
| 23 | Online SQLite Backup (`npm run db:backup`) | **PASS** | Created verified 372,736-byte `.db` snapshot in `server/database/backups/` |
| 24 | Live Browser Contact Submission (`POST /api/public/contact`) | **PASS** | Returned `201 Created` and incremented Dashboard KPI count live |

---

## Windows Port Environment Note
- On this host machine, Windows (`netsh interface ipv4 show excludedportrange protocol=tcp`) reserves TCP port `5000` (`5000–5000`) at the OS level, returning `EACCES` for non-elevated binds on `5000`.
- `.env.example` retains `PORT=5000` as default; local `.env` is configured with `PORT=5001`, and `client/vite.config.js` dynamically reads `PORT` from `.env` so `http://localhost:5173/api` and `/uploads` proxy transparently on both `5000` and `5001`.
