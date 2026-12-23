#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { BACKUP_DIR, DB_PATH } from '../server/config/env.js';

function main() {
  const input = process.argv[2];
  let source = input;
  if (!source) {
    const files = fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.endsWith('.db'))
      .sort()
      .reverse();
    if (!files.length) {
      console.error('No backup files found in:', BACKUP_DIR);
      process.exit(1);
    }
    source = path.join(BACKUP_DIR, files[0]);
  }
  if (!fs.existsSync(source)) {
    console.error('Backup file not found:', source);
    process.exit(1);
  }
  if (fs.existsSync(DB_PATH)) {
    const preRestore = `${DB_PATH}.pre-restore-${Date.now()}.bak`;
    fs.copyFileSync(DB_PATH, preRestore);
    console.log('Saved safety copy of current DB:', preRestore);
  }
  for (const suffix of ['-wal', '-shm']) {
    if (fs.existsSync(DB_PATH + suffix)) fs.unlinkSync(DB_PATH + suffix);
  }
  fs.copyFileSync(source, DB_PATH);
  console.log(`Restored SQLite database from ${source} -> ${DB_PATH}`);
}

main();
