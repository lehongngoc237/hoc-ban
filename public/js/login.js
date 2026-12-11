// login.js — Màn hình đăng nhập "Trang vở học sinh & Nhãn vở" (trang đầu tiên khi chưa đăng nhập).
// Bản chạy thử: nút Google và mã email chưa nối dịch vụ thật — mọi email / mã thẻ đều vào được,
// mã thẻ khớp với lớp (do giáo viên cấp ở mục "Thẻ đăng nhập") sẽ mở đúng vở của học sinh đó.
import * as Store from './store.js';
import * as Auth from './auth.js';
import { PuppyMascot } from './puppy-mascot.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];

const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><line x1="12" y1="27" x2="20" y2="14" stroke="#fff" stroke-width="3" stroke-linecap="round"/><line x1="28" y1="27" x2="20" y2="14" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="13" r="6.5" fill="#FFC93C"/><circle cx="11" cy="28" r="5" fill="#fff"/><circle cx="29" cy="28" r="5" fill="#fff"/></svg>`;
const G_LOGO = `<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
const ICON = {
  lesson: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 17h6M10 13.5V17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M8.5 6.5v4l3.5-2z" fill="currentColor"/></svg>',
  lab: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 2.5h4M8.6 2.5v5L4 15.2A1.5 1.5 0 0 0 5.3 17.5h9.4a1.5 1.5 0 0 0 1.3-2.3L11.4 7.5v-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="8.5" cy="13.5" r="1.3" fill="currentColor"/><circle cx="11.8" cy="12" r=".9" fill="currentColor"/></svg>',
  book: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3.5h9.5a2 2 0 0 1 2 2v11H6a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 14.5a2 2 0 0 1 2-2h9.5M7.5 6.5h5M7.5 9h3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
};

