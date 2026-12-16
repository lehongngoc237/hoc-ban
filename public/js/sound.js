// sound.js — Âm thanh của Học Bàn. 100% nhạc KHÔNG LỜI, tự tổng hợp bằng Web Audio ngay trong trình duyệt
// (không tải file, không vướng bản quyền, không tốn dung lượng).
//  • Trang đăng nhập: nhạc chờ vui tươi "Lá thư vui" (giai điệu soạn sẵn, 112 nhịp/phút, Đô trưởng).
//  • Trong trang: nhạc nền nhẹ "Góc học bài" (74 nhịp/phút, Fa trưởng) – hợp âm êm, giai điệu kalimba tự biến tấu nên không lặp nhàm.
//  • Bấm nút / thao tác: âm phản hồi ngắn hợp với từng việc (chọn, đúng, sai, gợi ý, mở, đóng, sang trang, mở khóa…).
//  • Puppy nói → nhạc nền tự nhỏ lại. Ẩn tab → tạm dừng. Cài đặt (bật/tắt, âm lượng) lưu trên máy.
// Trình duyệt chỉ cho phát tiếng sau lần chạm/bấm đầu tiên của người dùng, nên nhạc bắt đầu từ lúc đó.

const LS = 'hoc-ban.sound';
const DEF = { music: true, sfx: true, musicVol: 0.5, sfxVol: 0.7 };
export const prefs = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(LS) || '{}') }; } catch { return { ...DEF }; } })();
const listeners = new Set();
export const onChange = (f) => (listeners.add(f), () => listeners.delete(f));
export function setPrefs(patch) {
  Object.assign(prefs, patch);
  try { localStorage.setItem(LS, JSON.stringify(prefs)); } catch {}
  applyLevels();
  if ('music' in patch) { if (prefs.music) wake().then(startMusic); else { stopMusic(); napLater(); } }
  listeners.forEach((f) => f(prefs));
}

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const TAU = Math.PI * 2;
// số ngẫu nhiên có hạt giống: âm cụ tạo ra giống nhau ở mọi lần mở trang
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ================= BỘ MÁY ÂM THANH (dùng được cho AudioContext thường và OfflineAudioContext) =================
class Engine {
  constructor(ctx) {
    this.ctx = ctx;
    const c = ctx;
    const G = (v = 1) => { const g = c.createGain(); g.gain.value = v; return g; };
    this.out = c.createDynamicsCompressor();
    this.out.threshold.value = -16; this.out.knee.value = 10; this.out.ratio.value = 3; this.out.attack.value = 0.004; this.out.release.value = 0.25;
    this.master = G(0.9);
    this.master.connect(this.out).connect(c.destination);
    // NHẠC – tiếng khô: musicBus → scene (chuyển cảnh) → duck (Puppy nói) → vol → master
    //       – tiếng vang: musicWet → (bản sao scene/duck/vol) → hộp vang chung
    this.musicBus = G(); this.scene = G(0); this.duckG = G(); this.musicVol = G();
    this.musicBus.connect(this.scene).connect(this.duckG).connect(this.musicVol).connect(this.master);
    this.musicWet = G(); this.sceneW = G(0); this.duckW = G(); this.musicVolW = G();
    // ÂM PHẢN HỒI: sfxBus → vol → master; sfxWet → (bản sao vol) → hộp vang chung
    this.sfxBus = G(); this.sfxVol = G();
    this.sfxBus.connect(this.sfxVol).connect(this.master);
    this.sfxWet = G(); this.sfxVolW = G();
    // MỘT hộp vang (convolver) dùng chung cho nhạc và âm phản hồi → nhẹ máy
    this.convIn = c.createGain(); this.convIn.channelCount = 1; this.convIn.channelCountMode = 'explicit';
    this.musicWet.connect(this.sceneW).connect(this.duckW).connect(this.musicVolW).connect(this.convIn);
    this.sfxWet.connect(this.sfxVolW).connect(this.convIn);
    this.rev = c.createConvolver(); this.rev.normalize = true; this.rev.buffer = this.makeIR(1.8);
    this.convIn.connect(this.rev).connect(G(0.34)).connect(this.master);
    this.groups = new Map();
    this.buf = this.makeInstruments();
  }
  // nhóm gửi vang: mọi nốt cùng mức vang dùng chung một nút (ít nút hơn, nhẹ máy)
  group(bus, send) {
    const k = `${bus}:${Math.round(send * 20)}`;
    let g = this.groups.get(k);
    if (!g) {
      g = this.ctx.createGain();
      g.connect(bus === 'music' ? this.musicBus : this.sfxBus);
      const lv = Math.round(send * 20) / 20;
      if (lv > 0) { const w = this.ctx.createGain(); w.gain.value = lv; g.connect(w).connect(bus === 'music' ? this.musicWet : this.sfxWet); }
      this.groups.set(k, g);
    }
    return g;
  }
  setScene(v, t, ramp = 0) {
    for (const g of [this.scene.gain, this.sceneW.gain]) {
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
      if (ramp) g.linearRampToValueAtTime(v, t + ramp); else g.setValueAtTime(v, t);
    }
  }
  rampScene(v, at) { for (const g of [this.scene.gain, this.sceneW.gain]) g.linearRampToValueAtTime(v, at); }

