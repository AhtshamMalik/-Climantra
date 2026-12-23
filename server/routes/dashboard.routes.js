import express from 'express';
import { queryAll, queryGet } from '../database/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';

const router = express.Router();
router.use(requireAuth, requirePermission('dashboard:read'));

router.get('/stats', async (_req, res, next) => {
  try {
    const c = async (sql) => (await queryGet(sql)).c;
    const [
      totalPages, publishedPages, draftPages, totalServices, pubServices, draftServices,
      totalExperts, pubExperts, draftExperts, totalVolunteers, totalTrainings, pubTrainings, draftTrainings,
      totalBlogs, publishedBlogs, draftBlogs, totalMedia, totalTestimonials,
      totalInquiries, unreadInquiries, totalSubscribers,
    ] = await Promise.all([
      c(`SELECT COUNT(*) AS c FROM pages WHERE deleted_at IS NULL`),
      c(`SELECT COUNT(*) AS c FROM pages WHERE deleted_at IS NULL AND status = 'published'`),
      c(`SELECT COUNT(*) AS c FROM pages WHERE deleted_at IS NULL AND status = 'draft'`),
      c(`SELECT COUNT(*) AS c FROM services WHERE deleted_at IS NULL`),
      c(`SELECT COUNT(*) AS c FROM services WHERE deleted_at IS NULL AND status = 'published'`),
      c(`SELECT COUNT(*) AS c FROM services WHERE deleted_at IS NULL AND status = 'draft'`),
      c(`SELECT COUNT(*) AS c FROM experts WHERE deleted_at IS NULL`),
      c(`SELECT COUNT(*) AS c FROM experts WHERE deleted_at IS NULL AND status = 'published'`),
      c(`SELECT COUNT(*) AS c FROM experts WHERE deleted_at IS NULL AND status = 'draft'`),
      c(`SELECT COUNT(*) AS c FROM volunteers WHERE deleted_at IS NULL`),
      c(`SELECT COUNT(*) AS c FROM trainings WHERE deleted_at IS NULL`),
      c(`SELECT COUNT(*) AS c FROM trainings WHERE deleted_at IS NULL AND status = 'published'`),
      c(`SELECT COUNT(*) AS c FROM trainings WHERE deleted_at IS NULL AND status = 'draft'`),
      c(`SELECT COUNT(*) AS c FROM blogs WHERE deleted_at IS NULL`),
      c(`SELECT COUNT(*) AS c FROM blogs WHERE deleted_at IS NULL AND status = 'published'`),
      c(`SELECT COUNT(*) AS c FROM blogs WHERE deleted_at IS NULL AND status = 'draft'`),
      c(`SELECT COUNT(*) AS c FROM media WHERE deleted_at IS NULL`),
      c(`SELECT COUNT(*) AS c FROM testimonials WHERE deleted_at IS NULL`),
      c(`SELECT COUNT(*) AS c FROM contact_submissions WHERE deleted_at IS NULL`),
      c(`SELECT COUNT(*) AS c FROM contact_submissions WHERE deleted_at IS NULL AND is_read = 0`),
      c(`SELECT COUNT(*) AS c FROM newsletter_subscribers WHERE status = 'active'`),
    ]);

    const publishedVsDraft = [
      { name: 'Pages', published: publishedPages, draft: draftPages },
      { name: 'Services', published: pubServices, draft: draftServices },
      { name: 'Experts', published: pubExperts, draft: draftExperts },
      { name: 'Trainings', published: pubTrainings, draft: draftTrainings },
      { name: 'Blogs', published: publishedBlogs, draft: draftBlogs },
    ];

    const contentDistribution = [
      { name: 'Pages', count: totalPages },
      { name: 'Services', count: totalServices },
      { name: 'Experts', count: totalExperts },
      { name: 'Volunteers', count: totalVolunteers },
      { name: 'Trainings', count: totalTrainings },
      { name: 'Blogs', count: totalBlogs },
      { name: 'Testimonials', count: totalTestimonials },
    ];

    const [monthlyBlogs, monthlyInquiries, contentGrowth, recentActivity, latestInquiries, recentlyEdited] = await Promise.all([
      queryAll(`SELECT substr(COALESCE(publish_date, created_at), 1, 7) AS month, COUNT(*) AS count FROM blogs WHERE deleted_at IS NULL GROUP BY month ORDER BY month ASC`),
      queryAll(`SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS count FROM contact_submissions WHERE deleted_at IS NULL GROUP BY month ORDER BY month ASC`),
      queryAll(`SELECT month, SUM(items) AS items FROM (
        SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS items FROM pages WHERE deleted_at IS NULL GROUP BY month
        UNION ALL SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS items FROM blogs WHERE deleted_at IS NULL GROUP BY month
        UNION ALL SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS items FROM services WHERE deleted_at IS NULL GROUP BY month
        UNION ALL SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS items FROM experts WHERE deleted_at IS NULL GROUP BY month
        UNION ALL SELECT substr(uploaded_at, 1, 7) AS month, COUNT(*) AS items FROM media WHERE deleted_at IS NULL GROUP BY month
      ) GROUP BY month ORDER BY month ASC`),
      queryAll(`SELECT id, admin_email, action, module, entity_id, summary, created_at FROM activity_logs ORDER BY id DESC LIMIT 12`),
      queryAll(`SELECT id, full_name, email, subject, is_read, source_page, created_at FROM contact_submissions WHERE deleted_at IS NULL ORDER BY id DESC LIMIT 6`),
      queryAll(`SELECT 'page' AS type, id, title, slug, status, updated_at FROM pages WHERE deleted_at IS NULL
        UNION ALL SELECT 'blog' AS type, id, title, slug, status, updated_at FROM blogs WHERE deleted_at IS NULL
        UNION ALL SELECT 'service' AS type, id, title, slug, status, updated_at FROM services WHERE deleted_at IS NULL
        ORDER BY updated_at DESC LIMIT 8`),
    ]);

    res.json({
      success: true,
      data: {
        kpis: { totalPages, publishedPages, draftPages, totalServices, totalExperts, totalVolunteers, totalTrainings, totalBlogs, totalMedia, totalTestimonials, totalInquiries, unreadInquiries, totalSubscribers },
        charts: { publishedVsDraft, contentDistribution, monthlyBlogs, monthlyInquiries, contentGrowth },
        recentActivity,
        latestInquiries,
        recentlyEdited,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
