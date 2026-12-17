// voice.js — Puppy nói: chọn giọng (Nam/Nữ, Việt/Anh), tốc độ, phụ đề.
// Hai bộ máy:
//  1) "server": giọng thần kinh (Azure Neural) qua /api/tts, có SSML nhấn ý chính — tự nhiên nhất.
//  2) "browser": Web Speech API của trình duyệt.
// Cách đọc cho liền mạch, mềm, có nhấn nhá như giáo viên (xem speech-text.js):
//  - MỖI CÂU ĐỌC MỘT LƯỢT (không cắt câu thành nhiều mẩu → hết ngắt quãng lâu giữa câu);
//  - nghỉ ngắn, đều, đặt ở ranh giới nghĩa; sau câu hỏi chừa chút thời gian cho HS nghĩ;
//  - nhấn ý chính bằng nhịp lấy hơi trước nó + đọc chậm hơn một chút, KHÔNG đẩy cao độ
//    (tiếng Việt có thanh điệu: đổi cao độ làm méo thanh và làm giọng gắt);
//  - cao độ đều cho cả câu theo "chất giọng" (Đáng yêu / Nhẹ nhàng / Tự nhiên), không rung ngẫu nhiên.
import { plan } from './speech-text.js';

const LS_KEY = 'goc-phan-tu.voice';
const FEMALE = /hoaimy|hoài\s*my|female|woman|\bnữ\b|samantha|jenny|aria|\bava\b|emma|michelle|zira|susan|karen|moira|tessa|victoria|allison|serena|libby|sonia|natasha|salli|joanna|kendra|kimberly|\bivy\b|nicole|catherine|hazel|fiona|linh|\ban\b|google tiếng việt|google us english/i;
const MALE = /namminh|nam\s*minh|\bmale\b|\bman\b|daniel|\bguy\b|davis|andrew|brian|christopher|\beric\b|roger|steffan|ryan|thomas|\balex\b|aaron|arthur|oliver|matthew|joey|justin|george|david|\bmark\b|james|english male/i;
// giọng "đồ chơi" của Apple (robot, hát, thì thầm…) — không bao giờ chọn
const NOVELTY = /bad news|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|bahh|albert|\bfred\b|junior|ralph|kathy|grandma|grandpa|rocko|shelley|sandy|\bflo\b|eddy|\breed\b/i;
// CHẤT GIỌNG của Puppy. Cao độ được nâng ĐỀU cho cả câu (giống một người có giọng cao hơn), nên
// đường nét thanh điệu tiếng Việt giữ nguyên; chỉ nâng vừa phải vì nâng quá cao giọng Apple/Google bị méo.
//   cute    — Đáng yêu: giọng trẻ, trong, tươi; nói chậm và êm (mặc định)
//   soft    — Nhẹ nhàng: gần giọng thật, chậm và dịu hơn nữa
//   natural — Tự nhiên: giữ nguyên giọng của máy
export const STYLES = {
  cute:    { label: '🐶 Đáng yêu', rate: 0.9,  pitch: { nu: 1.12, nam: 1.08, namFromNu: 0.96, nuFromNam: 1.3 }, server: { rate: 0.92, pitch: 1.08 } },
  soft:    { label: '🌙 Nhẹ nhàng', rate: 0.86, pitch: { nu: 1.05, nam: 1.0,  namFromNu: 0.9,  nuFromNam: 1.22 }, server: { rate: 0.88, pitch: 1.03 } },
  natural: { label: '🙂 Tự nhiên', rate: 0.93, pitch: { nu: 1,    nam: 1,    namFromNu: 0.86, nuFromNam: 1.14 }, server: { rate: 0.94, pitch: 1 } },
};
let curStyle = null; // chất giọng riêng cho một lần đọc (VD: phát âm tên IUPAC ở Bảng tuần hoàn dùng giọng tự nhiên)
const styleOf = () => STYLES[curStyle || settings.style] || STYLES.cute;

const listeners = new Set();
const emit = (type, data) => listeners.forEach((f) => f(type, data));

export const settings = Object.assign(
  { lang: 'vi', gender: 'nu', rate: 1, subs: true, engine: 'auto', style: 'cute' },
  JSON.parse(localStorage.getItem(LS_KEY) || '{}')
);
export function saveSettings(patch) {
  Object.assign(settings, patch);
  localStorage.setItem(LS_KEY, JSON.stringify(settings));
  emit('settings', settings);
}
export const on = (f) => (listeners.add(f), () => listeners.delete(f));

let serverTTS = false;
export function setServerTTS(v) { serverTTS = !!v; emit('settings', settings); }
export const engineInUse = () => (settings.engine === 'browser' || !serverTTS ? 'browser' : 'server');