  // ---------- tạo mẫu âm cụ ----------
  render(secs, fn, seed = 1) {
    const sr = this.ctx.sampleRate, n = Math.ceil(secs * sr);
    const b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = rng(seed);
    for (let i = 0; i < n; i++) d[i] = fn(i / sr, r);
    return this.norm(b, d);
  }
  norm(b, d, peak = 0.9) {
    let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
    const k = m ? peak / m : 1, fade = Math.min(d.length, Math.round(0.04 * this.ctx.sampleRate));
    for (let i = 0; i < d.length; i++) d[i] *= k;
    for (let i = 0; i < fade; i++) d[d.length - 1 - i] *= i / fade;
    return b;
  }
  makeIR(secs) {
    const sr = this.ctx.sampleRate, n = Math.ceil(secs * sr), b = this.ctx.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch), r = rng(7 + ch * 13);
      let y = 0; const pre = Math.round(0.018 * sr);
      for (let i = pre; i < n; i++) {
        const t = (i - pre) / sr;
        y += 0.42 * ((r() * 2 - 1) - y);              // làm tối tiếng vang một chút
        d[i] = y * Math.exp(-t / 0.55) * (1 - t / secs);
      }
    }
    return b;
  }
  makeInstruments() {
    const B = {};
    // kalimba / hộp nhạc – gốc C5
    const fk = mtof(72);
    B.kal = { base: 72, b: this.render(1.8, (t, r) => (1 - Math.exp(-t / 0.0015)) * (
      Math.sin(TAU * fk * t) * Math.exp(-t / 1.1) + 0.32 * Math.sin(TAU * fk * 2.01 * t) * Math.exp(-t / 0.32)
      + 0.15 * Math.sin(TAU * fk * 5.43 * t) * Math.exp(-t / 0.06) + 0.05 * Math.sin(TAU * fk * 8.9 * t) * Math.exp(-t / 0.025))
      + (r() * 2 - 1) * Math.exp(-t / 0.0015) * 0.08, 3) };
    // chuông glockenspiel – gốc C6
    const fg = mtof(84), P = [[1, 1, 1.6], [2.76, 0.28, 0.45], [5.4, 0.12, 0.18], [8.93, 0.05, 0.08]];
    B.glk = { base: 84, b: this.render(2.0, (t) => (1 - Math.exp(-t / 0.001)) * P.reduce((s, [h, a, d]) => s + a * Math.sin(TAU * fg * h * t) * Math.exp(-t / d), 0)) };
    // dây gảy (đàn hạc/guitar nylon) – Karplus-Strong, gốc C4
    B.pluck = { base: 60, b: this.karplus(mtof(60), 1.7) };
    // piano điện êm (FM) – gốc C4
    const fe = mtof(60);
    B.ep = { base: 60, b: this.render(2.6, (t) => {
      const I = 1.5 * Math.exp(-t / 0.5) + 0.22;
      return (1 - Math.exp(-t / 0.004)) * Math.exp(-t / 1.4) * (Math.sin(TAU * fe * t + I * Math.sin(TAU * fe * t)) + 0.09 * Math.sin(TAU * fe * 7 * t) * Math.exp(-t / 0.04));
    }) };
    // bass gảy mềm – gốc C2
    const fb = mtof(36);
    B.bass = { base: 36, b: this.render(1.6, (t) => (1 - Math.exp(-t / 0.006)) * Math.exp(-t / 0.7) * (Math.sin(TAU * fb * t) + 0.45 * Math.sin(TAU * fb * 2 * t) * Math.exp(-t / 0.3) + 0.2 * Math.sin(TAU * fb * 3 * t) * Math.exp(-t / 0.12) + 0.08 * Math.sin(TAU * fb * 4 * t) * Math.exp(-t / 0.08))) };
    // mõ gỗ (tiếng "tách" khi bấm) – gốc E5
    const fw = mtof(76);
    B.wood = { base: 76, b: this.render(0.25, (t, r) => (1 - Math.exp(-t / 0.0007)) * (Math.sin(TAU * fw * t) * Math.exp(-t / 0.035) + 0.5 * Math.sin(TAU * fw * 2.48 * t) * Math.exp(-t / 0.018)) + (r() * 2 - 1) * Math.exp(-t / 0.002) * 0.3, 5) };
    // bong bóng "póp"
    let ph = 0;
    B.pop = { base: 72, b: this.render(0.2, (t) => { const f = 300 + 900 * (1 - Math.exp(-t / 0.03)); ph += TAU * f / this.ctx.sampleRate; return (1 - Math.exp(-t / 0.002)) * Math.exp(-t / 0.05) * Math.sin(ph); }) };
    // trống nhẹ: lắc (shaker), kick mềm, búng tay
    let px = 0;
    B.shk = { base: 60, b: this.render(0.12, (t, r) => { const x = r() * 2 - 1, y = x - px; px = x; return (1 - Math.exp(-t / 0.006)) * Math.exp(-t / 0.03) * y; }, 9) };
    let pk = 0;
    B.kick = { base: 60, b: this.render(0.4, (t) => { pk += TAU * (48 + 70 * Math.exp(-t / 0.03)) / this.ctx.sampleRate; return Math.exp(-t / 0.16) * Math.sin(pk); }) };
    let a1 = 0, a2 = 0;
    B.snap = { base: 60, b: this.render(0.1, (t, r) => { const x = r() * 2 - 1, y1 = x - a1; a1 = x; const y2 = y1 - a2; a2 = y1; return Math.exp(-t / 0.012) * y2 + 0.3 * Math.sin(TAU * 1800 * t) * Math.exp(-t / 0.01); }, 11) };
    // pad: 2 sóng răng cưa lệch nhau 7 cent, qua lọc trầm 2 tầng (≈ 900 Hz) – gốc C5, dài 7 giây (âm lượng đều, đường bao do nút gain tạo)
    {
      const sr = this.ctx.sampleRate, n = Math.ceil(7 * sr), b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
      const f1 = mtof(72) * 2 ** (-7 / 1200), f2 = mtof(72) * 2 ** (7 / 1200), a = 1 - Math.exp(-TAU * 900 / sr);
      let p1 = 0, p2 = 0.37, y1 = 0, y2 = 0;
      for (let i = 0; i < n; i++) {
        p1 += f1 / sr; p1 -= Math.floor(p1); p2 += f2 / sr; p2 -= Math.floor(p2);
        const x = (p1 * 2 - 1) + (p2 * 2 - 1);
        y1 += a * (x - y1); y2 += a * (y1 - y2);
        d[i] = y2 * Math.min(1, i / (0.02 * sr));
      }
      B.pad = { base: 72, b: this.norm(b, d, 0.7) };
    }
    // tiếng ồn trắng cho tiếng "vút" (lọc quét)
    B.noise = { base: 60, b: this.render(1.5, (t, r) => r() * 2 - 1, 21) };
    return B;
  }
  karplus(f, secs) {
    const sr = this.ctx.sampleRate, n = Math.ceil(secs * sr), N = Math.max(2, Math.round(sr / f - 0.5));
    const b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = rng(4);
    let prev = 0;
    for (let i = 0; i < N; i++) { prev = prev * 0.55 + (r() * 2 - 1) * 0.45; d[i] = prev; }
    for (let i = N; i < n; i++) d[i] = 0.4975 * (d[i - N] + (i - N - 1 >= 0 ? d[i - N - 1] : 0));
    return this.norm(b, d);
  }

  // ---------- phát một nốt ----------
  note(inst, midi, t, { vel = 0.5, bus = 'music', pan = 0, send = 0.25, dur = 0, rate = 0 } = {}) {
    const I = this.buf[inst]; if (!I) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = I.b;
    s.playbackRate.value = rate || 2 ** ((midi - I.base) / 12);
    g.gain.value = vel;
    let node = s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(this.group(bus, send));
    s.start(Math.max(t, c.currentTime));
    if (dur) { g.gain.setValueAtTime(vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.3); s.stop(t + dur + 0.35); }
  }
  // tiếng "vút": ồn trắng qua bộ lọc dải quét tần số
  swish(t, { from = 600, to = 3000, dur = 0.25, vel = 0.15, q = 1.2, bus = 'sfx' } = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.buf.noise.b;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.group(bus, 0.1));
    s.start(t); s.stop(t + dur + 0.05);
  }
  // pad (nền hợp âm kéo dài, rất nhẹ)
  pad(notes, t, dur, vel = 0.03) {
    const c = this.ctx, g = c.createGain(), I = this.buf.pad;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 1.4); g.gain.setValueAtTime(vel, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.6);
    g.connect(this.group('music', 0.6));
    for (const m of notes) {
      const s = c.createBufferSource(); s.buffer = I.b; s.playbackRate.value = 2 ** ((m - I.base) / 12);
      s.connect(g); s.start(t); s.stop(t + dur + 1.7);
    }
  }
}

