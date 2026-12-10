// ptable.js — Bảng tuần hoàn 20 nguyên tố (chuyển từ mã nguồn của giáo viên, đồng bộ giao diện Góc Phân Tử)
//  • Trang đầy đủ #/bang-tuan-hoan[/Kí hiệu]: ô nguyên tố có chú thích, phát âm IUPAC (1× / chậm / đánh vần),
//    mô hình vỏ electron (Bohr), lọc theo nhóm màu, tìm kiếm, đọc 1 → 20, mẹo thuộc thứ tự, bảng tra phiên âm,
//    Góc trò chơi, Mô phỏng liên kết, Chia sẻ.
//  • Nút nổi "Tra cứu BTH" + bảng trượt tra nhanh (trong Bài học & Xưởng phân tử) – không tải lại trang.
import { PT, BY, CATS, GROUPS, GROUP_NUM, TYPE_NAME, valText, shells, outer, fmtMass, bondInfo, pairType, matches } from './ptable-data.js';
import { addToTray, trayKeys } from './lab-tray.js';
import { fmt, esc } from './format.js';
import * as Voice from './voice.js';
import { openChat, setPuppyContext } from './puppy.js';
import { chime, setChime } from './chime.js';
import { openModal } from './modal.js';
import { mountGames } from './ptable-games.js';
import { mountBondSim } from './bond-sim.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const catStyle = (e) => `--cb:${CATS[e.cat].bg};--ci:${CATS[e.cat].ink}`;
const BOND_LABEL = { ion: 'Hay nhường e → ion dương', both: 'Nhận e (ion âm) hoặc dùng chung e', cov: 'Hay dùng chung e', none: 'Bền, hầu như không liên kết' };
const PREF = 'goc-phan-tu.pt';
const pref = Object.assign({ autoSpeak: true, mode: 'cat' }, (() => { try { return JSON.parse(localStorage.getItem(PREF) || '{}'); } catch { return {}; } })());
const savePref = () => { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch {} };

// ---------- phát âm tên IUPAC (tiếng Anh, giọng Puppy theo cài đặt Nam/Nữ) ----------
export function pronounce(sym, rate) {
  const e = BY[sym]; if (!e) return Promise.resolve(false);
  chime(e.z);
  return Voice.speak(`*${e.en}*.`, { lang: 'en', rate });
}
function spell(sym) {
  const e = BY[sym];
  return Voice.speak(`${e.en}. Symbol: ${e.s.split('').join(' ')}. Atomic number: ${e.z}.`, { lang: 'en', rate: 0.9 });
}

// ---------- mô hình vỏ electron (các lớp quay chậm như bản gốc) ----------
export function shellModel(sym, size = 240) {
  const e = BY[sym]; const sh = shells(e.z); const c = 130;
  const rings = sh.map((n, i) => {
    const r = 46 + i * 26, isOut = i === sh.length - 1;
    const dots = Array.from({ length: n }, (_, k) => { const a = (k / n) * 2 * Math.PI - Math.PI / 2; return `<circle cx="${(c + r * Math.cos(a)).toFixed(1)}" cy="${(c + r * Math.sin(a)).toFixed(1)}" r="6" class="el ${isOut ? 'outer' : ''}"/>`; }).join('');
    return `<circle cx="${c}" cy="${c}" r="${r}" class="shell"/><g class="orbit ${i % 2 ? 'rev' : ''}" style="animation-duration:${8 + i * 6}s">${dots}</g>`;
  }).join('');
  return `<svg class="shell-model vis-svg" viewBox="0 0 260 260" width="${size}" height="${size}" role="img" aria-label="Mô hình vỏ electron của ${e.en}: ${sh.join(', ')}">
    ${rings}<circle cx="${c}" cy="${c}" r="26" fill="${CATS[e.cat].bg}" stroke="${CATS[e.cat].ink}" stroke-width="2"/><text x="${c}" y="${c + 2}" text-anchor="middle" class="nuc-s" fill="${CATS[e.cat].ink}">${e.s}</text><text x="${c}" y="${c + 17}" text-anchor="middle" class="nuc-z" fill="${CATS[e.cat].ink}">+${e.z}</text></svg>`;
}

