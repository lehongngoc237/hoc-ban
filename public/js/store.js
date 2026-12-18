// store.js — dữ liệu dùng chung cho 3 vai trò (Học sinh · Giáo viên · Phụ huynh).
// Có 2 chế độ:
//  • Bản chạy thử (không có máy chủ, VD bản xem trước): dữ liệu nằm trong localStorage của trình duyệt; mọi thay đổi phát
//    sự kiện 'store' (cùng tab) và 'storage' (tab khác), nên 3 góc nhìn luôn thấy dữ liệu mới nhất.
//  • Có máy chủ (/api/config → accounts): dữ liệu thật nằm trên máy chủ (lib/accounts.js). Trình duyệt chỉ giữ bản sao trong
//    bộ nhớ của tab (mất khi đăng xuất / đóng tab), mỗi thay đổi được gửi lên máy chủ, máy chủ kiểm tra quyền từng lệnh.
import * as Api from './api.js';

const SKEY = 'goc-phan-tu.school';
const LEGACY = 'goc-phan-tu.progress'; // tiến độ cũ trên máy này → thuộc về học sinh s1
const pkey = (id) => (id === 's1' ? LEGACY : `${LEGACY}.${id}`);
let MEM = null; // chế độ máy chủ: bản sao dữ liệu trong bộ nhớ (không ghi dữ liệu của người khác xuống máy)
const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
const read = (k, d) => {
  if (MEM) return MEM.has(k) ? clone(MEM.get(k)) : d;
  try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; }
};
const write = (k, v) => {
  if (MEM) { MEM.set(k, clone(v)); return; }
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};
export const serverMode = () => !!MEM;
export function useServer() { MEM = new Map(); Api.enable(true); }
export const emit = (what) => document.dispatchEvent(new CustomEvent('store', { detail: what }));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const PIN_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ O/0, I/1/L dễ nhầm
export const makePin = () => Array.from({ length: 6 }, () => PIN_CH[Math.floor(Math.random() * PIN_CH.length)]).join('');

let C = null; // học liệu
export function init(content) { C = content; if (!MEM) seedIfNeeded(); }

// ---------------- TRƯỜNG / LỚP ----------------
export const school = () => read(SKEY, null);
export function saveSchool(s, what = 'school') { write(SKEY, s); emit(what); }
export const classes = () => school()?.classes || [];
export const allStudents = () => classes().flatMap((c) => c.students.map((s) => ({ ...s, classId: c.id, className: c.name, classCode: c.code })));
export const student = (id) => allStudents().find((s) => s.id === id);
export const currentId = () => school()?.current || 's1';
export function setCurrent(id) { const s = school(); s.current = id; saveSchool(s, 'login'); }
export function loginWith(code, pin) {
  const k = code.trim().toUpperCase();
  const c = classes().find((x) => x.code.toUpperCase() === k || x.name.toUpperCase() === k); // nhận cả "7A1" lẫn "7A1-PT"
  const st = c?.students.find((x) => x.pin === pin.trim().toUpperCase());
  if (st) setCurrent(st.id);
  return st || null;
}

// ---------------- TIẾN ĐỘ HỌC SINH ----------------
const blankLesson = () => ({ seen: [], checks: {}, quiz: null, understood: '', questions: '' });
export function loadProgress(id = currentId()) {
  const P = read(pkey(id), {});
  P.$ ||= { attempts: {}, days: [], notes: [], fixed: 0, lastAt: 0 };
  P.$.attempts ||= {}; P.$.days ||= []; P.$.notes ||= []; P.$.fixed ||= 0;
  // chuyển thắc mắc dạng chữ (bản cũ) thành từng mục có thể giải đáp
  let migrated = false;
  for (const l of C?.lessons || []) {
    const p = P[l.id];
    if (p?.questions?.trim()) {
      p.questions.split('\n').map((t) => t.replace(/^[•\-\s]+/, '').trim()).filter(Boolean)
        .forEach((text) => P.$.notes.push({ id: uid(), lessonId: l.id, stepId: 'chung', text, at: Date.now(), status: 'open' }));
      p.questions = ''; migrated = true;
    }
  }
  if (migrated) write(pkey(id), P); // giữ mã thắc mắc ổn định để giáo viên phản hồi
  return P;
}
export function saveProgress(id, P, what = 'progress') {
  P.$.lastAt = Date.now();
  const d = today(); if (!P.$.days.includes(d)) P.$.days.push(d);
  write(pkey(id), P); progressChanged(id); emit(what);
}
export const lessonOf = (P, lid) => (P[lid] ||= blankLesson());

