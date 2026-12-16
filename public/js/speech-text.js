// speech-text.js — biến "kịch bản giảng" thành lời đọc tự nhiên, liền mạch như giáo viên.
// Dùng chung cho trình duyệt (Web Speech) và máy chủ (SSML của Azure).
//
// Cú pháp kịch bản giáo viên viết:
//   *ý chính*          → nhấn: câu đó đọc chậm lại một chút, có một nhịp lấy hơi ngắn ngay TRƯỚC ý chính
//   ||                 → chuyển ý / sang đoạn mới (nghỉ dài hơn một chút)
//   [[H2O|hát hai ô]]  → hiển thị "H2O" nhưng đọc "hát hai ô"
//   Câu kết thúc bằng "?" → để máy đọc tự lên giọng + chừa thời gian cho học sinh nghĩ
//   Câu kết thúc bằng "!" → đọc tươi hơn chút
//   "…" → kéo dài, tạo chút hồi hộp
//
// Nguyên tắc (từ nghiên cứu giọng giảng và ngữ âm tiếng Việt):
//  1. KHÔNG cắt câu thành nhiều mẩu. Mỗi lần cắt là một lần máy đọc phải khởi động lại
//     (trên iPhone/Chrome mất 0,2–0,6 giây) → giọng bị vụn, ngắt quãng lâu. Mỗi câu = một lượt đọc,
//     để bộ máy tự xử lí dấu phẩy, dấu chấm hỏi bằng ngữ điệu của chính nó (mượt hơn nhiều).
//  2. Ngắt nghỉ theo ĐƠN VỊ NGHĨA, ngắn và đều: hết câu, hết ý, sau câu hỏi chờ HS nghĩ.
//     Nghỉ ở đúng ranh giới nghĩa giúp hiểu bài; nghỉ lắt nhắt giữa cụm từ thì ngược lại.
//  3. Nhấn ý chính bằng ĐỘ DÀI và NHỊP NGHỈ, không đẩy cao độ: tiếng Việt có thanh điệu,
//     nâng/hạ cao độ nhân tạo làm méo thanh (sắc nghe thành ngang…) và làm giọng gắt, kém mềm.
//     Giáo viên thường dừng một nhịp ngắn trước khái niệm then chốt rồi nói chậm, rõ.
//  4. Giọng mềm: tốc độ hơi chậm hơn nói chuyện, cao độ tự nhiên của giọng, không rung ngẫu nhiên.

const ELEMENTS = ['H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca','Fe','Cu','Zn','Ag','Ba','Pb','Hg','Mn','Br','Au','Cr','Ni','Sn','I'];
const VI_SYM = { H:'hát', He:'hát e', Li:'lờ i', Be:'bê e', B:'bê', C:'xê', N:'en', O:'ô', F:'ép', Ne:'en e', Na:'en a', Mg:'em giê', Al:'a lờ', Si:'ét i', P:'pê', S:'ét', Cl:'xê lờ', Ar:'a rờ', K:'ca', Ca:'xê a', Fe:'ép e', Cu:'xê u', Zn:'dét en', Ag:'a giê', Ba:'bê a', Pb:'pê bê', Hg:'hát giê', Mn:'em en', Br:'bê rờ', Au:'a u', Cr:'xê rờ', Ni:'en i', Sn:'ét en', I:'i' };
const VI_NUM = ['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín','mười','mười một','mười hai'];
const EN_NUM = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];

