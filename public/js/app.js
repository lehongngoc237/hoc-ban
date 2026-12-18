// app.js — Học Bàn: điều hướng, trang chủ, bài học, xưởng phân tử, sổ chuẩn bị, thanh giọng nói.
import { fmt, esc } from './format.js';
import * as Voice from './voice.js';
import { renderVisual, setElements, moleculeSVG, massOf } from './visuals.js';
import { mountPuppy, puppySay, setPuppyContext, openChat, setPuppyMood } from './puppy.js';
import { PuppyMascot } from './puppy-mascot.js';
import { asElements, BY as PTBY, CATS } from './ptable-data.js';
import { viewPeriodic, mountBTH, updateBTHFab } from './ptable.js';
import { getTray, addToTray, removeFromTray, clearTray, trayKeys } from './lab-tray.js';
import * as Store from './store.js';
import { viewTeacher } from './teacher.js';
import { viewParent } from './parent.js';
import { toast } from './ptable.js';
import * as Auth from './auth.js';
import * as Api from './api.js';
import { viewLogin } from './login.js';
import { mountIslandMap, isUnlocked } from './island-map.js';
import * as Sound from './sound.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const main = $('#main');
let C = null; // nội dung
let ELS = {}; // nguyên tố: 20 nguyên tố đầu + nguyên tố giáo viên khai báo (Fe, Cu, Zn…)
let CONFIG = { ai: false, tts: false };

