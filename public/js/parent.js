// parent.js — Góc phụ huynh: Báo cáo học tập · Giờ học tập trung (Page Visibility API) · Nhắn giáo viên
import * as Store from './store.js';
import { esc } from './format.js';
import { ago, fmtDate } from './teacher.js';
import { toast } from './ptable.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
let C, main, tab;

document.addEventListener('store', () => { if (location.hash.startsWith('#/ph') && main && !document.activeElement?.closest?.('.ph-keep')) render(); });

export function viewParent(m, { C: content, tab: t }) { main = m; C = content; tab = t; render(); }

const hms = (t) => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const dmy = (t) => new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
const dur = (s) => (s < 60 ? `${s} giây` : `${Math.floor(s / 60)} phút ${s % 60} giây`);

function render() {
  const sid = Store.currentId();
  const kid = Store.student(sid);
  const f = Store.focus();
  const myLog = f.log.filter((x) => x.studentId === sid);
  const unseen = myLog.length - Math.min(f.seen || 0, myLog.length);
  const unread = Store.messages(sid).filter((x) => x.from === 'gv' && !x.read).length;
  main.innerHTML = `
  <div class="gv-head"><div><p class="kicker">Góc phụ huynh</p><h1>${{ 'bao-cao': 'Báo cáo học tập của con', 'tap-trung': 'Giờ học tập trung', tin: 'Nhắn tin với giáo viên' }[tab] || 'Báo cáo học tập của con'}</h1></div>
    <div class="row"><span class="pill">👧 ${esc(kid?.name || 'Học sinh')} · Lớp ${esc(kid?.className || '')}</span>${f.on ? '<span class="pill ok">🎯 Đang bật giờ học tập trung</span>' : ''}${unread ? `<a class="pill warn" href="#/ph/tin">✉️ ${unread} tin từ thầy cô</a>` : ''}</div></div>
  ${unseen > 0 ? `<div class="alert" role="alert"><b>⚠️ Con đã rời trang học ${unseen} lần trong giờ học tập trung.</b> Lần gần nhất: ${hms(myLog.at(-1).leftAt)} (${dur(myLog.at(-1).seconds)}). <a href="#/ph/tap-trung">Xem nhật ký →</a></div>` : ''}
  ${Store.consentAt(sid) ? '' : consentCard(kid)}
  <div id="phBody"></div>
  <p class="tiny demo-note">${Store.serverMode()
    ? '🔒 Dữ liệu của con lưu trên máy chủ của nhà trường; chỉ thầy cô dạy lớp và phụ huynh của em xem được.'
    : 'Báo cáo của học sinh đang đăng nhập trên máy này. Bản chạy thử lưu dữ liệu trong trình duyệt.'}</p>`;
  bindConsent(sid);
  ({ 'bao-cao': tabReport, 'tap-trung': tabFocus, tin: tabMsg }[tab] || tabReport)($('#phBody'), sid, kid);
}

const act = (pr, ok) => Promise.resolve(pr)
  .then((r) => { if (ok) toast(ok); return r; })
  .catch((e) => toast('⚠️ ' + (e?.message || 'Chưa lưu được, anh/chị thử lại nhé.')));

