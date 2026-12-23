import { pathToFileURL } from 'node:url';
import { createClient as createHttpClient } from '@libsql/client/http';
import { DB_PATH, IS_VERCEL, env } from '../config/env.js';

let _client = null;
let _initialized = false;

export function isUsingTurso() {
  return Boolean(env.TURSO_DATABASE_URL);
}

export async function getClient() {
  if (!_client) {
    if (env.TURSO_DATABASE_URL) {
      // Pure JS HTTPS transport: zero native binary dependencies on Vercel Serverless!
      const httpUrl = env.TURSO_DATABASE_URL.replace(/^libsql:\/\//i, 'https://');
      _client = createHttpClient({
        url: httpUrl,
        authToken: env.TURSO_AUTH_TOKEN || undefined,
      });
    } else if (IS_VERCEL) {
      throw new Error(
        'TURSO_DATABASE_URL environment variable is not configured in Vercel Project Settings.'
      );
    } else {
      // Dynamic specifier prevents Vercel's NFT bundler from tracing native local-only SQLite bindings
      const localLibsqlPkg = ['@libsql', 'client'].join('/');
      const { createClient } = await import(localLibsqlPkg);
      _client = createClient({
        url: pathToFileURL(DB_PATH).href,
      });
    }
  }
  return _client;
}

async function ensurePragmas(client) {
  if (_initialized) return;
  _initialized = true;
  try {
    await client.execute('PRAGMA foreign_keys = ON');
    if (!isUsingTurso()) {
      await client.execute('PRAGMA journal_mode = WAL');
    }
  } catch {
    // Managed by Turso
  }
}

function normalizeRow(row) {
  if (!row) return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = typeof v === 'bigint' ? Number(v) : v;
  }
  return out;
}

function normalizeArgs(params) {
  return params.map((p) => (p === undefined ? null : p));
}

export async function queryAll(sql, ...params) {
  const client = await getClient();
  await ensurePragmas(client);
  const res = await client.execute({ sql, args: normalizeArgs(params) });
  return res.rows.map(normalizeRow);
}

export async function queryGet(sql, ...params) {
  const rows = await queryAll(sql, ...params);
  return rows[0] || undefined;
}

export async function queryRun(sql, ...params) {
  const client = await getClient();
  await ensurePragmas(client);
  const res = await client.execute({ sql, args: normalizeArgs(params) });
  return {
    lastInsertRowid: res.lastInsertRowid != null ? Number(res.lastInsertRowid) : 0,
    changes: res.rowsAffected ?? 0,
  };
}

export async function execSql(sql) {
  const client = await getClient();
  await ensurePragmas(client);
  return client.executeMultiple(sql);
}

export async function runTransaction(fn) {
  const client = await getClient();
  await ensurePragmas(client);
  const tx = await client.transaction('write');
  const helper = {
    async all(sql, ...params) {
      const res = await tx.execute({ sql, args: normalizeArgs(params) });
      return res.rows.map(normalizeRow);
    },
    async get(sql, ...params) {
      const res = await tx.execute({ sql, args: normalizeArgs(params) });
      return res.rows[0] ? normalizeRow(res.rows[0]) : undefined;
    },
    async run(sql, ...params) {
      const res = await tx.execute({ sql, args: normalizeArgs(params) });
      return {
        lastInsertRowid: res.lastInsertRowid != null ? Number(res.lastInsertRowid) : 0,
        changes: res.rowsAffected ?? 0,
      };
    },
    async exec(sql) {
      return tx.executeMultiple(sql);
    },
  };
  try {
    const result = await fn(helper);
    await tx.commit();
    return result;
  } catch (err) {
    try {
      await tx.rollback();
    } catch {}
    throw err;
  }
}

export function closeDb() {
  if (_client) {
    _client.close();
    _client = null;
    _initialized = false;
  }
}

export default {
  getClient,
  isUsingTurso,
  queryAll,
  queryGet,
  queryRun,
  execSql,
  runTransaction,
  closeDb,
};