// ================= NHẠC =================
const CH = { C: [0, 4, 7], G: [7, 11, 2], Am: [9, 0, 4], F: [5, 9, 0], Em: [4, 7, 11], Dm: [2, 5, 9] };
const _ = null; // giữ nốt
// "Lá thư vui" – nhạc chờ trang đăng nhập (Đô trưởng). Mỗi ô = 1 móc đơn.
const MEL_A = [
  [76, 79, 84, _, 83, 84, 79, _], [74, _, 79, _, 77, 76, 74, _], [72, 76, 81, _, 79, 81, 76, _], [77, _, 81, 79, 77, _, 76, 74],
  [76, 79, 84, _, 86, 84, 79, _], [83, _, 86, 83, 79, _, 81, 83], [84, 81, 77, _, 79, 81, 76, 74], [83, _, 81, 79, 74, _, _, 0],
];
const MEL_B = [
  [81, _, 84, _, 81, 79, 77, _], [79, _, 83, _, 81, 79, 74, _], [76, 79, 83, _, 81, 79, 76, _], [81, _, _, 79, 76, _, 72, _],
  [74, 77, 81, _, 84, 81, 77, _], [79, 83, 86, _, 84, 83, 81, 79], [76, _, 79, 84, 88, _, 86, 84], [84, _, _, _, 0, 0, 0, 0],
];
const CH_A = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'];
const CH_B = ['F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'C'];
const bassOf = (pc) => 40 + ((pc + 8) % 12); // E2…D#3

const LOGIN = {
  name: 'login', bpm: 112, level: 1,
  step(E, i, t) {
    const sd = 60 / this.bpm / 2, bar = Math.floor(i / 8), s = i % 8;
    let chord, mel = null, sec = -1, idx = 0;
    if (bar < 2) chord = ['C', 'G'][bar];
    else { const k = (bar - 2) % 32; sec = Math.floor(k / 8); idx = k % 8; chord = (sec === 2 ? CH_B : CH_A)[idx]; mel = (sec === 2 ? MEL_B : MEL_A)[idx]; }
    const pcs = CH[chord], root = pcs[0];
    // giai điệu
    if (mel && mel[s]) {
      const m = mel[s], acc = s % 4 === 0 ? 0.08 : 0;
      if (sec === 3) { E.note('glk', m + 12, t, { vel: 0.2 + acc, send: 0.3 }); E.note('kal', m, t, { vel: 0.3 + acc }); }
      else E.note('kal', m, t, { vel: 0.46 + acc, send: 0.22 });
      if (sec === 1) E.note('glk', m + 12, t + 0.004, { vel: 0.12, send: 0.35 });
      if (Math.random() < 0.06 && s % 2 === 0) E.note('kal', m + 2, t - sd * 0.25, { vel: 0.16 }); // nốt láy
    }
    // rải hợp âm (đàn gảy)
    const v = [root, pcs[1], pcs[2]].map((pc) => 55 + ((pc - 7 + 12) % 12)); v.sort((a, b) => a - b); v.push(v[0] + 12);
    const pat = [0, 1, 2, 1, 3, 2, 1, 2];
    if (sec !== 2 || s % 2 === 0) E.note('pluck', v[pat[s]], t, { vel: s % 4 === 0 ? 0.3 : 0.2, pan: s % 2 ? 0.25 : -0.25, send: 0.2 });
    // bass
    const bm = bassOf(root);
    if (s === 0) E.note('bass', bm, t, { vel: 0.45, send: 0.05, dur: sd * 3.6 });
    if (s === 4) E.note('bass', bm + 7 > 52 ? bm - 5 : bm + 7, t, { vel: 0.34, send: 0.05, dur: sd * 2.6 });
    if (s === 6 && idx === 7) E.note('bass', bm + 2, t, { vel: 0.3, send: 0.05, dur: sd * 1.6 });
    // nhịp nhẹ
    if (bar >= 2) {
      if (sec !== 2 || s % 2) E.note('shk', 60, t, { vel: s % 2 ? 0.16 : 0.08, pan: 0.3, send: 0 });
      if (sec !== 2 && (s === 0 || s === 4)) E.note('kick', 60, t, { vel: 0.24, send: 0 });
      if ((sec === 1 || sec === 3) && (s === 2 || s === 6)) E.note('snap', 60, t, { vel: 0.16, pan: -0.2, send: 0.12 });
    }
  },
};

// "Góc học bài" – nhạc nền trong trang (Fa trưởng, êm, thưa nốt)
const SITE_CH = {
  Fmaj9: { bass: 41, ep: [53, 57, 60, 64, 67], pcs: [5, 9, 0, 4, 7] },
  Dm9: { bass: 50, ep: [53, 57, 60, 64], pcs: [2, 5, 9, 0, 4] },
  Bbmaj7: { bass: 46, ep: [53, 57, 62, 65], pcs: [10, 2, 5, 9] },
  C7sus: { bass: 48, ep: [55, 58, 60, 65], pcs: [0, 5, 7, 10] },
  Am7: { bass: 45, ep: [55, 60, 64, 67], pcs: [9, 0, 4, 7] },
  Gm9: { bass: 43, ep: [53, 57, 58, 62], pcs: [7, 10, 2, 5, 9] },
};
const SITE_PROG = ['Fmaj9', 'Dm9', 'Bbmaj7', 'C7sus', 'Fmaj9', 'Dm9', 'Bbmaj7', 'C7sus', 'Bbmaj7', 'Am7', 'Gm9', 'C7sus', 'Fmaj9', 'Dm9', 'Bbmaj7', 'C7sus'];
const PENT = [72, 74, 77, 79, 81, 84, 86, 89];
const SITE = {
  name: 'site', bpm: 74, level: 0.55,
  pos: 3,
  step(E, i, t) {
    const sd = 60 / this.bpm / 2, bar = Math.floor(i / 8), s = i % 8;
    const c = SITE_CH[SITE_PROG[bar % SITE_PROG.length]];
    const inPhrase = bar % 4;
    if (s === 0) {
      c.ep.forEach((m, k) => E.note('ep', m, t + k * 0.018, { vel: 0.2, send: 0.3, dur: sd * 7.2 }));
      E.pad(c.ep.slice(-3).map((m) => m + 12), t, sd * 8, 0.018);
      E.note('bass', c.bass, t, { vel: 0.32, send: 0.05, dur: sd * 5.5 });
    }
    if (s === 5 && Math.random() < 0.35) c.ep.slice(-3).forEach((m, k) => E.note('ep', m, t + k * 0.015, { vel: 0.11, send: 0.3, dur: sd * 2.6 }));
    if (s === 6 && Math.random() < 0.3) E.note('bass', c.bass + 7 > 55 ? c.bass - 5 : c.bass + 7, t, { vel: 0.2, send: 0.05, dur: sd * 1.6 });
    // giai điệu kalimba tự biến tấu (ngũ cung Fa trưởng, đi từng bước nhỏ)
    const act = [1, 0.85, 0.6, 0.22][inPhrase];
    const p = [0.42, 0.12, 0.3, 0.12, 0.36, 0.1, 0.24, 0.06][s] * act;
    if (Math.random() < p) {
      const mv = [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)];
      this.pos = Math.max(0, Math.min(PENT.length - 1, this.pos + mv));
      if (s === 0 && !c.pcs.includes(PENT[this.pos] % 12)) this.pos = Math.max(0, Math.min(PENT.length - 1, this.pos + (this.pos > 3 ? -1 : 1)));
      E.note('kal', PENT[this.pos], t, { vel: 0.18 + Math.random() * 0.1, pan: (Math.random() - 0.5) * 0.4, send: 0.4 });
    }
    if (inPhrase === 3 && s === 6 && Math.random() < 0.45) E.note('glk', [89, 96, 93][Math.floor(Math.random() * 3)], t, { vel: 0.07, send: 0.6 });
  },
};
const SONGS = { login: LOGIN, site: SITE };

