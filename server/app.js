import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env, IS_VERCEL, PROJECT_ROOT, UPLOAD_ROOT } from './config/env.js';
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

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

const allowedOrigins = new Set([
  env.CLIENT_URL,
  env.PUBLIC_SITE_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5000',
  `http://localhost:${env.PORT}`,
]);

const isLocalDevOrigin = (origin) =>
  !env.IS_PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

const isVercelSameProjectOrigin = (origin) =>
  IS_VERCEL && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.has(origin) || isLocalDevOrigin(origin) || isVercelSameProjectOrigin(origin)) {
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

// Serve admin-uploaded custom media directly from Turso/SQLite media_blobs (works on Vercel Serverless & locally!)
app.get('/uploads/custom/:filename', async (req, res, next) => {
  try {
    const filename = path.basename(req.params.filename || '');
    const stored = `custom/${filename}`;
    const blob = await queryGet(`SELECT mime_type, data_base64 FROM media_blobs WHERE stored_filename = ?`, stored);
    if (blob) {
      const buf = Buffer.from(blob.data_base64, 'base64');
      res.setHeader('Content-Type', blob.mime_type);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.send(buf);
    }
    const diskPath = path.join(UPLOAD_ROOT, 'custom', filename);
    if (!IS_VERCEL && fs.existsSync(diskPath)) {
      return res.sendFile(diskPath);
    }
    return res.status(404).json({ success: false, message: 'Media file not found' });
  } catch (err) {
    next(err);
  }
});

// Local static uploads fallback (on Vercel, /uploads/original/* is served directly by Vercel Edge CDN from client/dist)
if (!IS_VERCEL) {
  app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '1h', etag: true }));
}

app.get('/api/health', async (_req, res) => {
  const diagnostics = {
    hasTursoUrl: Boolean(env.TURSO_DATABASE_URL),
    hasTursoToken: Boolean(env.TURSO_AUTH_TOKEN),
    hasJwtSecret: Boolean(env.JWT_SECRET && env.JWT_SECRET.length >= 16),
    isVercel: IS_VERCEL,
  };
  try {
    const row = await queryGet(`SELECT COUNT(*) AS pages FROM pages WHERE deleted_at IS NULL`);
    res.json({
      success: true,
      service: 'climantra-cms-api',
      database: env.TURSO_DATABASE_URL ? 'turso-libsql-http' : 'local-sqlite',
      pagesCount: row?.pages ?? 0,
      diagnostics,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Database connectivity error',
      detail: err.message,
      diagnostics,
    });
  }
});

app.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const baseUrl = env.PUBLIC_SITE_URL.replace(/\/+$/, '');
    const [pages, blogs] = await Promise.all([
      queryAll(`SELECT slug, is_homepage, updated_at FROM pages WHERE status = 'published' AND deleted_at IS NULL ORDER BY is_homepage DESC, id ASC`),
      queryAll(`SELECT slug, updated_at, publish_date FROM blogs WHERE status = 'published' AND deleted_at IS NULL ORDER BY id DESC`),
    ]);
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
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`)
      .join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  } catch (err) { next(err); }
});

app.get('/robots.txt', (_req, res) => {
  const baseUrl = env.PUBLIC_SITE_URL.replace(/\/+$/, '');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/admin/\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/admin', pagesRoutes);
app.use('/api/admin/media', mediaRoutes);
app.use('/api/admin', contentRoutes);
app.use('/api/admin', siteRoutes);

app.use('/api', notFoundHandler);

// Production SPA serving with server-side dynamic SEO metadata injection (used when running standalone `npm start`)
const clientDist = path.join(PROJECT_ROOT, 'client', 'dist');
if (!IS_VERCEL && fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist, { index: false }));
  app.get('*', async (req, res) => {
    let html = fs.readFileSync(path.join(clientDist, 'index.html'), 'utf8');
    const cleanPath = req.path.replace(/^\/+|\/+$/g, '');
    let meta = {
      title: 'Climantra – Sustainability Consultancy & Professional Training',
      description: 'Expert Consultancy and Professional Training in Climate Change, ESG, Carbon Management, and Sustainability.',
    };
    try {
      if (cleanPath.startsWith('blog/') || cleanPath === 'hello-world') {
        const slug = cleanPath === 'hello-world' ? 'hello-world' : cleanPath.replace(/^blog\//, '');
        const blog = await queryGet(`SELECT title, meta_title, meta_description FROM blogs WHERE (slug = ? OR legacy_slug = ?) AND status = 'published' AND deleted_at IS NULL`, slug, slug);
        if (blog) meta = { title: blog.meta_title || `${blog.title} | Climantra`, description: blog.meta_description || meta.description };
      } else if (!cleanPath.startsWith('admin')) {
        const slug = cleanPath || 'home';
        const page = await queryGet(`SELECT title, seo_title, seo_description FROM pages WHERE (slug = ? OR (? = 'home' AND is_homepage = 1)) AND status = 'published' AND deleted_at IS NULL`, slug, slug);
        if (page) meta = { title: page.seo_title || `${page.title} – Climantra`, description: page.seo_description || meta.description };
      }
    } catch {}
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    html = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(meta.title)}</title>`)
      .replace(/<meta name="description"[^>]*>/i, `<meta name="description" content="${esc(meta.description)}" />`);
    res.send(html);
  });
}

app.use(errorHandler);

export default app;
