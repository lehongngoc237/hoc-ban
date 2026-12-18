// lib/accounts.js — Tài khoản & dữ liệu học tập lưu trên MÁY CHỦ (SQLite có sẵn trong Node ≥ 22.13, không cần cài thêm).
//  • Học sinh: đăng nhập bằng Mã lớp + Mã PIN (thầy cô in thẻ).
//  • Giáo viên: email + mật khẩu (tạo bằng `npm run add-teacher` hoặc biến môi trường TEACHER_EMAIL/TEACHER_PASSWORD).
//  • Phụ huynh: Mã phụ huynh riêng của từng học sinh (thầy cô in thẻ phụ huynh).
//  • Phiên đăng nhập: cookie HttpOnly + SameSite=Lax; mã phiên lưu dạng băm. Mọi API kiểm tra quyền ở máy chủ:
//    học sinh chỉ đọc/ghi dữ liệu của mình, phụ huynh chỉ xem con mình, giáo viên chỉ thấy các lớp của mình.
//  • Chống dò mã: giới hạn số lần đăng nhập sai theo IP và theo mã lớp.
import crypto from 'node:crypto';
import path from 'node:path';
import { mkdirSync } from 'node:fs';

const now = () => Date.now();
const id = (p = '') => p + crypto.randomBytes(9).toString('base64url');
const PIN_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ O/0, I/1/L dễ nhầm
const randCode = (n) => Array.from(crypto.randomBytes(n), (b) => PIN_CH[b % PIN_CH.length]).join('');
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const plain = (row) => (row ? { ...row } : null);

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(String(pw), salt, 32, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
function checkPassword(pw, stored) {
  const [alg, s, k] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !s || !k) return false;
  const key = crypto.scryptSync(String(pw), Buffer.from(s, 'base64'), 32, { N: 16384, r: 8, p: 1 });
  const ref = Buffer.from(k, 'base64');
  return ref.length === key.length && crypto.timingSafeEqual(ref, key);
}

