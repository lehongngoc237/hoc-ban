// island-ambient.js — "Bản đồ sống" cho bản đồ đảo Chủ đề 2.
//  • 3 con thuyền đi chậm theo dòng nước (đường cong khép kín), tự quay đầu ở khúc ngoặt, nhấp nhô, có gợn sóng sau đuôi.
//  • Khói trắng bốc từ bình cầu + ống đồng của phòng thí nghiệm (Đảo 5), khói tím từ tháp đồng hồ (Đảo 7).
//  • Thác nước & vòi phun chảy, bọt nước tung, vòng sóng lan trên hồ.
//  • Bọt khí sủi trong bình, electron bay quanh mái vòm & nguyên tử (Đảo 6), ion phát sáng.
//  • Mặt biển lấp lánh, gợn sóng nhỏ, cá thỉnh thoảng nhảy khỏi mặt nước, hải âu bay ngang trời, vệt sáng lướt qua bảng tên.
// Tọa độ: x = % chiều rộng, y = % chiều cao ảnh 2000 × 1125 (giống island-map.js).
// Độ dài dùng đơn vị cqw (1% chiều rộng bản đồ) nên mọi cỡ màn hình đều khớp.
// Chỉ đổi transform/opacity → chạy mượt trên GPU; tạm dừng khi bản đồ khuất màn hình; tắt khi máy bật "giảm chuyển động".

const K = 0.5625; // 1% chiều cao bản đồ = 0.5625 cqw
const f2 = (n) => (Math.round(n * 100) / 100).toString();

// ---------- Thuyền ----------
// pts: các điểm "mực nước" (giữa đáy thân thuyền) mà thuyền đi qua, khép kín; điểm đầu = vị trí vẽ trên ảnh gốc.
// face: hướng mũi thuyền trong ảnh (1 = phải, -1 = trái). w: bề rộng (cqw). depth: thu nhỏ khi ở xa (trên) / gần (dưới).
const BOATS = [
  { id: 'a', src: 'img/map/thuyen-a.webp', w: 4.55, ar: 91 / 99, face: -1, dur: 110, depth: [0.9, 1.04],
    pts: [[57.6, 88.2], [54.6, 90.8], [52.4, 94.2], [47.6, 96.4], [42.6, 97.6], [40.8, 98.7], [45.6, 99.2], [52, 99.1], [59.2, 98.4], [63, 96], [62.6, 92.4], [60.6, 89.6]] },
  { id: 'b', src: 'img/map/thuyen-b.webp', w: 2.9, ar: 58 / 67, face: 1, dur: 64, depth: [0.92, 1.02],
    pts: [[70.75, 39.1], [72.6, 37.4], [73.1, 34.9], [71.6, 33.5], [69.4, 34.2], [68.4, 36.4], [69.1, 38.4]] },
  { id: 'c', src: 'img/map/thuyen-b.webp', w: 2.45, ar: 58 / 67, face: 1, dur: 84, depth: [0.88, 1],
    pts: [[27.2, 28.3], [26.3, 26.5], [28.1, 24.6], [30.9, 23.7], [33.8, 24.1], [35.1, 25.8], [33.2, 27.4], [30, 27.8]] },
];

// ---------- Khói ----------
// s: cỡ cụm khói (cqw); dx/dy: khói trôi ngang/bay lên bao xa (cqw); t: thời gian một cụm; n: số cụm.
const SMOKE = [
  { x: 19.4, y: 35.1, c: 'w', s: 1.8, dx: -2.6, dy: 6.4, t: 6.4, n: 5 }, // miệng bình cầu lớn – phòng thí nghiệm
  { x: 22.45, y: 36.9, c: 'w', s: 1.1, dx: 0.9, dy: 3.6, t: 5, n: 3 }, // ống đồng bên cạnh
  { x: 85.9, y: 53.1, c: 'p', s: 1.6, dx: 2.3, dy: 4.6, t: 5.8, n: 4 }, // bình tím trên tháp đồng hồ – Đảo 7
  { x: 87.75, y: 55.2, c: 'p', s: 1.05, dx: 2.7, dy: 1.9, t: 4.8, n: 3 }, // vòi nhỏ của bình tím
];

