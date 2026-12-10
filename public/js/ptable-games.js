// ptable-games.js — "Góc trò chơi hóa học" (chuyển từ mã nguồn của giáo viên):
//  1) Đố phát âm: nghe tên IUPAC → chọn đúng nguyên tố (điểm + chuỗi đúng)
//  2) Thẻ ghi nhớ: lật thẻ xem phiên âm, trộn thẻ
//  3) Căn phòng khám phá: bấm đồ vật để tìm nguyên tố tạo nên chúng (14 đồ vật)
import { PT, BY, CATS, fmtMass, shells } from './ptable-data.js';
import { ROOM_OBJECTS, ROOM_SVG } from './room-scene.js';
import { chime } from './chime.js';
import * as Voice from './voice.js';

const ss = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} };
const cs = (e) => `--cb:${CATS[e.cat].bg};--ci:${CATS[e.cat].ink}`;
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function mountGames(host, { pronounce, shellModel, onPick }) {
  let tab = ss('pt-game-tab', 'quiz');
  host.innerHTML = `<div class="seg game-tabs" id="gTabs"><button data-g="quiz">🎧 Đố phát âm</button><button data-g="flash">🃏 Thẻ ghi nhớ</button><button data-g="room">🏠 Căn phòng khám phá</button></div><div id="gBody"></div>`;
  const body = host.querySelector('#gBody');
  const go = (t) => { tab = t; keep('pt-game-tab', t); Voice.stop(); host.querySelectorAll('#gTabs button').forEach((b) => b.classList.toggle('on', b.dataset.g === t)); ({ quiz, flash, room })[t](); };
  host.querySelector('#gTabs').onclick = (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.g); };

  // ---------- 1. Đố phát âm ----------
  const score = ss('pt-quiz', { pts: 0, streak: 0 });
  function quiz() {
    let target, answered = false;
    body.innerHTML = `<div class="g-quiz"><div class="g-score"><span>Điểm: <b id="qPts">${score.pts}</b></span><span>Chuỗi đúng: <b id="qStk">${score.streak}</b> 🔥</span></div>
      <p class="lead">Nghe Puppy đọc tên nguyên tố, rồi chọn đúng ô nhé!</p>
      <div class="row center"><button class="btn primary" id="qPlay">🔊 Nghe lại</button><span class="ipa" id="qIpa"></span></div>
      <div class="g-opts" id="qOpts"></div><p class="g-fb" id="qFb" role="status"></p>
      <div class="row center"><button class="btn" id="qNext">Câu tiếp theo →</button></div></div>`;
    const next = () => {
      answered = false;
      target = PT[Math.floor(Math.random() * PT.length)];
      const opts = shuffle([target, ...shuffle(PT.filter((e) => e !== target)).slice(0, 3)]);
      body.querySelector('#qIpa').textContent = `Gợi ý phiên âm: ${target.ipa}`;
      body.querySelector('#qFb').textContent = '';
      body.querySelector('#qOpts').innerHTML = opts.map((e) => `<button data-s="${e.s}"><span class="qsym" style="${cs(e)}"><small>${e.z}</small>${e.s}</span><span><b>${e.en}</b><small>KLNT: ${fmtMass(e.m)} amu</small></span></button>`).join('');
      body.querySelectorAll('#qOpts button').forEach((b) => (b.onclick = () => check(b)));
      pronounce(target.s, 0.9);
    };
    const check = (b) => {
      if (answered) return; answered = true;
      const ok = b.dataset.s === target.s;
      score.pts += ok ? 10 : 0; score.streak = ok ? score.streak + 1 : 0; keep('pt-quiz', score);
      b.classList.add(ok ? 'right' : 'wrong');
      if (!ok) body.querySelector(`#qOpts [data-s="${target.s}"]`).classList.add('right');
      body.querySelector('#qFb').innerHTML = ok ? `✅ Chính xác! <b>${target.en} (${target.s})</b> – đọc: ${target.viP}` : `❌ Chưa đúng! Đáp án là <b>${target.en} (${target.s})</b>.`;
      body.querySelector('#qPts').textContent = score.pts; body.querySelector('#qStk').textContent = score.streak;
      if (ok) chime(target.z);
    };
    body.querySelector('#qPlay').onclick = () => pronounce(target.s, 0.85);
    body.querySelector('#qNext').onclick = next;
    next();
  }

  // ---------- 2. Thẻ ghi nhớ ----------
  let deck = [...PT], fi = 0;
  function flash() {
    body.innerHTML = `<div class="g-flash"><p class="tiny center" id="fcN"></p>
      <button class="fc" id="fc" aria-live="polite"><span class="fc-in"><span class="fc-front" id="fcF"></span><span class="fc-back" id="fcB"></span></span></button>
      <p class="tiny center">Bấm vào thẻ để lật và nghe phát âm</p>
      <div class="row center"><button class="btn sm" id="fcPrev">← Trước</button><button class="btn sm" id="fcSay">🔊 Nghe</button><button class="btn sm" id="fcShuf">🔀 Trộn thẻ</button><button class="btn sm" id="fcNext">Sau →</button></div></div>`;
    const draw = () => {
      const e = deck[fi];
      body.querySelector('#fc').classList.remove('flip');
      body.querySelector('#fcN').textContent = `${fi + 1} / ${deck.length}`;
      const f = body.querySelector('#fcF'); f.setAttribute('style', cs(e));
      f.innerHTML = `<small>Số hiệu: ${e.z}</small><b>${e.s}</b><span>${e.en}</span>`;
      body.querySelector('#fcB').innerHTML = `<small>${e.en} (${e.s}) · Z = ${e.z}</small><b class="ipa">${e.ipa}</b><span>Cách đọc: <b>${e.viP}</b></span><span class="tiny">${fmtMass(e.m)} amu · lớp e: ${shells(e.z).join(', ')}</span>`;
    };
    body.querySelector('#fc').onclick = () => { const c = body.querySelector('#fc'); c.classList.toggle('flip'); if (c.classList.contains('flip')) pronounce(deck[fi].s, 0.9); else chime(deck[fi].z); };
    body.querySelector('#fcSay').onclick = () => pronounce(deck[fi].s, 0.9);
    body.querySelector('#fcNext').onclick = () => { fi = (fi + 1) % deck.length; draw(); };
    body.querySelector('#fcPrev').onclick = () => { fi = (fi - 1 + deck.length) % deck.length; draw(); };
    body.querySelector('#fcShuf').onclick = () => { deck = shuffle(PT); fi = 0; draw(); };
    draw();
  }

  // ---------- 3. Căn phòng khám phá ----------
  const found = new Set(ss('pt-room', []));
  function room() {
    const total = Object.keys(ROOM_OBJECTS).length;
    body.innerHTML = `<div class="g-room"><div class="room-bar"><span>✨ Nhấn vào đồ vật bất kì trong căn phòng để khám phá nguyên tố tạo nên chúng!</span><b id="rCount"></b></div>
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
      box.innerHTML = `<button class="x" aria-label="Đóng">✕</button>
        <div class="ri-obj">${o.svg}<div><b>${o.title}</b><p>${o.desc}</p></div></div>
        <div class="ri-el"><div class="dd-sym big" style="${cs(e)}"><span>${e.z}</span><b>${e.s}</b><small>${fmtMass(e.m)}</small></div>
          <div><h4>${e.en}</h4><p class="ipa">${e.ipa} · <b>${e.viP}</b></p><p class="tiny">${e.fact}</p>
          <div class="row"><button class="btn sm primary" id="riSay">🔊 Nghe</button><button class="btn sm" id="riSlow">🐢 Chậm</button><button class="btn sm" id="riPick">Xem trên bảng</button></div></div>
          <div class="ri-bohr">${shellModel(e.s, 130)}<small>${e.z}p · ${e.z}e</small></div></div>`;
      box.querySelector('.x').onclick = () => (box.hidden = true);
      box.querySelector('#riSay').onclick = () => pronounce(e.s, 0.9);
      box.querySelector('#riSlow').onclick = () => pronounce(e.s, 0.6);
      box.querySelector('#riPick').onclick = () => { onPick?.(e.s); box.hidden = true; };
      pronounce(e.s, 0.9);
    };
    count();
  }

  go(tab);
  return { stop: () => Voice.stop() };
}
