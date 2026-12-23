import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { queryAll, queryGet, closeDb } from '../server/database/connection.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const outPath = path.join(ROOT, 'client', 'src', 'data', 'initialSnapshot.json');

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

async function run() {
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

  const page = await queryGet(
    `SELECT p.*, m.url AS og_image_url
     FROM pages p LEFT JOIN media m ON m.id = p.og_image_media_id
     WHERE (p.slug = 'home' OR p.is_homepage = 1) AND p.deleted_at IS NULL AND p.status = 'published'
     ORDER BY p.is_homepage DESC LIMIT 1`
  );

  const sections = page
    ? (await queryAll(`SELECT id, page_id, section_type, section_key, title, subtitle, description, config_json, is_visible, display_order FROM page_sections WHERE page_id = ? AND is_visible = 1 ORDER BY display_order ASC, id ASC`, page.id)).map(({ config_json, ...s }) => ({
        ...s,
        config: safeJson(config_json, {}),
        is_visible: Boolean(s.is_visible),
      }))
    : [];

  const [services, experts, trainings, testimonials, blogRows] = await Promise.all([
    queryAll(
      `SELECT s.*, m.url AS featured_image_url, m.alt_text AS featured_image_alt
       FROM services s LEFT JOIN media m ON m.id = s.featured_media_id
       WHERE s.status = 'published' AND s.deleted_at IS NULL
       ORDER BY s.display_order ASC, s.id ASC LIMIT 6`
    ),
    queryAll(
      `SELECT e.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
       FROM experts e LEFT JOIN media m ON m.id = e.profile_media_id
       WHERE e.status = 'published' AND e.deleted_at IS NULL AND e.is_featured = 1
       ORDER BY e.display_order ASC, e.id ASC LIMIT 8`
    ),
    queryAll(
      `SELECT t.*, m.url AS featured_image_url, m.alt_text AS featured_image_alt,
              b.url AS brochure_url, b.original_filename AS brochure_filename
       FROM trainings t
       LEFT JOIN media m ON m.id = t.featured_media_id
       LEFT JOIN media b ON b.id = t.brochure_media_id
       WHERE t.status = 'published' AND t.deleted_at IS NULL
       ORDER BY t.display_order ASC, t.id ASC LIMIT 6`
    ),
    queryAll(
      `SELECT t.*, m.url AS profile_image_url, m.alt_text AS profile_image_alt
       FROM testimonials t LEFT JOIN media m ON m.id = t.profile_media_id
       WHERE t.status = 'published' AND t.deleted_at IS NULL
       ORDER BY t.display_order ASC, t.id ASC LIMIT 6`
    ),
    queryAll(
      `SELECT b.id, b.title, b.slug, b.legacy_slug, b.excerpt, b.author_name, b.publish_date, b.views_count,
              b.category_id, c.name AS category_name, c.slug AS category_slug,
              m.url AS featured_image_url, m.alt_text AS featured_image_alt
       FROM blogs b
       LEFT JOIN blog_categories c ON c.id = b.category_id
       LEFT JOIN media m ON m.id = b.featured_media_id
       WHERE b.status = 'published' AND b.deleted_at IS NULL
       ORDER BY COALESCE(b.publish_date, b.created_at) DESC, b.id DESC
       LIMIT 3`
    ),
  ]);

  const snapshot = {
    bootstrap: { settings, menus },
    home: {
      page,
      sections,
      collections: {
        services: services.map(({ features_json, ...r }) => ({ ...r, features: safeJson(features_json, []) })),
        experts: experts.map(({ social_links_json, ...r }) => ({ ...r, social_links: safeJson(social_links_json, {}) })),
        trainings,
        testimonials,
        blogs: { items: blogRows, categories: [], tags: [], total: blogRows.length, page: 1, limit: 3, totalPages: 1 },
      },
    },
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(snapshot) + '\n', 'utf8');
  console.log(`Exported initialSnapshot.json (${(Buffer.byteLength(JSON.stringify(snapshot)) / 1024).toFixed(1)} KiB)`);
  closeDb();
}

run().catch((err) => {
  console.error('Snapshot export error:', err);
  process.exit(1);
});
