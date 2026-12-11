// auth.js — tài khoản đăng nhập (bản chạy thử: lưu trong trình duyệt, chưa nối Google/email thật).
// account = { name, email?, method: 'google' | 'email' | 'card' | 'demo', role: 'hs' | 'gv' | 'ph', studentId?, at }
const KEY = 'goc-phan-tu.account';

export function account() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
export function signIn(acc) {
  const a = { ...acc, at: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {}
  document.dispatchEvent(new CustomEvent('store', { detail: 'auth' }));
  return a;
}
export function signOut() {
  try {
    localStorage.removeItem(KEY);
    ['hs', 'gv', 'ph'].forEach((r) => sessionStorage.removeItem('goc-phan-tu.last.' + r));
  } catch {}
  document.dispatchEvent(new CustomEvent('store', { detail: 'auth' }));
}
// "ten.hoc.sinh@truong.edu.vn" → "Ten Hoc Sinh"
export function nameFromEmail(email) {
  const local = String(email).split('@')[0].replace(/[._\-+]+/g, ' ').trim();
  return local ? local.replace(/(^|\s)(\p{L})/gu, (m, sp, c) => sp + c.toUpperCase()) : 'Bạn';
}