// ---------- tiến độ của học sinh đang đăng nhập (dùng chung với Giáo viên & Phụ huynh qua store.js) ----------
let SID = 's1';
let P = null;
const loadP = () => { SID = Store.currentId(); P = Store.loadProgress(SID); };
const saveP = (what) => Store.saveProgress(SID, P, what);
const lp = (id) => Store.lessonOf(P, id);
const lessonPct = (l) => Store.lessonPct(P, l);
const role = () => { const pg = location.hash.split('/')[1]; return pg === 'gv' ? 'gv' : pg === 'ph' ? 'ph' : 'hs'; };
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
// ---------- CỘT MENU DỌC BÊN TRÁI (điện thoại: ngăn kéo mở bằng nút ☰) ----------
const SI = (d) => `<svg class="si" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  home: SI('<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.2V20h4.8v-5.6h3.4V20h4.8V9.2"/>'),
  lib: SI('<rect x="3.5" y="4" width="4.6" height="16" rx="1.2"/><rect x="9.7" y="4" width="4.6" height="16" rx="1.2"/><path d="m15.7 5.3 3.9-1 3 14.6-3.9 1z"/><path d="M3.5 8h4.6M9.7 8h4.6"/>'),
  mail: SI('<rect x="3" y="5" width="18" height="14" rx="2.6"/><path d="m4 7.2 8 6 8-6"/>'),
  lecture: SI('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/><path d="m10.4 7.6 4.2 2.4-4.2 2.4z"/>'),
  game: SI('<path d="M7.2 8h9.6a4.2 4.2 0 0 1 4.2 4.2v2.6a2.6 2.6 0 0 1-4.6 1.6L15 15H9l-1.4 1.4A2.6 2.6 0 0 1 3 14.8v-2.6A4.2 4.2 0 0 1 7.2 8z"/><path d="M8 10.6v3.2M6.4 12.2h3.2"/><path d="M15.4 11.6h.01M17.6 13.2h.01" stroke-width="2.6"/>'),
  cube: SI('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>'),
  table: SI('<rect x="3" y="3.5" width="5" height="5" rx="1"/><rect x="16" y="3.5" width="5" height="5" rx="1"/><rect x="3" y="10.5" width="5" height="5" rx="1"/><rect x="9.5" y="10.5" width="5" height="5" rx="1"/><rect x="16" y="10.5" width="5" height="5" rx="1"/><path d="M3 19.5h18"/>'),
  molecule: SI('<circle cx="12" cy="6.6" r="3"/><circle cx="5.8" cy="17" r="2.6"/><circle cx="18.2" cy="17" r="2.6"/><path d="m10.4 9.2-3.2 5.4M13.6 9.2l3.2 5.4M8.5 17h7"/>'),
  note: SI('<path d="M6.5 3H17a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6.5z"/><path d="M6.5 3v18M4.5 7.5h4M4.5 12h4M4.5 16.5h4M10.5 8h5.5M10.5 11.5h4"/>'),
  users: SI('<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>'),
  task: SI('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m8.5 12.5 2.2 2.2 4.6-4.6"/>'),
  card: SI('<rect x="3" y="5" width="18" height="14" rx="2.4"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16a3 3 0 0 1 6 0M14 10h4.5M14 13.5h3.5"/>'),
  chat: SI('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  chart: SI('<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>'),
  target: SI('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>'),
  chev: SI('<path d="m6 9 6 6 6-6"/>'),
  menu: SI('<path d="M4 6.5h16M4 12h16M4 17.5h16"/>'),
  close: SI('<path d="M6 6l12 12M18 6 6 18"/>'),
  voice: '<svg class="si fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  out: SI('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>'),
};
// Học sinh: Trang chủ · Thư viện học liệu số (6 mục con) · Liên hệ. Mục chưa thiết kế: href = null → không dẫn đi đâu.
const LIBRARY = [
  ['#/ban-do', 'ban-do', 'Bài giảng điện tử', 'lecture'],
  [null, 'tro-choi', 'Trò chơi luyện tập', 'game'],
  [null, 'mo-hinh-3d', 'Kho mô hình 3D', 'cube'],
  ['#/bang-tuan-hoan', 'bang-tuan-hoan', 'Bảng tuần hoàn 20 nguyên tố hóa học', 'table'],
  ['#/xuong', 'xuong', 'Xưởng ghép phân tử', 'molecule'],
  ['#/so-tay', 'so-tay', 'Sổ chuẩn bị', 'note'],
];
const NAVS = {
  gv: () => [['#/gv/lop', 'lop', 'Lớp học', 'users'], ['#/gv/giao', 'giao', 'Giao bài & tiến độ', 'task'], ['#/gv/so', 'so', 'Sổ chuẩn bị cả lớp', 'note'], ['#/gv/the', 'the', 'Thẻ đăng nhập', 'card'], ['#/gv/tin', 'tin', 'Tin nhắn phụ huynh', 'chat']],
  ph: () => [['#/ph/bao-cao', 'bao-cao', 'Báo cáo học tập', 'chart'], ['#/ph/tap-trung', 'tap-trung', 'Giờ học tập trung', 'target'], ['#/ph/tin', 'tin', 'Nhắn giáo viên', 'chat']],
};
const ROLE_HOME = { hs: '#/', gv: '#/gv/lop', ph: '#/ph/bao-cao' };
const SOON = 'title="Mục này đang được thiết kế – sắp có" aria-disabled="true" data-sfx="deny"';
const navItem = (href, key, label, ic, cls = 'sb-item') => href
  ? `<a class="${cls}" href="${href}" data-nav="${key}"><span class="sb-ic">${ICONS[ic]}</span><span class="sb-t">${label}</span></a>`
  : `<a class="${cls} soon" ${SOON}><span class="sb-ic">${ICONS[ic]}</span><span class="sb-t">${label} <em class="sb-soon">Sắp có</em></span></a>`;
const LIB_KEY = 'hoc-ban.side.lib';
function sideNav(r) {
  if (r !== 'hs') return NAVS[r]().map(([h, k, t, ic]) => navItem(h, k, t, ic)).join('');
  let open = true;
  try { open = localStorage.getItem(LIB_KEY) !== '0'; } catch {}
  return `${navItem('#/', 'home', 'Trang chủ', 'home')}
    <div class="sb-group ${open ? 'open' : ''}">
      <button type="button" class="sb-item sb-parent" id="sbLibBtn" aria-expanded="${open}" aria-controls="sbLib"><span class="sb-ic">${ICONS.lib}</span><span class="sb-t">Thư viện học liệu số</span><span class="sb-chev">${ICONS.chev}</span></button>
      <div class="sb-sub" id="sbLib" role="group" aria-label="Thư viện học liệu số">${LIBRARY.map(([h, k, t, ic]) => navItem(h, k, t, ic, 'sb-item sb-child')).join('')}</div>
    </div>
    ${navItem(null, 'lien-he', 'Liên hệ', 'mail')}`;
}
const setSide = (open) => {
  document.body.classList.toggle('side-open', open);
  $('#sideOpen')?.setAttribute('aria-expanded', String(open));
  if (open) setTimeout(() => $('.side .sb-item.on, .side .sb-item[href]')?.focus({ preventScroll: true }), 220);
};
function header() {
  const r = role();
  document.body.dataset.role = r;
  const ROLE_NAME = { hs: 'Học sinh', gv: 'Giáo viên', ph: 'Phụ huynh' };
  const sub = r === 'gv' ? 'Bàn làm việc của giáo viên' : r === 'ph' ? 'Góc phụ huynh' : esc(C.site.topic);
  $('#top').innerHTML = `
    <div class="mbar">
      <button type="button" class="mbar-btn" id="sideOpen" aria-controls="sidePanel" aria-expanded="false" aria-label="Mở menu">${ICONS.menu}</button>
      <a class="mbar-brand" href="${ROLE_HOME[r]}"><img src="img/logo.svg" alt="" width="34" height="34"><b>${esc(C.site.title)}</b></a>
    </div>
    <div class="side-scrim" id="sideScrim"></div>
    <div class="side" id="sidePanel">
      <div class="sb-head">
        <a class="sb-brand" href="${ROLE_HOME[r]}"><img class="logo" src="img/logo.svg" alt="" width="46" height="46"><span><b>${esc(C.site.title)}</b><small>${sub}</small></span></a>
        <button type="button" class="sb-close" id="sideClose" aria-label="Đóng menu">${ICONS.close}</button>
      </div>
      <nav class="sb-nav" aria-label="Menu chính">${sideNav(r)}</nav>
      <div class="sb-foot">
        ${r === 'hs' ? `<button type="button" class="sb-me" id="btnMe" title="Sao · chuỗi ngày · thành tích của học sinh"></button>` : ''}
        <div class="sb-tools">
          <button type="button" class="sb-tool snd-tool" id="btnSound" aria-haspopup="dialog" title="Nhạc nền & âm thanh (không lời)">${SND_ICON}<span>Nhạc & âm thanh</span></button>
          <button type="button" class="sb-tool" id="btnVoice" aria-haspopup="dialog" title="Ngôn ngữ, giọng, tốc độ, phụ đề">${ICONS.voice}<span>Giọng Puppy<small id="voiceLabel"></small></span></button>
        </div>
        ${Api.enabled() ? '' : `<div class="sb-roles seg" role="tablist" aria-label="Chuyển vai trò (bản chạy thử)">
          <button data-r="hs" role="tab" aria-selected="${r === 'hs'}" class="${r === 'hs' ? 'on' : ''}"><i aria-hidden="true">🎒</i>Học sinh</button>
          <button data-r="gv" role="tab" aria-selected="${r === 'gv'}" class="${r === 'gv' ? 'on' : ''}"><i aria-hidden="true">🍎</i>Giáo viên</button>
          <button data-r="ph" role="tab" aria-selected="${r === 'ph'}" class="${r === 'ph' ? 'on' : ''}"><i aria-hidden="true">🏠</i>Phụ huynh</button>
        </div>`}
        <div class="sb-acct">
          <span class="sb-av" aria-hidden="true">${esc((Auth.account()?.name || 'K').trim().split(/\s+/).pop().charAt(0).toUpperCase())}</span>
          <span class="sb-who"><b id="acctName"></b><small>${ROLE_NAME[r]}${Api.enabled() && r === 'hs' ? ' · <span id="syncState" class="sync-st" role="status"></span>' : ''}</small></span>
          <button type="button" class="sb-out" id="btnLogout" title="Đăng xuất" aria-label="Đăng xuất">${ICONS.out}</button>
        </div>
      </div>
    </div>`;
  $('#btnVoice').onclick = toggleVoicePanel;
  $('#btnSound').onclick = toggleSoundPanel;
  updateSoundBtn();
  $$('.sb-roles button').forEach((b) => (b.onclick = () => switchRole(b.dataset.r)));
  if ($('#btnMe')) $('#btnMe').onclick = toggleMePanel;
  const lib = $('#sbLibBtn');
  if (lib) lib.onclick = () => {
    const g = lib.parentElement, open = !g.classList.contains('open');
    g.classList.toggle('open', open); lib.setAttribute('aria-expanded', String(open));
    try { localStorage.setItem(LIB_KEY, open ? '1' : '0'); } catch {}
  };
  $('#sideOpen').onclick = () => setSide(!document.body.classList.contains('side-open'));
  $('#sideClose').onclick = () => setSide(false);
  $('#sideScrim').onclick = () => setSide(false);
  const acc = Auth.account();
  $('#acctName').textContent = acc?.name || 'Khách';
  $('#acctName').parentElement.title = `${acc?.name || ''}${acc?.email ? ' · ' + acc.email : ''} · đăng nhập ${{ google: 'bằng Google', email: 'bằng email', card: 'bằng thẻ', demo: 'học thử', parent: 'bằng mã phụ huynh' }[acc?.method] || ''} · vai trò ${ROLE_NAME[acc?.role] || ''}`;
  $('#btnLogout').onclick = async (e) => {
    Voice.stop();
    if (Api.enabled()) { e.currentTarget.disabled = true; await Store.logout(); } // gửi nốt tiến độ, hủy phiên, xóa dữ liệu khỏi máy
    Auth.signOut(); lastRole = null; setSide(false);
    if (location.hash.startsWith('#/dang-nhap')) route(); else location.hash = '#/dang-nhap';
  };
  updateVoiceLabel(); updateMe(); paintSync();
}
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('side-open')) setSide(false); });
// nhớ trang đang mở của từng vai trò để chuyển qua lại không mất chỗ
function switchRole(r) {
  const cur = role();
  if (r === cur) return;
  try { sessionStorage.setItem('goc-phan-tu.last.' + cur, location.hash || '#/'); } catch {}
  let to = ROLE_HOME[r];
  try { to = sessionStorage.getItem('goc-phan-tu.last.' + r) || to; } catch {}
  location.hash = to;
}
function paintSync() {
  const el = $('#syncState'); if (!el) return;
  const st = Store.syncStatus();
  el.textContent = st === 'offline' ? '⚠ chưa lưu được (mất mạng)' : st === 'saving' ? 'đang lưu…' : '☁ đã lưu';
  el.dataset.st = st;
  el.title = st === 'offline' ? 'Tiến độ vẫn được giữ trên máy này và sẽ tự gửi lên máy chủ khi có mạng.' : 'Tiến độ được lưu trên máy chủ của trường.';
}
document.addEventListener('hb-sync', paintSync);
let lastLevel = null;
function updateMe() {
  const b = $('#btnMe'); if (!b || !P) return;
  const st = Store.stats(P), me = Store.student(SID);
  if (lastLevel && lastLevel.sid === SID && lastLevel.level !== st.level && st.stars > lastLevel.stars) setTimeout(() => Sound.play('fanfare'), 500);
  lastLevel = { sid: SID, level: st.level, stars: st.stars };
  const f = Store.focus();
  b.title = `${me?.name || 'Học sinh'} · ${st.level} · bấm để xem thành tích`;
  b.innerHTML = `<span class="me-s">⭐ ${st.stars} sao</span><span class="me-f">🔥 ${st.streak} ngày</span>${f.on ? '<span class="me-focus" title="Phụ huynh đang bật Giờ học tập trung">🎯</span>' : ''}<span class="me-l">${esc(st.level)} ›</span>`;
}
function toggleMePanel() {
  let pn = $('#mePanel');
  if (pn) { pn.remove(); return; }
  const me = Store.student(SID), st = Store.stats(P);
  pn = document.createElement('div'); pn.id = 'mePanel'; pn.className = 'pop-panel'; pn.setAttribute('role', 'dialog');
  pn.innerHTML = `<h4>👤 ${esc(me?.name || 'Học sinh')}</h4><p class="tiny">Lớp ${esc(me?.className || '')} · ⭐ ${st.stars} sao · 🔥 chuỗi ${st.streak} ngày · ${esc(st.level)}</p>
    <a class="btn sm full" href="#/thanh-tich">🏅 Thành tích & Luyện lại câu sai</a>
    ${Api.enabled() ? '' : `<form id="loginForm" class="login-f"><label>Đăng nhập bằng thẻ (do thầy cô cấp)</label>
      <div class="row nowrap"><input class="inp" id="lgCode" placeholder="Mã lớp, VD: 7A1-PT" autocomplete="off" required><input class="inp" id="lgPin" placeholder="Mã PIN" maxlength="6" autocomplete="off" required></div>
      <button class="btn primary sm full">Vào học</button><p class="tiny" id="lgMsg" role="status"></p></form>`}`;
  document.body.append(pn);
  if ($('#loginForm')) $('#loginForm').onsubmit = (e) => {
    e.preventDefault();
    const s = Store.loginWith($('#lgCode').value, $('#lgPin').value);
    if (!s) { $('#lgMsg').textContent = 'Mã lớp hoặc mã PIN chưa đúng, bạn kiểm tra lại thẻ nhé.'; return; }
    pn.remove(); loadP(); header(); route(); toast(`Chào ${s.name}! Tiến độ của bạn đã được mở.`);
  };
  setTimeout(() => document.addEventListener('click', function off(e) { if (!pn.isConnected) return document.removeEventListener('click', off); if (!pn.contains(e.target) && !e.target.closest('#btnMe')) { pn.remove(); document.removeEventListener('click', off); } }));
}
function updateVoiceLabel() {
  const s = Voice.settings;
  $('#voiceLabel').textContent = `${s.lang === 'vi' ? 'VI' : 'EN'} · ${s.gender === 'nu' ? 'Nữ' : 'Nam'} · ${(Voice.STYLES[s.style] || Voice.STYLES.cute).label.split(' ')[0]} · ${s.rate}×`;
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
    <label>Chất giọng</label>${seg('style', Object.entries(Voice.STYLES).map(([k, v]) => [k, v.label]), s.style || 'cute')}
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
  $('#btnTest').onclick = () => Voice.speak(L() === 'en'
    ? 'Woof! Hi, I am *Puppy*. Today we will explore *molecules* together. Ready?'
    : 'Gâu gâu! Chào bạn, mình là *Puppy* nè. Hôm nay mình cùng nhau khám phá *phân tử* nha. Bạn sẵn sàng chưa?');
  setTimeout(() => document.addEventListener('click', function off(e) { if (!pn.contains(e.target) && !e.target.closest('#btnVoice')) { pn.remove(); document.removeEventListener('click', off); } }));
}

// ---------- nhạc nền & âm thanh (đều không lời) ----------
const SND_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5V6.2l10-2.2v11.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6.6" cy="17.6" r="2.6"/><circle cx="16.6" cy="15.4" r="2.6"/><path class="slash" d="M3.5 3.5l17 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
function updateSoundBtn() {
  const b = $('#btnSound'); if (!b) return;
  const p = Sound.prefs;
  b.classList.toggle('off', !p.music && !p.sfx);
  b.setAttribute('aria-label', `Nhạc & âm thanh: nhạc nền ${p.music ? 'bật' : 'tắt'}, âm thanh thao tác ${p.sfx ? 'bật' : 'tắt'}`);
}
Sound.onChange(updateSoundBtn);
function toggleSoundPanel() {
  let pn = $('#soundPanel');
  if (pn) { pn.remove(); return; }
  const p = Sound.prefs;
  pn = document.createElement('div');
  pn.id = 'soundPanel'; pn.className = 'pop-panel snd-panel'; pn.setAttribute('role', 'dialog'); pn.setAttribute('aria-label', 'Nhạc nền và âm thanh');
  const seg = (k, val) => `<div class="seg" data-k="${k}"><button data-v="true" data-sfx="none" class="${val ? 'on' : ''}">Bật</button><button data-v="false" data-sfx="none" class="${!val ? 'on' : ''}">Tắt</button></div>`;
  pn.innerHTML = `
    <h4>🎵 Nhạc & âm thanh</h4>
    <label>Nhạc nền nhẹ (không lời)</label>
    <div class="snd-row">${seg('music', p.music)}<input type="range" class="snd-vol" id="sndMusicVol" min="0" max="1" step="0.05" value="${p.musicVol}" aria-label="Âm lượng nhạc nền"></div>
    <label>Âm thanh khi bấm & làm bài</label>
    <div class="snd-row">${seg('sfx', p.sfx)}<input type="range" class="snd-vol" id="sndSfxVol" min="0" max="1" step="0.05" value="${p.sfxVol}" aria-label="Âm lượng âm thanh thao tác"></div>
    <div class="snd-try"><button class="btn sm" data-try="correct" data-sfx="none">✅ Đúng</button><button class="btn sm" data-try="wrong" data-sfx="none">🤔 Sai</button><button class="btn sm" data-try="fanfare" data-sfx="none">🎉 Hoàn thành</button></div>
    <p class="tiny">Tất cả đều là nhạc không lời do trình duyệt tự tạo, không cần tải thêm. Khi Puppy nói, nhạc nền tự nhỏ lại.</p>`;
  document.body.append(pn);
  $$('.seg', pn).forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const v = b.dataset.v === 'true';
    Sound.setPrefs({ [g.dataset.k]: v });
    $$('button', g).forEach((x) => x.classList.toggle('on', x === b));
    if (g.dataset.k === 'sfx' && v) Sound.play('toggleOn');
  }));
  $('#sndMusicVol').oninput = (e) => Sound.setPrefs({ musicVol: +e.target.value, ...(Sound.prefs.music ? {} : { music: true }) });
  $('#sndMusicVol').onchange = () => { $$('.seg[data-k="music"] button', pn).forEach((x) => x.classList.toggle('on', (x.dataset.v === 'true') === Sound.prefs.music)); };
  $('#sndSfxVol').oninput = (e) => Sound.setPrefs({ sfxVol: +e.target.value });
  $('#sndSfxVol').onchange = () => Sound.play('select');
  $$('[data-try]', pn).forEach((b) => (b.onclick = () => Sound.play(b.dataset.try)));
  Sound.play('open');
  setTimeout(() => document.addEventListener('click', function off(e) { if (!pn.isConnected) return document.removeEventListener('click', off); if (!pn.contains(e.target) && !e.target.closest('#btnSound')) { pn.remove(); document.removeEventListener('click', off); } }));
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
    bar.hidden = !Voice.settings.subs && Voice.hasVoiceFor(); // máy không có giọng phù hợp → luôn hiện phụ đề
    bar.classList.remove('karaoke');
    bar.innerHTML = d.sentence.chunks?.length
      ? d.sentence.chunks.map((c, i) => `${i && !/^[,.;:!?…)]/.test(c.shown) ? ' ' : ''}<span data-c="${i}" class="${c.emph ? 'em' : ''}">${fmt(c.shown, true)}</span>`).join('')
      : fmt(d.sentence.text, true);
  }
  // tô phụ đề theo lời (khi trình duyệt báo được vị trí đang đọc); ý chính luôn in đậm
  if (type === 'chunk') { bar.classList.add('karaoke'); $$('#subs span').forEach((s) => s.classList.toggle('now', +s.dataset.c <= d.chunk)); }
  if (type === 'end') { bar.hidden = true; $$('.btn-play').forEach((b) => b.classList.remove('playing')); $$('.btn-play .lb').forEach((x) => (x.textContent = 'Puppy giảng')); }
  if (type === 'mouth') $$('.puppy').forEach((p) => p.classList.toggle('talk', d));
  if (type === 'novoice') toast(d?.lang === 'en' ? 'Máy này chưa có giọng tiếng Anh nên Puppy hiện phụ đề để bạn đọc.' : 'Máy này chưa có giọng tiếng Việt nên Puppy hiện phụ đề để bạn đọc. Muốn nghe giảng, hãy mở trang bằng Microsoft Edge.');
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
        <a class="btn primary lg" href="#/ban-do">🗺️ ${lessonPct(next) ? 'Học tiếp' : 'Bắt đầu học'} trên bản đồ →</a>
        <button class="btn lg" id="heroAsk">Hỏi Puppy</button>
      </div>
    </div>
    <div class="hero-pup"><div class="bubble" id="heroBubble">${fmt(tr(C.site, 'welcome'), true)}</div>${PuppyMascot({ mood: 'happy', size: 230, waving: true })}<button class="btn sm" id="heroListen">🔊 Nghe Puppy chào</button></div>
  </section>

  <section class="steps3">
    <div><span class="n">1</span><b>Xem</b><p>Puppy giảng từng bước kèm hình động. Nghe bằng tiếng Việt hoặc tiếng Anh.</p></div>
    <div><span class="n">2</span><b>Thử</b><p>Mỗi bước có câu hỏi nhanh. Bí thì mở gợi ý từng nấc – không lộ đáp án!</p></div>
    <div><span class="n">3</span><b>Hỏi</b><p>Chưa hiểu? Hỏi Puppy. Điều còn thắc mắc thì ghi vào <a href="#/so-tay">Sổ chuẩn bị</a> mang lên lớp.</p></div>
  </section>

  ${gameStrip()}

  <div class="sec-h"><h2>${esc(C.site.topic)}</h2><span class="muted">Hoàn thành ${totalPct}%</span></div>
  <section class="home-map" id="homeMap"></section>

  <section class="teasers">
    <div class="card lab-teaser">
      <div><h3>🧪 Xưởng ghép phân tử</h3><p>Tự ghép nguyên tử thành phân tử, xem khối lượng phân tử và kiểm tra quy tắc hóa trị.</p><a class="btn" href="#/xuong">Vào xưởng →</a></div>
      <svg viewBox="0 0 320 120">${moleculeSVG('H2O', 60, 60)}${moleculeSVG('CO2', 170, 60, 0.9)}${moleculeSVG('CH4', 275, 60, 0.75)}</svg>
    </div>
    <div class="card lab-teaser pt-teaser">
      <div><h3>🔢 Bảng tuần hoàn 20 nguyên tố hóa học</h3><p>20 nguyên tố đầu: khối lượng nguyên tử, electron lớp ngoài cùng, mô hình vỏ electron, phát âm IUPAC và trò chơi.</p><a class="btn" href="#/bang-tuan-hoan">Mở bảng →</a></div>
      <div class="mini-tiles" aria-hidden="true">${['H', 'C', 'N', 'O', 'Na', 'Cl'].map((s) => `<span class="mt" style="--cb:${CATS[PTBY[s].cat].bg};--ci:${CATS[PTBY[s].cat].ink}"><small>${PTBY[s].z}</small>${s}</span>`).join('')}</div>
    </div>
  </section>`;
  $('#heroAsk').onclick = () => openChat();
  $('#heroListen').onclick = () => Voice.speak(tr(C.site, 'welcome'));
  islandMap($('#homeMap'));
  setPuppyContext({ lessonId: null });
}

