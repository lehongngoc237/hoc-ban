// store.js — dữ liệu dùng chung cho 3 vai trò (Học sinh · Giáo viên · Phụ huynh).
// Bản chạy thử lưu trong localStorage của trình duyệt: mọi thay đổi phát sự kiện 'store' (cùng tab)
// và sự kiện 'storage' của trình duyệt (tab khác), nên 3 góc nhìn luôn thấy dữ liệu mới nhất.
// Muốn dùng thật cho nhiều máy: thay các hàm read/write bên dưới bằng gọi API máy chủ.

const SKEY = 'goc-phan-tu.school';
const LEGACY = 'goc-phan-tu.progress'; // tiến độ cũ trên máy này → thuộc về học sinh s1
const pkey = (id) => (id === 's1' ? LEGACY : `${LEGACY}.${id}`);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const emit = (what) => document.dispatchEvent(new CustomEvent('store', { detail: what }));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const PIN_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ O/0, I/1/L dễ nhầm
export const makePin = () => Array.from({ length: 6 }, () => PIN_CH[Math.floor(Math.random() * PIN_CH.length)]).join('');

let C = null; // học liệu
export function init(content) { C = content; seedIfNeeded(); }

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
  write(pkey(id), P); emit(what);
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
export function answerNote(studentId, noteId, { reply, done = true }) {
  const P = loadProgress(studentId);
  const n = P.$.notes.find((x) => x.id === noteId); if (!n) return;
  if (reply != null && reply.trim()) { n.reply = reply.trim(); n.replyAt = Date.now(); }
  if (done) { n.status = 'answered'; n.answeredAt = Date.now(); } else n.status = 'open';
  write(pkey(studentId), P); emit('notes');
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
export function addAssignment(a) { const s = school(); s.assignments.unshift({ id: uid(), createdAt: Date.now(), ...a }); saveSchool(s, 'assign'); }
export function removeAssignment(id) { const s = school(); s.assignments = s.assignments.filter((a) => a.id !== id); saveSchool(s, 'assign'); }

// ---------------- TIN NHẮN PHỤ HUYNH ↔ GIÁO VIÊN ----------------
export const messages = (studentId) => (school()?.messages || []).filter((m) => !studentId || m.studentId === studentId);
export function sendMessage(m) { const s = school(); s.messages.push({ id: uid(), at: Date.now(), read: false, ...m }); saveSchool(s, 'msg'); }
export function markRead(studentId, from) {
  const s = school(); let changed = false;
  s.messages.forEach((m) => { if (m.studentId === studentId && m.from === from && !m.read) { m.read = true; changed = true; } });
  if (changed) saveSchool(s, 'msg');
}

// ---------------- GIỜ HỌC TẬP TRUNG ----------------
export const focus = () => school()?.focus || { on: false, log: [], seen: 0 };
export function setFocus(patch) { const s = school(); s.focus = { ...focus(), ...patch }; saveSchool(s, 'focus'); }
let leftAt = null;
export function watchVisibility(onReturn) {
  document.addEventListener('visibilitychange', () => {
    const f = focus(); if (!f.on) { leftAt = null; return; }
    if (document.hidden) leftAt = { at: Date.now(), page: location.hash || '#/' };
    else if (leftAt) {
      const back = Date.now();
      const entry = { id: uid(), studentId: currentId(), leftAt: leftAt.at, backAt: back, seconds: Math.round((back - leftAt.at) / 1000), page: leftAt.page };
      leftAt = null;
      setFocus({ log: [...focus().log, entry].slice(-100) });
      onReturn?.(entry);
    }
  });
}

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
