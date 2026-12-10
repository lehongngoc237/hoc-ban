// speech-text.js — chuyển "kịch bản giảng" thành các cụm có ngữ điệu.
// Dùng chung cho trình duyệt (Web Speech) và máy chủ (SSML).
//
// Cú pháp kịch bản giáo viên viết:
//   *từ cần nhấn*   → đọc chậm lại, cao giọng nhẹ, ngắt hơi trước/sau
//   ||              → ngắt đoạn (dừng lâu, như giáo viên chờ HS suy nghĩ)
//   [[H2O|hát hai ô]] → hiển thị "H2O" nhưng đọc "hát hai ô"
//   Câu kết thúc bằng "?" → lên giọng cuối câu + dừng lâu hơn
//   Câu kết thúc bằng "!" → giọng tươi, nhanh nhẹ hơn chút
//   "…" → kéo dài, dừng tạo hồi hộp

const ELEMENTS = ['H','He','Li','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca','Fe','Cu','Zn','Ag','Ba','Pb','Hg','Mn','Br','Au','Cr','Ni','Sn'];
const VI_SYM = { H:'hát', He:'hát e', Li:'lờ i', C:'xê', N:'en', O:'ô', F:'ép', Ne:'en e', Na:'en a', Mg:'em giê', Al:'a lờ', Si:'ét i', P:'pê', S:'ét', Cl:'xê lờ', Ar:'a rờ', K:'ca', Ca:'xê a', Fe:'ép e', Cu:'xê u', Zn:'dét en', Ag:'a giê', Ba:'bê a', Pb:'pê bê', Hg:'hát giê', Mn:'em en', Br:'bê rờ', Au:'a u', Cr:'xê rờ', Ni:'en i', Sn:'ét en' };
const VI_NUM = ['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín','mười','mười một','mười hai'];
const EN_NUM = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];

const L = '\\p{L}\\p{N}';
const FORMULA_RE = new RegExp(`(?<![${L}])((?:[A-Z][a-z]?\\d*)+)(\\^?\\d*[+-](?![${L}]))?(?![${L}])`, 'gu');

function splitSymbols(tok) {
  const parts = [];
  const re = /([A-Z][a-z]?)(\d*)/g;
  let m, used = 0;
  while ((m = re.exec(tok))) { parts.push([m[1], m[2]]); used += m[0].length; }
  return used === tok.length ? parts : null;
}

function isFormula(tok) {
  const parts = splitSymbols(tok);
  if (!parts || !parts.every(([s]) => ELEMENTS.includes(s))) return null;
  return parts;
}

function readFormula(parts, charge, lang) {
  const num = (n) => (lang === 'vi' ? VI_NUM : EN_NUM)[+n] ?? n;
  const words = [];
  for (const [s, n] of parts) {
    words.push(lang === 'vi' ? (VI_SYM[s] || s) : s.split('').join(' ').toUpperCase());
    if (n) words.push(num(n));
  }
  if (charge) {
    const c = charge.replace('^', '');
    const n = c.slice(0, -1);
    if (n) words.push(num(n));
    words.push(c.endsWith('+') ? (lang === 'vi' ? 'cộng' : 'plus') : (lang === 'vi' ? 'trừ' : 'minus'));
  }
  return words.join(' ');
}

// Văn bản để ĐỌC (đã đổi công thức, kí hiệu toán sang lời)
export function toSpoken(text, lang = 'vi') {
  let t = text.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2');
  t = t.replace(FORMULA_RE, (all, tok, charge) => {
    const parts = isFormula(tok);
    if (!parts) return all;
    if (lang === 'en' && !charge && parts.length === 1 && !parts[0][1] && ['He', 'In', 'As', 'At', 'No'].includes(tok)) return all; // "He said…"
    // một chữ cái đơn lẻ tiếng Anh (A, I…) không phải nguyên tố thì giữ
    return readFormula(parts, charge, lang);
  });
  const rep = lang === 'vi'
    ? [[/×/g, ' nhân '], [/=/g, ' bằng '], [/→/g, ', suy ra, '], [/≈/g, ' xấp xỉ '], [/(\d)\s*\/\s*(\d)/g, '$1 trên $2'], [/\bamu\b/g, 'a mu'], [/%/g, ' phần trăm']]
    : [[/×/g, ' times '], [/=/g, ' equals '], [/→/g, ', so, '], [/≈/g, ' about '], [/(\d)\s*\/\s*(\d)/g, '$1 over $2'], [/\bamu\b/g, 'A M U']];
  for (const [a, b] of rep) t = t.replace(a, b);
  return t.replace(/\s{2,}/g, ' ').trim();
}