// ---------- Bọt khí ----------
const BUBBLES = [
  { x: 24.15, y: 39.6, c: 'rgba(224,242,254,.95)', n: 3, rise: 3.4, t: 3.8, s: 0.5, sp: 0.3 }, // ống nghiệm cạnh phòng thí nghiệm
  { x: 15.8, y: 49.2, c: 'rgba(187,247,208,.95)', n: 3, rise: 2.8, t: 3.3, s: 0.42, sp: 0.3 }, // bình xanh lá
  { x: 19.2, y: 45.4, c: 'rgba(220,252,231,.9)', n: 4, rise: 1.9, t: 2.9, s: 0.34, sp: 3, lite: true }, // nước xanh trong vòm kính
  { x: 82.05, y: 62.6, c: 'rgba(245,208,254,.95)', n: 3, rise: 2.8, t: 3.5, s: 0.42, sp: 0.3 }, // bình tím nhỏ – Đảo 7
];

// ---------- Thác nước, vòi phun, sóng tròn ----------
const FALLS = [
  { x: 18.6, y: 58.7, w: 1.75, h: 4.1, mist: [19.45, 62.7, 2.6], t: 1.1 }, // thác nhỏ – Đảo 5
  { x: 15.35, y: 77.4, w: 3.0, h: 5.9, mist: [16.9, 83.6, 4.4], t: 1.3 }, // thác lớn – Đảo 5
  { x: 79.1, y: 57.0, w: 2.0, h: 7.6, mist: [80.1, 64.8, 3.4], t: 1.4 }, // thác – Đảo 7
  { x: 28.95, y: 64.2, w: 1.25, h: 5.4, mist: [29.6, 69.9, 2.6], t: 0.9, jet: true }, // vòi phun phân tử nước – Đảo 5
];
const RIPPLES = [
  { x: 29.6, y: 70.4, w: 4.6, n: 3, t: 3.2 }, // hồ vòi phun
  { x: 19.6, y: 63.6, w: 2.6, n: 2, t: 2.8 }, // hồ dưới thác nhỏ
];

// ---------- Electron, ion phát sáng ----------
// Vòng quỹ đạo quanh mái vòm Đảo 6: electron đi ra sau mái vòm thì khuất.
const ORBITS = [
  { cx: 54.2, cy: 18.55, rx: 4.3, ry: 1.6, rot: 0, hide: 0.72, dur: 7, phase: 0 },
  { cx: 54.2, cy: 18.55, rx: 4.3, ry: 1.6, rot: 0, hide: 0.72, dur: 7, phase: 0.5 },
  { cx: 59.6, cy: 37.1, rx: 4.6, ry: 1.05, rot: -21, dur: 4.6, phase: 0.2 },
  { cx: 59.6, cy: 37.1, rx: 4.6, ry: 1.05, rot: 22, dur: 5.4, phase: 0.7 },
];
const GLOWS = [
  { x: 38.4, y: 23.9, c: '253,186,116', s: 3.2, t: 1.8 }, // ion dương (+)
  { x: 43.1, y: 22.6, c: '147,197,253', s: 2.8, t: 2.2 }, // ion âm (−)
  { x: 58.8, y: 36.3, c: '165,243,252', s: 3.4, t: 2.6 }, // hạt nhân nguyên tử
];

// ---------- Lấp lánh, gợn sóng, cá, chim ----------
const TWINKLE = [ // [x, y, cỡ cqw, nhẹ (ẩn trên điện thoại)]
  [4, 44, 1.2], [2.5, 64, 1, 1], [37, 93, 1.2], [52, 96.5, 1.3], [61.5, 86.5, 1, 1], [75.5, 9, 1.1], [97.5, 50, 1.1],
  [67.5, 45, 1, 1], [30, 97.5, 1.1, 1], [74, 96.5, 1.2], [40, 16.5, 1.1], [64, 14.5, 1.2, 1], [20, 4.5, 1.1, 1], [10, 4, 1],
  [29.8, 4.6, 2.2], [70.2, 4.6, 2.2], [93.4, 81.4, 1.6], // bảng tên & la bàn
  [36.4, 30.5, 1.3, 1], [47.6, 23.8, 1.3], [61, 31, 1.2, 1], [64.8, 29.4, 1.4], // tinh thể Đảo 6
  [77.3, 33.4, 1.4], [88.1, 29.4, 1.3, 1], [27.6, 60.6, 1.2], // cân hóa trị, vòi phun
];
const WAVES = [[3, 47], [3.5, 70], [38.5, 95.5], [56, 94.6], [66.5, 97.2], [96.4, 57], [66.2, 40.6], [36, 18], [63, 16.5], [24, 6]];
const FISH = [[3.5, 52], [37.6, 94.2], [51, 97.2], [70, 96.6], [97, 44.5], [67.2, 44.2], [41, 17.2], [64, 15.6], [2.8, 60]];
const BIRDS = [ // y: độ cao bay (% chiều cao), dir: 1 = trái→phải, s: cỡ (cqw)
  { y: 17, amp: 2.4, dir: 1, s: 2.3, dur: 34, delay: -6 },
  { y: 33, amp: 1.8, dir: -1, s: 1.9, dur: 42, delay: -27 },
  { y: 8.5, amp: 1.2, dir: 1, s: 1.4, dur: 52, delay: -40 },
];