// Ghi một lần trả lời (câu kiểm tra nhanh, câu thử sức, câu luyện lại)
export function recordAttempt(P, { key, lessonId, stepId, ok }) {
  const a = (P.$.attempts[key] ||= { lessonId, stepId, ok: null, wrong: 0, tries: 0 });
  if (ok && a.ok === false) P.$.fixed++; // sửa được câu từng sai
  a.tries++; if (!ok) a.wrong++;
  a.ok = ok; a.at = Date.now();
}

// Sổ chuẩn bị: thắc mắc theo bài & bước
export function addNote(P, { lessonId, stepId = 'chung', text }) {
  P.$.notes.push({ id: uid(), lessonId, stepId, text: text.trim(), at: Date.now(), status: 'open' });
}
// Giáo viên phản hồi / đánh dấu đã giải đáp (ghi thẳng vào sổ của học sinh)
export async function answerNote(studentId, noteId, { reply, done = true }) {
  const P = loadProgress(studentId);
  const n = P.$.notes.find((x) => x.id === noteId); if (!n) return;
  if (reply != null && reply.trim()) { n.reply = reply.trim(); n.replyAt = Date.now(); }
  if (done) { n.status = 'answered'; n.answeredAt = Date.now(); } else n.status = 'open';
  write(pkey(studentId), P); emit('notes');
  if (MEM) return Api.post(`/api/teacher/students/${encodeURIComponent(studentId)}/reply`, { noteId, reply: reply ?? null, done }).catch(fail);
}

