import express from 'express';
import { z } from 'zod';
import { queryAll, queryGet, queryRun, runTransaction } from '../database/connection.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { logActivity } from '../utils/activity.js';
import { sanitizeRichText, slugify } from '../utils/sanitize.js';

const router = express.Router();
router.use(requireAuth);

const ALLOWED_SECTION_TYPES = new Set([
  'hero_banner',
  'text_section',
  'image_section',
  'text_image',
  'about_section',
  'vision_mission',
  'services_grid',
  'experts_grid',
  'volunteer_grid',
  'training_grid',
  'blog_grid',
  'testimonials',
  'statistics',
  'image_gallery',
  'video_section',
  'cta',
  'contact_form',
  'newsletter',
  'custom_html',
]);

const pageSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().max(180).optional(),
  template: z.string().max(60).optional().default('default'),
  status: z.enum(['draft', 'published']).optional().default('draft'),
  is_homepage: z.boolean().optional(),
  excerpt: z.string().max(1000).optional().default(''),
  seo_title: z.string().max(200).optional().default(''),
  seo_description: z.string().max(400).optional().default(''),
  seo_keywords: z.string().max(400).optional().default(''),
  canonical_url: z.string().max(300).optional().default(''),
  og_title: z.string().max(200).optional().default(''),
  og_description: z.string().max(400).optional().default(''),
  og_image_media_id: z.number().int().positive().nullable().optional(),
  robots: z.string().max(80).optional().default('index, follow'),
});

const sectionSchema = z.object({
  section_type: z.string().min(1).max(80),
  section_key: z.string().max(120).optional().default(''),
  title: z.string().max(300).optional().default(''),
  subtitle: z.string().max(300).optional().default(''),
  description: z.string().max(8000).optional().default(''),
  config: z.record(z.any()).optional().default({}),
  is_visible: z.boolean().optional().default(true),
  display_order: z.number().int().min(0).optional(),
});

function sanitizeSectionConfig(sectionType, config = {}) {
  const clean = { ...config };
  if (sectionType === 'custom_html' && typeof clean.html === 'string') {
    clean.html = sanitizeRichText(clean.html);
  }
  if (typeof clean.richText === 'string') {
    clean.richText = sanitizeRichText(clean.richText);
  }
  return clean;
}

// List pages
router.get('/pages', requirePermission('pages:read'), (req, res) => {
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '').trim();
  const where = [`p.deleted_at IS NULL`];
  const params = [];
  if (search) {
    where.push(`(p.title LIKE ? OR p.slug LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`);
  }
  if (status && ['draft', 'published'].includes(status)) {
    where.push(`p.status = ?`);
    params.push(status);
  }
  const rows = queryAll(
    `SELECT p.*, m.url AS og_image_url,
            (SELECT COUNT(*) FROM page_sections ps WHERE ps.page_id = p.id) AS sections_count
     FROM pages p
     LEFT JOIN media m ON m.id = p.og_image_media_id
     WHERE ${where.join(' AND ')}
     ORDER BY p.is_homepage DESC, p.updated_at DESC`,
    ...params
  );
  res.json({ success: true, data: rows });
});

// Get single page + sections
router.get('/pages/:id', requirePermission('pages:read'), (req, res) => {
  const page = queryGet(
    `SELECT p.*, m.url AS og_image_url
     FROM pages p LEFT JOIN media m ON m.id = p.og_image_media_id
     WHERE p.id = ? AND p.deleted_at IS NULL`,
    Number(req.params.id)
  );
  if (!page) return res.status(404).json({ success: false, message: 'Page not found' });
  const sections = queryAll(
    `SELECT * FROM page_sections WHERE page_id = ? ORDER BY display_order ASC, id ASC`,
    page.id
  ).map((s) => ({
    ...s,
    config: JSON.parse(s.config_json || '{}'),
    is_visible: Boolean(s.is_visible),
  }));
  res.json({ success: true, data: { page, sections } });
});