// ================= ÂM PHẢN HỒI THAO TÁC =================
const SFX = {
  tap: (E, t) => E.note('wood', 84 + Math.round((Math.random() - 0.5) * 3), t, { vel: 0.2, bus: 'sfx', send: 0 }),
  nav: (E, t) => { E.swish(t, { from: 500, to: 2600, dur: 0.2, vel: 0.1 }); E.note('kal', 88, t + 0.04, { vel: 0.2, bus: 'sfx', send: 0.2 }); },
  flip: (E, t) => { E.swish(t, { from: 2600, to: 700, dur: 0.22, vel: 0.12, q: 0.8 }); E.note('kal', 84, t + 0.05, { vel: 0.15, bus: 'sfx', send: 0.2 }); },
  confirm: (E, t) => { E.note('kal', 79, t, { vel: 0.3, bus: 'sfx', send: 0.15 }); E.note('kal', 84, t + 0.07, { vel: 0.3, bus: 'sfx', send: 0.15 }); },
  select: (E, t, o = {}) => E.note('glk', 91 + (o.step || 0), t, { vel: 0.17, bus: 'sfx', send: 0.2 }),
  toggleOn: (E, t) => { E.note('pop', 0, t, { vel: 0.3, bus: 'sfx', send: 0, rate: 1.15 }); E.note('kal', 84, t + 0.05, { vel: 0.18, bus: 'sfx', send: 0.15 }); },
  toggleOff: (E, t) => E.note('pop', 0, t, { vel: 0.28, bus: 'sfx', send: 0, rate: 0.7 }),
  open: (E, t) => { E.note('pop', 0, t, { vel: 0.28, bus: 'sfx', send: 0, rate: 1 }); E.note('glk', 96, t + 0.05, { vel: 0.1, bus: 'sfx', send: 0.3 }); },
  close: (E, t) => E.note('pop', 0, t, { vel: 0.24, bus: 'sfx', send: 0, rate: 0.62 }),
  deny: (E, t) => { E.note('wood', 62, t, { vel: 0.3, bus: 'sfx', send: 0 }); E.note('wood', 59, t + 0.1, { vel: 0.26, bus: 'sfx', send: 0 }); },
  correct: (E, t) => {
    [84, 88, 91, 96].forEach((m, k) => E.note('glk', m, t + k * 0.055, { vel: 0.22, bus: 'sfx', send: 0.3 }));
    [72, 76, 79].forEach((m) => E.note('kal', m, t, { vel: 0.17, bus: 'sfx', send: 0.2 }));
  },
  wrong: (E, t) => { E.note('ep', 64, t, { vel: 0.32, bus: 'sfx', send: 0.15, dur: 0.18 }); E.note('ep', 60, t + 0.15, { vel: 0.3, bus: 'sfx', send: 0.15, dur: 0.35 }); },
  hint: (E, t) => { E.note('glk', 88, t, { vel: 0.16, bus: 'sfx', send: 0.3 }); E.note('glk', 84, t + 0.13, { vel: 0.15, bus: 'sfx', send: 0.3 }); },
  star: (E, t) => { E.note('glk', 91, t, { vel: 0.2, bus: 'sfx', send: 0.3 }); E.note('glk', 96, t + 0.08, { vel: 0.2, bus: 'sfx', send: 0.3 }); E.note('glk', 100, t + 0.16, { vel: 0.09, bus: 'sfx', send: 0.4 }); },
  success: (E, t) => { [72, 76, 79, 84].forEach((m, k) => E.note('kal', m, t + k * 0.07, { vel: 0.28, bus: 'sfx', send: 0.25 })); E.note('glk', 96, t + 0.3, { vel: 0.14, bus: 'sfx', send: 0.4 }); },
  soft: (E, t) => { [69, 72, 76].forEach((m, k) => E.note('kal', m, t + k * 0.09, { vel: 0.22, bus: 'sfx', send: 0.3 })); },
  fanfare: (E, t) => {
    [72, 76, 79, 84, 88].forEach((m, k) => E.note('kal', m, t + k * 0.06, { vel: 0.3, bus: 'sfx', send: 0.25 }));
    [60, 64, 67, 72].forEach((m, k) => E.note('pluck', m, t + 0.34 + k * 0.012, { vel: 0.24, bus: 'sfx', send: 0.3 }));
    E.note('bass', 48, t + 0.34, { vel: 0.26, bus: 'sfx', send: 0.1 });
    [96, 100, 103].forEach((m, k) => E.note('glk', m, t + 0.4 + k * 0.08, { vel: 0.12, bus: 'sfx', send: 0.45 }));
  },
  unlock: (E, t) => { E.swish(t, { from: 400, to: 4000, dur: 0.5, vel: 0.12 }); SFX.fanfare(E, t + 0.2); },
  island: (E, t, o = {}) => { const r = [72, 77, 79][o.i || 0] || 72; [r, r + 4, r + 7, r + 12].forEach((m, k) => E.note('kal', m, t + k * 0.05, { vel: 0.22, bus: 'sfx', send: 0.25 })); },
  login: (E, t) => { E.swish(t, { from: 500, to: 3000, dur: 0.35, vel: 0.1 }); [79, 84, 88, 91].forEach((m, k) => E.note('kal', m, t + k * 0.09, { vel: 0.3, bus: 'sfx', send: 0.25 })); E.note('glk', 96, t + 0.38, { vel: 0.14, bus: 'sfx', send: 0.45 }); },
  error: (E, t) => { E.note('ep', 62, t, { vel: 0.3, bus: 'sfx', send: 0.12, dur: 0.15 }); E.note('ep', 58, t + 0.13, { vel: 0.28, bus: 'sfx', send: 0.12, dur: 0.3 }); },
  pop: (E, t, o = {}) => E.note('pop', 0, t, { vel: 0.26, bus: 'sfx', send: 0, rate: 0.9 + (o.step || 0) * 0.04 }),
  popDown: (E, t) => E.note('pop', 0, t, { vel: 0.22, bus: 'sfx', send: 0, rate: 0.6 }),
  pick: (E, t) => E.note('pop', 0, t, { vel: 0.2, bus: 'sfx', send: 0, rate: 1.25 }),
  drop: (E, t) => E.note('wood', 64, t, { vel: 0.22, bus: 'sfx', send: 0 }),
  notify: (E, t) => E.note('glk', 93, t, { vel: 0.1, bus: 'sfx', send: 0.35 }),
  chime: (E, t, o = {}) => E.note('kal', o.midi || 72, t, { vel: 0.3, bus: 'sfx', send: 0.25 }),
  // màn mở đầu (hòm thư – phong bì – lá thư)
  pup: (E, t) => { E.note('pop', 0, t, { vel: 0.25, bus: 'sfx', send: 0.1, rate: 1.1 }); E.note('pop', 0, t + 0.16, { vel: 0.25, bus: 'sfx', send: 0.1, rate: 1.3 }); },
  mailbox: (E, t) => { E.note('wood', 52, t, { vel: 0.32, bus: 'sfx', send: 0.1 }); E.swish(t + 0.05, { from: 900, to: 400, dur: 0.35, vel: 0.06, q: 3 }); },
  whoosh: (E, t) => E.swish(t, { from: 350, to: 2400, dur: 0.6, vel: 0.13, q: 0.9 }),
  seal: (E, t) => E.note('pop', 0, t, { vel: 0.28, bus: 'sfx', send: 0.05, rate: 0.95 }),
  paper: (E, t) => { E.swish(t, { from: 3200, to: 1400, dur: 0.32, vel: 0.08, q: 0.7 }); E.swish(t + 0.12, { from: 2600, to: 1800, dur: 0.22, vel: 0.05, q: 0.7 }); },
  letter: (E, t) => [84, 88, 91, 96].forEach((m, k) => E.note('glk', m, t + k * 0.08, { vel: 0.13, bus: 'sfx', send: 0.45 })),
};
export const SFX_NAMES = Object.keys(SFX);

