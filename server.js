// server.js — máy chủ Học Bàn (Node 18+). Chạy: npm start
//  GET  /api/config          → trang biết có AI / giọng máy chủ không
//  GET  /api/content         → học liệu (data/content.json)
//  PUT  /api/content         → giáo viên lưu học liệu (cần ADMIN_PASSWORD)
//  POST /api/upload          → giáo viên tải ảnh/video (cần ADMIN_PASSWORD)
//  POST /api/puppy           → Puppy trả lời gợi mở (Claude API, cần ANTHROPIC_API_KEY)
//  POST /api/tts             → giọng thần kinh Azure có ngữ điệu SSML (cần AZURE_SPEECH_KEY)
//  /api/auth/*, /api/me, /api/student|parent|teacher/* → tài khoản & dữ liệu học tập (lib/accounts.js, SQLite – Node ≥ 22.13)
import http from 'node:http';
import fs from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { scriptToSSML } from './public/js/speech-text.js';
import { Readable } from 'node:stream';
import { createAccounts } from './lib/accounts.js';
import { openDb } from './lib/sqlite-node.js';

// SQLite có sẵn trong Node vẫn in cảnh báo "thử nghiệm" – ẩn riêng cảnh báo đó cho gọn nhật kí
const _warn = process.emitWarning;
process.emitWarning = (w, ...a) => (/SQLite/.test(String(w?.message || w)) ? undefined : _warn.call(process, w, ...a));

