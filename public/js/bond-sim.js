// bond-sim.js — Mô phỏng liên kết hóa học kéo-thả (chuyển từ mã nguồn Bảng tuần hoàn 20 nguyên tố của giáo viên).
// Dữ liệu mẫu giữ nguyên; phần vẽ đổi sang màu Góc Phân Tử, thêm điều khiển bàn phím và đọc bằng giọng Puppy.

export const BOND_EXAMPLES = {
            covalent: [
                {
                    id: "H2",
                    formula: "H₂",
                    label: "H₂ (Hydrogen)",
                    stableTitle: "Stable Hydrogen Gas (H₂) - Phân tử H₂ bền vững",
                    explain: "Mỗi nguyên tử Hydrogen (+1) có 1 electron lớp ngoài cùng. Khi tiến lại gần nhau, 2 nguyên tử góp chung 1 cặp electron để cả hai cùng đạt cấu hình bền vững (2e) giống khí hiếm Helium.",
                    atoms: [
                        {
                            id: "h_left", symbol: "H", z: 1, x: 310, y: 180, fixed: true,
                            innerShells: [], outerRadius: 56,
                            lonePairs: [],
                            slots: [{ id: "s1", angle: 0, pairedWith: null }]
                        },
                        {
                            id: "h_right", symbol: "H", z: 1, x: 560, y: 180, fixed: false,
                            targetSlot: "s1", snapDist: 145, bondCenterDist: 92,
                            innerShells: [], outerRadius: 56,
                            lonePairs: [],
                            unpairedAngle: 180
                        }
                    ]
                },
                {
                    id: "H2O",
                    formula: "H₂O",
                    label: "H₂O (Nước)",
                    stableTitle: "Stable Water Molecule (H₂O) - Phân tử Nước bền vững",
                    explain: "Nguyên tử Oxygen (+8) có 6 electron lớp ngoài cùng (cần thêm 2e để đủ 8e). Khi kéo 2 nguyên tử Hydrogen (+1) lại gần phía trái và phải, chúng tạo thành 2 cặp electron dùng chung giúp phân tử H₂O bền vững.",
                    atoms: [
                        {
                            id: "o_center", symbol: "O", z: 8, x: 430, y: 180, fixed: true,
                            innerShells: [{ r: 44, angles: [90, 270] }],
                            outerRadius: 88,
                            lonePairs: [90, 270], // Top & Bottom lone pairs
                            slots: [
                                { id: "s_left", angle: 180, pairedWith: null },
                                { id: "s_right", angle: 0, pairedWith: null }
                            ]
                        },
                        {
                            id: "h1", symbol: "H", z: 1, x: 165, y: 120, fixed: false,
                            targetSlot: "s_left", snapDist: 165, bondCenterDist: 120,
                            innerShells: [], outerRadius: 52, lonePairs: [], unpairedAngle: 0
                        },
                        {
                            id: "h2", symbol: "H", z: 1, x: 695, y: 230, fixed: false,
                            targetSlot: "s_right", snapDist: 165, bondCenterDist: 120,
                            innerShells: [], outerRadius: 52, lonePairs: [], unpairedAngle: 180
                        }
                    ]
                },
                {
                    id: "NH3",
                    formula: "NH₃",
                    label: "NH₃ (Ammonia)",
                    stableTitle: "Stable Ammonia Molecule (NH₃) - Phân tử Ammonia bền vững",
                    explain: "Nguyên tử Nitrogen (+7) có 5 electron ở lớp ngoài cùng. Khi kéo 3 nguyên tử Hydrogen (+1) lại gần 3 electron độc thân của Nitrogen, chúng bắt cặp tạo thành 3 cặp electron dùng chung (đủ 8e bền vững).",
                    atoms: [
                        {
                            id: "n_center", symbol: "N", z: 7, x: 430, y: 175, fixed: true,
                            innerShells: [{ r: 44, angles: [90, 270] }],
                            outerRadius: 88,
                            lonePairs: [270], // Top lone pair (in SVG 270 deg is top)
                            slots: [
                                { id: "s_left", angle: 180, pairedWith: null },
                                { id: "s_bottom", angle: 90, pairedWith: null },
                                { id: "s_right", angle: 0, pairedWith: null }
                            ]
                        },
                        {
                            id: "h1", symbol: "H", z: 1, x: 170, y: 105, fixed: false,
                            targetSlot: "s_left", snapDist: 170, bondCenterDist: 120,
                            innerShells: [], outerRadius: 52, lonePairs: [], unpairedAngle: 0
                        },
                        {
                            id: "h2", symbol: "H", z: 1, x: 190, y: 265, fixed: false,
                            targetSlot: "s_bottom", snapDist: 170, bondCenterDist: 120,
                            innerShells: [], outerRadius: 52, lonePairs: [], unpairedAngle: 270
                        },
                        {
                            id: "h3", symbol: "H", z: 1, x: 695, y: 195, fixed: false,
                            targetSlot: "s_right", snapDist: 170, bondCenterDist: 120,
                            innerShells: [], outerRadius: 52, lonePairs: [], unpairedAngle: 180
                        }
                    ]
                },
                {
                    id: "CH4",
                    formula: "CH₄",
                    label: "CH₄ (Methane)",
                    stableTitle: "Stable Methane Molecule (CH₄) - Phân tử Methane bền vững",
                    explain: "Nguyên tử Carbon (+6) có 4 electron lớp ngoài cùng. Khi kéo 4 nguyên tử Hydrogen (+1) lại gần 4 phía của Carbon, chúng bắt cặp tạo thành 4 cặp electron dùng chung bền vững.",
                    atoms: [
                        {
                            id: "c_center", symbol: "C", z: 6, x: 430, y: 180, fixed: true,
                            innerShells: [{ r: 40, angles: [90, 270] }],
                            outerRadius: 82,
                            lonePairs: [],
                            slots: [
                                { id: "s_left", angle: 180, pairedWith: null },
                                { id: "s_top", angle: 270, pairedWith: null },
                                { id: "s_right", angle: 0, pairedWith: null },
                                { id: "s_bottom", angle: 90, pairedWith: null }
                            ]
                        },
                        {
                            id: "h1", symbol: "H", z: 1, x: 165, y: 95, fixed: false,
                            targetSlot: "s_left", snapDist: 175, bondCenterDist: 114,
                            innerShells: [], outerRadius: 48, lonePairs: [], unpairedAngle: 0
                        },
                        {
                            id: "h2", symbol: "H", z: 1, x: 165, y: 265, fixed: false,
                            targetSlot: "s_bottom", snapDist: 175, bondCenterDist: 114,
                            innerShells: [], outerRadius: 48, lonePairs: [], unpairedAngle: 270
                        },
                        {
                            id: "h3", symbol: "H", z: 1, x: 695, y: 95, fixed: false,
                            targetSlot: "s_top", snapDist: 175, bondCenterDist: 114,
                            innerShells: [], outerRadius: 48, lonePairs: [], unpairedAngle: 90
                        },
                        {
                            id: "h4", symbol: "H", z: 1, x: 695, y: 265, fixed: false,
                            targetSlot: "s_right", snapDist: 175, bondCenterDist: 114,
                            innerShells: [], outerRadius: 48, lonePairs: [], unpairedAngle: 180
                        }
                    ]
                }
            ],
            ionic: [
                {
                    id: "NaCl",
                    formula: "NaCl",
                    label: "NaCl (Sodium Chloride - Muối ăn)",
                    stableTitle: "Stable Ionic Compound (Na⁺Cl⁻) - Hợp chất Ion Muối ăn bền vững",
                    explain: "Khi kéo nguyên tử Sodium (+11, có 1e lớp ngoài cùng) lại gần Chlorine (+17, có 7e lớp ngoài cùng), Sodium nhường 1e cho Chlorine để tạo thành ion dương Na⁺ và ion âm Cl⁻. Hai ion trái dấu hút chặt lấy nhau tạo liên kết ion!",
                    metal: {
                        symbol: "Na", z: 11, x: 230, y: 180,
                        shellsBefore: [
                            { r: 34, count: 2 },
                            { r: 62, count: 8 },
                            { r: 90, count: 1 }
                        ],
                        shellsAfter: [
                            { r: 34, count: 2 },
                            { r: 62, count: 8 }
                        ],
                        chargeLabel: "Na⁺"
                    },
                    nonmetal: {
                        symbol: "Cl", z: 17, x: 630, y: 180,
                        shellsBefore: [
                            { r: 34, count: 2 },
                            { r: 62, count: 8 },
                            { r: 92, count: 7 }
                        ],
                        shellsAfter: [
                            { r: 34, count: 2 },
                            { r: 62, count: 8 },
                            { r: 92, count: 8 }
                        ],
                        chargeLabel: "Cl⁻"
                    },
                    transferred: false,
                    transferAnimating: false,
                    flyingElectronPos: null
                },
                {
                    id: "MgO",
                    formula: "MgO",
                    label: "MgO (Magnesium Oxide)",
                    stableTitle: "Stable Ionic Compound (Mg²⁺O²⁻) - Hợp chất Ion Magnesium Oxide bền vững",
                    explain: "Khi kéo nguyên tử Magnesium (+12, có 2e lớp ngoài cùng) lại gần Oxygen (+8, có 6e lớp ngoài cùng), Magnesium nhường cả 2 electron lớp ngoài cùng cho Oxygen để tạo thành ion Mg²⁺ và O²⁻ hút nhau bền vững!",
                    metal: {
                        symbol: "Mg", z: 12, x: 230, y: 180,
                        shellsBefore: [
                            { r: 34, count: 2 },
                            { r: 62, count: 8 },
                            { r: 90, count: 2 }
                        ],
                        shellsAfter: [
                            { r: 34, count: 2 },
                            { r: 62, count: 8 }
                        ],
                        chargeLabel: "Mg²⁺"
                    },
                    nonmetal: {
                        symbol: "O", z: 8, x: 630, y: 180,
                        shellsBefore: [
                            { r: 42, count: 2 },
                            { r: 78, count: 6 }
                        ],
                        shellsAfter: [
                            { r: 42, count: 2 },
                            { r: 78, count: 8 }
                        ],
                        chargeLabel: "O²⁻"
                    },
                    transferred: false,
                    transferAnimating: false,
                    flyingElectronPos: null
                },
                {
                    id: "LiF",
                    formula: "LiF",
                    label: "LiF (Lithium Fluoride)",
                    stableTitle: "Stable Ionic Compound (Li⁺F⁻) - Hợp chất Ion Lithium Fluoride bền vững",
                    explain: "Khi kéo nguyên tử Lithium (+3, có 1e lớp ngoài cùng) lại gần Fluorine (+9, có 7e lớp ngoài cùng), Lithium nhường 1e lớp ngoài cho Fluorine để tạo thành hai ion trái dấu Li⁺ và F⁻ hút nhau tạo liên kết ion.",
                    metal: {
                        symbol: "Li", z: 3, x: 230, y: 180,
                        shellsBefore: [
                            { r: 42, count: 2 },
                            { r: 76, count: 1 }
                        ],
                        shellsAfter: [
                            { r: 42, count: 2 }
                        ],
                        chargeLabel: "Li⁺"
                    },
                    nonmetal: {
                        symbol: "F", z: 9, x: 630, y: 180,
                        shellsBefore: [
                            { r: 42, count: 2 },
                            { r: 78, count: 7 }
                        ],
                        shellsAfter: [
                            { r: 42, count: 2 },
                            { r: 78, count: 8 }
                        ],
                        chargeLabel: "F⁻"
                    },
                    transferred: false,
                    transferAnimating: false,
                    flyingElectronPos: null
                }
            ]
        };

        