// ---------- BẢN ĐỒ ĐẢO HỌC TẬP (trang "Bài học") ----------
// Đảo Bài 5 mở sẵn; đảo sau mở khi đảo trước hoàn thành 100%.
function islandMap(host, big = false) {
  mountIslandMap(host, { lessons: C.lessons, pct: lessonPct, studentKey: SID || 'khach', fmt, tr, onToast: (t) => toast(t), big });
}
function viewMap() {
  const totalPct = Math.round(C.lessons.reduce((t, l) => t + lessonPct(l), 0) / C.lessons.length);
  main.innerHTML = `<div class="map-page">
    <div class="map-intro"><div><p class="kicker">Bài giảng điện tử · Bản đồ học tập</p><h1>${esc(C.site.topic)}</h1>
      <p>Bắt đầu từ đảo <b>${esc(C.lessons[0].code)}</b>. Hoàn thành một đảo (100%) để mây tan và mở khóa đảo tiếp theo!</p></div>
      <span class="muted">Hoàn thành ${totalPct}%</span></div>
    <div id="bigMap"></div></div>`;
  islandMap($('#bigMap'), true);
  setPuppyContext({ lessonId: null });
}
const LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="15.4" r="1.7" fill="#fff"/></svg>';
// Mở thẳng địa chỉ của một đảo còn khóa → báo khóa, chỉ đường về đảo trước
function viewLockedLesson(l) {
  const prev = C.lessons[C.lessons.indexOf(l) - 1];
  const pp = lessonPct(prev);
  main.innerHTML = `<div class="lock-page" style="--lc:${prev.color}">
    <span class="lp-ic">${LOCK_SVG}</span>
    <p class="kicker">${esc(l.code)} đang bị khóa</p>
    <h1>${esc(tr(l, 'title'))}</h1>
    <p>Đảo này còn bị mây mù che. Hoàn thành <b>${esc(prev.code)}: ${esc(tr(prev, 'title'))}</b> để mở khóa nhé!</p>
    <div class="bar" role="progressbar" aria-label="Tiến độ ${esc(prev.code)}" aria-valuenow="${pp}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pp}%"></i></div>
    <p class="muted">${esc(prev.code)} hiện đạt ${pp}% · cần xem hết các bước, trả lời đúng các câu hỏi nhanh và đúng ít nhất ${Store.quizPass(prev)}/${Store.quizSize(prev)} câu Thử sức.</p>
    <div class="row center"><a class="btn primary" href="#/bai/${prev.id}">Học tiếp ${esc(prev.code)} →</a><a class="btn" href="#/ban-do">🗺️ Về bản đồ</a></div>
  </div>`;
  updateBTHFab(null);
  setPuppyContext({ lessonId: prev.id, title: prev.title });
}

