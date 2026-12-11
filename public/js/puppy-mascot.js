// puppy-mascot.js — Linh vật Puppy (vẽ lại theo ảnh cún mẫu của giáo viên).
// Ngoại hình: mặt tròn bầu bĩnh, lông trắng xù ở má – mõm – ngực – thân; vệt trắng giữa trán chạy xuống sống mũi;
// hai mảng lông vàng nâu kem (#D9B382 → #C49660) ôm quanh mắt, kéo ra đôi tai cụp xù; mắt đen tròn long lanh,
// mũi đen nhỏ như nút áo, miệng cười; khăn quàng xanh #2347C5 thắt nút.
//
// Cách dùng (2 kiểu, cùng tham số):
//   1) Trong chuỗi HTML:   PuppyMascot({ mood: 'happy' | 'thinking' | 'cheering', size: 120, waving: true })
//   2) Thẻ HTML:           <puppy-mascot mood="thinking" size="96" waving></puppy-mascot>
//      Đổi thuộc tính mood → Puppy đổi biểu cảm ngay (dùng cho nút trợ lý & khung chat).
// Lớp CSS "talk" trên <svg class="puppy"> làm miệng mấp máy khi Puppy đang đọc.

const MOODS = ['happy', 'thinking', 'cheering'];
const C = { fur: '#FFFFFF', furShade: '#EFE7DC', line: '#E1D6C6', tan: '#D9B382', tanDeep: '#C49660', tanDark: '#B0834F', eye: '#17110D', nose: '#16110E', blush: '#FFB9B9', scarf: '#2347C5', scarfDeep: '#18339A', sun: '#FFC93C', tongue: '#FF8D9B', mouth: '#5B2B2B' };
let uid = 0;

// Viền lông xù: đi quanh một ellipse, mỗi đoạn là một đường cong phồng ra ngoài (biên độ dao động nhẹ cho tự nhiên)
function fluff(cx, cy, rx, ry, n, d, start = -Math.PI / 2) {
  const pt = (a, k = 0) => [cx + (rx + k) * Math.cos(a), cy + (ry + k) * Math.sin(a)];
  const [x0, y0] = pt(start);
  let p = `M${x0.toFixed(1)} ${y0.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const a1 = start + ((i + 1) / n) * 2 * Math.PI;
    const am = start + ((i + 0.5) / n) * 2 * Math.PI;
    const k = d * (0.7 + 0.6 * ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1);
    const [qx, qy] = pt(am, k * 2);
    const [x1, y1] = pt(a1);
    p += ` Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return p + ' Z';
}
// Ngôi sao lấp lánh 4 cánh
const star = (x, y, r) => `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;

// Tai cụp bên trái (bên phải là bản đối xứng qua trục x = 100)
const EAR_L = 'M66 47 C46 38 27 48 21 72 C16 95 19 116 25 127 Q28 136 34 130 Q38 139 44 131 Q50 138 54 128 C59 112 62 90 67 66 Z';
// Mảng lông vàng nâu quanh mắt trái, chừa vệt trắng giữa trán
const PATCH_L = 'M94 31 C82 26 62 30 48 44 C36 58 32 80 38 100 C43 113 58 118 70 115 C80 112 87 104 90 94 C92 82 93 64 94 31 Z';
const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${(200 - +x).toFixed(1)} ${y}`);