// Tên IUPAC (tiếng Anh) nằm trong câu tiếng Việt: đọc theo cách đọc gợi ý ở Bảng tuần hoàn,
// viết bằng âm tiết tiếng Việt hợp lệ để giọng Việt đọc trơn (không đánh vần từng chữ cái).
const VI_LEXICON = [
  ['carbon dioxide', 'ca bần đai óc xai'], ['carbon monoxide', 'ca bần mo nóc xai'], ['sodium chloride', 'xâu đi ầm cờ lo rai'],
  ['hydrogen chloride', 'hai đờ rơ dần cờ lo rai'], ['sulfur dioxide', 'xan phơ đai óc xai'], ['nitrogen dioxide', 'nai trơ dần đai óc xai'],
  ['dioxide', 'đai óc xai'], ['monoxide', 'mo nóc xai'], ['trioxide', 'trai óc xai'], ['hydroxide', 'hai đờ róc xai'], ['oxide', 'óc xai'],
  ['chloride', 'cờ lo rai'], ['fluoride', 'phờ lo rai'], ['sulfide', 'xan phai'], ['carbonate', 'ca bơ nết'], ['sulfate', 'xan phết'],
  ['nitrate', 'nai trết'], ['phosphate', 'phốt phết'], ['methane', 'mê thên'], ['ammonia', 'ơ mâu ni ơ'], ['ozone', 'âu dôn'],
  ['hydrogen', 'hai đờ rơ dần'], ['helium', 'hi li ầm'], ['lithium', 'lít thi ầm'], ['beryllium', 'bơ ri li ầm'], ['boron', 'bo ron'],
  ['carbon', 'ca bần'], ['nitrogen', 'nai trơ dần'], ['oxygen', 'óc xi dần'], ['fluorine', 'phờ lua rin'], ['neon', 'ni on'],
  ['sodium', 'xâu đi ầm'], ['magnesium', 'mác ni di ầm'], ['aluminium', 'a lu mi ni ầm'], ['aluminum', 'a lu mi nầm'], ['silicon', 'xi li cần'],
  ['phosphorus', 'phốt phơ rợt'], ['sulfur', 'xan phơ'], ['sulphur', 'xan phơ'], ['chlorine', 'cờ lo rin'], ['argon', 'a gon'],
  ['potassium', 'pơ tát xi ầm'], ['calcium', 'can xi ầm'], ['iron', 'ai ơn'], ['copper', 'cóp pơ'], ['zinc', 'dinh'],
  ['amu', 'a mu'], ['IUPAC', 'i u pắc'], ['KHTN', 'khoa học tự nhiên'], ['BTH', 'bảng tuần hoàn'],
].map(([w, r]) => [new RegExp(`(?<![\\p{L}\\p{N}])${w}(?![\\p{L}\\p{N}])`, 'giu'), r]);

const SUBSUP = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-' };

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