// ================= ĐIỀU KHIỂN THỜI GIAN THỰC =================
let ctx = null, E = null, timer = 0;
let sceneName = null;    // 'login' | 'site' | null
let cur = null;          // { song, step, next }
let lastSpecific = -1e9; // lúc vừa phát một âm "riêng" (để không kêu chồng tiếng "tách" chung)
let ducked = false;
let gestured = false;  // đã có lần chạm/bấm đầu tiên chưa (trước đó không tạo AudioContext)

function ensure() {
  if (E) return E;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { ctx = new AC(); }
  E = new Engine(ctx);
  applyLevels();
  return E;
}
const curve = (v) => Math.max(0, Math.min(1, v)) ** 2;
function applyLevels() {
  if (!E) return;
  const t = ctx.currentTime;
  const mv = prefs.music ? curve(prefs.musicVol) * 0.9 : 0, sv = prefs.sfx ? curve(prefs.sfxVol) * 0.85 : 0, dk = ducked ? 0.3 : 1;
  for (const g of [E.musicVol, E.musicVolW]) g.gain.setTargetAtTime(mv, t, 0.15);
  for (const g of [E.sfxVol, E.sfxVolW]) g.gain.setTargetAtTime(sv, t, 0.05);
  for (const g of [E.duckG, E.duckW]) g.gain.setTargetAtTime(dk, t, 0.25);
}
let idle = false, idleTimer = 0;
export const unlocked = () => !!ctx && (ctx.state === 'running' || idle);
export const playing = () => !!cur;
function napLater() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (ctx && !cur && ctx.state === 'running' && !document.hidden) { idle = true; ctx.suspend().catch(() => {}); } }, 4000);
}
function wake() { // đánh thức AudioContext (đang ngủ / đang chờ chạy lại); trả về Promise<true> khi đã chạy
  if (!ctx) return Promise.resolve(false);
  idle = false;
  if (ctx.state === 'running') return Promise.resolve(true);
  return ctx.resume().then(() => ctx.state === 'running').catch(() => false);
}