export function PuppyMascot({ mood = 'happy', size = 120, waving = false, label = 'Puppy – cún trắng tai vàng nâu đeo khăn xanh' } = {}) {
  if (!MOODS.includes(mood)) mood = 'happy';
  const id = 'pm' + ++uid;
  const h = Math.round((size * 228) / 200);

  // ----- mắt theo biểu cảm -----
  const eyeOpen = (cx, cy, look) => `
    <g class="pm-eye">
      <ellipse cx="${cx}" cy="${cy}" rx="15" ry="14" fill="${C.tanDeep}" opacity=".45" filter="url(#${id}soft)"/>
      <circle cx="${cx}" cy="${cy}" r="11.5" fill="url(#${id}eye)"/>
      <circle cx="${cx + 4 + look[0]}" cy="${cy - 4 + look[1]}" r="4.2" fill="#fff"/>
      <circle cx="${cx - 4 + look[0] * 0.5}" cy="${cy + 4 + look[1] * 0.5}" r="1.8" fill="#fff" opacity=".85"/>
    </g>`;
  const eyeSmile = (cx, cy) => `<path d="M${cx - 10} ${cy + 3} Q${cx} ${cy - 10} ${cx + 10} ${cy + 3}" stroke="${C.eye}" stroke-width="4.2" fill="none" stroke-linecap="round"/>`;
  let eyes, brows = '', extra = '';
  if (mood === 'cheering') {
    eyes = `<g class="pm-eyes-smile">${eyeSmile(76, 92)}${eyeSmile(124, 92)}</g>`;
    extra = `<g class="pm-sparkles" fill="${C.sun}">
      <path class="pm-sp s1" d="${star(26, 40, 10)}"/><path class="pm-sp s2" d="${star(176, 48, 8)}"/>
      <path class="pm-sp s3" d="${star(160, 16, 6)}"/><path class="pm-sp s4" d="${star(44, 12, 5)}"/>
      <path class="pm-sp s5" d="${star(186, 112, 5)}"/></g>`;
  } else if (mood === 'thinking') {
    // mắt liếc lên, lông mày nhướng, bong bóng suy nghĩ
    eyes = `<g class="pm-eyes-open">${eyeOpen(76, 90, [-1, -3])}${eyeOpen(124, 90, [-1, -3])}</g>`;
    brows = `<path d="M64 72 Q74 64 86 70" stroke="${C.tanDark}" stroke-width="3.6" fill="none" stroke-linecap="round"/>
      <path d="M114 66 Q126 60 138 68" stroke="${C.tanDark}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
    extra = `<g class="pm-thought"><circle cx="150" cy="40" r="3.5" fill="#fff" stroke="${C.line}" stroke-width="1.5"/>
      <circle cx="160" cy="28" r="5" fill="#fff" stroke="${C.line}" stroke-width="1.5"/>
      <ellipse cx="179" cy="13" rx="15" ry="11" fill="#fff" stroke="${C.line}" stroke-width="1.5"/>
      <text x="179" y="18.5" text-anchor="middle" font-size="15" font-weight="800" fill="${C.scarf}" font-family="Lexend, sans-serif">?</text></g>`;
  } else {
    eyes = `<g class="pm-eyes-open">${eyeOpen(76, 91, [0, 0])}${eyeOpen(124, 91, [0, 0])}</g>`;
  }

  // ----- miệng: đóng (cười) / mở (khi nói, khi reo vui) -----
  const smile = `<path d="M100 118 V123 M100 123 Q93 130 85 125 M100 123 Q107 130 115 125" stroke="${C.mouth}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const open = `<path d="M100 118 V122" stroke="${C.mouth}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M86 124 Q100 120 114 124 Q112 140 100 141 Q88 140 86 124 Z" fill="${C.mouth}"/>
    <path d="M91 133 Q100 127 109 133 Q107 140 100 140.5 Q93 140 91 133 Z" fill="${C.tongue}"/>`;
  const mouthClosed = mood === 'cheering' ? open : mood === 'thinking' ? `<path d="M100 118 V123 M100 123 Q95 127 90 125" stroke="${C.mouth}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : smile;

  // ----- chân trước / chân vẫy chào -----
  const pawL = `<ellipse cx="80" cy="211" rx="15" ry="9.5" fill="url(#${id}fur)" stroke="${C.line}" stroke-width="1.5"/><path d="M75 211 v4 M81 212 v4" stroke="${C.line}" stroke-width="1.4" stroke-linecap="round"/>`;
  const pawR = `<ellipse cx="120" cy="211" rx="15" ry="9.5" fill="url(#${id}fur)" stroke="${C.line}" stroke-width="1.5"/><path d="M119 212 v4 M125 211 v4" stroke="${C.line}" stroke-width="1.4" stroke-linecap="round"/>`;
  const waveArm = `<g class="pm-wave-arm"><path d="M74 174 C60 168 46 158 38 146" stroke="${C.line}" stroke-width="21" stroke-linecap="round" fill="none"/>
    <path d="M74 174 C60 168 46 158 38 146" stroke="#fff" stroke-width="18" stroke-linecap="round" fill="none"/>
    <path d="${fluff(35, 140, 12, 11, 9, 1.6)}" fill="url(#${id}fur)" stroke="${C.line}" stroke-width="1.5"/>
    <path d="M29 135 l2 4 M35 133 v5 M41 135 l-2 4" stroke="${C.line}" stroke-width="1.4" stroke-linecap="round"/></g>`;

  return `<svg class="puppy pm pm-${mood}${waving ? ' pm-waving' : ''}" width="${size}" height="${h}" viewBox="0 0 200 228" role="img" aria-label="${label}">
  <defs>
    <radialGradient id="${id}fur" cx="45%" cy="35%" r="75%"><stop offset="0" stop-color="${C.fur}"/><stop offset=".7" stop-color="#FBF8F3"/><stop offset="1" stop-color="${C.furShade}"/></radialGradient>
    <linearGradient id="${id}tan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.tan}"/><stop offset="1" stop-color="${C.tanDeep}"/></linearGradient>
    <linearGradient id="${id}ear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.tanDeep}"/><stop offset=".7" stop-color="#B98A55"/><stop offset="1" stop-color="#DDBE92"/></linearGradient>
    <radialGradient id="${id}eye" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="#4A3426"/><stop offset=".55" stop-color="${C.eye}"/><stop offset="1" stop-color="#050302"/></radialGradient>
    <linearGradient id="${id}scarf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3F63E0"/><stop offset="1" stop-color="${C.scarfDeep}"/></linearGradient>
    <filter id="${id}soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
    <clipPath id="${id}head"><path d="${fluff(100, 90, 62, 56, 26, 2.6)}"/></clipPath>
  </defs>

  <!-- đuôi xù cong sau lưng -->
  <g class="pm-tail">
    <path d="M146 182 C170 176 176 150 162 136" stroke="${C.line}" stroke-width="19" stroke-linecap="round" fill="none"/>
    <path d="M146 182 C170 176 176 150 162 136" stroke="#fff" stroke-width="16" stroke-linecap="round" fill="none"/>
    <path d="M160 132 q6 2 5 8 M168 146 q6 0 6 6" stroke="${C.line}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  </g>

  <!-- thân trắng xù + ngực -->
  <g class="pm-body">
    <path d="${fluff(100, 176, 50, 40, 22, 2.4)}" fill="url(#${id}fur)" stroke="${C.line}" stroke-width="1.6"/>
    <path d="M88 168 q4 8 0 16 M100 172 q4 8 0 16 M112 168 q4 8 0 16" stroke="#EDE4D7" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${waving ? waveArm : pawL}${pawR}
  </g>

  <!-- khăn quàng xanh thắt nút -->
  <g class="pm-scarf">
    <path d="M52 140 Q100 166 148 140 L151 153 Q100 181 49 153 Z" fill="url(#${id}scarf)"/>
    <path d="M58 147 Q100 168 142 147" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" stroke-dasharray="2 5" fill="none" stroke-linecap="round"/>
    <path d="M124 156 L140 186 L127 182 L121 192 Z" fill="${C.scarfDeep}"/>
    <path d="M124 156 L146 176 L133 179 L136 190 Z" fill="url(#${id}scarf)"/>
    <ellipse cx="124" cy="157" rx="8" ry="7" fill="${C.scarfDeep}"/><ellipse cx="122" cy="155" rx="3" ry="2" fill="#fff" opacity=".35"/>
  </g>

  <!-- đầu -->
  <g class="pm-head">
    <path d="${fluff(100, 90, 62, 56, 26, 2.6)}" fill="url(#${id}fur)" stroke="${C.line}" stroke-width="1.6"/>
    <g clip-path="url(#${id}head)">
      <path d="${PATCH_L}" fill="url(#${id}tan)" filter="url(#${id}soft)"/>
      <path d="${mirror(PATCH_L)}" fill="url(#${id}tan)" filter="url(#${id}soft)"/>
      <!-- vệt lông trắng giữa trán chạy xuống sống mũi -->
      <path d="M95 26 Q100 22 105 26 L106 70 Q107 88 113 100 L87 100 Q93 88 94 70 Z" fill="#fff" filter="url(#${id}soft)"/>
    </g>
    <!-- tai cụp xù (tai dựng nhẹ khi reo vui) -->
    <g class="pm-ear pm-ear-l"><path d="${EAR_L}" fill="url(#${id}ear)" stroke="${C.tanDark}" stroke-opacity=".5" stroke-width="1.2"/><path d="M34 72 q-4 18 0 40 M43 66 q-3 22 1 44 M52 64 q-2 20 1 40" stroke="#F0DDBE" stroke-opacity=".55" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>
    <g class="pm-ear pm-ear-r"><path d="${mirror(EAR_L)}" fill="url(#${id}ear)" stroke="${C.tanDark}" stroke-opacity=".5" stroke-width="1.2"/><path d="M166 72 q4 18 0 40 M157 66 q3 22 -1 44 M148 64 q2 20 -1 40" stroke="#F0DDBE" stroke-opacity=".55" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>
    <!-- mõm & má trắng xù -->
    <path d="${fluff(100, 122, 33, 22, 16, 2)}" fill="url(#${id}fur)"/>
    <ellipse cx="66" cy="120" rx="10" ry="6" fill="${C.blush}" opacity=".35"/>
    <ellipse cx="134" cy="120" rx="10" ry="6" fill="${C.blush}" opacity=".35"/>
    ${brows}
    ${eyes}
    <!-- mũi đen như nút áo -->
    <ellipse cx="100" cy="110" rx="9.5" ry="7.5" fill="${C.nose}"/>
    <ellipse cx="96.5" cy="107" rx="3.4" ry="1.8" fill="#fff" opacity=".65"/>
    <g class="pm-mouth-closed">${mouthClosed}</g>
    <g class="pm-mouth-open">${open}</g>
  </g>
  ${extra}
</svg>`;
}

// <puppy-mascot mood="happy" size="96" waving></puppy-mascot>
class PuppyMascotElement extends HTMLElement {
  static get observedAttributes() { return ['mood', 'size', 'waving', 'label']; }
  connectedCallback() { this.render(); }
  attributeChangedCallback() { if (this.isConnected) this.render(); }
  render() {
    const talking = this.querySelector('svg')?.classList.contains('talk');
    this.innerHTML = PuppyMascot({
      mood: this.getAttribute('mood') || 'happy',
      size: +this.getAttribute('size') || 120,
      waving: this.hasAttribute('waving'),
      label: this.getAttribute('label') || undefined,
    });
    if (talking) this.querySelector('svg')?.classList.add('talk');
  }
}
if (!customElements.get('puppy-mascot')) customElements.define('puppy-mascot', PuppyMascotElement);