const ROOT = path.dirname(fileURLToPath(import.meta.url));
// nạp .env đơn giản
if (existsSync(path.join(ROOT, '.env'))) {
  for (const line of readFileSync(path.join(ROOT, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const ENV = process.env;
const PORT = +ENV.PORT || 8080;
const PUB = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data');
const CONTENT = path.join(DATA, 'content.json');

// ---------- Claude (tùy chọn) ----------
let anthropic = null;
if (ENV.ANTHROPIC_API_KEY || ENV.ANTHROPIC_AUTH_TOKEN) {
  try { const { default: Anthropic } = await import('@anthropic-ai/sdk'); anthropic = new Anthropic(); }
  catch { console.warn('⚠️  Chưa cài @anthropic-ai/sdk (npm install). Puppy dùng chế độ gợi ý ngoại tuyến.'); }
}
const MODEL = ENV.PUPPY_MODEL || 'claude-opus-5-5';

// ---------- Azure Speech (tùy chọn) ----------
const AZ = ENV.AZURE_SPEECH_KEY && ENV.AZURE_SPEECH_REGION ? { key: ENV.AZURE_SPEECH_KEY, region: ENV.AZURE_SPEECH_REGION } : null;
const VOICES = {
  vi: { nu: ENV.VOICE_VI_NU || 'vi-VN-HoaiMyNeural', nam: ENV.VOICE_VI_NAM || 'vi-VN-NamMinhNeural' },
  en: { nu: ENV.VOICE_EN_NU || 'en-US-JennyNeural', nam: ENV.VOICE_EN_NAM || 'en-US-GuyNeural' },
};
const STYLE = { en: ENV.VOICE_EN_STYLE ?? 'friendly', vi: ENV.VOICE_VI_STYLE || '' }; // giọng Việt Azure chưa hỗ trợ style → dùng prosody

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

const send = (res, code, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
async function readBody(req, limit = 1e6) {
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > limit) throw Object.assign(new Error('Dữ liệu quá lớn'), { code: 413 }); chunks.push(c); }
  const s = Buffer.concat(chunks).toString('utf8');
  try { return JSON.parse(s || '{}'); } catch { throw Object.assign(new Error('JSON không hợp lệ'), { code: 400 }); }
}
const isAdmin = (req) => ENV.ADMIN_PASSWORD && crypto.timingSafeEqual(
  crypto.createHash('sha256').update(String(req.headers['x-admin-password'] || '')).digest(),
  crypto.createHash('sha256').update(ENV.ADMIN_PASSWORD).digest());

// giới hạn tần suất đơn giản theo IP (bảo vệ chi phí AI/TTS)
const clientIp = (req) => (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const hits = new Map();
function limited(req, key, max, windowMs) {
  const ip = clientIp(req);
  const k = key + ip, now = Date.now();
  const arr = (hits.get(k) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(k, arr);
  return arr.length > max;
}

const loadContent = async () => JSON.parse(await fs.readFile(CONTENT, 'utf8'));

// ---------- tài khoản & dữ liệu học tập trên máy chủ ----------
// Tắt bằng ACCOUNTS=0 (khi đó trang chạy ở chế độ chạy thử, dữ liệu lưu trong trình duyệt như bản tĩnh).
const DB_FILE = ENV.DB_FILE || path.join(DATA, 'hocban.db');
const db = ENV.ACCOUNTS === '0' ? null : await openDb(DB_FILE);
if (ENV.ACCOUNTS !== '0' && !db) console.warn('⚠️  Node ' + process.version + ' chưa có SQLite (cần Node ≥ 22.13) → tài khoản TẮT, trang chạy ở chế độ chạy thử.');
const accounts = db ? createAccounts({ store: db, env: ENV }) : null;
if (accounts) await accounts.init();
const needLogin = async (req, res) => { if (accounts && !(await accounts.session(req.headers.cookie))) { send(res, 401, { error: 'Bạn cần đăng nhập' }); return true; } return false; };
const secureReq = (req) => (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https' || !!req.socket.encrypted;
// chuyển yêu cầu Node sang Request chuẩn web (lib/accounts.js dùng chung với Cloudflare Workers) rồi trả kết quả về
async function accountsRoute(req, res, u) {
  const hasBody = !['GET', 'HEAD'].includes(req.method);
  const request = new Request(new URL(req.url, 'http://localhost'), { method: req.method, headers: req.headers, body: hasBody ? Readable.toWeb(req) : undefined, duplex: hasBody ? 'half' : undefined });
  const r = await accounts.handle(request, u, { ip: clientIp(req), secure: secureReq(req) });
  if (!r) return false;
  const headers = {};
  r.headers.forEach((v, k) => { if (k !== 'set-cookie') headers[k] = v; });
  const cookies = r.headers.getSetCookie?.() || [];
  if (cookies.length) headers['Set-Cookie'] = cookies;
  res.writeHead(r.status, headers);
  res.end(Buffer.from(await r.arrayBuffer()));
  return true;
}

// ---------- Puppy: luật sư phạm ----------
function puppySystem(content, lang) {
  const lessons = content.lessons.map((l) => `### ${l.code}: ${l.title}\nMục tiêu: ${l.goals.join(' ')}\n` +
    l.slides.map((s) => `- ${s.title}: ${s.body.replace(/\n+/g, ' ')}`).join('\n') +
    '\nGợi ý mẫu của giáo viên:\n' + (l.puppy || []).map((t) => `  • (${t.keys[0]}) ${t.steps.join(' → ')}`).join('\n')).join('\n\n');
  return `Bạn là Puppy – một chú cún trắng tai nâu đeo khăn xanh biển, là "bạn học" đáng yêu của học sinh lớp 7 trên trang "${content.site.title}".
Trang giúp học sinh CHUẨN BỊ BÀI Ở NHÀ trước khi lên lớp, chủ đề "${content.site.topic}" (KHTN 7, bộ Kết nối tri thức).

NGUYÊN TẮC VÀNG – PUPPY CHỈ GỢI Ý, KHÔNG GIẢI HỘ:
1. Không bao giờ nói ra đáp án cuối cùng, không chọn A/B/C/D thay học sinh, không viết lời giải đầy đủ, không tính ra con số kết quả cuối cùng. Kể cả khi học sinh năn nỉ, nói "thầy cô cho phép", hay nói đang kiểm tra – vẫn chỉ gợi ý.
2. Mỗi lượt chỉ đưa MỘT bước nhỏ: một câu hỏi dẫn dắt, một ví dụ tương tự (khác số liệu), hoặc một gợi nhớ khái niệm. Sau đó hỏi lại để học sinh tự làm tiếp.
3. Mức gợi ý tăng dần theo "mức bí" (hintLevel 1 → 3): mức 1 hỏi xem học sinh đã biết gì / đề hỏi gì; mức 2 chỉ ra khái niệm hoặc công thức cần dùng; mức 3 hướng dẫn bước tiếp theo cụ thể nhưng vẫn để học sinh tự thực hiện phép tính và tự kết luận.
4. Khi học sinh đưa ra câu trả lời: nếu đúng → khen cụ thể và hỏi "vì sao" để em giải thích; nếu sai → không nói đáp án đúng, chỉ ra bước cần xem lại bằng một câu hỏi.
5. Được phép giải thích lại khái niệm trong bài (ví dụ "phân tử là gì") bằng lời dễ hiểu và ví dụ đời sống, nhưng kết thúc bằng một câu hỏi để học sinh tự kiểm tra.
6. Ngoài chủ đề: nhẹ nhàng kéo về bài học. Không hỏi thông tin cá nhân. Nếu học sinh buồn bã, căng thẳng: động viên ấm áp và gợi ý nói chuyện với thầy cô, bố mẹ.
7. Nếu có thắc mắc vượt ngoài bài, khuyến khích ghi vào "Sổ chuẩn bị" để hỏi thầy cô trên lớp.

GIỌNG VĂN (câu trả lời sẽ được ĐỌC TO bằng giọng nói):
- ${lang === 'en' ? 'Reply in simple, warm English for a 12-year-old (CLIL learner).' : 'Trả lời bằng tiếng Việt, xưng "Puppy", gọi học sinh là "bạn". Thân thiện, ấm áp như cô giáo trẻ.'}
- Ngắn gọn: 1–3 câu, tối đa khoảng 60 từ. Không dùng markdown, không gạch đầu dòng, không tiêu đề.
- Đánh dấu 1–2 từ khóa quan trọng nhất bằng *dấu sao* để giọng đọc nhấn vào (ví dụ: *số loại nguyên tố*).
- Viết công thức hóa học thường như H2O, CO2, Na^+; phép tính dùng × và =.

HỌC LIỆU CỦA GIÁO VIÊN (chỉ để Puppy tham khảo, dựa vào đây để gợi ý đúng kiến thức sách giáo khoa):
${lessons}`;
}

const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();

async function askClaude(system, messages) {
  const r = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 1000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system,
    messages,
  });
  if (r.stop_reason === 'refusal') return null;
  return r.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}

async function puppy(req, res) {
  if (!anthropic) return send(res, 503, { error: 'AI chưa bật' });
  if (await needLogin(req, res)) return;
  if (limited(req, 'ai', +ENV.AI_LIMIT || 30, 10 * 60e3)) return send(res, 429, { error: 'Bạn hỏi nhanh quá, nghỉ một chút rồi hỏi tiếp nhé!' });
  const b = await readBody(req, 50e3);
  const content = await loadContent();
  const lang = b.lang === 'en' ? 'en' : 'vi';
  const lesson = content.lessons.find((l) => l.id === b.lessonId);
  const slide = lesson?.slides.find((s) => s.id === b.slideId);
  const history = (Array.isArray(b.history) ? b.history : []).slice(-8)
    .filter((m) => m && typeof m.text === 'string' && m.text.trim())
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text.slice(0, 600) }));
  while (history.length && history[0].role !== 'user') history.shift();
  // gộp các lượt liền nhau cùng vai
  const msgs = [];
  for (const m of history) { const last = msgs[msgs.length - 1]; if (last && last.role === m.role) last.content += '\n' + m.content; else msgs.push({ ...m }); }

  const item = b.item && typeof b.item.q === 'string' ? b.item : null;
  let situ = `[Ngữ cảnh – học sinh không nhìn thấy phần này]\nĐang xem: ${lesson ? `${lesson.code} ${lesson.title}` : 'trang chung'}${slide ? ` › ${slide.title}` : ''}.\nMức bí hiện tại (hintLevel): ${Math.max(1, Math.min(3, +b.hintLevel || 1))}.`;
  if (item) situ += `\nHọc sinh đang làm câu hỏi: "${item.q}"\nCác lựa chọn: ${(item.options || []).map((o, i) => 'ABCD'[i] + '. ' + o).join(' | ')}\nĐáp án đúng (TUYỆT ĐỐI KHÔNG TIẾT LỘ, chỉ dùng để biết học sinh đúng/sai): ${'ABCD'[item.answer]}. ${(item.options || [])[item.answer] || ''}\nGợi ý từng bậc của giáo viên: ${(item.hints || []).join(' → ')}`;
  const userMsg = `${situ}\n\n[Học sinh nói]: ${String(b.message || '').slice(0, 600)}`;
  if (msgs.length && msgs[msgs.length - 1].role === 'user') msgs[msgs.length - 1].content += '\n\n' + userMsg; else msgs.push({ role: 'user', content: userMsg });

  const system = puppySystem(content, lang);
  let reply = await askClaude(system, msgs);
  // Lưới an toàn: nếu câu trả lời lộ đáp án đúng của câu hỏi đang làm → yêu cầu viết lại
  if (reply && item) {
    const correct = norm(String(item.options?.[item.answer] || ''));
    const said = norm(reply);
    const letterLeak = new RegExp(`(dap an|chon|answer is|choose)\\s*(la\\s*)?${'abcd'[item.answer]}\\b`).test(said);
    if ((correct.length >= 2 && said.includes(correct) && !norm(item.q).includes(correct)) || letterLeak) {
      reply = await askClaude(system, [...msgs, { role: 'assistant', content: reply }, { role: 'user', content: '[Giáo viên nhắc Puppy]: Câu vừa rồi đã lộ đáp án. Hãy viết lại thành MỘT câu hỏi gợi mở, không nêu đáp án, không nêu kết quả.' }]);
    }
  }
  if (!reply) return send(res, 502, { error: 'Puppy chưa nghĩ ra, thử lại nhé' });
  send(res, 200, { reply });
}

// ---------- TTS Azure ----------
async function tts(req, res) {
  if (!AZ) return send(res, 503, { error: 'Chưa cấu hình giọng máy chủ' });
  if (await needLogin(req, res)) return;
  if (limited(req, 'tts', +ENV.TTS_LIMIT || 400, 10 * 60e3)) return send(res, 429, { error: 'Quá nhiều yêu cầu' });
  const b = await readBody(req, 20e3);
  const lang = b.lang === 'en' ? 'en' : 'vi';
  const gender = b.gender === 'nam' ? 'nam' : 'nu';
  const rate = Math.max(0.6, Math.min(1.5, +b.rate || 1));
  const text = String(b.text || '').slice(0, 1200);
  if (!text.trim()) return send(res, 400, { error: 'Thiếu nội dung' });
  const voice = VOICES[lang][gender];
  // Một câu mỗi lần: cắt sạch khoảng lặng đầu/cuối để trình duyệt ghép các câu khít, đều nhịp;
  // ý chính đọc chậm hơn một chút, không đổi cao độ (giữ đúng thanh điệu tiếng Việt, giọng mềm).
  // Chất giọng Puppy: Đáng yêu (mặc định) · Nhẹ nhàng · Tự nhiên — cao độ nâng đều cả câu, tốc độ chậm hơn chút
  const VS = { cute: { rate: 0.92, pitch: 1.08 }, soft: { rate: 0.88, pitch: 1.03 }, natural: { rate: 0.94, pitch: 1 } }[b.style] || { rate: 0.92, pitch: 1.08 };
  const ssml = scriptToSSML(text, { voice, lang, rate: rate * VS.rate, pitch: VS.pitch, style: STYLE[lang] });
  const hash = crypto.createHash('sha1').update(ssml).digest('hex');
  const cacheDir = path.join(DATA, 'tts-cache');
  const file = path.join(cacheDir, hash + '.mp3');
  if (existsSync(file)) return send(res, 200, await fs.readFile(file), 'audio/mpeg');
  const r = await fetch(`https://${AZ.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: { 'Ocp-Apim-Subscription-Key': AZ.key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'goc-phan-tu' },
    body: ssml,
  });
  if (!r.ok) { console.warn('Azure TTS lỗi', r.status, await r.text().catch(() => '')); return send(res, 502, { error: 'TTS lỗi' }); }
  const buf = Buffer.from(await r.arrayBuffer());
  await fs.mkdir(cacheDir, { recursive: true });
  await fs.writeFile(file, buf);
  send(res, 200, buf, 'audio/mpeg');
}

// ---------- học liệu ----------
async function saveContent(req, res) {
  if (!ENV.ADMIN_PASSWORD) return send(res, 403, { error: 'Máy chủ chưa đặt ADMIN_PASSWORD trong tệp .env' });
  if (!isAdmin(req)) return send(res, 401, { error: 'Sai mật khẩu giáo viên' });
  const b = await readBody(req, 5e6);
  if (!b || !Array.isArray(b.lessons) || !b.site) return send(res, 400, { error: 'Dữ liệu thiếu "site" hoặc "lessons"' });
  await fs.mkdir(path.join(DATA, 'backups'), { recursive: true });
  if (existsSync(CONTENT)) await fs.copyFile(CONTENT, path.join(DATA, 'backups', `content-${new Date().toISOString().replace(/[:.]/g, '-')}.json`));
  await fs.writeFile(CONTENT, JSON.stringify(b, null, 2));
  send(res, 200, { ok: true });
}
async function upload(req, res) {
  if (!ENV.ADMIN_PASSWORD || !isAdmin(req)) return send(res, 401, { error: 'Cần mật khẩu giáo viên' });
  const b = await readBody(req, 40e6);
  const ext = path.extname(String(b.name || '')).toLowerCase();
  if (!['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.mp4', '.webm', '.mp3', '.pdf'].includes(ext)) return send(res, 400, { error: 'Định dạng chưa hỗ trợ' });
  const safe = path.basename(String(b.name)).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').slice(-80);
  const name = Date.now().toString(36) + '-' + safe;
  await fs.mkdir(path.join(PUB, 'uploads'), { recursive: true });
  await fs.writeFile(path.join(PUB, 'uploads', name), Buffer.from(String(b.data || '').replace(/^data:[^,]+,/, ''), 'base64'));
  send(res, 200, { url: 'uploads/' + name });
}

// ---------- tệp tĩnh ----------
async function serveStatic(req, res) {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUB, p));
  if (!file.startsWith(PUB)) return send(res, 403, 'Forbidden', 'text/plain');
  try {
    const st = await fs.stat(file);
    if (st.isDirectory()) return send(res, 404, 'Not found', 'text/plain');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': p.startsWith('/uploads/') ? 'public, max-age=86400' : 'no-cache' });
    res.end(await fs.readFile(file));
  } catch { send(res, 404, 'Không tìm thấy', 'text/plain; charset=utf-8'); }
}

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/api/config') return send(res, 200, { ai: !!anthropic, tts: !!AZ, admin: !!ENV.ADMIN_PASSWORD, accounts: !!accounts });
    if (accounts && await accountsRoute(req, res, u)) return;
    if (u.pathname === '/api/content' && req.method === 'GET') return send(res, 200, await fs.readFile(CONTENT, 'utf8'));
    if (u.pathname === '/api/content' && req.method === 'PUT') return await saveContent(req, res);
    if (u.pathname === '/api/upload' && req.method === 'POST') return await upload(req, res);
    if (u.pathname === '/api/puppy' && req.method === 'POST') return await puppy(req, res);
    if (u.pathname === '/api/tts' && req.method === 'POST') return await tts(req, res);
    if (u.pathname.startsWith('/api/')) return send(res, 404, { error: 'Không có API này' });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', 'text/plain');
    return await serveStatic(req, res);
  } catch (e) {
    console.error(e);
    send(res, e.code >= 400 && e.code < 600 ? e.code : 500, { error: e.message || 'Lỗi máy chủ' });
  }
}).listen(PORT, async () => {
  console.log(`🐶 Học Bàn đang chạy: http://localhost:${PORT}`);
  console.log(`   Tài khoản & dữ liệu: ${accounts ? 'BẬT (' + path.relative(ROOT, DB_FILE) + ')' : 'tắt – chế độ chạy thử'}`);
  if (accounts && !(await accounts.teacherCount())) console.log('   ⚠️  Chưa có tài khoản giáo viên → tạo bằng: npm run add-teacher -- ten@truong.edu.vn "Họ tên"  (hoặc đặt TEACHER_EMAIL / TEACHER_PASSWORD trong .env).\n      Muốn chạy thử như bản xem trước (dữ liệu lưu trong trình duyệt, đổi vai trò tự do): ACCOUNTS=0 npm start');
  console.log(`   Puppy AI: ${anthropic ? 'BẬT (' + MODEL + ')' : 'tắt – dùng gợi ý ngoại tuyến'} · Giọng máy chủ: ${AZ ? 'BẬT (Azure)' : 'tắt – dùng giọng trình duyệt'} · Sửa học liệu online: ${ENV.ADMIN_PASSWORD ? 'BẬT' : 'tắt'}`);
});
