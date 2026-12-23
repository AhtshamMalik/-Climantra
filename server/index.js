import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env, PROJECT_ROOT, UPLOAD_ROOT } from './config/env.js';
import { runMigrations } from './database/migrate.js';
import { seedDatabase } from './database/seed.js';
import { queryAll, queryGet } from './database/connection.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.routes.js';
import publicRoutes from './routes/public.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import pagesRoutes from './routes/pages.routes.js';
import mediaRoutes from './routes/media.routes.js';
import contentRoutes from './routes/content.routes.js';
import siteRoutes from './routes/site.routes.js';

// Ensure database schema and seed baseline exist on startup (never overwrites user data)
runMigrations();
seedDatabase();

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false, // Allow YouTube / Google Maps embeds & dev Vite HMR
  })
);

const allowedOrigins = new Set([
  env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5000',
  `http://localhost:${env.PORT}`,
]);

const isLocalDevOrigin = (origin) =>
  !env.IS_PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.has(origin) || isLocalDevOrigin(origin)) {
        return cb(null, true);
      }
      const err = new Error('Origin not allowed by CORS');
      err.statusCode = 403;
      return cb(err);
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use('/api', apiRateLimiter);

// Serve uploaded media cleanly with caching headers
app.use(
  '/uploads',
  express.static(UPLOAD_ROOT, {
    maxAge: env.IS_PROD ? '7d' : '1h',
    etag: true,
  })
);

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'climantra-cms-api',
    timestamp: new Date().toISOString(),
  });
});

// Dynamic XML Sitemap from published pages and blogs
app.get('/sitemap.xml', (_req, res) => {
  const baseUrl = env.PUBLIC_SITE_URL.replace(/\/+$/, '');
  const pages = queryAll(
    `SELECT slug, is_homepage, updated_at FROM pages WHERE status = 'published' AND deleted_at IS NULL ORDER BY is_homepage DESC, id ASC`
  );
  const blogs = queryAll(
    `SELECT slug, updated_at, publish_date FROM blogs WHERE status = 'published' AND deleted_at IS NULL ORDER BY id DESC`
  );

  const urls = [
    ...pages.map((p) => ({
      loc: p.is_homepage ? `${baseUrl}/` : `${baseUrl}/${p.slug}`,
      lastmod: (p.updated_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
      priority: p.is_homepage ? '1.0' : '0.8',
    })),
    ...blogs.map((b) => ({
      loc: `${baseUrl}/blog/${b.slug}`,
      lastmod: (b.updated_at || b.publish_date || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
      priority: '0.7',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(xml);
});

// Dynamic robots.txt
app.get('/robots.txt', (_req, res) => {
  const baseUrl = env.PUBLIC_SITE_URL.replace(/\/+$/, '');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/admin/\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

// REST API Routers
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/admin', pagesRoutes);
app.use('/api/admin/media', mediaRoutes);
app.use('/api/admin', contentRoutes);
app.use('/api/admin', siteRoutes);

// 404 for unknown API paths
app.use('/api', notFoundHandler);

// Production SPA serving with server-side dynamic SEO metadata injection for crawlers
const clientDist = path.join(PROJECT_ROOT, 'client', 'dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist, { index: false }));
  app.get('*', (req, res) => {
    let html = fs.readFileSync(path.join(clientDist, 'index.html'), 'utf8');
    const cleanPath = req.path.replace(/^\/+|\/+$/g, '');
    let meta = {
      title: 'Climantra – Sustainability Consultancy & Professional Training',
      description: 'Expert Consultancy and Professional Training in Climate Change, ESG, Carbon Management, and Sustainability.',
      robots: 'index, follow',
    };

    if (cleanPath.startsWith('blog/') || cleanPath === 'hello-world') {
      const slug = cleanPath === 'hello-world' ? 'hello-world' : cleanPath.replace(/^blog\//, '');
      const blog = queryGet(
        `SELECT title, meta_title, meta_description, robots FROM blogs WHERE (slug = ? OR legacy_slug = ?) AND status = 'published' AND deleted_at IS NULL`,
        slug,
        slug
      );
      if (blog) {
        meta = {
          title: blog.meta_title || `${blog.title} | Climantra`,
          description: blog.meta_description || meta.description,
          robots: blog.robots || 'index, follow',
        };
      }
    } else if (!cleanPath.startsWith('admin')) {
      const slug = cleanPath || 'home';
      const page = queryGet(
        `SELECT title, seo_title, seo_description, robots FROM pages WHERE (slug = ? OR (? = 'home' AND is_homepage = 1)) AND status = 'published' AND deleted_at IS NULL`,
        slug,
        slug
      );
      if (page) {
        meta = {
          title: page.seo_title || `${page.title} – Climantra`,
          description: page.seo_description || meta.description,
          robots: page.robots || 'index, follow',
        };
      }
    }

    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    html = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(meta.title)}</title>`)
      .replace(
        /<meta name="description"[^>]*>/i,
        `<meta name="description" content="${esc(meta.description)}" />`
      );
    res.send(html);
  });
}

app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`Climantra CMS API listening on http://localhost:${env.PORT}`);
});