export function viewLogin(main, { onLogin }) {
  const demoCode = String(Math.floor(100000 + Math.random() * 900000));
  let email = '';
  let role = 'hs';
  main.innerHTML = `
  <div class="nb-page">
    <div class="login-wrap">
      <section class="login-brand" aria-label="Giới thiệu Góc Phân Tử">
        <div class="lb-logo"><span class="lb-mark">${LOGO}</span>
          <div><b class="lb-name">Góc Phân <span class="tu">Tử<svg viewBox="0 0 44 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 6 Q7 1 12 6 T22 6 T32 6 T42 6" fill="none" stroke="#F5B82E" stroke-width="3" stroke-linecap="round"/></svg></span></b>
          <small>XEM BÀI Ở NHÀ · TỰ TIN TRÊN LỚP</small></div></div>
        <div class="lb-titlebox">
          <h1 class="lb-title"><span>Chuẩn bị ở nhà,</span><span class="blue">tự tin trên lớp.</span></h1>
          <span class="stamp10" aria-label="Điểm 10">10</span>
        </div>
        <div class="lb-intro">
          <p>Học liệu tương tác KHTN 7 (Kết nối tri thức) – Chủ đề 2: Phân tử &amp; Liên kết hóa học.<br>Mở vở ra, cùng Puppy học tiếp từ chỗ hôm qua.</p>
          <div class="lb-pup">${PuppyMascot({ mood: 'happy', size: 150, waving: true, label: 'Puppy vẫy tay chào' })}</div>
        </div>
        <div class="lb-pills">
          <span class="lp">${ICON.lesson}Bài giảng Xem – Thử – Hỏi</span>
          <span class="lp">${ICON.lab}Xưởng phân tử</span>
          <span class="lp">${ICON.book}Sổ chuẩn bị</span>
        </div>
      </section>

      <section class="login-col">
        <div class="label-card" id="labelCard" data-view="email">
          <span class="washi" aria-hidden="true"></span>
          <div class="label-inner">
            <header class="lc-head"><h2 id="lcTitle">Đăng nhập</h2>
              <div class="lc-tag"><small>NHÃN VỞ</small><button type="button" class="help-btn" id="helpBtn" aria-expanded="false" aria-controls="helpPop" title="Hướng dẫn nhanh">?</button></div></header>
            <div class="help-pop" id="helpPop" hidden>
              <b>Hướng dẫn nhanh</b>
              <ul>
                <li><b>Thầy cô, phụ huynh</b> (hoặc học sinh có email): bấm <i>Đăng nhập bằng Google</i>, hoặc nhập email để nhận mã 6 số.</li>
                <li><b>Học sinh</b>: bấm <i>Học sinh: đăng nhập bằng thẻ</i>, nhập <b>Mã lớp</b> và <b>Mã thẻ</b> in trên thẻ thầy cô phát.</li>
                <li>Không cần mật khẩu. Tiến độ học được lưu lại để lần sau học tiếp.</li>
                <li class="demo-li">Bản chạy thử: chưa gửi email thật – mọi email và mã thẻ đều vào được.</li>
              </ul>
            </div>

            <!-- 1. Mặc định: Google / email -->
            <div class="lc-view" data-v="email">
              <button type="button" class="g-btn" id="gBtn">${G_LOGO}<span>Đăng nhập bằng Google</span></button>
              <div class="or"><span>hoặc nhận mã qua email</span></div>
              <form id="emailForm" novalidate>
                <label for="lgEmail">Email</label>
                <input id="lgEmail" class="ul-input" type="email" inputmode="email" autocomplete="email" placeholder="ten@truong.edu.vn" required>
                <p class="lc-err" id="emailErr" role="alert"></p>
                <button class="lc-primary" type="submit">Gửi mã 6 số</button>
              </form>
              <p class="hand">Không cần mật khẩu: mã 6 số tới hộp thư sau vài giây.</p>
              <button type="button" class="lc-link" data-go="card">Học sinh: đăng nhập bằng thẻ</button>
              <button type="button" class="quick" data-quick>⚡ Vào học thử nhanh (Lớp 7A1)</button>
              <p class="lc-foot">Chưa có tài khoản? <button type="button" class="lc-link inline" id="regBtn">Đăng ký</button></p>
              <p class="lc-note" id="regNote" hidden>Tài khoản được tạo tự động ở lần đăng nhập đầu tiên bằng Google hoặc email – thầy cô không cần điền đơn đăng ký.</p>
            </div>

            <!-- 2. Nhập mã 6 số gửi qua email -->
            <div class="lc-view" data-v="code" hidden>
              <p class="lc-sent">Mã 6 số đã được gửi tới <b id="sentTo"></b>.</p>
              <p class="lc-demo">Bản chạy thử chưa gửi email thật – mã thử <b>${demoCode.slice(0, 3)} ${demoCode.slice(3)}</b> đã được điền sẵn.</p>
              <form id="codeForm" novalidate>
                <label for="lgCode6">Mã 6 số</label>
                <input id="lgCode6" class="ul-input code6" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" value="${demoCode}" required>
                <p class="lc-err" id="codeErr" role="alert"></p>
                <fieldset class="role-pick"><legend>Bạn vào với vai trò</legend>
                  <label><input type="radio" name="role" value="hs" checked><span>🎒 Học sinh</span></label>
                  <label><input type="radio" name="role" value="gv"><span>🍎 Giáo viên</span></label>
                  <label><input type="radio" name="role" value="ph"><span>🏠 Phụ huynh</span></label>
                </fieldset>
                <button class="lc-primary" type="submit">Xác nhận &amp; mở vở</button>
              </form>
              <button type="button" class="lc-link" data-go="email">← Đổi email khác</button>
            </div>

            <!-- 3. Học sinh: đăng nhập bằng thẻ -->
            <div class="lc-view" data-v="card" hidden>
              <p class="lc-sub"><b>Học sinh: đăng nhập bằng thẻ</b> – dùng thẻ thầy cô phát cho em.</p>
              <form id="cardForm" novalidate>
                <label for="lgClass">Mã lớp</label>
                <input id="lgClass" class="ul-input" autocomplete="off" placeholder="VD: 7A1" required>
                <label for="lgCard">Mã thẻ 6 ký tự</label>
                <input id="lgCard" class="ul-input code6" autocomplete="off" maxlength="8" placeholder="VD: HS-012" required>
                <p class="lc-err" id="cardErr" role="alert"></p>
                <button class="lc-primary" type="submit">Mở vở học ngay</button>
              </form>
              <button type="button" class="quick" data-quick>⚡ Vào học thử nhanh (Lớp 7A1)</button>
              <button type="button" class="lc-link" data-go="email">← Quay lại đăng nhập bằng email</button>
            </div>
          </div>
        </div>
        <p class="demo-ribbon">Bản chạy thử · chưa kết nối Google hay hộp thư thật · tiến độ lưu trên trình duyệt này</p>
      </section>
    </div>
  </div>`;

  const card = $('#labelCard');
  const show = (v, focusSel) => {
    card.dataset.view = v;
    $$('.lc-view', card).forEach((x) => { const on = x.dataset.v === v; x.hidden = !on; x.classList.toggle('in', on); });
    if (focusSel) setTimeout(() => $(focusSel)?.focus(), 60);
  };
  const finish = (acc, btn) => {
    if (btn) { btn.disabled = true; btn.classList.add('busy'); }
    card.classList.add('stamped');
    setTimeout(() => onLogin(Auth.signIn(acc)), 380);
  };

  // Hướng dẫn nhanh
  $('#helpBtn').onclick = () => {
    const pop = $('#helpPop'); pop.hidden = !pop.hidden;
    $('#helpBtn').setAttribute('aria-expanded', String(!pop.hidden));
  };
  $('#regBtn').onclick = () => { $('#regNote').hidden = false; $('#lgEmail').focus(); };
  $$('[data-go]', card).forEach((b) => (b.onclick = () => show(b.dataset.go, b.dataset.go === 'card' ? '#lgClass' : '#lgEmail')));

  // Google (chạy thử)
  $('#gBtn').onclick = (e) => {
    const b = e.currentTarget;
    b.querySelector('span').textContent = 'Đang kết nối Google…';
    finish({ name: 'Người dùng Google', method: 'google', role: 'hs' }, b);
  };

  // Email → mã 6 số
  $('#emailForm').onsubmit = (e) => {
    e.preventDefault();
    const v = $('#lgEmail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { $('#emailErr').textContent = 'Email chưa đúng dạng, ví dụ: ten@truong.edu.vn'; $('#lgEmail').focus(); return; }
    $('#emailErr').textContent = '';
    email = v;
    $('#sentTo').textContent = v;
    show('code', '#lgCode6');
  };
  $('#codeForm').onsubmit = (e) => {
    e.preventDefault();
    const code = $('#lgCode6').value.replace(/\D/g, '');
    if (code.length !== 6) { $('#codeErr').textContent = 'Mã gồm đúng 6 chữ số.'; return; }
    role = e.target.role.value;
    finish({ name: Auth.nameFromEmail(email), email, method: 'email', role }, e.submitter);
  };

  // Học sinh: thẻ đăng nhập
  $('#lgCard').oninput = (e) => { e.target.value = e.target.value.toUpperCase(); };
  $('#cardForm').onsubmit = (e) => {
    e.preventDefault();
    const cls = $('#lgClass').value.trim(), code = $('#lgCard').value.trim();
    if (!cls || !code) { $('#cardErr').textContent = 'Em nhập đủ Mã lớp và Mã thẻ nhé.'; return; }
    const st = Store.loginWith(cls, code);
    if (st) return finish({ name: st.name, method: 'card', role: 'hs', studentId: st.id }, e.submitter);
    // bản chạy thử: mã chưa khớp vẫn cho vào, mở vở học sinh mẫu đầu lớp 7A1
    const s1 = Store.student('s1');
    finish({ name: s1?.name || 'Học sinh', method: 'card', role: 'hs', studentId: 's1', note: `Bản chạy thử: mã thẻ “${code}” chưa có trong lớp nên Puppy mở vở của học sinh mẫu ${s1?.name || ''} (7A1).` }, e.submitter);
  };

  // Vào học thử nhanh (Lớp 7A1)
  $$('[data-quick]', card).forEach((b) => (b.onclick = () => {
    const s1 = Store.student('s1');
    finish({ name: s1?.name || 'Học sinh 7A1', method: 'demo', role: 'hs', studentId: 's1' }, b);
  }));

  show('email');
}