// ---------- Hình vẽ nhỏ ----------
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C12.8 7.6 16.4 11.2 24 12 16.4 12.8 12.8 16.4 12 24 11.2 16.4 7.6 12.8 0 12 7.6 11.2 11.2 7.6 12 0Z" fill="currentColor"/></svg>';
const WAVE = '<svg viewBox="0 0 24 8" aria-hidden="true"><path d="M1 6.2Q6.5 1.2 12 5.4 17.5 1.2 23 6.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
const BIRD = '<svg viewBox="0 0 40 20" aria-hidden="true"><g class="wg"><path d="M2 9Q11 1 20 10 29 1 38 9" fill="none" stroke="#38506b" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.6 9Q11 2 20 10 29 2 37.4 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
const FISH_SVG = '<svg viewBox="0 0 28 14" aria-hidden="true"><path d="M1 2.2 7.4 7 1 11.8Z" fill="#ea580c"/><ellipse cx="15" cy="7" rx="10" ry="5.2" fill="#fb923c"/><path d="M11 2.6Q14 0 18 2.2" fill="none" stroke="#ea580c" stroke-width="1.6" stroke-linecap="round"/><circle cx="20.6" cy="5.8" r="1.5" fill="#fff"/><circle cx="21" cy="5.9" r=".8" fill="#1e293b"/></svg>';

// ---------- Tính đường đi mượt (Catmull-Rom khép kín, đều tốc độ) ----------
function loop(points, n) {
  const P = points.map(([x, y]) => [x, y * K]);
  const m = P.length;
  const dense = [];
  for (let i = 0; i < m; i++) {
    const p0 = P[(i - 1 + m) % m], p1 = P[i], p2 = P[(i + 1) % m], p3 = P[(i + 2) % m];
    for (let s = 0; s < 24; s++) {
      const t = s / 24, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  const L = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = L[L.length - 1];
  const out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const d = (total * k) / n;
    while (L[j + 1] < d) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length];
    const f = (d - L[j]) / (L[j + 1] - L[j] || 1);
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return out;
}

// Keyframes sinh tự động (chèn một lần vào <head>)
function buildCss() {
  let css = '';
  for (const b of BOATS) {
    const pts = loop(b.pts, 96);
    const n = pts.length;
    const [x0, y0] = pts[0];
    const ys = pts.map((p) => p[1]);
    const yMin = Math.min(...ys), yMax = Math.max(...ys);
    let mv = '', fl = '';
    for (let i = 0; i <= n; i++) {
      const p = pts[i % n], a = pts[(i - 1 + n) % n], c = pts[(i + 1) % n];
      const dx = c[0] - a[0], dy = c[1] - a[1], v = Math.hypot(dx, dy) || 1;
      const sx = Math.max(-1, Math.min(1, dx / (v * 0.42))) * b.face;
      const dep = b.depth[0] + (b.depth[1] - b.depth[0]) * ((p[1] - yMin) / (yMax - yMin || 1));
      const r = b.face * (dy / v) * 6;
      const at = ((i / n) * 100).toFixed(3);
      mv += `${at}%{transform:translate(${f2(p[0] - x0)}cqw,${f2(p[1] - y0)}cqw)}`;
      fl += `${at}%{transform:scale(${(sx * dep).toFixed(3)},${dep.toFixed(3)}) rotate(${r.toFixed(2)}deg)}`;
    }
    css += `@keyframes ambMove-${b.id}{${mv}}@keyframes ambFlip-${b.id}{${fl}}`;
  }
  ORBITS.forEach((o, k) => {
    const n = 48, c = Math.cos((o.rot * Math.PI) / 180), s = Math.sin((o.rot * Math.PI) / 180);
    let fr = '';
    for (let i = 0; i <= n; i++) {
      const t = (i / n + o.phase) * 2 * Math.PI;
      const ex = o.rx * Math.cos(t), ey = o.ry * Math.sin(t);
      const back = Math.sin(t) < 0; // nửa trên = phía sau
      const op = back ? (o.hide && Math.abs(Math.cos(t)) < o.hide ? 0 : 0.55) : 1;
      fr += `${((i / n) * 100).toFixed(2)}%{transform:translate(${f2(ex * c - ey * s)}cqw,${f2(ex * s + ey * c)}cqw) scale(${back ? 0.75 : 1});opacity:${op}}`;
    }
    css += `@keyframes ambOrb${k}{${fr}}`;
  });
  BIRDS.forEach((b, k) => {
    let fr = '';
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      fr += `${(t * 100).toFixed(2)}%{transform:translate(${f2(b.dir * t * 118)}cqw,${f2(Math.sin(t * Math.PI * 3) * b.amp)}cqw)}`;
    }
    css += `@keyframes ambFly${k}{${fr}}`;
  });
  return css;
}

