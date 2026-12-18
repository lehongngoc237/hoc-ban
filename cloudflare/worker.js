// cloudflare/worker.js — Học Bàn chạy trên Cloudflare Workers (miễn phí) với cơ sở dữ liệu D1.
//  • Tệp tĩnh (trang, ảnh, phông, học liệu) do Cloudflare phục vụ thẳng từ thư mục dist/ – không tốn lượt chạy Worker.
//  • Chỉ đường dẫn /api/* mới chạy mã này: tài khoản & dữ liệu học tập (lib/accounts.js – dùng chung với server.js),
//    cấu hình, học liệu, và giọng đọc Azure (nếu đặt khóa).
//  • Biến bí mật đặt trong Cloudflare → Workers & Pages → hoc-ban → Settings → Variables and Secrets:
//      TEACHER_EMAIL, TEACHER_PASSWORD, TEACHER_NAME  → tài khoản giáo viên đầu tiên (tạo ở lần chạy đầu)
//      AZURE_SPEECH_KEY, AZURE_SPEECH_REGION          → (tùy chọn) giọng đọc tự nhiên
import { createAccounts } from '../lib/accounts.js';
import { scriptToSSML } from '../public/js/speech-text.js';

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

// Bọc D1 thành "store" giống bản Node (lib/sqlite-node.js)
function d1Store(DB) {
  const args = (a) => a.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
  const st = (sql, a) => DB.prepare(sql).bind(...args(a));
  return {
    get: (sql, ...a) => st(sql, a).first(),
    all: async (sql, ...a) => (await st(sql, a).all()).results,
    run: async (sql, ...a) => { await st(sql, a).run(); },
    batch: async (list) => (await DB.batch(list.map(([sql, ...a]) => st(sql, a)))).map((r) => r.results || []),
  };
}

let accounts = null;
const acc = (env) => (accounts ||= createAccounts({ store: d1Store(env.DB), env, log: console }));

// ---------- giọng đọc Azure (tùy chọn) – có lưu đệm để câu đã đọc không tốn phí lần hai ----------
const VOICES = (env) => ({
  vi: { nu: env.VOICE_VI_NU || 'vi-VN-HoaiMyNeural', nam: env.VOICE_VI_NAM || 'vi-VN-NamMinhNeural' },
  en: { nu: env.VOICE_EN_NU || 'en-US-JennyNeural', nam: env.VOICE_EN_NAM || 'en-US-GuyNeural' },
});
async function tts(req, env, ctx) {
  if (!env.AZURE_SPEECH_KEY || !env.AZURE_SPEECH_REGION) return json(503, { error: 'Chưa cấu hình giọng máy chủ' });
  if (!(await acc(env).session(req.headers.get('cookie')))) return json(401, { error: 'Bạn cần đăng nhập' });
  let b; try { b = await req.json(); } catch { return json(400, { error: 'JSON không hợp lệ' }); }
  const lang = b.lang === 'en' ? 'en' : 'vi';
  const gender = b.gender === 'nam' ? 'nam' : 'nu';
  const rate = Math.max(0.6, Math.min(1.5, +b.rate || 1));
  const text = String(b.text || '').slice(0, 1200);
  if (!text.trim()) return json(400, { error: 'Thiếu nội dung' });
  const VS = { cute: { rate: 0.92, pitch: 1.08 }, soft: { rate: 0.88, pitch: 1.03 }, natural: { rate: 0.94, pitch: 1 } }[b.style] || { rate: 0.92, pitch: 1.08 };
  const ssml = scriptToSSML(text, { voice: VOICES(env)[lang][gender], lang, rate: rate * VS.rate, pitch: VS.pitch, style: lang === 'en' ? env.VOICE_EN_STYLE ?? 'friendly' : env.VOICE_VI_STYLE || '' });
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ssml)))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const key = new Request(`https://tts-cache.hocban/${hash}.mp3`);
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const r = await fetch(`https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: { 'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'hoc-ban' },
    body: ssml,
  });
  if (!r.ok) return json(502, { error: 'TTS lỗi' });
  const out = new Response(await r.arrayBuffer(), { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=2592000' } });
  ctx.waitUntil(caches.default.put(key, out.clone()));
  return out;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      if (url.pathname === '/api/config') return json(200, { ai: false, tts: !!(env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION), admin: false, accounts: !!env.DB });
      if (url.pathname === '/api/content' && req.method === 'GET') {
        const r = await env.ASSETS.fetch(new Request(new URL('/data/content.json', url)));
        return new Response(r.body, { status: r.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' } });
      }
      if (url.pathname === '/api/tts' && req.method === 'POST') return await tts(req, env, ctx);
      if (url.pathname === '/api/puppy') return json(503, { error: 'AI chưa bật' });
      if (url.pathname === '/api/content' || url.pathname === '/api/upload') return json(501, { error: 'Bản trên Cloudflare chưa sửa học liệu online được – thầy cô sửa tệp data/content.json trên GitHub, trang tự cập nhật.' });
      if (!env.DB) return json(503, { error: 'Chưa gắn cơ sở dữ liệu D1 (binding "DB").' });
      const r = await acc(env).handle(req, url, { ip: req.headers.get('cf-connecting-ip') || '?', secure: url.protocol === 'https:' });
      return r || json(404, { error: 'Không có API này' });
    } catch (e) {
      console.error(e);
      return json(500, { error: 'Máy chủ gặp lỗi, bạn thử lại sau ít phút nhé.' });
    }
  },
};
