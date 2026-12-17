// teacher.js — Bàn làm việc của giáo viên: Lớp học · Giao bài & tiến độ · Sổ chuẩn bị cả lớp · Thẻ đăng nhập · Tin nhắn PH
import * as Store from './store.js';
import { esc } from './format.js';
import { toast } from './ptable.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
let C, main, tab, filterOpen = true, openSteps = new Set();
const ss = (k, d) => { try { return sessionStorage.getItem(k) ?? d; } catch { return d; } };
const keep = (k, v) => { try { sessionStorage.setItem(k, v); } catch {} };

export const ago = (t) => {
  if (!t) return 'chưa học';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'vừa xong'; if (m < 60) return `${m} phút trước`;
  const h = Math.round(m / 60); if (h < 24) return `${h} giờ trước`;
  return `${Math.round(h / 24)} ngày trước`;
};
export const fmtDate = (d) => { const [y, m, dd] = String(d).split('-'); return `${dd}/${m}/${y}`; };
const curClass = () => { const cs = Store.classes(); return cs.find((c) => c.id === ss('gv.class', '')) || cs[0]; };

// Vẽ lại khi dữ liệu đổi (HS làm bài, ghi thắc mắc, PH nhắn tin…) mà GV đang xem
document.addEventListener('store', () => { if (location.hash.startsWith('#/gv') && main && !document.activeElement?.closest?.('.gv-keep')) render(); });

export function viewTeacher(m, { C: content, tab: t }) {
  main = m; C = content; tab = t; render();
}

