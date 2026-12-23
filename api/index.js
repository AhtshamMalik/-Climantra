// Static imports ensure Vercel's NFT tracer bundles all runtime dependencies
import 'express';
import 'cors';
import 'helmet';
import 'cookie-parser';
import 'dotenv';
import 'bcryptjs';
import 'jsonwebtoken';
import 'multer';
import 'sanitize-html';
import 'zod';
import 'express-rate-limit';
import '@libsql/client/http';

let cachedApp = null;

export default async function handler(req, res) {
  try {
    if (!cachedApp) {
      const mod = await import('../server/app.js');
      cachedApp = mod.default;
    }
    return cachedApp(req, res);
  } catch (err) {
    console.error('[VERCEL HANDLER ERROR]', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        stage: 'api_bootstrap',
        message: err?.message || 'Serverless bootstrap failed',
        code: err?.code || null,
      })
    );
  }
}
