// lib/accounts.js — Tài khoản & dữ liệu học tập lưu trên MÁY CHỦ.
// Cùng một mã chạy ở 2 nơi (chỉ dùng API web chuẩn: Request/Response, Web Crypto):
//   • Máy chủ Node (server.js) với SQLite có sẵn của Node ≥ 22.13  → lib/sqlite-node.js
//   • Cloudflare Workers với cơ sở dữ liệu D1 (cũng là SQLite)     → cloudflare/worker.js
//  • Học sinh: đăng nhập bằng Mã lớp + Mã PIN (thầy cô in thẻ).
//  • Giáo viên: email + mật khẩu (biến môi trường TEACHER_EMAIL/TEACHER_PASSWORD, hoặc `npm run add-teacher`).
//  • Phụ huynh: Mã phụ huynh riêng của từng học sinh (thầy cô in thẻ phụ huynh).
//  • Phiên đăng nhập: cookie HttpOnly + SameSite=Lax; mã phiên lưu dạng băm. Mọi API kiểm tra quyền ở máy chủ:
//    học sinh chỉ đọc/ghi dữ liệu của mình, phụ huynh chỉ xem con mình, giáo viên chỉ thấy các lớp của mình.
//  • Chống dò mã: giới hạn số lần đăng nhập sai theo IP, theo mã lớp và theo email (lưu trong cơ sở dữ liệu).
//
// "store" là lớp mỏng bọc cơ sở dữ liệu, gồm: get(sql, ...a) · all(sql, ...a) · run(sql, ...a) · batch([[sql, ...a], …])
// (batch chạy trọn gói trong một giao dịch và trả về mảng các danh sách dòng).

const C = globalThis.crypto;
const enc = new TextEncoder();
const now = () => Date.now();
const DAY = 864e5;
const PIN_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ O/0, I/1/L dễ nhầm
const rand = (n) => C.getRandomValues(new Uint8Array(n));
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64u = (u8) => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const id = (p = '') => p + b64u(rand(9));
// mã ngẫu nhiên không lệch (bỏ các byte ≥ 248 để mỗi kí tự có xác suất như nhau)
function randCode(n) {
  let out = '';
  while (out.length < n) for (const b of rand(n * 2)) { if (b < 248 && out.length < n) out += PIN_CH[b % 31]; }
  return out;
}
const sha = async (s) => [...new Uint8Array(await C.subtle.digest('SHA-256', enc.encode(String(s))))].map((b) => b.toString(16).padStart(2, '0')).join('');
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };

