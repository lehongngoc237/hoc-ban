// voice.js — Puppy nói: chọn giọng (Nam/Nữ, Việt/Anh), tốc độ, phụ đề.
// Hai bộ máy:
//  1) "server": giọng thần kinh (Azure Neural) qua /api/tts, có SSML ngữ điệu — tự nhiên nhất.
//  2) "browser": Web Speech API của trình duyệt + bộ lập ngữ điệu (nhấn nhá, ngắt nghỉ, lên/xuống giọng).
import { plan } from './speech-text.js';

const LS_KEY = 'goc-phan-tu.voice';
const FEMALE = /hoaimy|hoài\s*my|female|woman|\bnữ\b|samantha|jenny|aria|\bava\b|emma|michelle|zira|susan|karen|moira|tessa|victoria|allison|serena|libby|sonia|natasha|salli|joanna|kendra|kimberly|\bivy\b|nicole|catherine|hazel|fiona|linh|google tiếng việt|google us english/i;
const MALE = /namminh|nam\s*minh|\bmale\b|\bman\b|daniel|\bguy\b|davis|andrew|brian|christopher|\beric\b|roger|steffan|ryan|thomas|\balex\b|\bfred\b|aaron|arthur|oliver|matthew|joey|justin|george|david|\bmark\b|james|english male/i;

const listeners = new Set();
const emit = (type, data) => listeners.forEach((f) => f(type, data));

export const settings = Object.assign(
  { lang: 'vi', gender: 'nu', rate: 1, subs: true, engine: 'auto' },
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
  if (/natural|neural|online/i.test(v.name)) s += 60; // Edge: "Microsoft HoaiMy Online (Natural)"
  if (/google/i.test(v.name)) s += 25;
  if (/premium|enhanced/i.test(v.name)) s += 30;
  if (v.localService === false) s += 5;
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
  if (!voice) return { ok: false, text: settings.lang === 'vi' ? 'Máy chưa có giọng tiếng Việt. Hãy dùng Microsoft Edge hoặc Chrome.' : 'No English voice found on this device.' };
  return { ok: genderMatch, text: voice.name + (genderMatch ? '' : ' · máy không có giọng ' + (settings.gender === 'nam' ? 'nam' : 'nữ') + ', Puppy chỉnh cao độ để gần giống') };
}

// ---------- phát ----------
let token = 0;
let curRate = 1; // tốc độ của lần đọc hiện tại (mặc định = cài đặt của HS)
let current = null; // { audio }
const sleep = (ms, t) => new Promise((r) => setTimeout(r, ms)).then(() => t === token);

function speakChunk(text, voice, rate, pitch, lang) {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || (lang === 'vi' ? 'vi-VN' : 'en-US');
    u.rate = Math.max(0.5, Math.min(2, rate));
    u.pitch = Math.max(0.1, Math.min(2, pitch));
    u.onstart = () => emit('mouth', true);
    u.onboundary = () => emit('word');
    u.onend = u.onerror = () => { emit('mouth', false); resolve(); };
    synth.speak(u);
    // Chrome đôi khi "treo" utterance dài: hẹn giờ an toàn
    setTimeout(resolve, 2000 + text.length * 180);
  });
}

async function playBrowser(sentences, t, lang) {
  const { voice, genderMatch } = pickVoice(lang);
  let basePitch = settings.gender === 'nam' ? 0.92 : 1.06;
  if (!genderMatch) basePitch = settings.gender === 'nam' ? 0.72 : 1.25; // giả lập khi máy thiếu giọng
  const baseRate = curRate * (lang === 'vi' ? 0.96 : 0.95);
  for (let si = 0; si < sentences.length; si++) {
    const s = sentences[si];
    emit('sentence', { index: si, total: sentences.length, sentence: s });
    for (let ci = 0; ci < s.chunks.length; ci++) {
      const c = s.chunks[ci];
      if (c.pauseBefore && !(await sleep(c.pauseBefore, t))) return false;
      emit('chunk', { sentence: si, chunk: ci });
      await speakChunk(c.say, voice, baseRate * c.rate, basePitch * c.pitch, lang);
      if (t !== token) return false;
      if (!(await sleep(c.pauseAfter / curRate, t))) return false;
    }
  }
  return true;
}

const audioCache = new Map();
function fetchSentenceAudio(raw, lang) {
  const key = [raw, lang, settings.gender, curRate].join('|');
  if (!audioCache.has(key)) {
    audioCache.set(key, fetch('/api/tts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: raw, lang, gender: settings.gender, rate: curRate }),
    }).then((r) => { if (!r.ok) throw new Error('tts ' + r.status); return r.blob(); }).then((b) => URL.createObjectURL(b)));
  }
  return audioCache.get(key);
}

async function playServer(script, sentences, t, lang) {
  // Gửi từng câu (giữ nguyên cú pháp *nhấn*) để phụ đề khớp từng câu
  const raws = script.split('||').flatMap((p) => p.match(/[^.!?…]+(?:[.!?…]+|$)/g) || []).map((s) => s.trim()).filter(Boolean);
  for (let i = 0; i < raws.length; i++) {
    const url = await fetchSentenceAudio(raws[i], lang);
    if (raws[i + 1]) fetchSentenceAudio(raws[i + 1], lang).catch(() => {});
    if (t !== token) return false;
    emit('sentence', { index: i, total: raws.length, sentence: sentences[i] || { text: raws[i], chunks: [] } });
    await new Promise((resolve) => {
      const a = new Audio(url);
      current = { audio: a };
      a.onplay = () => emit('mouth', true);
      a.onended = a.onerror = a.onpause = () => { emit('mouth', false); resolve(); };
      a.play().catch(resolve);
    });
    if (t !== token) return false;
  }
  return true;
}

export async function speak(script, { lang = settings.lang, rate } = {}) {
  stop();
  const t = ++token;
  curRate = rate ? settings.rate * rate : settings.rate;
  const sentences = plan(script, lang);
  emit('start', { sentences });
  let done = false;
  try {
    if (engineInUse() === 'server') {
      try { done = await playServer(script, sentences, t, lang); }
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
  if (current?.audio) { current.audio.pause(); current = null; }
  emit('end', { done: false });
  emit('mouth', false);
}
export const isSupported = () => !!synth || serverTTS;