// ---------- Thành tích (sao · cấp độ · chuỗi ngày · huy hiệu) ----------
function starBar(st) {
  const span = st.levelTo != null ? st.levelTo - st.levelFrom : 1;
  const pct = st.levelTo != null ? Math.round(((st.stars - st.levelFrom) / span) * 100) : 100;
  return `<div class="starbar"><div class="sb-top"><b>⭐ ${st.stars} sao</b><span>${esc(st.level)}</span></div>
    <div class="sb-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Tiến tới cấp tiếp theo"><i style="width:${pct}%"></i></div>
    <small>${st.levelTo != null ? `Còn ${st.levelTo - st.stars} sao nữa để lên “${esc(st.nextName)}”` : 'Bạn đã đạt cấp cao nhất!'}</small></div>`;
}
function gameStrip() {
  const st = Store.stats(P);
  const me = Store.student(SID);
  const asg = me ? Store.assignments(me.classId) : [];
  const now = Store.today();
  return `<section class="game-strip card">
    ${starBar(st)}
    <div class="gs-streak"><b>🔥 ${st.streak}</b><span>ngày liên tiếp</span></div>
    <div class="gs-badges">${st.badges.slice(0, 4).map((b) => `<span class="badge ${b.got ? 'got' : ''}" title="${esc(b.name)} – ${esc(b.how)}">${b.icon}<small>${esc(b.name)}</small></span>`).join('')}</div>
    <div class="gs-acts"><a class="btn sm ${st.wrong.length ? 'primary' : ''}" href="#/thanh-tich">🔁 Luyện lại ${st.wrong.length} câu sai</a><a class="btn sm ghost" href="#/thanh-tich">Xem tất cả huy hiệu →</a></div>
  </section>
  ${asg.length ? `<section class="asg-list">${asg.map((a) => { const l = C.lessons.find((x) => x.id === a.lessonId); if (!l) return ''; const pct = lessonPct(l); const late = a.due < now && pct < 100; return `
    <a class="asg card ${late ? 'late' : ''}" href="#/bai/${l.id}" style="--lc:${l.color}"><span class="asg-ic">📌</span><div><b>Thầy cô giao: ${esc(l.code)} – ${esc(l.title)}</b><small>Hạn: ${fmtDate(a.due)}${a.note ? ' · ' + esc(a.note) : ''}</small></div><span class="ring sm" style="--p:${pct}"><i>${pct}%</i></span></a>`; }).join('')}</section>` : ''}`;
}
const fmtDate = (d) => { const [y, m, dd] = String(d).split('-'); return `${dd}/${m}/${y}`; };

// ---------- THÀNH TÍCH & LUYỆN LẠI CÂU SAI ----------
function viewAchievements() {
  const st = Store.stats(P);
  const bd = st.breakdown;
  main.innerHTML = `
  <div class="sec-h"><h1>🏅 Thành tích của mình</h1></div>
  <section class="ach-top">
    <div class="card">${starBar(st)}
      <p class="tiny">Cách tính sao: xem bước học +1 · kiểm tra nhanh đúng +2 · mỗi câu đúng phần Thử sức +2 · ghi thắc mắc +1 · sửa đúng câu từng sai +3 · mỗi ngày trong chuỗi +1</p>
      <div class="sb-break">${[['Bước đã xem', bd.seen], ['KT nhanh đúng', bd.checksOk], ['Câu Thử sức đúng', bd.quizPts], ['Thắc mắc đã ghi', bd.notes], ['Câu đã sửa', bd.fixed], ['Ngày trong chuỗi', bd.streak]].map(([t, v]) => `<div><b>${v}</b><small>${t}</small></div>`).join('')}</div></div>
    <div class="card streak-card"><b>🔥 ${st.streak}</b><span>ngày học liên tiếp</span>${streakDots(P.$.days)}</div>
  </section>
  <h2>Huy hiệu</h2>
  <section class="badge-grid">${st.badges.map((b) => `<div class="badge-card ${b.got ? 'got' : ''}"><span class="bi">${b.icon}</span><b>${esc(b.name)}</b><small>${b.got ? 'Đã đạt ✓' : esc(b.how)}</small></div>`).join('')}</section>
  <div class="sec-h" id="luyen-lai"><h2>🔁 Luyện lại câu làm sai</h2><span class="muted">${st.wrong.length ? `${st.wrong.length} câu đang chờ bạn sửa` : ''}</span></div>
  <div id="practice">${st.wrong.length ? '' : `<div class="card empty">${PuppyMascot({ mood: 'cheering', size: 90 })}<p>Tuyệt! Không còn câu nào làm sai. Câu nào bạn trả lời sai ở 3 bài sẽ tự động vào đây để luyện lại.</p></div>`}</div>`;
  const box = $('#practice');
  st.wrong.sort((a, b) => (b.wrong - a.wrong)).forEach((w, i) => {
    const it = Store.itemByKey(w.key); if (!it) return;
    const key = 'retry:' + w.key;
    box.insertAdjacentHTML('beforeend', `<div class="retry" style="--lc:${it.lesson.color}"><p class="tiny"><span class="code">${esc(it.lesson.code)}</span> ${esc(Store.stepTitle(it.lesson.id, it.stepId))} · đã sai ${w.wrong} lần</p>${checkBox(it.q, key, i + 1)}</div>`);
    wireCheck(box, it.q, key, (ok) => {
      Store.recordAttempt(P, { key: w.key, lessonId: it.lesson.id, stepId: it.stepId, ok });
      if (ok && it.stepId !== 'quiz') lp(it.lesson.id).checks[it.stepId] = true;
      saveP('attempt');
      if (ok) { setPuppyMood('cheering', 3500); toast('+3 ⭐ Sửa được câu sai rồi! Giỏi lắm!'); setTimeout(() => { if (location.hash.startsWith('#/thanh-tich')) viewAchievements(); }, 1400); }
    });
  });
  setPuppyContext({ lessonId: null });
}
function streakDots(days) {
  const set = new Set(days), out = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = Store.today(d); out.push(`<i class="${set.has(k) ? 'on' : ''}" title="${fmtDate(k)}"></i>`); }
  return `<div class="streak-dots" aria-label="14 ngày gần nhất">${out.join('')}</div><small class="tiny">14 ngày gần nhất</small>`;
}

