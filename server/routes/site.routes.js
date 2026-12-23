import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { queryAll, queryGet, queryRun, runTransaction } from '../database/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requirePermission, requireRole } from '../middleware/rbac.js';
import { logActivity } from '../utils/activity.js';
import { toCsv } from '../utils/csv.js';
import { slugify } from '../utils/sanitize.js';

const router = express.Router();
router.use(requireAuth);

// ==================== GLOBAL WEBSITE SETTINGS ====================
router.get('/settings', requirePermission('dashboard:read'), (_req, res) => {
  const rows = queryAll(`SELECT setting_key, setting_group, value_json, updated_at FROM site_settings`);
  const settings = {};
  for (const r of rows) {
    try {
      settings[r.setting_key] = JSON.parse(r.value_json);
    } catch {
      settings[r.setting_key] = {};
    }
  }
  res.json({ success: true, data: settings });
});

router.put('/settings/:key', requirePermission('settings:write'), (req, res) => {
  const key = String(req.params.key || '').trim();
  if (!['branding', 'header', 'footer', 'contact', 'design'].includes(key)) {
    return res.status(400).json({ success: false, message: 'Invalid settings group key' });
  }
  const value = req.body && typeof req.body === 'object' ? req.body : {};
  queryRun(
    `INSERT INTO site_settings (setting_key, setting_group, value_json, updated_by, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(setting_key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = datetime('now')`,
    key,
    key,
    JSON.stringify(value),
    req.user.id
  );
  logActivity(req, { action: 'update', module: 'settings', summary: `Updated global settings "${key}"` });
  res.json({ success: true, data: value });
});

// ==================== MENUS & MENU ITEMS ====================
router.get('/menus', requirePermission('menus:write'), (_req, res) => {
  const menus = queryAll(`SELECT * FROM menus ORDER BY id ASC`);
  const data = menus.map((m) => ({
    ...m,
    items: queryAll(
      `SELECT * FROM menu_items WHERE menu_id = ? ORDER BY display_order ASC, id ASC`,
      m.id
    ).map((it) => ({ ...it, is_external: Boolean(it.is_external), is_visible: Boolean(it.is_visible) })),
  }));
  res.json({ success: true, data });
});

router.post('/menus', requirePermission('menus:write'), (req, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().min(1).max(120),
        slug: z.string().max(120).optional(),
        location: z.string().max(60).optional().default('custom'),
        description: z.string().max(300).optional().default(''),
      })
      .parse(req.body);
    const slug = slugify(body.slug || body.name);
    const info = queryRun(`INSERT INTO menus (name, slug, location, description) VALUES (?, ?, ?, ?)`, body.name.trim(), slug, body.location, body.description);
    const created = queryGet(`SELECT * FROM menus WHERE id = ?`, Number(info.lastInsertRowid));
    logActivity(req, { action: 'create', module: 'menus', entityId: created.id, summary: `Created menu "${created.name}"` });
    res.status(201).json({ success: true, data: { ...created, items: [] } });
  } catch (err) {
    next(err);
  }
});

router.delete('/menus/:id', requirePermission('menus:write'), (req, res) => {
  const id = Number(req.params.id);
  const menu = queryGet(`SELECT * FROM menus WHERE id = ?`, id);
  if (!menu) return res.status(404).json({ success: false, message: 'Menu not found' });
  queryRun(`DELETE FROM menus WHERE id = ?`, id);
  logActivity(req, { action: 'delete', module: 'menus', entityId: id, summary: `Deleted menu "${menu.name}"` });
  res.json({ success: true, message: 'Menu deleted' });
});

const menuItemSchema = z.object({
  parent_id: z.number().int().positive().nullable().optional(),
  label: z.string().min(1).max(120),
  url: z.string().min(1).max(400),
  target: z.enum(['_self', '_blank']).optional().default('_self'),
  is_external: z.boolean().optional().default(false),
  is_visible: z.boolean().optional().default(true),
  display_order: z.number().int().min(0).optional(),
});

