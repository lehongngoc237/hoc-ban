// visuals.js — hình minh họa động (SVG) cho từng bước học. Giáo viên chọn qua "visual.type" trong dữ liệu.
import { fmt } from './format.js';

let EL = {};
export function setElements(e) { EL = e || {}; }
const col = (s) => EL[s]?.color || '#9AA5B1';
const dark = (hex) => { const c = parseInt(hex.slice(1), 16); return ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) < 140; };
const R = (s) => (s === 'H' ? 14 : s === 'Cl' ? 23 : s === 'Na' || s === 'Cu' ? 21 : 19);

const MOL = {
  H2: { a: [['H', -17, 0], ['H', 17, 0]], b: [[0, 1, 1]] },
  O2: { a: [['O', -21, 0], ['O', 21, 0]], b: [[0, 1, 2]] },
  N2: { a: [['N', -21, 0], ['N', 21, 0]], b: [[0, 1, 3]] },
  Cl2: { a: [['Cl', -25, 0], ['Cl', 25, 0]], b: [[0, 1, 1]] },
  H2O: { a: [['O', 0, -6], ['H', -32, 20], ['H', 32, 20]], b: [[0, 1, 1], [0, 2, 1]] },
  CO2: { a: [['O', -46, 0], ['C', 0, 0], ['O', 46, 0]], b: [[0, 1, 2], [1, 2, 2]] },
  CH4: { a: [['C', 0, 0], ['H', 0, -40], ['H', 40, 0], ['H', 0, 40], ['H', -40, 0]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
  NH3: { a: [['N', 0, -8], ['H', -36, 18], ['H', 36, 18], ['H', 0, 36]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  HCl: { a: [['H', -22, 0], ['Cl', 22, 0]], b: [[0, 1, 1]] },
  He: { a: [['He', 0, 0]], b: [] },
  Ne: { a: [['Ne', 0, 0]], b: [] },
};
const LATTICE = { NaCl: ['Na', 'Cl'], Cu: ['Cu', 'Cu'], Fe: ['Fe', 'Fe'] };

function atom(s, x, y, r = R(s), label = s) {
  const c = col(s);
  return `<g class="atom"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${dark(c) ? '#0003' : '#0002'}" stroke-width="2"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 3.2}" fill="#fff" opacity=".45"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="atom-t" fill="${dark(c) ? '#fff' : '#1E2A40'}">${label}</text></g>`;
}

export function moleculeSVG(key, cx, cy, k = 1) {
  if (LATTICE[key]) {
    const [a, b] = LATTICE[key];
    let s = '';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const sym = (i + j) % 2 ? b : a;
      const ion = key === 'NaCl' ? (sym === 'Na' ? 'Na⁺' : 'Cl⁻') : sym;
      s += atom(sym, cx + (i - 1) * 40 * k, cy + (j - 1) * 40 * k, (sym === 'Na' ? 14 : 19) * k, ion);
    }
    return s;
  }
  const m = MOL[key];
  if (!m) return `<text x="${cx}" y="${cy}" text-anchor="middle">${key}</text>`;
  let s = '';
  for (const [i, j, order] of m.b) {
    const [, x1, y1] = m.a[i], [, x2, y2] = m.a[j];
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    for (let o = 0; o < order; o++) {
      const off = (o - (order - 1) / 2) * 7;
      s += `<line x1="${cx + (x1 + nx * off) * k}" y1="${cy + (y1 + ny * off) * k}" x2="${cx + (x2 + nx * off) * k}" y2="${cy + (y2 + ny * off) * k}" stroke="#8792A6" stroke-width="5" stroke-linecap="round"/>`;
    }
  }
  for (const [sym, x, y] of m.a) s += atom(sym, cx + x * k, cy + y * k, R(sym) * k);
  return s;
}

const parse = (f) => { const out = []; f.replace(/([A-Z][a-z]?)(\d*)/g, (_, s, n) => out.push([s, +(n || 1)])); return out; };
export const massOf = (f) => parse(f).reduce((t, [s, n]) => t + (EL[s]?.mass || 0) * n, 0);
const svgF = (f) => String(f).replace(/([A-Za-z)])(\d+)/g, '$1<tspan baseline-shift="sub" font-size="72%">$2</tspan>');
const vn = (x) => String(Math.round(x * 10) / 10).replace('.', ',');

// --------- các loại hình ---------
const V = {
  molecules(v) {
    const items = v.items || ['H2O'];
    const w = 600, step = w / items.length, k = items.length > 3 ? 1 : 1.3;
    return `<svg viewBox="0 0 ${w} 210" class="vis-svg">${items.map((it, i) => `<g class="pop" style="animation-delay:${i * 0.15}s">${moleculeSVG(it, step * i + step / 2, 92, k)}<text x="${step * i + step / 2}" y="196" text-anchor="middle" class="cap">${svgF(it)}</text></g>`).join('')}</svg>`;
  },

  mass(v, host) {
    const opts = v.options || ['H2O', 'O2', 'NH3', 'CH4'];
    const draw = (f) => {
      const parts = parse(f);
      const total = massOf(f);
      const chips = parts.flatMap(([s, n]) => Array.from({ length: n }, () => `<span class="wchip" style="--c:${col(s)}">${s}<small>${vn(EL[s]?.mass)}</small></span>`)).join('<b>+</b>');
      return `<div class="mass-row"><svg viewBox="0 0 200 150" class="vis-mini">${moleculeSVG(f, 100, 72, 1.1)}</svg><div><div class="wchips">${chips}<b>=</b><span class="wtotal">${vn(total)} amu</span></div><p class="muted">Khối lượng phân tử ${fmt(f, true)} = ${parts.map(([s, n]) => (n > 1 ? n + ' × ' : '') + vn(EL[s]?.mass)).join(' + ')} = <b>${vn(total)} amu</b></p></div></div>`;
    };
    setTimeout(() => {
      host.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => {
        host.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b));
        host.querySelector('.mass-out').innerHTML = draw(b.dataset.f);
      }));
    });
    return `<div class="seg">${opts.map((f, i) => `<button data-f="${f}" class="${i ? '' : 'on'}">${fmt(f, true)}</button>`).join('')}</div><div class="mass-out">${draw(opts[0])}</div>`;
  },

  bohr(v) {
    const items = v.items || ['He', 'Ne', 'Na', 'Cl'];
    const w = 600, step = w / items.length;
    return `<svg viewBox="0 0 ${w} 210" class="vis-svg">${items.map((s, i) => bohrAtom(s, step * i + step / 2, 95, items.length > 3 ? 0.78 : 1) + `<text x="${step * i + step / 2}" y="200" text-anchor="middle" class="cap">${s} · ${shells(EL[s]?.z).join(', ')}</text>`).join('')}</svg>
    <p class="legend"><span class="dot outer"></span> electron lớp ngoài cùng <span class="dot"></span> electron lớp trong</p>`;
  },

  ionic(v, host) {
    setTimeout(() => runIonic(host));
    return `<div class="anim-box"><svg viewBox="0 0 600 230" class="vis-svg ionic">
      <g class="na-g">${bohrAtom('Na', 170, 110, 0.85, { skipOuter: true })}<text class="ion-lb na-lb" x="170" y="222" text-anchor="middle">Na</text></g>
      <g class="cl-g">${bohrAtom('Cl', 430, 110, 0.85)}<text class="ion-lb cl-lb" x="430" y="222" text-anchor="middle">Cl</text></g>
      <circle class="e-move" cx="${170 + 78 * 0.85}" cy="110" r="7"/>
      <g class="attract" opacity="0"><path d="M278 110 h44" stroke="#E0663A" stroke-width="4" marker-end="url(#arr)" marker-start="url(#arr2)"/><text x="300" y="98" text-anchor="middle" class="cap">hút nhau</text></g>
      <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#E0663A"/></marker><marker id="arr2" markerWidth="8" markerHeight="8" refX="2" refY="4" orient="auto"><path d="M8 0 L0 4 L8 8 Z" fill="#E0663A"/></marker></defs>
    </svg><div class="anim-ctl"><span class="anim-step">Na có 1 electron ở lớp ngoài cùng…</span><button class="btn sm" data-replay>↻ Xem lại</button></div></div>`;
  },

  covalent(v, host) {
    setTimeout(() => runCovalent(host));
    return `<div class="anim-box"><svg viewBox="130 25 340 195" class="vis-svg covalent">
      <g class="h1"><circle cx="210" cy="105" r="52" class="shell"/>${atom('H', 210, 105, 18)}<circle class="eh" cx="262" cy="105" r="7"/></g>
      <g class="h2"><circle cx="390" cy="105" r="52" class="shell"/>${atom('H', 390, 105, 18)}<circle class="eh" cx="338" cy="105" r="7"/></g>
      <text x="300" y="205" text-anchor="middle" class="cap pair-lb" opacity="0">1 cặp electron dùng chung → H₂</text>
    </svg><div class="anim-ctl"><span class="anim-step">Mỗi nguyên tử H có 1 electron…</span><button class="btn sm" data-replay>↻ Xem lại</button></div></div>`;
  },

  compare() {
    return `<div class="compare"><div class="cmp ion"><svg viewBox="0 0 160 120">${moleculeSVG('NaCl', 80, 60, 0.9)}</svg><b>Chất ion</b><span>Muối ăn · rắn · nóng chảy ~801 °C</span><span class="bulb on">💡 Dung dịch dẫn điện</span></div>
      <div class="cmp cov"><svg viewBox="0 0 160 120">${moleculeSVG('H2O', 80, 60, 1)}</svg><b>Chất cộng hóa trị</b><span>Nước, đường · rắn/lỏng/khí</span><span class="bulb">Đa số không dẫn điện</span></div></div>`;
  },

  valence(v) {
    const items = v.items || ['HCl', 'H2O', 'NH3', 'CH4'];
    const w = 600, step = w / items.length;
    const roman = ['', 'I', 'II', 'III', 'IV'];
    return `<svg viewBox="0 0 ${w} 200" class="vis-svg">${items.map((f, i) => {
      const m = MOL[f]; const center = m.a[0][0] === 'H' ? m.a[1][0] : m.a[0][0]; const hands = m.b.reduce((t, b) => t + b[2], 0);
      return `<g class="pop" style="animation-delay:${i * 0.15}s">${moleculeSVG(f, step * i + step / 2, 85, 0.95)}<text x="${step * i + step / 2}" y="160" text-anchor="middle" class="cap">${svgF(f)}</text><text x="${step * i + step / 2}" y="186" text-anchor="middle" class="cap accent">${center}: ${roman[hands]}</text></g>`;
    }).join('')}</svg>`;
  },

  rule(v, host) {
    const { a = 'Al', va = 3, b = 'O', vb = 2 } = v;
    const roman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
    let x = 1, y = 1;
    const render = () => {
      const L = x * va, Rr = y * vb, tilt = Math.max(-12, Math.min(12, (Rr - L) * 3));
      const ok = L === Rr;
      host.querySelector('.rule-live').innerHTML = `
        <svg viewBox="50 0 420 180" class="vis-svg"><g transform="rotate(${tilt} 260 70)"><rect x="60" y="66" width="400" height="8" rx="4" fill="#8792A6"/>
        <g>${Array.from({ length: x }, (_, i) => atom(a, 100 + i * 38, 44, 17)).join('')}</g>
        <g>${Array.from({ length: y }, (_, i) => atom(b, 420 - i * 38, 44, 17)).join('')}</g></g>
        <path d="M245 160 L260 76 L275 160 Z" fill="#C9D2E3"/><rect x="215" y="158" width="90" height="10" rx="5" fill="#AEB8CC"/></svg>
        <div class="rule-eq ${ok ? 'ok' : ''}">${x} × ${roman[va]} = ${L} &nbsp;|&nbsp; ${y} × ${roman[vb]} = ${Rr} &nbsp; ${ok ? '⚖️ Cân bằng!' : '…chưa cân bằng'}</div>`;
    };
    setTimeout(() => {
      host.querySelectorAll('[data-d]').forEach((btn) => (btn.onclick = () => {
        const [k, d] = btn.dataset.d.split(':');
        if (k === 'x') x = Math.max(1, Math.min(6, x + +d)); else y = Math.max(1, Math.min(6, y + +d));
        render();
      }));
      render();
    });
    return `<div class="rule-box"><p class="muted">Thử chỉnh số nguyên tử để cân thăng bằng: ${a} (hóa trị ${roman[va]}) và ${b} (hóa trị ${roman[vb]}).</p>
      <div class="rule-ctl"><span>${a}: <button class="btn sm" data-d="x:-1">−</button> <button class="btn sm" data-d="x:1">+</button></span><span>${b}: <button class="btn sm" data-d="y:-1">−</button> <button class="btn sm" data-d="y:1">+</button></span></div><div class="rule-live"></div></div>`;
  },

  percent(v, host) {
    const opts = v.options || ['H2O', 'NH3', 'CH4', 'NaCl'];
    const draw = (f) => {
      const parts = parse(f), M = massOf(f);
      let acc = 0;
      const arcs = parts.map(([s, n]) => {
        const frac = ((EL[s]?.mass || 0) * n) / M;
        const a0 = acc * 2 * Math.PI, a1 = (acc += frac) * 2 * Math.PI;
        const p = (a) => [100 + 70 * Math.sin(a), 100 - 70 * Math.cos(a)];
        const [x0, y0] = p(a0), [x1, y1] = p(a1);
        return `<path d="M${x0} ${y0} A70 70 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}" stroke="${col(s)}" stroke-width="34" fill="none"/>`;
      }).join('');
      const legend = parts.map(([s, n]) => `<li><span class="sw" style="background:${col(s)}"></span>${s}: ${n > 1 ? n + ' × ' : ''}${vn(EL[s].mass)} / ${vn(M)} × 100% ≈ <b>${vn((EL[s].mass * n * 100) / M)}%</b></li>`).join('');
      return `<div class="mass-row"><svg viewBox="0 0 200 200" class="vis-mini"><circle cx="100" cy="100" r="70" stroke="#EEF1F6" stroke-width="34" fill="none"/>${arcs}<text x="100" y="106" text-anchor="middle" class="atom-t">${vn(M)} amu</text></svg><ul class="pct">${legend}</ul></div>`;
    };
    setTimeout(() => host.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => {
      host.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b));
      host.querySelector('.mass-out').innerHTML = draw(b.dataset.f);
    })));
    return `<div class="seg">${opts.map((f, i) => `<button data-f="${f}" class="${i ? '' : 'on'}">${fmt(f, true)}</button>`).join('')}</div><div class="mass-out">${draw(opts[0])}</div>`;
  },

  // Học liệu giáo viên tải lên
  image(v) { return `<figure class="media"><img src="${v.src}" alt="${v.alt || ''}" loading="lazy">${v.caption ? `<figcaption>${fmt(v.caption)}</figcaption>` : ''}</figure>`; },
  video(v) { return `<figure class="media"><video src="${v.src}" controls preload="metadata"></video>${v.caption ? `<figcaption>${fmt(v.caption)}</figcaption>` : ''}</figure>`; },
  youtube(v) { const id = (v.id || v.src || '').replace(/.*(?:v=|youtu\.be\/|embed\/)([\w-]{11}).*/, '$1'); return `<figure class="media"><div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="Video" allowfullscreen loading="lazy"></iframe></div>${v.caption ? `<figcaption>${fmt(v.caption)}</figcaption>` : ''}</figure>`; },
  embed(v) { return `<figure class="media"><div class="yt"><iframe src="${v.src}" title="Học liệu" allowfullscreen loading="lazy"></iframe></div>${v.caption ? `<figcaption>${fmt(v.caption)}</figcaption>` : ''}</figure>`; },
};

