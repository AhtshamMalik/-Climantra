import express from 'express';
import { z } from 'zod';
import { queryAll, queryGet, queryRun, runTransaction } from '../database/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { logActivity } from '../utils/activity.js';
import { sanitizeRichText, slugify } from '../utils/sanitize.js';

const router = express.Router();
router.use(requireAuth);

function safeJson(str, fallback = []) {
  try { return JSON.parse(str || ''); } catch { return fallback; }
}

// ==================== SERVICES ====================
const serviceSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().max(180).optional(),
  short_description: z.string().max(600).optional().default(''),
  description: z.string().max(5000).optional().default(''),
  features: z.array(z.string()).optional().default([]),
  featured_media_id: z.number().int().positive().nullable().optional(),
  icon: z.string().max(60).optional().default('Leaf'),
  category: z.string().max(100).optional().default('Consultancy'),
  external_url: z.string().max(300).optional().default(''),
  display_order: z.number().int().min(0).optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

router.get('/services', requirePermission('services:write'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const where = [`s.deleted_at IS NULL`];
    const params = [];
    if (search) { where.push(`(s.title LIKE ? OR s.category LIKE ? OR s.description LIKE ?)`); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (status) { where.push(`s.status = ?`); params.push(status); }
    const rows = await queryAll(
      `SELECT s.*, m.url AS featured_image_url FROM services s LEFT JOIN media m ON m.id = s.featured_media_id WHERE ${where.join(' AND ')} ORDER BY s.display_order ASC, s.id DESC`,
      ...params
    );
    res.json({ success: true, data: rows.map((r) => ({ ...r, features: safeJson(r.features_json, []) })) });
  } catch (err) { next(err); }
});

