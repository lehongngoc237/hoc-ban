// api.js — nói chuyện với máy chủ Học Bàn khi máy chủ bật "Tài khoản & dữ liệu" (/api/config → accounts: true).
// Bản tĩnh / bản xem trước không có máy chủ → không bật, mọi thứ vẫn chạy trong trình duyệt như bản chạy thử.
// Phiên đăng nhập nằm trong cookie HttpOnly (JavaScript không đọc được); mọi lệnh ghi gửi kèm tiêu đề X-HB chống CSRF.
let ON = false;
export const enabled = () => ON;
export function enable(v = true) {
  ON = !!v;
  document.documentElement.classList.toggle('server-mode', ON);
}

// Lỗi có mã HTTP: 0 = mất mạng, 401 = hết phiên, 403 = không có quyền, 429 = thử sai quá nhiều…
export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function call(method, path, body, { keepalive = false } = {}) {
  const opt = { method, credentials: 'same-origin', cache: 'no-store', keepalive, headers: { Accept: 'application/json' } };
  if (method !== 'GET') {
    opt.headers['Content-Type'] = 'application/json';
    opt.headers['X-HB'] = '1';
    opt.body = JSON.stringify(body ?? {});
  }
  let r;
  try { r = await fetch(path, opt); } catch { throw new ApiError('Chưa kết nối được máy chủ – bạn kiểm tra mạng rồi thử lại nhé.', 0); }
  let data = {};
  try { data = await r.json(); } catch {}
  if (r.status === 401 && !path.startsWith('/api/auth/')) document.dispatchEvent(new CustomEvent('hb-unauth'));
  if (!r.ok) throw new ApiError(data.error || `Máy chủ báo lỗi (${r.status}).`, r.status);
  return data;
}
export const get = (p) => call('GET', p);
export const post = (p, b) => call('POST', p, b);
export const put = (p, b) => call('PUT', p, b);
export const del = (p) => call('DELETE', p);
