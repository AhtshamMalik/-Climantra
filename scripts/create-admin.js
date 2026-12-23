#!/usr/bin/env node
import readline from 'node:readline';
import { hashPassword } from '../server/utils/password.js';
import { runMigrations } from '../server/database/migrate.js';
import { queryGet, queryRun, runTransaction } from '../server/database/connection.js';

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
  await runMigrations();

  await queryRun(
    `INSERT OR IGNORE INTO roles (name, description) VALUES ('SUPER_ADMIN', 'Full system and CMS control')`
  );
  const superRole = await queryGet(`SELECT id FROM roles WHERE name = 'SUPER_ADMIN'`);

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

  await runTransaction(async (tx) => {
    const existing = await tx.get(`SELECT id FROM admins WHERE email = ?`, email);
    let adminId;
    if (existing) {
      await tx.run(
        `UPDATE admins SET name = ?, password_hash = ?, status = 'active', deleted_at = NULL, updated_at = datetime('now') WHERE id = ?`,
        name,
        hash,
        existing.id
      );
      adminId = existing.id;
      console.log(`Updated existing admin user: ${email} (id=${adminId})`);
    } else {
      const info = await tx.run(
        `INSERT INTO admins (name, email, password_hash, status) VALUES (?, ?, ?, 'active')`,
        name,
        email,
        hash
      );
      adminId = info.lastInsertRowid;
      console.log(`Created SUPER_ADMIN user: ${email} (id=${adminId})`);
    }

    await tx.run(
      `INSERT OR IGNORE INTO admin_role_relations (admin_id, role_id) VALUES (?, ?)`,
      adminId,
      superRole.id
    );
  });
  process.exit(0);
}

main().catch((err) => {
  console.error('Failed to create admin:', err.message);
  process.exit(1);
});
