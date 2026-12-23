import { DatabaseSync } from 'node:sqlite';
import { DB_PATH } from '../config/env.js';

let _db = null;

export function getDb() {
  if (!_db) {
    _db = new DatabaseSync(DB_PATH);
    _db.exec('PRAGMA journal_mode = WAL;');
    _db.exec('PRAGMA foreign_keys = ON;');
    _db.exec('PRAGMA busy_timeout = 5000;');
  }
  return _db;
}

export function closeDb() {
  if (_db) {
    _db.close();
    _db = null;
  }
}

/**
 * Run a synchronous function inside a SQLite transaction.
 */
export function runTransaction(fn) {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn(db);
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch (_) {
      // ignore rollback errors
    }
    throw err;
  }
}

export function queryAll(sql, ...params) {
  return getDb().prepare(sql).all(...params);
}

export function queryGet(sql, ...params) {
  return getDb().prepare(sql).get(...params);
}

export function queryRun(sql, ...params) {
  return getDb().prepare(sql).run(...params);
}

export default {
  getDb,
  closeDb,
  runTransaction,
  queryAll,
  queryGet,
  queryRun,
};
