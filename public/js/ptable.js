// ptable.js — Bảng tuần hoàn 20 nguyên tố: dựng lại ĐÚNG bố cục, chữ, dữ liệu và màu 5 nhóm của bản gốc của giáo viên
//  (Google Sites "Bảng tuần hoàn 20 nguyên tố hóa học"); nền navy lấy theo màu phong bì Học Bàn cho hài hòa.
//  • Trang đầy đủ #/bang-tuan-hoan[/Kí hiệu]: ô nguyên tố có chú thích, phát âm IUPAC (1× / chậm / đánh vần),
//    mô hình vỏ electron (Bohr), lọc theo nhóm màu, tìm kiếm, đọc 1 → 20, mẹo thuộc thứ tự, bảng tra phiên âm,
//    Góc trò chơi, Mô phỏng liên kết, Chia sẻ.
//  • Nút nổi "Tra cứu BTH" + bảng trượt tra nhanh (trong Bài học & Xưởng phân tử) – không tải lại trang.
import * as Sound from './sound.js';
import { PT, BY, CATS, GROUPS, GROUP_NUM, valText, shells, outer, fmtMass, bondInfo, pairType, matches } from './ptable-data.js';
import { addToTray, trayKeys } from './lab-tray.js';
import { fmt, esc } from './format.js';
import * as Voice from './voice.js';
import { openChat, setPuppyContext } from './puppy.js';
import { chime, setChime } from './chime.js';
import { openModal } from './modal.js';
// Trò chơi (kèm căn phòng khám phá) và mô phỏng liên kết chỉ tải khi mở → trang đầu nhẹ hơn ~80 KB
const lazyBuild = (load, pick, args) => (body) => {
  let inner = null, closed = false;
  body.innerHTML = '<p class="muted" style="padding:20px">Đang mở…</p>';
  load().then((m) => { if (closed) return; body.innerHTML = ''; inner = m[pick](body, args()); })
    .catch(() => { body.innerHTML = '<p class="muted" style="padding:20px">Chưa tải được, bạn kiểm tra mạng rồi thử lại nhé.</p>'; });
  return { stop: () => { closed = true; inner?.stop?.(); } }; // khi đóng bảng: dừng hoạt hình của trò chơi / mô phỏng
};

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const PREF = 'goc-phan-tu.pt';
const pref = Object.assign({ autoSpeak: true, mode: 'cat' }, (() => { try { return JSON.parse(localStorage.getItem(PREF) || '{}'); } catch { return {}; } })());
const savePref = () => { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch {} };

