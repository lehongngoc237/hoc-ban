// island-map.js — "Bản đồ đảo học tập" của Chủ đề 2 (ảnh bản đồ do giáo viên cung cấp).
//  • Đảo Bài 5 mở sẵn; đảo sau chỉ mở khi đảo trước HOÀN THÀNH (100% tiến độ).
//  • Đảo đang khóa: phủ mây mù + ổ khóa; khi vừa mở khóa → mây tan, ổ khóa bật ra (một lần).
//  • Bấm đảo (hoặc đồng xu số / chip bên dưới) → thẻ thông tin bài + nút "Vào đảo học".
//  • Puppy đứng ở đảo đang học.
//  • Bản đồ "sống" (thuyền, khói, thác, chim, cá, lấp lánh): xem island-ambient.js.
// Tọa độ tính theo % của ảnh bản đồ 2000 × 1125 (đo trên ảnh gốc), nên khớp ở mọi cỡ màn hình.
import { PuppyMascot } from './puppy-mascot.js';
import * as Sound from './sound.js';
import { ambientBelow, ambientAbove, startAmbient } from './island-ambient.js';

const H = 56.25; // chiều cao ảnh theo đơn vị % chiều rộng (1125 / 2000 × 100)
const ISLANDS = [
  { // Bài 5 — đảo xanh có phòng thí nghiệm
    coin: [26.8, 77.5], label: 'Đảo Phòng thí nghiệm',
    poly: [[5, 60], [9, 50], [14, 44], [19, 38], [24, 37], [28, 43], [33, 47], [37, 50], [40, 55], [43, 62], [45, 70], [46, 78], [41, 83], [33, 86], [24, 85], [17, 82], [11, 78], [6, 72], [4, 66]],
  },
  { // Bài 6 — đảo pha lê
    coin: [50, 48.4], tag: [50, 58.5], label: 'Đảo Pha lê', fog: { src: 'img/map/dao-bai6-khoa.webp', box: [30, 9.778, 40, 53.422] },
    poly: [[32, 42], [34, 33], [36, 25], [38, 20], [42, 21], [45, 21], [50, 14], [55, 13], [59, 20], [63, 26], [67, 32], [68, 40], [66, 47], [64, 53], [60, 57], [55, 60], [50, 60], [45, 57], [40, 54], [36, 51], [33, 47]],
  },
  { // Bài 7 — đảo cát có cân hóa trị
    coin: [74.2, 77], tag: [74.2, 58], label: 'Đảo Cân hóa trị', fog: { src: 'img/map/dao-bai7-khoa.webp', box: [53, 24.8, 44, 61.422] },
    poly: [[56, 60], [58, 55], [63, 52], [67, 46], [72, 37], [76, 28], [82, 28], [86, 38], [90, 47], [93, 57], [95, 66], [93, 74], [90, 79], [84, 82], [76, 83], [68, 83], [61, 81], [56, 75], [55, 67]],
  },
];