import { chime } from './chime.js';
import * as Voice from './voice.js';

const C = { nuc: '#0F4E9C', nucRing: '#BFE0FB', shell: '#8792A6', inner: '#6B7A92', e: '#1769C8', pair: '#FF8A5B', pairBg: '#FFEDE4', metal: '#E0663A', metalSoft: '#FFEDE4', non: '#1769C8', nonSoft: '#E4F0FD', ink: '#1D2433', ink2: '#55607A', sun: '#FFC93C' };
const FORMULA_SPOKEN = { H2: 'H two', H2O: 'H two O', NH3: 'N H three', CH4: 'C H four', NaCl: 'sodium chloride', MgO: 'magnesium oxide', LiF: 'lithium fluoride' };

export function mountBondSim(host) {
  let type = 'covalent', index = 2, st = null, drag = null, off = { x: 0, y: 0 }, downPos = null, moved = 0, timer = null;
  host.innerHTML = `
    <div class="bs-top"><div class="seg" id="bsType"><button data-t="covalent">Liên kết cộng hóa trị</button><button data-t="ionic">Liên kết ion</button></div>
      <div class="row"><button class="btn sm" id="bsAuto">✨ Tự động ghép</button><button class="btn sm" id="bsReset">↻ Làm lại</button></div></div>
    <p class="tiny" id="bsGuide"></p>
    <div class="bs-mols" id="bsMols"></div>
    <p class="bs-status" id="bsStatus" role="status"></p>
    <div class="bs-stage"><svg id="bsSvg" viewBox="0 0 860 360" role="application" aria-label="Khung mô phỏng: kéo các nguyên tử lại gần nhau"></svg></div>
    <div class="bs-explain"><div><b>Giải thích cơ chế liên kết</b><p id="bsExplain"></p></div><div class="bs-formula"><small>Công thức</small><b id="bsFormula"></b></div></div>`;
  const $ = (q) => host.querySelector(q);
  const svg = $('#bsSvg');

  const setType = (t) => {
    type = t; index = t === 'covalent' ? 2 : 0;
    host.querySelectorAll('#bsType button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    $('#bsGuide').textContent = t === 'covalent'
      ? 'Kéo (hoặc chạm vào) các nguyên tử H xung quanh lại gần nguyên tử trung tâm để bắt cặp electron dùng chung.'
      : 'Kéo (hoặc chạm vào) nguyên tử kim loại và phi kim lại gần nhau để quan sát nhường – nhận electron, tạo ion trái dấu.';
    load(index);
  };
  const mols = () => {
    $('#bsMols').innerHTML = BOND_EXAMPLES[type].map((m, i) => `<button class="${i === index ? 'on' : ''}" data-i="${i}">${m.label}</button>`).join('');
    host.querySelectorAll('#bsMols button').forEach((b) => (b.onclick = () => load(+b.dataset.i)));
  };
  const fitMobile = () => {
    const mobile = host.clientWidth < 560;
    svg.setAttribute('viewBox', mobile ? '130 15 600 330' : '0 0 860 360');
    if (!mobile || !st) return;
    if (type === 'covalent') {
      const P = { H2: [[340], [520]], H2O: [null, [215, 110], [645, 240]], NH3: [null, [215, 95], [225, 265], [645, 185]], CH4: [null, [215, 90], [215, 270], [645, 90], [645, 270]] }[st.id];
      P?.forEach((p, i) => { if (!p) return; st.atoms[i].x = p[0]; if (p[1] != null) st.atoms[i].y = p[1]; });
    } else if (!st.transferred) { st.metal.x = 265; st.nonmetal.x = 595; }
  };
  const load = (i) => {
    clearInterval(timer);
    index = i; mols();
    st = JSON.parse(JSON.stringify(BOND_EXAMPLES[type][i]));
    fitMobile();
    $('#bsExplain').textContent = st.explain;
    $('#bsFormula').textContent = st.formula;
    status(false); draw();
  };
  const status = (ok) => {
    const b = $('#bsStatus');
    b.classList.toggle('ok', ok);
    b.textContent = ok ? `✅ ${st.stableTitle}` : 'Chưa bền vững – hãy kéo các nguyên tử lại gần nhau';
  };
  const done = () => { status(true); chime(8); Voice.speak(`${FORMULA_SPOKEN[st.id] || st.id}.`, { lang: 'en' }); };

  // ---------- vẽ ----------
  const dot = (x, y, r, fill, extra = '') => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" ${extra}/>`;
  function drawCovalent() {
    let h = '';
    const center = st.atoms[0];
    st.atoms.forEach((a) => {
      h += `<g class="${a.fixed ? '' : 'bs-drag'}">`;
      if (!a.fixed) h += `<circle cx="${a.x}" cy="${a.y}" r="${a.outerRadius + 28}" fill="#fff" fill-opacity=".001"/>`;
      h += `<circle cx="${a.x}" cy="${a.y}" r="${a.outerRadius}" fill="#fff" fill-opacity=".55" stroke="${C.shell}" stroke-width="2" stroke-dasharray="5 4"/>`;
      (a.innerShells || []).forEach((sh) => {
        h += `<circle cx="${a.x}" cy="${a.y}" r="${sh.r}" fill="none" stroke="${C.shell}" stroke-width="1.4"/>`;
        sh.angles.forEach((d) => { const r = (d * Math.PI) / 180; h += dot(a.x + sh.r * Math.cos(r), a.y + sh.r * Math.sin(r), 6.5, C.inner); });
      });
      (a.lonePairs || []).forEach((d) => [d - 7, d + 7].forEach((dd) => { const r = (dd * Math.PI) / 180; h += dot(a.x + a.outerRadius * Math.cos(r), a.y + a.outerRadius * Math.sin(r), 7, C.e); }));
      const nr = a.z === 1 ? 20 : 23;
      h += `<circle cx="${a.x}" cy="${a.y}" r="${nr}" fill="${C.nuc}" stroke="${C.nucRing}" stroke-width="3"/><text x="${a.x}" y="${a.y + 5}" text-anchor="middle" class="bs-nuc">+${a.z}</text><text x="${a.x}" y="${a.y - nr - 7}" text-anchor="middle" class="bs-sym">${a.symbol}</text></g>`;
    });
    center.slots.forEach((slot) => {
      const rad = (slot.angle * Math.PI) / 180;
      if (slot.pairedWith) {
        const p = st.atoms.find((a) => a.id === slot.pairedWith);
        const mx = (center.x + p.x) / 2 + (center.outerRadius - p.outerRadius) * 0.35 * Math.cos(rad);
        const my = (center.y + p.y) / 2 + (center.outerRadius - p.outerRadius) * 0.35 * Math.sin(rad);
        const px = -Math.sin(rad) * 8, py = Math.cos(rad) * 8;
        h += `<ellipse cx="${mx}" cy="${my}" rx="${Math.abs(px) + 11}" ry="${Math.abs(py) + 11}" fill="${C.pairBg}" stroke="${C.pair}" stroke-width="1.5" stroke-dasharray="3 2"/>`;
        h += dot(mx + px, my + py, 7, C.pair) + dot(mx - px, my - py, 7, C.pair);
      } else h += dot(center.x + center.outerRadius * Math.cos(rad), center.y + center.outerRadius * Math.sin(rad), 7, C.e);
    });
    st.atoms.slice(1).forEach((a) => {
      if (center.slots.some((s) => s.pairedWith === a.id)) return;
      const ang = Math.atan2(center.y - a.y, center.x - a.x);
      h += dot(a.x + a.outerRadius * Math.cos(ang), a.y + a.outerRadius * Math.sin(ang), 7, C.e);
    });
    svg.innerHTML = h;
  }
  function drawIonic() {
    let h = '';
    const { metal, nonmetal, transferred } = st;
    if (transferred) {
      const mx = (metal.x + nonmetal.x) / 2, my = (metal.y + nonmetal.y) / 2;
      h += `<ellipse cx="${mx}" cy="${my}" rx="195" ry="122" fill="${C.sun}" fill-opacity=".14" stroke="${C.sun}" stroke-width="2" stroke-dasharray="6 4"/><text x="${mx}" y="${my - 140}" text-anchor="middle" class="bs-note">⚡ Lực hút giữa 2 ion trái dấu (${metal.chargeLabel} và ${nonmetal.chargeLabel})</text>`;
    }
    const atom = (a, role) => {
      const sh = transferred ? a.shellsAfter : a.shellsBefore;
      const col = role === 'metal' ? C.metal : C.non;
      h += `<g class="bs-drag">`;
      sh.forEach((s, si) => {
        h += `<circle cx="${a.x}" cy="${a.y}" r="${s.r}" fill="#fff" fill-opacity=".35" stroke="${col}" stroke-width="1.8" stroke-dasharray="${si === sh.length - 1 ? '0' : '4 4'}"/>`;
        for (let i = 0; i < s.count; i++) {
          const r = (2 * Math.PI * i) / s.count - Math.PI / 2;
          const fresh = transferred && role === 'nonmetal' && si === sh.length - 1 && i >= s.count - (a.z === 8 ? 2 : 1);
          h += dot(a.x + s.r * Math.cos(r), a.y + s.r * Math.sin(r), 6.5, fresh ? C.pair : si === sh.length - 1 ? col : C.inner, 'stroke="#fff" stroke-width="1"');
        }
      });
      h += `<circle cx="${a.x}" cy="${a.y}" r="23" fill="${col}" stroke="#fff" stroke-width="2"/><text x="${a.x}" y="${a.y + 5}" text-anchor="middle" class="bs-nuc">+${a.z}</text>`;
      const top = a.y - sh.at(-1).r - 14;
      h += transferred
        ? `<rect x="${a.x - 30}" y="${top - 17}" width="60" height="25" rx="9" fill="${role === 'metal' ? C.metalSoft : C.nonSoft}" stroke="${col}" stroke-width="1.5"/><text x="${a.x}" y="${top + 1}" text-anchor="middle" class="bs-ion" fill="${col}">${a.chargeLabel}</text>`
        : `<text x="${a.x}" y="${top}" text-anchor="middle" class="bs-sym">Nguyên tử ${a.symbol}</text>`;
      h += `</g>`;
    };
    atom(metal, 'metal'); atom(nonmetal, 'nonmetal');
    if (st.fly) h += `${dot(st.fly.x, st.fly.y, 9, C.pair, `stroke="${C.sun}" stroke-width="3"`)}<text x="${st.fly.x}" y="${st.fly.y - 15}" text-anchor="middle" class="bs-note">e⁻ nhường sang ${nonmetal.symbol}</text>`;
    svg.innerHTML = h;
  }
  const draw = () => (type === 'covalent' ? drawCovalent() : drawIonic());

  // ---------- tương tác ----------
  const pt = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const pairInto = (a, slot) => {
    const c = st.atoms[0], r = (slot.angle * Math.PI) / 180;
    a.x = c.x + a.bondCenterDist * Math.cos(r); a.y = c.y + a.bondCenterDist * Math.sin(r);
    slot.pairedWith = a.id; chime(c.z);
    if (c.slots.every((s) => s.pairedWith)) done(); else status(false);
  };
  const snap = (a) => {
    const c = st.atoms[0];
    for (const slot of c.slots) {
      if (slot.pairedWith && slot.pairedWith !== a.id) continue;
      const r = (slot.angle * Math.PI) / 180;
      if (Math.hypot(a.x - (c.x + a.bondCenterDist * Math.cos(r)), a.y - (c.y + a.bondCenterDist * Math.sin(r))) < 65) { pairInto(a, slot); drag = null; return; }
    }
  };
  const transfer = () => {
    if (st.transferring) return;
    st.transferring = true;
    const { metal, nonmetal } = st;
    const sx = metal.x + 75, sy = metal.y;
    let step = 0;
    timer = setInterval(() => {
      const pr = ++step / 22;
      st.fly = { x: sx + (nonmetal.x - 80 - sx) * pr, y: sy - Math.sin(pr * Math.PI) * 45 };
      draw();
      if (step >= 22) {
        clearInterval(timer);
        st.fly = null; st.transferred = true; st.transferring = false;
        metal.x = 348; metal.y = 180; nonmetal.x = 512; nonmetal.y = 180;
        done(); draw();
      }
    }, 25);
  };
  svg.addEventListener('pointerdown', (e) => {
    if (!st) return;
    const p = pt(e); downPos = p; moved = 0;
    if (type === 'covalent') {
      let best = null, bd = Infinity;
      for (const a of st.atoms.slice(1)) { const d = Math.hypot(p.x - a.x, p.y - a.y); if (d <= a.outerRadius + 40 && d < bd) { bd = d; best = a; } }
      if (!best) return;
      e.preventDefault();
      drag = best; off = { x: p.x - best.x, y: p.y - best.y };
      st.atoms[0].slots.forEach((s) => { if (s.pairedWith === best.id) s.pairedWith = null; });
      status(false);
    } else {
      if (st.transferring) return;
      const m = Math.hypot(p.x - st.metal.x, p.y - st.metal.y), n = Math.hypot(p.x - st.nonmetal.x, p.y - st.nonmetal.y);
      drag = m <= 120 ? st.metal : n <= 120 ? st.nonmetal : null;
      if (!drag) return;
      e.preventDefault();
      off = { x: p.x - drag.x, y: p.y - drag.y };
    }
    try { svg.setPointerCapture(e.pointerId); } catch {}
    draw();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    e.preventDefault();
    const p = pt(e);
    if (downPos) moved = Math.hypot(p.x - downPos.x, p.y - downPos.y);
    drag.x = Math.max(70, Math.min(790, p.x - off.x));
    drag.y = Math.max(60, Math.min(300, p.y - off.y));
    if (type === 'covalent') snap(drag);
    else if (!st.transferred && Math.hypot(st.metal.x - st.nonmetal.x, st.metal.y - st.nonmetal.y) <= 240) { drag = null; transfer(); }
    draw();
  });
  const end = () => {
    if (drag && moved < 12) { // chạm nhẹ (điện thoại) → tự ghép vào chỗ trống
      if (type === 'covalent') { const slot = st.atoms[0].slots.find((s) => !s.pairedWith); if (slot) pairInto(drag, slot); }
      else if (!st.transferred) { st.metal.x = 315; st.nonmetal.x = 535; transfer(); }
      draw();
    }
    drag = null; downPos = null;
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);

  $('#bsType').onclick = (e) => { const b = e.target.closest('button'); if (b) setType(b.dataset.t); };
  $('#bsReset').onclick = () => load(index);
  $('#bsAuto').onclick = () => {
    if (type === 'covalent') { const c = st.atoms[0]; c.slots.forEach((s, i) => { const a = st.atoms[i + 1]; if (a && !s.pairedWith) pairInto(a, s); }); draw(); }
    else { if (st.transferred || st.transferring) load(index); st.metal.x = 315; st.nonmetal.x = 535; draw(); transfer(); }
  };
  setType('covalent');
  return { show: (t) => setType(t || type), stop: () => clearInterval(timer) };
}
