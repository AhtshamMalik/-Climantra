#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { backup } from 'node:sqlite';
import { BACKUP_DIR, DB_PATH } from '../server/config/env.js';
import { getDb, closeDb } from '../server/database/connection.js';

async function main() {
  if (!fs.existsSync(DB_PATH)) {
    console.error('Database file does not exist yet:', DB_PATH);
    process.exit(1);
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outPath = path.join(BACKUP_DIR, `climantra-backup-${stamp}.db`);
  const db = getDb();
  await backup(db, outPath);
  closeDb();
  const size = fs.statSync(outPath).size;
  console.log(`SQLite backup created successfully: ${outPath} (${size} bytes)`);
}

main().catch((err) => {
  console.error('Backup failed:', err);
  process.exit(1);
});