let cssDone = false;
function ensureCss() {
  if (cssDone || typeof document === 'undefined') return;
  cssDone = true;
  const st = document.createElement('style');
  st.id = 'imap-amb-css';
  st.textContent = buildCss();
  document.head.append(st);
}

const pos = (x, y) => `left:${x}%;top:${y}%`;
const range = (n) => Array.from({ length: n }, (_, i) => i);

// Lớp dưới mây mù (thuyền, khói, thác…) — đảo đang khóa vẫn thấp thoáng sau mây.
export function ambientBelow() {
  ensureCss();
  const boats = BOATS.map((b) => `
    <div class="amb-boat amb-boat-${b.id}" style="${pos(b.pts[0][0], b.pts[0][1])};width:${b.w}cqw;animation-duration:${b.dur}s">
      <div class="amb-anchor" style="aspect-ratio:${b.ar.toFixed(4)}">
        <div class="amb-flip" style="animation-duration:${b.dur}s">
          <span class="amb-wake">${range(3).map((i) => `<i style="animation-delay:${(-i * 0.9).toFixed(1)}s"></i>`).join('')}</span>
          <img class="amb-bob" src="${b.src}" alt="" draggable="false" style="animation-delay:${(-b.w).toFixed(1)}s">
        </div>
      </div>
    </div>`).join('');
  const smoke = SMOKE.map((s) => `<span class="amb-fx amb-smoke ${s.c === 'p' ? 'pur' : ''}" style="${pos(s.x, s.y)};--s:${s.s}cqw;--dx:${s.dx}cqw;--dy:${s.dy}cqw;--t:${s.t}s">${range(s.n).map((i) => `<i style="animation-delay:${(-(s.t * i) / s.n).toFixed(2)}s"></i>`).join('')}</span>`).join('');
  const bubbles = BUBBLES.map((b) => `<span class="amb-fx amb-bub ${b.lite ? 'lite' : ''}" style="${pos(b.x, b.y)};--c:${b.c};--s:${b.s}cqw;--rise:${b.rise}cqw;--t:${b.t}s">${range(b.n).map((i) => `<i style="left:${f2((((i * 37) % 10) / 10 - 0.5) * b.sp)}cqw;animation-delay:${(-(b.t * i) / b.n - i * 0.37).toFixed(2)}s"></i>`).join('')}</span>`).join('');
  const falls = FALLS.map((w) => `
    <span class="amb-fx amb-fall ${w.jet ? 'jet' : ''}" style="${pos(w.x, w.y)};width:${w.w}%;height:${w.h}%;--t:${w.t}s">${range(6).map((i) => `<i style="left:${[4, 20, 37, 52, 68, 84][i]}%;animation-delay:${(-i * w.t * 0.37).toFixed(2)}s;opacity:${[0.6, 0.95, 0.7, 0.9, 0.65, 0.8][i]};animation-duration:${(w.t * [1, 0.86, 1.12, 0.94, 1.06, 0.9][i]).toFixed(2)}s"></i>`).join('')}</span>
    <span class="amb-fx amb-mist" style="${pos(w.mist[0], w.mist[1])};--s:${w.mist[2]}cqw">${range(3).map((i) => `<i style="animation-delay:${(-i * 0.7).toFixed(1)}s;left:${(i - 1) * 28}%"></i>`).join('')}</span>`).join('');
  const ripples = RIPPLES.map((r) => `<span class="amb-fx amb-rip" style="${pos(r.x, r.y)};--s:${r.w}cqw;--t:${r.t}s">${range(r.n).map((i) => `<i style="animation-delay:${(-(r.t * i) / r.n).toFixed(2)}s"></i>`).join('')}</span>`).join('');
  const glows = GLOWS.map((g) => `<span class="amb-fx amb-glow" style="${pos(g.x, g.y)};--s:${g.s}cqw;--c:${g.c};--t:${g.t}s"></span>`).join('');
  const orbits = ORBITS.map((o, k) => `<span class="amb-fx amb-e" style="${pos(o.cx, o.cy)};animation:ambOrb${k} ${o.dur}s linear infinite"></span>`).join('');
  const tw = TWINKLE.map(([x, y, s, lite], i) => `<span class="amb-fx amb-tw ${lite ? 'lite' : ''}" style="${pos(x, y)};--s:${s}cqw;animation-duration:${(3 + ((i * 7) % 5) * 0.45).toFixed(2)}s;animation-delay:${(-((i * 1.37) % 4.2)).toFixed(2)}s">${STAR}</span>`).join('');
  const waves = WAVES.map(([x, y], i) => `<span class="amb-fx amb-wave ${i % 2 ? 'lite' : ''}" style="${pos(x, y)};animation-delay:${(-((i * 1.9) % 6.5)).toFixed(2)}s">${WAVE}</span>`).join('');
  return `<div class="imap-amb" aria-hidden="true">${waves}${tw}${ripples}${falls}${boats}${smoke}${bubbles}${glows}${orbits}<span class="amb-fishes"></span></div>`;
}