// ---------- chọn giọng trình duyệt ----------
let voices = [];
const synth = window.speechSynthesis;
function loadVoices() { voices = synth ? synth.getVoices() : []; emit('voices', voices); }
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

function genderOf(v) { if (MALE.test(v.name)) return 'nam'; if (FEMALE.test(v.name)) return 'nu'; return '?'; }
function quality(v) {
  let s = 0;
  if (/natural|neural|online/i.test(v.name)) s += 60;   // Edge: "Microsoft HoaiMy Online (Natural)" — giọng thần kinh, mềm nhất
  if (/premium|enhanced|siri/i.test(v.name)) s += 40;   // iPhone/Mac: "Linh (Nâng cao)", giọng tải thêm chất lượng cao
  if (/nâng cao|cao cấp/i.test(v.name)) s += 40;
  if (/google/i.test(v.name)) s += 25;
  if (/compact/i.test(v.name)) s -= 10;
  if (NOVELTY.test(v.name)) s -= 500;
  return s;
}
export function pickVoice(lang = settings.lang, gender = settings.gender) {
  const pref = lang === 'vi' ? /^vi/i : /^en/i;
  const cands = voices.filter((v) => pref.test(v.lang));
  if (!cands.length) return { voice: null, genderMatch: false };
  const scored = cands.map((v) => ({ v, g: genderOf(v), s: quality(v) + (genderOf(v) === gender ? 100 : 0) + (lang === 'en' && /en-US/i.test(v.lang) ? 3 : 0) }));
  scored.sort((a, b) => b.s - a.s);
  return { voice: scored[0].v, genderMatch: scored[0].g === gender || (scored[0].g === '?' && gender === 'nu') };
}
export function voiceReport() {
  if (engineInUse() === 'server') return { ok: true, text: 'Giọng thần kinh (máy chủ) – tự nhiên nhất' };
  const { voice, genderMatch } = pickVoice();
  if (!voice) return { ok: false, text: settings.lang === 'vi' ? 'Máy chưa có giọng tiếng Việt nên Puppy sẽ hiện phụ đề để bạn đọc. Muốn nghe giảng: mở trang bằng Microsoft Edge, hoặc cài giọng Tiếng Việt cho máy.' : 'No English voice found on this device.' };
  return { ok: genderMatch, text: voice.name + ' · ' + styleOf().label.replace(/^\S+\s/, '') + (genderMatch ? '' : ' · máy không có giọng ' + (settings.gender === 'nam' ? 'nam' : 'nữ') + ', Puppy chỉnh cao độ nhẹ để gần giống') };
}

// ---------- phát ----------
let token = 0;
let curRate = 1;     // tốc độ của lần đọc hiện tại (mặc định = cài đặt của HS)
let current = null;  // { audio } hoặc { utt } — giữ tham chiếu để Chrome không "dọn rác" mất sự kiện onend
const sleep = (ms, t) => new Promise((r) => setTimeout(r, ms)).then(() => t === token);

// Đọc MỘT câu trọn vẹn; báo vị trí đang đọc (nếu trình duyệt hỗ trợ) để tô phụ đề theo lời
function speakSentence(s, voice, rate, pitch, lang, onPos) {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(s.say);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || (lang === 'vi' ? 'vi-VN' : 'en-US');
    u.rate = Math.max(0.5, Math.min(2, rate));
    u.pitch = Math.max(0.5, Math.min(2, pitch));
    u.volume = 1;
    let done = false;
    const fin = () => { if (done) return; done = true; clearTimeout(guard); emit('mouth', false); resolve(); };
    u.onstart = () => emit('mouth', true);
    u.onboundary = (e) => { if (typeof e.charIndex === 'number') onPos(e.charIndex); emit('word'); };
    u.onend = u.onerror = fin;
    current = { utt: u };
    if (synth.paused) synth.resume();
    synth.speak(u);
    // lưới an toàn khi trình duyệt "quên" báo onend (khoảng 0,15 giây/kí tự ở tốc độ 1 là rất dư)
    const guard = setTimeout(fin, 4000 + (s.say.length * 150) / u.rate);
  });
}

// Máy KHÔNG có giọng của ngôn ngữ đang giảng (thường gặp: Chrome trên Windows chưa cài giọng Việt):
// không để giọng tiếng Anh đọc sai tiếng Việt → chỉ hiện phụ đề, chạy theo tốc độ đọc.
let warnedNoVoice = false;
async function playSilent(sentences, t, lang) {
  if (!warnedNoVoice) { warnedNoVoice = true; emit('novoice', { lang }); }
  for (let si = 0; si < sentences.length; si++) {
    const s = sentences[si];
    emit('sentence', { index: si, total: sentences.length, sentence: s });
    const n = Math.max(1, s.chunks.length);
    const total = Math.max(1400, (s.say.length * 68) / (curRate * (s.rate || 1)));
    for (let ci = 0; ci < n; ci++) {
      emit('chunk', { sentence: si, chunk: ci });
      if (!(await sleep(total / n, t))) return false;
    }
    if (si < sentences.length - 1 && !(await sleep(Math.max(250, s.pauseAfter || 0) / curRate, t))) return false;
  }
  return true;
}
export const hasVoiceFor = (lang = settings.lang) => !voices.length || !!pickVoice(lang).voice;

