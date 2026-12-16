// bond-sim.js — Mô phỏng liên kết hóa học kéo-thả (chuyển từ mã nguồn Bảng tuần hoàn 20 nguyên tố của giáo viên).
// Dữ liệu mẫu giữ nguyên; phần vẽ đổi sang màu Học Bàn, thêm điều khiển bàn phím và đọc bằng giọng Puppy.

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
import * as Sound from './sound.js';

// Màu đúng như bản gốc: hạt nhân đỏ, electron xanh, cặp e dùng chung trong viền xanh nhạt; ion: kim loại đỏ hồng, phi kim xanh
const C = { nuc: '#ef4444', nucRing: '#fecaca', outer: '#334155', inner: '#64748b', eIn: '#2563eb', ePair: '#1d4ed8', eFree: '#3b82f6', pairBg: '#bae6fd', pairLine: '#0284c7',
  metal: '#e11d48', metalE: '#f43f5e', non: '#0284c7', nonE: '#2563eb', got: '#e11d48', metalSoft: '#ffe4e6', metalInk: '#be123c', nonSoft: '#e0f2fe', nonInk: '#0369a1',
  aura: '#fef08a', auraLine: '#f59e0b', auraInk: '#d97706', label: '#475569', label2: '#334155' };
const GUIDE = {
  covalent: 'Kéo (hoặc chạm vào) các nguyên tử xung quanh lại gần nguyên tử trung tâm để bắt cặp electron dùng chung.',
  ionic: 'Kéo (hoặc chạm vào) nguyên tử kim loại và phi kim lại gần nhau để nhường - nhận electron tạo ion trái dấu.',
};