// ---------- icon nét (thay Font Awesome của bản gốc) ----------
const ic = (d, fill = false) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'}>${d}</svg>`;
export const IC = {
  atom: ic('<circle cx="12" cy="12" r="1.6" fill="currentColor"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>'),
  vol: ic('<path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
  volLow: ic('<path d="M5 9h3l5-4v14l-5-4H5z" fill="currentColor" stroke="none"/><path d="M16.5 9a4 4 0 0 1 0 6"/>'),
  mute: ic('<path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/><path d="m16 9 6 6M22 9l-6 6"/>'),
  game: ic('<path d="M7 7h10a5 5 0 0 1 4.6 7l-1 2.4a2.5 2.5 0 0 1-4.1.7L14 15h-4l-2.5 2.1a2.5 2.5 0 0 1-4.1-.7L2.4 14A5 5 0 0 1 7 7z"/><path d="M7.5 10v3M6 11.5h3"/><circle cx="16" cy="10.5" r=".9" fill="currentColor"/><circle cx="17.5" cy="12.8" r=".9" fill="currentColor"/>'),
  nodes: ic('<circle cx="12" cy="5" r="2.4"/><circle cx="5" cy="18" r="2.4"/><circle cx="19" cy="18" r="2.4"/><path d="M10.8 7.1 6.2 15.9M13.2 7.1l4.6 8.8M7.4 18h9.2"/>'),
  share: ic('<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 13.3 7.4 4.4M15.7 6.3l-7.4 4.4"/>'),
  hand: ic('<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1a1.5 1.5 0 0 1 3 0v1.5m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.7-2.3L4.3 15.6a1.6 1.6 0 0 1 2.4-2.1L9 15"/>'),
  mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
  bulb: ic('<path d="M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.9.8-1.5 1.8-1.5 3h-4c0-1.2-.6-2.2-1.5-3z"/>'),
  layers: ic('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
  scale: ic('<path d="M12 4v16M7 20h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>'),
  search: ic('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
  play: ic('<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="M10 8.2v7.6l6-3.8z" fill="#fff" stroke="none"/>'),
  stop: ic('<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><rect x="8.5" y="8.5" width="7" height="7" rx="1" fill="#fff" stroke="none"/>'),
  cap: ic('<path d="m12 4 10 5-10 5L2 9z"/><path d="M6 11v5c3.5 2.7 8.5 2.7 12 0v-5M22 9v6"/>'),
  list: ic('<path d="m3.5 6 1.5 1.5L8 4.5M3.5 12.5 5 14l3-3M3.5 19 5 20.5l3-3M11 6h10M11 12.5h10M11 19h10"/>'),
  chevL: ic('<path d="m15 5-7 7 7 7"/>'),
  chevR: ic('<path d="m9 5 7 7-7 7"/>'),
  copy: ic('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  check: ic('<circle cx="12" cy="12" r="9.5"/><path d="m8 12.3 2.7 2.7L16 9.6"/>'),
  xmark: ic('<circle cx="12" cy="12" r="9.5"/><path d="m9 9 6 6M15 9l-6 6"/>'),
  info: ic('<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.1"/>'),
  turtle: '<span class="ic emo" aria-hidden="true">🐢</span>',
};

// ---------- phát âm tên IUPAC: giọng tiếng Anh tự nhiên (không áp chất giọng "Đáng yêu"), tốc độ như bản gốc ----------
const NAT = 0.93; // tốc độ nền của chất giọng Tự nhiên trong voice.js → chia lại để ra đúng tốc độ bản gốc
export function pronounce(sym, rate = 0.9) {
  const e = BY[sym]; if (!e) return Promise.resolve(false);
  chime(e.z);
  return Voice.speak(`${e.en}.`, { lang: 'en', rate: rate / NAT, style: 'natural' });
}
function spell(sym) {
  const e = BY[sym];
  return Voice.speak(`${e.en}. Symbol: ${e.s.split('').join(' ')}. Atomic number: ${e.z}.`, { lang: 'en', rate: 0.85 / NAT, style: 'natural' });
}

// ---------- mô hình nguyên tử Bohr (như bản gốc: hạt nhân đỏ, electron xanh, các lớp quay) ----------
export function shellModel(sym, size = 192) {
  const e = BY[sym]; const sh = shells(e.z); const R = [30, 48, 66, 84];
  const rings = sh.map((n, i) => {
    const r = R[i];
    const dots = Array.from({ length: n }, (_, k) => { const a = (2 * Math.PI * k) / n - Math.PI / 2; return `<circle cx="${(100 + r * Math.cos(a)).toFixed(2)}" cy="${(100 + r * Math.sin(a)).toFixed(2)}" r="4.5" fill="#38bdf8" stroke="#ffffff" stroke-width="1.2"/>`; }).join('');
    return `<circle cx="100" cy="100" r="${r}" fill="none" stroke="#3b4f7a" stroke-width="1.5" stroke-dasharray="3 3"/><g class="bohr-orbit o${i + 1}">${dots}</g>`;
  }).join('');
  return `<svg class="bohr-svg" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="Mô hình nguyên tử Bohr của ${e.en}: các lớp electron ${sh.join(', ')}">
    ${rings}<circle cx="100" cy="100" r="16" fill="#f43f5e" stroke="#fecdd3" stroke-width="2"/><text x="100" y="104" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">+${e.z}</text></svg>`;
}

// ---------- lưới bảng tuần hoàn (dùng cho trang và bảng trượt thu nhỏ) ----------
const OUTER_C = { 1: '#ff8a93', 2: '#f3a833', 3: '#d7e35a', 4: '#9be564', 5: '#5fe0c0', 6: '#72d5ff', 7: '#9fb4ff', 8: '#c87df2' };
const BOND_C = { ion: '#ff8a93', cov: '#72d5ff', both: '#9be564', none: '#d6d3e3' };
const BOND_LABEL = { ion: 'Hay nhường e → ion dương', both: 'Nhận e (ion âm) hoặc dùng chung e', cov: 'Hay dùng chung e', none: 'Bền, hầu như không liên kết' };
const elColor = (e, mode = 'cat') => (mode === 'outer' ? OUTER_C[outer(e.z)] : mode === 'bond' ? BOND_C[bondInfo(e.s).kind] : CATS[e.cat].bg);
const catStyle = (e) => `--cb:${CATS[e.cat].bg};--ci:${CATS[e.cat].ink};--el:${CATS[e.cat].bg}`;
function tile(e, mode) {
  return `<button type="button" class="bt-el" data-s="${e.s}" style="--el:${elColor(e, mode)}" title="${e.en} – số hiệu ${e.z}">
    <span class="r1"><span>${e.z}</span>${IC.volLow}</span><span class="r2"><b>${e.s}</b><span class="nm">${e.en}</span></span><span class="ms">${fmtMass(e.mass)}</span></button>`;
}
function gridHTML(mode = 'cat', mini = false) {
  let h = `<div class="bt-grid ${mini ? 'mini' : ''}"><div class="bt-corner">Chu kỳ / Nhóm</div>`;
  GROUPS.forEach((g, i) => { h += `<div class="bt-gh ${[0, 1, 7].includes(i) ? 'd' : ''}">${g}<span>(Nhóm ${GROUP_NUM[i]})</span></div>`; });
  for (let p = 1; p <= 4; p++) {
    h += `<div class="bt-ph"><span>CK</span>${p}</div>`;
    for (let g = 1; g <= 8; g++) { const e = PT.find((x) => x.p === p && x.g === g); h += e ? tile(e, mode) : '<div class="bt-empty"></div>'; }
  }
  return h + '</div>';
}
const legend = (mode) => mode === 'outer'
  ? `<div class="bt-legend">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<span style="--el:${OUTER_C[n]}">${n} e lớp ngoài cùng</span>`).join('')}</div>`
  : mode === 'bond' ? `<div class="bt-legend">${Object.entries(BOND_LABEL).map(([k, t]) => `<span style="--el:${BOND_C[k]}">${t}</span>`).join('')}</div>` : '';

// ---------- TRANG ĐẦY ĐỦ (bố cục, chữ và màu theo bản gốc của giáo viên; nền navy theo màu phong bì Học Bàn) ----------
let seq = null; // đọc 1 → 20
export function viewPeriodic(main, start = 'H') {
  let sel = BY[start] ? start : 'H';
  let cat = 'all';
  const call = (side, pos, text, dark = false) => side === 'l'
    ? `<div class="bt-call l" style="${pos}"><span class="pill ${dark ? 'dark' : ''}">${text}</span><span class="arr"><i></i><b></b></span></div>`
    : `<div class="bt-call r" style="${pos}"><span class="arr"><b></b><i></i></span><span class="pill">${text}</span></div>`;
  main.innerHTML = `
  <div class="bth">
    <header class="bth-hero">
      <div class="bth-brand"><span class="bth-atom">${IC.atom}</span>
        <div><div class="bth-tags"><span class="bth-tag">Hóa Học &amp; KHTN THCS</span><span class="bth-prog">Chương trình GDPT 2018 (Danh pháp IUPAC)</span></div>
          <h1>Bảng Tuần Hoàn 20 Nguyên Tố Hóa Học</h1></div></div>
      <div class="bth-actions">
        <button type="button" class="bth-btn ghost" id="ptAuto"></button>
        <button type="button" class="bth-btn sun" id="ptGames">${IC.game}<span>Trò chơi</span></button>
        <button type="button" class="bth-btn sky" id="ptBond">${IC.nodes}<span>Liên kết hóa học</span></button>
        <button type="button" class="bth-btn white" id="ptShare">${IC.share}<span>Chia sẻ</span></button>
      </div>
    </header>

    <section class="bth-spot">
      <div class="bth-card bth-detail">
        <div class="bth-detail-h"><div><span class="bth-chip">Chi tiết ô nguyên tố</span><h2>Cấu trúc &amp; Cách đọc tên</h2></div><span class="bth-badge" id="ptBadge"></span></div>
        <div class="bt-anno">
          ${call('l', 'top:26px', 'Số hiệu nguyên tử', true)}
          <button type="button" class="bt-big" id="ptBig" title="Bấm để nghe phát âm"></button>
          ${call('r', 'top:74px', 'Ký hiệu hóa học')}${call('r', 'top:122px', 'Tên nguyên tố')}${call('r', 'bottom:20px', 'Khối lượng nguyên tử')}
        </div>
        <div class="bth-detail-f"><span>${IC.hand} Nhấn vào ô nguyên tố bất kỳ để nghe phát âm</span><b id="ptPos"></b></div>
      </div>
      <div class="bth-panel bth-studio">
        <div class="bth-say">
          <span class="bth-chip dark">Phiên âm Tiếng Anh</span>
          <div class="bth-saybox">
            <div class="bth-sayhead"><div><div class="nmrow"><h3 id="ptName"></h3><span class="bth-ipa" id="ptIpa"></span></div>
              <p class="viguide">Cách đọc gợi ý cho học sinh: <strong id="ptViP"></strong></p></div>
              <div class="bth-wave" id="ptWave" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>
            <div class="bth-saybtns"><button type="button" class="s1" id="ptSay1">${IC.vol}<span>Phát âm chuẩn (1x)</span></button><button type="button" class="s2" id="ptSaySlow">${IC.turtle}<span>Đọc chậm (0.6x)</span></button><button type="button" class="s3" id="ptSpell">${IC.mic}<span>Đánh vần Ký hiệu</span></button></div>
          </div>
          <div class="bth-fact"><p>${IC.bulb}<span><strong>Ứng dụng &amp; Ghi nhớ:</strong> <span id="ptFact"></span></span></p>
            <div class="row1"><span>${IC.layers}Lớp electron: <strong id="ptShells"></strong></span><span>${IC.scale}Hóa trị thường gặp: <strong id="ptVal"></strong></span></div>
            <div class="row2"><button type="button" id="ptAdd">➕ Thêm vào Xưởng ghép phân tử</button><button type="button" id="ptAsk">🐶 Hỏi Puppy</button></div></div>
        </div>
        <div class="bth-bohr"><span class="cap">Mô hình nguyên tử Bohr</span><div class="bohr-box" id="ptBohr"></div>
          <div class="leg"><span><i class="d nuc"></i>Hạt nhân (<span id="ptP"></span>)</span><span><i class="d e"></i>Electron (<span id="ptE"></span>)</span></div></div>
      </div>
    </section>

    <section class="bth-card bth-board">
      <div class="bth-tools">
        <div class="bth-filters" id="ptCats"><span class="lbl">Phân loại màu (Bấm để lọc):</span>
          <button type="button" data-cat="all" class="all on"><span>Tất cả (20)</span></button>
          ${Object.entries(CATS).map(([k, c]) => `<button type="button" data-cat="${k}" style="--el:${c.bg};--dot:${c.dot}"><i></i><span>${c.label}</span></button>`).join('')}
        </div>
        <div class="bth-find"><label class="srch">${IC.search}<input id="ptSearch" type="text" placeholder="Tìm tên, ký hiệu, số hiệu (VD: Na, 11)..." aria-label="Tìm nguyên tố"></label>
          <button type="button" class="bth-play" id="ptSeq">${IC.play}<span>Đọc 1 → 20</span></button></div>
      </div>
      <div class="bth-scroll"><div id="ptGrid"></div></div>
      <div class="bth-mode"><span class="lbl">Tô màu theo:</span><div class="seg" id="ptMode"><button type="button" data-m="cat">Nhóm màu (bản gốc)</button><button type="button" data-m="outer">Số e lớp ngoài cùng</button><button type="button" data-m="bond">Xu hướng liên kết</button></div><div id="ptLegend"></div></div>
      <div class="bth-mnemo">
        <div class="mm"><span class="capic">${IC.cap}</span><div><div class="t">Mẹo thuộc nhanh thứ tự 20 nguyên tố đầu tiên (Z = 1 → 20):</div>
          <p><span class="a">H</span>oàng <span class="a">He</span> <span class="a">Li</span> <span class="a">Be</span> <span class="a">B</span>à <span class="a">C</span>ô <span class="a">N</span>hân <span class="a">O</span>i <span class="a">F</span>ải <span class="a">Ne</span> • <span class="b">Na</span>àng <span class="b">Mg</span>ay <span class="b">Al</span>o <span class="b">Si</span>nh <span class="b">P</span>hố <span class="b">S</span>ạch <span class="b">Cl</span>o <span class="b">Ar</span> • <span class="c">K</span>hông <span class="c">Ca</span>ần</p></div></div>
        <div class="nav"><button type="button" id="ptPrev">${IC.chevL}Nguyên tố trước</button><button type="button" id="ptNext">Nguyên tố sau${IC.chevR}</button></div>
      </div>
    </section>

    <section class="bth-panel bth-quick">
      <div class="qh"><h2>${IC.list}<span>Bảng Tra Cứu Nhanh Phiên Âm 20 Nguyên Tố</span></h2><p>Nhấn vào từng dòng để nghe phát âm tiếng Anh chuẩn và xem chi tiết nguyên tố.</p></div>
      <div class="bth-qlist">${PT.map((e) => `<button type="button" data-s="${e.s}"><span class="sq" style="--el:${CATS[e.cat].bg}"><small>${e.z}</small>${e.s}</span><span class="tx"><b>${e.en}</b><span class="ph"><span class="ipa">${e.ipa}</span> • <span class="vip">${e.viP}</span></span></span><span class="spk">${IC.vol}</span></button>`).join('')}</div>
    </section>
    <footer class="bth-foot"><span><b>Bảng Tuần Hoàn 20 Nguyên Tố Hóa Học Đầu Tiên</b> • Thiết kế trực quan dành cho học sinh THCS</span><span>Màu sắc phân nhóm tham khảo theo sơ đồ bài giảng Hóa học • Hỗ trợ phát âm Tiếng Anh chuẩn IUPAC</span></footer>
  </div>`;

  const autoBtn = () => { $('#ptAuto').innerHTML = pref.autoSpeak ? `${IC.vol}<span>Tự động đọc: Bật</span>` : `${IC.mute}<span>Tự động đọc: Tắt</span>`; $('#ptAuto').classList.toggle('off', !pref.autoSpeak); $('#ptAuto').setAttribute('aria-pressed', pref.autoSpeak); };
  const drawGrid = () => {
    $('#ptGrid').innerHTML = gridHTML(pref.mode);
    $('#ptLegend').innerHTML = legend(pref.mode);
    $$('#ptMode button').forEach((b) => b.classList.toggle('on', b.dataset.m === pref.mode));
    $$('#ptGrid .bt-el').forEach((t) => (t.onclick = () => select(t.dataset.s, true)));
    filter(); mark();
  };
  const mark = () => $$('#ptGrid .bt-el').forEach((t) => t.classList.toggle('on', t.dataset.s === sel));
  // lọc như bản gốc: theo nhóm màu + tìm theo tên, kí hiệu, tên cũ, số hiệu (thêm tên tiếng Việt quen dùng)
  const filter = () => {
    const q = $('#ptSearch').value;
    $$('#ptGrid .bt-el').forEach((t) => { const e = BY[t.dataset.s]; t.classList.toggle('dim', !((cat === 'all' || e.cat === cat) && matches(e, q))); });
  };
  const select = (s, say = false) => {
    sel = s; mark(); render();
    try { history.replaceState(null, '', '#/bang-tuan-hoan/' + s); } catch {}
    if (say) { if (pref.autoSpeak) pronounce(s); else chime(BY[s].z); }
  };
  const render = () => {
    const e = BY[sel], c = CATS[e.cat];
    $('#ptBadge').textContent = e.catName; $('#ptBadge').style.background = c.bg;
    $('#ptBig').style.background = c.bg;
    $('#ptBig').innerHTML = `<span class="r1"><span class="z">${e.z}</span><span class="spk">${IC.vol}</span></span><span class="r2"><b>${e.s}</b><span class="nm">${e.en}</span></span><span class="ms">${fmtMass(e.mass)}</span>`;
    $('#ptPos').textContent = `Chu kỳ ${e.p} • Nhóm ${GROUPS[e.g - 1]}`;
    $('#ptName').textContent = e.en; $('#ptIpa').textContent = e.ipa; $('#ptViP').textContent = e.viP; $('#ptFact').textContent = e.fact;
    $('#ptShells').textContent = shells(e.z).join(' - '); $('#ptVal').textContent = valText(e);
    $('#ptBohr').innerHTML = shellModel(sel);
    $('#ptP').textContent = `${e.z}p`; $('#ptE').textContent = `${e.z}e`;
    $('#ptAdd').disabled = e.type === 'kh';
    $('#ptAdd').title = e.type === 'kh' ? 'Khí hiếm hầu như không liên kết' : '';
  };

  autoBtn();
  $('#ptAuto').onclick = () => { pref.autoSpeak = !pref.autoSpeak; savePref(); autoBtn(); setChime(true); if (!pref.autoSpeak) Voice.stop(); };
  $('#ptBig').onclick = () => pronounce(sel);
  $('#ptSay1').onclick = () => pronounce(sel, 0.9);
  $('#ptSaySlow').onclick = () => pronounce(sel, 0.55);
  $('#ptSpell').onclick = () => spell(sel);
  $('#ptAdd').onclick = () => { const n = addToTray(sel); toast(`Đã thêm ${sel} vào khay Xưởng (${n} nguyên tử).`, { href: '#/xuong', label: 'Mở Xưởng →' }); };
  $('#ptAsk').onclick = () => { const e = BY[sel]; openChat({ prompt: `Puppy ơi, nguyên tố ${e.s} (${e.en}) có ${outer(e.z)} electron lớp ngoài cùng thì thường tạo liên kết gì?` }); };
  $('#ptCats').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; cat = b.dataset.cat; $$('#ptCats button').forEach((x) => x.classList.toggle('on', x === b)); filter(); };
  $('#ptMode').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; pref.mode = b.dataset.m; savePref(); drawGrid(); };
  $('#ptSearch').oninput = filter;
  // như bản gốc: chuyển nguyên tố trước/sau không tự đọc
  $('#ptPrev').onclick = () => select(PT[Math.max(0, BY[sel].z - 2)].s);
  $('#ptNext').onclick = () => select(PT[Math.min(19, BY[sel].z)].s);
  $$('.bth-qlist button').forEach((b) => (b.onclick = () => { select(b.dataset.s, true); $('.bth-spot').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  const seqBtn = (on) => { const b = $('#ptSeq'); if (!b) return; b.classList.toggle('playing', on); b.innerHTML = on ? `${IC.stop}<span>Dừng đọc</span>` : `${IC.play}<span>Đọc 1 → 20</span>`; };
  $('#ptSeq').onclick = async () => {
    if (seq) { seq.stop = true; Voice.stop(); return; }
    const me = (seq = { stop: false });
    seqBtn(true);
    for (const e of PT) {
      if (me.stop || !$('#ptGrid')) break;
      select(e.s);
      await pronounce(e.s, 0.9);
      await new Promise((r) => setTimeout(r, 650));
    }
    seq = null; seqBtn(false);
  };
  $('#ptGames').onclick = () => openModal({ title: 'Góc Trò Chơi Hóa Học', sub: 'Chọn một trò chơi bên dưới để vừa học vừa khám phá 20 nguyên tố!', icon: IC.game, iconCls: 'sun', wide: true, build: lazyBuild(() => import('./ptable-games.js'), 'mountGames', () => ({ pronounce, shellModel, IC })) });
  $('#ptBond').onclick = () => openModal({ title: 'Mô Phỏng Liên Kết Hóa Học', sub: 'Kéo các nguyên tử lại gần nhau để quan sát sự dùng chung hoặc nhường - nhận electron!', icon: IC.nodes, iconCls: 'sky', wide: true, build: lazyBuild(() => import('./bond-sim.js'), 'mountBondSim', () => ({ IC })) });
  $('#ptShare').onclick = () => share(sel);
  // phím ← → (như bản gốc; không áp dụng khi đang gõ hoặc khi có hộp thoại)
  main.onkeydown = (ev) => {
    if (ev.target.matches('input, textarea') || $('.modal')) return;
    const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!d) return;
    const z = Math.min(20, Math.max(1, BY[sel].z + d)); ev.preventDefault();
    select(PT[z - 1].s, true); $(`#ptGrid [data-s="${PT[z - 1].s}"]`)?.focus();
  };

  // sóng âm khi đang đọc
  const off = Voice.on((t, d) => { const w = $('#ptWave'); if (!w) return off(); if (t === 'mouth') w.classList.toggle('on', d); });
  drawGrid(); render();
  setPuppyContext({ lessonId: 'bai6', title: 'Bảng tuần hoàn' });
}

