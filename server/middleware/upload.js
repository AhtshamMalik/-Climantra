import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { UPLOAD_CUSTOM_DIR, env } from '../config/env.js';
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

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOAD_CUSTOM_DIR, { recursive: true });
    cb(null, UPLOAD_CUSTOM_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeBase = path
      .parse(file.originalname || 'file')
      .name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'media';
    const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    cb(null, `${safeBase}-${unique}${ext}`);
  },
});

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
 * Post-process uploaded files: sanitize SVG content safely on disk.
 */
export function postProcessUploadedFile(file) {
  if (!file) return;
  if (file.mimetype === 'image/svg+xml' || path.extname(file.filename).toLowerCase() === '.svg') {
    const raw = fs.readFileSync(file.path, 'utf8');
    const clean = sanitizeSvg(raw);
    fs.writeFileSync(file.path, clean, 'utf8');
    file.size = Buffer.byteLength(clean, 'utf8');
  }
}