// Văn bản để ĐỌC: đổi công thức, kí hiệu, viết tắt, tên IUPAC sang lời; bỏ emoji & kí hiệu không đọc được
export function toSpoken(text, lang = 'vi') {
  let t = String(text)
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/[₀-₉⁰¹²³⁴-⁹⁺⁻]/g, (c) => SUBSUP[c])
    .replace(/\s*(?:\p{Extended_Pictographic}|\uFE0F|\u200D)+\s*/gu, ', ')   // emoji: iPhone đọc thành chữ ("dấu chân"…) → thay bằng nhịp ngắt nhẹ
    .replace(/\*/g, '')
    .replace(/[“”"«»]/g, '')
    .replace(/\.{3}/g, '…');
  // "Gợi ý 1/3:" → "Gợi ý 1:" (không đọc "một trên ba")
  t = t.replace(/\b(Gợi ý|Câu|Bước|Bài|Hint|Step|Question)\s+(\d+)\s*\/\s*\d+/giu, '$1 $2');
  // viết tắt phải đổi TRƯỚC khi nhận công thức (kẻo "HS" bị đọc thành "hát ét")
  if (lang === 'vi') t = t.replace(/\bHS\b/g, 'học sinh').replace(/\bGV\b/g, 'giáo viên').replace(/\bPH\b/g, 'phụ huynh').replace(/\bVD\b\.?:?/g, 'ví dụ,');
  t = t.replace(FORMULA_RE, (all, tok, charge) => {
    const parts = isFormula(tok);
    if (!parts) return all;
    if (lang === 'en' && !charge && parts.length === 1 && !parts[0][1] && ['He', 'In', 'As', 'At', 'No', 'I', 'B', 'C', 'K', 'P', 'S', 'N', 'O', 'H', 'F'].includes(tok)) return all; // "He said…", "I", chữ cái đơn
    if (lang === 'vi' && !charge && parts.length === 1 && !parts[0][1] && tok.length === 1 && !/[HONCSPFK]/.test(tok)) return all;
    return readFormula(parts, charge, lang);
  });
  const rep = lang === 'vi'
    ? [[/(\d)\s*°C/g, '$1 độ xê'], [/×/g, ' nhân '], [/=/g, ' bằng '], [/→/g, ', suy ra '], [/≈/g, ' xấp xỉ '], [/≥/g, ' lớn hơn hoặc bằng '], [/≤/g, ' nhỏ hơn hoặc bằng '],
       [/(\d)\s*\/\s*(\d)/g, '$1 trên $2'], [/%/g, ' phần trăm']]
    : [[/(\d)\s*°C/g, '$1 degrees Celsius'], [/×/g, ' times '], [/=/g, ' equals '], [/→/g, ', so '], [/≈/g, ' about '], [/≥/g, ' at least '], [/≤/g, ' at most '],
       [/(\d)\s*\/\s*(\d)/g, '$1 over $2'], [/\bamu\b/g, 'A M U'], [/%/g, ' percent']];
  for (const [a, b] of rep) t = t.replace(a, b);
  if (lang === 'vi') for (const [re, r] of VI_LEXICON) t = t.replace(re, r);
  // ngoặc đơn & gạch nối giữa câu → nhịp ngắt nhẹ bằng dấu phẩy (máy đọc tự xử lí mượt)
  t = t.replace(/\s*\(\s*/g, ', ').replace(/\s*\)\s*/g, ', ')
    .replace(/\s+[–—-]\s+/g, ', ')
    .replace(/\s*,\s*(?:,\s*)+/g, ', ')
    .replace(/\s+,/g, ',')
    .replace(/,\s*([.!?…:;])/g, '$1')
    .replace(/([.!?…:;])\s*,/g, '$1')
    .replace(/\s{2,}/g, ' ');
  return t.trim();
}

// Văn bản để HIỂN THỊ phụ đề (bỏ dấu *, ||; giữ công thức gốc)
export function toDisplay(text) {
  return String(text).replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1').replace(/\*/g, '').replace(/\|\|/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

const wc = (s) => s.trim().split(/\s+/).filter(Boolean).length;
const MAX_UTT = 170;      // Chrome cắt lời đọc dài quá ~15 giây → câu quá dài thì chia ở dấu phẩy
const MERGE_UNDER = 26;   // câu rất ngắn ("Đúng rồi!") đọc liền với câu sau, khỏi phải khởi động lại máy đọc

// Nghỉ THÊM sau câu (ms), cộng vào khoảng lặng tự nhiên của máy đọc giữa hai lượt đọc.
// Trình duyệt: khoảng lặng sẵn có ~0,2–0,4 giây nên chỉ thêm rất ít.
const PAUSE_BROWSER = { s: 60, ex: 60, ell: 220, q: 320 };
const PARA_BROWSER = 220;
// Máy chủ: âm thanh đã được cắt sạch khoảng lặng đầu/cuối nên khoảng nghỉ do ta đặt hoàn toàn.
const GAP_SERVER = { s: 320, ex: 340, ell: 520, q: 620 };
const PARA_SERVER = 260;

// tách câu ở . ! ? … khi theo sau là khoảng trắng (không tách "1.5", "v.v.")
function splitSentences(para) {
  const out = [];
  let cur = '';
  for (let i = 0; i < para.length; i++) {
    cur += para[i];
    if (/[.!?…]/.test(para[i])) {
      while (i + 1 < para.length && /[.!?…”"»)*]/.test(para[i + 1])) cur += para[++i];
      if (i + 1 >= para.length || /\s/.test(para[i + 1])) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const plainLen = (raw) => toDisplay(raw).length;
// câu quá dài → chia đôi ở dấu phẩy gần giữa nhất
function splitLong(raw) {
  if (plainLen(raw) <= MAX_UTT) return [raw];
  const cuts = [...raw.matchAll(/,\s+/g)].map((m) => m.index + 1).filter((i) => (raw.slice(0, i).split('*').length - 1) % 2 === 0); // không cắt giữa *ý chính*
  if (!cuts.length) return [raw];
  const mid = raw.length / 2;
  const at = cuts.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  return [...splitLong(raw.slice(0, at).trim()), ...splitLong(raw.slice(at).trim())];
}

// Dựng một "lượt đọc": chuỗi đọc liền + các mẩu để phụ đề (mẩu nhấn in đậm, có vị trí kí tự để tô theo lời)
function buildSentence(raw, lang, { paraEnd }) {
  const tail = raw.replace(/(?:[\s*”"»)]|\p{Extended_Pictographic}|\uFE0F|\u200D)+$/u, '');
  const end = tail.slice(-1);
  const kind = end === '?' ? 'q' : end === '!' ? 'ex' : end === '…' || tail.endsWith('...') ? 'ell' : 's';

  const pieces = [];
  raw.split(/(\*[^*]+\*)/).forEach((p) => {
    if (!p.replace(/\*/g, '').trim()) return;
    const emph = p.startsWith('*') && p.endsWith('*') && p.length > 2;
    pieces.push({ t: emph ? p.slice(1, -1) : p, emph });
  });

  // Chọn MỘT ý chính để có nhịp lấy hơi trước nó: có ít nhất 3 chữ dẫn vào kể từ dấu ngắt gần nhất,
  // và ý chính dài từ 2 chữ hoặc đứng cuối cụm (trước dấu câu) — như "…gọi là, phân tử."
  let focus = -1;
  for (let i = 1; i < pieces.length && focus < 0; i++) {
    const p = pieces[i];
    if (!p.emph) continue;
    const before = pieces.slice(0, i).map((x) => x.t).join(' ');
    const lead = before.split(/[,;:.!?…]/).pop();
    const next = pieces[i + 1]?.t.trimStart() || '';
    const atPhraseEnd = !next || /^[,.;:!?…]/.test(next);
    // tiếng Việt: ý chính ≥ 2 chữ hoặc cuối cụm; tiếng Anh: chỉ khi cuối cụm (tránh "made of, two…")
    if (wc(lead) >= 3 && (atPhraseEnd || (lang === 'vi' && wc(p.t) >= 2))) focus = i;
  }

  let say = '';
  const chunks = [];
  pieces.forEach((p, i) => {
    const sp = toSpoken(p.t, lang);
    if (!sp) return;
    if (i === focus) {
      say = say.replace(/\s+$/, '');
      if (say && !/[,;:]$/.test(say)) say += ',';
      say += ' ';
    } else if (say && !/\s$/.test(say) && !/^[,.;:!?…]/.test(sp)) say += ' ';
    const from = say.length;
    say += sp;
    chunks.push({ shown: toDisplay(p.t), emph: p.emph, focus: i === focus, from, to: say.length });
  });
  // bỏ dấu phẩy thừa ở đầu câu (do ngoặc/emoji đứng đầu) mà vẫn giữ đúng vị trí các mẩu
  const lead0 = say.match(/^[\s,]+/)?.[0].length || 0;
  if (lead0) { say = say.slice(lead0); chunks.forEach((c) => { c.from = Math.max(0, c.from - lead0); c.to = Math.max(0, c.to - lead0); }); }
  say = say.replace(/[\s,]+$/, '');
  chunks.forEach((c) => { c.to = Math.min(c.to, say.length); c.from = Math.min(c.from, c.to); });

  let rate = 1;
  if (pieces.some((p) => p.emph)) rate *= 0.95; // câu mang ý chính: chậm lại một chút cho rõ
  if (kind === 'ex') rate *= 1.03;
  if (kind === 'q') rate *= 0.98;
  return {
    raw, text: toDisplay(raw), kind, say, rate, chunks,
    pauseAfter: PAUSE_BROWSER[kind] + (paraEnd ? PARA_BROWSER : 0),
    gap: GAP_SERVER[kind] + (paraEnd ? PARA_SERVER : 0),
  };
}

// Lập kế hoạch đọc: mảng câu (mỗi câu = một lượt đọc liền mạch)
export function plan(script, lang = 'vi') {
  const out = [];
  const paras = String(script || '').split('||').map((p) => p.trim()).filter(Boolean);
  paras.forEach((para, pi) => {
    const sents = splitSentences(para).flatMap(splitLong);
    const merged = [];
    for (const s of sents) {
      const last = merged[merged.length - 1];
      if (last && plainLen(last) < MERGE_UNDER && plainLen(last) + plainLen(s) < MAX_UTT) merged[merged.length - 1] = `${last} ${s}`;
      else merged.push(s);
    }
    merged.forEach((raw, si) => {
      const s = buildSentence(raw, lang, { paraEnd: si === merged.length - 1 && pi < paras.length - 1 });
      if (s.say) out.push(s);
    });
  });
  return out;
}

// ---------- SSML cho giọng thần kinh Azure (máy chủ) ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pct = (x) => { const v = Math.round((x - 1) * 100); return `${v >= 0 ? '+' : ''}${v}%`; };

// Một câu: phần thường đọc ở tốc độ câu, ý chính chậm thêm ~10%. Không đổi cao độ
// (giọng thần kinh chỉ đổi cao độ được ở mức cả câu, và đổi cao độ làm méo thanh điệu tiếng Việt).
export function sentenceSSML(sen, rate = 1, pitch = 1) {
  let x = '', at = 0;
  const p = pitch !== 1 ? ` pitch="${pct(pitch)}"` : ''; // cùng một cao độ cho cả câu (chất giọng), không đổi theo từ
  for (const c of sen.chunks) {
    if (c.from > at) x += esc(sen.say.slice(at, c.from));
    const r = rate * sen.rate * (c.emph ? 0.92 : 1);
    x += `<prosody rate="${pct(r)}"${p}>${esc(sen.say.slice(c.from, c.to))}</prosody>`;
    at = c.to;
  }
  if (at < sen.say.length) x += esc(sen.say.slice(at));
  return x;
}

// Cả văn bản (thường là một câu mỗi lần gọi): cắt khoảng lặng đầu/cuối để ghép các câu khít, đều nhịp
export function scriptToSSML(text, { voice, lang = 'vi', rate = 1, pitch = 1, style = '' }) {
  const sentences = plan(text, lang);
  const xmlLang = lang === 'vi' ? 'vi-VN' : 'en-US';
  const body = sentences.map((s) => sentenceSSML(s, rate, pitch)).join(' ');
  const inner = style ? `<mstts:express-as style="${style}" styledegree="0.9">${body}</mstts:express-as>` : body;
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${xmlLang}"><voice name="${voice}">` +
    '<mstts:silence type="Leading-exact" value="0ms"/><mstts:silence type="Tailing-exact" value="0ms"/><mstts:silence type="Sentenceboundary-exact" value="320ms"/>' +
    `${inner}</voice></speak>`;
}
