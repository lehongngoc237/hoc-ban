// modal.js — hộp thoại dùng chung (Trò chơi, Mô phỏng liên kết, Chia sẻ). Đóng bằng ✕, Esc hoặc bấm ra ngoài.
import * as Voice from './voice.js';
export function openModal({ title, sub = '', wide = false, icon = '', iconCls = '', build }) {
  document.querySelector('.modal')?.remove();
  const prev = document.activeElement;
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="modal-box ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mdT">
    <header>${icon ? `<span class="md-ic ${iconCls}">${icon}</span>` : ''}<div class="md-t"><h3 id="mdT">${title}</h3>${sub ? `<p class="tiny">${sub}</p>` : ''}</div><button class="x" aria-label="Đóng">✕</button></header>
    <div class="modal-body"></div></div>`;
  document.body.append(m);
  document.body.classList.add('modal-open');
  let api = null;
  const close = () => { api?.stop?.(); Voice.stop(); m.remove(); document.body.classList.remove('modal-open'); document.removeEventListener('keydown', esc, true); prev?.focus?.({ preventScroll: true }); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', esc, true);
  m.addEventListener('click', (e) => { if (e.target === m) close(); });
  m.querySelector('.x').onclick = close;
  api = build(m.querySelector('.modal-body'));
  requestAnimationFrame(() => m.classList.add('in'));
  m.querySelector('.x').focus({ preventScroll: true });
  return close;
}