// Create page
router.post('/pages', requirePermission('pages:write'), (req, res, next) => {
  try {
    const data = pageSchema.parse(req.body);
    let slug = slugify(data.slug || data.title);
    const dup = queryGet(`SELECT id FROM pages WHERE slug = ?`, slug);
    if (dup) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const publishedAt = data.status === 'published' ? new Date().toISOString() : null;
    const info = queryRun(
      `INSERT INTO pages (
        title, slug, template, status, is_homepage, excerpt,
        seo_title, seo_description, seo_keywords, canonical_url,
        og_title, og_description, og_image_media_id, robots,
        published_at, created_by, updated_by
      ) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      data.title.trim(),
      slug,
      data.template,
      data.status,
      data.excerpt,
      data.seo_title || `${data.title.trim()} – Climantra`,
      data.seo_description,
      data.seo_keywords,
      data.canonical_url || `/${slug}`,
      data.og_title || data.title.trim(),
      data.og_description || data.seo_description,
      data.og_image_media_id ?? null,
      data.robots,
      publishedAt,
      req.user.id,
      req.user.id
    );
    const id = Number(info.lastInsertRowid);
    const created = queryGet(`SELECT * FROM pages WHERE id = ?`, id);
    logActivity(req, { action: 'create', module: 'pages', entityId: id, summary: `Created page "${created.title}" (/${created.slug})` });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

// Update page
router.put('/pages/:id', requirePermission('pages:write'), (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = queryGet(`SELECT * FROM pages WHERE id = ? AND deleted_at IS NULL`, id);
    if (!existing) return res.status(404).json({ success: false, message: 'Page not found' });

    const data = pageSchema.partial().parse(req.body);
    const nextSlug = data.slug ? slugify(data.slug) : existing.slug;
    if (nextSlug !== existing.slug) {
      const conflict = queryGet(`SELECT id FROM pages WHERE slug = ? AND id != ?`, nextSlug, id);
      if (conflict) return res.status(409).json({ success: false, message: 'Slug already in use by another page' });
    }

    const nextStatus = data.status ?? existing.status;
    const publishedAt =
      nextStatus === 'published' ? existing.published_at || new Date().toISOString() : existing.published_at;

    queryRun(
      `UPDATE pages SET
        title = ?, slug = ?, template = ?, status = ?, excerpt = ?,
        seo_title = ?, seo_description = ?, seo_keywords = ?, canonical_url = ?,
        og_title = ?, og_description = ?, og_image_media_id = ?, robots = ?,
        published_at = ?, updated_by = ?, updated_at = datetime('now')
       WHERE id = ?`,
      data.title?.trim() ?? existing.title,
      nextSlug,
      data.template ?? existing.template,
      nextStatus,
      data.excerpt ?? existing.excerpt,
      data.seo_title ?? existing.seo_title,
      data.seo_description ?? existing.seo_description,
      data.seo_keywords ?? existing.seo_keywords,
      data.canonical_url ?? existing.canonical_url,
      data.og_title ?? existing.og_title,
      data.og_description ?? existing.og_description,
      data.og_image_media_id === undefined ? existing.og_image_media_id : data.og_image_media_id,
      data.robots ?? existing.robots,
      publishedAt,
      req.user.id,
      id
    );

    const updated = queryGet(`SELECT * FROM pages WHERE id = ?`, id);
    logActivity(req, { action: 'update', module: 'pages', entityId: id, summary: `Updated page "${updated.title}"` });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// Publish / Unpublish toggle
router.patch('/pages/:id/status', requirePermission('pages:write'), (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  if (!['draft', 'published'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be draft or published' });
  }
  const existing = queryGet(`SELECT * FROM pages WHERE id = ? AND deleted_at IS NULL`, id);
  if (!existing) return res.status(404).json({ success: false, message: 'Page not found' });

  queryRun(
    `UPDATE pages SET status = ?, published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, datetime('now')) ELSE published_at END, updated_by = ?, updated_at = datetime('now') WHERE id = ?`,
    status,
    status,
    req.user.id,
    id
  );
  const updated = queryGet(`SELECT * FROM pages WHERE id = ?`, id);
  logActivity(req, { action: status, module: 'pages', entityId: id, summary: `Set page "${updated.title}" status to ${status}` });
  res.json({ success: true, data: updated });
});

// Duplicate page + all its sections
router.post('/pages/:id/duplicate', requirePermission('pages:write'), (req, res) => {
  const id = Number(req.params.id);
  const src = queryGet(`SELECT * FROM pages WHERE id = ? AND deleted_at IS NULL`, id);
  if (!src) return res.status(404).json({ success: false, message: 'Page not found' });

  const newPage = runTransaction((db) => {
    const newSlug = `${src.slug}-copy-${Date.now().toString().slice(-4)}`;
    const info = db
      .prepare(
        `INSERT INTO pages (
          title, slug, template, status, is_homepage, is_system, excerpt,
          seo_title, seo_description, seo_keywords, canonical_url,
          og_title, og_description, og_image_media_id, robots, created_by, updated_by
        ) VALUES (?, ?, ?, 'draft', 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        `${src.title} (Copy)`,
        newSlug,
        src.template,
        src.excerpt,
        `${src.seo_title} (Copy)`,
        src.seo_description,
        src.seo_keywords,
        `/${newSlug}`,
        src.og_title,
        src.og_description,
        src.og_image_media_id,
        src.robots,
        req.user.id,
        req.user.id
      );
    const newId = Number(info.lastInsertRowid);
    const sections = db.prepare(`SELECT * FROM page_sections WHERE page_id = ? ORDER BY display_order ASC`).all(id);
    for (const s of sections) {
      db.prepare(
        `INSERT INTO page_sections (page_id, section_type, section_key, title, subtitle, description, config_json, is_visible, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(newId, s.section_type, s.section_key, s.title, s.subtitle, s.description, s.config_json, s.is_visible, s.display_order);
    }
    return db.prepare(`SELECT * FROM pages WHERE id = ?`).get(newId);
  });

  logActivity(req, { action: 'duplicate', module: 'pages', entityId: newPage.id, summary: `Duplicated page "${src.title}" -> "${newPage.title}"` });
  res.status(201).json({ success: true, data: newPage });
});

// Generate short-lived preview token for draft/unpublished pages
router.post('/pages/:id/preview-token', requirePermission('pages:read'), (req, res) => {
  const id = Number(req.params.id);
  const page = queryGet(`SELECT id, slug, title FROM pages WHERE id = ? AND deleted_at IS NULL`, id);
  if (!page) return res.status(404).json({ success: false, message: 'Page not found' });
  const token = signToken({ sub: req.user.id, type: 'page_preview', pageId: page.id, slug: page.slug }, '2h');
  res.json({
    success: true,
    data: {
      token,
      previewUrl: `${page.slug === 'home' ? '/' : `/${page.slug}`}?previewToken=${encodeURIComponent(token)}`,
    },
  });
});

// Delete page (soft delete; protects homepage)
router.delete('/pages/:id', requirePermission('pages:delete'), (req, res) => {
  const id = Number(req.params.id);
  const page = queryGet(`SELECT * FROM pages WHERE id = ? AND deleted_at IS NULL`, id);
  if (!page) return res.status(404).json({ success: false, message: 'Page not found' });
  if (page.is_homepage) {
    return res.status(400).json({ success: false, message: 'Cannot delete the active homepage.' });
  }
  queryRun(`UPDATE pages SET deleted_at = datetime('now'), status = 'draft' WHERE id = ?`, id);
  logActivity(req, { action: 'delete', module: 'pages', entityId: id, summary: `Deleted page "${page.title}"` });
  res.json({ success: true, message: 'Page deleted' });
});

// ================= PAGE BUILDER SECTIONS =================

router.get('/pages/:pageId/sections', requirePermission('pages:read'), (req, res) => {
  const pageId = Number(req.params.pageId);
  const rows = queryAll(
    `SELECT * FROM page_sections WHERE page_id = ? ORDER BY display_order ASC, id ASC`,
    pageId
  ).map((s) => ({ ...s, config: JSON.parse(s.config_json || '{}'), is_visible: Boolean(s.is_visible) }));
  res.json({ success: true, data: rows });
});

router.post('/pages/:pageId/sections', requirePermission('sections:write'), (req, res, next) => {
  try {
    const pageId = Number(req.params.pageId);
    const page = queryGet(`SELECT id, title FROM pages WHERE id = ? AND deleted_at IS NULL`, pageId);
    if (!page) return res.status(404).json({ success: false, message: 'Page not found' });

    const data = sectionSchema.parse(req.body);
    if (!ALLOWED_SECTION_TYPES.has(data.section_type)) {
      return res.status(400).json({ success: false, message: `Unsupported section type: ${data.section_type}` });
    }
    const maxOrder = queryGet(`SELECT COALESCE(MAX(display_order), 0) AS m FROM page_sections WHERE page_id = ?`, pageId).m;
    const order = data.display_order ?? maxOrder + 1;
    const cleanConfig = sanitizeSectionConfig(data.section_type, data.config);

    const info = queryRun(
      `INSERT INTO page_sections (page_id, section_type, section_key, title, subtitle, description, config_json, is_visible, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      pageId,
      data.section_type,
      data.section_key || `${data.section_type}_${Date.now().toString().slice(-4)}`,
      data.title,
      data.subtitle,
      data.description,
      JSON.stringify(cleanConfig),
      data.is_visible ? 1 : 0,
      order
    );
    queryRun(`UPDATE pages SET updated_at = datetime('now'), updated_by = ? WHERE id = ?`, req.user.id, pageId);
    const created = queryGet(`SELECT * FROM page_sections WHERE id = ?`, Number(info.lastInsertRowid));
    logActivity(req, {
      action: 'create',
      module: 'sections',
      entityId: created.id,
      summary: `Added section "${created.section_type}" to page "${page.title}"`,
    });
    res.status(201).json({
      success: true,
      data: { ...created, config: JSON.parse(created.config_json || '{}'), is_visible: Boolean(created.is_visible) },
    });
  } catch (err) {
    next(err);
  }
});

// Bulk reorder sections for drag-and-drop page builder
router.put('/pages/:pageId/sections/reorder', requirePermission('sections:write'), (req, res) => {
  const pageId = Number(req.params.pageId);
  const orderIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds.map(Number) : [];
  if (!orderIds.length) {
    return res.status(400).json({ success: false, message: 'orderedIds array is required' });
  }
  runTransaction((db) => {
    orderIds.forEach((secId, idx) => {
      db.prepare(`UPDATE page_sections SET display_order = ?, updated_at = datetime('now') WHERE id = ? AND page_id = ?`).run(
        idx + 1,
        secId,
        pageId
      );
    });
    db.prepare(`UPDATE pages SET updated_at = datetime('now'), updated_by = ? WHERE id = ?`).run(req.user.id, pageId);
  });
  logActivity(req, { action: 'reorder', module: 'sections', entityId: pageId, summary: `Reordered ${orderIds.length} sections on page #${pageId}` });
  const rows = queryAll(`SELECT * FROM page_sections WHERE page_id = ? ORDER BY display_order ASC, id ASC`, pageId).map((s) => ({
    ...s,
    config: JSON.parse(s.config_json || '{}'),
    is_visible: Boolean(s.is_visible),
  }));
  res.json({ success: true, data: rows });
});

// Update section
router.put('/sections/:id', requirePermission('sections:write'), (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = queryGet(`SELECT * FROM page_sections WHERE id = ?`, id);
    if (!existing) return res.status(404).json({ success: false, message: 'Section not found' });

    const data = sectionSchema.partial().parse(req.body);
    const nextType = data.section_type ?? existing.section_type;
    const nextConfig =
      data.config !== undefined
        ? sanitizeSectionConfig(nextType, data.config)
        : JSON.parse(existing.config_json || '{}');

    queryRun(
      `UPDATE page_sections SET
        section_type = ?, section_key = ?, title = ?, subtitle = ?, description = ?,
        config_json = ?, is_visible = ?, display_order = ?, updated_at = datetime('now')
       WHERE id = ?`,
      nextType,
      data.section_key ?? existing.section_key,
      data.title ?? existing.title,
      data.subtitle ?? existing.subtitle,
      data.description ?? existing.description,
      JSON.stringify(nextConfig),
      data.is_visible === undefined ? existing.is_visible : data.is_visible ? 1 : 0,
      data.display_order ?? existing.display_order,
      id
    );
    queryRun(`UPDATE pages SET updated_at = datetime('now'), updated_by = ? WHERE id = ?`, req.user.id, existing.page_id);
    const updated = queryGet(`SELECT * FROM page_sections WHERE id = ?`, id);
    logActivity(req, { action: 'update', module: 'sections', entityId: id, summary: `Updated section "${updated.title || updated.section_type}"` });
    res.json({
      success: true,
      data: { ...updated, config: JSON.parse(updated.config_json || '{}'), is_visible: Boolean(updated.is_visible) },
    });
  } catch (err) {
    next(err);
  }
});

// Duplicate section
router.post('/sections/:id/duplicate', requirePermission('sections:write'), (req, res) => {
  const id = Number(req.params.id);
  const src = queryGet(`SELECT * FROM page_sections WHERE id = ?`, id);
  if (!src) return res.status(404).json({ success: false, message: 'Section not found' });

  const info = queryRun(
    `INSERT INTO page_sections (page_id, section_type, section_key, title, subtitle, description, config_json, is_visible, display_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    src.page_id,
    src.section_type,
    `${src.section_key}_copy`,
    src.title ? `${src.title} (Copy)` : '',
    src.subtitle,
    src.description,
    src.config_json,
    src.is_visible,
    src.display_order + 1
  );
  const created = queryGet(`SELECT * FROM page_sections WHERE id = ?`, Number(info.lastInsertRowid));
  logActivity(req, { action: 'duplicate', module: 'sections', entityId: created.id, summary: `Duplicated section "${src.section_type}"` });
  res.status(201).json({
    success: true,
    data: { ...created, config: JSON.parse(created.config_json || '{}'), is_visible: Boolean(created.is_visible) },
  });
});

// Delete section
router.delete('/sections/:id', requirePermission('sections:write'), (req, res) => {
  const id = Number(req.params.id);
  const existing = queryGet(`SELECT * FROM page_sections WHERE id = ?`, id);
  if (!existing) return res.status(404).json({ success: false, message: 'Section not found' });
  queryRun(`DELETE FROM page_sections WHERE id = ?`, id);
  queryRun(`UPDATE pages SET updated_at = datetime('now'), updated_by = ? WHERE id = ?`, req.user.id, existing.page_id);
  logActivity(req, { action: 'delete', module: 'sections', entityId: id, summary: `Deleted section "${existing.title || existing.section_type}"` });
  res.json({ success: true, message: 'Section deleted' });
});

export default router;
