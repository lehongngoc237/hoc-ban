// lib/sqlite-node.js — nơi lưu dữ liệu cho máy chủ Node: SQLite có sẵn trong Node ≥ 22.13 (không cần cài thêm).
// Bọc thành "store" bất đồng bộ giống Cloudflare D1, để lib/accounts.js chạy y hệt ở cả hai nơi.
import path from 'node:path';
import { mkdirSync } from 'node:fs';

const plain = (row) => (row ? { ...row } : null);
const args = (a) => a.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));

export async function openDb(file) {
  let sqlite;
  try { sqlite = await import('node:sqlite'); } catch { return null; }
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new sqlite.DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const cache = new Map();
  const q = (sql) => { let s = cache.get(sql); if (!s) { s = db.prepare(sql); cache.set(sql, s); } return s; };
  return {
    async get(sql, ...a) { return plain(q(sql).get(...args(a))); },
    async all(sql, ...a) { return q(sql).all(...args(a)).map(plain); },
    async run(sql, ...a) { q(sql).run(...args(a)); },
    // chạy cả lô trong một giao dịch (lỗi ở câu nào thì hủy hết)
    async batch(list) {
      db.exec('BEGIN');
      try {
        const out = list.map(([sql, ...a]) => (/^\s*(SELECT|WITH)/i.test(sql) ? q(sql).all(...args(a)).map(plain) : (q(sql).run(...args(a)), [])));
        db.exec('COMMIT');
        return out;
      } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
}