const ICO = {
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="15.4" r="1.7" fill="#fff"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// Trạng thái từng đảo: mở / khóa / hoàn thành / đang học
export function islandStates(lessons, pct) {
  const st = lessons.map((l, i) => {
    const p = pct(l);
    const unlocked = i === 0 || pct(lessons[i - 1]) >= 100;
    return { l, i, p, unlocked, done: p >= 100, current: false, prev: lessons[i - 1] || null };
  });
  const cur = st.find((s) => s.unlocked && !s.done);
  if (cur) cur.current = true;
  return st;
}
export const isUnlocked = (lessons, pct, id) => { const i = lessons.findIndex((l) => l.id === id); return i <= 0 || pct(lessons[i - 1]) >= 100; };

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Vẽ bản đồ vào host. opts: { lessons, pct, studentKey, fmt, tr, onToast, big }
export function mountIslandMap(host, { lessons, pct, studentKey = 'khach', fmt = esc, tr = (o, k) => o[k], onToast = () => {}, big = false }) {
  const states = islandStates(lessons, pct).slice(0, ISLANDS.length);
  // đảo vừa được mở khóa từ lần xem trước → chạy hiệu ứng mây tan
  const KEY = `goc-phan-tu.map-open.${studentKey}`;
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  const openNow = states.filter((s) => s.unlocked).map((s) => s.l.id);
  const fresh = seen ? states.filter((s) => s.unlocked && s.i > 0 && !seen.includes(s.l.id)) : [];
  try { localStorage.setItem(KEY, JSON.stringify(openNow)); } catch {}

  const pts = (poly) => poly.map(([x, y]) => `${x},${(y * H / 100).toFixed(2)}`).join(' ');
  const cur = states.find((s) => s.current);
  const total = Math.round(states.reduce((t, s) => t + s.p, 0) / states.length);

  host.innerHTML = `
  <div class="imap ${big ? 'big' : ''}">
    <div class="imap-scroll" id="imapScroll">
    <div class="imap-stage" id="imapStage">
      <img class="imap-bg" src="img/map/ban-do.webp" srcset="img/map/ban-do-1200.webp 1200w, img/map/ban-do.webp 2000w" sizes="(max-width: 760px) 100vw, 1180px"
        width="2000" height="1125" alt="Bản đồ Chủ đề 2: ba hòn đảo Bài 5, Bài 6, Bài 7 nối với nhau bằng đường mòn và cầu đá">
      ${ambientBelow()}
      ${states.map((s) => { const isl = ISLANDS[s.i]; if (!isl.fog || (s.unlocked && !fresh.includes(s))) return '';
        const [x, y, w, h] = isl.fog.box;
        return `<img class="imap-fog ${fresh.includes(s) ? 'thaw' : ''}" data-i="${s.i}" src="${isl.fog.src}" alt="" aria-hidden="true" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`; }).join('')}
      ${ambientAbove()}
      <svg class="imap-hit" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">
        ${states.map((s) => `<polygon class="isl ${s.unlocked ? 'open' : 'locked'}" data-i="${s.i}" points="${pts(ISLANDS[s.i].poly)}"/>`).join('')}
      </svg>
      ${states.map((s) => { const [x, y] = ISLANDS[s.i].coin;
        const st = s.done ? 'done' : s.unlocked ? (s.current ? 'current' : 'open') : 'locked';
        const badge = s.done ? `<span class="b ok">${ICO.check}</span>` : s.unlocked ? `<span class="b pr" style="--p:${s.p}"><i>${s.p}%</i></span>` : `<span class="b lk">${ICO.lock}</span>`;
        const aria = `${s.l.code}: ${tr(s.l, 'title')}. ${s.done ? 'Đã hoàn thành' : s.unlocked ? `Đang mở, đã học ${s.p}%` : `Đang khóa – hoàn thành ${s.prev.code} để mở`}`;
        return `<button type="button" class="imap-coin ${st} ${fresh.includes(s) ? 'fresh' : ''}" data-i="${s.i}" style="left:${x}%;top:${y}%" aria-label="${esc(aria)}"><span class="halo"></span>${badge}</button>
          ${!s.unlocked ? `<span class="imap-tag" style="left:${(ISLANDS[s.i].tag || [x])[0]}%;top:${(ISLANDS[s.i].tag || [x, y - 14])[1]}%">${ICO.lock}<span>Hoàn thành ${esc(s.prev.code)} để mở</span></span>` : ''}`; }).join('')}
      ${cur ? `<div class="imap-pup" style="left:${ISLANDS[cur.i].coin[0] - 9.6}%;top:${ISLANDS[cur.i].coin[1] - 17}%" aria-hidden="true">${PuppyMascot({ mood: 'happy', size: 90, waving: true })}<span class="say">Học ở đây nè!</span></div>` : ''}
      <div class="imap-card" id="imapCard" role="dialog" aria-live="polite" hidden></div>
    </div>
    <span class="imap-swipe" aria-hidden="true">↔ Vuốt để xem cả bản đồ</span>
    </div>
    <div class="imap-legend" role="list">
      ${states.map((s) => `<button type="button" role="listitem" class="leg ${s.done ? 'done' : s.unlocked ? 'open' : 'locked'}" data-i="${s.i}" style="--lc:${s.l.color}">
        <span class="n">${s.done ? ICO.check : s.unlocked ? s.i + 1 : ICO.lock}</span><span class="t"><b>${esc(s.l.code)}</b><small>${esc(tr(s.l, 'title'))}</small></span>
        <span class="p">${s.unlocked ? `${s.p}%` : 'Đang khóa'}</span></button>`).join('')}
      <span class="tot">Cả chủ đề: <b>${total}%</b></span>
    </div>
  </div>`;

  const card = host.querySelector('#imapCard');
  let openI = -1;
  const show = (i) => {
    const s = states[i]; if (!s) return;
    if (openI === i && !card.hidden) { hide(); return; }
    openI = i;
    const [x, y] = ISLANDS[i].coin;
    const l = s.l;
    const action = s.done ? 'Ôn lại đảo này' : s.p > 0 ? 'Học tiếp' : 'Vào đảo học';
    card.className = `imap-card ${y > 60 ? 'up' : 'side'} ${s.unlocked ? '' : 'locked'}`;
    card.style.setProperty('--x', `${y > 60 ? Math.min(80, Math.max(20, x)) : x}%`);
    card.style.setProperty('--y', `${y}%`);
    card.style.setProperty('--lc', l.color);
    card.innerHTML = `<button type="button" class="x" aria-label="Đóng">✕</button>
      <div class="hd"><span class="code">${esc(l.code)} · ${esc(ISLANDS[i].label)}</span>${s.unlocked ? `<span class="ring sm" style="--p:${s.p}"><i>${s.p}%</i></span>` : `<span class="lockic">${ICO.lock}</span>`}</div>
      <h3>${esc(tr(l, 'title'))}</h3>
      <ul>${l.goals.slice(0, 3).map((g) => `<li>${fmt(g, true)}</li>`).join('')}</ul>
      <p class="meta">⏱ ~${l.minutes || 20} phút · ${l.slides.length} bước · ${Math.min(l.quizSize || 4, l.quiz.length)} câu thử sức</p>
      ${s.unlocked
        ? `<a class="btn primary" href="#/bai/${l.id}">${action} →</a>`
        : `<p class="why">${ICO.lock}<span>Đảo này còn bị mây mù che. Hoàn thành <b>${esc(s.prev.code)}</b> (hiện ${pct(s.prev)}%) để mở nhé!</span></p>
           <a class="btn" href="#/bai/${s.prev.id}">Tới ${esc(s.prev.code)} →</a>`}`;
    // điện thoại: thẻ nằm ngay dưới bản đồ; màn hình rộng: thẻ nổi cạnh đảo
    const stage = host.querySelector('#imapStage');
    if (matchMedia('(max-width: 760px)').matches) { if (card.parentNode === stage) host.querySelector('#imapScroll').after(card); }
    else if (card.parentNode !== stage) stage.append(card);
    card.hidden = false;
    card.querySelector('.x').onclick = hide;
    if (card.parentNode !== stage) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    host.querySelectorAll('.imap-coin, .imap-hit .isl, .imap-legend .leg').forEach((el) => el.classList.toggle('is-sel', +el.dataset.i === i));
    if (!s.unlocked) { const c = host.querySelector(`.imap-coin[data-i="${i}"]`); c?.classList.remove('shake'); void c?.offsetWidth; c?.classList.add('shake'); Sound.play('deny'); }
    else Sound.play('island', { i });
  };
  const hide = () => { if (!card.hidden) Sound.play('close'); card.hidden = true; openI = -1; host.querySelectorAll('.is-sel').forEach((el) => el.classList.remove('is-sel')); };
  host.querySelectorAll('.imap-coin, .imap-hit .isl, .imap-legend .leg').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); show(+el.dataset.i); }));
  // nhấp đúp vào đảo đang mở → vào học luôn
  host.querySelectorAll('.imap-hit .isl.open').forEach((el) => el.addEventListener('dblclick', () => { location.hash = `#/bai/${states[+el.dataset.i].l.id}`; }));
  host.querySelector('#imapStage').addEventListener('click', (e) => { if (!card.contains(e.target)) hide(); });
  host.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) { hide(); e.stopPropagation(); } });

  // điện thoại: bản đồ to hơn khung nhìn → cuộn ngang tới đảo đang học; vuốt lần đầu thì ẩn lời nhắc
  const scroller = host.querySelector('#imapScroll');
  requestAnimationFrame(() => {
    if (scroller.scrollWidth <= scroller.clientWidth + 2) return;
    scroller.classList.add('can-swipe');
    const focus = cur || states.find((s) => s.unlocked) || states[0];
    scroller.scrollLeft = (ISLANDS[focus.i].coin[0] / 100) * scroller.scrollWidth - scroller.clientWidth / 2;
    scroller.addEventListener('scroll', () => scroller.classList.add('swiped'), { once: true, passive: true });
  });

  // bản đồ "sống": thuyền, khói, thác nước, cá nhảy… (tự dừng khi khuất màn hình)
  startAmbient(host.querySelector('#imapStage'));

  // hiệu ứng mở khóa (mây tan) cho đảo vừa mở
  if (fresh.length) {
    const s = fresh[0];
    setTimeout(() => { Sound.play('unlock'); onToast(`🎉 Đã mở khóa ${s.l.code}: ${tr(s.l, 'title')}! Puppy đang chờ bạn ở ${ISLANDS[s.i].label}.`); }, 900);
    setTimeout(() => host.querySelectorAll('.imap-fog.thaw').forEach((f) => f.remove()), 3200);
  }
  return { show, hide };
}
