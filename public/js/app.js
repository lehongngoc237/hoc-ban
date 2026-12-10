// app.js — Góc Phân Tử: điều hướng, trang chủ, bài học, xưởng phân tử, sổ chuẩn bị, thanh giọng nói.
import { fmt, esc } from './format.js';
import * as Voice from './voice.js';
import { renderVisual, setElements, moleculeSVG, massOf } from './visuals.js';
import { mountPuppy, puppySay, setPuppyContext, openChat } from './puppy.js';
import { puppySVG } from './puppy-art.js';
import { asElements, BY as PTBY, CATS } from './ptable-data.js';
import { viewPeriodic, mountBTH, updateBTHFab } from './ptable.js';
import { getTray, addToTray, removeFromTray, clearTray, trayKeys } from './lab-tray.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const main = $('#main');
let C = null; // nội dung
let ELS = {}; // nguyên tố: 20 nguyên tố đầu + nguyên tố giáo viên khai báo (Fe, Cu, Zn…)
let CONFIG = { ai: false, tts: false };

// ---------- tiến độ (lưu trên máy HS) ----------
const PKEY = 'goc-phan-tu.progress';
const P = JSON.parse(localStorage.getItem(PKEY) || '{}');
const saveP = () => localStorage.setItem(PKEY, JSON.stringify(P));
const lp = (id) => (P[id] ||= { seen: [], checks: {}, quiz: null, understood: '', questions: '' });
function lessonPct(l) {
  const p = lp(l.id);
  const total = l.slides.length * 2 + 1;
  const done = p.seen.filter((x) => l.slides.some((s) => s.id === x)).length + Object.values(p.checks).filter(Boolean).length + (p.quiz != null ? 1 : 0);
  return Math.min(100, Math.round((done / total) * 100));
}
const L = () => Voice.settings.lang;
const tr = (o, k) => (L() === 'en' && o[k + '_en']) || o[k];

