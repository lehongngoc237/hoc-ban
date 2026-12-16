// chime.js — tiếng "ting" khi bấm nguyên tố (thay cho thư viện Tone.js của mã gốc).
// Nay phát qua sound.js (kalimba tự tổng hợp, không lời) nên theo đúng cài đặt "Âm thanh khi bấm" và âm lượng.
import * as Sound from './sound.js';
let enabled = true;
export const setChime = (v) => { enabled = v; };
const NOTES = [72, 74, 76, 79, 81, 84]; // C5 D5 E5 G5 A5 C6 như bản gốc
export function chime(z = 1) {
  if (!enabled) return;
  Sound.play('chime', { midi: NOTES[(Math.max(1, z) - 1) % NOTES.length] });
}
