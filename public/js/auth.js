// auth.js — tài khoản đang đăng nhập.
// account = { name, email?, method: 'google' | 'email' | 'card' | 'demo' | 'parent', role: 'hs' | 'gv' | 'ph', studentId?, at }
//  • Bản chạy thử: lưu trong trình duyệt (chưa nối Google/email thật), được đổi vai trò để thử.
//  • Có máy chủ: phiên thật nằm trong cookie HttpOnly do máy chủ cấp; ở đây chỉ giữ bản sao trong bộ nhớ của tab,
//    vai trò do máy chủ quyết định (học sinh không tự chuyển sang Giáo viên / Phụ huynh được).
const KEY = 'goc-phan-tu.account';
let SERVER = false, MEM = null;

export function useServer() {
  SERVER = true;
  try { localStorage.removeItem(KEY); } catch {} // tài khoản chạy thử cũ (nếu có) không còn dùng
}
export const serverMode = () => SERVER;
export function account() {
  if (SERVER) return MEM;
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
export function signIn(acc) {
  const a = { ...acc, at: Date.now() };
  if (SERVER) MEM = a;
  else { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} }
  document.dispatchEvent(new CustomEvent('store', { detail: 'auth' }));
  return a;
}
export function signOut() {
  MEM = null;
  try {
    if (!SERVER) localStorage.removeItem(KEY);
    ['hs', 'gv', 'ph'].forEach((r) => sessionStorage.removeItem('goc-phan-tu.last.' + r));
    sessionStorage.removeItem('gv.class');
  } catch {}
  document.dispatchEvent(new CustomEvent('store', { detail: 'auth' }));
}
// "ten.hoc.sinh@truong.edu.vn" → "Ten Hoc Sinh"
export function nameFromEmail(email) {
  const local = String(email).split('@')[0].replace(/[._\-+]+/g, ' ').trim();
  return local ? local.replace(/(^|\s)(\p{L})/gu, (m, sp, c) => sp + c.toUpperCase()) : 'Bạn';
}