router.post('/services', requirePermission('services:write'), async (req, res, next) => {
  try {
    const d = serviceSchema.parse(req.body);
    let slug = slugify(d.slug || d.title);
    if (await queryGet(`SELECT id FROM services WHERE slug = ?`, slug)) slug = `${slug}-${Date.now().toString().slice(-4)}`;
    const info = await queryRun(
      `INSERT INTO services (title, slug, short_description, description, features_json, featured_media_id, icon, category, external_url, display_order, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      d.title.trim(), slug, d.short_description, d.description, JSON.stringify(d.features), d.featured_media_id ?? null, d.icon, d.category, d.external_url, d.display_order, d.status
    );
    const created = await queryGet(`SELECT s.*, m.url AS featured_image_url FROM services s LEFT JOIN media m ON m.id = s.featured_media_id WHERE s.id = ?`, info.lastInsertRowid);
    logActivity(req, { action: 'create', module: 'services', entityId: created.id, summary: `Created service "${created.title}"` });
    res.status(201).json({ success: true, data: { ...created, features: safeJson(created.features_json, []) } });
  } catch (err) { next(err); }
});

router.put('/services/:id', requirePermission('services:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM services WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Service not found' });
    const d = serviceSchema.partial().parse(req.body);
    const slug = d.slug ? slugify(d.slug) : cur.slug;
    await queryRun(
      `UPDATE services SET title=?, slug=?, short_description=?, description=?, features_json=?, featured_media_id=?, icon=?, category=?, external_url=?, display_order=?, status=?, updated_at=datetime('now') WHERE id=?`,
      d.title?.trim() ?? cur.title, slug, d.short_description ?? cur.short_description, d.description ?? cur.description,
      d.features !== undefined ? JSON.stringify(d.features) : cur.features_json,
      d.featured_media_id === undefined ? cur.featured_media_id : d.featured_media_id,
      d.icon ?? cur.icon, d.category ?? cur.category, d.external_url ?? cur.external_url, d.display_order ?? cur.display_order, d.status ?? cur.status, id
    );
    const updated = await queryGet(`SELECT s.*, m.url AS featured_image_url FROM services s LEFT JOIN media m ON m.id = s.featured_media_id WHERE s.id = ?`, id);
    logActivity(req, { action: 'update', module: 'services', entityId: id, summary: `Updated service "${updated.title}"` });
    res.json({ success: true, data: { ...updated, features: safeJson(updated.features_json, []) } });
  } catch (err) { next(err); }
});

router.delete('/services/:id', requirePermission('services:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM services WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Service not found' });
    await queryRun(`UPDATE services SET deleted_at = datetime('now'), status = 'draft' WHERE id = ?`, id);
    logActivity(req, { action: 'delete', module: 'services', entityId: id, summary: `Deleted service "${cur.title}"` });
    res.json({ success: true, message: 'Service deleted' });
  } catch (err) { next(err); }
});

// ==================== EXPERTS ====================
const expertSchema = z.object({
  full_name: z.string().min(1).max(160),
  designation: z.string().min(1).max(240),
  location: z.string().max(160).optional().default(''),
  biography: z.string().max(4000).optional().default(''),
  profile_media_id: z.number().int().positive().nullable().optional(),
  expertise: z.string().max(500).optional().default(''),
  experience: z.string().max(300).optional().default(''),
  social_links: z.record(z.string()).optional().default({}),
  is_featured: z.boolean().optional().default(false),
  display_order: z.number().int().min(0).optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

router.get('/experts', requirePermission('experts:write'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const where = [`e.deleted_at IS NULL`];
    const params = [];
    if (search) { where.push(`(e.full_name LIKE ? OR e.designation LIKE ? OR e.location LIKE ?)`); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    const rows = await queryAll(`SELECT e.*, m.url AS profile_image_url FROM experts e LEFT JOIN media m ON m.id = e.profile_media_id WHERE ${where.join(' AND ')} ORDER BY e.display_order ASC, e.id DESC`, ...params);
    res.json({ success: true, data: rows.map((r) => ({ ...r, social_links: safeJson(r.social_links_json, {}), is_featured: Boolean(r.is_featured) })) });
  } catch (err) { next(err); }
});

router.post('/experts', requirePermission('experts:write'), async (req, res, next) => {
  try {
    const d = expertSchema.parse(req.body);
    const info = await queryRun(
      `INSERT INTO experts (full_name, designation, location, biography, profile_media_id, expertise, experience, social_links_json, is_featured, display_order, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      d.full_name.trim(), d.designation.trim(), d.location, d.biography, d.profile_media_id ?? null, d.expertise, d.experience, JSON.stringify(d.social_links), d.is_featured ? 1 : 0, d.display_order, d.status
    );
    const created = await queryGet(`SELECT e.*, m.url AS profile_image_url FROM experts e LEFT JOIN media m ON m.id = e.profile_media_id WHERE e.id = ?`, info.lastInsertRowid);
    logActivity(req, { action: 'create', module: 'experts', entityId: created.id, summary: `Added expert "${created.full_name}"` });
    res.status(201).json({ success: true, data: { ...created, social_links: safeJson(created.social_links_json, {}), is_featured: Boolean(created.is_featured) } });
  } catch (err) { next(err); }
});

router.put('/experts/:id', requirePermission('experts:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM experts WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Expert not found' });
    const d = expertSchema.partial().parse(req.body);
    await queryRun(
      `UPDATE experts SET full_name=?, designation=?, location=?, biography=?, profile_media_id=?, expertise=?, experience=?, social_links_json=?, is_featured=?, display_order=?, status=?, updated_at=datetime('now') WHERE id=?`,
      d.full_name?.trim() ?? cur.full_name, d.designation?.trim() ?? cur.designation, d.location ?? cur.location, d.biography ?? cur.biography,
      d.profile_media_id === undefined ? cur.profile_media_id : d.profile_media_id, d.expertise ?? cur.expertise, d.experience ?? cur.experience,
      d.social_links !== undefined ? JSON.stringify(d.social_links) : cur.social_links_json,
      d.is_featured === undefined ? cur.is_featured : d.is_featured ? 1 : 0, d.display_order ?? cur.display_order, d.status ?? cur.status, id
    );
    const updated = await queryGet(`SELECT e.*, m.url AS profile_image_url FROM experts e LEFT JOIN media m ON m.id = e.profile_media_id WHERE e.id = ?`, id);
    logActivity(req, { action: 'update', module: 'experts', entityId: id, summary: `Updated expert "${updated.full_name}"` });
    res.json({ success: true, data: { ...updated, social_links: safeJson(updated.social_links_json, {}), is_featured: Boolean(updated.is_featured) } });
  } catch (err) { next(err); }
});

