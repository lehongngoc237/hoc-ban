// puppy-art.js — Puppy: cún trắng, tai nâu, đeo khăn xanh biển. SVG thuần, có biểu cảm qua class CSS:
//   .talk  (miệng mở/đóng khi nói)   .think (nghiêng đầu, nhíu mày)   .happy (mắt cười)   .wave (vẫy tai)
let n = 0;
export function puppySVG({ size = 120, cls = '' } = {}) {
  const id = 'pp' + (++n);
  return `
<svg class="puppy ${cls}" width="${size}" height="${size}" viewBox="0 0 200 210" role="img" aria-label="Puppy – cún trắng tai nâu đeo khăn xanh">
  <defs>
    <radialGradient id="${id}h" cx="45%" cy="38%" r="70%"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EFEAE3"/></radialGradient>
    <linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9693F"/><stop offset="1" stop-color="#7A4627"/></linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3DA2F5"/><stop offset="1" stop-color="#1565C0"/></linearGradient>
  </defs>
  <g class="pp-body">
    <!-- thân -->
    <ellipse cx="100" cy="178" rx="44" ry="30" fill="url(#${id}h)" stroke="#E2DCD3" stroke-width="2"/>
    <ellipse cx="78" cy="200" rx="13" ry="8" fill="#fff" stroke="#E2DCD3" stroke-width="2"/>
    <ellipse cx="122" cy="200" rx="13" ry="8" fill="#fff" stroke="#E2DCD3" stroke-width="2"/>
    <path class="pp-tail" d="M140 178 q22 -10 18 -32" stroke="#E2DCD3" stroke-width="11" stroke-linecap="round" fill="none"/>
    <path class="pp-tail" d="M140 178 q22 -10 18 -32" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>
  </g>
  <g class="pp-head">
    <!-- tai nâu -->
    <g class="pp-ear pp-ear-l"><path d="M52 52 C 22 50, 14 98, 30 124 C 40 138, 58 128, 60 108 C 62 88, 66 60, 52 52 Z" fill="url(#${id}e)"/></g>
    <g class="pp-ear pp-ear-r"><path d="M148 52 C 178 50, 186 98, 170 124 C 160 138, 142 128, 140 108 C 138 88, 134 60, 148 52 Z" fill="url(#${id}e)"/></g>
    <!-- đầu trắng -->
    <ellipse cx="100" cy="92" rx="60" ry="55" fill="url(#${id}h)" stroke="#E2DCD3" stroke-width="2"/>
    <path d="M86 40 q14 -12 28 0" stroke="#E2DCD3" stroke-width="3" fill="none" stroke-linecap="round"/>
    <!-- mõm -->
    <ellipse cx="100" cy="118" rx="30" ry="22" fill="#FFF8EE"/>
    <!-- má hồng -->
    <ellipse cx="62" cy="112" rx="10" ry="6" fill="#FFB3B8" opacity=".55"/>
    <ellipse cx="138" cy="112" rx="10" ry="6" fill="#FFB3B8" opacity=".55"/>
    <!-- lông mày (hiện khi suy nghĩ) -->
    <path class="pp-brow" d="M66 70 q10 -7 20 -2" stroke="#7A4627" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path class="pp-brow" d="M114 68 q10 -5 20 2" stroke="#7A4627" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <!-- mắt -->
    <g class="pp-eyes">
      <g class="pp-eye-open">
        <ellipse cx="76" cy="90" rx="9" ry="11" fill="#1E1B18"/><circle cx="79" cy="86" r="3.4" fill="#fff"/><circle cx="73.5" cy="94" r="1.4" fill="#fff"/>
        <ellipse cx="124" cy="90" rx="9" ry="11" fill="#1E1B18"/><circle cx="127" cy="86" r="3.4" fill="#fff"/><circle cx="121.5" cy="94" r="1.4" fill="#fff"/>
      </g>
      <g class="pp-eye-happy">
        <path d="M67 92 q9 -11 18 0" stroke="#1E1B18" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M115 92 q9 -11 18 0" stroke="#1E1B18" stroke-width="4" fill="none" stroke-linecap="round"/>
      </g>
    </g>
    <!-- mũi -->
    <path d="M90 104 q10 -6 20 0 q-2 9 -10 11 q-8 -2 -10 -11 Z" fill="#3B2A22"/>
    <ellipse cx="96" cy="105" rx="3" ry="1.6" fill="#fff" opacity=".6"/>
    <!-- miệng -->
    <g class="pp-mouth-closed"><path d="M100 115 v5 M100 120 q-8 8 -15 2 M100 120 q8 8 15 2" stroke="#3B2A22" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <g class="pp-mouth-open">
      <path d="M100 115 v4" stroke="#3B2A22" stroke-width="3" stroke-linecap="round"/>
      <path d="M86 121 q14 -4 28 0 q-2 16 -14 17 q-12 -1 -14 -17 Z" fill="#5A2A2A"/>
      <path d="M92 131 q8 -6 16 0 q-2 6 -8 7 q-6 -1 -8 -7 Z" fill="#FF8C9A"/>
    </g>
  </g>
  <!-- khăn xanh biển -->
  <g class="pp-scarf">
    <path d="M52 140 q48 22 96 0 l3 13 q-51 24 -102 0 Z" fill="url(#${id}s)"/>
    <path d="M112 150 l26 30 l-30 -6 Z" fill="#1E88E5"/>
    <path d="M112 150 l8 34 l-20 -12 Z" fill="#1565C0"/>
    <circle cx="70" cy="149" r="2.2" fill="#fff" opacity=".85"/><circle cx="88" cy="154" r="2.2" fill="#fff" opacity=".85"/>
    <circle cx="130" cy="149" r="2.2" fill="#fff" opacity=".85"/><circle cx="122" cy="170" r="2" fill="#fff" opacity=".85"/>
    <circle cx="112" cy="153" r="6" fill="#1976D2" stroke="#0D47A1" stroke-width="1.5"/>
  </g>
</svg>`;
}
