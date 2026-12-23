import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const SERVER_ROOT = path.resolve(__dirname, '..');
export const PROJECT_ROOT = path.resolve(SERVER_ROOT, '..');

dotenv.config({ path: path.join(PROJECT_ROOT, '.env') });

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 16) {
  throw new Error(
    'JWT_SECRET environment variable must be set (min 16 chars). Copy .env.example to .env and configure a secure secret.'
  );
}

const rawDbPath = process.env.DB_PATH || './database/climantra.db';
export const DB_PATH = path.isAbsolute(rawDbPath)
  ? rawDbPath
  : path.resolve(SERVER_ROOT, rawDbPath);

export const UPLOAD_ROOT = path.join(SERVER_ROOT, 'uploads');
export const UPLOAD_ORIGINAL_DIR = path.join(UPLOAD_ROOT, 'original');
export const UPLOAD_CUSTOM_DIR = path.join(UPLOAD_ROOT, 'custom');
export const BACKUP_DIR = path.join(SERVER_ROOT, 'database', 'backups');

// Ensure required storage directories exist automatically
for (const dir of [path.dirname(DB_PATH), UPLOAD_ROOT, UPLOAD_ORIGINAL_DIR, UPLOAD_CUSTOM_DIR, BACKUP_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 5000),
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL || 'http://localhost:5173',
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  DB_PATH,
  UPLOAD_MAX_SIZE_MB: Number(process.env.UPLOAD_MAX_SIZE_MB || 10),
  IS_PROD: process.env.NODE_ENV === 'production',
};