// ---------- mật khẩu: PBKDF2-SHA256 (Web Crypto – có sẵn ở cả Node lẫn Cloudflare; Cloudflare cho tối đa 100 000 vòng) ----------
async function pbkdf2(pw, salt, iterations) {
  const key = await C.subtle.importKey('raw', enc.encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await C.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}
export async function hashPassword(pw, iterations = 100000) {
  const salt = rand(16);
  return `pbkdf2$${iterations}$${b64(salt)}$${b64(await pbkdf2(pw, salt, iterations))}`;
}
async function checkPassword(pw, stored) {
  const [alg, it, s, k] = String(stored || '').split('$');
  if (alg !== 'pbkdf2' || !+it || !s || !k) return false;
  return same(await pbkdf2(pw, unb64(s), +it), unb64(k));
}

// ---------- cấu trúc cơ sở dữ liệu ----------
export const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS teachers(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pass TEXT NOT NULL, created_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS classes(id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE, name TEXT NOT NULL, code TEXT UNIQUE NOT NULL, created_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS students(id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE, name TEXT NOT NULL, pin TEXT NOT NULL, parent_code TEXT UNIQUE NOT NULL, consent_at INTEGER, created_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS progress(student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE, data TEXT NOT NULL, updated_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS replies(student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE, note_id TEXT NOT NULL, reply TEXT, status TEXT NOT NULL, reply_at INTEGER, answered_at INTEGER, PRIMARY KEY(student_id, note_id))',
  'CREATE TABLE IF NOT EXISTS assignments(id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE, lesson_id TEXT NOT NULL, due TEXT, note TEXT, created_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY, student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE, sender TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS focus(student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE, enabled INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS focus_log(id TEXT PRIMARY KEY, student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE, left_at INTEGER, back_at INTEGER, seconds INTEGER, page TEXT)',
  'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, role TEXT NOT NULL, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS fails(k TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id)',
  'CREATE INDEX IF NOT EXISTS idx_classes_teacher ON classes(teacher_id)',
  'CREATE INDEX IF NOT EXISTS idx_messages_student ON messages(student_id)',
  'CREATE INDEX IF NOT EXISTS idx_focus_log_student ON focus_log(student_id)',
  'CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_fails ON fails(k, at)',
];
export async function ensureSchema(store) {
  if (await store.get("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'fails'")) return;
  await store.batch(SCHEMA.map((s) => [s]));
}

// tạo / cập nhật tài khoản giáo viên (dùng cho lệnh add-teacher và biến môi trường)
export async function upsertTeacher(store, { email, name, password }) {
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error('Email không hợp lệ');
  if (String(password || '').length < 8) throw new Error('Mật khẩu cần ít nhất 8 kí tự');
  const pass = await hashPassword(password);
  const old = await store.get('SELECT id FROM teachers WHERE email = ?', e);
  if (old) { await store.run('UPDATE teachers SET pass = ?, name = COALESCE(?, name) WHERE id = ?', pass, name || null, old.id); return old.id; }
  const tid = id('t_');
  await store.run('INSERT INTO teachers(id, email, name, pass, created_at) VALUES(?,?,?,?,?)', tid, e, name || e.split('@')[0], pass, now());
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

const json = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
const cookieOf = (str) => Object.fromEntries(String(str || '').split(';').map((x) => x.trim().split('=')).filter((x) => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
async function readJson(req, limit) {
  if (+(req.headers.get('content-length') || 0) > limit) throw new HttpError(413, 'Dữ liệu quá lớn');
  const t = await req.text();
  if (t.length > limit) throw new HttpError(413, 'Dữ liệu quá lớn');
  try { return JSON.parse(t || '{}') || {}; } catch { throw new HttpError(400, 'JSON không hợp lệ'); }
}

export function createAccounts({ store, env = {}, log = console }) {
  const TTL = { hs: 30 * DAY, ph: 30 * DAY, gv: 14 * DAY };
  const ITER = Math.min(100000, Math.max(10000, +env.PBKDF2_ITER || 100000));
  const one = (rows) => rows?.[0] || null;

  // ---------- khởi tạo (một lần mỗi tiến trình): bảng, giáo viên từ biến môi trường, lớp mẫu ----------
  let ready = null;
  const init = () => (ready ||= (async () => {
    await ensureSchema(store);
    if (env.TEACHER_EMAIL && env.TEACHER_PASSWORD) {
      try {
        const e = String(env.TEACHER_EMAIL).trim().toLowerCase();
        if (!(await store.get('SELECT id FROM teachers WHERE email = ?', e))) {
          await store.run('INSERT INTO teachers(id, email, name, pass, created_at) VALUES(?,?,?,?,?)', id('t_'), e, env.TEACHER_NAME || 'Giáo viên KHTN', await hashPassword(env.TEACHER_PASSWORD, ITER), now());
        }
      } catch (e) { log.warn?.('⚠️  TEACHER_EMAIL/TEACHER_PASSWORD:', e.message); }
    }
    if (env.SEED_DEMO === '1') {
      const t = await store.get('SELECT id FROM teachers ORDER BY created_at LIMIT 1');
      if (t && !(await store.get('SELECT 1 AS ok FROM classes WHERE teacher_id = ?', t.id))) {
        await createClass(t.id, '7A1', ['Nguyễn Minh Anh', 'Trần Gia Bảo', 'Lê Khánh Linh', 'Phạm Đức Huy', 'Võ Thảo Vy', 'Đặng Quốc Khang'],
          [['INSERT INTO assignments(id, class_id, lesson_id, due, note, created_at) VALUES(?,?,?,?,?,?)', id('a_'), '$CID', 'bai5', new Date(now() + 2 * DAY).toISOString().slice(0, 10), 'Xem hết các bước và làm Thử sức trước tiết học.', now()]]);
        log.log?.('   Đã tạo lớp mẫu 7A1 (SEED_DEMO=1) – xem mã lớp & mã PIN trong trang giáo viên.');
      }
    }
  })().catch((e) => { ready = null; throw e; }));

  // ---------- phiên đăng nhập ----------
  function cookie(token, maxAgeMs, secure) {
    return [`hb_sid=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${Math.floor(maxAgeMs / 1000)}`, ...(secure ? ['Secure'] : [])].join('; ');
  }
  async function startSession(role, userId, ctx) {
    const token = b64u(rand(32));
    await store.batch([
      ['DELETE FROM sessions WHERE expires_at < ?', now()],
      ['INSERT INTO sessions(token, role, user_id, expires_at, created_at) VALUES(?,?,?,?,?)', await sha(token), role, userId, now() + TTL[role], now()],
    ]);
    return cookie(token, TTL[role], ctx.secure);
  }
  async function sessionFromCookie(cookieStr) {
    const t = cookieOf(cookieStr).hb_sid; if (!t) return null;
    await init();
    const s = await store.get('SELECT role, user_id, expires_at FROM sessions WHERE token = ?', await sha(t));
    return s && s.expires_at >= now() ? s : null;
  }

  // ---------- chống dò mã (đếm lần sai trong 10 phút, lưu trong cơ sở dữ liệu nên đúng cả khi chạy nhiều máy) ----------
  const WIN = 10 * 60e3;
  async function tooMany(pairs) { // [[khóa, tối đa], …]
    const rows = await store.batch(pairs.map(([k]) => ['SELECT count(*) AS n FROM fails WHERE k = ? AND at > ?', k, now() - WIN]));
    return rows.some((r, i) => (r[0]?.n || 0) >= pairs[i][1]);
  }
  const fail = (keys) => store.batch([['DELETE FROM fails WHERE at < ?', now() - 6 * WIN], ...keys.map((k) => ['INSERT INTO fails(k, at) VALUES(?,?)', k, now()])]);

  // ---------- dữ liệu theo vai trò (mỗi lần chỉ 1 lượt gọi cơ sở dữ liệu – hợp với giới hạn của Cloudflare) ----------
  const toProgress = (data, reps) => {
    const P = data ? JSON.parse(data) : {};
    P.$ ||= { attempts: {}, days: [], notes: [], fixed: 0, lastAt: 0 };
    const rep = new Map(reps.map((r) => [r.note_id, r]));
    P.$.notes = (P.$.notes || []).map((n) => { const r = rep.get(n.id); return r ? { ...n, reply: r.reply || undefined, replyAt: r.reply_at || undefined, status: r.status, answeredAt: r.answered_at || undefined } : n; });
    return P;
  };
  const msg = (m) => ({ id: m.id, studentId: m.student_id, from: m.sender, text: m.text, at: m.at, read: !!m.read });
  const asg = (a) => ({ id: a.id, classId: a.class_id, lessonId: a.lesson_id, due: a.due, note: a.note, createdAt: a.created_at });
  async function progressOf(sid) {
    const [p, r] = await store.batch([['SELECT data FROM progress WHERE student_id = ?', sid], ['SELECT * FROM replies WHERE student_id = ?', sid]]);
    return toProgress(p[0]?.data, r);
  }
  async function bundle(s) {
    if (s.role === 'hs' || s.role === 'ph') {
      const sid = s.user_id;
      const [stR, pR, rR, aR, mR, fR, lR] = await store.batch([
        ['SELECT s.*, c.name AS class_name, c.code AS class_code, t.name AS teacher_name FROM students s JOIN classes c ON c.id = s.class_id JOIN teachers t ON t.id = c.teacher_id WHERE s.id = ?', sid],
        ['SELECT data FROM progress WHERE student_id = ?', sid],
        ['SELECT * FROM replies WHERE student_id = ?', sid],
        ['SELECT a.* FROM assignments a JOIN students s ON s.class_id = a.class_id WHERE s.id = ? ORDER BY a.created_at DESC', sid],
        [s.role === 'ph' ? 'SELECT * FROM messages WHERE student_id = ? ORDER BY at DESC LIMIT 500' : 'SELECT * FROM messages WHERE 0 AND student_id = ?', sid],
        ['SELECT enabled, seen FROM focus WHERE student_id = ?', sid],
        ['SELECT id, student_id, left_at, back_at, seconds, page FROM focus_log WHERE student_id = ? ORDER BY back_at DESC LIMIT 100', sid],
      ]);
      const st = stR[0]; if (!st) return null;
      const f = fR[0] || { enabled: 0, seen: 0 };
      const me = s.role === 'hs'
        ? { role: 'hs', name: st.name, studentId: st.id, method: 'card' }
        : { role: 'ph', name: `Phụ huynh em ${st.name}`, studentId: st.id, method: 'parent', consent: !!st.consent_at, consentAt: st.consent_at || 0 };
      return {
        me,
        school: {
          current: st.id,
          classes: [{ id: st.class_id, name: st.class_name, code: st.class_code, teacher: st.teacher_name, students: [{ id: st.id, name: st.name }] }],
          assignments: aR.map(asg),
          messages: mR.reverse().map(msg),
          focus: { on: !!f.enabled, seen: f.seen, log: lR.reverse().map((x) => ({ id: x.id, studentId: x.student_id, leftAt: x.left_at, backAt: x.back_at, seconds: x.seconds, page: x.page })) },
        },
        progress: { [st.id]: toProgress(pR[0]?.data, rR) },
      };
    }
    const tid = s.user_id;
    const OF = 'JOIN students s ON s.id = x.student_id JOIN classes c ON c.id = s.class_id WHERE c.teacher_id = ?';
    const [tR, cR, sR, pR, rR, aR, mR] = await store.batch([
      ['SELECT id, email, name FROM teachers WHERE id = ?', tid],
      ['SELECT id, name, code FROM classes WHERE teacher_id = ? ORDER BY created_at', tid],
      ['SELECT s.id, s.class_id, s.name, s.pin, s.parent_code, s.consent_at FROM students s JOIN classes c ON c.id = s.class_id WHERE c.teacher_id = ? ORDER BY s.created_at, s.name', tid],
      [`SELECT x.student_id, x.data FROM progress x ${OF}`, tid],
      [`SELECT x.* FROM replies x ${OF}`, tid],
      ['SELECT a.* FROM assignments a JOIN classes c ON c.id = a.class_id WHERE c.teacher_id = ? ORDER BY a.created_at DESC', tid],
      [`SELECT x.* FROM messages x ${OF} ORDER BY x.at DESC LIMIT 2000`, tid],
    ]);
    const t = tR[0]; if (!t) return null;
    const repBy = {}; rR.forEach((r) => (repBy[r.student_id] ||= []).push(r));
    const dataBy = Object.fromEntries(pR.map((p) => [p.student_id, p.data]));
    const progress = {};
    const classes = cR.map((c) => ({ id: c.id, name: c.name, code: c.code, teacher: t.name, students: [] }));
    const byId = Object.fromEntries(classes.map((c) => [c.id, c]));
    for (const x of sR) {
      byId[x.class_id]?.students.push({ id: x.id, name: x.name, pin: x.pin, parentCode: x.parent_code, consentAt: x.consent_at });
      progress[x.id] = toProgress(dataBy[x.id], repBy[x.id] || []);
    }
    return { me: { role: 'gv', name: t.name, email: t.email, method: 'email' }, school: { current: null, classes, assignments: aR.map(asg), messages: mR.reverse().map(msg), focus: { on: false, log: [], seen: 0 } }, progress };
  }

  // ---------- giáo viên: tạo lớp / học sinh ----------
  // mã phụ huynh mới, không trùng mã nào đang có (kiểm tra cả lô bằng 1 câu truy vấn)
  async function freshParentCodes(n) {
    const out = new Set();
    while (out.size < n) {
      const cand = Array.from({ length: Math.min(90, n - out.size) }, () => 'PH' + randCode(6)).filter((c) => !out.has(c));
      const taken = new Set((await store.all(`SELECT parent_code FROM students WHERE parent_code IN (${cand.map(() => '?').join(',')})`, ...cand)).map((r) => r.parent_code));
      cand.forEach((c) => { if (!taken.has(c)) out.add(c); });
    }
    return [...out];
  }
  async function freshPins(classId, n) {
    const used = new Set((await store.all('SELECT pin FROM students WHERE class_id = ?', classId)).map((r) => r.pin));
    const out = [];
    while (out.length < n) { const p = randCode(6); if (!used.has(p)) { used.add(p); out.push(p); } }
    return out;
  }
  async function newClassCode(name) {
    for (;;) { const c = `${name}-${randCode(4)}`; if (!(await store.get('SELECT 1 AS ok FROM classes WHERE code = ?', c))) return c; }
  }
  // câu lệnh thêm nhiều học sinh (chia lô ≤ 15 em/câu vì D1 cho tối đa 100 tham số mỗi câu)
  async function studentInserts(classId, names) {
    const pins = await freshPins(classId, names.length), codes = await freshParentCodes(names.length);
    const rows = names.map((n, i) => [id('s_'), classId, n, pins[i], codes[i], now() + i]);
    const out = [];
    for (let i = 0; i < rows.length; i += 15) {
      const part = rows.slice(i, i + 15);
      out.push([`INSERT INTO students(id, class_id, name, pin, parent_code, created_at) VALUES ${part.map(() => '(?,?,?,?,?,?)').join(',')}`, ...part.flat()]);
    }
    return { stmts: out, ids: rows.map((r) => r[0]) };
  }
  async function createClass(tid, name, names, extra = []) {
    const cid = id('c_');
    const { stmts } = await studentInserts(cid, names);
    await store.batch([['INSERT INTO classes(id, teacher_id, name, code, created_at) VALUES(?,?,?,?,?)', cid, tid, name, await newClassCode(name), now()], ...stmts, ...extra.map((s) => s.map((v) => (v === '$CID' ? cid : v)))]);
    return cid;
  }
  const cleanName = (s, n = 60) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

  // ---------- định tuyến ----------
  const deny = (code = 403, m = 'Bạn không có quyền làm việc này') => json(code, { error: m });
  // ctx = { ip, secure }
  async function handle(req, url, ctx = {}) {
    const p = url.pathname, m = req.method;
    if (!p.startsWith('/api/auth/') && !p.startsWith('/api/me') && !/^\/api\/(student|parent|teacher)\//.test(p)) return null;
    try {
      return await route(req, p, m, ctx);
    } catch (e) {
      if (e instanceof HttpError) return json(e.status, { error: e.message });
      log.error?.(e);
      return json(500, { error: 'Máy chủ gặp lỗi, bạn thử lại sau ít phút nhé.' });
    }
  }
  async function route(req, p, m, ctx) {
    // chặn gửi biểu mẫu chéo trang (CSRF): mọi lệnh ghi phải là JSON kèm tiêu đề riêng
    if (m !== 'GET' && req.headers.get('x-hb') !== '1') return deny(400, 'Yêu cầu không hợp lệ');
    await init();
    const ip = ctx.ip || '?';

    // ----- đăng nhập / đăng xuất -----
    if (p === '/api/auth/student' && m === 'POST') {
      const b = await readJson(req, 4e3);
      const code = String(b.classCode || '').trim().toUpperCase(), pin = String(b.pin || '').trim().toUpperCase();
      if (await tooMany([['ip:' + ip, 20], ['cls:' + code, 30]])) return json(429, { error: 'Nhập sai quá nhiều lần. Em đợi 10 phút rồi thử lại, hoặc nhờ thầy cô kiểm tra thẻ nhé.' });
      const st = await store.get('SELECT s.id FROM students s JOIN classes c ON c.id = s.class_id WHERE upper(c.code) = ? AND s.pin = ?', code, pin);
      if (!st) { await fail(['ip:' + ip, 'cls:' + code]); return json(401, { error: 'Mã lớp hoặc mã PIN chưa đúng, em kiểm tra lại thẻ nhé.' }); }
      const c = await startSession('hs', st.id, ctx);
      return json(200, await bundle({ role: 'hs', user_id: st.id }), { 'Set-Cookie': c });
    }
    if (p === '/api/auth/teacher' && m === 'POST') {
      const b = await readJson(req, 4e3);
      const email = String(b.email || '').trim().toLowerCase();
      if (await tooMany([['ip:' + ip, 20], ['gv:' + email, 8]])) return json(429, { error: 'Đăng nhập sai quá nhiều lần. Thầy cô đợi 10 phút rồi thử lại.' });
      const t = await store.get('SELECT id, pass FROM teachers WHERE email = ?', email);
      if (!t || !(await checkPassword(b.password, t.pass))) { await fail(['ip:' + ip, 'gv:' + email]); return json(401, { error: 'Email hoặc mật khẩu chưa đúng.' }); }
      const c = await startSession('gv', t.id, ctx);
      return json(200, await bundle({ role: 'gv', user_id: t.id }), { 'Set-Cookie': c });
    }
    if (p === '/api/auth/parent' && m === 'POST') {
      const b = await readJson(req, 4e3);
      const code = String(b.parentCode || '').replace(/[\s-]/g, '').toUpperCase();
      if (await tooMany([['ip:' + ip, 20]])) return json(429, { error: 'Nhập sai quá nhiều lần. Anh/chị đợi 10 phút rồi thử lại.' });
      const st = await store.get('SELECT id FROM students WHERE parent_code = ?', code);
      if (!st) { await fail(['ip:' + ip]); return json(401, { error: 'Mã phụ huynh chưa đúng. Anh/chị kiểm tra lại thẻ phụ huynh do thầy cô gửi.' }); }
      const c = await startSession('ph', st.id, ctx);
      return json(200, await bundle({ role: 'ph', user_id: st.id }), { 'Set-Cookie': c });
    }
    if (p === '/api/auth/logout' && m === 'POST') {
      const t = cookieOf(req.headers.get('cookie')).hb_sid;
      if (t) await store.run('DELETE FROM sessions WHERE token = ?', await sha(t));
      return json(200, { ok: true }, { 'Set-Cookie': cookie('', 0, ctx.secure) });
    }

    const s = await sessionFromCookie(req.headers.get('cookie'));
    if (!s) return json(401, { error: 'Phiên đăng nhập đã hết, bạn đăng nhập lại nhé.' });
    if (p === '/api/me' && m === 'GET') {
      const bd = await bundle(s);
      if (!bd) return json(401, { error: 'Tài khoản không còn tồn tại' }, { 'Set-Cookie': cookie('', 0, ctx.secure) });
      return json(200, bd);
    }

    // ----- học sinh -----
    if (p.startsWith('/api/student/')) {
      if (s.role !== 'hs') return deny();
      const sid = s.user_id;
      if (p === '/api/student/progress' && m === 'PUT') {
        const b = await readJson(req, 400e3);
        if (!b.data || typeof b.data !== 'object') return json(400, { error: 'Thiếu dữ liệu' });
        const row = await store.get('SELECT data FROM progress WHERE student_id = ?', sid);
        const merged = mergeProgress(row ? JSON.parse(row.data) : {}, b.data);
        await store.run('INSERT INTO progress(student_id, data, updated_at) VALUES(?,?,?) ON CONFLICT(student_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at', sid, JSON.stringify(merged), now());
        return json(200, { ok: true, progress: await progressOf(sid) });
      }
      if (p === '/api/student/focus-log' && m === 'POST') {
        const b = await readJson(req, 4e3);
        const f = await store.get('SELECT enabled FROM focus WHERE student_id = ?', sid);
        if (f?.enabled) await store.run('INSERT INTO focus_log(id, student_id, left_at, back_at, seconds, page) VALUES(?,?,?,?,?,?)', id('f_'), sid, +b.leftAt || now(), +b.backAt || now(), Math.max(0, Math.min(86400, +b.seconds || 0)), String(b.page || '').slice(0, 80));
        return json(200, { ok: true });
      }
      return deny(404, 'Không có API này');
    }

    // ----- phụ huynh -----
    if (p.startsWith('/api/parent/')) {
      if (s.role !== 'ph') return deny();
      const sid = s.user_id;
      if (p === '/api/parent/consent' && m === 'POST') { await store.run('UPDATE students SET consent_at = COALESCE(consent_at, ?) WHERE id = ?', now(), sid); return json(200, { ok: true }); }
      if (p === '/api/parent/focus' && m === 'PUT') {
        const b = await readJson(req, 2e3);
        const on = b.on == null ? null : b.on ? 1 : 0, seen = b.seen == null ? null : Math.max(0, +b.seen || 0);
        const st = [['INSERT INTO focus(student_id, enabled, seen) VALUES(?,?,?) ON CONFLICT(student_id) DO UPDATE SET enabled = COALESCE(?, enabled), seen = COALESCE(?, seen)', sid, on ?? 0, seen ?? 0, on, seen]];
        if (b.clearLog) st.push(['DELETE FROM focus_log WHERE student_id = ?', sid]);
        await store.batch(st);
        return json(200, { ok: true });
      }
      if (p === '/api/parent/messages' && m === 'POST') {
        const b = await readJson(req, 4e3); const text = String(b.text || '').trim().slice(0, 1000);
        if (!text) return json(400, { error: 'Tin nhắn trống' });
        await store.run('INSERT INTO messages(id, student_id, sender, text, at, read) VALUES(?,?,?,?,?,0)', id('m_'), sid, 'ph', text, now());
        return json(200, { ok: true });
      }
      if (p === '/api/parent/messages/read' && m === 'POST') { await store.run("UPDATE messages SET read = 1 WHERE student_id = ? AND sender = 'gv'", sid); return json(200, { ok: true }); }
      return deny(404, 'Không có API này');
    }

    // ----- giáo viên -----
    if (p.startsWith('/api/teacher/')) {
      if (s.role !== 'gv') return deny();
      const tid = s.user_id;
      const parts = p.split('/').slice(3); // ['classes', ':id', 'students'] …
      const ownsClass = async (cid) => !!(await store.get('SELECT 1 AS ok FROM classes WHERE id = ? AND teacher_id = ?', cid, tid));
      const ownsStudent = async (sid) => !!(await store.get('SELECT 1 AS ok FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ? AND c.teacher_id = ?', sid, tid));
      if (p === '/api/teacher/classes' && m === 'POST') {
        const b = await readJson(req, 40e3);
        const name = cleanName(b.name, 12).toUpperCase(); if (!name) return json(400, { error: 'Thiếu tên lớp' });
        if (await store.get('SELECT 1 AS ok FROM classes WHERE teacher_id = ? AND name = ?', tid, name)) return json(409, { error: `Thầy cô đã có lớp ${name}.` });
        const names = (Array.isArray(b.students) ? b.students : []).map((x) => cleanName(x)).filter(Boolean).slice(0, 80);
        return json(200, { ok: true, classId: await createClass(tid, name, names) });
      }
      if (parts[0] === 'classes' && parts[2] === 'students' && m === 'POST') {
        if (!(await ownsClass(parts[1]))) return deny();
        const b = await readJson(req, 4e3); const name = cleanName(b.name); if (!name) return json(400, { error: 'Thiếu họ tên' });
        const { stmts, ids } = await studentInserts(parts[1], [name]);
        await store.batch(stmts);
        return json(200, { ok: true, studentId: ids[0] });
      }
      if (parts[0] === 'classes' && parts.length === 2 && m === 'DELETE') {
        if (!(await ownsClass(parts[1]))) return deny();
        await store.batch([["DELETE FROM sessions WHERE role IN ('hs','ph') AND user_id IN (SELECT id FROM students WHERE class_id = ?)", parts[1]], ['DELETE FROM classes WHERE id = ?', parts[1]]]);
        return json(200, { ok: true });
      }
      if (parts[0] === 'students' && parts[1]) {
        const sid = parts[1];
        if (!(await ownsStudent(sid))) return deny();
        // xóa học sinh = xóa hẳn mọi dữ liệu của em (tiến độ, thắc mắc, tin nhắn, nhật ký) và đăng xuất em + phụ huynh
        if (parts.length === 2 && m === 'DELETE') { await store.batch([["DELETE FROM sessions WHERE role IN ('hs','ph') AND user_id = ?", sid], ['DELETE FROM students WHERE id = ?', sid]]); return json(200, { ok: true }); }
        // cấp PIN mới (khi thẻ bị lộ / mất): PIN cũ hết hiệu lực và mọi máy đang đăng nhập bằng PIN cũ bị đăng xuất
        if (parts[2] === 'pin' && m === 'POST') {
          const st = await store.get('SELECT class_id FROM students WHERE id = ?', sid);
          const [pin] = await freshPins(st.class_id, 1);
          await store.batch([['UPDATE students SET pin = ? WHERE id = ?', pin, sid], ["DELETE FROM sessions WHERE role = 'hs' AND user_id = ?", sid]]);
          return json(200, { ok: true, pin });
        }
        if (parts[2] === 'parent-code' && m === 'POST') {
          const [code] = await freshParentCodes(1);
          await store.batch([['UPDATE students SET parent_code = ? WHERE id = ?', code, sid], ["DELETE FROM sessions WHERE role = 'ph' AND user_id = ?", sid]]);
          return json(200, { ok: true, parentCode: code });
        }
        if (parts[2] === 'reply' && m === 'POST') {
          const b = await readJson(req, 6e3);
          const noteId = String(b.noteId || '').slice(0, 40); if (!noteId) return json(400, { error: 'Thiếu mã thắc mắc' });
          const old = await store.get('SELECT * FROM replies WHERE student_id = ? AND note_id = ?', sid, noteId);
          const reply = b.reply != null && String(b.reply).trim() ? String(b.reply).trim().slice(0, 1000) : old?.reply || null;
          const done = b.done !== false;
          await store.run('INSERT INTO replies(student_id, note_id, reply, status, reply_at, answered_at) VALUES(?,?,?,?,?,?) ON CONFLICT(student_id, note_id) DO UPDATE SET reply = excluded.reply, status = excluded.status, reply_at = excluded.reply_at, answered_at = excluded.answered_at',
            sid, noteId, reply, done ? 'answered' : 'open', reply !== old?.reply ? now() : old?.reply_at || null, done ? now() : null);
          return json(200, { ok: true });
        }
        if (parts[2] === 'messages' && m === 'POST') {
          const b = await readJson(req, 4e3); const text = String(b.text || '').trim().slice(0, 1000);
          if (!text) return json(400, { error: 'Tin nhắn trống' });
          await store.run('INSERT INTO messages(id, student_id, sender, text, at, read) VALUES(?,?,?,?,?,0)', id('m_'), sid, 'gv', text, now());
          return json(200, { ok: true });
        }
        if (parts[2] === 'messages-read' && m === 'POST') { await store.run("UPDATE messages SET read = 1 WHERE student_id = ? AND sender = 'ph'", sid); return json(200, { ok: true }); }
        return deny(404, 'Không có API này');
      }
      if (p === '/api/teacher/assignments' && m === 'POST') {
        const b = await readJson(req, 4e3);
        if (!(await ownsClass(b.classId))) return deny();
        const aid = id('a_');
        await store.run('INSERT INTO assignments(id, class_id, lesson_id, due, note, created_at) VALUES(?,?,?,?,?,?)', aid, b.classId, String(b.lessonId || '').slice(0, 20), String(b.due || '').slice(0, 10), String(b.note || '').slice(0, 200), now());
        return json(200, { ok: true, id: aid });
      }
      if (parts[0] === 'assignments' && parts[1] && m === 'DELETE') {
        const a = await store.get('SELECT a.id FROM assignments a JOIN classes c ON c.id = a.class_id WHERE a.id = ? AND c.teacher_id = ?', parts[1], tid);
        if (!a) return deny();
        await store.run('DELETE FROM assignments WHERE id = ?', parts[1]); return json(200, { ok: true });
      }
      if (p === '/api/teacher/password' && m === 'POST') {
        const b = await readJson(req, 4e3);
        const t = await store.get('SELECT pass FROM teachers WHERE id = ?', tid);
        if (!(await checkPassword(b.old, t.pass))) return json(401, { error: 'Mật khẩu hiện tại chưa đúng.' });
        if (String(b.new || '').length < 8) return json(400, { error: 'Mật khẩu mới cần ít nhất 8 kí tự.' });
        const mine = await sha(cookieOf(req.headers.get('cookie')).hb_sid);
        await store.batch([['UPDATE teachers SET pass = ? WHERE id = ?', await hashPassword(b.new, ITER), tid], ["DELETE FROM sessions WHERE role = 'gv' AND user_id = ? AND token != ?", tid, mine]]);
        return json(200, { ok: true });
      }
      return deny(404, 'Không có API này');
    }
    return null;
  }

  const teacherCount = async () => { await init(); return (await store.get('SELECT count(*) AS n FROM teachers')).n; };
  return { handle, session: sessionFromCookie, teacherCount, init };
}