router.delete('/experts/:id', requirePermission('experts:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM experts WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Expert not found' });
    await queryRun(`UPDATE experts SET deleted_at = datetime('now'), status = 'draft' WHERE id = ?`, id);
    logActivity(req, { action: 'delete', module: 'experts', entityId: id, summary: `Deleted expert "${cur.full_name}"` });
    res.json({ success: true, message: 'Expert deleted' });
  } catch (err) { next(err); }
});

// ==================== VOLUNTEERS ====================
const volunteerSchema = z.object({
  name: z.string().min(1).max(160),
  position: z.string().max(160).optional().default('Volunteer'),
  description: z.string().max(2000).optional().default(''),
  profile_media_id: z.number().int().positive().nullable().optional(),
  social_links: z.record(z.string()).optional().default({}),
  is_featured: z.boolean().optional().default(false),
  display_order: z.number().int().min(0).optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

router.get('/volunteers', requirePermission('volunteers:write'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const where = [`v.deleted_at IS NULL`];
    const params = [];
    if (search) { where.push(`(v.name LIKE ? OR v.position LIKE ?)`); params.push(`%${search}%`, `%${search}%`); }
    const rows = await queryAll(`SELECT v.*, m.url AS profile_image_url FROM volunteers v LEFT JOIN media m ON m.id = v.profile_media_id WHERE ${where.join(' AND ')} ORDER BY v.display_order ASC, v.id DESC`, ...params);
    res.json({ success: true, data: rows.map((r) => ({ ...r, social_links: safeJson(r.social_links_json, {}), is_featured: Boolean(r.is_featured) })) });
  } catch (err) { next(err); }
});

router.post('/volunteers', requirePermission('volunteers:write'), async (req, res, next) => {
  try {
    const d = volunteerSchema.parse(req.body);
    const info = await queryRun(
      `INSERT INTO volunteers (name, position, description, profile_media_id, social_links_json, is_featured, display_order, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      d.name.trim(), d.position, d.description, d.profile_media_id ?? null, JSON.stringify(d.social_links), d.is_featured ? 1 : 0, d.display_order, d.status
    );
    const created = await queryGet(`SELECT v.*, m.url AS profile_image_url FROM volunteers v LEFT JOIN media m ON m.id = v.profile_media_id WHERE v.id = ?`, info.lastInsertRowid);
    logActivity(req, { action: 'create', module: 'volunteers', entityId: created.id, summary: `Added volunteer "${created.name}"` });
    res.status(201).json({ success: true, data: { ...created, social_links: safeJson(created.social_links_json, {}), is_featured: Boolean(created.is_featured) } });
  } catch (err) { next(err); }
});

router.put('/volunteers/:id', requirePermission('volunteers:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM volunteers WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Volunteer not found' });
    const d = volunteerSchema.partial().parse(req.body);
    await queryRun(
      `UPDATE volunteers SET name=?, position=?, description=?, profile_media_id=?, social_links_json=?, is_featured=?, display_order=?, status=?, updated_at=datetime('now') WHERE id=?`,
      d.name?.trim() ?? cur.name, d.position ?? cur.position, d.description ?? cur.description,
      d.profile_media_id === undefined ? cur.profile_media_id : d.profile_media_id,
      d.social_links !== undefined ? JSON.stringify(d.social_links) : cur.social_links_json,
      d.is_featured === undefined ? cur.is_featured : d.is_featured ? 1 : 0, d.display_order ?? cur.display_order, d.status ?? cur.status, id
    );
    const updated = await queryGet(`SELECT v.*, m.url AS profile_image_url FROM volunteers v LEFT JOIN media m ON m.id = v.profile_media_id WHERE v.id = ?`, id);
    logActivity(req, { action: 'update', module: 'volunteers', entityId: id, summary: `Updated volunteer "${updated.name}"` });
    res.json({ success: true, data: { ...updated, social_links: safeJson(updated.social_links_json, {}), is_featured: Boolean(updated.is_featured) } });
  } catch (err) { next(err); }
});

router.delete('/volunteers/:id', requirePermission('volunteers:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM volunteers WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Volunteer not found' });
    await queryRun(`UPDATE volunteers SET deleted_at = datetime('now'), status = 'draft' WHERE id = ?`, id);
    logActivity(req, { action: 'delete', module: 'volunteers', entityId: id, summary: `Deleted volunteer "${cur.name}"` });
    res.json({ success: true, message: 'Volunteer deleted' });
  } catch (err) { next(err); }
});

// ==================== TRAININGS ====================
const trainingSchema = z.object({
  title: z.string().min(1).max(240),
  slug: z.string().max(180).optional(),
  description: z.string().max(5000).optional().default(''),
  featured_media_id: z.number().int().positive().nullable().optional(),
  brochure_media_id: z.number().int().positive().nullable().optional(),
  event_date: z.string().max(60).optional().default(''),
  schedule_text: z.string().max(200).optional().default(''),
  location: z.string().max(200).optional().default(''),
  registration_url: z.string().max(400).optional().default(''),
  category: z.string().max(100).optional().default('Professional Training'),
  display_order: z.number().int().min(0).optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

router.get('/trainings', requirePermission('trainings:write'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const where = [`t.deleted_at IS NULL`];
    const params = [];
    if (search) { where.push(`(t.title LIKE ? OR t.location LIKE ? OR t.category LIKE ?)`); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    const rows = await queryAll(
      `SELECT t.*, m.url AS featured_image_url, b.url AS brochure_url FROM trainings t LEFT JOIN media m ON m.id = t.featured_media_id LEFT JOIN media b ON b.id = t.brochure_media_id WHERE ${where.join(' AND ')} ORDER BY t.display_order ASC, t.id DESC`,
      ...params
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
});

router.post('/trainings', requirePermission('trainings:write'), async (req, res, next) => {
  try {
    const d = trainingSchema.parse(req.body);
    let slug = slugify(d.slug || d.title);
    if (await queryGet(`SELECT id FROM trainings WHERE slug = ?`, slug)) slug = `${slug}-${Date.now().toString().slice(-4)}`;
    const info = await queryRun(
      `INSERT INTO trainings (title, slug, description, featured_media_id, brochure_media_id, event_date, schedule_text, location, registration_url, category, display_order, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      d.title.trim(), slug, d.description, d.featured_media_id ?? null, d.brochure_media_id ?? null, d.event_date, d.schedule_text, d.location, d.registration_url, d.category, d.display_order, d.status
    );
    const created = await queryGet(`SELECT t.*, m.url AS featured_image_url, b.url AS brochure_url FROM trainings t LEFT JOIN media m ON m.id = t.featured_media_id LEFT JOIN media b ON b.id = t.brochure_media_id WHERE t.id = ?`, info.lastInsertRowid);
    logActivity(req, { action: 'create', module: 'trainings', entityId: created.id, summary: `Created training "${created.title}"` });
    res.status(201).json({ success: true, data: created });
  } catch (err) { next(err); }
});

router.put('/trainings/:id', requirePermission('trainings:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM trainings WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Training not found' });
    const d = trainingSchema.partial().parse(req.body);
    const slug = d.slug ? slugify(d.slug) : cur.slug;
    await queryRun(
      `UPDATE trainings SET title=?, slug=?, description=?, featured_media_id=?, brochure_media_id=?, event_date=?, schedule_text=?, location=?, registration_url=?, category=?, display_order=?, status=?, updated_at=datetime('now') WHERE id=?`,
      d.title?.trim() ?? cur.title, slug, d.description ?? cur.description,
      d.featured_media_id === undefined ? cur.featured_media_id : d.featured_media_id,
      d.brochure_media_id === undefined ? cur.brochure_media_id : d.brochure_media_id,
      d.event_date ?? cur.event_date, d.schedule_text ?? cur.schedule_text, d.location ?? cur.location,
      d.registration_url ?? cur.registration_url, d.category ?? cur.category, d.display_order ?? cur.display_order, d.status ?? cur.status, id
    );
    const updated = await queryGet(`SELECT t.*, m.url AS featured_image_url, b.url AS brochure_url FROM trainings t LEFT JOIN media m ON m.id = t.featured_media_id LEFT JOIN media b ON b.id = t.brochure_media_id WHERE t.id = ?`, id);
    logActivity(req, { action: 'update', module: 'trainings', entityId: id, summary: `Updated training "${updated.title}"` });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

router.delete('/trainings/:id', requirePermission('trainings:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM trainings WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Training not found' });
    await queryRun(`UPDATE trainings SET deleted_at = datetime('now'), status = 'draft' WHERE id = ?`, id);
    logActivity(req, { action: 'delete', module: 'trainings', entityId: id, summary: `Deleted training "${cur.title}"` });
    res.json({ success: true, message: 'Training deleted' });
  } catch (err) { next(err); }
});

