// ptable-games.js — "Góc Trò Chơi Hóa Học", dựng lại đúng như bản gốc của giáo viên:
//  1) Đố vui nghe nhìn: nghe tên IUPAC → chọn đúng nguyên tố (Điểm số + Chuỗi đúng)
//  2) Lật thẻ: thẻ 3D, mặt trước màu nhóm nguyên tố, mặt sau phiên âm & cách đọc gợi ý
//  3) Căn phòng kì diệu: bấm 14 đồ vật trong phòng để khám phá nguyên tố tạo nên chúng
import { PT, CATS, fmtMass } from './ptable-data.js';
import { ROOM_OBJECTS, ROOM_SVG } from './room-scene.js';
import { chime } from './chime.js';
import * as Sound from './sound.js';
import * as Voice from './voice.js';

const ss = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} };
const col = (e) => CATS[e.cat].bg;
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const closeModal = () => document.querySelector('.modal .x')?.click();

export function mountGames(host, { pronounce, shellModel, IC }) {
  let tab = ss('pt-game-tab', 'quiz');
  host.innerHTML = `<div class="g-tabs" id="gTabs" role="tablist">
      <button type="button" data-g="quiz">${IC.vol}<span>Đố vui nghe nhìn</span></button>
      <button type="button" data-g="flash"><span class="ti">🃏</span><span>Lật thẻ</span></button>
      <button type="button" data-g="room"><span class="ti">✨</span><span>Căn phòng kì diệu</span></button></div>
    <div id="gBody" class="g-body"></div>`;
  const body = host.querySelector('#gBody');
  const go = (t) => { tab = t; keep('pt-game-tab', t); Voice.stop(); host.querySelectorAll('#gTabs button').forEach((b) => b.classList.toggle('on', b.dataset.g === t)); ({ quiz, flash, room })[t](); };
  host.querySelector('#gTabs').onclick = (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.g); };

  // ---------- 1. Đố vui nghe nhìn ----------
  const score = ss('pt-quiz', { pts: 0, streak: 0 });
  function quiz() {
    let target, answered = false;
    body.innerHTML = `<div class="g-quiz">
      <div class="g-bar"><span>Điểm số: <strong class="sc" id="qPts">${score.pts}</strong></span><span>Chuỗi đúng: <strong class="st" id="qStk">${score.streak} 🔥</strong></span></div>
      <div class="g-listen"><button type="button" class="g-spk" id="qPlay" aria-label="Nghe lại phát âm">${IC.vol}</button>
        <div class="cap">Bấm vào loa để nghe lại phát âm</div><div class="g-ipa" id="qIpa"></div></div>
      <div class="g-opts" id="qOpts"></div>
      <div class="g-fb" id="qFb" role="status"></div>
      <div class="g-foot"><button type="button" class="b-blue" id="qNext">Câu tiếp theo ${IC.chevR}</button><button type="button" class="b-gray" id="qExit">Thoát</button></div></div>`;
    const next = () => {
      answered = false;
      target = PT[Math.floor(Math.random() * PT.length)];
      const opts = shuffle([target, ...shuffle(PT.filter((e) => e !== target)).slice(0, 3)]);
      body.querySelector('#qIpa').textContent = target.ipa;
      const fb = body.querySelector('#qFb'); fb.className = 'g-fb'; fb.textContent = '';
      body.querySelector('#qOpts').innerHTML = opts.map((e) => `<button type="button" data-s="${e.s}"><span class="sq" style="--el:${col(e)}"><small>${e.z}</small>${e.s}</span><span><b>${e.en}</b><small>KLNT: ${fmtMass(e.mass)}</small></span></button>`).join('');
      body.querySelectorAll('#qOpts button').forEach((b) => (b.onclick = () => check(b)));
      Voice.speak(`${target.en}.`, { lang: 'en', rate: 0.85 / 0.93, style: 'natural' });
    };
    const check = (b) => {
      if (answered) return; answered = true;
      const ok = b.dataset.s === target.s;
      score.pts += ok ? 10 : 0; score.streak = ok ? score.streak + 1 : 0; keep('pt-quiz', score);
      b.classList.add(ok ? 'right' : 'wrong');
      const fb = body.querySelector('#qFb');
      fb.className = `g-fb ${ok ? 'ok' : 'no'}`;
      fb.innerHTML = ok ? `${IC.check}<span>Chính xác! ${target.en} (${target.s}) - ${target.viP}</span>` : `${IC.xmark}<span>Chưa đúng! Đáp án là ${target.en} (${target.s}).</span>`;
      body.querySelector('#qPts').textContent = score.pts; body.querySelector('#qStk').textContent = `${score.streak} 🔥`;
      if (ok) chime(target.z);
      Sound.play(ok ? 'correct' : 'wrong');
    };
    body.querySelector('#qPlay').onclick = () => Voice.speak(`${target.en}.`, { lang: 'en', rate: 0.85 / 0.93, style: 'natural' });
    body.querySelector('#qNext').onclick = next;
    body.querySelector('#qExit').onclick = closeModal;
    next();
  }

  // ---------- 2. Lật thẻ ----------
  let deck = [...PT], fi = 0;
  function flash() {
    body.innerHTML = `<div class="g-flash">
      <div class="g-bar"><span>Thẻ nguyên tố: <strong class="sc" id="fcN"></strong></span><button type="button" class="g-link" id="fcShuf"><span aria-hidden="true">🔀</span> Trộn thẻ ngẫu nhiên</button></div>
      <div class="fc3d" id="fc" role="button" tabindex="0" aria-label="Lật thẻ"><div class="fc-in" id="fcIn">
        <div class="fc-front" id="fcF"></div>
        <div class="fc-back" id="fcB"></div></div></div>
      <div class="g-nav"><button type="button" class="b-gray" id="fcPrev">${IC.chevL}Thẻ trước</button><button type="button" class="b-sun" id="fcFlip"><span aria-hidden="true">🔁</span> Lật thẻ</button><button type="button" class="b-navy" id="fcNext">Thẻ tiếp${IC.chevR}</button></div></div>`;
    const say = (rate) => { const e = deck[fi]; chime(e.z); Voice.speak(`${e.en}.`, { lang: 'en', rate: rate / 0.93, style: 'natural' }); };
    const draw = () => {
      const e = deck[fi];
      body.querySelector('#fc').classList.remove('flip');
      body.querySelector('#fcN').textContent = `${fi + 1} / ${deck.length}`;
      const f = body.querySelector('#fcF'); f.style.background = col(e);
      f.innerHTML = `<div class="fc-top"><span>Số hiệu: ${e.z}</span><span>Mặt trước • Bấm để lật</span></div>
        <div class="fc-mid"><b>${e.s}</b><span>${e.en}</span></div><div class="fc-hint"><span aria-hidden="true">🔄</span> Nhấn vào thẻ để xem phiên âm &amp; nghe đọc</div>`;
      body.querySelector('#fcB').innerHTML = `<div class="fc-top"><span>${e.en} (${e.s}) • Z = ${e.z}</span><span>Mặt sau • Phiên âm &amp; Âm thanh</span></div>
        <div class="fc-mid"><div class="lbl">Phiên âm Quốc tế</div><div class="ipa">${e.ipa}</div>
          <div class="gd"><span>Cách đọc gợi ý cho học sinh:</span><strong>${e.viP}</strong></div></div>
        <div class="fc-acts"><button type="button" class="b-sky" data-r="0.9">${IC.vol}Nghe phát âm</button><button type="button" class="b-ghost" data-r="0.55">${IC.turtle}Đọc chậm</button></div>`;
      body.querySelectorAll('#fcB .fc-acts button').forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); say(+b.dataset.r); }));
    };
    const flip = () => { const c = body.querySelector('#fc'); c.classList.toggle('flip'); if (c.classList.contains('flip')) say(0.9); else chime(deck[fi].z); };
    body.querySelector('#fc').onclick = flip;
    body.querySelector('#fc').onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flip(); } };
    body.querySelector('#fcFlip').onclick = flip;
    body.querySelector('#fcNext').onclick = () => { fi = (fi + 1) % deck.length; draw(); };
    body.querySelector('#fcPrev').onclick = () => { fi = (fi - 1 + deck.length) % deck.length; draw(); };
    body.querySelector('#fcShuf').onclick = () => { deck = shuffle(PT); fi = 0; draw(); };
    draw();
  }

  // ---------- 3. Căn phòng kì diệu ----------
  const found = new Set(ss('pt-room', []));
  function room() {
    const total = Object.keys(ROOM_OBJECTS).length;
    body.innerHTML = `<div class="g-room"><div class="room-bar"><span><span aria-hidden="true">✨</span> Hãy nhấn vào bất kỳ đồ vật nào trong căn phòng để phóng to và khám phá nguyên tố hóa học tạo nên chúng!</span><b id="rCount"></b></div>
      <div class="room-stage">${ROOM_SVG}<div class="room-insp" id="rInsp" hidden></div></div></div>`;
    const count = () => (body.querySelector('#rCount').textContent = `Đã khám phá: ${found.size} / ${total} đồ vật`);
    body.querySelectorAll('[data-room]').forEach((g) => {
      g.classList.toggle('found', found.has(g.dataset.room));
      const open = () => inspect(g.dataset.room);
      g.addEventListener('click', open);
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } });
    });
    const inspect = (k) => {
      const o = ROOM_OBJECTS[k], e = PT[o.z - 1];
      found.add(k); keep('pt-room', [...found]); count();
      body.querySelector(`[data-room="${k}"]`)?.classList.add('found');
      const box = body.querySelector('#rInsp');
      box.hidden = false;
      box.innerHTML = `<div class="ri-card">
        <div class="ri-h"><div class="ri-ico">${o.svg}</div><div><b>${o.title}</b><p>${o.desc}</p></div><button type="button" class="ri-x" aria-label="Đóng">✕</button></div>
        <div class="ri-mid"><div class="ri-l">
            <div class="ri-el"><div class="ri-box" style="background:${col(e)}"><span class="t"><span>${e.z}</span>${IC.volLow}</span><b>${e.s}</b><small>${fmtMass(e.mass)}</small></div>
              <div><div class="k">Nguyên tố tạo nên vật thể:</div><h4>${e.en}</h4><span class="ipa">${e.ipa}</span></div></div>
            <div class="ri-gd"><span>Cách đọc gợi ý cho học sinh:</span> <strong>${e.viP}</strong></div>
            <div class="ri-acts"><button type="button" class="b-navy" data-r="0.9">${IC.vol}Phát âm chuẩn</button><button type="button" class="b-soft" data-r="0.55">${IC.turtle}Đọc chậm</button></div></div>
          <div class="ri-bohr"><span class="cap">Mô hình nguyên tử</span>${shellModel(e.s, 128)}<div class="leg"><span>Hạt nhân: <strong class="p">${e.z}p</strong></span><span>Vỏ: <strong class="e">${e.z}e</strong></span></div></div></div>
        <div class="ri-f"><span>${e.fact}</span><button type="button" class="b-blue ri-go">Tiếp tục khám phá</button></div></div>`;
      const close = () => (box.hidden = true);
      box.querySelector('.ri-x').onclick = close;
      box.querySelector('.ri-go').onclick = close;
      box.onclick = (ev) => { if (ev.target === box) close(); };
      box.querySelectorAll('.ri-acts button').forEach((b) => (b.onclick = () => pronounce(e.s, +b.dataset.r)));
      pronounce(e.s, 0.9);
    };
    count();
  }

  go(tab);
  return { stop: () => Voice.stop() };
}