// ---------- Chia sẻ (như bản gốc: liên kết + thẻ tóm tắt kiến thức) ----------
function share(sym) {
  const e = BY[sym];
  const url = location.href.split('#')[0] + '#/bang-tuan-hoan/' + e.s;
  const sum = `🧪 Nguyên tố: ${e.en} (${e.s}) - Z = ${e.z}\n🔊 Phiên âm: ${e.ipa} (${e.viP})\n⚖️ Khối lượng nguyên tử: ${fmtMass(e.mass)} amu\n💡 Ghi nhớ: ${e.fact}`;
  openModal({ title: 'Chia Sẻ Bảng Tuần Hoàn', icon: IC.share, iconCls: 'blue', build: (body) => {
    body.innerHTML = `<div class="bth-share">
      <p>Bạn có thể sao chép liên kết trang web hoặc sao chép thẻ thông tin nguyên tố đang chọn (<strong>${e.en} (${e.s})</strong>) để gửi cho bạn bè, giáo viên.</p>
      <div class="sh-link"><label for="shUrl">Liên kết dẫn tới nguyên tố này:</label><div class="r"><input id="shUrl" readonly value="${esc(url)}"><button type="button" id="shCopyUrl">${IC.copy}Sao chép</button></div></div>
      <div class="sh-sum"><div class="h"><span>Thẻ tóm tắt kiến thức:</span><button type="button" id="shCopySum">${IC.copy}Chép nội dung</button></div><pre>${esc(sum)}</pre></div>
      <p class="sh-ok" id="shFb" role="status" hidden>${IC.check}<span>Đã sao chép vào bộ nhớ tạm!</span></p>
      <div class="sh-f"><button type="button" class="sh-close">Đóng</button></div></div>`;
    const fb = (ok) => { const f = $('#shFb'); f.hidden = false; f.querySelector('span').textContent = ok ? 'Đã sao chép vào bộ nhớ tạm!' : 'Hãy bấm giữ để sao chép thủ công.'; setTimeout(() => (f.hidden = true), 2500); };
    const copy = (t) => (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => fb(true), () => { $('#shUrl').select(); fb(false); });
    $('#shCopyUrl').onclick = () => copy(url);
    $('#shCopySum').onclick = () => copy(sum);
    body.querySelector('.sh-close').onclick = () => document.querySelector('.modal .x')?.click();
  } });
}