// ==================== BLOG CATEGORIES & TAGS ====================
const catSchema = z.object({
  name: z.string().min(1).max(120),
  slug: z.string().max(120).optional(),
  description: z.string().max(500).optional().default(''),
});

router.get('/categories', requirePermission('blogs:write'), async (_req, res, next) => {
  try {
    const rows = await queryAll(`SELECT c.*, (SELECT COUNT(*) FROM blogs b WHERE b.category_id = c.id AND b.deleted_at IS NULL) AS posts_count FROM blog_categories c ORDER BY c.name ASC`);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
});

router.post('/categories', requirePermission('blogs:write'), async (req, res, next) => {
  try {
    const d = catSchema.parse(req.body);
    const slug = slugify(d.slug || d.name);
    const info = await queryRun(`INSERT INTO blog_categories (name, slug, description) VALUES (?, ?, ?)`, d.name.trim(), slug, d.description);
    const created = await queryGet(`SELECT * FROM blog_categories WHERE id = ?`, info.lastInsertRowid);
    logActivity(req, { action: 'create', module: 'categories', entityId: created.id, summary: `Created category "${created.name}"` });
    res.status(201).json({ success: true, data: created });
  } catch (err) { next(err); }
});

router.put('/categories/:id', requirePermission('blogs:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM blog_categories WHERE id = ?`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Category not found' });
    const d = catSchema.partial().parse(req.body);
    const slug = d.slug ? slugify(d.slug) : cur.slug;
    await queryRun(`UPDATE blog_categories SET name=?, slug=?, description=?, updated_at=datetime('now') WHERE id=?`, d.name?.trim() ?? cur.name, slug, d.description ?? cur.description, id);
    const updated = await queryGet(`SELECT * FROM blog_categories WHERE id = ?`, id);
    logActivity(req, { action: 'update', module: 'categories', entityId: id, summary: `Updated category "${updated.name}"` });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

router.delete('/categories/:id', requirePermission('blogs:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM blog_categories WHERE id = ?`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Category not found' });
    await queryRun(`DELETE FROM blog_categories WHERE id = ?`, id);
    logActivity(req, { action: 'delete', module: 'categories', entityId: id, summary: `Deleted category "${cur.name}"` });
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) { next(err); }
});