// ---------- QUYỀN RIÊNG TƯ: xin phụ huynh đồng ý trước khi dùng dữ liệu của con ----------
// Dữ liệu của học sinh lớp 7 là dữ liệu cá nhân của trẻ em: cần sự đồng ý của cha/mẹ (người giám hộ) và của chính em.
function consentCard(kid) {
  const name = esc(kid?.name || 'học sinh');
  return `<section class="card consent ph-keep" id="consentCard" aria-labelledby="consentH">
    <h2 id="consentH">🔒 Quyền riêng tư của con – xin anh/chị xác nhận</h2>
    <p>Để giúp con chuẩn bị bài, Học Bàn lưu những thông tin sau của em <b>${name}</b>:</p>
    <ul class="consent-list">
      <li><b>Họ tên, lớp</b> – do thầy cô nhập khi tạo lớp.</li>
      <li><b>Quá trình học</b> – bước đã xem, câu trả lời, điểm Thử sức, ngày học, thắc mắc ghi trong Sổ chuẩn bị.</li>
      <li><b>Tin nhắn</b> giữa phụ huynh và thầy cô.</li>
      <li><b>Nhật ký Giờ học tập trung</b> – chỉ khi anh/chị tự bật: lúc con rời trang học và lúc quay lại. Học Bàn không quay màn hình và không biết con mở trang nào khác.</li>
    </ul>
    <p><b>Ai xem được:</b> thầy cô dạy lớp và phụ huynh của em. Không dùng để quảng cáo, không chia sẻ cho bên khác.
      <b>Lưu ở đâu:</b> máy chủ của nhà trường. <b>Quyền của anh/chị:</b> xem toàn bộ dữ liệu của con ở trang này; nhắn thầy cô để sửa, xóa hẳn dữ liệu của con hoặc rút lại sự đồng ý bất cứ lúc nào.</p>
    <label class="consent-ok"><input type="checkbox" id="cOk"> <span>Tôi là cha, mẹ hoặc người giám hộ của em ${name}, đã đọc và đồng ý. Con cũng đã được giải thích và đồng ý.</span></label>
    <div class="row"><button class="btn primary" id="cBtn" disabled>Xác nhận đồng ý</button><a class="btn ghost" href="#/ph/tin">Hỏi thầy cô trước</a></div>
    <p class="tiny">Theo quy định về bảo vệ dữ liệu cá nhân của trẻ em (Nghị định 13/2023/NĐ-CP): xử lí dữ liệu của trẻ từ đủ 7 tuổi cần sự đồng ý của trẻ và của cha, mẹ hoặc người giám hộ.</p>
  </section>`;
}
function bindConsent(sid) {
  const ok = $('#cOk'), btn = $('#cBtn'); if (!ok) return;
  ok.onchange = () => { btn.disabled = !ok.checked; };
  btn.onclick = () => { btn.disabled = true; act(Store.giveConsent(sid).then(() => render()), 'Cảm ơn anh/chị đã xác nhận. Chúc con học tốt!'); };
}

