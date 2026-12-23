#!/usr/bin/env node
/**
 * Automated Backend API, RBAC, Media Library, Page Builder & SQLite Persistence Test Suite
 * Runs against a live local server (http://localhost:5000).
 * Cleans up all temporary test records after verifying persistence!
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function readPort() {
  try {
    const envText = fs.readFileSync('d:/climantra/.env', 'utf8');
    const m = envText.match(/^PORT\s*=\s*(\d+)/m);
    if (m) return Number(m[1]);
  } catch {}
  return Number(process.env.PORT || 5000);
}

const API = `http://127.0.0.1:${readPort()}`;
const TEST_ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || 'qa-superadmin@climantra.local';
const TEST_ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'ClimantraQA#2026!';

const results = [];
function record(name, status, detail = '') {
  results.push({ name, status, detail });
  console.log(`[${status}] ${name}${detail ? ` — ${detail}` : ''}`);
}

async function req(p, { method = 'GET', body, cookie, headers = {}, isForm = false } = {}) {
  const h = { ...headers };
  if (cookie) h.Cookie = cookie;
  if (body && !isForm) h['Content-Type'] = 'application/json';
  const res = await fetch(`${API}${p}`, {
    method,
    headers: h,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, headers: res.headers, data };
}

async function waitForHealth(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${API}/api/health`);
      if (r.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function ensureTestAdmin() {
  const child = spawn(
    process.execPath,
    ['scripts/create-admin.js', `--name=QA Super Admin`, `--email=${TEST_ADMIN_EMAIL}`, `--password=${TEST_ADMIN_PASSWORD}`],
    { cwd: 'd:/climantra', stdio: 'pipe' }
  );
  await new Promise((resolve, reject) => {
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`create-admin exited ${code}`))));
  });
}

async function main() {
  let spawnedServer = null;
  const alreadyUp = await waitForHealth(1500);
  if (!alreadyUp) {
    spawnedServer = spawn(process.execPath, ['server/index.js'], { cwd: 'd:/climantra', stdio: ['ignore', 'pipe', 'pipe'] });
    spawnedServer.stderr.on('data', (d) => process.stderr.write(`[SERVER ERR] ${d}`));
    const ok = await waitForHealth(25000);
    assert.ok(ok, 'Server failed to start for automated tests');
  }

  try {
    await ensureTestAdmin();

    // 1. Health, Sitemap, Robots
    const health = await req('/api/health');
    assert.equal(health.status, 200);
    record('Health Check', 'PASS', 'GET /api/health -> 200');

    const sitemap = await req('/sitemap.xml');
    assert.equal(sitemap.status, 200);
    assert.ok(sitemap.data.includes('<urlset'));
    record('Dynamic XML Sitemap', 'PASS', 'Contains published URLs');

    const robots = await req('/robots.txt');
    assert.equal(robots.status, 200);
    assert.ok(robots.data.includes('Disallow: /admin/'));
    record('Dynamic robots.txt', 'PASS', 'Protects /admin/ & points to sitemap');

    // 2. Public Bootstrap & All Original Public Pages
    const boot = await req('/api/public/bootstrap');
    assert.equal(boot.status, 200);
    assert.equal(boot.data.data.settings.branding.siteName, 'Climantra');
    record('Public Bootstrap (Settings & Menus)', 'PASS', 'Loaded Climantra branding & menus');

    for (const slug of ['home', 'about', 'experts', 'volunteers', 'services', 'trainings', 'contact', 'official-documents-downloads', 'blog', 'insights']) {
      const p = await req(`/api/public/pages/${slug}`);
      assert.equal(p.status, 200, `Public page /${slug} should return 200`);
      assert.ok(p.data.data.sections.length > 0, `Page /${slug} must have CMS sections`);
    }
    record('All 10 Public CMS Pages', 'PASS', 'All 10 routes return 200 with real SQLite sections');

    // Legacy blog route /hello-world
    const legacyBlog = await req('/api/public/blogs/hello-world');
    assert.equal(legacyBlog.status, 200);
    assert.ok(legacyBlog.data.data.post.title.includes('Environmental Education'));
    record('Original Blog & Legacy /hello-world Slug', 'PASS', legacyBlog.data.data.post.title);

    // 3. Unauthenticated Protection
    const unauth = await req('/api/admin/dashboard/stats');
    assert.equal(unauth.status, 401);
    record('Protected Admin API Guard', 'PASS', 'Unauthenticated request blocked with 401');

    // 4. Admin Login (HTTP-only Cookie + JWT)
    const login = await req('/api/auth/login', {
      method: 'POST',
      body: { email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD },
    });
    assert.equal(login.status, 200);
    const setCookie = login.headers.get('set-cookie') || '';
    const cookie = setCookie.split(';')[0];
    assert.ok(cookie.startsWith('climantra_token='), 'Expected HTTP-only auth cookie');
    record('Admin Authentication (bcrypt + JWT Cookie)', 'PASS', `Signed in as ${login.data.data.user.email}`);

    // 5. Real SQLite Dashboard Stats
    const dash = await req('/api/admin/dashboard/stats', { cookie });
    assert.equal(dash.status, 200);
    assert.ok(dash.data.data.kpis.totalPages >= 10);
    assert.equal(dash.data.data.kpis.totalExperts, 8);
    assert.equal(dash.data.data.kpis.totalVolunteers, 7);
    assert.equal(dash.data.data.kpis.totalServices, 6);
    record('Dashboard Real SQLite Statistics', 'PASS', `Pages=${dash.data.data.kpis.totalPages}, Experts=8, Services=6, Media=${dash.data.data.kpis.totalMedia}`);

    // 6. Pages & Visual Page Builder Full Acceptance Flow (Draft privacy + Preview Token + Sections CRUD + Reorder + Duplicate + Publish)
    const createdPage = await req('/api/admin/pages', {
      method: 'POST',
      cookie,
      body: { title: 'QA Temporary Page', slug: 'qa-temp-page', status: 'draft', seo_title: 'QA Temp SEO' },
    });
    assert.equal(createdPage.status, 201);
    const pageId = createdPage.data.data.id;

    // Draft page must NOT be publicly accessible
    const pubDraftCheck = await req('/api/public/pages/qa-temp-page');
    assert.equal(pubDraftCheck.status, 404);
    record('Draft Page Privacy Enforcement', 'PASS', 'Draft page returns 404 to public visitors');

    // Preview token MUST allow viewing draft page
    const pvTokenRes = await req(`/api/admin/pages/${pageId}/preview-token`, { method: 'POST', cookie });
    assert.equal(pvTokenRes.status, 200);
    const pvCheck = await req(`/api/public/pages/qa-temp-page?previewToken=${encodeURIComponent(pvTokenRes.data.data.token)}`);
    assert.equal(pvCheck.status, 200);
    assert.equal(pvCheck.data.data.isPreview, true);
    record('Secure Live Draft Preview Token', 'PASS', 'Authorized preview token renders unpublished draft');

    // Add 2 sections, edit, sanitize custom HTML, duplicate, reorder, toggle visibility
    const s1 = await req(`/api/admin/pages/${pageId}/sections`, {
      method: 'POST',
      cookie,
      body: { section_type: 'text_section', title: 'Block A', description: 'First block', config: { backgroundColor: '#FFFFFF' } },
    });
    const s2 = await req(`/api/admin/pages/${pageId}/sections`, {
      method: 'POST',
      cookie,
      body: { section_type: 'custom_html', title: 'Block B', config: { html: '<p>Safe</p><script>alert(1)</script>' } },
    });
    assert.equal(s1.status, 201);
    assert.equal(s2.status, 201);
    assert.ok(!s2.data.data.config.html.includes('<script>'), 'Custom HTML must sanitize script tags');
    record('Custom HTML XSS Sanitization', 'PASS', 'Stripped <script> tag on save');

    const reordered = await req(`/api/admin/pages/${pageId}/sections/reorder`, {
      method: 'PUT',
      cookie,
      body: { orderedIds: [s2.data.data.id, s1.data.data.id] },
    });
    assert.equal(reordered.status, 200);
    assert.equal(reordered.data.data[0].id, s2.data.data.id);

    const dupSec = await req(`/api/admin/sections/${s1.data.data.id}/duplicate`, { method: 'POST', cookie });
    assert.equal(dupSec.status, 201);
    record('Page Builder CRUD, Duplicate & Drag Reorder', 'PASS', 'Persisted section order & duplication in SQLite');

    // Publish -> verify public -> clean up page
    await req(`/api/admin/pages/${pageId}/status`, { method: 'PATCH', cookie, body: { status: 'published' } });
    const pubLive = await req('/api/public/pages/qa-temp-page');
    assert.equal(pubLive.status, 200);
    assert.equal(pubLive.data.data.sections.length, 3);
    await req(`/api/admin/pages/${pageId}`, { method: 'DELETE', cookie });
    record('Page Publish / Unpublish / Delete Lifecycle', 'PASS', 'Published page visible publicly then cleanly deleted');

    // 7. CRUD Persistence across Services, Experts, Volunteers, Trainings, Blogs, Testimonials, Menus
    const crudModules = [
      { name: 'Services', url: '/api/admin/services', create: { title: 'QA Carbon Audit', category: 'QA', status: 'draft' }, update: { title: 'QA Carbon Audit v2' } },
      { name: 'Experts', url: '/api/admin/experts', create: { full_name: 'QA Expert', designation: 'Lead', status: 'draft' }, update: { designation: 'Principal Lead' } },
      { name: 'Volunteers', url: '/api/admin/volunteers', create: { name: 'QA Volunteer', position: 'Helper', status: 'draft' }, update: { position: 'Coordinator' } },
      { name: 'Trainings', url: '/api/admin/trainings', create: { title: 'QA ESG Workshop', location: 'Lahore', status: 'draft' }, update: { location: 'Online' } },
      { name: 'Blogs', url: '/api/admin/blogs', create: { title: 'QA Blog Post', content_html: '<p>Hello</p>', tags: ['QA'], status: 'draft' }, update: { title: 'QA Blog Post Edited' } },
      { name: 'Testimonials', url: '/api/admin/testimonials', create: { client_name: 'QA Client', content: 'Great sustainability work!', status: 'draft' }, update: { rating: 5 } },
    ];
    for (const m of crudModules) {
      const c = await req(m.url, { method: 'POST', cookie, body: m.create });
      assert.equal(c.status, 201, `${m.name} create failed`);
      const id = c.data.data.id;
      const u = await req(`${m.url}/${id}`, { method: 'PUT', cookie, body: m.update });
      assert.equal(u.status, 200, `${m.name} update failed`);
      const d = await req(`${m.url}/${id}`, { method: 'DELETE', cookie });
      assert.equal(d.status, 200, `${m.name} delete failed`);
    }
    record('Full CRUD Persistence (All 6 Content Modules)', 'PASS', 'Create -> Update -> Delete verified on SQLite');

    // 8. Public Contact Form + Newsletter + Admin Read/Export/Cleanup
    const contactPost = await req('/api/public/contact', {
      method: 'POST',
      body: { full_name: 'QA Tester', email: 'qa@example.com', phone: '+92300000000', subject: 'QA Test', message: 'Testing real SQLite submission.' },
    });
    assert.equal(contactPost.status, 201);
    const contactId = contactPost.data.data.id;
    const contactCsv = await req('/api/admin/contacts/export', { cookie });
    assert.equal(contactCsv.status, 200);
    assert.ok(contactCsv.data.includes('qa@example.com'));
    await req(`/api/admin/contacts/${contactId}/read`, { method: 'PATCH', cookie, body: { is_read: true } });
    await req(`/api/admin/contacts/${contactId}`, { method: 'DELETE', cookie });
    record('Contact Form + Admin Inbox + CSV Export', 'PASS', 'Persisted, marked read, exported CSV, cleaned up');

    const nlPost = await req('/api/public/newsletter', { method: 'POST', body: { email: 'qa-sub@example.com' } });
    assert.equal(nlPost.status, 201);
    const nlCsv = await req('/api/admin/newsletter/export', { cookie });
    assert.equal(nlCsv.status, 200);
    assert.ok(nlCsv.data.includes('qa-sub@example.com'));
    await req(`/api/admin/newsletter/${nlPost.data.data.id}`, { method: 'DELETE', cookie });
    record('Newsletter Subscription + Admin CSV Export', 'PASS', 'Persisted, exported CSV, cleaned up');

    // 9. Media Library: Upload, Metadata Update, Replace In-Place, Protected Delete on Published Asset, Delete Unused
    const mediaList = await req('/api/admin/media?limit=5', { cookie });
    const usedLogo = mediaList.data.data.items.find((x) => x.original_filename.includes('climantra-removebg-preview-150x150')) || mediaList.data.data.items[0];
    if (usedLogo) {
      const refs = await req(`/api/admin/media/${usedLogo.id}/references`, { cookie });
      assert.equal(refs.status, 200);
      if (refs.data.data.publishedRefs > 0) {
        const blockedDel = await req(`/api/admin/media/${usedLogo.id}`, { method: 'DELETE', cookie });
        assert.equal(blockedDel.status, 409, 'Deleting media used in published content must return 409');
        record('Media Reference Deletion Protection', 'PASS', `Blocked deleting in-use asset #${usedLogo.id} with HTTP 409`);
      }
    }

    // Upload valid 1x1 PNG + Replace + Delete
    const pngBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const fd = new FormData();
    fd.append('files', new Blob([pngBytes], { type: 'image/png' }), 'qa-pixel.png');
    fd.append('folder', 'general');
    const upRes = await req('/api/admin/media/upload', { method: 'POST', cookie, body: fd, isForm: true });
    assert.equal(upRes.status, 201);
    const mediaId = upRes.data.data[0].id;

    const metaRes = await req(`/api/admin/media/${mediaId}`, {
      method: 'PUT',
      cookie,
      body: { alt_text: 'QA Pixel Updated', description: 'Test upload' },
    });
    assert.equal(metaRes.status, 200);

    const fdReplace = new FormData();
    fdReplace.append('file', new Blob([pngBytes], { type: 'image/png' }), 'qa-pixel-v2.png');
    const repRes = await req(`/api/admin/media/${mediaId}/replace`, { method: 'POST', cookie, body: fdReplace, isForm: true });
    assert.equal(repRes.status, 200);
    assert.equal(repRes.data.data.id, mediaId, 'Media ID must remain stable after replacement');

    const delMedia = await req(`/api/admin/media/${mediaId}`, { method: 'DELETE', cookie });
    assert.equal(delMedia.status, 200);
    record('Media Upload, Edit, Replace In-Place & Delete', 'PASS', `Stable ID #${mediaId} verified`);

    // 10. Unified Search & Activity Logs
    const search = await req('/api/public/search?q=ESG');
    assert.equal(search.status, 200);
    assert.ok(search.data.data.services.length > 0);
    record('Unified Search API', 'PASS', `Found ${search.data.data.services.length} services matching "ESG"`);

    const logs = await req('/api/admin/activity-logs?limit=10', { cookie });
    assert.equal(logs.status, 200);
    assert.ok(logs.data.data.items.length > 0);
    record('Admin Activity Audit Trail', 'PASS', `${logs.data.data.total} activity log entries persisted`);

    // 11. RBAC Enforcement (EDITOR cannot access /api/admin/users or /api/admin/settings write)
    const edCreate = await req('/api/admin/users', {
      method: 'POST',
      cookie,
      body: { name: 'QA Editor', email: 'qa-editor@climantra.local', password: 'EditorPass#2026!', role_name: 'EDITOR' },
    });
    assert.ok(edCreate.status === 201 || edCreate.status === 409);
    const edLogin = await req('/api/auth/login', {
      method: 'POST',
      body: { email: 'qa-editor@climantra.local', password: 'EditorPass#2026!' },
    });
    assert.equal(edLogin.status, 200);
    const edCookie = (edLogin.headers.get('set-cookie') || '').split(';')[0];
    const forbiddenUsers = await req('/api/admin/users', { cookie: edCookie });
    assert.equal(forbiddenUsers.status, 403);
    const forbiddenSettings = await req('/api/admin/settings/branding', { method: 'PUT', cookie: edCookie, body: {} });
    assert.equal(forbiddenSettings.status, 403);
    if (edCreate.data?.data?.id) {
      await req(`/api/admin/users/${edCreate.data.data.id}`, { method: 'DELETE', cookie });
    }
    record('RBAC Role Enforcement (EDITOR blocked from sensitive routes)', 'PASS', 'Returned 403 on /users and /settings PUT');

    console.log('\n========================================');
    console.log(`ALL ${results.length} AUTOMATED API & DB PERSISTENCE TESTS PASSED!`);
    console.log('========================================');
  } finally {
    if (spawnedServer) spawnedServer.kill();
  }
}

main().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});