async function playBrowser(sentences, t, lang) {
  const { voice, genderMatch } = pickVoice(lang);
  if (!voice && voices.length) return playSilent(sentences, t, lang);
  // Cao độ cố định cho cả lượt đọc (theo chất giọng đã chọn) → không làm méo thanh điệu; không rung ngẫu nhiên.
  const st = styleOf();
  const pitch = genderMatch ? st.pitch[settings.gender] : settings.gender === 'nam' ? st.pitch.namFromNu : st.pitch.nuFromNam;
  const baseRate = curRate * st.rate * (lang === 'en' ? 0.99 : 1);
  // Lượt đọc đầu tiên phải gọi NGAY trong lần bấm (iPhone chặn lời đọc không xuất phát từ thao tác của người dùng)
  for (let si = 0; si < sentences.length; si++) {
    const s = sentences[si];
    emit('sentence', { index: si, total: sentences.length, sentence: s });
    let lastChunk = -1;
    await speakSentence(s, voice, baseRate * s.rate, pitch, lang, (pos) => {
      const ci = s.chunks.findIndex((c) => pos >= c.from && pos < Math.max(c.to, c.from + 1));
      if (ci >= 0 && ci !== lastChunk) { lastChunk = ci; emit('chunk', { sentence: si, chunk: ci }); }
    });
    if (t !== token) return false;
    if (si < sentences.length - 1 && s.pauseAfter && !(await sleep(s.pauseAfter / curRate, t))) return false;
  }
  return true;
}

// ---------- giọng máy chủ: tải trước câu kế tiếp, ghép khít theo khoảng nghỉ đã định ----------
const audioCache = new Map();
function fetchSentenceAudio(raw, lang) {
  const style = curStyle || settings.style;
  const key = [raw, lang, settings.gender, style, curRate].join('|');
  if (!audioCache.has(key)) {
    audioCache.set(key, fetch('/api/tts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: raw, lang, gender: settings.gender, rate: curRate, style }),
    }).then((r) => { if (!r.ok) throw new Error('tts ' + r.status); return r.blob(); }).then((b) => URL.createObjectURL(b))
      .catch((e) => { audioCache.delete(key); throw e; }));
  }
  return audioCache.get(key);
}
function prepareAudio(url) {
  const a = new Audio();
  a.preload = 'auto';
  a.src = url;
  return a;
}

async function playServer(sentences, t, lang) {
  let next = fetchSentenceAudio(sentences[0].raw, lang).then(prepareAudio);
  for (let i = 0; i < sentences.length; i++) {
    const a = await next;
    if (sentences[i + 1]) { next = fetchSentenceAudio(sentences[i + 1].raw, lang).then(prepareAudio); next.catch(() => {}); }
    if (t !== token) return false;
    emit('sentence', { index: i, total: sentences.length, sentence: sentences[i] });
    await new Promise((resolve) => {
      current = { audio: a };
      a.onplay = () => emit('mouth', true);
      a.onended = a.onerror = a.onpause = () => { emit('mouth', false); resolve(); };
      a.play().catch(resolve);
    });
    if (t !== token) return false;
    if (i < sentences.length - 1 && !(await sleep(sentences[i].gap / curRate, t))) return false;
  }
  return true;
}

export async function speak(script, { lang = settings.lang, rate, style } = {}) {
  stop();
  const t = ++token;
  curRate = rate ? settings.rate * rate : settings.rate;
  curStyle = STYLES[style] ? style : null;
  const sentences = plan(script, lang);
  if (!sentences.length) return true;
  emit('start', { sentences });
  let done = false;
  try {
    if (engineInUse() === 'server') {
      try { done = await playServer(sentences, t, lang); }
      catch (e) { console.warn('TTS máy chủ lỗi, chuyển sang giọng trình duyệt', e); if (t === token) done = await playBrowser(sentences, t, lang); }
    } else if (synth) {
      done = await playBrowser(sentences, t, lang);
    }
  } finally {
    if (t === token) { emit('end', { done }); emit('mouth', false); }
  }
  return done;
}

export function stop() {
  token++;
  if (synth) synth.cancel();
  if (current?.audio) current.audio.pause();
  current = null;
  emit('end', { done: false });
  emit('mouth', false);
}
export const isSupported = () => !!synth || serverTTS;