router.post('/menus/:menuId/items', requirePermission('menus:write'), (req, res, next) => {
  try {
    const menuId = Number(req.params.menuId);
    const menu = queryGet(`SELECT * FROM menus WHERE id = ?`, menuId);
    if (!menu) return res.status(404).json({ success: false, message: 'Menu not found' });
    const d = menuItemSchema.parse(req.body);
    const maxOrder = queryGet(`SELECT COALESCE(MAX(display_order), 0) AS m FROM menu_items WHERE menu_id = ?`, menuId).m;
    const isExt = d.is_external || /^https?:\/\//i.test(d.url);
    const info = queryRun(
      `INSERT INTO menu_items (menu_id, parent_id, label, url, target, is_external, is_visible, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      menuId,
      d.parent_id ?? null,
      d.label.trim(),
      d.url.trim(),
      isExt ? '_blank' : d.target,
      isExt ? 1 : 0,
      d.is_visible ? 1 : 0,
      d.display_order ?? maxOrder + 1
    );
    const created = queryGet(`SELECT * FROM menu_items WHERE id = ?`, Number(info.lastInsertRowid));
    logActivity(req, { action: 'create', module: 'menus', entityId: created.id, summary: `Added menu item "${created.label}" to "${menu.name}"` });
    res.status(201).json({ success: true, data: { ...created, is_external: Boolean(created.is_external), is_visible: Boolean(created.is_visible) } });
  } catch (err) {
    next(err);
  }
});

router.put('/menu-items/:id', requirePermission('menus:write'), (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = queryGet(`SELECT * FROM menu_items WHERE id = ?`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Menu item not found' });
    const d = menuItemSchema.partial().parse(req.body);
    const nextUrl = d.url?.trim() ?? cur.url;
    const isExt = d.is_external !== undefined ? d.is_external : /^https?:\/\//i.test(nextUrl);
    queryRun(
      `UPDATE menu_items SET parent_id=?, label=?, url=?, target=?, is_external=?, is_visible=?, display_order=?, updated_at=datetime('now') WHERE id=?`,
      d.parent_id === undefined ? cur.parent_id : d.parent_id,
      d.label?.trim() ?? cur.label,
      nextUrl,
      d.target ?? cur.target,
      isExt ? 1 : 0,
      d.is_visible === undefined ? cur.is_visible : d.is_visible ? 1 : 0,
      d.display_order ?? cur.display_order,
      id
    );
    const updated = queryGet(`SELECT * FROM menu_items WHERE id = ?`, id);
    logActivity(req, { action: 'update', module: 'menus', entityId: id, summary: `Updated menu item "${updated.label}"` });
    res.json({ success: true, data: { ...updated, is_external: Boolean(updated.is_external), is_visible: Boolean(updated.is_visible) } });
  } catch (err) {
    next(err);
  }
});

router.put('/menus/:menuId/reorder', requirePermission('menus:write'), (req, res) => {
  const menuId = Number(req.params.menuId);
  const orderedIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds.map(Number) : [];
  runTransaction((db) => {
    orderedIds.forEach((itemId, idx) => {
      db.prepare(`UPDATE menu_items SET display_order = ?, updated_at = datetime('now') WHERE id = ? AND menu_id = ?`).run(idx + 1, itemId, menuId);
    });
  });
  logActivity(req, { action: 'reorder', module: 'menus', entityId: menuId, summary: `Reordered items in menu #${menuId}` });
  const items = queryAll(`SELECT * FROM menu_items WHERE menu_id = ? ORDER BY display_order ASC, id ASC`, menuId);
  res.json({ success: true, data: items });
});

router.delete('/menu-items/:id', requirePermission('menus:write'), (req, res) => {
  const id = Number(req.params.id);
  const cur = queryGet(`SELECT * FROM menu_items WHERE id = ?`, id);
  if (!cur) return res.status(404).json({ success: false, message: 'Menu item not found' });
  queryRun(`DELETE FROM menu_items WHERE id = ?`, id);
  logActivity(req, { action: 'delete', module: 'menus', entityId: id, summary: `Deleted menu item "${cur.label}"` });
  res.json({ success: true, message: 'Menu item deleted' });
});

// ==================== CONTACT INQUIRIES ====================
router.get('/contacts', requirePermission('contacts:read'), (req, res) => {
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '').trim();
  const where = [`deleted_at IS NULL`];
  const params = [];
  if (search) {
    where.push(`(full_name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (status === 'read') where.push(`is_read = 1`);
  if (status === 'unread') where.push(`is_read = 0`);

  const rows = queryAll(
    `SELECT * FROM contact_submissions WHERE ${where.join(' AND ')} ORDER BY id DESC`,
    ...params
  ).map((r) => ({ ...r, is_read: Boolean(r.is_read) }));
  res.json({ success: true, data: rows });
});

router.get('/contacts/export', requirePermission('contacts:read'), (_req, res) => {
  const rows = queryAll(`SELECT * FROM contact_submissions WHERE deleted_at IS NULL ORDER BY id DESC`);
  const csv = toCsv(rows, [
    { label: 'ID', key: 'id' },
    { label: 'Full Name', key: 'full_name' },
    { label: 'Email', key: 'email' },
    { label: 'Phone', key: 'phone' },
    { label: 'Subject', key: 'subject' },
    { label: 'Message', key: 'message' },
    { label: 'Source Page', key: 'source_page' },
    { label: 'Status', get: (r) => (r.is_read ? 'Read' : 'Unread') },
    { label: 'Submitted At', key: 'created_at' },
  ]);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="climantra-contact-inquiries.csv"');
  res.send(csv);
});

router.patch('/contacts/:id/read', requirePermission('contacts:write'), (req, res) => {
  const id = Number(req.params.id);
  const isRead = req.body?.is_read ? 1 : 0;
  const cur = queryGet(`SELECT * FROM contact_submissions WHERE id = ? AND deleted_at IS NULL`, id);
  if (!cur) return res.status(404).json({ success: false, message: 'Submission not found' });
  queryRun(`UPDATE contact_submissions SET is_read = ? WHERE id = ?`, isRead, id);
  logActivity(req, { action: 'update', module: 'contacts', entityId: id, summary: `Marked inquiry #${id} as ${isRead ? 'read' : 'unread'}` });
  res.json({ success: true, data: { ...cur, is_read: Boolean(isRead) } });
});

router.delete('/contacts/:id', requirePermission('contacts:write'), (req, res) => {
  const id = Number(req.params.id);
  const cur = queryGet(`SELECT * FROM contact_submissions WHERE id = ? AND deleted_at IS NULL`, id);
  if (!cur) return res.status(404).json({ success: false, message: 'Submission not found' });
  queryRun(`UPDATE contact_submissions SET deleted_at = datetime('now') WHERE id = ?`, id);
  logActivity(req, { action: 'delete', module: 'contacts', entityId: id, summary: `Deleted contact inquiry from "${cur.email}"` });
  res.json({ success: true, message: 'Submission deleted' });
});

// ==================== NEWSLETTER SUBSCRIBERS ====================
router.get('/newsletter', requirePermission('newsletter:read'), (req, res) => {
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '').trim();
  const where = ['1=1'];
  const params = [];
  if (search) {
    where.push(`email LIKE ?`);
    params.push(`%${search}%`);
  }
  if (status) {
    where.push(`status = ?`);
    params.push(status);
  }
  const rows = queryAll(`SELECT * FROM newsletter_subscribers WHERE ${where.join(' AND ')} ORDER BY id DESC`, ...params);
  res.json({ success: true, data: rows });
});

router.get('/newsletter/export', requirePermission('newsletter:read'), (_req, res) => {
  const rows = queryAll(`SELECT * FROM newsletter_subscribers ORDER BY id DESC`);
  const csv = toCsv(rows, [
    { label: 'ID', key: 'id' },
    { label: 'Email', key: 'email' },
    { label: 'Status', key: 'status' },
    { label: 'Source', key: 'source_page' },
    { label: 'Subscribed At', key: 'subscribed_at' },
  ]);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="climantra-newsletter-subscribers.csv"');
  res.send(csv);
});

router.delete('/newsletter/:id', requirePermission('newsletter:write'), (req, res) => {
  const id = Number(req.params.id);
  const cur = queryGet(`SELECT * FROM newsletter_subscribers WHERE id = ?`, id);
  if (!cur) return res.status(404).json({ success: false, message: 'Subscriber not found' });
  queryRun(`DELETE FROM newsletter_subscribers WHERE id = ?`, id);
  logActivity(req, { action: 'delete', module: 'newsletter', entityId: id, summary: `Removed subscriber "${cur.email}"` });
  res.json({ success: true, message: 'Subscriber removed' });
});

// ==================== SEO MANAGER ====================
router.get('/seo', requirePermission('seo:write'), (_req, res) => {
  const pages = queryAll(
    `SELECT p.id, p.title, p.slug, p.status, p.seo_title, p.seo_description, p.seo_keywords,
            p.canonical_url, p.og_title, p.og_description, p.og_image_media_id, p.robots,
            m.url AS og_image_url
     FROM pages p LEFT JOIN media m ON m.id = p.og_image_media_id
     WHERE p.deleted_at IS NULL ORDER BY p.is_homepage DESC, p.title ASC`
  );
  const blogs = queryAll(
    `SELECT b.id, b.title, b.slug, b.status, b.meta_title AS seo_title, b.meta_description AS seo_description,
            b.meta_keywords AS seo_keywords, b.canonical_url, b.og_title, b.og_description, b.og_image_media_id, b.robots,
            m.url AS og_image_url
     FROM blogs b LEFT JOIN media m ON m.id = b.og_image_media_id
     WHERE b.deleted_at IS NULL ORDER BY b.id DESC`
  );
  res.json({ success: true, data: { pages, blogs } });
});

router.put('/seo/:entityType/:id', requirePermission('seo:write'), (req, res) => {
  const { entityType } = req.params;
  const id = Number(req.params.id);
  const b = req.body || {};
  if (entityType === 'page') {
    queryRun(
      `UPDATE pages SET seo_title=?, seo_description=?, seo_keywords=?, canonical_url=?, og_title=?, og_description=?, og_image_media_id=?, robots=?, updated_at=datetime('now') WHERE id=?`,
      b.seo_title || '',
      b.seo_description || '',
      b.seo_keywords || '',
      b.canonical_url || '',
      b.og_title || '',
      b.og_description || '',
      b.og_image_media_id ?? null,
      b.robots || 'index, follow',
      id
    );
    logActivity(req, { action: 'update', module: 'seo', entityId: id, summary: `Updated SEO metadata for page #${id}` });
    return res.json({ success: true, message: 'Page SEO updated' });
  }
  if (entityType === 'blog') {
    queryRun(
      `UPDATE blogs SET meta_title=?, meta_description=?, meta_keywords=?, canonical_url=?, og_title=?, og_description=?, og_image_media_id=?, robots=?, updated_at=datetime('now') WHERE id=?`,
      b.seo_title || '',
      b.seo_description || '',
      b.seo_keywords || '',
      b.canonical_url || '',
      b.og_title || '',
      b.og_description || '',
      b.og_image_media_id ?? null,
      b.robots || 'index, follow',
      id
    );
    logActivity(req, { action: 'update', module: 'seo', entityId: id, summary: `Updated SEO metadata for blog #${id}` });
    return res.json({ success: true, message: 'Blog SEO updated' });
  }
  return res.status(400).json({ success: false, message: 'Invalid entityType (must be page or blog)' });
});

// ==================== ADMIN USERS & ROLES (SUPER_ADMIN ONLY) ====================
router.get('/roles', requireRole('SUPER_ADMIN'), (_req, res) => {
  res.json({ success: true, data: queryAll(`SELECT * FROM roles ORDER BY id ASC`) });
});

router.get('/users', requireRole('SUPER_ADMIN'), (_req, res) => {
  const users = queryAll(
    `SELECT id, name, email, status, last_login_at, created_at FROM admins WHERE deleted_at IS NULL ORDER BY id ASC`
  ).map((u) => ({
    ...u,
    roles: queryAll(
      `SELECT r.id, r.name FROM roles r JOIN admin_role_relations arr ON arr.role_id = r.id WHERE arr.admin_id = ?`,
      u.id
    ),
  }));
  res.json({ success: true, data: users });
});

const createUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8),
  role_name: z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR']),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

router.post('/users', requireRole('SUPER_ADMIN'), async (req, res, next) => {
  try {
    const d = createUserSchema.parse(req.body);
    const email = d.email.trim().toLowerCase();
    const exists = queryGet(`SELECT id FROM admins WHERE lower(email) = ?`, email);
    if (exists) return res.status(409).json({ success: false, message: 'An admin with this email already exists' });
    const role = queryGet(`SELECT id FROM roles WHERE name = ?`, d.role_name);
    if (!role) return res.status(400).json({ success: false, message: 'Role not found' });

    const hash = await bcrypt.hash(d.password, 12);
    const newId = runTransaction((db) => {
      const info = db
        .prepare(`INSERT INTO admins (name, email, password_hash, status) VALUES (?, ?, ?, ?)`)
        .run(d.name.trim(), email, hash, d.status);
      const id = Number(info.lastInsertRowid);
      db.prepare(`INSERT INTO admin_role_relations (admin_id, role_id) VALUES (?, ?)`).run(id, role.id);
      return id;
    });
    logActivity(req, { action: 'create', module: 'users', entityId: newId, summary: `Created admin user "${email}" (${d.role_name})` });
    res.status(201).json({ success: true, data: { id: newId, name: d.name.trim(), email, status: d.status, role: d.role_name } });
  } catch (err) {
    next(err);
  }
});

router.put('/users/:id', requireRole('SUPER_ADMIN'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = queryGet(`SELECT * FROM admins WHERE id = ? AND deleted_at IS NULL`, id);
    if (!cur) return res.status(404).json({ success: false, message: 'Admin user not found' });

    const d = z
      .object({
        name: z.string().min(2).max(120).optional(),
        status: z.enum(['active', 'inactive']).optional(),
        role_name: z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR']).optional(),
        password: z.string().min(8).optional(),
      })
      .parse(req.body);

    const newHash = d.password ? await bcrypt.hash(d.password, 12) : cur.password_hash;

    runTransaction((db) => {
      db.prepare(`UPDATE admins SET name=?, status=?, password_hash=?, updated_at=datetime('now') WHERE id=?`).run(
        d.name?.trim() ?? cur.name,
        d.status ?? cur.status,
        newHash,
        id
      );
      if (d.role_name) {
        const role = db.prepare(`SELECT id FROM roles WHERE name = ?`).get(d.role_name);
        if (role) {
          db.prepare(`DELETE FROM admin_role_relations WHERE admin_id = ?`).run(id);
          db.prepare(`INSERT INTO admin_role_relations (admin_id, role_id) VALUES (?, ?)`).run(id, role.id);
        }
      }
    });

    logActivity(req, { action: 'update', module: 'users', entityId: id, summary: `Updated admin user "${cur.email}"` });
    res.json({ success: true, message: 'Admin user updated' });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', requireRole('SUPER_ADMIN'), (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own active account' });
  }
  const cur = queryGet(`SELECT * FROM admins WHERE id = ? AND deleted_at IS NULL`, id);
  if (!cur) return res.status(404).json({ success: false, message: 'Admin user not found' });
  queryRun(`UPDATE admins SET deleted_at = datetime('now'), status = 'inactive' WHERE id = ?`, id);
  logActivity(req, { action: 'delete', module: 'users', entityId: id, summary: `Deactivated admin user "${cur.email}"` });
  res.json({ success: true, message: 'Admin user deleted' });
});

// ==================== ACTIVITY LOGS ====================
router.get('/activity-logs', requirePermission('logs:read'), (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 30)));
  const offset = (page - 1) * limit;
  const moduleFilter = String(req.query.module || '').trim();
  const search = String(req.query.search || '').trim();

  const where = ['1=1'];
  const params = [];
  if (moduleFilter && moduleFilter !== 'all') {
    where.push(`module = ?`);
    params.push(moduleFilter);
  }
  if (search) {
    where.push(`(summary LIKE ? OR admin_email LIKE ? OR action LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const whereSql = where.join(' AND ');
  const total = queryGet(`SELECT COUNT(*) AS c FROM activity_logs WHERE ${whereSql}`, ...params).c;
  const items = queryAll(
    `SELECT * FROM activity_logs WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    ...params,
    limit,
    offset
  );
  res.json({ success: true, data: { items, total, page, limit, totalPages: Math.ceil(total / limit) || 1 } });
});

export default router;