// ---------- BÁO CÁO ----------
function tabReport(box, sid, kid) {
  const P = Store.loadProgress(sid);
  const st = Store.stats(P);
  // phần kiến thức còn yếu: gom câu đang sai theo bài & bước
  const weak = {};
  st.wrong.forEach((w) => { const k = `${w.lessonId}|${w.stepId}`; (weak[k] ||= { lessonId: w.lessonId, stepId: w.stepId, n: 0, times: 0 }); weak[k].n++; weak[k].times += w.wrong; });
  const weakList = Object.values(weak).sort((a, b) => b.times - a.times);
  const notStarted = st.lessons.filter((l) => !l.started);
  const open = P.$.notes.filter((n) => n.status !== 'answered');
  const replies = P.$.notes.filter((n) => n.reply).sort((a, b) => (b.replyAt || 0) - (a.replyAt || 0)).slice(0, 3);
  const asg = kid ? Store.assignments(kid.classId) : [];
  box.innerHTML = `
  <section class="ph-top">
    <div class="card ph-ring"><span class="ring big" style="--p:${st.pct};--lc:var(--blue)"><i>${st.pct}%</i></span><div><b>Chủ đề 2: Phân tử – Liên kết hóa học</b><p class="tiny">Đã hoàn thành ${st.pct}% · hoạt động ${ago(P.$.lastAt)}</p></div></div>
    <div class="card kpi"><small>Sao tích lũy</small><b>⭐ ${st.stars}</b><span class="tiny">${esc(st.level)}</span></div>
    <div class="card kpi"><small>Chuỗi ngày học</small><b>🔥 ${st.streak}</b><span class="tiny">ngày liên tiếp</span></div>
    <div class="card kpi"><small>Huy hiệu</small><b>${st.badges.filter((b) => b.got).length}/${st.badges.length}</b><span class="tiny">${st.badges.filter((b) => b.got).map((b) => b.icon).join(' ') || '—'}</span></div>
  </section>
  <section class="card"><h3>Điểm từng bài</h3>
    <div class="ph-lessons">${st.lessons.map((l) => `<div class="ph-l" style="--lc:${l.color}"><div class="row"><span class="code">${esc(l.code)}</span><b>${esc(l.title)}</b></div>
      <div class="mini-bar big"><i style="width:${l.pct}%"></i></div>
      <div class="ph-l-f"><span>Hoàn thành <b>${l.pct}%</b></span><span>Thử sức: <b>${l.quiz != null ? `${l.quiz}/${l.quizMax}` : 'chưa làm'}</b></span>${l.pct === 100 ? '<span>🏅</span>' : ''}</div></div>`).join('')}</div></section>
  <section class="two-col">
    <div class="card"><h3>📌 Phần kiến thức cần ôn thêm</h3>
      ${weakList.length || notStarted.length ? `<ul class="weak">${weakList.map((w) => { const l = C.lessons.find((x) => x.id === w.lessonId); return `<li><span class="code" style="--lc:${l.color}">${esc(l.code)}</span> ${esc(Store.stepTitle(w.lessonId, w.stepId))}<small>${w.n} câu đang sai · sai ${w.times} lần</small></li>`; }).join('')}
        ${notStarted.map((l) => `<li><span class="code" style="--lc:${l.color}">${esc(l.code)}</span> Chưa bắt đầu bài này<small>Nhắc con mở bài trước buổi học</small></li>`).join('')}</ul>
        <p class="tiny">Con có thể vào <b>Thành tích → Luyện lại câu làm sai</b> để ôn đúng những phần này.</p>` : '<p>Hiện không có phần nào con đang làm sai. 👏</p>'}</div>
    <div class="card"><h3>📒 Sổ chuẩn bị của con</h3>
      <p>Con đang có <b>${open.length}</b> thắc mắc chờ thầy cô giải đáp${P.$.notes.length - open.length ? `, <b>${P.$.notes.length - open.length}</b> câu đã được giải đáp` : ''}.</p>
      ${open.slice(0, 4).map((n) => `<p class="q-mini">❓ ${esc(n.text)}<small>${esc(C.lessons.find((l) => l.id === n.lessonId)?.code || '')} · ${esc(Store.stepTitle(n.lessonId, n.stepId))}</small></p>`).join('')}
      ${replies.length ? `<h4>Thầy cô đã phản hồi</h4>${replies.map((n) => `<p class="q-mini ok">💬 ${esc(n.reply)}<small>cho câu: “${esc(n.text)}”</small></p>`).join('')}` : ''}</div>
  </section>
  ${asg.length ? `<section class="card"><h3>Bài thầy cô giao</h3><ul class="weak">${asg.map((a) => { const l = C.lessons.find((x) => x.id === a.lessonId); const pct = Store.lessonPct(P, l); const late = a.due < Store.today() && pct < 100; return `<li><span class="code" style="--lc:${l.color}">${esc(l.code)}</span> ${esc(l.title)} – hạn ${fmtDate(a.due)}<small class="${late ? 'bad' : ''}">${pct}% ${pct === 100 ? '✓ đã xong' : late ? '· quá hạn' : ''}</small></li>`; }).join('')}</ul></section>` : ''}`;
}