// Lớp trên mây mù: hải âu bay & vệt sáng lướt qua bảng tên.
export function ambientAbove() {
  const birds = BIRDS.map((b, k) => `<span class="amb-fx amb-bird ${b.dir < 0 ? 'rtl' : ''}" style="left:${b.dir > 0 ? -6 : 106}%;top:${b.y}%;width:${b.s}cqw;animation:ambFly${k} ${b.dur}s linear ${b.delay}s infinite"><span class="wing" style="animation-delay:${(k * -0.83).toFixed(2)}s">${BIRD}</span></span>`).join('');
  return `<div class="imap-amb2" aria-hidden="true"><span class="amb-fx amb-gleam"><i></i></span>${birds}</div>`;
}

// Khởi động: tạm dừng khi khuất màn hình, cá nhảy ngẫu nhiên.
export function startAmbient(stage) {
  if (!stage) return () => {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true;
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((ents) => {
      visible = ents.some((e) => e.isIntersecting);
      stage.classList.toggle('amb-off', !visible);
    }, { threshold: 0.02 });
    io.observe(stage);
  }
  const pond = stage.querySelector('.amb-fishes');
  let timer = 0;
  let last = -1;
  const jump = () => {
    if (!stage.isConnected) { stop(); return; }
    if (visible && !document.hidden && pond) {
      let i = Math.floor(Math.random() * FISH.length);
      if (i === last) i = (i + 1) % FISH.length;
      last = i;
      const [x, y] = FISH[i];
      const dir = x > 90 || (x > 30 && Math.random() < 0.5) ? -1 : 1;
      const el = document.createElement('span');
      el.className = 'amb-fish';
      el.style.cssText = `${pos(x, y)};--dir:${dir}`;
      el.innerHTML = `<i class="sp s1"></i><i class="sp s2"></i><span class="fx"><span class="fy"><span class="fr">${FISH_SVG}</span></span></span>`;
      pond.append(el);
      setTimeout(() => el.remove(), 2600);
    }
    timer = setTimeout(jump, 4200 + Math.random() * 4200);
  };
  const stop = () => { clearTimeout(timer); io?.disconnect(); };
  if (!reduce) timer = setTimeout(jump, 1800);
  return stop;
}