// ---------- tải dữ liệu ----------
async function loadContent() {
  const draft = new URLSearchParams(location.search).has('preview') && localStorage.getItem('goc-phan-tu.draft');
  if (draft) return JSON.parse(draft);
  for (const url of ['/api/content', 'data/content.json', '../data/content.json']) {
    try { const r = await fetch(url, { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch {}
  }
  if (window.__CONTENT__) return window.__CONTENT__;
  throw new Error('Không tải được học liệu');
}

// ---------- thanh trên ----------
function header() {
  $('#top').innerHTML = `
    <a class="brand" href="#/"><span class="logo">${moleculeLogo()}</span><span><b>${esc(C.site.title)}</b><small>${esc(C.site.topic)}</small></span></a>
    <nav class="nav">
      <a href="#/" data-nav="home"><span class="full">Trang chủ</span><span class="short">Trang chủ</span></a>
      <a href="#/bai/${C.lessons[0].id}" data-nav="bai"><span class="full">Bài học</span><span class="short">Bài học</span></a>
      <a href="#/xuong" data-nav="xuong"><span class="full">Xưởng phân tử</span><span class="short">Xưởng</span></a>
      <a href="#/bang-tuan-hoan" data-nav="bang-tuan-hoan"><span class="full">Bảng tuần hoàn</span><span class="short">BTH</span></a>
      <a href="#/so-tay" data-nav="so-tay"><span class="full">Sổ chuẩn bị</span><span class="short">Sổ tay</span></a>
    </nav>
    <div class="tools">
      <button class="tool" id="btnVoice" aria-haspopup="dialog" title="Ngôn ngữ, giọng, tốc độ, phụ đề"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="tool-lb" id="voiceLabel"></span></button>
    </div>`;
  $('#btnVoice').onclick = toggleVoicePanel;
  updateVoiceLabel();
}
function moleculeLogo() {
  return `<svg viewBox="0 0 40 40"><line x1="12" y1="26" x2="20" y2="13" stroke="#fff" stroke-width="3"/><line x1="28" y1="26" x2="20" y2="13" stroke="#fff" stroke-width="3"/><circle cx="20" cy="13" r="7" fill="#FF8A5B"/><circle cx="11" cy="27" r="5" fill="#fff"/><circle cx="29" cy="27" r="5" fill="#fff"/></svg>`;
}
function updateVoiceLabel() {
  const s = Voice.settings;
  $('#voiceLabel').textContent = `${s.lang === 'vi' ? 'VI' : 'EN'} · ${s.gender === 'nu' ? 'Nữ' : 'Nam'} · ${s.rate}×`;
}

// ---------- bảng giọng nói ----------
function toggleVoicePanel() {
  let pn = $('#voicePanel');
  if (pn) { pn.remove(); return; }
  pn = document.createElement('div');
  pn.id = 'voicePanel';
  pn.className = 'pop-panel';
  pn.setAttribute('role', 'dialog');
  const s = Voice.settings;
  const seg = (name, opts, val) => `<div class="seg" data-k="${name}">${opts.map(([v, t]) => `<button data-v="${v}" class="${String(v) === String(val) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  pn.innerHTML = `
    <h4>Giọng của Puppy</h4>
    <label>Ngôn ngữ giảng</label>${seg('lang', [['vi', '🇻🇳 Tiếng Việt'], ['en', '🇬🇧 English']], s.lang)}
    <label>Giọng</label>${seg('gender', [['nu', 'Puppy nữ'], ['nam', 'Puppy nam']], s.gender)}
    <label>Tốc độ</label>${seg('rate', [[0.8, '0.8×'], [0.9, '0.9×'], [1, '1×'], [1.1, '1.1×'], [1.25, '1.25×']], s.rate)}
    <label>Phụ đề</label>${seg('subs', [[true, 'Bật'], [false, 'Tắt']], s.subs)}
    ${CONFIG.tts ? `<label>Bộ máy giọng</label>${seg('engine', [['auto', 'Giọng tự nhiên (máy chủ)'], ['browser', 'Giọng của trình duyệt']], s.engine)}` : ''}
    <p class="voice-rep" id="voiceRep"></p>
    <button class="btn primary full" id="btnTest">▶ Nghe Puppy nói thử</button>
    <p class="tiny">Mẹo: trên máy tính, trình duyệt <b>Microsoft Edge</b> có sẵn giọng Việt tự nhiên (HoaiMy – nữ, NamMinh – nam).</p>`;
  document.body.append(pn);
  const rep = () => { const r = Voice.voiceReport(); $('#voiceRep').innerHTML = `${r.ok ? '✅' : 'ℹ️'} ${esc(r.text)}`; };
  rep();
  $$('.seg', pn).forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    let v = b.dataset.v; if (g.dataset.k === 'rate') v = +v; if (g.dataset.k === 'subs') v = v === 'true';
    Voice.saveSettings({ [g.dataset.k]: v });
    $$('button', g).forEach((x) => x.classList.toggle('on', x === b));
    updateVoiceLabel(); rep();
    if (g.dataset.k === 'lang') route();
  }));
  $('#btnTest').onclick = () => Voice.speak(L() === 'en' ? C.site.welcome_en || C.site.welcome : C.site.welcome);
  setTimeout(() => document.addEventListener('click', function off(e) { if (!pn.contains(e.target) && !e.target.closest('#btnVoice')) { pn.remove(); document.removeEventListener('click', off); } }));
}

// ---------- phụ đề ----------
function subtitleBar() {
  let bar = $('#subs');
  if (!bar) { bar = document.createElement('div'); bar.id = 'subs'; document.body.append(bar); }
  return bar;
}
Voice.on((type, d) => {
  const bar = subtitleBar();
  if (type === 'start') bar.dataset.on = '1';
  if (type === 'sentence') {
    bar.hidden = !Voice.settings.subs;
    bar.innerHTML = d.sentence.chunks?.length ? d.sentence.chunks.map((c, i) => `<span data-c="${i}" class="${c.emph ? 'em' : ''}">${fmt(c.shown, true)}</span>`).join(' ') : fmt(d.sentence.text, true);
  }
  if (type === 'chunk') $$('#subs span').forEach((s) => s.classList.toggle('now', +s.dataset.c === d.chunk));
  if (type === 'end') { bar.hidden = true; $$('.btn-play').forEach((b) => b.classList.remove('playing')); $$('.btn-play .lb').forEach((x) => (x.textContent = 'Puppy giảng')); }
  if (type === 'mouth') $$('.puppy').forEach((p) => p.classList.toggle('talk', d));
});

// ---------- TRANG CHỦ ----------
function viewHome() {
  const totalPct = Math.round(C.lessons.reduce((t, l) => t + lessonPct(l), 0) / C.lessons.length);
  const next = C.lessons.find((l) => lessonPct(l) < 100) || C.lessons[0];
  main.innerHTML = `
  <section class="hero">
    <div class="hero-txt">
      <p class="eyebrow">${esc(C.site.tagline)}</p>
      <h1>Hôm nay mình <span class="hl">chuẩn bị bài</span> gì nhỉ?</h1>
      <p class="lead">Xem bài trước ở nhà theo 3 bước – <b>Xem</b>, <b>Thử</b>, <b>Hỏi</b> – để lên lớp tự tin phát biểu.</p>
      <div class="row">
        <a class="btn primary lg" href="#/bai/${next.id}">${lessonPct(next) ? 'Học tiếp' : 'Bắt đầu'}: ${esc(next.code)} →</a>
        <button class="btn lg" id="heroAsk">Hỏi Puppy</button>
      </div>
    </div>
    <div class="hero-pup"><div class="bubble" id="heroBubble">${fmt(tr(C.site, 'welcome'), true)}</div>${puppySVG({ size: 230, cls: 'wave' })}<button class="btn sm" id="heroListen">🔊 Nghe Puppy chào</button></div>
  </section>

  <section class="steps3">
    <div><span class="n">1</span><b>Xem</b><p>Puppy giảng từng bước kèm hình động. Nghe bằng tiếng Việt hoặc tiếng Anh.</p></div>
    <div><span class="n">2</span><b>Thử</b><p>Mỗi bước có câu hỏi nhanh. Bí thì mở gợi ý từng nấc – không lộ đáp án!</p></div>
    <div><span class="n">3</span><b>Hỏi</b><p>Chưa hiểu? Hỏi Puppy. Điều còn thắc mắc thì ghi vào <a href="#/so-tay">Sổ chuẩn bị</a> mang lên lớp.</p></div>
  </section>

  <div class="sec-h"><h2>${esc(C.site.topic)}</h2><span class="muted">Hoàn thành ${totalPct}%</span></div>
  <section class="cards">
    ${C.lessons.map((l) => `
      <a class="card lesson-card" href="#/bai/${l.id}" style="--lc:${l.color}">
        <div class="lc-top"><span class="code">${esc(l.code)}</span><span class="ring" style="--p:${lessonPct(l)}"><i>${lessonPct(l)}%</i></span></div>
        <h3>${esc(tr(l, 'title'))}</h3>
        <ul>${l.goals.slice(0, 3).map((g) => `<li>${fmt(g, true)}</li>`).join('')}</ul>
        <div class="lc-foot"><span>⏱ ~${l.minutes || 20} phút</span><span>${l.slides.length} bước · ${l.quiz.length} câu thử sức</span></div>
      </a>`).join('')}
  </section>

  <section class="teasers">
    <div class="card lab-teaser">
      <div><h3>🧪 Xưởng phân tử</h3><p>Tự ghép nguyên tử thành phân tử, xem khối lượng phân tử và kiểm tra quy tắc hóa trị.</p><a class="btn" href="#/xuong">Vào xưởng →</a></div>
      <svg viewBox="0 0 320 120">${moleculeSVG('H2O', 60, 60)}${moleculeSVG('CO2', 170, 60, 0.9)}${moleculeSVG('CH4', 275, 60, 0.75)}</svg>
    </div>
    <div class="card lab-teaser pt-teaser">
      <div><h3>🔢 Bảng tuần hoàn</h3><p>20 nguyên tố đầu: khối lượng nguyên tử, electron lớp ngoài cùng, mô hình vỏ electron, phát âm IUPAC và trò chơi.</p><a class="btn" href="#/bang-tuan-hoan">Mở bảng →</a></div>
      <div class="mini-tiles" aria-hidden="true">${['H', 'C', 'N', 'O', 'Na', 'Cl'].map((s) => `<span class="mt" style="--cb:${CATS[PTBY[s].cat].bg};--ci:${CATS[PTBY[s].cat].ink}"><small>${PTBY[s].z}</small>${s}</span>`).join('')}</div>
    </div>
  </section>`;
  $('#heroAsk').onclick = () => openChat();
  $('#heroListen').onclick = () => Voice.speak(tr(C.site, 'welcome'));
  setPuppyContext({ lessonId: null });
}

// ---------- TRANG BÀI HỌC ----------
function viewLesson(id, step = 0) {
  const l = C.lessons.find((x) => x.id === id);
  if (!l) return viewHome();
  const p = lp(l.id);
  const n = l.slides.length;
  // bước: 0 = khởi động, 1..n = slide, n+1 = thử sức, n+2 = tổng kết
  step = Math.max(0, Math.min(n + 2, +step || 0));
  const railItem = (i, t, done) => `<a href="#/bai/${l.id}/${i}" class="${i === step ? 'on' : ''} ${done ? 'done' : ''}"><span>${done ? '✓' : i === 0 ? '★' : i}</span>${esc(t)}</a>`;

  main.innerHTML = `
  <div class="lesson" style="--lc:${l.color}">
    <aside class="rail">
      <a class="back" href="#/">← Trang chủ</a>
      <p class="code">${esc(l.code)}</p><h2>${esc(tr(l, 'title'))}</h2>
      <div class="bar"><i style="width:${lessonPct(l)}%"></i></div>
      <nav>
        ${railItem(0, 'Khởi động', p.seen.includes('warm'))}
        ${l.slides.map((s, i) => railItem(i + 1, tr(s, 'title'), p.seen.includes(s.id))).join('')}
        ${railItem(n + 1, 'Thử sức', p.quiz != null)}
        ${railItem(n + 2, 'Tổng kết & sổ tay', !!(p.understood || p.questions))}
      </nav>
      <div class="lesson-switch">${C.lessons.map((x) => `<a href="#/bai/${x.id}" class="${x.id === l.id ? 'on' : ''}" style="--lc:${x.color}">${esc(x.code)}</a>`).join('')}</div>
    </aside>
    <section class="stage" id="stage"></section>
  </div>`;

  const stage = $('#stage');
  const nav = (label = 'Tiếp tục') => `<div class="stage-nav">
      ${step > 0 ? `<a class="btn" href="#/bai/${l.id}/${step - 1}">← Quay lại</a>` : '<span></span>'}
      <span class="dots">${Array.from({ length: n + 3 }, (_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</span>
      ${step < n + 2 ? `<a class="btn primary" href="#/bai/${l.id}/${step + 1}">${label} →</a>` : `<a class="btn primary" href="#/so-tay">Mở sổ chuẩn bị →</a>`}
    </div>`;

  if (step === 0) {
    if (!p.seen.includes('warm')) { p.seen.push('warm'); saveP(); }
    stage.innerHTML = `
      <div class="slide warm">
        <p class="kicker">Khởi động</p>
        <h1>${esc(tr(l, 'title'))}</h1>
        <div class="goals"><h4>🎯 Sau bài này, bạn sẽ:</h4><ul>${l.goals.map((g) => `<li>${fmt(g, true)}</li>`).join('')}</ul></div>
        <div class="warm-q">
          ${puppySVG({ size: 110, cls: 'think' })}
          <div><p class="kicker">Puppy đố bạn</p><p class="big">${fmt(tr(l.warmup, 'question'), true)}</p>
          <details><summary>Cần gợi ý?</summary><p>${fmt(l.warmup.hint, true)}</p></details>
          <p class="muted">Chưa cần trả lời đúng – cứ đoán thử! Bạn sẽ tìm ra câu trả lời trong bài.</p>
          <button class="btn btn-play" data-say="warm"><span class="ic">▶</span> <span class="lb">Puppy giảng</span></button></div>
        </div>
      </div>${nav('Bắt đầu học')}`;
    $('[data-say]', stage).onclick = (e) => togglePlay(e.currentTarget, tr(l.warmup, 'question'));
    setPuppyContext({ lessonId: l.id, title: l.title });
  } else if (step <= n) {
    const s = l.slides[step - 1];
    if (!p.seen.includes(s.id)) { p.seen.push(s.id); saveP(); }
    stage.innerHTML = `
      <div class="slide">
        <div class="slide-head"><div><p class="kicker">Bước ${step}/${n}</p><h1>${esc(tr(s, 'title'))}</h1></div>
          <button class="btn btn-play primary" id="play"><span class="ic">▶</span> <span class="lb">Puppy giảng</span></button></div>
        <div class="slide-grid">
          <div class="visual" id="vis"></div>
          <div class="body">${fmt(s.body)}</div>
        </div>
        ${s.check ? checkBox(s.check, `${l.id}:${s.id}`) : ''}
      </div>${nav()}`;
    const vis = $('#vis', stage);
    vis.innerHTML = renderVisual(s.visual, vis);
    if (!vis.innerHTML) vis.remove();
    const script = (L() === 'en' ? s.script?.en : s.script?.vi) || s.script?.vi || s.body;
    $('#play', stage).onclick = (e) => togglePlay(e.currentTarget, script);
    if (s.check) wireCheck(stage, s.check, `${l.id}:${s.id}`, (ok) => { p.checks[s.id] = ok || p.checks[s.id] || false; saveP(); });
    setPuppyContext({ lessonId: l.id, title: l.title, slide: s, item: s.check });
    if (sessionStorage.getItem('autoplay') === '1') setTimeout(() => $('#play', stage)?.click(), 400);
  } else if (step === n + 1) {
    stage.innerHTML = `<div class="slide"><p class="kicker">Thử sức</p><h1>${l.quiz.length} câu hỏi tự kiểm tra</h1>
      <p class="muted">Mỗi câu có gợi ý từng nấc. Làm xong bấm <b>Nộp bài</b> để xem kết quả và lời giải.</p>
      <div id="quiz">${l.quiz.map((q, i) => checkBox(q, `${l.id}:q${i}`, i + 1, true)).join('')}</div>
      <div class="row center"><button class="btn primary lg" id="submit">Nộp bài</button></div><div id="result"></div></div>${nav('Tổng kết')}`;
    l.quiz.forEach((q, i) => wireCheck(stage, q, `${l.id}:q${i}`, null, true));
    $('#submit').onclick = () => {
      let score = 0;
      l.quiz.forEach((q, i) => {
        const box = $(`[data-key="${l.id}:q${i}"]`, stage);
        const pick = $('input:checked', box);
        const ok = pick && +pick.value === q.answer;
        if (ok) score++;
        box.classList.add(ok ? 'right' : 'wrong'); box.classList.add('revealed');
        $('.fb', box).innerHTML = (ok ? '✅ Chính xác! ' : pick ? '❌ Chưa đúng. ' : '⚪ Bạn chưa chọn. ') + (q.explain ? fmt(q.explain, true) : '');
        $$('input', box).forEach((x) => (x.disabled = true));
        $$('label', box)[q.answer]?.classList.add('correct');
      });
      p.quiz = Math.max(p.quiz ?? 0, score); saveP();
      const msg = score === l.quiz.length ? 'Tuyệt vời! Bạn đã sẵn sàng lên lớp!' : score >= l.quiz.length / 2 ? 'Khá lắm! Xem lại những câu sai và ghi thắc mắc vào sổ nhé.' : 'Không sao cả! Xem lại các bước và hỏi Puppy những chỗ chưa rõ nhé.';
      $('#result').innerHTML = `<div class="result">${puppySVG({ size: 90, cls: score === l.quiz.length ? 'happy' : '' })}<div><b>${score}/${l.quiz.length} câu đúng</b><p>${msg}</p></div></div>`;
      $('#submit').disabled = true;
      puppySay(msg);
    };
    setPuppyContext({ lessonId: l.id, title: l.title, quizMode: true });
  } else {
    stage.innerHTML = `<div class="slide"><p class="kicker">Tổng kết</p><h1>Mình đã chuẩn bị xong ${esc(l.code)}!</h1>
      <div class="sum-grid">
        <div class="card"><h4>📌 Ý chính cần nhớ</h4><ul>${l.slides.map((s) => `<li><b>${esc(tr(s, 'title'))}</b></li>`).join('')}</ul><p class="muted">Kết quả thử sức: ${p.quiz != null ? `<b>${p.quiz}/${l.quiz.length}</b>` : 'chưa làm'}</p></div>
        <div class="card"><h4>✍️ Sổ chuẩn bị bài</h4>
          <label>Điều mình đã hiểu</label><textarea id="und" rows="3" placeholder="Ví dụ: Đơn chất được tạo nên từ một nguyên tố…">${esc(p.understood)}</textarea>
          <label>Điều mình còn thắc mắc (sẽ hỏi thầy cô trên lớp)</label><textarea id="qs" rows="3" placeholder="Ví dụ: Vì sao khí hiếm lại có 8 electron ở lớp ngoài cùng?">${esc(p.questions)}</textarea>
          <p class="tiny" id="saved"></p></div>
      </div></div>${nav()}`;
    const save = () => { p.understood = $('#und').value; p.questions = $('#qs').value; saveP(); $('#saved').textContent = 'Đã lưu trên máy của bạn ✓'; };
    $('#und').oninput = $('#qs').oninput = save;
    setPuppyContext({ lessonId: l.id, title: l.title });
  }
  $$('.rail nav a').forEach((a) => a.addEventListener('click', () => Voice.stop()));
}

function togglePlay(btn, script) {
  if (btn.classList.contains('playing')) { Voice.stop(); sessionStorage.removeItem('autoplay'); return; }
  $$('.btn-play').forEach((b) => b.classList.remove('playing'));
  btn.classList.add('playing'); $('.lb', btn).textContent = 'Tạm dừng';
  sessionStorage.setItem('autoplay', '1');
  Voice.speak(script).then((done) => { if (!done) sessionStorage.removeItem('autoplay'); });
}

// Câu hỏi + bậc thang gợi ý
function checkBox(q, key, num, quizMode = false) {
  return `<div class="check" data-key="${key}">
    <p class="q">${num ? `<b>Câu ${num}.</b> ` : '<span class="kicker">Kiểm tra nhanh</span> '}${fmt(q.q, true)}</p>
    <div class="opts">${q.options.map((o, i) => `<label><input type="radio" name="${key}" value="${i}"><span class="letter">${'ABCD'[i]}</span><span>${fmt(o, true)}</span></label>`).join('')}</div>
    <div class="hint-ladder">${(q.hints || []).length ? `<button class="btn sm ghost" data-hint>💡 Xem gợi ý 1/${q.hints.length}</button>` : ''}<button class="btn sm ghost" data-ask>🐶 Hỏi Puppy về câu này</button>${quizMode ? '' : '<button class="btn sm" data-check>Kiểm tra</button>'}</div>
    <ol class="hints"></ol><p class="fb"></p></div>`;
}
const AKEY = 'goc-phan-tu.answers';
const answers = (() => { try { return JSON.parse(sessionStorage.getItem(AKEY) || '{}'); } catch { return {}; } })();
function wireCheck(root, q, key, onResult, quizMode = false) {
  const box = $(`[data-key="${key}"]`, root);
  let h = 0;
  // giữ lựa chọn của HS (kể cả khi mở bảng tra cứu, sang Xưởng rồi quay lại)
  if (answers[key] != null) { const r = $(`input[value="${answers[key]}"]`, box); if (r) r.checked = true; }
  $$('input[type=radio]', box).forEach((r) => r.addEventListener('change', () => { answers[key] = r.value; try { sessionStorage.setItem(AKEY, JSON.stringify(answers)); } catch {} }));
  $('[data-hint]', box)?.addEventListener('click', (e) => {
    if (h >= q.hints.length) return;
    $('.hints', box).insertAdjacentHTML('beforeend', `<li>${fmt(q.hints[h], true)}</li>`);
    h++;
    e.currentTarget.textContent = h < q.hints.length ? `💡 Xem gợi ý ${h + 1}/${q.hints.length}` : '💡 Đã hết gợi ý';
    e.currentTarget.disabled = h >= q.hints.length;
  });
  $('[data-ask]', box).onclick = () => openChat({ item: q, prompt: (L() === 'en' ? 'I need help with this question: ' : 'Puppy ơi, mình chưa biết làm câu này: ') + q.q });
  $('[data-check]', box)?.addEventListener('click', () => {
    const pick = $('input:checked', box);
    if (!pick) { $('.fb', box).textContent = 'Bạn chọn một đáp án trước nhé!'; return; }
    const ok = +pick.value === q.answer;
    box.classList.remove('right', 'wrong'); box.classList.add(ok ? 'right' : 'wrong');
    $('.fb', box).innerHTML = ok ? `✅ Chính xác! ${q.explain ? fmt(q.explain, true) : ''}` : '🤔 Chưa đúng rồi. Thử mở gợi ý hoặc hỏi Puppy, rồi chọn lại nhé!';
    if (ok) puppySay(L() === 'en' ? 'Well done! Can you explain *why*?' : 'Giỏi quá! Bạn giải thích được *vì sao* không?');
    onResult?.(ok);
  });
}

// ---------- XƯỞNG PHÂN TỬ ----------
let labDraw = null; // khay thay đổi (kể cả từ bảng trượt tra cứu) → vẽ lại xưởng nếu đang mở
document.addEventListener('labtray', () => labDraw?.());
function viewLab() {
  const els = Object.keys(ELS).filter((s) => ELS[s].valence.some((v) => v > 0)).sort((a, b) => ELS[a].z - ELS[b].z);
  const tray = getTray();
  main.innerHTML = `
  <div class="sec-h"><h1>🧪 Xưởng phân tử</h1></div>
  <p class="lead">Bấm vào nguyên tố để thêm nguyên tử vào khay (hoặc thêm từ nút <b>Tra cứu BTH</b> khi đang học). Xưởng sẽ cho bạn biết công thức, khối lượng phân tử, đây là đơn chất hay hợp chất – và phân tử 2 nguyên tố có <b>cân bằng hóa trị</b> không.</p>
  <div class="lab">
    <div class="card"><h4>Bảng nguyên tố</h4><div class="ptable">${els.map((s) => `<button data-s="${s}" style="--c:${ELS[s].color}" title="${esc(ELS[s].name)}"><b>${s}</b><small>${String(ELS[s].mass).replace('.', ',')}</small></button>`).join('')}</div>
      <div class="row"><button class="btn sm" id="clear">Xóa khay</button></div></div>
    <div class="card lab-out" id="labOut"></div>
  </div>`;
  const draw = () => {
    const keys = trayKeys();
    const out = $('#labOut');
    if (!out) return;
    if (!keys.length) { out.innerHTML = `<div class="empty">${puppySVG({ size: 100, cls: 'think' })}<p>Khay đang trống. Thử ghép phân tử nước: 2 × H và 1 × O!</p></div>`; return; }
    const f = keys.map((k) => k + (tray[k] > 1 ? tray[k] : '')).join('');
    const M = massOf(f);
    let val = '';
    if (keys.length === 2) {
      const [A, B] = keys; const a = ELS[A].valence, b = ELS[B].valence;
      const ok = a.some((va) => b.some((vb) => tray[A] * va === tray[B] * vb));
      val = `<div class="valcheck ${ok ? 'ok' : ''}">${ok ? '⚖️ Có cách chọn hóa trị để x × a = y × b – phân tử này <b>hợp lý</b>!' : '⚖️ Chưa cân bằng hóa trị. Thử thay đổi số nguyên tử xem!'}<br><span class="tiny">Hóa trị thường gặp: ${A}: ${a.map(roman).join(', ')} · ${B}: ${b.map(roman).join(', ')}</span></div>`;
    }
    out.innerHTML = `
      <div class="tray">${keys.map((k) => `<span class="tchip" style="--c:${ELS[k].color}">${k} × ${tray[k]} <button data-m="${k}" aria-label="bớt">−</button></span>`).join('')}</div>
      <div class="formula">${fmt(f, true)}</div>
      <div class="facts"><div><small>Khối lượng phân tử</small><b>${String(Math.round(M * 10) / 10).replace('.', ',')} amu</b></div>
      <div><small>Loại chất</small><b>${keys.length === 1 ? 'Đơn chất' : 'Hợp chất'}</b></div>
      <div><small>Số nguyên tử</small><b>${keys.reduce((t, k) => t + tray[k], 0)}</b></div></div>
      <p class="muted">= ${keys.map((k) => `${tray[k] > 1 ? tray[k] + ' × ' : ''}${String(ELS[k].mass).replace('.', ',')}`).join(' + ')}</p>${val}
      <button class="btn sm ghost" id="labAsk">🐶 Hỏi Puppy về phân tử này</button>`;
    $$('[data-m]', out).forEach((b) => (b.onclick = () => removeFromTray(b.dataset.m)));
    $('#labAsk').onclick = () => openChat({ prompt: `Puppy ơi, mình vừa ghép được ${f}. Phân tử này có thật không và mình nên kiểm tra điều gì?` });
  };
  $$('.ptable button').forEach((b) => (b.onclick = () => addToTray(b.dataset.s)));
  $('#clear').onclick = () => clearTray();
  labDraw = draw;
  draw();
  setPuppyContext({ lessonId: 'bai7', title: 'Xưởng phân tử' });
}
const roman = (n) => ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][n] || n;

// ---------- SỔ CHUẨN BỊ ----------
function viewNotebook() {
  main.innerHTML = `
  <div class="sec-h"><h1>📒 Sổ chuẩn bị bài</h1><div class="row"><button class="btn" id="print">🖨 In phiếu</button><button class="btn" id="copy">📋 Sao chép</button></div></div>
  <p class="lead">Mọi ghi chép lưu ngay trên máy của bạn. Mang những câu hỏi này lên lớp để hỏi thầy cô nhé!</p>
  <div class="notebook">${C.lessons.map((l) => { const p = lp(l.id); return `
    <div class="card nb" style="--lc:${l.color}"><div class="nb-h"><span class="code">${esc(l.code)}</span><h3>${esc(l.title)}</h3><span class="ring sm" style="--p:${lessonPct(l)}"><i>${lessonPct(l)}%</i></span></div>
      <p class="tiny">Đã xem ${p.seen.filter((x) => x !== 'warm').length}/${l.slides.length} bước · Kiểm tra nhanh đúng ${Object.values(p.checks).filter(Boolean).length} · Thử sức: ${p.quiz != null ? p.quiz + '/' + l.quiz.length : 'chưa làm'}</p>
      <label>Điều mình đã hiểu</label><textarea data-l="${l.id}" data-f="understood" rows="3">${esc(p.understood)}</textarea>
      <label>Điều mình còn thắc mắc</label><textarea data-l="${l.id}" data-f="questions" rows="3">${esc(p.questions)}</textarea>
      <a class="btn sm" href="#/bai/${l.id}">Mở bài →</a></div>`; }).join('')}</div>`;
  $$('textarea[data-l]').forEach((t) => (t.oninput = () => { lp(t.dataset.l)[t.dataset.f] = t.value; saveP(); }));
  $('#print').onclick = () => window.print();
  $('#copy').onclick = () => {
    const txt = C.lessons.map((l) => { const p = lp(l.id); return `${l.code}: ${l.title}\n- Đã hiểu: ${p.understood || '…'}\n- Thắc mắc: ${p.questions || '…'}\n- Thử sức: ${p.quiz ?? '-'}/${l.quiz.length}`; }).join('\n\n');
    navigator.clipboard.writeText(txt).then(() => ($('#copy').textContent = '✓ Đã sao chép'));
  };
  setPuppyContext({ lessonId: null });
}

// ---------- điều hướng ----------
function route() {
  Voice.stop();
  const [, page, a, b] = location.hash.split('/');
  $$('.nav a').forEach((x) => x.classList.toggle('on', x.dataset.nav === (page || 'home')));
  labDraw = null;
  updateBTHFab(page);
  if (page === 'bai') viewLesson(a, b);
  else if (page === 'xuong') viewLab();
  else if (page === 'bang-tuan-hoan') viewPeriodic(main, a);
  else if (page === 'so-tay') viewNotebook();
  else viewHome();
  if (!b) window.scrollTo({ top: 0 });
  $('#voicePanel')?.remove();
}

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea') || e.target.closest('#bth-drawer, #pup-chat, #voicePanel') || document.getElementById('bth-drawer')) return;
  const [, page, id, step] = location.hash.split('/');
  if (page !== 'bai') return;
  if (e.key === 'ArrowRight') location.hash = `#/bai/${id}/${(+step || 0) + 1}`;
  if (e.key === 'ArrowLeft' && +step > 0) location.hash = `#/bai/${id}/${+step - 1}`;
  if (e.key.toLowerCase() === 'a') $('#play')?.click();
});

(async function init() {
  try {
    [C, CONFIG] = await Promise.all([loadContent(), fetch('/api/config').then((r) => (r.ok ? r.json() : {})).catch(() => ({}))]);
  } catch (e) {
    main.innerHTML = `<div class="card"><h2>Chưa tải được học liệu</h2><p>${esc(e.message)}. Hãy chạy trang bằng máy chủ (xem README).</p></div>`;
    return;
  }
  CONFIG = { ai: false, tts: false, ...CONFIG };
  Voice.setServerTTS(CONFIG.tts);
  ELS = { ...asElements(), ...C.elements };
  setElements(ELS);
  document.title = C.site.title + ' – ' + C.site.topic;
  header();
  mountPuppy(C, CONFIG);
  mountBTH();
  addEventListener('hashchange', route);
  route();
})();
