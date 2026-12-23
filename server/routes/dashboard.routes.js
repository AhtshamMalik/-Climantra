import express from 'express';
import { queryAll, queryGet } from '../database/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';

const router = express.Router();

router.use(requireAuth, requirePermission('dashboard:read'));

router.get('/stats', (_req, res) => {
  const totalPages = queryGet(`SELECT COUNT(*) AS c FROM pages WHERE deleted_at IS NULL`).c;
  const publishedPages = queryGet(`SELECT COUNT(*) AS c FROM pages WHERE deleted_at IS NULL AND status = 'published'`).c;
  const draftPages = queryGet(`SELECT COUNT(*) AS c FROM pages WHERE deleted_at IS NULL AND status = 'draft'`).c;
  const totalServices = queryGet(`SELECT COUNT(*) AS c FROM services WHERE deleted_at IS NULL`).c;
  const totalExperts = queryGet(`SELECT COUNT(*) AS c FROM experts WHERE deleted_at IS NULL`).c;
  const totalVolunteers = queryGet(`SELECT COUNT(*) AS c FROM volunteers WHERE deleted_at IS NULL`).c;
  const totalTrainings = queryGet(`SELECT COUNT(*) AS c FROM trainings WHERE deleted_at IS NULL`).c;
  const totalBlogs = queryGet(`SELECT COUNT(*) AS c FROM blogs WHERE deleted_at IS NULL`).c;
  const publishedBlogs = queryGet(`SELECT COUNT(*) AS c FROM blogs WHERE deleted_at IS NULL AND status = 'published'`).c;
  const draftBlogs = queryGet(`SELECT COUNT(*) AS c FROM blogs WHERE deleted_at IS NULL AND status = 'draft'`).c;
  const totalMedia = queryGet(`SELECT COUNT(*) AS c FROM media WHERE deleted_at IS NULL`).c;
  const totalTestimonials = queryGet(`SELECT COUNT(*) AS c FROM testimonials WHERE deleted_at IS NULL`).c;
  const totalInquiries = queryGet(`SELECT COUNT(*) AS c FROM contact_submissions WHERE deleted_at IS NULL`).c;
  const unreadInquiries = queryGet(`SELECT COUNT(*) AS c FROM contact_submissions WHERE deleted_at IS NULL AND is_read = 0`).c;
  const totalSubscribers = queryGet(`SELECT COUNT(*) AS c FROM newsletter_subscribers WHERE status = 'active'`).c;

  // Chart 1: Published vs Draft across CMS modules
  const publishedVsDraft = [
    { name: 'Pages', published: publishedPages, draft: draftPages },
    {
      name: 'Services',
      published: queryGet(`SELECT COUNT(*) AS c FROM services WHERE deleted_at IS NULL AND status = 'published'`).c,
      draft: queryGet(`SELECT COUNT(*) AS c FROM services WHERE deleted_at IS NULL AND status = 'draft'`).c,
    },
    {
      name: 'Experts',
      published: queryGet(`SELECT COUNT(*) AS c FROM experts WHERE deleted_at IS NULL AND status = 'published'`).c,
      draft: queryGet(`SELECT COUNT(*) AS c FROM experts WHERE deleted_at IS NULL AND status = 'draft'`).c,
    },
    {
      name: 'Trainings',
      published: queryGet(`SELECT COUNT(*) AS c FROM trainings WHERE deleted_at IS NULL AND status = 'published'`).c,
      draft: queryGet(`SELECT COUNT(*) AS c FROM trainings WHERE deleted_at IS NULL AND status = 'draft'`).c,
    },
    { name: 'Blogs', published: publishedBlogs, draft: draftBlogs },
  ];

  // Chart 2: Content Category / Module Distribution (real SQLite totals)
  const contentDistribution = [
    { name: 'Pages', count: totalPages },
    { name: 'Services', count: totalServices },
    { name: 'Experts', count: totalExperts },
    { name: 'Volunteers', count: totalVolunteers },
    { name: 'Trainings', count: totalTrainings },
    { name: 'Blogs', count: totalBlogs },
    { name: 'Testimonials', count: totalTestimonials },
  ];

  // Chart 3: Monthly Blog Publishing (real rows grouped by YYYY-MM)
  const monthlyBlogs = queryAll(
    `SELECT substr(COALESCE(publish_date, created_at), 1, 7) AS month, COUNT(*) AS count
     FROM blogs WHERE deleted_at IS NULL
     GROUP BY month ORDER BY month ASC`
  );

  // Chart 4: Contact Inquiries by Month (real rows grouped by YYYY-MM)
  const monthlyInquiries = queryAll(
    `SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS count
     FROM contact_submissions WHERE deleted_at IS NULL
     GROUP BY month ORDER BY month ASC`
  );

  // Chart 5: Content Growth by Month (real combined created_at across pages, blogs, services, experts, media)
  const contentGrowth = queryAll(
    `SELECT month, SUM(items) AS items FROM (
       SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS items FROM pages WHERE deleted_at IS NULL GROUP BY month
       UNION ALL
       SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS items FROM blogs WHERE deleted_at IS NULL GROUP BY month
       UNION ALL
       SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS items FROM services WHERE deleted_at IS NULL GROUP BY month
       UNION ALL
       SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS items FROM experts WHERE deleted_at IS NULL GROUP BY month
       UNION ALL
       SELECT substr(uploaded_at, 1, 7) AS month, COUNT(*) AS items FROM media WHERE deleted_at IS NULL GROUP BY month
     ) GROUP BY month ORDER BY month ASC`
  );

  const recentActivity = queryAll(
    `SELECT id, admin_email, action, module, entity_id, summary, created_at
     FROM activity_logs ORDER BY id DESC LIMIT 12`
  );

  const latestInquiries = queryAll(
    `SELECT id, full_name, email, subject, is_read, source_page, created_at
     FROM contact_submissions WHERE deleted_at IS NULL ORDER BY id DESC LIMIT 6`
  );

  const recentlyEdited = queryAll(
    `SELECT 'page' AS type, id, title, slug, status, updated_at FROM pages WHERE deleted_at IS NULL
     UNION ALL
     SELECT 'blog' AS type, id, title, slug, status, updated_at FROM blogs WHERE deleted_at IS NULL
     UNION ALL
     SELECT 'service' AS type, id, title, slug, status, updated_at FROM services WHERE deleted_at IS NULL
     ORDER BY updated_at DESC LIMIT 8`
  );

  res.json({
    success: true,
    data: {
      kpis: {
        totalPages,
        publishedPages,
        draftPages,
        totalServices,
        totalExperts,
        totalVolunteers,
        totalTrainings,
        totalBlogs,
        totalMedia,
        totalTestimonials,
        totalInquiries,
        unreadInquiries,
        totalSubscribers,
      },
      charts: {
        publishedVsDraft,
        contentDistribution,
        monthlyBlogs,
        monthlyInquiries,
        contentGrowth,
      },
      recentActivity,
      latestInquiries,
      recentlyEdited,
    },
  });
});

export default router;