router.get('/tags', requirePermission('blogs:write'), async (_req, res, next) => {
  try { res.json({ success: true, data: await queryAll(`SELECT * FROM blog_tags ORDER BY name ASC`) }); } catch (err) { next(err); }
});

// ==================== BLOGS ====================
const blogSchema = z.object({
  title: z.string().min(1).max(260),
  slug: z.string().max(220).optional(),
  excerpt: z.string().max(1500).optional().default(''),
  content_html: z.string().optional().default(''),
  featured_media_id: z.number().int().positive().nullable().optional(),
  author_name: z.string().max(120).optional().default('Climantra Editorial Team'),
  category_id: z.number().int().positive().nullable().optional(),
  tags: z.array(z.string()).optional(),
  meta_title: z.string().max(240).optional().default(''),
  meta_description: z.string().max(400).optional().default(''),
  meta_keywords: z.string().max(400).optional().default(''),
  canonical_url: z.string().max(300).optional().default(''),
  og_title: z.string().max(240).optional().default(''),
  og_description: z.string().max(400).optional().default(''),
  og_image_media_id: z.number().int().positive().nullable().optional(),
  robots: z.string().max(80).optional().default('index, follow'),
  publish_date: z.string().max(60).nullable().optional(),
  status: z.enum(['draft', 'published']).optional().default('draft'),
});