// ---------- Ghi thắc mắc vào Sổ chuẩn bị (đồng bộ sang Giáo viên) ----------
function noteForm(lessonId, stepId, compact = false) {
  const l = C.lessons.find((x) => x.id === lessonId);
  const steps = [['chung', 'Câu hỏi chung'], ['warm', 'Khởi động'], ...l.slides.map((s, i) => [s.id, `Bước ${i + 1}: ${s.title}`]), ['quiz', 'Thử sức']];
  return `<form class="note-f ${compact ? 'compact' : ''}" data-l="${lessonId}">
    ${compact ? `<input type="hidden" name="step" value="${stepId}">` : `<select name="step" aria-label="Thắc mắc thuộc bước nào">${steps.map(([v, t]) => `<option value="${v}" ${v === stepId ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`}
    <input name="text" class="inp" maxlength="300" placeholder="${compact ? 'Mình còn thắc mắc ở bước này là…' : 'Điều mình còn thắc mắc là…'}" required aria-label="Nội dung thắc mắc">
    <button class="btn sm primary">Ghi vào sổ</button></form>`;
}
function noteList(lessonId) {
  const notes = P.$.notes.filter((n) => n.lessonId === lessonId);
  if (!notes.length) return '<p class="tiny">Chưa có thắc mắc nào.</p>';
  return `<ul class="notes">${notes.map((n) => `<li class="${n.status === 'answered' ? 'done' : ''}"><span class="n-step">${esc(Store.stepTitle(lessonId, n.stepId))}</span><span class="n-text">${esc(n.text)}</span>
    ${n.reply ? `<span class="n-reply">💬 Thầy cô: ${esc(n.reply)}</span>` : n.status === 'answered' ? '<span class="n-reply">✓ Thầy cô đã đánh dấu đã giải đáp</span>' : '<span class="n-wait">⏳ Đã gửi tới thầy cô</span>'}
    ${n.status !== 'answered' && !n.reply ? `<button class="n-del" data-del="${n.id}" aria-label="Xóa thắc mắc này">✕</button>` : ''}</li>`).join('')}</ul>`;
}
function wireNotes(root, after) {
  $$('form.note-f', root).forEach((f) => (f.onsubmit = (e) => {
    e.preventDefault();
    const text = f.text.value.trim(); if (!text) return;
    Store.addNote(P, { lessonId: f.dataset.l, stepId: f.step.value, text });
    saveP('notes'); f.text.value = '';
    toast('Đã ghi vào Sổ chuẩn bị – thầy cô sẽ thấy câu hỏi này.');
    after?.();
  }));
  $$('[data-del]', root).forEach((b) => (b.onclick = () => { P.$.notes = P.$.notes.filter((n) => n.id !== b.dataset.del); saveP('notes'); after?.(); }));
}

// ---------- TRANG BÀI HỌC ----------
function viewLesson(id, step = 0) {
  const l = C.lessons.find((x) => x.id === id);
  if (!l) return viewMap();
  if (!isUnlocked(C.lessons, lessonPct, l.id)) return viewLockedLesson(l);
  const p = lp(l.id);
  const n = l.slides.length;
  // bước: 0 = khởi động, 1..n = slide, n+1 = thử sức, n+2 = tổng kết
  step = Math.max(0, Math.min(n + 2, +step || 0));
  const railItem = (i, t, done) => `<a href="#/bai/${l.id}/${i}" class="${i === step ? 'on' : ''} ${done ? 'done' : ''}"><span>${done ? '✓' : i === 0 ? '★' : i}</span>${esc(t)}</a>`;

  main.innerHTML = `
  <div class="lesson" style="--lc:${l.color}">
    <aside class="rail">
      <a class="back" href="#/ban-do">← Bản đồ</a>
      <p class="code">${esc(l.code)}</p><h2>${esc(tr(l, 'title'))}</h2>
      <div class="bar"><i style="width:${lessonPct(l)}%"></i></div>
      <nav>
        ${railItem(0, 'Khởi động', p.seen.includes('warm'))}
        ${l.slides.map((s, i) => railItem(i + 1, tr(s, 'title'), p.seen.includes(s.id))).join('')}
        ${railItem(n + 1, 'Thử sức', Store.quizPassed(p, l))}
        ${railItem(n + 2, 'Tổng kết & sổ tay', !!(p.understood || P.$.notes.some((x) => x.lessonId === l.id)))}
      </nav>
      <div class="lesson-switch">${C.lessons.map((x) => { const open = isUnlocked(C.lessons, lessonPct, x.id); return `<a href="#/bai/${x.id}" class="${x.id === l.id ? 'on' : ''} ${open ? '' : 'locked'}" style="--lc:${x.color}" ${open ? '' : 'title="Đang khóa"'}>${open ? '' : '🔒 '}${esc(x.code)}</a>`; }).join('')}</div>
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
          ${PuppyMascot({ mood: 'thinking', size: 110 })}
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
        <details class="step-note" ${P.$.notes.some((x) => x.stepId === s.id) ? 'open' : ''}><summary>📒 Ghi thắc mắc về bước này vào Sổ chuẩn bị</summary>
          <div id="stepNotes">${noteForm(l.id, s.id, true)}${stepNoteList(l.id, s.id)}</div></details>
      </div>${nav()}`;
    const vis = $('#vis', stage);
    vis.innerHTML = renderVisual(s.visual, vis);
    if (!vis.innerHTML) vis.remove();
    const script = (L() === 'en' ? s.script?.en : s.script?.vi) || s.script?.vi || s.body;
    $('#play', stage).onclick = (e) => togglePlay(e.currentTarget, script);
    if (s.check) wireCheck(stage, s.check, `${l.id}:${s.id}`, (ok) => {
      p.checks[s.id] = ok || p.checks[s.id] || false;
      Store.recordAttempt(P, { key: `${l.id}:${s.id}`, lessonId: l.id, stepId: s.id, ok });
      saveP('attempt');
    });
    const redrawStepNotes = () => { $('#stepNotes').innerHTML = noteForm(l.id, s.id, true) + stepNoteList(l.id, s.id); wireNotes($('#stepNotes'), redrawStepNotes); };
    wireNotes($('#stepNotes'), redrawStepNotes);
    setPuppyContext({ lessonId: l.id, title: l.title, slide: s, item: s.check });
    if (sessionStorage.getItem('autoplay') === '1') setTimeout(() => $('#play', stage)?.click(), 400);
  } else if (step === n + 1) {
    const N = Store.quizSize(l), PASS = Store.quizPass(l);
    // bộ câu của lượt này: giữ nguyên khi tải lại; nộp bài xong thì lượt sau rút bộ khác (tránh câu vừa làm)
    const okSet = (set) => Array.isArray(set) && set.length === N && set.every((i) => l.quiz[i]);
    if (!okSet(p.quizSet)) {
      p.quizTry = (p.quizTry || 0) + 1;
      p.quizSet = drawQuiz(l, N, p.quizLast || []);
      forgetAnswers(p.quizSet.map((qi) => `${l.id}:q${qi}`));
      saveP();
    }
    const set = p.quizSet;
    stage.innerHTML = `<div class="slide"><p class="kicker">Thử sức</p><h1>${N} câu hỏi tự kiểm tra</h1>
      <p class="muted">Puppy rút ngẫu nhiên ${N} câu trong ngân hàng ${l.quiz.length} câu của bài. Đúng từ <b>${PASS}/${N} câu</b> trở lên là hoàn thành đảo. Mỗi câu có gợi ý từng nấc. Làm xong bấm <b>Nộp bài</b> để xem kết quả và lời giải.</p>
      <div id="quiz">${set.map((qi, k) => checkBox(l.quiz[qi], `${l.id}:q${qi}`, k + 1, true, 't' + p.quizTry)).join('')}</div>
      <div class="row center"><button class="btn primary lg" id="submit">Nộp bài</button></div><div id="result"></div></div>${nav('Tổng kết')}`;
    set.forEach((qi) => wireCheck(stage, l.quiz[qi], `${l.id}:q${qi}`, null, true));
    $('#submit').onclick = () => {
      let score = 0;
      set.forEach((qi) => {
        const q = l.quiz[qi], key = `${l.id}:q${qi}`;
        const box = $(`[data-key="${key}"]`, stage);
        const pick = $('input:checked', box);
        const ok = pick && +pick.value === q.answer;
        if (ok) score++;
        if (pick) Store.recordAttempt(P, { key, lessonId: l.id, stepId: 'quiz', ok });
        box.classList.add(ok ? 'right' : 'wrong'); box.classList.add('revealed');
        $('.fb', box).innerHTML = (ok ? '✅ Chính xác! ' : pick ? '❌ Chưa đúng. ' : '⚪ Bạn chưa chọn. ') + (q.explain ? fmt(q.explain, true) : '');
        $$('input', box).forEach((x) => (x.disabled = true));
        $(`input[value="${q.answer}"]`, box)?.closest('label')?.classList.add('correct');
      });
      p.quiz = Math.max(p.quiz ?? 0, score);
      p.quizLast = set; p.quizSet = null; // đã xem lời giải → lượt sau là bộ câu khác
      saveP('quiz');
      const passed = score >= PASS;
      const msg = score === N ? 'Tuyệt vời! Bạn đã sẵn sàng lên lớp!'
        : passed ? 'Đạt rồi! Xem lại câu sai và ghi thắc mắc vào sổ nhé.'
        : `Chưa đạt: cần đúng ít nhất ${PASS}/${N} câu để hoàn thành đảo. Xem kỹ lời giải từng câu, rồi làm lượt mới với câu hỏi khác nhé!`;
      $('#result').innerHTML = `<div class="result ${passed ? 'pass' : 'fail'}">${PuppyMascot({ mood: score === N ? 'cheering' : passed ? 'happy' : 'thinking', size: 90 })}<div><b>${score}/${N} câu đúng</b><p>${msg}</p>
        <button class="btn sm ${passed ? '' : 'primary'}" id="retryQuiz">🔁 Làm lượt mới (câu hỏi khác)</button></div></div>`;
      $('#submit').disabled = true;
      $('#retryQuiz').onclick = () => { Voice.stop(); route(); $('#stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      Sound.play(score === N ? 'fanfare' : passed ? 'success' : 'soft');
      const nextL = C.lessons[C.lessons.indexOf(l) + 1];
      if (lessonPct(l) >= 100) $('#result').insertAdjacentHTML('beforeend', `<div class="unlock-note"><span>🎉 Bạn đã hoàn thành đảo ${esc(l.code)}!${nextL ? ` Đảo <b>${esc(nextL.code)}</b> đã mở khóa.` : ' Bạn đã chinh phục cả chủ đề!'}</span><a class="btn sm primary" href="#/ban-do">🗺️ Ra bản đồ →</a></div>`);
      setPuppyMood(score === N ? 'cheering' : passed ? 'happy' : 'thinking', 4000);
      puppySay(msg);
    };
    setPuppyContext({ lessonId: l.id, title: l.title, quizMode: true });
  } else {
    const nextL = C.lessons[C.lessons.indexOf(l) + 1], pctL = lessonPct(l);
    const island = pctL >= 100
      ? `<div class="unlock-note"><span>🎉 Hoàn thành đảo ${esc(l.code)}!${nextL ? ` Đảo <b>${esc(nextL.code)}</b> đã mở khóa.` : ' Bạn đã chinh phục cả 3 đảo của chủ đề!'}</span><a class="btn sm primary" href="#/ban-do">🗺️ Ra bản đồ →</a></div>`
      : nextL ? `<div class="unlock-note"><span>🔒 Đảo <b>${esc(nextL.code)}</b> sẽ mở khi đảo này đạt 100% (hiện ${pctL}%).</span><a class="btn sm" href="#/ban-do">🗺️ Xem bản đồ</a></div>` : '';
    const todo = missingSteps(l, p);
    const head = pctL >= 100 ? `Mình đã chuẩn bị xong ${esc(l.code)}!` : pctL >= 50 ? `Sắp xong ${esc(l.code)} rồi!` : `Tổng kết ${esc(l.code)}`;
    stage.innerHTML = `<div class="slide"><p class="kicker">Tổng kết</p><h1>${head}</h1>${island}
      ${todo.length ? `<div class="todo-box"><h4>📝 Còn ${todo.length} việc để hoàn thành đảo (hiện ${pctL}%)</h4><ul>${todo.map(([t, h]) => `<li><a href="${h}">${t} →</a></li>`).join('')}</ul></div>` : ''}
      <div class="sum-grid">
        <div class="card"><h4>📌 Ý chính cần nhớ</h4><ul>${l.slides.map((s) => `<li><b>${esc(tr(s, 'title'))}</b></li>`).join('')}</ul><p class="muted">Kết quả thử sức tốt nhất: ${p.quiz != null ? `<b>${p.quiz}/${Store.quizSize(l)}</b>${Store.quizPassed(p, l) ? ' ✓ đạt' : ` (cần ${Store.quizPass(l)}/${Store.quizSize(l)})`}` : 'chưa làm'}</p></div>
        <div class="card"><h4>✍️ Sổ chuẩn bị bài</h4>
          <label for="und">Điều mình đã hiểu</label><textarea id="und" rows="3" placeholder="Ví dụ: Đơn chất được tạo nên từ một nguyên tố…">${esc(p.understood)}</textarea>
          <p class="tiny" id="saved"></p>
          <label>Điều mình còn thắc mắc (tự động gửi tới thầy cô)</label><div id="sumNotes"></div></div>
      </div></div>${nav()}`;
    const save = () => { p.understood = $('#und').value; saveP('understood'); $('#saved').textContent = 'Đã lưu ✓'; };
    $('#und').oninput = save;
    const redraw = () => { $('#sumNotes').innerHTML = noteForm(l.id, 'chung') + noteList(l.id); wireNotes($('#sumNotes'), redraw); };
    redraw();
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

// Trộn thứ tự phương án: ổn định với mỗi học sinh + câu (+ lượt Thử sức) nên tải lại trang không bị đảo;
// giá trị của ô chọn vẫn là chỉ số gốc → chấm điểm, lưu đáp án, thống kê giữ nguyên.
const hash32 = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function optionOrder(n, seedStr) {
  const r = seeded(hash32(seedStr)), idx = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}
// rút ngẫu nhiên n câu Thử sức, ưu tiên câu chưa có trong lượt trước
function drawQuiz(l, n, avoid = []) {
  const all = l.quiz.map((_, i) => i).sort(() => Math.random() - 0.5);
  all.sort((a, b) => (avoid.includes(a) ? 1 : 0) - (avoid.includes(b) ? 1 : 0));
  return all.slice(0, n).sort(() => Math.random() - 0.5);
}
// những việc còn thiếu để đảo đạt 100%
function missingSteps(l, p) {
  const out = [];
  l.slides.forEach((s, i) => {
    if (!p.seen.includes(s.id)) out.push([`Xem bước ${i + 1}: ${tr(s, 'title')}`, `#/bai/${l.id}/${i + 1}`]);
    else if (s.check && !p.checks[s.id]) out.push([`Trả lời đúng câu hỏi nhanh ở bước ${i + 1}: ${tr(s, 'title')}`, `#/bai/${l.id}/${i + 1}`]);
  });
  if (!Store.quizPassed(p, l)) out.push([p.quiz == null ? `Làm bài Thử sức (cần đúng ${Store.quizPass(l)}/${Store.quizSize(l)} câu)` : `Làm lại Thử sức: lần tốt nhất ${p.quiz}/${Store.quizSize(l)}, cần ${Store.quizPass(l)}/${Store.quizSize(l)}`, `#/bai/${l.id}/${l.slides.length + 1}`]);
  return out;
}
// Câu hỏi + bậc thang gợi ý
function checkBox(q, key, num, quizMode = false, salt = '') {
  const order = optionOrder(q.options.length, `${SID}|${key}|${salt}`);
  return `<div class="check" data-key="${key}">
    <p class="q">${num ? `<b>Câu ${num}.</b> ` : '<span class="kicker">Kiểm tra nhanh</span> '}${fmt(q.q, true)}</p>
    <div class="opts">${order.map((oi, pos) => `<label><input type="radio" name="${key}" value="${oi}"><span class="letter">${'ABCD'[pos]}</span><span>${fmt(q.options[oi], true)}</span></label>`).join('')}</div>

    <div class="hint-ladder">${(q.hints || []).length ? `<button class="btn sm ghost" data-hint>💡 Xem gợi ý 1/${q.hints.length}</button>` : ''}<button class="btn sm ghost" data-ask>🐶 Hỏi Puppy về câu này</button>${quizMode ? '' : '<button class="btn sm" data-check>Kiểm tra</button>'}</div>
    <ol class="hints"></ol><p class="fb"></p></div>`;
}
const AKEY = 'goc-phan-tu.answers';
const answers = (() => { try { return JSON.parse(sessionStorage.getItem(AKEY) || '{}'); } catch { return {}; } })();
// lượt Thử sức mới: bỏ các lựa chọn cũ của những câu được rút lại
function forgetAnswers(keys) {
  keys.forEach((k) => { answers[k] = null; });
  try { sessionStorage.setItem(AKEY, JSON.stringify(answers)); } catch {}
}
function wireCheck(root, q, key, onResult, quizMode = false) {
  const box = $(`[data-key="${key}"]`, root);
  let h = 0;
  // giữ lựa chọn của HS (kể cả khi mở bảng tra cứu, sang Xưởng rồi quay lại)
  if (answers[key] != null) { const r = $(`input[value="${answers[key]}"]`, box); if (r) r.checked = true; }
  $$('input[type=radio]', box).forEach((r) => r.addEventListener('change', () => { answers[key] = r.value; try { sessionStorage.setItem(AKEY, JSON.stringify(answers)); } catch {} }));
  $('[data-hint]', box)?.addEventListener('click', (e) => {
    if (h >= q.hints.length) return;
    setPuppyMood('thinking', 5000);
    $('.hints', box).insertAdjacentHTML('beforeend', `<li>${fmt(q.hints[h], true)}</li>`);
    h++;
    e.currentTarget.textContent = h < q.hints.length ? `💡 Xem gợi ý ${h + 1}/${q.hints.length}` : '💡 Đã hết gợi ý';
    e.currentTarget.disabled = h >= q.hints.length;
  });
  const shown = () => { const ord = $$('input[type=radio]', box).map((x) => +x.value); return { ...q, options: ord.map((i) => q.options[i]), answer: ord.indexOf(q.answer) }; };
  $('[data-ask]', box).onclick = () => openChat({ item: shown(), prompt: (L() === 'en' ? 'I need help with this question: ' : 'Puppy ơi, mình chưa biết làm câu này: ') + q.q });
  $('[data-check]', box)?.addEventListener('click', () => {
    const pick = $('input:checked', box);
    if (!pick) { $('.fb', box).textContent = 'Bạn chọn một đáp án trước nhé!'; Sound.play('deny'); return; }
    const ok = +pick.value === q.answer;
    Sound.play(ok ? 'correct' : 'wrong');
    box.classList.remove('right', 'wrong'); box.classList.add(ok ? 'right' : 'wrong');
    $('.fb', box).innerHTML = ok ? `✅ Chính xác! ${q.explain ? fmt(q.explain, true) : ''}` : '🤔 Chưa đúng rồi. Thử mở gợi ý hoặc hỏi Puppy, rồi chọn lại nhé!';
    if (ok) { setPuppyMood('cheering', 3500); puppySay(L() === 'en' ? 'Well done! Can you explain *why*?' : 'Giỏi quá! Bạn giải thích được *vì sao* không?'); }
    onResult?.(ok);
  });
}