// ---------- GIỜ HỌC TẬP TRUNG ----------
function tabFocus(box, sid) {
  const f = Store.focus();
  const log = f.log.filter((x) => x.studentId === sid).slice().reverse();
  const supported = typeof document.hidden === 'boolean';
  box.innerHTML = `
  <section class="card focus-card ${f.on ? 'on' : ''}">
    <div><h3>🎯 Giờ học tập trung</h3>
      <p>Khi bật, trang dùng <b>Page Visibility API</b> của trình duyệt để biết khi con <b>chuyển sang tab hay ứng dụng khác</b>. Mỗi lần rời trang và quay lại được ghi vào nhật ký bên dưới, kèm thời gian rời trang. Con cũng được Puppy nhắc nhẹ khi quay lại.</p>
      ${supported ? '' : '<p class="bad">Trình duyệt này không hỗ trợ Page Visibility API.</p>'}
      <p class="tiny">Thử ngay: bật chế độ, chuyển sang một tab khác vài giây rồi quay lại trang này.</p></div>
    <button class="switch" id="fSwitch" role="switch" aria-checked="${f.on}"><span></span><b>${f.on ? 'Đang bật' : 'Đang tắt'}</b></button>
  </section>
  <section class="card"><div class="sec-h"><h3>Nhật ký rời trang (${log.length})</h3><div class="row"><button class="btn sm" id="fSeen" ${log.length ? '' : 'disabled'}>✓ Đã xem</button><button class="btn sm ghost" id="fClear" ${log.length ? '' : 'disabled'}>Xóa nhật ký</button></div></div>
    ${log.length ? `<div class="scroll"><table class="gv-table"><thead><tr><th>Ngày</th><th>Rời trang lúc</th><th>Quay lại lúc</th><th>Thời gian rời</th><th>Đang ở trang</th></tr></thead>
      <tbody>${log.map((x, i) => `<tr class="${i < log.length - Math.min(f.seen || 0, log.length) ? 'new' : ''}"><td>${dmy(x.leftAt)}</td><td>${hms(x.leftAt)}</td><td>${hms(x.backAt)}</td><td class="${x.seconds >= 60 ? 'bad' : ''}">${dur(x.seconds)}</td><td>${esc(pageName(x.page))}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="tiny">Chưa có lần rời trang nào được ghi nhận.</p>'}</section>`;
  $('#fSwitch').onclick = () => {
    const on = !Store.focus().on;
    if (on && !Store.consentAt(sid)) { toast('Anh/chị xác nhận đồng ý ở khung “Quyền riêng tư của con” phía trên trước khi bật nhé.'); $('#cOk')?.focus(); return; }
    act(Store.setFocus({ on }), on ? 'Đã bật Giờ học tập trung.' : 'Đã tắt Giờ học tập trung.');
  };
  $('#fSeen').onclick = () => act(Store.setFocus({ seen: Store.focus().log.filter((x) => x.studentId === sid).length }));
  $('#fClear').onclick = (e) => { const b = e.currentTarget; if (b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = 'Bấm lần nữa để xóa'; return; } act(Store.clearFocusLog(sid), 'Đã xóa nhật ký.'); };
}
function pageName(h) {
  const [, p, a, b] = String(h).split('/');
  if (p === 'bai') { const l = C.lessons.find((x) => x.id === a); return `${l?.code || 'Bài học'}${b ? ' · ' + Store.stepTitle(a, l?.slides[+b - 1]?.id || (b === '0' ? 'warm' : 'quiz')) : ''}`; }
  return { xuong: 'Xưởng ghép phân tử', 'bang-tuan-hoan': 'Bảng tuần hoàn 20 nguyên tố hóa học', 'so-tay': 'Sổ chuẩn bị', 'thanh-tich': 'Thành tích', gv: 'Trang giáo viên', ph: 'Góc phụ huynh' }[p] || 'Trang chủ';
}

// ---------- NHẮN GIÁO VIÊN ----------
function tabMsg(box, sid, kid) {
  const msgs = Store.messages(sid);
  const P = Store.loadProgress(sid);
  const st = Store.stats(P);
  const quick = [
    `Cô ơi, con đã hoàn thành ${st.pct}% Chủ đề 2, nhờ cô xem giúp phần con còn sai ạ.`,
    'Con còn lúng túng phần liên kết hóa học, cô lưu ý giúp con trên lớp nhé.',
    'Tối nay con bận, xin phép cô cho con nộp bài chuẩn bị muộn một ngày ạ.',
  ];
  box.innerHTML = `
  <section class="card thread"><h3>Trao đổi với giáo viên ${esc(Store.classes().find((c) => c.id === kid?.classId)?.teacher || '')} về em ${esc(kid?.name || '')}</h3>
    <div class="msgs-list" id="phMsgs">${msgs.length ? msgs.map((m) => `<div class="bub ${m.from === 'ph' ? 'me' : ''}"><small>${m.from === 'ph' ? 'Phụ huynh' : 'Thầy cô'} · ${ago(m.at)}</small>${esc(m.text)}</div>`).join('') : '<p class="tiny">Chưa có tin nhắn. Hãy gửi lời chào tới thầy cô!</p>'}</div>
    <div class="chips-q">${quick.map((q, i) => `<button data-q="${i}">${esc(q)}</button>`).join('')}</div>
    <form class="row nowrap ph-keep" id="phForm"><input class="inp" name="t" maxlength="500" placeholder="Nhắn thầy cô về tình hình chuẩn bị bài của con…" required><button class="btn primary sm">Gửi</button></form></section>`;
  Store.markRead(sid, 'gv');
  const list = $('#phMsgs'); list.scrollTop = list.scrollHeight;
  $$('[data-q]', box).forEach((b) => (b.onclick = () => { $('#phForm').t.value = quick[+b.dataset.q]; $('#phForm').t.focus(); }));
  $('#phForm').onsubmit = (e) => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; e.target.t.value = ''; document.activeElement?.blur(); act(Store.sendMessage({ studentId: sid, from: 'ph', text: t }), 'Đã gửi tin nhắn tới thầy cô.'); };
}
