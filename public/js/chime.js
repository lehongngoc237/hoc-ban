// chime.js — tiếng "ting" nhẹ khi bấm nguyên tố (thay cho thư viện Tone.js của mã gốc, dùng Web Audio có sẵn).
let ctx = null;
let enabled = true;
export const setChime = (v) => { enabled = v; };
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // C5 D5 E5 G5 A5 C6 như bản gốc
export function chime(z = 1) {
  if (!enabled) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = NOTES[(z - 1) % NOTES.length];
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.5);
  } catch {}
}