function tick() {
  if (!cur || !ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (cur.next < now - 0.05) cur.next = now + 0.05; // vừa quay lại tab: bỏ qua phần đã trôi
  const sd = 60 / cur.song.bpm / 2;
  while (cur.next < now + 0.3) { cur.song.step(E, cur.step, cur.next); cur.next += sd; cur.step++; }
}
function startMusic() {
  if (!prefs.music || !sceneName || !ensure() || ctx.state !== 'running') return;
  const song = SONGS[sceneName];
  if (cur?.song === song) return;
  const t = ctx.currentTime;
  E.setScene(0, t, 0);
  if (cur) { // chuyển bài: nhỏ dần bài cũ rồi vào bài mới
    E.setScene(0, t, 0.7);
    cur = { song, step: 0, next: t + 0.8 };
    E.rampScene(song.level, t + 2.4);
  } else {
    cur = { song, step: 0, next: t + 0.12 };
    E.setScene(song.level, t, 1.6);
  }
  clearInterval(timer); timer = setInterval(tick, 60); tick();
  listeners.forEach((f) => f(prefs)); // báo giao diện: nhạc đã phát
}
function stopMusic() {
  if (!E) { cur = null; return; }
  E.setScene(0, ctx.currentTime, 0.6);
  cur = null; clearInterval(timer); timer = 0;
  listeners.forEach((f) => f(prefs));
}
// Đổi "cảnh" nhạc: 'login' (nhạc chờ) | 'site' (nhạc nền) | null (im)
export function scene(name) {
  if (name === sceneName) { if (!cur && prefs.music) wake().then(startMusic); return; }
  sceneName = name;
  if (!name) { stopMusic(); napLater(); return; }
  if (prefs.music) wake().then(startMusic);
}
// Phát một âm phản hồi. name: xem SFX_NAMES.
const played = []; // nhật kí ngắn để kiểm thử
export const debugState = () => ({ ctx: ctx?.state || 'none', scene: sceneName, song: cur?.song.name || null, ducked, prefs: { ...prefs }, played: played.slice(-30) });
export function play(name, opts = {}) {
  if (opts.ifQuiet && performance.now() - lastSpecific < 400) return;
  if (!opts.generic) lastSpecific = performance.now();
  if (!gestured && !ctx) return;
  if (!prefs.sfx || !SFX[name] || !ensure()) return;
  const go = () => {
    if (ctx.state !== 'running') return;
    played.push(name); if (played.length > 60) played.splice(0, 30);
    try { SFX[name](E, ctx.currentTime + 0.005, opts); } catch {}
    if (!cur) napLater();
  };
  if (ctx.state === 'running' && !idle) go(); else wake().then(go);
}
// Puppy đang nói → hạ nhạc nền
export function duck(on) { ducked = !!on; applyLevels(); }

// Mở khóa âm thanh ở lần chạm/bấm/gõ phím đầu tiên
let unlockEvent = null;
// cú chạm/gõ phím này có phải lần "mở khóa" âm thanh đầu tiên không (để nút nhạc không tắt nhầm nhạc vừa bật)
export const isUnlockEvent = (e) => !!e && e === unlockEvent;
function unlock(e) {
  const fresh = !ctx || (ctx.state !== 'running' && !idle);
  if (fresh && e) unlockEvent = e;
  if (!ensure()) return Promise.resolve(false);
  return wake().then((ok) => { if (ok) { applyLevels(); startMusic(); if (!cur) napLater(); } return ok; });
}
let installed = false;
export function install() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const first = (e) => { gestured = true; unlock(e).then((ok) => { if (ok) ['pointerdown', 'keydown', 'touchend'].forEach((ev) => removeEventListener(ev, first, true)); }); };
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, first, true));
  // ẩn tab → tạm dừng hẳn bộ âm thanh (đỡ tốn pin); quay lại → chơi tiếp
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (!idle) ctx.resume().then(() => { if (cur) cur.next = ctx.currentTime + 0.1; startMusic(); if (!cur) napLater(); }).catch(() => {});
  });
  // tiếng phản hồi chung khi bấm nút / liên kết (lớp "nổi bọt": chạy SAU xử lí riêng của từng nút)
  document.addEventListener('click', (e) => {
    if (performance.now() - lastSpecific < 60) return; // nút này đã có âm riêng
    const el = e.target.closest('[data-sfx], button, a[href], [role="button"], [role="tab"], summary, input[type="checkbox"], input[type="radio"], select, label');
    if (!el || el.disabled) return;
    if (el.tagName === 'LABEL') { if (el.control || el.querySelector('input')) return; }
    let k = el.dataset.sfx;
    if (k === 'none') return;
    if (!k) {
      if (el.matches('input[type="radio"]')) k = 'select';
      else if (el.matches('input[type="checkbox"]')) k = el.checked ? 'toggleOn' : 'toggleOff';
      else if (el.matches('.x, .close, [aria-label="Đóng"], [aria-label="Close"], [data-close]')) k = 'close';
      else if (el.matches('[data-hint]')) k = 'hint';
      else if (el.matches('.rail a, .stage-nav a, .lesson-switch a')) k = 'flip';
      else if (el.matches('a[href^="#/"], a[href^="#"]')) k = 'nav';
      else if (el.matches('[role="tab"], .seg button, .chip, .tab')) k = 'select';
      else if (el.matches('.btn.primary, button[type="submit"], .primary')) k = 'confirm';
      else k = 'tap';
    }
    play(k, { generic: true });
  });
}

