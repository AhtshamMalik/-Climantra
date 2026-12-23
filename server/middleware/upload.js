import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { IS_VERCEL, UPLOAD_CUSTOM_DIR, env } from '../config/env.js';
import { sanitizeSvg } from '../utils/sanitize.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
]);

const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.pdf']);

export function buildSafeFilename(originalname = 'file') {
  const ext = path.extname(originalname || '').toLowerCase();
  const safeBase =
    path
      .parse(originalname || 'file')
      .name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'media';
  const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  return `${safeBase}-${unique}${ext}`;
}

// Use memory storage everywhere (works cleanly on BOTH Vercel read-only serverless AND local Windows!)
const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();
  if (!ALLOWED_EXTS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
    const err = new Error('Unsupported file type. Allowed: JPG, JPEG, PNG, WEBP, GIF, SVG, PDF.');
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
}

export const uploadMedia = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.UPLOAD_MAX_SIZE_MB * 1024 * 1024,
    files: 20,
  },
});

/**
 * Prepare uploaded file buffer (sanitizing SVGs), optionally writing to local disk when not on Vercel.
 * Returns { filename, buffer, size, base64 }.
 */
export function processUploadedBuffer(file) {
  const filename = buildSafeFilename(file.originalname);
  let buf = file.buffer;
  if (file.mimetype === 'image/svg+xml' || path.extname(filename).toLowerCase() === '.svg') {
    const clean = sanitizeSvg(buf.toString('utf8'));
    buf = Buffer.from(clean, 'utf8');
  }
  if (!IS_VERCEL) {
    fs.mkdirSync(UPLOAD_CUSTOM_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_CUSTOM_DIR, filename), buf);
  }
  return {
    filename,
    buffer: buf,
    size: buf.length,
    base64: buf.toString('base64'),
  };
}
