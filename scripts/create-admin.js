#!/usr/bin/env node
import readline from 'node:readline';
import { hashPassword } from '../server/utils/password.js';
import { runMigrations } from '../server/database/migrate.js';
import { getDb, runTransaction } from '../server/database/connection.js';

function ask(rl, question) {
  return new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())));
}

function parseArgs() {
  const args = {};
  for (let i = 2; i < process.argv.length; i++) {
    const a = process.argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      args[k] = v ?? process.argv[++i];
    }
  }
  return args;
}

async function main() {
  runMigrations();
  const db = getDb();

  // Ensure SUPER_ADMIN role exists
  db.prepare(
    `INSERT OR IGNORE INTO roles (name, description) VALUES ('SUPER_ADMIN', 'Full system and CMS control')`
  ).run();
  const superRole = db.prepare(`SELECT id FROM roles WHERE name = 'SUPER_ADMIN'`).get();

  const cli = parseArgs();
  let name = cli.name || process.env.ADMIN_NAME || '';
  let email = (cli.email || process.env.ADMIN_EMAIL || '').toLowerCase();
  let password = cli.password || process.env.ADMIN_PASSWORD || '';

  if (!name || !email || !password) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    if (!name) name = (await ask(rl, 'Admin full name [Climantra Super Admin]: ')) || 'Climantra Super Admin';
    if (!email) email = (await ask(rl, 'Admin email: ')).toLowerCase();
    if (!password) password = await ask(rl, 'Admin password (min 8 chars): ');
    rl.close();
  }

  if (!email || !email.includes('@')) {
    console.error('Error: Valid email address is required.');
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error('Error: Password must be at least 8 characters long.');
    process.exit(1);
  }

  const hash = await hashPassword(password, 12);

  runTransaction(() => {
    const existing = db.prepare(`SELECT id FROM admins WHERE email = ?`).get(email);
    let adminId;
    if (existing) {
      db.prepare(
        `UPDATE admins SET name = ?, password_hash = ?, status = 'active', deleted_at = NULL, updated_at = datetime('now') WHERE id = ?`
      ).run(name, hash, existing.id);
      adminId = existing.id;
      console.log(`Updated existing admin user: ${email} (id=${adminId})`);
    } else {
      const info = db
        .prepare(
          `INSERT INTO admins (name, email, password_hash, status) VALUES (?, ?, ?, 'active')`
        )
        .run(name, email, hash);
      adminId = Number(info.lastInsertRowid);
      console.log(`Created SUPER_ADMIN user: ${email} (id=${adminId})`);
    }

    db.prepare(
      `INSERT OR IGNORE INTO admin_role_relations (admin_id, role_id) VALUES (?, ?)`
    ).run(adminId, superRole.id);
  });
}

main().catch((err) => {
  console.error('Failed to create admin:', err.message);
  process.exit(1);
});
