import { pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import { DB_PATH, env } from '../config/env.js';

let _client = null;
let _initialized = false;

export function isUsingTurso() {
  return Boolean(env.TURSO_DATABASE_URL);
}

export function getClient() {
  if (!_client) {
    if (env.TURSO_DATABASE_URL) {
      _client = createClient({
        url: env.TURSO_DATABASE_URL,
        authToken: env.TURSO_AUTH_TOKEN || undefined,
      });
    } else {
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
    // Some libSQL cloud configs manage journal_mode automatically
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
  const client = getClient();
  await ensurePragmas(client);
  const res = await client.execute({ sql, args: normalizeArgs(params) });
  return res.rows.map(normalizeRow);
}

export async function queryGet(sql, ...params) {
  const rows = await queryAll(sql, ...params);
  return rows[0] || undefined;
}

export async function queryRun(sql, ...params) {
  const client = getClient();
  await ensurePragmas(client);
  const res = await client.execute({ sql, args: normalizeArgs(params) });
  return {
    lastInsertRowid: res.lastInsertRowid != null ? Number(res.lastInsertRowid) : 0,
    changes: res.rowsAffected ?? 0,
  };
}

export async function execSql(sql) {
  const client = getClient();
  await ensurePragmas(client);
  return client.executeMultiple(sql);
}

/**
 * Execute an async function inside a SQLite / Turso write transaction.
 * Passes a `tx` helper with `all`, `get`, `run`, `exec` methods.
 */
export async function runTransaction(fn) {
  const client = getClient();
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
    } catch {
      // ignore rollback errors
    }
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