function shells(z = 1) { const out = []; let left = z; for (const cap of [2, 8, 8, 18]) { if (left <= 0) break; out.push(Math.min(cap, left)); left -= cap; } return out; }

function bohrAtom(s, cx, cy, k = 1, { skipOuter = false } = {}) {
  const sh = shells(EL[s]?.z);
  let g = '';
  sh.forEach((n, i) => {
    const r = (34 + i * 22) * k;
    g += `<circle cx="${cx}" cy="${cy}" r="${r}" class="shell"/>`;
    const outer = i === sh.length - 1;
    for (let e = 0; e < n; e++) {
      if (outer && skipOuter && e === 0) continue;
      const a = (e / n) * 2 * Math.PI + (outer && n === 1 ? 0 : i * 0.4);
      g += `<circle cx="${cx + r * Math.cos(a)}" cy="${cy + r * Math.sin(a)}" r="${5.5 * Math.max(k, 0.8)}" class="el ${outer ? 'outer' : ''}"/>`;
    }
  });
  return `<g>${g}${atom(s, cx, cy, 20 * k)}</g>`;
}

function timeline(host, steps) {
  let timers = [];
  const run = () => { timers.forEach(clearTimeout); timers = []; steps.forEach(([t, f]) => timers.push(setTimeout(f, t))); };
  host.querySelector('[data-replay]')?.addEventListener('click', run);
  run();
}

