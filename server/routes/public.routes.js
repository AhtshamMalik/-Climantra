import express from 'express';
import { z } from 'zod';
import { queryAll, queryGet, queryRun } from '../database/connection.js';
import { optionalAuth, verifyToken } from '../middleware/auth.js';
import { publicFormRateLimiter } from '../middleware/rateLimit.js';

const router = express.Router();

function safeJson(str, fallback = {}) {
  try {
    return JSON.parse(str || '');
  } catch {
    return fallback;
  }
}

function buildMenuTree(items) {
  const map = new Map();
  const roots = [];
  for (const it of items) map.set(it.id, { ...it, children: [] });
  for (const it of items) {
    const node = map.get(it.id);
    if (it.parent_id && map.has(it.parent_id)) map.get(it.parent_id).children.push(node);
    else roots.push(node);
  }
  return roots;
}

function setPublicCache(res, sMaxAge = 60, swr = 300) {
  res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`);
}

router.get('/bootstrap', async (_req, res, next) => {
  try {
    const [settingsRows, menusRows, allMenuItems] = await Promise.all([
      queryAll(`SELECT setting_key, value_json FROM site_settings`),
      queryAll(`SELECT id, name, slug, location FROM menus`),
      queryAll(
        `SELECT id, menu_id, parent_id, label, url, target, is_external, display_order
         FROM menu_items WHERE is_visible = 1 ORDER BY display_order ASC, id ASC`
      ),
    ]);

    const settings = {};
    for (const r of settingsRows) settings[r.setting_key] = safeJson(r.value_json, {});

    const menus = {};
    for (const m of menusRows) {
      const items = allMenuItems.filter((it) => it.menu_id === m.id);
      menus[m.slug] = { ...m, items: buildMenuTree(items) };
      if (!menus[m.location]) menus[m.location] = menus[m.slug];
    }

    setPublicCache(res, 60, 300);
    res.json({ success: true, data: { settings, menus } });
  } catch (err) {
    next(err);
  }
});

router.get('/pages/:slug', optionalAuth, async (req, res, next) => {
  try {
    const rawSlug = String(req.params.slug || 'home').replace(/^\/+|\/+$/g, '') || 'home';
    const previewToken = req.query.previewToken;

    let allowDraft = false;
    if (previewToken) {
      try {
        const decoded = verifyToken(String(previewToken));
        if (decoded.type === 'page_preview' && (!decoded.slug || decoded.slug === rawSlug)) allowDraft = true;
      } catch {
        return res.status(403).json({ success: false, message: 'Invalid or expired preview token' });
      }
    } else if (req.query.preview === '1' && req.user) {
      allowDraft = true;
    }

    const whereStatus = allowDraft ? '' : `AND p.status = 'published'`;
    const page = await queryGet(
      `SELECT p.*, m.url AS og_image_url
       FROM pages p LEFT JOIN media m ON m.id = p.og_image_media_id
       WHERE (p.slug = ? OR (? = 'home' AND p.is_homepage = 1)) AND p.deleted_at IS NULL ${whereStatus}
       ORDER BY p.is_homepage DESC LIMIT 1`,
      rawSlug,
      rawSlug
    );
    if (!page) return res.status(404).json({ success: false, message: 'Page not found' });

    const sectionsQuery = allowDraft
      ? `SELECT * FROM page_sections WHERE page_id = ? ORDER BY display_order ASC, id ASC`
      : `SELECT * FROM page_sections WHERE page_id = ? AND is_visible = 1 ORDER BY display_order ASC, id ASC`;

    const sections = (await queryAll(sectionsQuery, page.id)).map((s) => ({
      ...s,
      config: safeJson(s.config_json, {}),
      is_visible: Boolean(s.is_visible),
    }));

    let collections = undefined;
    if (req.query.withCollections === '1') {
      const tasks = {};
      for (const sec of sections) {
        const cfg = sec.config || {};
        if (sec.section_type === 'services_grid' && cfg.variant !== 'pillars_overlap' && !tasks.services) {
          const limit = Math.min(Number(cfg.limit || 50), 100);
          tasks.services = queryAll(
            `SELECT s.*, m.url AS featured_image_url, m.alt_text AS featured_image_alt
             FROM services s LEFT JOIN media m ON m.id = s.featured_media_id
             WHERE s.status = 'published' AND s.deleted_at IS NULL
             ORDER BY s.display_order ASC, s.id ASC LIMIT ?`,
            limit
          ).then((rows) => rows.map((r) => ({ ...r, features: safeJson(r.features_json, []) })));
        } else if (sec.section_type === 'experts_grid' && !tasks.experts) {
          const limit = Math.min(Number(cfg.limit || 50), 100);
          const featuredSql = cfg.featuredOnly ? 'AND e.is_featured = 1' : '';
          tasks.experts = queryAll(
            `SELECT e.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
             FROM experts e LEFT JOIN media m ON m.id = e.profile_media_id
             WHERE e.status = 'published' AND e.deleted_at IS NULL ${featuredSql}
             ORDER BY e.display_order ASC, e.id ASC LIMIT ?`,
            limit
          ).then((rows) => rows.map((r) => ({ ...r, social_links: safeJson(r.social_links_json, {}) })));
        } else if (sec.section_type === 'volunteer_grid' && !tasks.volunteers) {
          const limit = Math.min(Number(cfg.limit || 50), 100);
          const featuredSql = cfg.featuredOnly ? 'AND v.is_featured = 1' : '';
          tasks.volunteers = queryAll(
            `SELECT v.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
             FROM volunteers v LEFT JOIN media m ON m.id = v.profile_media_id
             WHERE v.status = 'published' AND v.deleted_at IS NULL ${featuredSql}
             ORDER BY v.display_order ASC, v.id ASC LIMIT ?`,
            limit
          ).then((rows) => rows.map((r) => ({ ...r, social_links: safeJson(r.social_links_json, {}) })));
        } else if (sec.section_type === 'training_grid' && !tasks.trainings) {
          const limit = Math.min(Number(cfg.limit || 50), 100);
          tasks.trainings = queryAll(
            `SELECT t.*, m.url AS featured_image_url, m.alt_text AS featured_image_alt,
                    b.url AS brochure_url, b.original_filename AS brochure_filename
             FROM trainings t
             LEFT JOIN media m ON m.id = t.featured_media_id
             LEFT JOIN media b ON b.id = t.brochure_media_id
             WHERE t.status = 'published' AND t.deleted_at IS NULL
             ORDER BY t.display_order ASC, t.id ASC LIMIT ?`,
            limit
          );
        } else if (sec.section_type === 'testimonials' && !tasks.testimonials) {
          const limit = Math.min(Number(cfg.limit || 20), 100);
          tasks.testimonials = queryAll(
            `SELECT t.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
             FROM testimonials t LEFT JOIN media m ON m.id = t.profile_media_id
             WHERE t.status = 'published' AND t.deleted_at IS NULL
             ORDER BY t.display_order ASC, t.id ASC LIMIT ?`,
            limit
          );
        } else if (sec.section_type === 'blog_grid' && !tasks.blogs) {
          const limit = Math.min(Number(cfg.limit || 12), 50);
          tasks.blogs = Promise.all([
            queryAll(
              `SELECT b.id, b.title, b.slug, b.legacy_slug, b.excerpt, b.author_name, b.publish_date, b.views_count,
                      b.category_id, c.name AS category_name, c.slug AS category_slug,
                      m.url AS featured_image_url, m.alt_text AS featured_image_alt
               FROM blogs b
               LEFT JOIN blog_categories c ON c.id = b.category_id
               LEFT JOIN media m ON m.id = b.featured_media_id
               WHERE b.status = 'published' AND b.deleted_at IS NULL
               ORDER BY COALESCE(b.publish_date, b.created_at) DESC, b.id DESC LIMIT ?`,
              limit
            ),
            cfg.showFilters ? queryAll(`SELECT id, name, slug FROM blog_categories ORDER BY name ASC`) : Promise.resolve([]),
            cfg.showFilters ? queryAll(`SELECT id, name, slug FROM blog_tags ORDER BY name ASC`) : Promise.resolve([]),
          ]).then(([items, categories, tags]) => ({
            items,
            categories,
            tags,
            total: items.length,
            page: 1,
            limit,
            totalPages: 1,
          }));
        }
      }
      const keys = Object.keys(tasks);
      if (keys.length > 0) {
        const vals = await Promise.all(keys.map((k) => tasks[k]));
        collections = Object.fromEntries(keys.map((k, i) => [k, vals[i]]));
      }
    }

    if (!allowDraft) setPublicCache(res, 60, 300);
    res.json({ success: true, data: { page, sections, isPreview: allowDraft && page.status !== 'published', collections } });
  } catch (err) {
    next(err);
  }
});

router.get('/services', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 100);
    const category = req.query.category ? String(req.query.category) : null;
    const rows = category
      ? await queryAll(
          `SELECT s.*, m.url AS featured_image_url, m.alt_text AS featured_image_alt
           FROM services s LEFT JOIN media m ON m.id = s.featured_media_id
           WHERE s.status = 'published' AND s.deleted_at IS NULL AND s.category = ?
           ORDER BY s.display_order ASC, s.id ASC LIMIT ?`,
          category,
          limit
        )
      : await queryAll(
          `SELECT s.*, m.url AS featured_image_url, m.alt_text AS featured_image_alt
           FROM services s LEFT JOIN media m ON m.id = s.featured_media_id
           WHERE s.status = 'published' AND s.deleted_at IS NULL
           ORDER BY s.display_order ASC, s.id ASC LIMIT ?`,
          limit
        );
    setPublicCache(res, 60, 300);
    res.json({ success: true, data: rows.map((r) => ({ ...r, features: safeJson(r.features_json, []) })) });
  } catch (err) {
    next(err);
  }
});

router.get('/experts', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 100);
    const featured = req.query.featured === '1' || req.query.featured === 'true';
    const rows = featured
      ? await queryAll(
          `SELECT e.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
           FROM experts e LEFT JOIN media m ON m.id = e.profile_media_id
           WHERE e.status = 'published' AND e.deleted_at IS NULL AND e.is_featured = 1
           ORDER BY e.display_order ASC, e.id ASC LIMIT ?`,
          limit
        )
      : await queryAll(
          `SELECT e.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
           FROM experts e LEFT JOIN media m ON m.id = e.profile_media_id
           WHERE e.status = 'published' AND e.deleted_at IS NULL
           ORDER BY e.display_order ASC, e.id ASC LIMIT ?`,
          limit
        );
    res.json({ success: true, data: rows.map((r) => ({ ...r, social_links: safeJson(r.social_links_json, {}) })) });
  } catch (err) {
    next(err);
  }
});

router.get('/volunteers', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 100);
    const featured = req.query.featured === '1' || req.query.featured === 'true';
    const rows = featured
      ? await queryAll(
          `SELECT v.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
           FROM volunteers v LEFT JOIN media m ON m.id = v.profile_media_id
           WHERE v.status = 'published' AND v.deleted_at IS NULL AND v.is_featured = 1
           ORDER BY v.display_order ASC, v.id ASC LIMIT ?`,
          limit
        )
      : await queryAll(
          `SELECT v.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
           FROM volunteers v LEFT JOIN media m ON m.id = v.profile_media_id
           WHERE v.status = 'published' AND v.deleted_at IS NULL
           ORDER BY v.display_order ASC, v.id ASC LIMIT ?`,
          limit
        );
    res.json({ success: true, data: rows.map((r) => ({ ...r, social_links: safeJson(r.social_links_json, {}) })) });
  } catch (err) {
    next(err);
  }
});

router.get('/trainings', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 100);
    const rows = await queryAll(
      `SELECT t.*, m.url AS featured_image_url, m.alt_text AS featured_image_alt,
              b.url AS brochure_url, b.original_filename AS brochure_filename
       FROM trainings t
       LEFT JOIN media m ON m.id = t.featured_media_id
       LEFT JOIN media b ON b.id = t.brochure_media_id
       WHERE t.status = 'published' AND t.deleted_at IS NULL
       ORDER BY t.display_order ASC, t.id ASC LIMIT ?`,
      limit
    );
    setPublicCache(res, 60, 300);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/testimonials', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 100);
    const rows = await queryAll(
      `SELECT t.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
       FROM testimonials t LEFT JOIN media m ON m.id = t.profile_media_id
       WHERE t.status = 'published' AND t.deleted_at IS NULL
       ORDER BY t.display_order ASC, t.id ASC LIMIT ?`,
      limit
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/blogs', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
    const offset = (page - 1) * limit;
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const tag = String(req.query.tag || '').trim();

    const where = [`b.status = 'published'`, `b.deleted_at IS NULL`];
    const params = [];
    if (search) {
      where.push(`(b.title LIKE ? OR b.excerpt LIKE ? OR b.content_html LIKE ?)`);
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category) {
      where.push(`c.slug = ?`);
      params.push(category);
    }
    if (tag) {
      where.push(`EXISTS (SELECT 1 FROM blog_tag_relations btr JOIN blog_tags tg ON tg.id = btr.tag_id WHERE btr.blog_id = b.id AND tg.slug = ?)`);
      params.push(tag);
    }

    const whereSql = where.join(' AND ');
    const total = (await queryGet(
      `SELECT COUNT(*) AS c FROM blogs b LEFT JOIN blog_categories c ON c.id = b.category_id WHERE ${whereSql}`,
      ...params
    )).c;

    const rows = await queryAll(
      `SELECT b.id, b.title, b.slug, b.legacy_slug, b.excerpt, b.author_name, b.publish_date, b.views_count,
              b.category_id, c.name AS category_name, c.slug AS category_slug,
              m.url AS featured_image_url, m.alt_text AS featured_image_alt
       FROM blogs b
       LEFT JOIN blog_categories c ON c.id = b.category_id
       LEFT JOIN media m ON m.id = b.featured_media_id
       WHERE ${whereSql}
       ORDER BY COALESCE(b.publish_date, b.created_at) DESC, b.id DESC
       LIMIT ? OFFSET ?`,
      ...params,
      limit,
      offset
    );

    const items = await Promise.all(
      rows.map(async (r) => ({
        ...r,
        tags: await queryAll(
          `SELECT tg.id, tg.name, tg.slug FROM blog_tags tg JOIN blog_tag_relations btr ON btr.tag_id = tg.id WHERE btr.blog_id = ?`,
          r.id
        ),
      }))
    );

    const categories = await queryAll(`SELECT id, name, slug FROM blog_categories ORDER BY name ASC`);
    const tags = await queryAll(`SELECT id, name, slug FROM blog_tags ORDER BY name ASC`);

    setPublicCache(res, 60, 300);
    res.json({
      success: true,
      data: { items, total, page, limit, totalPages: Math.ceil(total / limit) || 1, categories, tags },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/blogs/:slug', optionalAuth, async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').trim();
    const allowDraft = req.query.preview === '1' && Boolean(req.user);
    const statusFilter = allowDraft ? '' : `AND b.status = 'published'`;

    const post = await queryGet(
      `SELECT b.*, c.name AS category_name, c.slug AS category_slug,
              m.url AS featured_image_url, m.alt_text AS featured_image_alt,
              og.url AS og_image_url
       FROM blogs b
       LEFT JOIN blog_categories c ON c.id = b.category_id
       LEFT JOIN media m ON m.id = b.featured_media_id
       LEFT JOIN media og ON og.id = b.og_image_media_id
       WHERE (b.slug = ? OR b.legacy_slug = ?) AND b.deleted_at IS NULL ${statusFilter}`,
      slug,
      slug
    );
    if (!post) return res.status(404).json({ success: false, message: 'Blog article not found' });

    if (post.status === 'published') {
      await queryRun(`UPDATE blogs SET views_count = views_count + 1 WHERE id = ?`, post.id);
    }

    const tags = await queryAll(
      `SELECT tg.id, tg.name, tg.slug FROM blog_tags tg JOIN blog_tag_relations btr ON btr.tag_id = tg.id WHERE btr.blog_id = ?`,
      post.id
    );
    const related = await queryAll(
      `SELECT b.id, b.title, b.slug, b.excerpt, b.publish_date, m.url AS featured_image_url
       FROM blogs b LEFT JOIN media m ON m.id = b.featured_media_id
       WHERE b.status = 'published' AND b.deleted_at IS NULL AND b.id != ?
       ORDER BY COALESCE(b.publish_date, b.created_at) DESC LIMIT 3`,
      post.id
    );

    res.json({ success: true, data: { post: { ...post, tags }, related } });
  } catch (err) {
    next(err);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ success: true, data: { query: '', pages: [], services: [], experts: [], trainings: [], blogs: [] } });
    const like = `%${q}%`;

    const [pages, services, experts, trainings, blogs] = await Promise.all([
      queryAll(`SELECT id, title, slug, excerpt, seo_description FROM pages WHERE status = 'published' AND deleted_at IS NULL AND (title LIKE ? OR excerpt LIKE ? OR seo_description LIKE ?) LIMIT 10`, like, like, like),
      queryAll(`SELECT id, title, slug, short_description, category FROM services WHERE status = 'published' AND deleted_at IS NULL AND (title LIKE ? OR description LIKE ? OR features_json LIKE ?) LIMIT 10`, like, like, like),
      queryAll(`SELECT id, full_name, designation, location, expertise FROM experts WHERE status = 'published' AND deleted_at IS NULL AND (full_name LIKE ? OR designation LIKE ? OR biography LIKE ? OR expertise LIKE ?) LIMIT 10`, like, like, like, like),
      queryAll(`SELECT id, title, slug, description, schedule_text, location FROM trainings WHERE status = 'published' AND deleted_at IS NULL AND (title LIKE ? OR description LIKE ? OR location LIKE ?) LIMIT 10`, like, like, like),
      queryAll(`SELECT id, title, slug, excerpt, publish_date FROM blogs WHERE status = 'published' AND deleted_at IS NULL AND (title LIKE ? OR excerpt LIKE ? OR content_html LIKE ?) LIMIT 10`, like, like, like),
    ]);

    res.json({ success: true, data: { query: q, pages, services, experts, trainings, blogs } });
  } catch (err) {
    next(err);
  }
});

const contactSchema = z.object({
  full_name: z.string().min(2, 'Full name is required').max(120),
  email: z.string().email('Valid email address is required'),
  phone: z.string().max(40).optional().default(''),
  subject: z.string().max(180).optional().default('General Inquiry'),
  message: z.string().min(5, 'Please enter your message').max(5000),
  source_page: z.string().max(60).optional().default('contact'),
  website: z.string().max(0, 'Spam detected').optional().default(''),
});

router.post('/contact', publicFormRateLimiter, async (req, res, next) => {
  try {
    const data = contactSchema.parse(req.body);
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || '';
    const info = await queryRun(
      `INSERT INTO contact_submissions (full_name, email, phone, subject, message, source_page, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      data.full_name.trim(),
      data.email.trim().toLowerCase(),
      (data.phone || '').trim(),
      (data.subject || 'General Inquiry').trim(),
      data.message.trim(),
      data.source_page || 'contact',
      ip
    );
    res.status(201).json({
      success: true,
      message: 'Thank you for contacting Climantra! Our team will respond shortly.',
      data: { id: info.lastInsertRowid },
    });
  } catch (err) {
    next(err);
  }
});

const newsletterSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  source_page: z.string().max(60).optional().default('footer'),
  website: z.string().max(0).optional().default(''),
});

router.post('/newsletter', publicFormRateLimiter, async (req, res, next) => {
  try {
    const data = newsletterSchema.parse(req.body);
    const email = data.email.trim().toLowerCase();
    const existing = await queryGet(`SELECT id, status FROM newsletter_subscribers WHERE lower(email) = ?`, email);
    if (existing) {
      if (existing.status !== 'active') {
        await queryRun(`UPDATE newsletter_subscribers SET status = 'active', updated_at = datetime('now') WHERE id = ?`, existing.id);
      }
      return res.json({ success: true, message: 'You are subscribed to Climantra sustainability updates!', data: { id: existing.id, alreadySubscribed: true } });
    }
    const info = await queryRun(
      `INSERT INTO newsletter_subscribers (email, status, source_page) VALUES (?, 'active', ?)`,
      email,
      data.source_page || 'footer'
    );
    res.status(201).json({ success: true, message: 'Thank you for subscribing to Climantra updates!', data: { id: info.lastInsertRowid } });
  } catch (err) {
    next(err);
  }
});

export default router;