// ---------- BẢNG TRƯỢT TRA CỨU NHANH ----------
let drawerSel = 'Na', drawerView = 'list';
export function mountBTH() {
  const fab = document.createElement('button');
  fab.id = 'bth-fab'; fab.hidden = true; fab.title = 'Tra cứu Bảng tuần hoàn (20 nguyên tố)';
  fab.setAttribute('aria-controls', 'bth-drawer'); fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="4" height="4" rx="1"/><rect x="18" y="3" width="4" height="4" rx="1"/><rect x="2" y="9" width="4" height="4" rx="1"/><rect x="6" y="9" width="4" height="4" rx="1"/><rect x="10" y="9" width="4" height="4" rx="1"/><rect x="14" y="9" width="4" height="4" rx="1"/><rect x="18" y="9" width="4" height="4" rx="1"/><rect x="2" y="15" width="4" height="4" rx="1"/><rect x="6" y="15" width="4" height="4" rx="1"/><rect x="10" y="15" width="4" height="4" rx="1"/><rect x="14" y="15" width="4" height="4" rx="1"/><rect x="18" y="15" width="4" height="4" rx="1"/></svg><span>Tra cứu BTH</span>`;
  fab.onclick = () => ($('#bth-drawer') ? closeDrawer() : openDrawer());
  document.body.append(fab);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#bth-drawer') && !$('.modal')) closeDrawer(); });
  document.addEventListener('labtray', () => { if ($('#bth-drawer')) drawDrawerDetail(); });
}
export function updateBTHFab(page) {
  const show = page === 'bai' || page === 'xuong';
  const fab = $('#bth-fab'); if (fab) fab.hidden = !show;
  document.body.classList.toggle('has-bth', show);
  if (!show) closeDrawer();
}

function openDrawer() {
  if ($('#bth-drawer')) return;
  const bd = document.createElement('div'); bd.id = 'bth-backdrop'; bd.onclick = closeDrawer;
  const dr = document.createElement('aside');
  dr.id = 'bth-drawer'; dr.setAttribute('role', 'dialog'); dr.setAttribute('aria-label', 'Tra cứu nhanh bảng tuần hoàn');
  dr.innerHTML = `<header><div><b>Tra cứu nhanh · 20 nguyên tố</b><small>Bài đang làm vẫn được giữ nguyên</small></div><button class="x" aria-label="Đóng">✕</button></header>
    <div class="dr-tools"><input type="search" id="drSearch" placeholder="Tìm: Cl, chlorine, natri, 17…" aria-label="Tìm nguyên tố"><div class="seg" id="drView"><button data-v="list">Bảng</button><button data-v="grid">Lưới</button></div></div>
    <div class="dr-body" id="drBody"></div><div class="dr-detail" id="drDetail" aria-live="polite"></div>`;
  document.body.append(bd, dr);
  requestAnimationFrame(() => { bd.classList.add('in'); dr.classList.add('in'); });
  $('#bth-fab').setAttribute('aria-expanded', 'true');
  $('.x', dr).onclick = closeDrawer;
  $('#drView').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; drawerView = b.dataset.v; drawDrawerBody(); };
  $('#drSearch').oninput = drawDrawerBody;
  drawDrawerBody(); drawDrawerDetail();
  setTimeout(() => $('#drSearch')?.focus({ preventScroll: true }), 250);
}
function closeDrawer() {
  const dr = $('#bth-drawer'), bd = $('#bth-backdrop');
  if (!dr) return;
  dr.classList.remove('in'); bd?.classList.remove('in');
  $('#bth-fab')?.setAttribute('aria-expanded', 'false');
  setTimeout(() => { dr.remove(); bd?.remove(); }, 220);
  $('#bth-fab')?.focus({ preventScroll: true });
}
function drawDrawerBody() {
  const q = $('#drSearch')?.value || '';
  $$('#drView button').forEach((b) => b.classList.toggle('on', b.dataset.v === drawerView));
  const body = $('#drBody');
  if (drawerView === 'grid') {
    body.innerHTML = gridHTML('cat', true);
    $$('.bt-el', body).forEach((t) => t.classList.toggle('dim', !matches(BY[t.dataset.s], q)));
  } else {
    body.innerHTML = `<table class="dr-table"><thead><tr><th>Kí hiệu</th><th>Tên IUPAC</th><th>KLNT<br><small>(amu)</small></th><th>e lớp<br>ngoài cùng</th><th>Hóa trị<br>thường gặp</th></tr></thead><tbody>
      ${PT.filter((e) => matches(e, q)).map((e) => `<tr data-s="${e.s}" tabindex="0"><td><span class="chip" style="${catStyle(e)}"><small>${e.z}</small>${e.s}</span></td><td>${e.en}</td><td class="num">${fmtMass(e.mass)}</td><td class="num">${outer(e.z)}</td><td>${valText(e)}</td></tr>`).join('')}</tbody></table>`;
  }
  $$('[data-s]', body).forEach((t) => {
    t.classList.toggle('on', t.dataset.s === drawerSel);
    const go = () => { drawerSel = t.dataset.s; $$('[data-s]', body).forEach((x) => x.classList.toggle('on', x === t)); drawDrawerDetail(); chime(BY[drawerSel].z); };
    t.onclick = go; t.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } };
  });
  if (q) { const first = PT.find((e) => matches(e, q)); if (first && first.s !== drawerSel) { drawerSel = first.s; drawDrawerDetail(); $$('[data-s]', body).forEach((x) => x.classList.toggle('on', x.dataset.s === drawerSel)); } }
}
function drawDrawerDetail() {
  const box = $('#drDetail'); if (!box) return;
  const e = BY[drawerSel], bi = bondInfo(e.s);
  const others = trayKeys().filter((k) => k !== e.s && BY[k]);
  const onLab = location.hash.startsWith('#/xuong');
  box.innerHTML = `
    <div class="dd-top"><div class="dd-sym" style="${catStyle(e)}"><span>${e.z}</span><b>${e.s}</b></div>
      <div class="dd-name"><b>${e.en}</b> <span class="ipa">${e.ipa}</span><br><span class="tiny">${esc(e.vnOld)} · ${e.catName} · đọc: <b>${e.viP}</b></span></div>
      <button class="btn sm" id="ddSay" aria-label="Nghe phát âm ${e.en}">🔊</button></div>
    <div class="dd-facts"><div><small>KLNT</small><b>${fmtMass(e.mass)} amu</b></div><div><small>e ngoài cùng</small><b>${outer(e.z)}</b></div><div><small>Hóa trị</small><b>${valText(e)}</b></div></div>
    <div class="bond-hint" data-b="${bi.kind}"><b>${bi.title}</b><p>${fmt(bi.text, true)}</p></div>
    ${others.length && e.type !== 'kh' ? `<div class="pair-hints"><small>Với nguyên tố đang có trong khay Xưởng:</small>${others.map((k) => `<p><b>${e.s} + ${k}</b>: ${fmt(pairType(e.s, k), true)}</p>`).join('')}</div>` : ''}
    <div class="row"><button class="btn primary sm" id="ddAdd" ${e.type === 'kh' ? 'disabled title="Khí hiếm hầu như không liên kết"' : ''}>➕ Thêm vào Xưởng ghép phân tử</button>
      ${onLab ? '' : '<a class="btn sm" href="#/xuong">Mở Xưởng →</a>'}</div>
    ${onLab ? '' : '<p class="tiny">“Thêm vào Xưởng” không rời trang này, nên đáp án bạn đang chọn vẫn còn nguyên.</p>'}`;
  $('#ddSay').onclick = () => pronounce(e.s);
  $('#ddAdd').onclick = () => { const n = addToTray(e.s); toast(`Đã thêm ${e.s} vào khay Xưởng (${n} nguyên tử).`, onLab ? null : { href: '#/xuong', label: 'Mở Xưởng →' }); };
}

// ---------- thông báo nhỏ ----------
let toastTimer;
export function toast(text, link = null) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.innerHTML = `<span>${esc(text)}</span>${link ? `<a href="${link.href}">${link.label}</a>` : ''}`;
  t.classList.add('in');
  Sound.play('notify', { ifQuiet: true });
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('in'), 3200);
}