export function mountBondSim(host, { IC = {} } = {}) {
  let type = 'covalent', index = 2, st = null, drag = null, off = { x: 0, y: 0 }, downPos = null, moved = 0, timer = null;
  host.innerHTML = `<div class="bs">
    <div class="bs-tabs" id="bsType"><button type="button" data-t="covalent"><span aria-hidden="true">🔗</span><span>Liên kết cộng hóa trị</span></button><button type="button" data-t="ionic"><span aria-hidden="true">🧲</span><span>Liên kết ion</span></button></div>
    <div class="bs-guide"><span class="bs-badge" id="bsBadge"></span><span class="g" id="bsGuide"></span>
      <div class="acts"><button type="button" class="b-blue" id="bsAuto"><span aria-hidden="true">🪄</span> Tự động ghép</button><button type="button" class="b-gray" id="bsReset"><span aria-hidden="true">↺</span> Làm lại</button></div></div>
    <div class="bs-stage"><div class="bs-status-wrap"><span class="bs-status" id="bsStatus" role="status"></span></div>
      <svg id="bsSvg" viewBox="0 0 860 360" role="application" aria-label="Khung mô phỏng: kéo các nguyên tử lại gần nhau"></svg>
      <div class="bs-foot"><div class="bs-mols" id="bsMols"></div><span class="hint">${IC.hand || '👆'} Kéo thả hoặc chạm vào nguyên tử để tạo liên kết</span></div></div>
    <div class="bs-explain"><div><b>${IC.info || 'ⓘ'} <span>Giải thích cơ chế liên kết:</span></b><p id="bsExplain"></p></div><div class="bs-formula"><small>Công thức phân tử</small><b id="bsFormula"></b></div></div></div>`;
  const $ = (q) => host.querySelector(q);
  const svg = $('#bsSvg');

  const setType = (t) => {
    type = t; index = t === 'covalent' ? 2 : 0; // như bản gốc: mở đầu bằng NH₃ và NaCl
    host.querySelectorAll('#bsType button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    const badge = $('#bsBadge'); badge.textContent = t === 'covalent' ? 'Liên kết cộng hóa trị' : 'Liên kết ion'; badge.dataset.t = t;
    $('#bsGuide').textContent = GUIDE[t];
    load(index);
  };
  const mols = () => {
    $('#bsMols').innerHTML = BOND_EXAMPLES[type].map((m, i) => `<button type="button" class="${i === index ? 'on' : ''}" data-i="${i}"><i></i><span>${m.label}</span></button>`).join('');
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
    b.textContent = ok ? st.stableTitle : 'Unstable (Chưa bền vững - Hãy kéo các nguyên tử lại gần nhau)';
  };
  const done = (z) => { status(true); chime(z); setTimeout(() => Sound.play('success'), 160); };

  // ---------- vẽ (giống hệt bản gốc) ----------
  const dot = (x, y, r, fill, extra = '') => `<circle cx="${(+x).toFixed(1)}" cy="${(+y).toFixed(1)}" r="${r}" fill="${fill}" ${extra}/>`;
  function drawCovalent() {
    let h = '';
    const center = st.atoms[0];
    st.atoms.forEach((a) => {
      h += `<g class="${a.fixed ? '' : 'bs-drag'}">`;
      if (!a.fixed) h += `<circle cx="${a.x}" cy="${a.y}" r="${a.outerRadius + 28}" fill="#ffffff" fill-opacity="0.001"/>`;
      h += `<circle cx="${a.x}" cy="${a.y}" r="${a.outerRadius}" fill="#ffffff" fill-opacity="0.05" stroke="${C.outer}" stroke-width="2"/>`;
      (a.innerShells || []).forEach((sh) => {
        h += `<circle cx="${a.x}" cy="${a.y}" r="${sh.r}" fill="none" stroke="${C.inner}" stroke-width="1.5"/>`;
        sh.angles.forEach((d) => { const r = (d * Math.PI) / 180; h += dot(a.x + sh.r * Math.cos(r), a.y + sh.r * Math.sin(r), 6.5, C.eIn); });
      });
      (a.lonePairs || []).forEach((d) => [d - 7, d + 7].forEach((dd) => { const r = (dd * Math.PI) / 180; h += dot(a.x + a.outerRadius * Math.cos(r), a.y + a.outerRadius * Math.sin(r), 7, C.ePair); }));
      const nr = a.z === 1 ? 20 : 23;
      h += `<circle cx="${a.x}" cy="${a.y}" r="${nr}" fill="${C.nuc}" stroke="${C.nucRing}" stroke-width="2"/><text x="${a.x}" y="${a.y + 5}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="900">+${a.z}</text><text x="${a.x}" y="${a.y - nr - 6}" text-anchor="middle" fill="${C.label}" font-size="12" font-weight="800">${a.symbol}</text></g>`;
    });
    center.slots.forEach((slot) => {
      const rad = (slot.angle * Math.PI) / 180;
      if (slot.pairedWith) {
        const p = st.atoms.find((a) => a.id === slot.pairedWith);
        const mx = (center.x + p.x) / 2 + (center.outerRadius - p.outerRadius) * 0.35 * Math.cos(rad);
        const my = (center.y + p.y) / 2 + (center.outerRadius - p.outerRadius) * 0.35 * Math.sin(rad);
        const px = -Math.sin(rad) * 8, py = Math.cos(rad) * 8;
        h += `<ellipse cx="${mx}" cy="${my}" rx="${Math.abs(px) + 10}" ry="${Math.abs(py) + 10}" fill="${C.pairBg}" fill-opacity="0.55" stroke="${C.pairLine}" stroke-width="1.4" stroke-dasharray="3 2"/>`;
        h += dot(mx + px, my + py, 7, C.ePair) + dot(mx - px, my - py, 7, C.ePair);
      } else h += dot(center.x + center.outerRadius * Math.cos(rad), center.y + center.outerRadius * Math.sin(rad), 7, C.eFree);
    });
    st.atoms.slice(1).forEach((a) => {
      if (center.slots.some((s) => s.pairedWith === a.id)) return;
      const ang = Math.atan2(center.y - a.y, center.x - a.x);
      h += dot(a.x + a.outerRadius * Math.cos(ang), a.y + a.outerRadius * Math.sin(ang), 7, C.eFree);
    });
    svg.innerHTML = h;
  }
  function drawIonic() {
    let h = '';
    const { metal, nonmetal, transferred } = st;
    if (transferred) {
      const mx = (metal.x + nonmetal.x) / 2, my = (metal.y + nonmetal.y) / 2;
      h += `<ellipse cx="${mx}" cy="${my}" rx="195" ry="122" fill="${C.aura}" fill-opacity="0.2" stroke="${C.auraLine}" stroke-width="2" stroke-dasharray="6 4"/><text x="${mx}" y="${my + 142}" text-anchor="middle" fill="${C.auraInk}" font-size="12" font-weight="800">⚡ Lực hút tĩnh điện giữa 2 ion trái dấu (${metal.chargeLabel} và ${nonmetal.chargeLabel})</text>`;
    }
    const atom = (a, role) => {
      const sh = transferred ? a.shellsAfter : a.shellsBefore;
      const ring = role === 'metal' ? C.metal : C.non;
      h += `<g class="bs-drag">`;
      sh.forEach((s, si) => {
        h += `<circle cx="${a.x}" cy="${a.y}" r="${s.r}" fill="#ffffff" fill-opacity="0.01" stroke="${ring}" stroke-width="1.8"/>`;
        for (let i = 0; i < s.count; i++) {
          const r = (2 * Math.PI * i) / s.count - Math.PI / 2;
          const got = transferred && role === 'nonmetal' && si === sh.length - 1 && i >= s.count - (a.z === 8 ? 2 : 1);
          h += dot(a.x + s.r * Math.cos(r), a.y + s.r * Math.sin(r), 6.5, got ? C.got : role === 'metal' ? C.metalE : C.nonE, 'stroke="#ffffff" stroke-width="1"');
        }
      });
      h += `<circle cx="${a.x}" cy="${a.y}" r="23" fill="${ring}" stroke="#ffffff" stroke-width="2"/><text x="${a.x}" y="${a.y + 5}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="900">+${a.z}</text>`;
      const top = a.y - sh.at(-1).r - 14;
      h += transferred
        ? `<rect x="${a.x - 28}" y="${top - 16}" width="56" height="24" rx="8" fill="${role === 'metal' ? C.metalSoft : C.nonSoft}" stroke="${role === 'metal' ? C.metalInk : C.nonInk}" stroke-width="1.5"/><text x="${a.x}" y="${top}" text-anchor="middle" fill="${role === 'metal' ? C.metalInk : C.nonInk}" font-size="14" font-weight="900">${a.chargeLabel}</text>`
        : `<text x="${a.x}" y="${top}" text-anchor="middle" fill="${C.label2}" font-size="13" font-weight="800">Nguyên tử ${a.symbol}</text>`;
      h += `</g>`;
    };
    atom(metal, 'metal'); atom(nonmetal, 'nonmetal');
    if (st.fly) h += `${dot(st.fly.x, st.fly.y, 9, C.metalE, `stroke="${C.aura}" stroke-width="3"`)}<text x="${st.fly.x}" y="${st.fly.y - 14}" text-anchor="middle" fill="${C.metal}" font-size="12" font-weight="900">e⁻ nhường sang ${nonmetal.symbol}</text>`;
    svg.innerHTML = h;
  }
  const draw = () => (type === 'covalent' ? drawCovalent() : drawIonic());

  // ---------- tương tác ----------
  const pt = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const pairInto = (a, slot) => {
    const c = st.atoms[0], r = (slot.angle * Math.PI) / 180;
    a.x = c.x + a.bondCenterDist * Math.cos(r); a.y = c.y + a.bondCenterDist * Math.sin(r);
    slot.pairedWith = a.id; chime(c.z);
    if (c.slots.every((s) => s.pairedWith)) done(c.z); else status(false);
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
    Sound.play('whoosh');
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
        done(metal.z); draw();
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
      Sound.play('pick');
      st.atoms[0].slots.forEach((s) => { if (s.pairedWith === best.id) s.pairedWith = null; });
      status(false);
    } else {
      if (st.transferring) return;
      const m = Math.hypot(p.x - st.metal.x, p.y - st.metal.y), n = Math.hypot(p.x - st.nonmetal.x, p.y - st.nonmetal.y);
      drag = m <= 120 ? st.metal : n <= 120 ? st.nonmetal : null;
      if (!drag) return;
      Sound.play('pick');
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