// ================= XEM TRƯỚC (dựng bằng OfflineAudioContext – dùng khi kiểm thử) =================
export async function renderPreview(kind, secs = 20, sr = 44100) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const oc = new OAC(2, Math.ceil(secs * sr), sr);
  const X = new Engine(oc);
  const vol = (g, v) => { g.gain.value = v; };
  [X.musicVol, X.musicVolW].forEach((g) => vol(g, curve(DEF.musicVol) * 0.9)); [X.sfxVol, X.sfxVolW].forEach((g) => vol(g, curve(DEF.sfxVol) * 0.85));
  if (kind === 'sfx') {
    X.setScene(0, 0);
    let t = 0.2;
    for (const n of SFX_NAMES) { SFX[n](X, t, {}); t += n === 'fanfare' || n === 'unlock' ? 1.8 : 0.9; if (t > secs - 1) break; }
  } else {
    // xếp lịch từng đoạn 0,5 giây như khi chạy thật (không tạo sẵn hàng nghìn nốt)
    const song = Object.create(SONGS[kind]);
    X.setScene(song.level, 0);
    const sd = 60 / song.bpm / 2;
    let i = 0, t = 0.1;
    const until = (end) => { while (t < Math.min(end, secs - 0.5)) { song.step(X, i, t); i++; t += sd; } };
    until(0.8);
    for (let ts = 0.5; ts < secs - 0.5; ts += 0.5) oc.suspend(ts).then(() => { until(ts + 0.8); oc.resume(); });
  }
  return oc.startRendering();
}