// ---------- XƯỞNG PHÂN TỬ ----------
let labDraw = null;
let labOk = null; // phân tử 2 nguyên tố đang cân bằng hóa trị chưa (để kêu "đúng" đúng lúc vừa cân bằng) // khay thay đổi (kể cả từ bảng trượt tra cứu) → vẽ lại xưởng nếu đang mở
document.addEventListener('labtray', () => labDraw?.());
function viewLab() {
  labOk = null;
  const els = Object.keys(ELS).filter((s) => ELS[s].valence.some((v) => v > 0)).sort((a, b) => ELS[a].z - ELS[b].z);
  const tray = getTray();
  main.innerHTML = `
  <div class="sec-h"><h1>🧪 Xưởng ghép phân tử</h1></div>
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
    if (keys.length !== 2) labOk = false;
    if (!keys.length) { out.innerHTML = `<div class="empty">${PuppyMascot({ mood: 'thinking', size: 100 })}<p>Khay đang trống. Thử ghép phân tử nước: 2 × H và 1 × O!</p></div>`; return; }
    const f = keys.map((k) => k + (tray[k] > 1 ? tray[k] : '')).join('');
    const M = massOf(f);
    let val = '';
    if (keys.length === 2) {
      const [A, B] = keys; const a = ELS[A].valence, b = ELS[B].valence;
      const ok = a.some((va) => b.some((vb) => tray[A] * va === tray[B] * vb));
      if (ok && labOk === false) setTimeout(() => Sound.play('correct'), 120); // vừa ghép được phân tử cân bằng hóa trị
      labOk = ok;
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
    $$('[data-m]', out).forEach((b) => (b.onclick = () => { Sound.play('popDown'); removeFromTray(b.dataset.m); }));
    $('#labAsk').onclick = () => openChat({ prompt: `Puppy ơi, mình vừa ghép được ${f}. Phân tử này có thật không và mình nên kiểm tra điều gì?` });
  };
  $$('.ptable button').forEach((b) => (b.onclick = () => { Sound.play('pop', { step: (ELS[b.dataset.s]?.z || 1) % 8 }); addToTray(b.dataset.s); }));
  $('#clear').onclick = () => { Sound.play('toggleOff'); clearTray(); };
  labDraw = draw;
  draw();
  setPuppyContext({ lessonId: 'bai7', title: 'Xưởng ghép phân tử' });
}
const roman = (n) => ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][n] || n;

// ---------- SỔ CHUẨN BỊ ----------
function stepNoteList(lid, sid) {
  const ns = P.$.notes.filter((n) => n.lessonId === lid && n.stepId === sid);
  return ns.length ? `<ul class="notes">${ns.map((n) => `<li class="${n.status === 'answered' ? 'done' : ''}"><span class="n-text">${esc(n.text)}</span>${n.reply ? `<span class="n-reply">💬 Thầy cô: ${esc(n.reply)}</span>` : n.status === 'answered' ? '<span class="n-reply">✓ Đã giải đáp</span>' : '<span class="n-wait">⏳ Đã gửi tới thầy cô</span>'}</li>`).join('')}</ul>` : '';
}
function viewNotebook() {
  const replies = P.$.notes.filter((n) => n.reply || n.status === 'answered').length;
  main.innerHTML = `
  <div class="sec-h"><h1>📒 Sổ chuẩn bị bài</h1><div class="row"><button class="btn" id="print">🖨 In phiếu</button><button class="btn" id="copy">📋 Sao chép</button></div></div>
  <p class="lead">Thắc mắc bạn ghi ở đây được <b>gửi tới thầy cô</b> để thầy cô giảng kỹ trên lớp.${replies ? ` Có <b>${replies}</b> câu đã được thầy cô giải đáp.` : ''}</p>
  <div class="notebook">${C.lessons.map((l) => { const p = lp(l.id); return `
    <div class="card nb" style="--lc:${l.color}"><div class="nb-h"><span class="code">${esc(l.code)}</span><h3>${esc(l.title)}</h3><span class="ring sm" style="--p:${lessonPct(l)}"><i>${lessonPct(l)}%</i></span></div>
      <p class="tiny">Đã xem ${p.seen.filter((x) => x !== 'warm').length}/${l.slides.length} bước · Kiểm tra nhanh đúng ${Object.values(p.checks).filter(Boolean).length} · Thử sức: ${p.quiz != null ? p.quiz + '/' + Store.quizSize(l) : 'chưa làm'}</p>
      <label for="und-${l.id}">Điều mình đã hiểu</label><textarea id="und-${l.id}" data-l="${l.id}" data-f="understood" rows="3">${esc(p.understood)}</textarea>
      <label>Điều mình còn thắc mắc</label><div class="nb-notes" data-l="${l.id}">${noteForm(l.id, 'chung')}${noteList(l.id)}</div>
      <a class="btn sm" href="#/bai/${l.id}">Mở bài →</a></div>`; }).join('')}</div>`;
  $$('textarea[data-l]').forEach((t) => (t.oninput = () => { lp(t.dataset.l)[t.dataset.f] = t.value; saveP('understood'); }));
  $$('.nb-notes').forEach((box) => { const redraw = () => { box.innerHTML = noteForm(box.dataset.l, 'chung') + noteList(box.dataset.l); wireNotes(box, redraw); }; wireNotes(box, redraw); });
  $('#print').onclick = () => { try { window.print(); } catch {} };
  $('#copy').onclick = () => {
    const txt = C.lessons.map((l) => { const p = lp(l.id); const qs = P.$.notes.filter((n) => n.lessonId === l.id).map((n) => `  • [${Store.stepTitle(l.id, n.stepId)}] ${n.text}${n.reply ? ` → Thầy cô: ${n.reply}` : ''}`).join('\n'); return `${l.code}: ${l.title}\n- Đã hiểu: ${p.understood || '…'}\n- Thắc mắc:\n${qs || '  …'}\n- Thử sức: ${p.quiz ?? '-'}/${Store.quizSize(l)}`; }).join('\n\n');
    navigator.clipboard?.writeText(txt).then(() => ($('#copy').textContent = '✓ Đã sao chép'), () => {});
  };
  setPuppyContext({ lessonId: null });
}

// ---------- điều hướng ----------
let lastRole = null;
function showLogin(notice = '') {
  document.body.classList.add('login-mode');
  document.body.dataset.role = 'login';
  lastRole = null;
  $('#top').innerHTML = '';
  updateBTHFab(null);
  document.getElementById('pup-dock')?.setAttribute('hidden', '');
  document.getElementById('pup-chat')?.remove();
  document.title = 'Đăng nhập – ' + C.site.title;
  Sound.scene('login');
  viewLogin(main, { onLogin: afterLogin, notice });
  window.scrollTo({ top: 0 });
}
const ROLE_START = { hs: '#/', gv: '#/gv/lop', ph: '#/ph/bao-cao' };
function afterLogin(acc) {
  if (acc.studentId && !Api.enabled()) Store.setCurrent(acc.studentId);
  loadP();
  document.body.classList.remove('login-mode');
  document.title = C.site.title + ' – ' + C.site.topic;
  lastRole = null;
  const to = ROLE_START[acc.role] || '#/';
  if (location.hash === to) route(); else location.hash = to;
  const hello = { hs: `Chào ${acc.name}! Mở vở ra, cùng Puppy học tiếp nhé.`, gv: `Chào ${acc.name}! Bàn làm việc của thầy cô đã sẵn sàng.`, ph: `Chào ${acc.name}! Đây là báo cáo học tập của con.` };
  setTimeout(() => toast(acc.note || hello[acc.role] || hello.hs), 250);
}
function route() {
  Voice.stop();
  if (!Auth.account()) { showLogin(); return; }
  if (document.body.classList.contains('login-mode')) { document.body.classList.remove('login-mode'); document.title = C.site.title + ' – ' + C.site.topic; }
  if (location.hash.startsWith('#/dang-nhap')) { location.replace(ROLE_HOME[Auth.account().role] || '#/'); return; }
  const [, page, a, b] = location.hash.split('/');
  const r = role();
  // Có máy chủ: vai trò gắn với tài khoản – học sinh không vào được trang Giáo viên / Phụ huynh và ngược lại
  const mine = Auth.account().role;
  if (Api.enabled() && r !== mine) { location.replace(mine === 'hs' ? '#/' : ROLE_HOME[mine]); return; }
  loadP(); // luôn đọc dữ liệu mới nhất (giáo viên có thể vừa phản hồi, phụ huynh vừa bật chế độ…)
  if (r !== lastRole) { lastRole = r; header(); }
  Sound.scene('site');
  const navKey = r === 'hs' ? (page === 'bai' ? 'ban-do' : page || 'home') : a || (r === 'gv' ? 'lop' : 'bao-cao');
  $$('.sb-nav [data-nav]').forEach((x) => { const on = x.dataset.nav === navKey; x.classList.toggle('on', on); if (on) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
  const libOn = !!$('.sb-sub .sb-item.on');
  $('.sb-group')?.classList.toggle('has-on', libOn);
  if (libOn) { $('.sb-group')?.classList.add('open'); $('#sbLibBtn')?.setAttribute('aria-expanded', 'true'); }
  setSide(false);
  labDraw = null;
  updateBTHFab(r === 'hs' ? page : null);
  document.getElementById('pup-dock')?.toggleAttribute('hidden', r !== 'hs');
  if (r === 'gv') viewTeacher(main, { C, tab: a || 'lop', arg: b });
  else if (r === 'ph') viewParent(main, { C, tab: a || 'bao-cao' });
  else if (page === 'bai') viewLesson(a, b);
  else if (page === 'ban-do') viewMap();
  else if (page === 'xuong') viewLab();
  else if (page === 'bang-tuan-hoan') viewPeriodic(main, a);
  else if (page === 'so-tay') viewNotebook();
  else if (page === 'thanh-tich') viewAchievements();
  else viewHome();
  if (!b) window.scrollTo({ top: 0 });
  $('#voicePanel')?.remove(); $('#mePanel')?.remove(); $('#soundPanel')?.remove();
  document.body.classList.remove('fab-away');
}
// Đồng bộ: thay đổi ở vai trò khác (cùng tab) hoặc ở tab trình duyệt khác → cập nhật ngay
document.addEventListener('store', (e) => {
  updateMe();
  // dữ liệu mới từ máy chủ (thầy cô vừa phản hồi, giao bài, phụ huynh bật giờ tập trung…): vẽ lại trang tổng hợp của học sinh
  if (e.detail === 'sync' && Auth.account() && role() === 'hs') {
    const page = location.hash.split('/')[1];
    if (page === 'bai' || document.activeElement?.matches?.('input, textarea')) return; // không làm mất bài đang làm / chữ đang gõ
    loadP();
    if (['', undefined, 'so-tay', 'thanh-tich'].includes(page)) { const y = scrollY; route(); scrollTo(0, y); }
  }
});
// phiên đăng nhập hết hạn / thẻ đã được cấp mã mới → về màn đăng nhập
document.addEventListener('hb-unauth', () => {
  if (!Auth.account()) return;
  Voice.stop(); Store.expired(); Auth.signOut(); lastRole = null;
  showLogin('Phiên đăng nhập đã hết (hoặc thẻ vừa được cấp mã mới) – bạn đăng nhập lại nhé.');
  history.replaceState(null, '', '#/dang-nhap');
});
addEventListener('storage', (e) => {
  if (Api.enabled() || !e.key?.startsWith('goc-phan-tu.')) return;
  if (e.key === 'goc-phan-tu.account') { lastRole = null; route(); return; }
  if (e.key === 'goc-phan-tu.school' || e.key.startsWith('goc-phan-tu.progress')) {
    loadP(); updateMe();
    const r = role(), page = location.hash.split('/')[1];
    // không vẽ lại trang bài học đang làm để khỏi mất lựa chọn; các trang tổng hợp thì cập nhật ngay
    if (r !== 'hs' || ['', undefined, 'so-tay', 'thanh-tich'].includes(page)) route();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea') || e.target.closest('#bth-drawer, #pup-chat, #voicePanel') || document.getElementById('bth-drawer')) return;
  const [, page, id, step] = location.hash.split('/');
  if (page !== 'bai') return;
  if (e.key === 'ArrowRight') { Sound.play('flip'); location.hash = `#/bai/${id}/${(+step || 0) + 1}`; }
  if (e.key === 'ArrowLeft' && +step > 0) { Sound.play('flip'); location.hash = `#/bai/${id}/${+step - 1}`; }
  if (e.key.toLowerCase() === 'a') $('#play')?.click();
});