async function syncBlogTags(tx, blogId, tagNames) {
  if (!Array.isArray(tagNames)) return;
  await tx.run(`DELETE FROM blog_tag_relations WHERE blog_id = ?`, blogId);
  for (const raw of tagNames) {
    const name = String(raw || '').trim();
    if (!name) continue;
    const slug = slugify(name);
    await tx.run(`INSERT OR IGNORE INTO blog_tags (name, slug) VALUES (?, ?)`, name, slug);
    const tg = await tx.get(`SELECT id FROM blog_tags WHERE slug = ?`, slug);
    if (tg) await tx.run(`INSERT OR IGNORE INTO blog_tag_relations (blog_id, tag_id) VALUES (?, ?)`, blogId, tg.id);
  }
}

router.get('/blogs', requirePermission('blogs:write'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const where = [`b.deleted_at IS NULL`];
    const params = [];
    if (search) { where.push(`(b.title LIKE ? OR b.author_name LIKE ? OR b.excerpt LIKE ?)`); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (status) { where.push(`b.status = ?`); params.push(status); }
    const rows = await queryAll(
      `SELECT b.*, c.name AS category_name, m.url AS featured_image_url FROM blogs b LEFT JOIN blog_categories c ON c.id = b.category_id LEFT JOIN media m ON m.id = b.featured_media_id WHERE ${where.join(' AND ')} ORDER BY b.updated_at DESC, b.id DESC`,
      ...params
    );
    const data = await Promise.all(
      rows.map(async (r) => ({
        ...r,
        tags: await queryAll(`SELECT tg.id, tg.name, tg.slug FROM blog_tags tg JOIN blog_tag_relations btr ON btr.tag_id = tg.id WHERE btr.blog_id = ?`, r.id),
      }))
    );
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.post('/blogs', requirePermission('blogs:write'), async (req, res, next) => {
  try {
    const d = blogSchema.parse(req.body);
    let slug = slugify(d.slug || d.title);
    if (await queryGet(`SELECT id FROM blogs WHERE slug = ?`, slug)) slug = `${slug}-${Date.now().toString().slice(-4)}`;
    const cleanHtml = sanitizeRichText(d.content_html);
    const pubDate = d.publish_date || (d.status === 'published' ? new Date().toISOString() : null);

    const createdId = await runTransaction(async (tx) => {
      const info = await tx.run(
        `INSERT INTO blogs (title, slug, excerpt, content_html, featured_media_id, author_name, category_id, meta_title, meta_description, meta_keywords, canonical_url, og_title, og_description, og_image_media_id, robots, publish_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        d.title.trim(), slug, d.excerpt, cleanHtml, d.featured_media_id ?? null, d.author_name, d.category_id ?? null,
        d.meta_title || `${d.title.trim()} | Climantra`, d.meta_description || d.excerpt.slice(0, 160), d.meta_keywords,
        d.canonical_url || `/blog/${slug}`, d.og_title || d.title.trim(), d.og_description || d.meta_description || d.excerpt.slice(0, 160),
        d.og_image_media_id ?? d.featured_media_id ?? null, d.robots, pubDate, d.status
      );
      if (d.tags) await syncBlogTags(tx, info.lastInsertRowid, d.tags);
      return info.lastInsertRowid;
    });

    const created = await queryGet(`SELECT b.*, c.name AS category_name, m.url AS featured_image_url FROM blogs b LEFT JOIN blog_categories c ON c.id = b.category_id LEFT JOIN media m ON m.id = b.featured_media_id WHERE b.id = ?`, createdId);
    const tags = await queryAll(`SELECT tg.id, tg.name, tg.slug FROM blog_tags tg JOIN blog_tag_relations btr ON btr.tag_id = tg.id WHERE btr.blog_id = ?`, createdId);
    logActivity(req, { action: 'create', module: 'blogs', entityId: createdId, summary: `Created blog post "${created.title}"` });
    res.status(201).json({ success: true, data: { ...created, tags } });
  } catch (err) { next(err); }
});

router.put('/blogs/:id', requirePermission('blogs:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM blogs WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Blog not found' });
    const d = blogSchema.partial().parse(req.body);
    const slug = d.slug ? slugify(d.slug) : cur.slug;
    const cleanHtml = d.content_html !== undefined ? sanitizeRichText(d.content_html) : cur.content_html;
    const nextStatus = d.status ?? cur.status;
    const pubDate = d.publish_date !== undefined ? d.publish_date : nextStatus === 'published' ? cur.publish_date || new Date().toISOString() : cur.publish_date;

    await runTransaction(async (tx) => {
      await tx.run(
        `UPDATE blogs SET title=?, slug=?, excerpt=?, content_html=?, featured_media_id=?, author_name=?, category_id=?, meta_title=?, meta_description=?, meta_keywords=?, canonical_url=?, og_title=?, og_description=?, og_image_media_id=?, robots=?, publish_date=?, status=?, updated_at=datetime('now') WHERE id=?`,
        d.title?.trim() ?? cur.title, slug, d.excerpt ?? cur.excerpt, cleanHtml,
        d.featured_media_id === undefined ? cur.featured_media_id : d.featured_media_id, d.author_name ?? cur.author_name,
        d.category_id === undefined ? cur.category_id : d.category_id, d.meta_title ?? cur.meta_title, d.meta_description ?? cur.meta_description,
        d.meta_keywords ?? cur.meta_keywords, d.canonical_url ?? cur.canonical_url, d.og_title ?? cur.og_title,
        d.og_description ?? cur.og_description, d.og_image_media_id === undefined ? cur.og_image_media_id : d.og_image_media_id,
        d.robots ?? cur.robots, pubDate, nextStatus, id
      );
      if (d.tags !== undefined) await syncBlogTags(tx, id, d.tags);
    });

    const updated = await queryGet(`SELECT b.*, c.name AS category_name, m.url AS featured_image_url FROM blogs b LEFT JOIN blog_categories c ON c.id = b.category_id LEFT JOIN media m ON m.id = b.featured_media_id WHERE b.id = ?`, id);
    const tags = await queryAll(`SELECT tg.id, tg.name, tg.slug FROM blog_tags tg JOIN blog_tag_relations btr ON btr.tag_id = tg.id WHERE btr.blog_id = ?`, id);
    logActivity(req, { action: 'update', module: 'blogs', entityId: id, summary: `Updated blog post "${updated.title}"` });
    res.json({ success: true, data: { ...updated, tags } });
  } catch (err) { next(err); }
});

router.delete('/blogs/:id', requirePermission('blogs:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM blogs WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Blog not found' });
    await queryRun(`UPDATE blogs SET deleted_at = datetime('now'), status = 'draft' WHERE id = ?`, id);
    logActivity(req, { action: 'delete', module: 'blogs', entityId: id, summary: `Deleted blog post "${cur.title}"` });
    res.json({ success: true, message: 'Blog post deleted' });
  } catch (err) { next(err); }
});

// ==================== TESTIMONIALS ====================
const testimonialSchema = z.object({
  client_name: z.string().min(1).max(160),
  designation: z.string().max(200).optional().default(''),
  profile_media_id: z.number().int().positive().nullable().optional(),
  content: z.string().min(5).max(3000),
  rating: z.number().int().min(1).max(5).optional().default(5),
  display_order: z.number().int().min(0).optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

router.get('/testimonials', requirePermission('testimonials:write'), async (_req, res, next) => {
  try {
    const rows = await queryAll(`SELECT t.*, m.url AS profile_image_url FROM testimonials t LEFT JOIN media m ON m.id = t.profile_media_id WHERE t.deleted_at IS NULL ORDER BY t.display_order ASC, t.id DESC`);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
});

router.post('/testimonials', requirePermission('testimonials:write'), async (req, res, next) => {
  try {
    const d = testimonialSchema.parse(req.body);
    const info = await queryRun(
      `INSERT INTO testimonials (client_name, designation, profile_media_id, content, rating, display_order, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      d.client_name.trim(), d.designation, d.profile_media_id ?? null, d.content.trim(), d.rating, d.display_order, d.status
    );
    const created = await queryGet(`SELECT t.*, m.url AS profile_image_url FROM testimonials t LEFT JOIN media m ON m.id = t.profile_media_id WHERE t.id = ?`, info.lastInsertRowid);
    logActivity(req, { action: 'create', module: 'testimonials', entityId: created.id, summary: `Created testimonial by "${created.client_name}"` });
    res.status(201).json({ success: true, data: created });
  } catch (err) { next(err); }
});

router.put('/testimonials/:id', requirePermission('testimonials:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM testimonials WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Testimonial not found' });
    const d = testimonialSchema.partial().parse(req.body);
    await queryRun(
      `UPDATE testimonials SET client_name=?, designation=?, profile_media_id=?, content=?, rating=?, display_order=?, status=?, updated_at=datetime('now') WHERE id=?`,
      d.client_name?.trim() ?? cur.client_name, d.designation ?? cur.designation,
      d.profile_media_id === undefined ? cur.profile_media_id : d.profile_media_id,
      d.content?.trim() ?? cur.content, d.rating ?? cur.rating, d.display_order ?? cur.display_order, d.status ?? cur.status, id
    );
    const updated = await queryGet(`SELECT t.*, m.url AS profile_image_url FROM testimonials t LEFT JOIN media m ON m.id = t.profile_media_id WHERE t.id = ?`, id);
    logActivity(req, { action: 'update', module: 'testimonials', entityId: id, summary: `Updated testimonial by "${updated.client_name}"` });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

router.delete('/testimonials/:id', requirePermission('testimonials:write'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = await queryGet(`SELECT * FROM testimonials WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Testimonial not found' });
    await queryRun(`UPDATE testimonials SET deleted_at = datetime('now'), status = 'draft' WHERE id = ?`, id);
    logActivity(req, { action: 'delete', module: 'testimonials', entityId: id, summary: `Deleted testimonial by "${cur.client_name}"` });
    res.json({ success: true, message: 'Testimonial deleted' });
  } catch (err) { next(err); }
});

export default router;
