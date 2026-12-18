// Tạo bản tĩnh (thư mục dist/) để đăng lên GitHub Pages / Netlify / Google Sites (nhúng)…
// Bản tĩnh: Puppy dùng gợi ý ngoại tuyến + giọng trình duyệt. Muốn AI & giọng thần kinh thì chạy server.js.
// Nếu đã cài esbuild (npm install), JS & CSS trong dist/ được nén lại (nhẹ hơn khoảng một nửa); cấu trúc tệp giữ nguyên.
import fs from 'node:fs';
import path from 'node:path';
const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), dist, { recursive: true });
fs.mkdirSync(path.join(dist, 'data'), { recursive: true });
fs.copyFileSync(path.join(root, 'data', 'content.json'), path.join(dist, 'data', 'content.json'));

// Đặt SITE_URL (VD: SITE_URL=https://hocban.edu.vn npm run build:static) để ảnh xem trước khi chia sẻ link có đường dẫn đầy đủ
const SITE = (process.env.SITE_URL || '').replace(/\/+$/, '');
if (SITE) {
  const ip = path.join(dist, 'index.html');
  fs.writeFileSync(ip, fs.readFileSync(ip, 'utf8').replace('content="img/og.jpg"', `content="${SITE}/img/og.jpg"`).replace('<meta property="og:type"', `<meta property="og:url" content="${SITE}/">\n<meta property="og:type"`));
  console.log('✓ Ảnh xem trước dùng đường dẫn', `${SITE}/img/og.jpg`);
}

// Bản cho Cloudflare (npm run build:cloudflare): bỏ trang sửa học liệu (Cloudflare không ghi tệp được – sửa data/content.json
// trên GitHub là trang tự cập nhật), thêm tiêu đề bảo mật (_headers).
if (process.env.BUILD_TARGET === 'cloudflare') {
  for (const f of ['editor.html', 'js/editor.js', 'uploads']) fs.rmSync(path.join(dist, f), { recursive: true, force: true });
  const ip = path.join(dist, 'index.html');
  fs.writeFileSync(ip, fs.readFileSync(ip, 'utf8').replace(' · <a href="editor.html">Dành cho giáo viên</a>', ''));
  fs.writeFileSync(path.join(dist, '_headers'), [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  X-Frame-Options: SAMEORIGIN',
    '  Permissions-Policy: camera=(), geolocation=(), microphone=(self)',
    '  Strict-Transport-Security: max-age=31536000',
    '',
  ].join('\n'));
  console.log('✓ Bản cho Cloudflare: bỏ trang sửa học liệu, thêm tiêu đề bảo mật');
}

let esbuild = null;
try { esbuild = await import('esbuild'); } catch { console.log('ℹ️  Chưa cài esbuild (npm install) – bỏ qua bước nén JS/CSS.'); }
if (esbuild) {
  let before = 0, after = 0;
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
  for (const file of walk(dist)) {
    const ext = path.extname(file);
    if (ext !== '.js' && ext !== '.css') continue;
    const src = fs.readFileSync(file, 'utf8');
    const out = await esbuild.transform(src, { loader: ext.slice(1), minify: true, format: ext === '.js' ? 'esm' : undefined, target: 'es2020', legalComments: 'none', charset: 'utf8' });
    fs.writeFileSync(file, out.code);
    before += Buffer.byteLength(src); after += Buffer.byteLength(out.code);
  }
  console.log(`✓ Nén JS & CSS: ${Math.round(before / 1024)} KB → ${Math.round(after / 1024)} KB`);
}
console.log('✓ Đã tạo bản tĩnh trong thư mục dist/');