Sound.install();
// Mở lại được khi mất mạng (sw.js: có mạng thì luôn lấy bản mới, mất mạng thì dùng bản đã lưu)
if ('serviceWorker' in navigator && window.isSecureContext && /^https?:$/.test(location.protocol)) {
  addEventListener('load', () => { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {} });
}
// Puppy đang nói → nhạc nền nhỏ lại
Voice.on((type) => { if (type === 'start') Sound.duck(true); else if (type === 'end') Sound.duck(false); });

(async function init() {
  try {
    [C, CONFIG] = await Promise.all([loadContent(), fetch('/api/config').then((r) => (r.ok ? r.json() : {})).catch(() => ({}))]);
  } catch (e) {
    main.innerHTML = `<div class="card"><h2>Chưa tải được học liệu</h2><p>${esc(e.message)}. Hãy chạy trang bằng máy chủ (xem README).</p></div>`;
    return;
  }
  CONFIG = { ai: false, tts: false, accounts: false, ...CONFIG };
  Voice.setServerTTS(CONFIG.tts);
  let notice = '';
  if (CONFIG.accounts) { // máy chủ có tài khoản thật → dữ liệu lấy từ máy chủ
    Store.useServer(); Auth.useServer();
    Store.init(C);
    const acc = await Store.boot();
    if (acc?.role) Auth.signIn(acc);
    if (acc?.offline) setTimeout(() => toast('Đang mất mạng – bạn vẫn học tiếp được, Puppy sẽ tự lưu lên máy chủ khi có mạng lại.'), 400);
    if (acc?.error) notice = acc.error;
  } else Store.init(C);
  loadP();
  Store.watchVisibility((e) => { if (role() === 'hs') toast(`🎯 Giờ học tập trung: bạn vừa rời trang ${e.seconds} giây – đã ghi vào nhật ký cho bố mẹ. Quay lại học tiếp nào!`); });
  ELS = { ...asElements(), ...C.elements };
  setElements(ELS);
  document.title = C.site.title + ' – ' + C.site.topic;
  mountPuppy(C, CONFIG, { addNote: (lessonId, stepId, text) => { Store.addNote(P, { lessonId, stepId, text }); saveP('notes'); } });
  mountBTH();
  addEventListener('hashchange', route);
  if (notice) showLogin(notice); else route();
})();