export async function openDb(file) {
  let sqlite;
  try { sqlite = await import('node:sqlite'); } catch { return null; }
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new sqlite.DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS teachers(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pass TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS classes(id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE, name TEXT NOT NULL, code TEXT UNIQUE NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS students(id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE, name TEXT NOT NULL, pin TEXT NOT NULL, parent_code TEXT UNIQUE NOT NULL, consent_at INTEGER, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS progress(student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE, data TEXT NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS replies(student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE, note_id TEXT NOT NULL, reply TEXT, status TEXT NOT NULL, reply_at INTEGER, answered_at INTEGER, PRIMARY KEY(student_id, note_id));
    CREATE TABLE IF NOT EXISTS assignments(id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE, lesson_id TEXT NOT NULL, due TEXT, note TEXT, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY, student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE, sender TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS focus(student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE, enabled INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS focus_log(id TEXT PRIMARY KEY, student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE, left_at INTEGER, back_at INTEGER, seconds INTEGER, page TEXT);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, role TEXT NOT NULL, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);
    CREATE INDEX IF NOT EXISTS idx_classes_teacher ON classes(teacher_id);
  `);
  return db;
}

// tạo / cập nhật tài khoản giáo viên (dùng cho CLI và biến môi trường)
export function upsertTeacher(db, { email, name, password }) {
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error('Email không hợp lệ');
  if (String(password || '').length < 8) throw new Error('Mật khẩu cần ít nhất 8 kí tự');
  const old = db.prepare('SELECT id FROM teachers WHERE email = ?').get(e);
  if (old) { db.prepare('UPDATE teachers SET pass = ?, name = COALESCE(?, name) WHERE id = ?').run(hashPassword(password), name || null, old.id); return old.id; }
  const tid = id('t_');
  db.prepare('INSERT INTO teachers(id, email, name, pass, created_at) VALUES(?,?,?,?,?)').run(tid, e, name || e.split('@')[0], hashPassword(password), now());
  return tid;
}

// gộp tiến độ khi học sinh học trên nhiều máy: không bao giờ làm mất bước đã xem / câu đã đúng / điểm tốt nhất
export function mergeProgress(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) {
    if (k === '$' || !v || typeof v !== 'object') continue;
    const x = a[k] || {};
    const qa = x.quiz ?? -1, qb = v.quiz ?? -1;
    out[k] = {
      ...x, ...v,
      seen: [...new Set([...(x.seen || []), ...(v.seen || [])])],
      checks: Object.fromEntries([...new Set([...Object.keys(x.checks || {}), ...Object.keys(v.checks || {})])].map((s) => [s, !!(x.checks?.[s] || v.checks?.[s])])),
      quiz: Math.max(qa, qb) < 0 ? null : Math.max(qa, qb),
    };
  }
  const A = a.$ || {}, B = (b && b.$) || {};
  const attempts = { ...(A.attempts || {}) };
  for (const [k, v] of Object.entries(B.attempts || {})) if (!attempts[k] || (v?.at || 0) >= (attempts[k].at || 0)) attempts[k] = v;
  // thắc mắc: danh sách của học sinh là chuẩn (học sinh có thể xóa); phản hồi của thầy cô lưu riêng (bảng replies)
  const notes = (Array.isArray(B.notes) ? B.notes : A.notes || []).slice(0, 300).map((n) => ({
    id: String(n.id).slice(0, 40), lessonId: String(n.lessonId || '').slice(0, 20), stepId: String(n.stepId || 'chung').slice(0, 20),
    text: String(n.text || '').slice(0, 600), at: +n.at || now(), status: 'open',
  }));
  out.$ = {
    attempts, notes,
    days: [...new Set([...(A.days || []), ...(B.days || [])])].sort().slice(-400),
    fixed: Math.max(A.fixed || 0, B.fixed || 0),
    lastAt: Math.max(A.lastAt || 0, B.lastAt || 0),
  };
  return out;
}

export function createAccounts({ db, env = {}, send, readBody, clientIp }) {
  const DAY = 864e5;
  const TTL = { hs: 30 * DAY, ph: 30 * DAY, gv: 14 * DAY };
  const q = (sql) => db.prepare(sql);
  const tx = (fn) => { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };

  // ---------- phiên đăng nhập ----------
  const cookieOf = (req) => Object.fromEntries(String(req.headers.cookie || '').split(';').map((x) => x.trim().split('=')).filter((x) => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
  const secure = (req) => (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https' || !!req.socket.encrypted;
  function setCookie(req, res, token, maxAgeMs) {
    const parts = [`hb_sid=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${Math.floor(maxAgeMs / 1000)}`];
    if (secure(req)) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
  }
  function startSession(req, res, role, userId) {
    const token = crypto.randomBytes(32).toString('base64url');
    q('INSERT INTO sessions(token, role, user_id, expires_at, created_at) VALUES(?,?,?,?,?)').run(sha(token), role, userId, now() + TTL[role], now());
    setCookie(req, res, token, TTL[role]);
  }
  function session(req) {
    const t = cookieOf(req).hb_sid; if (!t) return null;
    const s = plain(q('SELECT role, user_id, expires_at FROM sessions WHERE token = ?').get(sha(t)));
    if (!s || s.expires_at < now()) return null;
    return s;
  }
  const endSession = (req, res) => { const t = cookieOf(req).hb_sid; if (t) q('DELETE FROM sessions WHERE token = ?').run(sha(t)); setCookie(req, res, '', 0); };
  q('DELETE FROM sessions WHERE expires_at < ?').run(now());

  // ---------- chống dò mã ----------
  const fails = new Map();
  const tooMany = (key, max = 10, win = 10 * 60e3) => (fails.get(key) || []).filter((t) => now() - t < win).length >= max;
  const fail = (key) => fails.set(key, [...(fails.get(key) || []).filter((t) => now() - t < 10 * 60e3), now()]);

  // ---------- dữ liệu theo vai trò ----------
  const studentRow = (sid) => plain(q('SELECT s.*, c.name AS class_name, c.code AS class_code, c.teacher_id, t.name AS teacher_name FROM students s JOIN classes c ON c.id = s.class_id JOIN teachers t ON t.id = c.teacher_id WHERE s.id = ?').get(sid));
  function progressOf(sid) {
    const row = q('SELECT data FROM progress WHERE student_id = ?').get(sid);
    const P = row ? JSON.parse(row.data) : {};
    P.$ ||= { attempts: {}, days: [], notes: [], fixed: 0, lastAt: 0 };
    const rep = new Map(q('SELECT * FROM replies WHERE student_id = ?').all(sid).map((r) => [r.note_id, r]));
    P.$.notes = (P.$.notes || []).map((n) => { const r = rep.get(n.id); return r ? { ...n, reply: r.reply || undefined, replyAt: r.reply_at || undefined, status: r.status, answeredAt: r.answered_at || undefined } : n; });
    return P;
  }
  const focusOf = (sid) => {
    const f = plain(q('SELECT enabled, seen FROM focus WHERE student_id = ?').get(sid)) || { enabled: 0, seen: 0 };
    const log = q('SELECT id, student_id AS studentId, left_at AS leftAt, back_at AS backAt, seconds, page FROM focus_log WHERE student_id = ? ORDER BY back_at DESC LIMIT 100').all(sid).map(plain).reverse();
    return { on: !!f.enabled, seen: f.seen, log };
  };
  const assignmentsOf = (classIds) => classIds.length ? q(`SELECT id, class_id AS classId, lesson_id AS lessonId, due, note, created_at AS createdAt FROM assignments WHERE class_id IN (${classIds.map(() => '?').join(',')}) ORDER BY created_at DESC`).all(...classIds).map(plain) : [];
  const messagesOf = (sids) => sids.length ? q(`SELECT id, student_id AS studentId, sender AS "from", text, at, read FROM messages WHERE student_id IN (${sids.map(() => '?').join(',')}) ORDER BY at`).all(...sids).map((m) => ({ ...m, read: !!m.read })) : [];

  function bundle(s) {
    if (s.role === 'hs' || s.role === 'ph') {
      const st = studentRow(s.user_id); if (!st) return null;
      const me = s.role === 'hs'
        ? { role: 'hs', name: st.name, studentId: st.id, method: 'card' }
        : { role: 'ph', name: `Phụ huynh em ${st.name}`, studentId: st.id, method: 'parent', consent: !!st.consent_at };
      return {
        me,
        school: {
          current: st.id,
          classes: [{ id: st.class_id, name: st.class_name, code: st.class_code, teacher: st.teacher_name, students: [{ id: st.id, name: st.name }] }],
          assignments: assignmentsOf([st.class_id]),
          messages: s.role === 'ph' ? messagesOf([st.id]) : [],
          focus: focusOf(st.id),
        },
        progress: { [st.id]: progressOf(st.id) },
      };
    }
    const t = plain(q('SELECT id, email, name FROM teachers WHERE id = ?').get(s.user_id)); if (!t) return null;
    const cls = q('SELECT id, name, code FROM classes WHERE teacher_id = ? ORDER BY created_at').all(t.id).map(plain);
    const progress = {};
    for (const c of cls) {
      c.teacher = t.name;
      c.students = q('SELECT id, name, pin, parent_code AS parentCode, consent_at AS consentAt FROM students WHERE class_id = ? ORDER BY created_at, name').all(c.id).map(plain);
      for (const x of c.students) progress[x.id] = progressOf(x.id);
    }
    const sids = cls.flatMap((c) => c.students.map((x) => x.id));
    return { me: { role: 'gv', name: t.name, email: t.email, method: 'email' }, school: { current: null, classes: cls, assignments: assignmentsOf(cls.map((c) => c.id)), messages: messagesOf(sids), focus: { on: false, log: [], seen: 0 } }, progress };
  }

  // ---------- giáo viên: tạo lớp / học sinh ----------
  const newPin = (classId) => { for (;;) { const p = randCode(6); if (!q('SELECT 1 FROM students WHERE class_id = ? AND pin = ?').get(classId, p)) return p; } };
  const newParentCode = () => { for (;;) { const c = 'PH' + randCode(6); if (!q('SELECT 1 FROM students WHERE parent_code = ?').get(c)) return c; } };
  const newClassCode = (name) => { for (;;) { const c = `${name}-${randCode(4)}`; if (!q('SELECT 1 FROM classes WHERE code = ?').get(c)) return c; } };
  const addStudent = (classId, name) => { const sid = id('s_'); q('INSERT INTO students(id, class_id, name, pin, parent_code, created_at) VALUES(?,?,?,?,?,?)').run(sid, classId, String(name).trim().slice(0, 60), newPin(classId), newParentCode(), now()); return sid; };
  const ownsClass = (tid, cid) => !!q('SELECT 1 FROM classes WHERE id = ? AND teacher_id = ?').get(cid, tid);
  const ownsStudent = (tid, sid) => !!q('SELECT 1 FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ? AND c.teacher_id = ?').get(sid, tid);
  const cleanName = (s, n = 60) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

  // Tạo tài khoản giáo viên từ biến môi trường (lần chạy đầu) + lớp mẫu để dùng thử (SEED_DEMO=1)
  if (env.TEACHER_EMAIL && env.TEACHER_PASSWORD) {
    try {
      const exists = q('SELECT id FROM teachers WHERE email = ?').get(String(env.TEACHER_EMAIL).trim().toLowerCase());
      if (!exists) upsertTeacher(db, { email: env.TEACHER_EMAIL, name: env.TEACHER_NAME || 'Giáo viên KHTN', password: env.TEACHER_PASSWORD });
    } catch (e) { console.warn('⚠️  TEACHER_EMAIL/TEACHER_PASSWORD:', e.message); }
  }
  if (env.SEED_DEMO === '1') {
    const t = q('SELECT id FROM teachers ORDER BY created_at LIMIT 1').get();
    if (t && !q('SELECT 1 FROM classes WHERE teacher_id = ?').get(t.id)) {
      tx(() => {
        const cid = id('c_'); q('INSERT INTO classes(id, teacher_id, name, code, created_at) VALUES(?,?,?,?,?)').run(cid, t.id, '7A1', newClassCode('7A1'), now());
        ['Nguyễn Minh Anh', 'Trần Gia Bảo', 'Lê Khánh Linh', 'Phạm Đức Huy', 'Võ Thảo Vy', 'Đặng Quốc Khang'].forEach((n) => addStudent(cid, n));
        q('INSERT INTO assignments(id, class_id, lesson_id, due, note, created_at) VALUES(?,?,?,?,?,?)').run(id('a_'), cid, 'bai5', new Date(now() + 2 * DAY).toISOString().slice(0, 10), 'Xem hết các bước và làm Thử sức trước tiết học.', now());
      });
      console.log('   Đã tạo lớp mẫu 7A1 (SEED_DEMO=1) – xem mã lớp & mã PIN trong trang giáo viên.');
    }
  }

  // ---------- định tuyến ----------
  const deny = (res, code = 403, msg = 'Bạn không có quyền làm việc này') => send(res, code, { error: msg });
  async function handle(req, res, u) {
    const p = u.pathname, m = req.method;
    if (!p.startsWith('/api/auth/') && !p.startsWith('/api/me') && !/^\/api\/(student|parent|teacher)\//.test(p)) return false;
    // chặn gửi biểu mẫu chéo trang (CSRF): mọi lệnh ghi phải là JSON kèm tiêu đề riêng
    if (m !== 'GET' && req.headers['x-hb'] !== '1') return deny(res, 400, 'Yêu cầu không hợp lệ'), true;
    const ip = clientIp(req);

    // ----- đăng nhập / đăng xuất -----
    if (p === '/api/auth/student' && m === 'POST') {
      const b = await readBody(req, 4e3);
      const code = String(b.classCode || '').trim().toUpperCase(), pin = String(b.pin || '').trim().toUpperCase();
      if (tooMany('ip:' + ip, 20) || tooMany('cls:' + code, 30)) return send(res, 429, { error: 'Nhập sai quá nhiều lần. Em đợi 10 phút rồi thử lại, hoặc nhờ thầy cô kiểm tra thẻ nhé.' }), true;
      const c = plain(q('SELECT id FROM classes WHERE upper(code) = ?').get(code));
      const st = c && plain(q('SELECT id FROM students WHERE class_id = ? AND pin = ?').get(c.id, pin));
      if (!st) { fail('ip:' + ip); fail('cls:' + code); return send(res, 401, { error: 'Mã lớp hoặc mã PIN chưa đúng, em kiểm tra lại thẻ nhé.' }), true; }
      startSession(req, res, 'hs', st.id);
      return send(res, 200, bundle({ role: 'hs', user_id: st.id })), true;
    }
    if (p === '/api/auth/teacher' && m === 'POST') {
      const b = await readBody(req, 4e3);
      const email = String(b.email || '').trim().toLowerCase();
      if (tooMany('ip:' + ip, 20) || tooMany('gv:' + email, 8)) return send(res, 429, { error: 'Đăng nhập sai quá nhiều lần. Thầy cô đợi 10 phút rồi thử lại.' }), true;
      const t = plain(q('SELECT id, pass FROM teachers WHERE email = ?').get(email));
      if (!t || !checkPassword(b.password, t.pass)) { fail('ip:' + ip); fail('gv:' + email); return send(res, 401, { error: 'Email hoặc mật khẩu chưa đúng.' }), true; }
      startSession(req, res, 'gv', t.id);
      return send(res, 200, bundle({ role: 'gv', user_id: t.id })), true;
    }
    if (p === '/api/auth/parent' && m === 'POST') {
      const b = await readBody(req, 4e3);
      const code = String(b.parentCode || '').replace(/[\s-]/g, '').toUpperCase();
      if (tooMany('ip:' + ip, 20)) return send(res, 429, { error: 'Nhập sai quá nhiều lần. Anh/chị đợi 10 phút rồi thử lại.' }), true;
      const st = plain(q('SELECT id FROM students WHERE parent_code = ?').get(code));
      if (!st) { fail('ip:' + ip); return send(res, 401, { error: 'Mã phụ huynh chưa đúng. Anh/chị kiểm tra lại thẻ phụ huynh do thầy cô gửi.' }), true; }
      startSession(req, res, 'ph', st.id);
      return send(res, 200, bundle({ role: 'ph', user_id: st.id })), true;
    }
    if (p === '/api/auth/logout' && m === 'POST') { endSession(req, res); return send(res, 200, { ok: true }), true; }

    const s = session(req);
    if (!s) return send(res, 401, { error: 'Phiên đăng nhập đã hết, bạn đăng nhập lại nhé.' }), true;
    if (p === '/api/me' && m === 'GET') { const bd = bundle(s); if (!bd) { endSession(req, res); return send(res, 401, { error: 'Tài khoản không còn tồn tại' }), true; } return send(res, 200, bd), true; }

    // ----- học sinh -----
    if (p.startsWith('/api/student/')) {
      if (s.role !== 'hs') return deny(res), true;
      const sid = s.user_id;
      if (p === '/api/student/progress' && m === 'PUT') {
        const b = await readBody(req, 400e3);
        if (!b.data || typeof b.data !== 'object') return send(res, 400, { error: 'Thiếu dữ liệu' }), true;
        const row = q('SELECT data FROM progress WHERE student_id = ?').get(sid);
        const merged = mergeProgress(row ? JSON.parse(row.data) : {}, b.data);
        q('INSERT INTO progress(student_id, data, updated_at) VALUES(?,?,?) ON CONFLICT(student_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at').run(sid, JSON.stringify(merged), now());
        return send(res, 200, { ok: true, progress: progressOf(sid) }), true;
      }
      if (p === '/api/student/focus-log' && m === 'POST') {
        const b = await readBody(req, 4e3);
        const f = plain(q('SELECT enabled FROM focus WHERE student_id = ?').get(sid));
        if (f?.enabled) q('INSERT INTO focus_log(id, student_id, left_at, back_at, seconds, page) VALUES(?,?,?,?,?,?)').run(id('f_'), sid, +b.leftAt || now(), +b.backAt || now(), Math.max(0, Math.min(86400, +b.seconds || 0)), String(b.page || '').slice(0, 80));
        return send(res, 200, { ok: true }), true;
      }
      return deny(res, 404, 'Không có API này'), true;
    }

    // ----- phụ huynh -----
    if (p.startsWith('/api/parent/')) {
      if (s.role !== 'ph') return deny(res), true;
      const sid = s.user_id;
      if (p === '/api/parent/consent' && m === 'POST') { q('UPDATE students SET consent_at = COALESCE(consent_at, ?) WHERE id = ?').run(now(), sid); return send(res, 200, { ok: true }), true; }
      if (p === '/api/parent/focus' && m === 'PUT') {
        const b = await readBody(req, 2e3);
        q('INSERT INTO focus(student_id, enabled, seen) VALUES(?,?,?) ON CONFLICT(student_id) DO UPDATE SET enabled = COALESCE(?, enabled), seen = COALESCE(?, seen)')
          .run(sid, b.on ? 1 : 0, +b.seen || 0, b.on == null ? null : b.on ? 1 : 0, b.seen == null ? null : +b.seen);
        if (b.clearLog) q('DELETE FROM focus_log WHERE student_id = ?').run(sid);
        return send(res, 200, { ok: true }), true;
      }
      if (p === '/api/parent/messages' && m === 'POST') {
        const b = await readBody(req, 4e3); const text = String(b.text || '').trim().slice(0, 1000);
        if (!text) return send(res, 400, { error: 'Tin nhắn trống' }), true;
        q('INSERT INTO messages(id, student_id, sender, text, at, read) VALUES(?,?,?,?,?,0)').run(id('m_'), sid, 'ph', text, now());
        return send(res, 200, { ok: true }), true;
      }
      if (p === '/api/parent/messages/read' && m === 'POST') { q("UPDATE messages SET read = 1 WHERE student_id = ? AND sender = 'gv'").run(sid); return send(res, 200, { ok: true }), true; }
      return deny(res, 404, 'Không có API này'), true;
    }

    // ----- giáo viên -----
    if (p.startsWith('/api/teacher/')) {
      if (s.role !== 'gv') return deny(res), true;
      const tid = s.user_id;
      const parts = p.split('/').slice(3); // ['classes', ':id', 'students'] …
      if (p === '/api/teacher/classes' && m === 'POST') {
        const b = await readBody(req, 40e3);
        const name = cleanName(b.name, 12).toUpperCase(); if (!name) return send(res, 400, { error: 'Thiếu tên lớp' }), true;
        if (q('SELECT 1 FROM classes WHERE teacher_id = ? AND name = ?').get(tid, name)) return send(res, 409, { error: `Thầy cô đã có lớp ${name}.` }), true;
        const names = (Array.isArray(b.students) ? b.students : []).map((x) => cleanName(x)).filter(Boolean).slice(0, 80);
        const cid = tx(() => { const c = id('c_'); q('INSERT INTO classes(id, teacher_id, name, code, created_at) VALUES(?,?,?,?,?)').run(c, tid, name, newClassCode(name), now()); names.forEach((n) => addStudent(c, n)); return c; });
        return send(res, 200, { ok: true, classId: cid }), true;
      }
      if (parts[0] === 'classes' && parts[2] === 'students' && m === 'POST') {
        if (!ownsClass(tid, parts[1])) return deny(res), true;
        const b = await readBody(req, 4e3); const name = cleanName(b.name); if (!name) return send(res, 400, { error: 'Thiếu họ tên' }), true;
        return send(res, 200, { ok: true, studentId: addStudent(parts[1], name) }), true;
      }
      if (parts[0] === 'classes' && parts.length === 2 && m === 'DELETE') {
        if (!ownsClass(tid, parts[1])) return deny(res), true;
        tx(() => { q("DELETE FROM sessions WHERE role IN ('hs','ph') AND user_id IN (SELECT id FROM students WHERE class_id = ?)").run(parts[1]); q('DELETE FROM classes WHERE id = ?').run(parts[1]); });
        return send(res, 200, { ok: true }), true;
      }
      if (parts[0] === 'students' && parts[1]) {
        const sid = parts[1];
        if (!ownsStudent(tid, sid)) return deny(res), true;
        // xóa học sinh = xóa hẳn mọi dữ liệu của em (tiến độ, thắc mắc, tin nhắn, nhật ký) và đăng xuất em + phụ huynh
        if (parts.length === 2 && m === 'DELETE') { tx(() => { q("DELETE FROM sessions WHERE role IN ('hs','ph') AND user_id = ?").run(sid); q('DELETE FROM students WHERE id = ?').run(sid); }); return send(res, 200, { ok: true }), true; }
        // cấp PIN mới (khi thẻ bị lộ / mất): PIN cũ hết hiệu lực và mọi máy đang đăng nhập bằng PIN cũ bị đăng xuất
        if (parts[2] === 'pin' && m === 'POST') { const st = q('SELECT class_id FROM students WHERE id = ?').get(sid); const pin = newPin(st.class_id); q('UPDATE students SET pin = ? WHERE id = ?').run(pin, sid); q("DELETE FROM sessions WHERE role = 'hs' AND user_id = ?").run(sid); return send(res, 200, { ok: true, pin }), true; }
        if (parts[2] === 'parent-code' && m === 'POST') { const code = newParentCode(); q('UPDATE students SET parent_code = ? WHERE id = ?').run(code, sid); q("DELETE FROM sessions WHERE role = 'ph' AND user_id = ?").run(sid); return send(res, 200, { ok: true, parentCode: code }), true; }
        if (parts[2] === 'reply' && m === 'POST') {
          const b = await readBody(req, 6e3);
          const noteId = String(b.noteId || '').slice(0, 40); if (!noteId) return send(res, 400, { error: 'Thiếu mã thắc mắc' }), true;
          const old = plain(q('SELECT * FROM replies WHERE student_id = ? AND note_id = ?').get(sid, noteId));
          const reply = b.reply != null && String(b.reply).trim() ? String(b.reply).trim().slice(0, 1000) : old?.reply || null;
          const done = b.done !== false;
          q('INSERT INTO replies(student_id, note_id, reply, status, reply_at, answered_at) VALUES(?,?,?,?,?,?) ON CONFLICT(student_id, note_id) DO UPDATE SET reply = excluded.reply, status = excluded.status, reply_at = excluded.reply_at, answered_at = excluded.answered_at')
            .run(sid, noteId, reply, done ? 'answered' : 'open', reply !== old?.reply ? now() : old?.reply_at || null, done ? now() : null);
          return send(res, 200, { ok: true }), true;
        }
        if (parts[2] === 'messages' && m === 'POST') {
          const b = await readBody(req, 4e3); const text = String(b.text || '').trim().slice(0, 1000);
          if (!text) return send(res, 400, { error: 'Tin nhắn trống' }), true;
          q('INSERT INTO messages(id, student_id, sender, text, at, read) VALUES(?,?,?,?,?,0)').run(id('m_'), sid, 'gv', text, now());
          return send(res, 200, { ok: true }), true;
        }
        if (parts[2] === 'messages-read' && m === 'POST') { q("UPDATE messages SET read = 1 WHERE student_id = ? AND sender = 'ph'").run(sid); return send(res, 200, { ok: true }), true; }
        return deny(res, 404, 'Không có API này'), true;
      }
      if (p === '/api/teacher/assignments' && m === 'POST') {
        const b = await readBody(req, 4e3);
        if (!ownsClass(tid, b.classId)) return deny(res), true;
        const aid = id('a_');
        q('INSERT INTO assignments(id, class_id, lesson_id, due, note, created_at) VALUES(?,?,?,?,?,?)').run(aid, b.classId, String(b.lessonId || '').slice(0, 20), String(b.due || '').slice(0, 10), String(b.note || '').slice(0, 200), now());
        return send(res, 200, { ok: true, id: aid }), true;
      }
      if (parts[0] === 'assignments' && parts[1] && m === 'DELETE') {
        const a = q('SELECT class_id FROM assignments WHERE id = ?').get(parts[1]);
        if (!a || !ownsClass(tid, a.class_id)) return deny(res), true;
        q('DELETE FROM assignments WHERE id = ?').run(parts[1]); return send(res, 200, { ok: true }), true;
      }
      if (p === '/api/teacher/password' && m === 'POST') {
        const b = await readBody(req, 4e3);
        const t = plain(q('SELECT pass FROM teachers WHERE id = ?').get(tid));
        if (!checkPassword(b.old, t.pass)) return send(res, 401, { error: 'Mật khẩu hiện tại chưa đúng.' }), true;
        if (String(b.new || '').length < 8) return send(res, 400, { error: 'Mật khẩu mới cần ít nhất 8 kí tự.' }), true;
        q('UPDATE teachers SET pass = ? WHERE id = ?').run(hashPassword(b.new), tid);
        q("DELETE FROM sessions WHERE role = 'gv' AND user_id = ? AND token != ?").run(tid, sha(cookieOf(req).hb_sid));
        return send(res, 200, { ok: true }), true;
      }
      return deny(res, 404, 'Không có API này'), true;
    }
    return false;
  }

  const teacherCount = () => q('SELECT count(*) AS n FROM teachers').get().n;
  return { handle, session, teacherCount };
}