// Văn bản để HIỂN THỊ phụ đề (bỏ dấu *, ||; giữ công thức gốc)
export function toDisplay(text) {
  return text.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1').replace(/\*/g, '').replace(/\|\|/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

const wc = (s) => s.trim().split(/\s+/).filter(Boolean).length;

// Lập kế hoạch ngữ điệu: trả về mảng câu, mỗi câu có nhiều cụm (chunk)
// chunk = { say, emph, rate, pitch, pauseBefore, pauseAfter } — rate/pitch là HỆ SỐ tương đối (1 = bình thường)
export function plan(script, lang = 'vi') {
  const out = [];
  const paragraphs = script.split('||').map((p) => p.trim()).filter(Boolean);
  let seed = 7;
  const jitter = () => { seed = (seed * 9301 + 49297) % 233280; return (seed / 233280 - 0.5) * 0.04; };

  paragraphs.forEach((para, pi) => {
    const sentences = para.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [para];
    sentences.forEach((raw, si) => {
      const s = raw.trim();
      if (!s) return;
      const end = s.slice(-1);
      const kind = end === '?' ? 'q' : end === '!' ? 'ex' : end === '…' || s.endsWith('...') ? 'ell' : 's';

      // tách phần nhấn *...*
      const pieces = [];
      s.split(/(\*[^*]+\*)/).forEach((p) => {
        if (!p.trim()) return;
        if (p.startsWith('*') && p.endsWith('*')) pieces.push({ t: p.slice(1, -1), emph: true });
        else p.split(/(?<=[,;:—])\s+/).forEach((q) => q.trim() && pieces.push({ t: q.trim(), emph: false }));
      });

      // gộp cụm quá ngắn (dưới 3 chữ, không nhấn) vào cụm kế để tránh giọng bị vụn
      const merged = [];
      for (const p of pieces) {
        const last = merged[merged.length - 1];
        const hasWord = /[\p{L}\p{N}]/u.test(p.t);
        if (last && !hasWord) last.t += p.t;                       // dấu câu lẻ → dính vào cụm trước
        else if (last && !last.emph && wc(last.t) < 3 && !/[,;:]$/.test(last.t)) { last.t += ' ' + p.t; last.emph = p.emph; } // "có *hai*" → một cụm nhấn
        else merged.push({ ...p });
      }

      const n = merged.length;
      const chunks = merged.map((p, i) => {
        const first = i === 0, lastC = i === n - 1;
        let rate = 1 + jitter(), pitch = 1 + jitter();
        if (first) rate *= 0.97;                 // vào câu chậm rãi
        if (p.emph) { rate *= 0.84; pitch *= 1.13; } // nhấn: chậm & cao
        if (lastC) {
          if (kind === 'q') pitch *= 1.16;        // câu hỏi: lên giọng
          else if (kind === 'ex') { pitch *= 1.07; rate *= 1.04; }
          else { pitch *= 0.93; rate *= 0.92; }    // câu kể: hạ giọng, chậm lại khi kết
        }
        if (kind === 'ell' && lastC) rate *= 0.85;
        let pauseAfter = /[,;:—]$/.test(p.t) ? 230 : p.emph ? 90 : 60;
        if (lastC) pauseAfter = kind === 'q' ? 750 : kind === 'ell' ? 650 : kind === 'ex' ? 380 : 430;
        const pauseBefore = p.emph && !first ? 110 : 0;
        return { say: toSpoken(p.t, lang), shown: toDisplay(p.t), emph: p.emph, rate, pitch, pauseBefore, pauseAfter };
      });
      if (si === sentences.length - 1 && pi < paragraphs.length - 1) chunks[chunks.length - 1].pauseAfter += 420; // ngắt đoạn
      out.push({ text: toDisplay(s), kind, chunks });
    });
  });
  return out;
}

// Dựng SSML (dùng ở máy chủ cho giọng thần kinh Azure) — một câu một lần
export function sentenceToSSML(sentence, { voice, lang, rate = 1, style }) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const pct = (x) => `${Math.round((x - 1) * 100) >= 0 ? '+' : ''}${Math.round((x - 1) * 100)}%`;
  const body = sentence.chunks.map((c) => {
    const br = c.pauseBefore ? `<break time="${c.pauseBefore}ms"/>` : '';
    return `${br}<prosody rate="${pct(c.rate * rate)}" pitch="${pct(c.pitch)}">${esc(c.say)}</prosody><break time="${c.pauseAfter}ms"/>`;
  }).join('');
  const inner = style ? `<mstts:express-as style="${style}" styledegree="1.3">${body}</mstts:express-as>` : body;
  const xmlLang = lang === 'vi' ? 'vi-VN' : 'en-US';
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${xmlLang}"><voice name="${voice}">${inner}</voice></speak>`;
}
