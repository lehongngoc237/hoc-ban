// Tạo (hoặc đặt lại mật khẩu) tài khoản giáo viên trên máy chủ Node.
//   npm run add-teacher -- co.lan@truong.edu.vn "Nguyễn Thị Lan"            → tự tạo mật khẩu, in ra màn hình
//   npm run add-teacher -- co.lan@truong.edu.vn "Nguyễn Thị Lan" MatKhau123 → dùng mật khẩu này
// Chạy trên chính máy chủ (cùng thư mục với server.js). Thầy cô đổi mật khẩu sau khi đăng nhập.
// (Bản trên Cloudflare: đặt TEACHER_EMAIL / TEACHER_PASSWORD trong mục Variables and Secrets – xem README.)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const _warn = process.emitWarning;
process.emitWarning = (w, ...a) => (/SQLite/.test(String(w?.message || w)) ? undefined : _warn.call(process, w, ...a));
const { upsertTeacher, ensureSchema } = await import('../lib/accounts.js');
const { openDb } = await import('../lib/sqlite-node.js');

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [email, name, given] = process.argv.slice(2);
if (!email) {
  console.log('Cách dùng: npm run add-teacher -- <email> "<Họ tên>" [mật khẩu]');
  process.exit(1);
}
const store = await openDb(process.env.DB_FILE || path.join(ROOT, 'data', 'hocban.db'));
if (!store) { console.error('Cần Node ≥ 22.13 (có SQLite sẵn).'); process.exit(1); }
const ABC = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
const password = given || Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => ABC[b % ABC.length]).join('');
try {
  await ensureSchema(store);
  await upsertTeacher(store, { email, name, password });
  console.log(`✓ Tài khoản giáo viên: ${email.trim().toLowerCase()}${name ? ` (${name})` : ''}`);
  if (!given) console.log(`  Mật khẩu tạm: ${password}   ← gửi riêng cho thầy cô, nhắc đổi sau khi đăng nhập`);
} catch (e) { console.error('✗', e.message); process.exit(1); }