function runIonic(host) {
  const $ = (q) => host.querySelector(q);
  const msg = (t) => ($('.anim-step').innerHTML = t);
  timeline(host, [
    [0, () => { $('.e-move').style.transform = ''; $('.na-g').style.transform = ''; $('.cl-g').style.transform = ''; $('.attract').style.opacity = 0; $('.na-lb').textContent = 'Na'; $('.cl-lb').textContent = 'Cl'; msg('Na có <b>1</b> electron lớp ngoài cùng, Cl có <b>7</b>.'); }],
    [1800, () => { $('.e-move').style.transform = 'translate(127px, 0px)'; msg('Na <b>nhường</b> 1 electron cho Cl…'); }],
    [3600, () => { $('.na-lb').textContent = 'Na⁺'; $('.cl-lb').textContent = 'Cl⁻'; msg(fmt('Na trở thành ion **Na^+** (giống Ne), Cl trở thành ion **Cl^-** (giống Ar).', true)); }],
    [5400, () => { $('.na-g').style.transform = 'translateX(16px)'; $('.cl-g').style.transform = 'translateX(-16px)'; $('.e-move').style.transform = 'translate(111px, 0px)'; $('.attract').style.opacity = 1; msg('Hai ion <b>trái dấu hút nhau</b> → liên kết ion, tạo thành NaCl.'); }],
  ]);
}

function runCovalent(host) {
  const $ = (q) => host.querySelector(q);
  const msg = (t) => ($('.anim-step').innerHTML = t);
  timeline(host, [
    [0, () => { $('.h1').style.transform = ''; $('.h2').style.transform = ''; host.querySelectorAll('.eh').forEach((e) => (e.style.transform = '')); $('.pair-lb').style.opacity = 0; msg('Mỗi nguyên tử H có <b>1</b> electron.'); }],
    [1700, () => { $('.h1').style.transform = 'translateX(50px)'; $('.h2').style.transform = 'translateX(-50px)'; msg('Hai nguyên tử tiến lại gần, lớp electron <b>xen phủ</b> nhau…'); }],
    [3300, () => { host.querySelectorAll('.eh').forEach((e, i) => (e.style.transform = `translate(${i ? 12 : -12}px, ${i ? 8 : -8}px)`)); $('.pair-lb').style.opacity = 1; msg('Mỗi H góp 1 electron → <b>1 cặp electron dùng chung</b>. Cả hai đều giống He!'); }],
  ]);
}

export function renderVisual(v, host) {
  if (!v || !V[v.type]) return '';
  return V[v.type](v, host);
}
export const VISUAL_TYPES = Object.keys(V);
