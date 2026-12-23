import { queryAll, queryGet } from '../database/connection.js';

export async function findMediaReferences(mediaId) {
  const id = Number(mediaId);
  const media = await queryGet(`SELECT id, url, stored_filename FROM media WHERE id = ?`, id);
  if (!media) return { totalRefs: 0, publishedRefs: 0, references: [] };

  const references = [];

  const fkChecks = [
    { table: 'pages', col: 'og_image_media_id', labelCol: 'title', statusCol: 'status', module: 'Pages (OG Image)' },
    { table: 'services', col: 'featured_media_id', labelCol: 'title', statusCol: 'status', module: 'Services' },
    { table: 'experts', col: 'profile_media_id', labelCol: 'full_name', statusCol: 'status', module: 'Experts' },
    { table: 'volunteers', col: 'profile_media_id', labelCol: 'name', statusCol: 'status', module: 'Volunteers' },
    { table: 'trainings', col: 'featured_media_id', labelCol: 'title', statusCol: 'status', module: 'Trainings (Featured)' },
    { table: 'trainings', col: 'brochure_media_id', labelCol: 'title', statusCol: 'status', module: 'Trainings (Brochure)' },
    { table: 'blogs', col: 'featured_media_id', labelCol: 'title', statusCol: 'status', module: 'Blogs (Featured)' },
    { table: 'blogs', col: 'og_image_media_id', labelCol: 'title', statusCol: 'status', module: 'Blogs (OG Image)' },
    { table: 'testimonials', col: 'profile_media_id', labelCol: 'client_name', statusCol: 'status', module: 'Testimonials' },
  ];

  for (const check of fkChecks) {
    const rows = await queryAll(
      `SELECT id, ${check.labelCol} AS label, ${check.statusCol} AS status
       FROM ${check.table}
       WHERE ${check.col} = ? AND deleted_at IS NULL`,
      id
    );
    for (const r of rows) {
      references.push({
        module: check.module,
        entityId: r.id,
        label: r.label,
        published: r.status === 'published',
      });
    }
  }

  const sections = await queryAll(
    `SELECT ps.id, ps.section_type, ps.title, ps.config_json, p.id AS page_id, p.title AS page_title, p.status AS page_status
     FROM page_sections ps
     JOIN pages p ON p.id = ps.page_id
     WHERE p.deleted_at IS NULL`
  );
  const idPattern = new RegExp(`"(?:[a-zA-Z0-9_]*media_id|[a-zA-Z0-9_]*MediaId|mediaId)"\\s*:\\s*${id}(?:\\b|[^0-9])`);
  for (const s of sections) {
    const cfg = s.config_json || '';
    if (idPattern.test(cfg) || (media.url && cfg.includes(media.url))) {
      references.push({
        module: 'Page Section',
        entityId: s.id,
        label: `${s.page_title} → ${s.title || s.section_type}`,
        published: s.page_status === 'published',
      });
    }
  }

  const settings = await queryAll(`SELECT setting_key, setting_group, value_json FROM site_settings`);
  for (const st of settings) {
    const val = st.value_json || '';
    if (idPattern.test(val) || (media.url && val.includes(media.url))) {
      references.push({
        module: 'Global Settings',
        entityId: st.setting_key,
        label: `${st.setting_group}.${st.setting_key}`,
        published: true,
      });
    }
  }

  return {
    totalRefs: references.length,
    publishedRefs: references.filter((r) => r.published).length,
    references,
  };
}

export async function propagateMediaUrlChange(tx, oldUrl, newUrl) {
  if (!oldUrl || !newUrl || oldUrl === newUrl) return;
  const sections = await tx.all(`SELECT id, config_json FROM page_sections WHERE config_json LIKE ?`, `%${oldUrl}%`);
  for (const s of sections) {
    const updated = s.config_json.split(oldUrl).join(newUrl);
    await tx.run(`UPDATE page_sections SET config_json = ?, updated_at = datetime('now') WHERE id = ?`, updated, s.id);
  }
  const settings = await tx.all(`SELECT id, value_json FROM site_settings WHERE value_json LIKE ?`, `%${oldUrl}%`);
  for (const st of settings) {
    const updated = st.value_json.split(oldUrl).join(newUrl);
    await tx.run(`UPDATE site_settings SET value_json = ?, updated_at = datetime('now') WHERE id = ?`, updated, st.id);
  }
}