function render() {
  const cls = curClass();
  const cs = Store.classes();
  const unread = Store.messages().filter((x) => x.from === 'ph' && !x.read && cls?.students.some((s) => s.id === x.studentId)).length;
  main.innerHTML = `
  <div class="gv-head">
    <div><p class="kicker">Bàn làm việc của giáo viên · chuẩn bị tiết dạy</p><h1>${{ lop: 'Lớp học', giao: 'Giao bài chuẩn bị ở nhà', so: 'Tổng hợp Sổ chuẩn bị của cả lớp', the: 'Cấp thẻ đăng nhập', tin: 'Tin nhắn phụ huynh' }[tab] || 'Lớp học'}</h1></div>
    <div class="row">${cs.length > 1 ? `<select id="gvClass" class="inp sel" aria-label="Chọn lớp">${cs.map((c) => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>Lớp ${esc(c.name)}</option>`).join('')}</select>` : `<span class="pill">Lớp ${esc(cls?.name || '')} · mã ${esc(cls?.code || '')}</span>`}
      ${unread ? `<a class="pill warn" href="#/gv/tin">✉️ ${unread} tin nhắn mới</a>` : ''}</div>
  </div>
  <div id="gvBody"></div>
  <p class="tiny demo-note">Bản chạy thử: dữ liệu lớp ${esc(cls?.name || '')} (trừ học sinh đang học trên máy này) là dữ liệu mẫu, lưu trong trình duyệt. Mọi thay đổi của học sinh hiện ra ở đây ngay lập tức.</p>`;
  if ($('#gvClass')) $('#gvClass').onchange = (e) => { keep('gv.class', e.target.value); render(); };
  if (!cls) { $('#gvBody').innerHTML = '<div class="card">Chưa có lớp nào.</div>'; return; }
  ({ lop: tabClass, giao: tabAssign, so: tabNotebook, the: tabCards, tin: tabMessages }[tab] || tabClass)($('#gvBody'), cls);
}

// Số liệu của từng học sinh trong lớp
function roster(cls) {
  return cls.students.map((s) => {
    const P = Store.loadProgress(s.id);
    return { s, P, st: Store.stats(P), live: s.id === Store.currentId() };
  });
}

// ---------- LỚP HỌC ----------
function tabClass(box, cls) {
  const R = roster(cls);
  const avg = Math.round(R.reduce((t, r) => t + r.st.pct, 0) / (R.length || 1));
  const open = R.reduce((t, r) => t + r.st.openNotes, 0);
  const wrong = R.reduce((t, r) => t + r.st.wrong.length, 0);
  box.innerHTML = `
  <section class="kpis">
    <div class="card kpi"><small>Học sinh</small><b>${R.length}</b></div>
    <div class="card kpi"><small>Hoàn thành Chủ đề 2 (TB)</small><b>${avg}%</b></div>
    <div class="card kpi"><small>Thắc mắc chưa giải đáp</small><b>${open}</b><a href="#/gv/so">Xem sổ lớp →</a></div>
    <div class="card kpi"><small>Câu đang làm sai (cả lớp)</small><b>${wrong}</b></div>
  </section>
  <section class="card">
    <div class="sec-h"><h2>Danh sách lớp ${esc(cls.name)}</h2><span class="tiny">Mã lớp: <b>${esc(cls.code)}</b></span></div>
    <div class="scroll"><table class="gv-table">
      <thead><tr><th>Họ tên</th><th>Mã PIN</th><th>Chủ đề 2</th><th>⭐ Sao</th><th>🔥 Chuỗi</th><th>Câu còn sai</th><th>Thắc mắc mở</th><th>Hoạt động gần nhất</th><th><span class="sr-only">Thao tác</span></th></tr></thead>
      <tbody>${R.map(({ s, P, st, live }) => `<tr>
        <td><b>${esc(s.name)}</b>${live ? ' <span class="tag live">đang học trên máy này</span>' : s.sample ? ' <span class="tag">mẫu</span>' : ''}</td>
        <td><code class="pin">${s.pin}</code></td>
        <td><div class="mini-bar"><i style="width:${st.pct}%"></i></div><small>${st.pct}%</small></td>
        <td class="num">${st.stars}</td><td class="num">${st.streak}</td>
        <td class="num ${st.wrong.length ? 'bad' : ''}">${st.wrong.length}</td>
        <td class="num">${st.openNotes ? `<a href="#/gv/so">${st.openNotes}</a>` : 0}</td>
        <td>${ago(P.$.lastAt)}</td>
        <td class="acts"><button class="btn sm ghost" data-pin="${s.id}" title="Cấp mã PIN mới">↻ PIN</button>${live ? '' : `<button class="btn sm ghost" data-rm="${s.id}" title="Xóa khỏi lớp">✕</button>`}</td></tr>`).join('')}</tbody></table></div>
    <form class="row add-st gv-keep" id="addSt"><input class="inp" name="n" placeholder="Họ và tên học sinh mới" required maxlength="60"><button class="btn sm primary">+ Thêm học sinh</button></form>
  </section>
  <section class="two-col">
    <form class="card gv-keep" id="newClass"><h3>Tạo lớp mới</h3><label>Tên lớp</label><input class="inp" name="n" placeholder="VD: 7A2" required maxlength="12"><label>Danh sách học sinh (mỗi dòng một bạn)</label><textarea name="list" rows="4" placeholder="Nguyễn Văn A&#10;Trần Thị B"></textarea><button class="btn primary sm">Tạo lớp & cấp mã PIN</button></form>
    <div class="card"><h3>Lớp mẫu 7A1</h3><p class="tiny">Dữ liệu mẫu giúp thầy cô thử các tính năng. Đặt lại sẽ tạo lại lớp 7A1 với 6 học sinh mẫu và mã PIN mới (tiến độ của học sinh đang học trên máy này được giữ).</p>
      <button class="btn sm" id="reset">↺ Đặt lại lớp mẫu 7A1</button><p class="tiny" id="resetMsg"></p></div>
  </section>`;
  $('#addSt').onsubmit = (e) => {
    e.preventDefault(); document.activeElement?.blur(); const name = e.target.n.value.trim(); if (!name) return;
    const sc = Store.school(); const c = sc.classes.find((x) => x.id === cls.id);
    c.students.push({ id: 's' + Store.uid(), name, pin: Store.makePin() });
    Store.saveSchool(sc); toast(`Đã thêm ${name} và cấp mã PIN.`);
  };
  $$('[data-pin]', box).forEach((b) => (b.onclick = () => { const sc = Store.school(); const st = sc.classes.find((x) => x.id === cls.id).students.find((x) => x.id === b.dataset.pin); st.pin = Store.makePin(); Store.saveSchool(sc); toast(`Mã PIN mới của ${st.name}: ${st.pin}`); }));
  $$('[data-rm]', box).forEach((b) => (b.onclick = () => {
    if (b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = 'Xóa?'; b.classList.add('danger'); return; }
    const sc = Store.school(); const c = sc.classes.find((x) => x.id === cls.id); c.students = c.students.filter((x) => x.id !== b.dataset.rm); Store.saveSchool(sc);
  }));
  $('#newClass').onsubmit = (e) => {
    e.preventDefault(); document.activeElement?.blur(); const f = e.target; const name = f.n.value.trim().toUpperCase(); if (!name) return;
    const sc = Store.school();
    if (sc.classes.some((c) => c.name === name)) { toast(`Đã có lớp ${name}.`); return; }
    const id = 'c' + Store.uid();
    sc.classes.push({ id, name, code: `${name}-PT`, students: f.list.value.split('\n').map((x) => x.trim()).filter(Boolean).map((n) => ({ id: 's' + Store.uid(), name: n, pin: Store.makePin() })) });
    keep('gv.class', id); Store.saveSchool(sc); toast(`Đã tạo lớp ${name} – mã lớp ${name}-PT.`);
  };
  $('#reset').onclick = (e) => {
    const b = e.currentTarget;
    if (b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = 'Bấm lần nữa để đặt lại'; $('#resetMsg').textContent = 'Toàn bộ dữ liệu mẫu và mã PIN sẽ được tạo lại.'; return; }
    keep('gv.class', ''); Store.resetDemo(); toast('Đã tạo lại lớp mẫu 7A1.');
  };
}

// ---------- THẺ ĐĂNG NHẬP ----------
function tabCards(box, cls) {
  box.innerHTML = `
  <div class="card no-print"><p>Mỗi học sinh có <b>mã lớp</b> và <b>mã PIN 6 kí tự</b> – không cần email. Học sinh mở trang, bấm <b>“Học sinh: đăng nhập bằng thẻ”</b> trên Nhãn vở, nhập <b>Mã lớp</b> (VD: ${esc(cls.name)}) và <b>mã PIN</b> làm mã thẻ.</p>
    <div class="row"><button class="btn primary" id="printCards">🖨 In thẻ (${cls.students.length} thẻ)</button><span class="tiny">Mẹo: in khổ A4, mỗi trang 8 thẻ, cắt theo đường viền.</span></div></div>
  <div class="cards-print">${cls.students.map((s) => `
    <div class="login-card"><div class="lc-h"><img class="logo-s" src="img/logo.svg" alt=""><b>Học Bàn</b><small>Thẻ đăng nhập</small></div>
      <div class="lc-name">${esc(s.name)}</div>
      <div class="lc-row"><span>Mã lớp</span><b>${esc(cls.code)}</b></div>
      <div class="lc-row"><span>Mã PIN</span><b class="pin-big">${s.pin}</b></div>
      <p class="lc-f">Mở trang → “Học sinh: đăng nhập bằng thẻ” → nhập Mã lớp và Mã PIN (mã thẻ)</p></div>`).join('')}</div>`;
  $('#printCards').onclick = () => {
    document.body.classList.add('printing-cards');
    try { window.print(); } catch { toast('Trình duyệt này không cho in từ đây – hãy mở trang trong cửa sổ riêng.'); }
    setTimeout(() => document.body.classList.remove('printing-cards'), 500);
  };
}

// ---------- GIAO BÀI & TIẾN ĐỘ ----------
function tabAssign(box, cls) {
  const R = roster(cls);
  const due = new Date(); due.setDate(due.getDate() + 3);
  const list = Store.assignments(cls.id);
  box.innerHTML = `
  <form class="card asg-form gv-keep" id="asgForm"><h3>Giao bài mới cho lớp ${esc(cls.name)}</h3>
    <div class="row"><div><label for="gvL">Bài</label><select class="inp sel" id="gvL" name="l">${C.lessons.map((l) => `<option value="${l.id}">${esc(l.code)} – ${esc(l.title)}</option>`).join('')}</select></div>
    <div><label for="gvDue">Hạn nộp</label><input class="inp" type="date" id="gvDue" name="due" value="${Store.today(due)}" required></div>
    <div class="grow"><label for="gvNote">Lời dặn (không bắt buộc)</label><input class="inp" id="gvNote" name="note" maxlength="140" placeholder="VD: Xem hết các bước, ghi thắc mắc vào Sổ chuẩn bị"></div></div>
    <button class="btn primary">📌 Giao bài</button></form>
  ${list.length ? list.map((a) => assignmentCard(a, R)).join('') : '<div class="card empty"><p>Chưa giao bài nào. Chọn bài và hạn nộp ở trên.</p></div>'}`;
  $('#asgForm').onsubmit = (e) => {
    e.preventDefault(); document.activeElement?.blur(); const f = e.target;
    Store.addAssignment({ classId: cls.id, lessonId: f.l.value, due: f.due.value, note: f.note.value.trim() });
    toast('Đã giao bài – học sinh thấy ngay ở Trang chủ.');
  };
  $$('[data-rmasg]', box).forEach((b) => (b.onclick = () => {
    if (b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = 'Bấm lần nữa để xóa'; return; }
    Store.removeAssignment(b.dataset.rmasg);
  }));
}
function assignmentCard(a, R) {
  const l = C.lessons.find((x) => x.id === a.lessonId); if (!l) return '';
  const late = a.due < Store.today();
  const rows = R.map(({ s, P, live }) => {
    const pct = Store.lessonPct(P, l);
    const quiz = P[l.id]?.quiz;
    const wrong = Object.values(P.$.attempts).filter((x) => x.lessonId === l.id && x.ok === false).length;
    const notes = P.$.notes.filter((n) => n.lessonId === l.id && n.status !== 'answered').length;
    const status = pct === 100 ? ['ok', 'Hoàn thành'] : pct === 0 ? [late ? 'bad' : 'idle', late ? 'Quá hạn · chưa làm' : 'Chưa bắt đầu'] : [late ? 'bad' : 'mid', late ? 'Quá hạn · đang làm' : 'Đang làm'];
    return { s, live, pct, quiz, wrong, notes, status };
  });
  const done = rows.filter((r) => r.pct === 100).length;
  return `<section class="card asg-card" style="--lc:${l.color}">
    <div class="sec-h"><div><span class="code">${esc(l.code)}</span> <b>${esc(l.title)}</b><p class="tiny">Hạn nộp: <b class="${late ? 'bad' : ''}">${fmtDate(a.due)}</b>${late ? ' (đã qua hạn)' : ''} · giao ${ago(a.createdAt)}${a.note ? ' · “' + esc(a.note) + '”' : ''}</p></div>
      <div class="row"><span class="pill">${done}/${rows.length} hoàn thành</span><button class="btn sm ghost" data-rmasg="${a.id}">Xóa</button></div></div>
    <div class="scroll"><table class="gv-table"><thead><tr><th>Học sinh</th><th>% hoàn thành</th><th>Điểm thử sức</th><th>Số câu còn sai</th><th>Thắc mắc mở</th><th>Trạng thái</th></tr></thead>
    <tbody>${rows.sort((x, y) => y.pct - x.pct).map((r) => `<tr><td>${esc(r.s.name)}${r.live ? ' <span class="tag live">máy này</span>' : ''}</td>
      <td><div class="mini-bar"><i style="width:${r.pct}%"></i></div><small>${r.pct}%</small></td>
      <td class="num">${r.quiz != null ? `${r.quiz}/${Store.quizSize(l)}` : '–'}</td>
      <td class="num ${r.wrong ? 'bad' : ''}">${r.wrong}</td><td class="num">${r.notes}</td>
      <td><span class="st st-${r.status[0]}">${r.status[1]}</span></td></tr>`).join('')}</tbody></table></div></section>`;
}

// ---------- SỔ CHUẨN BỊ CẢ LỚP ----------
function tabNotebook(box, cls) {
  const R = roster(cls);
  const all = R.flatMap(({ s, P }) => P.$.notes.map((n) => ({ ...n, sid: s.id, sname: s.name })));
  const wrongBy = {}; // bước → số HS đang sai câu của bước đó
  R.forEach(({ s, P }) => Object.values(P.$.attempts).forEach((a) => { if (a.ok === false) { const k = `${a.lessonId}|${a.stepId}`; (wrongBy[k] ||= new Set()).add(s.id); } }));
  const steps = (l) => ['chung', 'warm', ...l.slides.map((x) => x.id), 'quiz'];
  const groups = [];
  for (const l of C.lessons) for (const sid of steps(l)) {
    const notes = all.filter((n) => n.lessonId === l.id && n.stepId === sid);
    const openN = notes.filter((n) => n.status !== 'answered');
    const who = new Set(openN.map((n) => n.sid));
    const wrong = wrongBy[`${l.id}|${sid}`]?.size || 0;
    if (notes.length || wrong) groups.push({ l, sid, notes, openN, who: who.size, wrong, heat: who.size * 2 + wrong });
  }
  const hot = [...groups].filter((g) => g.heat > 0).sort((a, b) => b.heat - a.heat).slice(0, 3);
  const total = R.length || 1;
  const openTotal = all.filter((n) => n.status !== 'answered').length;
  box.innerHTML = `
  <section class="card hot">
    <h3>🔥 Phần nhiều học sinh chưa hiểu nhất – nên giảng kỹ trên lớp</h3>
    ${hot.length ? `<ol class="hot-list">${hot.map((g) => `<li><b>${esc(g.l.code)} · ${esc(Store.stepTitle(g.l.id, g.sid))}</b><span>${g.who}/${total} HS còn thắc mắc · ${g.wrong}/${total} HS đang làm sai câu của bước này</span></li>`).join('')}</ol>` : '<p class="tiny">Chưa có dữ liệu – khi học sinh ghi thắc mắc hoặc làm sai, phần này tự cập nhật.</p>'}
  </section>
  <div class="row gv-filter"><div class="seg" id="nbFilter"><button data-f="open" class="${filterOpen ? 'on' : ''}">Chưa giải đáp (${openTotal})</button><button data-f="all" class="${filterOpen ? '' : 'on'}">Tất cả (${all.length})</button></div>
    <span class="tiny">Nhóm theo Bài → Bước · độ dài thanh = tỉ lệ học sinh trong lớp</span></div>
  ${C.lessons.map((l) => {
    const gs = groups.filter((g) => g.l === l && (!filterOpen || g.openN.length || g.wrong));
    return `<section class="card nb-lesson" style="--lc:${l.color}"><h3><span class="code">${esc(l.code)}</span> ${esc(l.title)}</h3>
      ${gs.length ? gs.map((g) => stepGroup(g, total)).join('') : '<p class="tiny">Không có thắc mắc nào cần xử lí.</p>'}</section>`;
  }).join('')}`;
  $('#nbFilter').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; filterOpen = b.dataset.f === 'open'; render(); };
  $$('details.sg', box).forEach((d) => d.addEventListener('toggle', () => { if (d.open) openSteps.add(d.dataset.k); else openSteps.delete(d.dataset.k); }));
  $$('[data-done]', box).forEach((b) => (b.onclick = () => { const [sid, nid] = b.dataset.done.split('|'); Store.answerNote(sid, nid, { done: true }); toast('Đã đánh dấu đã giải đáp – học sinh sẽ thấy trong Sổ chuẩn bị.'); }));
  $$('[data-reopen]', box).forEach((b) => (b.onclick = () => { const [sid, nid] = b.dataset.reopen.split('|'); Store.answerNote(sid, nid, { done: false }); }));
  $$('form.reply-f', box).forEach((f) => (f.onsubmit = (e) => {
    e.preventDefault(); document.activeElement?.blur(); const t = f.r.value.trim(); if (!t) return;
    Store.answerNote(f.dataset.sid, f.dataset.nid, { reply: t, done: true });
    toast(`Đã gửi phản hồi cho ${f.dataset.name}.`);
  }));
}
function stepGroup(g, total) {
  const k = `${g.l.id}|${g.sid}`;
  const list = filterOpen ? g.openN : g.notes;
  return `<details class="sg" data-k="${k}" ${openSteps.has(k) || g.who >= 2 ? 'open' : ''}>
    <summary><b>${esc(Store.stepTitle(g.l.id, g.sid))}</b>
      <span class="sg-bars"><span class="sgb q" title="Học sinh còn thắc mắc"><i style="width:${(g.who / total) * 100}%"></i><em>❓ ${g.who}/${total}</em></span>
      <span class="sgb w" title="Học sinh đang làm sai câu kiểm tra của bước này"><i style="width:${(g.wrong / total) * 100}%"></i><em>✗ ${g.wrong}/${total}</em></span></span></summary>
    ${list.length ? `<ul class="q-items">${list.sort((a, b) => b.at - a.at).map((n) => `<li class="${n.status === 'answered' ? 'done' : ''}">
      <div class="qi-h"><b>${esc(n.sname)}</b><small>${new Date(n.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</small></div>
      <p>${esc(n.text)}</p>
      ${n.status === 'answered' ? `<p class="qi-r">${n.reply ? '💬 ' + esc(n.reply) : '✓ Đã giải đáp trên lớp'} <button class="link" data-reopen="${n.sid}|${n.id}">Mở lại</button></p>` : `
      <form class="reply-f gv-keep" data-sid="${n.sid}" data-nid="${n.id}" data-name="${esc(n.sname)}"><input class="inp" name="r" maxlength="300" placeholder="Viết phản hồi nhanh cho ${esc(n.sname.split(' ').pop())}…" aria-label="Phản hồi"><button class="btn sm primary">Gửi</button><button type="button" class="btn sm" data-done="${n.sid}|${n.id}">✓ Đã giải đáp</button></form>`}</li>`).join('')}</ul>` : `<p class="tiny">Không có thắc mắc ${filterOpen ? 'chưa giải đáp' : ''} – nhưng ${g.wrong} học sinh đang làm sai câu kiểm tra của bước này.</p>`}
  </details>`;
}

// ---------- TIN NHẮN PHỤ HUYNH ----------
function tabMessages(box, cls) {
  const threads = cls.students.map((s) => ({ s, msgs: Store.messages(s.id) })).filter((t) => t.msgs.length).sort((a, b) => b.msgs.at(-1).at - a.msgs.at(-1).at);
  box.innerHTML = threads.length ? threads.map(({ s, msgs }) => `
    <section class="card thread"><h3>Phụ huynh em ${esc(s.name)} ${msgs.some((m) => m.from === 'ph' && !m.read) ? '<span class="tag warn">mới</span>' : ''}</h3>
      <div class="msgs-list">${msgs.map((m) => `<div class="bub ${m.from === 'gv' ? 'me' : ''}"><small>${m.from === 'gv' ? 'Thầy cô' : 'Phụ huynh'} · ${ago(m.at)}</small>${esc(m.text)}</div>`).join('')}</div>
      <form class="row nowrap reply-msg gv-keep" data-sid="${s.id}"><input class="inp" name="t" maxlength="500" placeholder="Trả lời phụ huynh…" required><button class="btn sm primary">Gửi</button></form></section>`).join('')
    : '<div class="card empty"><p>Chưa có tin nhắn nào từ phụ huynh.</p></div>';
  threads.forEach(({ s }) => Store.markRead(s.id, 'ph'));
  $$('form.reply-msg', box).forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); document.activeElement?.blur(); Store.sendMessage({ studentId: f.dataset.sid, from: 'gv', text: f.t.value.trim() }); }));
}
