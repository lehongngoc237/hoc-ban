// Tạo bản tĩnh (thư mục dist/) để đăng lên GitHub Pages / Netlify / Google Sites (nhúng)…
// Bản tĩnh: Puppy dùng gợi ý ngoại tuyến + giọng trình duyệt. Muốn AI & giọng thần kinh thì chạy server.js.
import fs from 'node:fs';
import path from 'node:path';
const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), dist, { recursive: true });
fs.mkdirSync(path.join(dist, 'data'), { recursive: true });
fs.copyFileSync(path.join(root, 'data', 'content.json'), path.join(dist, 'data', 'content.json'));
console.log('✓ Đã tạo bản tĩnh trong thư mục dist/');