// ---------------- THỐNG KÊ ----------------
// Thử sức: mỗi lượt rút ngẫu nhiên QUIZ_N câu từ ngân hàng của bài; cần đúng ≥ 75% (3/4) mới tính hoàn thành.
export const quizSize = (l) => Math.min(l.quizSize || 4, l.quiz.length);
export const quizPass = (l) => Math.ceil(quizSize(l) * 0.75);
export const quizPassed = (p, l) => p.quiz != null && p.quiz >= quizPass(l);
export function lessonPct(P, l) {
  const p = P[l.id] || blankLesson();
  const total = l.slides.length * 2 + 1;
  const done = p.seen.filter((x) => l.slides.some((s) => s.id === x)).length + Object.values(p.checks).filter(Boolean).length + (quizPassed(p, l) ? 1 : 0);
  return Math.min(100, Math.round((done / total) * 100));
}
export const stepTitle = (lid, sid) => {
  const l = C.lessons.find((x) => x.id === lid);
  if (!l) return sid;
  if (sid === 'warm') return 'Khởi động';
  if (sid === 'quiz') return 'Thử sức';
  if (sid === 'chung') return 'Câu hỏi chung';
  const i = l.slides.findIndex((s) => s.id === sid);
  return i >= 0 ? `Bước ${i + 1}: ${l.slides[i].title}` : sid;
};
// Tìm câu hỏi theo khóa "bai5:b5s1" (kiểm tra nhanh) hoặc "bai5:q2" (thử sức)
export function itemByKey(key) {
  const [lid, rest] = key.split(':');
  const l = C.lessons.find((x) => x.id === lid); if (!l) return null;
  const m = rest.match(/^q(\d+)$/);
  if (m) return l.quiz[+m[1]] ? { q: l.quiz[+m[1]], lesson: l, stepId: 'quiz' } : null;
  const s = l.slides.find((x) => x.id === rest);
  return s?.check ? { q: s.check, lesson: l, stepId: s.id } : null;
}
export function streak(days) {
  const set = new Set(days); let n = 0; const d = new Date();
  if (!set.has(today(d))) d.setDate(d.getDate() - 1); // chưa học hôm nay thì tính đến hôm qua
  while (set.has(today(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export const LEVELS = [[0, 'Hạt nguyên tử'], [30, 'Phân tử nhỏ'], [60, 'Nhà hóa học nhí'], [100, 'Bậc thầy liên kết'], [150, 'Ngôi sao Chủ đề 2']];
export function stats(P) {
  const lessons = C.lessons.map((l) => {
    const p = P[l.id] || blankLesson();
    return { id: l.id, code: l.code, title: l.title, color: l.color, pct: lessonPct(P, l), quiz: p.quiz, quizMax: quizSize(l), started: p.seen.length > 0 };
  });
  const pct = Math.round(lessons.reduce((t, x) => t + x.pct, 0) / lessons.length);
  const wrong = Object.entries(P.$.attempts).filter(([, a]) => a.ok === false).map(([key, a]) => ({ key, ...a }));
  const seen = C.lessons.reduce((t, l) => t + (P[l.id]?.seen || []).filter((x) => x !== 'warm').length, 0);
  const checksOk = C.lessons.reduce((t, l) => t + Object.values(P[l.id]?.checks || {}).filter(Boolean).length, 0);
  const quizPts = lessons.reduce((t, x) => t + (x.quiz || 0), 0);
  const notes = P.$.notes.length;
  const st = streak(P.$.days);
  const stars = seen + checksOk * 2 + quizPts * 2 + Math.min(notes, 9) + P.$.fixed * 3 + Math.min(st, 7);
  const lvl = [...LEVELS].reverse().find(([s]) => stars >= s);
  const nextLvl = LEVELS.find(([s]) => s > stars);
  const badges = [
    ...lessons.map((x) => ({ id: 'done-' + x.id, icon: '🏅', name: `Hoàn thành ${x.code}`, got: x.pct === 100, how: `Xem hết các bước, làm đúng câu kiểm tra nhanh và nộp Thử sức ${x.code}` })),
    { id: 'all', icon: '🏆', name: 'Chinh phục Chủ đề 2', got: pct === 100, how: 'Hoàn thành cả 3 bài' },
    { id: 'streak3', icon: '🔥', name: 'Chuỗi 3 ngày', got: st >= 3, how: 'Học 3 ngày liên tiếp' },
    { id: 'fixer', icon: '🛠️', name: 'Thợ sửa lỗi', got: P.$.fixed >= 3, how: 'Luyện lại và sửa đúng 3 câu từng sai' },
    { id: 'asker', icon: '❓', name: 'Người hay hỏi', got: notes >= 3, how: 'Ghi 3 thắc mắc vào Sổ chuẩn bị' },
  ];
  return { lessons, pct, wrong, stars, level: lvl[1], levelFrom: lvl[0], levelTo: nextLvl?.[0] ?? null, nextName: nextLvl?.[1], streak: st, badges, fixed: P.$.fixed, openNotes: P.$.notes.filter((n) => n.status !== 'answered').length, breakdown: { seen, checksOk, quizPts, notes: Math.min(notes, 9), fixed: P.$.fixed, streak: Math.min(st, 7) } };
}

// ---------------- GIAO BÀI ----------------
export const assignments = (classId) => (school()?.assignments || []).filter((a) => !classId || a.classId === classId);
export async function addAssignment(a) {
  if (MEM) { await Api.post('/api/teacher/assignments', a); return pull(); }
  const s = school(); s.assignments.unshift({ id: uid(), createdAt: Date.now(), ...a }); saveSchool(s, 'assign');
}
export async function removeAssignment(id) {
  const s = school(); s.assignments = s.assignments.filter((a) => a.id !== id); saveSchool(s, 'assign');
  if (MEM) { await Api.del(`/api/teacher/assignments/${encodeURIComponent(id)}`).catch(fail); return pull(); }
}

// ---------------- TIN NHẮN PHỤ HUYNH ↔ GIÁO VIÊN ----------------
export const messages = (studentId) => (school()?.messages || []).filter((m) => !studentId || m.studentId === studentId);
export async function sendMessage(m) {
  const s = school(); s.messages.push({ id: uid(), at: Date.now(), read: false, ...m }); saveSchool(s, 'msg');
  if (!MEM) return;
  if (m.from === 'ph') await Api.post('/api/parent/messages', { text: m.text }).catch(fail);
  else await Api.post(`/api/teacher/students/${encodeURIComponent(m.studentId)}/messages`, { text: m.text }).catch(fail);
  return pull();
}
export function markRead(studentId, from) {
  const s = school(); let changed = false;
  s.messages.forEach((m) => { if (m.studentId === studentId && m.from === from && !m.read) { m.read = true; changed = true; } });
  if (!changed) return;
  saveSchool(s, 'msg');
  if (MEM) (from === 'gv' ? Api.post('/api/parent/messages/read') : Api.post(`/api/teacher/students/${encodeURIComponent(studentId)}/messages-read`)).catch(() => {});
}

// ---------------- GIỜ HỌC TẬP TRUNG ----------------
export const focus = () => school()?.focus || { on: false, log: [], seen: 0 };
// Phụ huynh bật/tắt, đánh dấu đã xem ({ on } / { seen })
export async function setFocus(patch) {
  const s = school(); s.focus = { ...focus(), ...patch }; saveSchool(s, 'focus');
  if (MEM) { await Api.put('/api/parent/focus', patch).catch(fail); return pull(); }
}
export async function clearFocusLog(studentId) {
  const s = school(); const f = focus(); s.focus = { ...f, log: f.log.filter((x) => x.studentId !== studentId), seen: 0 }; saveSchool(s, 'focus');
  if (MEM) { await Api.put('/api/parent/focus', { seen: 0, clearLog: true }).catch(fail); return pull(); }
}
// Học sinh rời trang rồi quay lại trong giờ tập trung → ghi nhật ký
function logFocus(entry) {
  const s = school(); const f = focus(); s.focus = { ...f, log: [...f.log, entry].slice(-100) }; saveSchool(s, 'focus');
  if (MEM) Api.post('/api/student/focus-log', entry).catch(() => {});
}
let leftAt = null;
export function watchVisibility(onReturn) {
  document.addEventListener('visibilitychange', () => {
    const f = focus(); if (!f.on) { leftAt = null; return; }
    if (MEM && me()?.role !== 'hs') return;
    if (document.hidden) leftAt = { at: Date.now(), page: location.hash || '#/' };
    else if (leftAt) {
      const back = Date.now();
      const entry = { id: uid(), studentId: currentId(), leftAt: leftAt.at, backAt: back, seconds: Math.round((back - leftAt.at) / 1000), page: leftAt.page };
      leftAt = null;
      logFocus(entry);
      onReturn?.(entry);
    }
  });
}

// ---------------- QUYỀN RIÊNG TƯ: phụ huynh đồng ý cho xử lí dữ liệu của con (Nghị định 13/2023/NĐ-CP) ----------------
export function consentAt(studentId = currentId()) {
  if (MEM) return me()?.role === 'ph' ? (me().consent ? me().consentAt || 1 : 0) : student(studentId)?.consentAt || 0;
  return school()?.consent?.[studentId] || 0;
}
export async function giveConsent(studentId = currentId()) {
  if (MEM) { await Api.post('/api/parent/consent'); return pull(); }
  const s = school(); s.consent = { ...(s.consent || {}), [studentId]: Date.now() }; saveSchool(s, 'consent');
}

// ---------------- GIÁO VIÊN: LỚP & HỌC SINH ----------------
// Bản chạy thử sửa thẳng localStorage; có máy chủ thì gửi lệnh rồi tải lại dữ liệu (máy chủ cấp mã lớp, PIN, mã phụ huynh).
export async function createClass(name, names = []) {
  name = String(name).trim().toUpperCase();
  if (MEM) { const r = await Api.post('/api/teacher/classes', { name, students: names }); await pull(); return classes().find((c) => c.id === r.classId); }
  const s = school();
  if (s.classes.some((c) => c.name === name)) throw new Error(`Đã có lớp ${name}.`);
  const c = { id: 'c' + uid(), name, code: `${name}-PT`, teacher: C?.site.teacher || 'Giáo viên KHTN', students: names.map((n) => ({ id: 's' + uid(), name: n, pin: makePin() })) };
  s.classes.push(c); saveSchool(s);
  return c;
}
export async function addStudent(classId, name) {
  if (MEM) { await Api.post(`/api/teacher/classes/${encodeURIComponent(classId)}/students`, { name }); return pull(); }
  const s = school(); s.classes.find((x) => x.id === classId).students.push({ id: 's' + uid(), name, pin: makePin() }); saveSchool(s);
}
export async function renewPin(studentId) {
  if (MEM) { const r = await Api.post(`/api/teacher/students/${encodeURIComponent(studentId)}/pin`); await pull(); return r.pin; }
  const s = school(); const st = s.classes.flatMap((c) => c.students).find((x) => x.id === studentId); st.pin = makePin(); saveSchool(s);
  return st.pin;
}
export async function renewParentCode(studentId) {
  if (!MEM) return null;
  const r = await Api.post(`/api/teacher/students/${encodeURIComponent(studentId)}/parent-code`); await pull(); return r.parentCode;
}
export async function removeStudent(studentId) {
  if (MEM) { await Api.del(`/api/teacher/students/${encodeURIComponent(studentId)}`); return pull(); }
  const s = school(); s.classes.forEach((c) => { c.students = c.students.filter((x) => x.id !== studentId); }); saveSchool(s);
}
export async function changePassword(oldPw, newPw) { if (MEM) return Api.post('/api/teacher/password', { old: oldPw, new: newPw }); }
// Mã phụ huynh "PHK3M9QZ" → "PH-K3M-9QZ" cho dễ đọc
export const fmtParentCode = (c) => (c ? `${c.slice(0, 2)}-${c.slice(2, 5)}-${c.slice(5)}` : '');

// ---------------- DỮ LIỆU MẪU LỚP 7A1 ----------------
export function resetDemo() { localStorage.removeItem(SKEY); for (let i = 2; i <= 7; i++) localStorage.removeItem(pkey('s' + i)); seedIfNeeded(); emit('school'); }
function seedIfNeeded() {
  if (school()) return;
  const H = 3600e3, D = 24 * H, now = Date.now();
  const names = ['Nguyễn Minh Anh', 'Trần Gia Bảo', 'Lê Khánh Linh', 'Phạm Đức Huy', 'Võ Thảo Vy', 'Đặng Quốc Khang'];
  const s = {
    current: 's1',
    classes: [{ id: 'c7a1', name: '7A1', code: '7A1-PT', teacher: C?.site.teacher || 'Giáo viên KHTN', sample: true, students: names.map((n, i) => ({ id: 's' + (i + 1), name: n, pin: makePin(), sample: i > 0 })) }],
    assignments: [{ id: uid(), classId: 'c7a1', lessonId: 'bai5', due: today(new Date(now + 2 * D)), note: 'Xem hết 4 bước và làm Thử sức trước tiết học.', createdAt: now - 2 * D }],
    messages: [
      { id: uid(), studentId: 's3', from: 'ph', text: 'Chào cô, tối qua Linh học Bài 6 nhưng còn lúng túng phần liên kết cộng hóa trị. Cô lưu ý giúp em nhé.', at: now - 20 * H, read: false },
    ],
    focus: { on: false, log: [], seen: 0 },
  };
  write(SKEY, s);
  const days = (n) => Array.from({ length: n }, (_, i) => today(new Date(now - i * D)));
  const L = (lid, seenN, checks, quiz) => {
    const l = C.lessons.find((x) => x.id === lid);
    return { seen: ['warm', ...l.slides.slice(0, seenN).map((x) => x.id)], checks: Object.fromEntries(checks.map((sid) => [sid, true])), quiz, understood: '', questions: '' };
  };
  const att = (list) => Object.fromEntries(list.map(([key, ok, wrong]) => { const [lid, r] = key.split(':'); return [key, { lessonId: lid, stepId: /^q\d/.test(r) ? 'quiz' : r, ok, wrong, tries: wrong + (ok ? 1 : 0), at: now - 30 * H }]; }));
  const note = (lessonId, stepId, text, ago, extra = {}) => ({ id: uid(), lessonId, stepId, text, at: now - ago * H, status: 'open', ...extra });
  const sample = {
    s2: { bai5: L('bai5', 4, ['b5s1', 'b5s2', 'b5s3', 'b5s4'], 4), bai6: L('bai6', 2, ['b6s2'], null),
      $: { attempts: att([['bai6:b6s1', false, 1], ['bai5:q1', true, 0]]), days: days(3), fixed: 1, lastAt: now - 5 * H,
        notes: [note('bai6', 'b6s2', 'Vì sao Na nhường 1 electron mà không nhận thêm 7 electron cho đủ 8?', 6), note('bai5', 'b5s3', 'Kim cương và than chì đều là carbon, vậy chúng là một chất hay hai chất?', 40, { status: 'answered', reply: 'Câu hỏi rất hay! Đó là hai đơn chất khác nhau của cùng nguyên tố carbon – lên lớp cô sẽ cho xem mô hình nhé.', replyAt: now - 30 * H })] } },
    s3: { bai5: L('bai5', 4, ['b5s1', 'b5s2', 'b5s4'], 3), bai6: L('bai6', 4, ['b6s2'], 2),
      $: { attempts: att([['bai5:b5s3', false, 2], ['bai5:q2', false, 1], ['bai6:q0', false, 1], ['bai6:q2', false, 1], ['bai6:b6s3', false, 1]]), days: days(2), fixed: 0, lastAt: now - 22 * H,
        notes: [note('bai6', 'b6s3', 'Cặp electron dùng chung thuộc về nguyên tử nào ạ?', 23), note('bai6', 'b6s2', 'Ion có khác nguyên tử không? Ion còn là nguyên tố đó nữa không?', 22), note('bai5', 'b5s3', 'Khí hiếm có phải đơn chất không, vì nó chỉ có 1 nguyên tử?', 47)] } },
    s4: { bai5: L('bai5', 2, [], null),
      $: { attempts: att([['bai5:b5s2', false, 2]]), days: [today(new Date(now - 3 * D))], fixed: 0, lastAt: now - 3 * D,
        notes: [note('bai5', 'b5s2', 'amu là viết tắt của chữ gì ạ? Một amu nặng bao nhiêu gam?', 72)] } },
    s5: { bai5: L('bai5', 4, ['b5s1', 'b5s2', 'b5s3', 'b5s4'], 4), bai6: L('bai6', 4, ['b6s1', 'b6s2', 'b6s3', 'b6s4'], 4), bai7: L('bai7', 4, ['b7s1', 'b7s2', 'b7s3'], 3),
      $: { attempts: att([['bai7:q3', false, 1], ['bai7:b7s4', false, 1], ['bai6:b6s3', true, 1]]), days: days(5), fixed: 2, lastAt: now - 2 * H,
        notes: [note('bai7', 'b7s4', 'Lưu huỳnh có nhiều hóa trị (II, IV, VI) thì lập công thức chọn hóa trị nào ạ?', 3), note('bai6', 'b6s3', 'Trong O2 hai nguyên tử dùng chung mấy cặp electron?', 26)] } },
    s6: { $: { attempts: {}, days: [], notes: [], fixed: 0, lastAt: 0 } },
  };
  for (const [id, P] of Object.entries(sample)) write(pkey(id), P);
}

// ======================= CHẾ ĐỘ MÁY CHỦ: tải, đồng bộ, đăng xuất =======================
let ME = null;                       // { role, name, studentId?, consent? } do máy chủ trả về
export const me = () => ME;
const CACHE = 'hoc-ban.cache';       // bản sao dữ liệu CỦA CHÍNH học sinh (không có PIN) → mở lại được khi mất mạng
const PENDING = 'hoc-ban.pending';   // tiến độ chưa gửi được lên máy chủ → gửi lại khi có mạng
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch {} };
const fail = (e) => { pull().catch(() => {}); throw e; }; // lệnh ghi bị từ chối → tải lại để bỏ thay đổi tạm
const sync = { dirty: false, ver: 0, timer: 0, busy: false, retry: 0, state: 'ok' };
const syncState = (st) => { if (sync.state !== st) { sync.state = st; document.dispatchEvent(new CustomEvent('hb-sync', { detail: st })); } };
export const syncStatus = () => sync.state;

// lấy phản hồi của thầy cô (ở bản máy chủ) gắn vào sổ thắc mắc trên máy
function withReplies(local, server) {
  const byId = new Map((server?.$?.notes || []).map((n) => [n.id, n]));
  (local?.$?.notes || []).forEach((n) => {
    const s = byId.get(n.id);
    if (s) Object.assign(n, { reply: s.reply, replyAt: s.replyAt, status: s.status, answeredAt: s.answeredAt });
  });
  return local;
}
let lastSig = '';
// Nạp gói dữ liệu từ máy chủ vào bộ nhớ của tab
export function hydrate(b, { quiet = false } = {}) {
  if (!MEM || !b?.school || !b.me) return;
  ME = b.me;
  const sid = ME.studentId;
  const mine = ME.role === 'hs' && sync.dirty ? MEM.get(pkey(sid)) : null; // học sinh đang có thay đổi chưa gửi → giữ
  MEM.clear();
  MEM.set(SKEY, b.school);
  for (const [id, P] of Object.entries(b.progress || {})) MEM.set(pkey(id), P);
  if (mine) MEM.set(pkey(sid), withReplies(mine, b.progress?.[sid]));
  if (ME.role === 'hs') lsSet(CACHE, b);
  // chỉ báo vẽ lại khi có gì mới với người đang xem (với học sinh: bỏ qua tiến độ do chính mình vừa gửi)
  const sig = JSON.stringify(ME.role === 'hs' ? [b.me, b.school, (b.progress?.[sid]?.$?.notes || []).map((n) => [n.id, n.status, n.reply])] : b);
  if (sig !== lastSig) { lastSig = sig; if (!quiet) emit('sync'); }
}
let seqN = 0, applied = 0;
// Tải lại dữ liệu mới nhất (gói trả về sau cùng luôn thắng gói cũ hơn)
export async function pull() {
  if (!MEM || !ME) return;
  const n = ++seqN;
  const b = await Api.get('/api/me');
  if (n > applied) { applied = n; hydrate(b); }
}
// Mở trang: hỏi máy chủ "tôi là ai". Trả về tài khoản, hoặc null nếu chưa đăng nhập.
export async function boot() {
  try {
    const b = await Api.get('/api/me');
    hydrate(b, { quiet: true });
    resumePending();
    startPolling();
    return { ...ME };
  } catch (e) {
    const c = lsGet(CACHE);
    if (e.status === 0 && c?.me?.role === 'hs') { // mất mạng: học sinh vẫn học tiếp được, có mạng lại sẽ gửi
      hydrate(c, { quiet: true }); resumePending(); startPolling(); syncState('offline');
      return { ...ME, offline: true };
    }
    if (e.status === 401) forget();
    return e.status === 0 ? { error: e.message } : null;
  }
}
// Sau khi đăng nhập thành công: nạp gói dữ liệu đi kèm
export function signedIn(b) { lastSig = ''; seqN = applied = 0; hydrate(b, { quiet: true }); resumePending(); startPolling(); return { ...ME }; }
function resumePending() {
  const p = lsGet(PENDING);
  if (!p || ME?.role !== 'hs' || p.sid !== ME.studentId) { if (p && ME?.role === 'hs') lsDel(PENDING); return; }
  MEM.set(pkey(ME.studentId), withReplies(p.data, MEM.get(pkey(ME.studentId))));
  sync.dirty = true; sync.ver++; queueSync(50);
}

// ---- học sinh: gửi tiến độ lên máy chủ (gộp theo lô, tự gửi lại khi mất mạng) ----
function progressChanged(id) {
  if (!MEM || ME?.role !== 'hs' || id !== ME.studentId) return;
  sync.dirty = true; sync.ver++;
  lsSet(PENDING, { sid: id, data: MEM.get(pkey(id)) });
  syncState('saving');
  queueSync(1200);
}
function queueSync(ms) { clearTimeout(sync.timer); sync.timer = setTimeout(() => pushProgress(), ms); }
async function pushProgress({ keepalive = false } = {}) {
  if (!MEM || ME?.role !== 'hs' || !sync.dirty) return;
  if (sync.busy && !keepalive) { queueSync(700); return; }
  const sid = ME.studentId, ver = sync.ver;
  sync.busy = true;
  try {
    const r = await Api.call('PUT', '/api/student/progress', { data: MEM.get(pkey(sid)) }, { keepalive });
    sync.retry = 0;
    if (ver === sync.ver) { sync.dirty = false; MEM.set(pkey(sid), r.progress); lsDel(PENDING); syncState('ok'); }
    else queueSync(300);
  } catch (e) {
    if (e.status === 401 || e.status === 403) return;
    sync.retry = Math.min(sync.retry + 1, 5);
    syncState('offline');
    queueSync(Math.min(60e3, 2000 * 2 ** sync.retry));
  } finally { sync.busy = false; }
}
export const flush = () => (sync.dirty ? pushProgress() : Promise.resolve());

// ---- tự cập nhật: khi quay lại tab và định kì (thầy cô thấy bài làm mới, phụ huynh thấy phản hồi…) ----
let polling = false;
function startPolling() {
  if (polling) return; polling = true;
  const tick = () => { if (!document.hidden && ME) pull().then(() => { if (sync.state === 'offline' && !sync.dirty) syncState('ok'); }).catch(() => {}); };
  setInterval(tick, 45e3);
  addEventListener('focus', tick);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (sync.dirty) pushProgress({ keepalive: true }); } else tick();
  });
  addEventListener('pagehide', () => { if (sync.dirty) pushProgress({ keepalive: true }); });
  addEventListener('online', () => { if (sync.dirty) queueSync(100); tick(); });
}

// ---- đăng xuất: gửi nốt tiến độ, hủy phiên ở máy chủ, xóa sạch dữ liệu khỏi máy ----
function forget() {
  ME = null; lastSig = '';
  clearTimeout(sync.timer); Object.assign(sync, { dirty: false, busy: false, retry: 0 }); syncState('ok');
  MEM?.clear();
  lsDel(CACHE); lsDel(PENDING);
}
export async function logout() {
  if (!MEM) return;
  try { await Promise.race([flush(), new Promise((r) => setTimeout(r, 2500))]); } catch {}
  try { await Api.post('/api/auth/logout'); } catch {}
  forget();
}
// phiên hết hạn / tài khoản bị xóa (máy chủ trả 401)
export function expired() { forget(); }