// ---------- lưới bảng tuần hoàn ----------
function tile(e, mode) {
  const data = mode === 'outer' ? `data-o="${outer(e.z)}"` : mode === 'bond' ? `data-b="${bondInfo(e.s).kind}"` : `data-c="${e.cat}"`;
  return `<button class="pt-tile" ${data} data-s="${e.s}" style="grid-row:${e.p + 1};grid-column:${e.g + 1};${catStyle(e)}" aria-label="${e.en}, số hiệu ${e.z}, khối lượng ${fmtMass(e.m)} amu">
    <span class="z">${e.z}</span><span class="spk" aria-hidden="true">🔈</span><b>${e.s}</b><span class="nm">${e.en}</span><span class="ms">${fmtMass(e.m)}</span></button>`;
}
function gridHTML(mode, extraCls = '') {
  const empties = [];
  for (let p = 1; p <= 4; p++) for (let g = 1; g <= 8; g++) if (!PT.some((e) => e.p === p && e.g === g)) empties.push(`<span class="pt-empty" style="grid-row:${p + 1};grid-column:${g + 1}"></span>`);
  return `<div class="pt-grid ${extraCls}">
    <span class="pt-corner" style="grid-row:1;grid-column:1">Chu kì / Nhóm</span>
    ${GROUPS.map((g, i) => `<span class="pt-gh" style="grid-row:1;grid-column:${i + 2}">${g}<small>Nhóm ${GROUP_NUM[i]}</small></span>`).join('')}
    ${[1, 2, 3, 4].map((p) => `<span class="pt-ph" style="grid-row:${p + 1};grid-column:1"><small>CK</small>${p}</span>`).join('')}
    ${empties.join('')}${PT.map((e) => tile(e, mode)).join('')}</div>`;
}
const legend = (mode) => mode === 'outer'
  ? `<div class="pt-legend outer">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<span data-o="${n}">${n} e</span>`).join('')}</div>`
  : mode === 'bond'
    ? `<div class="pt-legend">${Object.entries(BOND_LABEL).map(([k, t]) => `<span data-b="${k}">${t}</span>`).join('')}</div>`
    : '';

// ---------- TRANG ĐẦY ĐỦ ----------
let seq = null; // đọc 1 → 20
export function viewPeriodic(main, start = 'H') {
  let sel = BY[start] ? start : 'H';
  let cat = 'all';
  main.innerHTML = `
  <div class="pt-head">
    <div><p class="kicker">Hóa học & KHTN THCS · Danh pháp IUPAC</p><h1>Bảng tuần hoàn 20 nguyên tố đầu tiên</h1></div>
    <div class="row">
      <button class="btn sm" id="ptAuto" aria-pressed="${pref.autoSpeak}"></button>
      <button class="btn sm" id="ptGames">🎮 Trò chơi</button>
      <button class="btn sm" id="ptBond">🔗 Liên kết hóa học</button>
      <button class="btn sm" id="ptShare">📤 Chia sẻ</button>
    </div>
  </div>

  <section class="pt-spot">
    <div class="card pt-cardbox">
      <div class="pt-cardbox-h"><div><p class="kicker">Chi tiết ô nguyên tố</p><h3>Cấu trúc & cách đọc tên</h3></div><span class="pt-badge" id="ptBadge"></span></div>
      <div class="anno">
        <div class="anno-l"><span class="call">Số hiệu nguyên tử</span><i></i></div>
        <button class="big-cell" id="ptBig" title="Bấm để nghe phát âm"></button>
        <div class="anno-r"><span class="call c1"><i></i>Kí hiệu hóa học</span><span class="call c2"><i></i>Tên nguyên tố</span><span class="call c3"><i></i>Khối lượng nguyên tử</span></div>
      </div>
      <div class="pt-cardbox-f"><span>🔈 Nhấn vào ô nguyên tố bất kì để nghe phát âm</span><b id="ptPos"></b></div>
    </div>
    <div class="card pt-studio">
      <div class="studio-l">
        <p class="kicker">Phiên âm tiếng Anh (IUPAC)</p>
        <div class="say-box"><div><h2 id="ptName"></h2><span class="ipa" id="ptIpa"></span><p class="tiny">Cách đọc gợi ý: <b id="ptViP"></b></p></div>
          <div class="sndwave" id="ptWave" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>
        <div class="row"><button class="btn primary sm" id="ptSay1">🔊 Phát âm chuẩn (1×)</button><button class="btn sm" id="ptSaySlow">🐢 Đọc chậm (0.6×)</button><button class="btn sm" id="ptSpell">🔤 Đánh vần kí hiệu</button></div>
        <div class="fact"><b>💡 Ứng dụng & ghi nhớ:</b> <span id="ptFact"></span></div>
        <div class="pd-facts" id="ptFacts"></div>
        <div class="bond-hint" id="ptBondHint"></div>
        <div class="row"><button class="btn primary sm" id="ptAdd">➕ Thêm vào Xưởng phân tử</button><button class="btn sm" id="ptAsk">🐶 Hỏi Puppy</button></div>
      </div>
      <div class="studio-r"><p class="kicker">Mô hình nguyên tử Bohr</p><div id="ptBohr"></div>
        <p class="tiny bohr-leg"><span><i class="dot nuc"></i> Hạt nhân: <b id="ptP"></b></span><span><i class="dot outer"></i> e lớp ngoài cùng · <i class="dot"></i> e lớp trong</span><span>Tổng số electron: <b id="ptE"></b></span></p></div>
    </div>
  </section>

  <section class="card pt-board">
    <div class="pt-filters" id="ptCats">
      <span class="tiny">Phân loại màu (bấm để lọc):</span>
      <button data-cat="all" class="on">Tất cả (20)</button>
      ${Object.entries(CATS).map(([k, c]) => `<button data-cat="${k}" style="--cb:${c.bg};--ci:${c.ink}"><i></i>${c.name}${k === 'nonmetal' ? ` <small>(${c.hint})</small>` : k === 'metalloid-metal' ? '' : ` <small>(${c.hint})</small>`}</button>`).join('')}
    </div>
    <div class="pt-tools">
      <input id="ptSearch" type="search" placeholder="Tìm tên, kí hiệu, số hiệu (VD: Na, natri, 11)…" aria-label="Tìm nguyên tố">
      <div class="pt-mode"><span class="tiny">Tô màu theo</span><div class="seg" id="ptMode"><button data-m="cat">Nhóm màu</button><button data-m="outer">Số e lớp ngoài cùng</button><button data-m="bond">Xu hướng liên kết</button></div></div>
      <button class="btn sm primary" id="ptSeq">▶ Đọc 1 → 20</button>
    </div>
    <div class="pt-scroll"><div id="ptGrid"></div></div><div id="ptLegend"></div>
    <div class="mnemo">
      <div><b>🧠 Mẹo thuộc nhanh thứ tự 20 nguyên tố đầu tiên (Z = 1 → 20):</b>
        <p><u>H</u>oàng <u>He</u> <u>Li</u> <u>Be</u> <u>B</u>à <u>C</u>ô <u>N</u>hân <u>O</u>i <u>F</u>ải <u>Ne</u> · <u>Na</u>àng <u>Mg</u>ay <u>Al</u>o <u>Si</u>nh <u>P</u>hố <u>S</u>ạch <u>Cl</u>o <u>Ar</u> · <u>K</u>hông <u>Ca</u>ần</p></div>
      <div class="row"><button class="btn sm" id="ptPrev">← Nguyên tố trước</button><button class="btn sm" id="ptNext">Nguyên tố sau →</button></div>
    </div>
    <p class="tiny">Khối lượng nguyên tử (amu) làm tròn theo SGK KHTN 7. Hóa trị ghi các giá trị thường gặp ở lớp 7.</p>
  </section>

  <section class="card pt-quick">
    <div class="sec-h"><h2>🗣️ Bảng tra cứu nhanh phiên âm 20 nguyên tố</h2><span class="tiny">Bấm một dòng để chọn và nghe</span></div>
    <div class="quick-list">${PT.map((e) => `<button data-s="${e.s}" style="${catStyle(e)}"><span class="qsym"><small>${e.z}</small>${e.s}</span><span><b>${e.en}</b><span class="ipa">${e.ipa}</span> · <span class="vip">${e.viP}</span></span><span class="qspk" aria-hidden="true">🔊</span></button>`).join('')}</div>
  </section>`;

  const autoBtn = () => { $('#ptAuto').textContent = pref.autoSpeak ? '🔊 Tự động đọc: Bật' : '🔇 Tự động đọc: Tắt'; $('#ptAuto').setAttribute('aria-pressed', pref.autoSpeak); };
  const drawGrid = () => {
    $('#ptGrid').innerHTML = gridHTML(pref.mode);
    $('#ptLegend').innerHTML = legend(pref.mode);
    $('#ptGrid .pt-grid').dataset.mode = pref.mode;
    $$('#ptMode button').forEach((b) => b.classList.toggle('on', b.dataset.m === pref.mode));
    $$('#ptGrid .pt-tile').forEach((t) => (t.onclick = () => select(t.dataset.s, true)));
    filter(); mark();
  };
  const mark = () => $$('#ptGrid .pt-tile').forEach((t) => t.classList.toggle('on', t.dataset.s === sel));
  const filter = () => {
    const q = $('#ptSearch').value;
    $$('#ptGrid .pt-tile').forEach((t) => { const e = BY[t.dataset.s]; t.classList.toggle('dim', !((cat === 'all' || e.cat === cat) && matches(e, q))); });
  };
  const select = (s, say = false) => {
    sel = s; mark(); render();
    try { history.replaceState(null, '', '#/bang-tuan-hoan/' + s); } catch {}
    if (say) { if (pref.autoSpeak) pronounce(s); else chime(BY[s].z); }
  };
  const render = () => {
    const e = BY[sel], bi = bondInfo(sel), sh = shells(e.z);
    $('#ptBadge').textContent = e.catName; $('#ptBadge').setAttribute('style', catStyle(e));
    $('#ptBig').setAttribute('style', catStyle(e));
    $('#ptBig').innerHTML = `<span class="bz">${e.z}</span><span class="bspk" aria-hidden="true">🔈</span><b class="bs">${e.s}</b><span class="bn">${e.en}</span><span class="bm">${fmtMass(e.m)}</span>`;
    $('#ptPos').textContent = `Chu kì ${e.p} · Nhóm ${GROUPS[e.g - 1]}`;
    $('#ptName').textContent = e.en; $('#ptIpa').textContent = e.ipa; $('#ptViP').textContent = e.viP; $('#ptFact').textContent = e.fact;
    $('#ptFacts').innerHTML = `
      <div><small>Tên tiếng Việt</small><b>${esc(e.vi)}</b></div>
      <div><small>Khối lượng nguyên tử</small><b>${fmtMass(e.m)} amu</b></div>
      <div><small>Các lớp electron</small><b>${sh.join(' – ')}</b></div>
      <div><small>e lớp ngoài cùng</small><b>${outer(e.z)}</b></div>
      <div><small>Hóa trị thường gặp</small><b>${valText(e)}</b></div>
      <div><small>Loại</small><b>${TYPE_NAME[e.type]}</b></div>`;
    $('#ptBondHint').dataset.b = bi.kind;
    $('#ptBondHint').innerHTML = `<b>${bi.title}</b><p>${fmt(bi.text, true)}</p>`;
    $('#ptBohr').innerHTML = shellModel(sel, 230);
    $('#ptP').textContent = `${e.z}p`; $('#ptE').textContent = `${e.z}e`;
    $('#ptAdd').disabled = e.type === 'kh';
    $('#ptAdd').title = e.type === 'kh' ? 'Khí hiếm hầu như không liên kết' : '';
  };

  autoBtn();
  $('#ptAuto').onclick = () => { pref.autoSpeak = !pref.autoSpeak; savePref(); autoBtn(); setChime(true); if (!pref.autoSpeak) Voice.stop(); };
  $('#ptBig').onclick = () => pronounce(sel);
  $('#ptSay1').onclick = () => pronounce(sel);
  $('#ptSaySlow').onclick = () => pronounce(sel, 0.6);
  $('#ptSpell').onclick = () => spell(sel);
  $('#ptAdd').onclick = () => { const n = addToTray(sel); toast(`Đã thêm ${sel} vào khay Xưởng (${n} nguyên tử).`, { href: '#/xuong', label: 'Mở Xưởng →' }); };
  $('#ptAsk').onclick = () => { const e = BY[sel]; openChat({ prompt: `Puppy ơi, nguyên tố ${e.s} (${e.en}) có ${outer(e.z)} electron lớp ngoài cùng thì thường tạo liên kết gì?` }); };
  $('#ptCats').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; cat = b.dataset.cat; $$('#ptCats button').forEach((x) => x.classList.toggle('on', x === b)); filter(); };
  $('#ptMode').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; pref.mode = b.dataset.m; savePref(); drawGrid(); };
  $('#ptSearch').oninput = () => { filter(); const q = $('#ptSearch').value; const first = q && PT.find((e) => matches(e, q)); if (first) select(first.s); };
  $('#ptPrev').onclick = () => select(PT[Math.max(0, BY[sel].z - 2)].s, true);
  $('#ptNext').onclick = () => select(PT[Math.min(19, BY[sel].z)].s, true);
  $$('.quick-list button').forEach((b) => (b.onclick = () => { select(b.dataset.s); pronounce(b.dataset.s); $('.pt-spot').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  $('#ptSeq').onclick = async () => {
    if (seq) { seq.stop = true; Voice.stop(); return; }
    const me = (seq = { stop: false });
    $('#ptSeq').textContent = '■ Dừng đọc'; $('#ptSeq').classList.add('playing');
    for (const e of PT) {
      if (me.stop || !$('#ptGrid')) break;
      select(e.s);
      await pronounce(e.s);
      await new Promise((r) => setTimeout(r, 450));
    }
    seq = null;
    const b = $('#ptSeq'); if (b) { b.textContent = '▶ Đọc 1 → 20'; b.classList.remove('playing'); }
  };
  $('#ptGames').onclick = () => openModal({ title: 'Góc trò chơi hóa học', sub: 'Vừa chơi vừa khám phá 20 nguyên tố!', wide: true, build: (body) => mountGames(body, { pronounce, shellModel, onPick: (s) => { select(s); document.querySelector('.modal .x')?.click(); } }) });
  $('#ptBond').onclick = () => openModal({ title: 'Mô phỏng liên kết hóa học', sub: 'Kéo các nguyên tử lại gần nhau để quan sát dùng chung hoặc nhường – nhận electron!', wide: true, build: (body) => mountBondSim(body) });
  $('#ptShare').onclick = () => share(sel);
  // phím ← → trong trang BTH (không áp dụng khi đang gõ hoặc khi có hộp thoại)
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

// ---------- Chia sẻ (sao chép liên kết & tóm tắt) ----------
function share(sym) {
  const e = BY[sym];
  const url = location.href.split('#')[0] + '#/bang-tuan-hoan/' + e.s;
  const sum = `🧪 Nguyên tố: ${e.en} (${e.s}) – Z = ${e.z}\n🔊 Phiên âm: ${e.ipa} (${e.viP})\n⚖️ Khối lượng nguyên tử: ${fmtMass(e.m)} amu\n⚛️ Lớp electron: ${shells(e.z).join(', ')} · e lớp ngoài cùng: ${outer(e.z)} · Hóa trị: ${valText(e)}\n💡 Ghi nhớ: ${e.fact}`;
  openModal({ title: 'Chia sẻ bảng tuần hoàn', sub: `Đang chọn: ${e.en} (${e.s})`, build: (body) => {
    body.innerHTML = `<label for="shUrl">Liên kết tới nguyên tố này</label><div class="row nowrap"><input id="shUrl" class="inp" readonly value="${esc(url)}"><button class="btn sm primary" id="shCopyUrl">Sao chép</button></div>
      <label>Tóm tắt để dán vào vở / nhóm lớp</label><pre class="share-sum">${esc(sum)}</pre><button class="btn sm" id="shCopySum">📋 Sao chép tóm tắt</button><p class="tiny" id="shFb" role="status"></p>`;
    const copy = (t) => (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => ($('#shFb').textContent = '✓ Đã sao chép!'), () => { $('#shUrl').select(); $('#shFb').textContent = 'Hãy bấm giữ để sao chép thủ công.'; });
    $('#shCopyUrl').onclick = () => copy(url);
    $('#shCopySum').onclick = () => copy(sum);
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
    body.innerHTML = gridHTML('cat', 'mini');
    $$('.pt-tile', body).forEach((t) => t.classList.toggle('dim', !matches(BY[t.dataset.s], q)));
  } else {
    body.innerHTML = `<table class="dr-table"><thead><tr><th>Kí hiệu</th><th>Tên IUPAC</th><th>KLNT<br><small>(amu)</small></th><th>e lớp<br>ngoài cùng</th><th>Hóa trị<br>thường gặp</th></tr></thead><tbody>
      ${PT.filter((e) => matches(e, q)).map((e) => `<tr data-s="${e.s}" tabindex="0"><td><span class="chip" style="${catStyle(e)}"><small>${e.z}</small>${e.s}</span></td><td>${e.en}</td><td class="num">${fmtMass(e.m)}</td><td class="num">${outer(e.z)}</td><td>${valText(e)}</td></tr>`).join('')}</tbody></table>`;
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
      <div class="dd-name"><b>${e.en}</b> <span class="ipa">${e.ipa}</span><br><span class="tiny">${esc(e.vi)} · ${e.catName} · đọc: <b>${e.viP}</b></span></div>
      <button class="btn sm" id="ddSay" aria-label="Nghe phát âm ${e.en}">🔊</button></div>
    <div class="dd-facts"><div><small>KLNT</small><b>${fmtMass(e.m)} amu</b></div><div><small>e ngoài cùng</small><b>${outer(e.z)}</b></div><div><small>Hóa trị</small><b>${valText(e)}</b></div></div>
    <div class="bond-hint" data-b="${bi.kind}"><b>${bi.title}</b><p>${fmt(bi.text, true)}</p></div>
    ${others.length && e.type !== 'kh' ? `<div class="pair-hints"><small>Với nguyên tố đang có trong khay Xưởng:</small>${others.map((k) => `<p><b>${e.s} + ${k}</b>: ${fmt(pairType(e.s, k), true)}</p>`).join('')}</div>` : ''}
    <div class="row"><button class="btn primary sm" id="ddAdd" ${e.type === 'kh' ? 'disabled title="Khí hiếm hầu như không liên kết"' : ''}>➕ Thêm vào Xưởng phân tử</button>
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
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('in'), 3200);
}
