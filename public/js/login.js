// login.js — Màn mở đầu "Học Bàn" (theo file Hướng dẫn của giáo viên, 2 trang):
//   Cảnh 1: ngôi nhà, Puppy đứng trước cửa vẫy đuôi, hòm thư xanh dựng cờ vàng.
//   Cảnh chuyển: nắp hòm thư gạt xuống mở ra → phong bì trượt ra, bay sang trái → nắp phong bì mở
//                → lá thư trượt lên và mở gấp ra.
//   Cảnh 2: lá thư chính là form đăng nhập (Google · mã 6 số qua email · thẻ học sinh).
// Bản chạy thử: nút Google và mã email chưa nối dịch vụ thật — mọi email / mã thẻ đều vào được,
// mã thẻ khớp với lớp (do giáo viên cấp ở mục "Thẻ đăng nhập") sẽ mở đúng vở của học sinh đó.
import * as Store from './store.js';
import * as Auth from './auth.js';
import { PuppyMascot } from './puppy-mascot.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const IMG = 'img/intro/';
const INTRO_KEY = 'hoc-ban.intro-seen';
const G_LOGO = `<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
// icon nét mảnh như trong file (màn chiếu · bình thí nghiệm · sổ)
const ICON = {
  lesson: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="3.2" width="15" height="10.3" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7 17.2h6M10 13.5v3.7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M8.6 6.3v4.3l3.6-2.15z" fill="currentColor"/></svg>',
  lab: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.8 2.4h4.4M8.6 2.4v5.2L4 15.3a1.5 1.5 0 0 0 1.3 2.3h9.4a1.5 1.5 0 0 0 1.3-2.3l-4.6-7.7V2.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M6.2 12.6h7.6" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="14.8" r="1" fill="currentColor"/><circle cx="11.6" cy="13.9" r=".8" fill="currentColor"/></svg>',
  book: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 3.2h9.3a1.8 1.8 0 0 1 1.8 1.8v12H6.3a1.8 1.8 0 0 1-1.8-1.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M4.5 15.2a1.8 1.8 0 0 1 1.8-1.8h9.3M7.6 6.6h5M7.6 9.2h3.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
};
const WAVE = `<svg viewBox="0 0 40 8" preserveAspectRatio="none" aria-hidden="true"><path d="M1 5 Q5.5 0.5 10 5 T19 5 T28 5 T39 5" fill="none" stroke="#F5B52E" stroke-width="2.4" stroke-linecap="round"/></svg>`;

// Khối logo dùng chung cho màn mở đầu (và thanh menu sau khi vào)
export const brandHTML = (cls = '') => `
  <div class="hb-brand ${cls}">
    <img class="hb-logo" src="${IMG}logo.png" alt="" width="76" height="76">
    <div><b class="hb-name">HỌC BÀN</b>
      <small class="hb-slogan"><span class="wv">HỌC${WAVE}</span> TRƯỚC Ở NHÀ - LÊN LỚP CÙNG <span class="wv">BÀN${WAVE}</span></small></div>
  </div>`;

export function viewLogin(main, { onLogin }) {
  const demoCode = String(Math.floor(100000 + Math.random() * 900000));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem(INTRO_KEY) === '1'; } catch {}
  let email = '';

  main.innerHTML = `
  <div class="hb-page" id="hbPage" data-stage="house">
    <header class="hb-top">${brandHTML()}<button type="button" class="hb-skip" id="hbSkip">Bỏ qua ›</button></header>
    <div class="hb-grid">
      <section class="hb-left" aria-label="Lá thư đăng nhập">
        <!-- CẢNH 1: ngôi nhà + Puppy + hòm thư -->
        <div class="hb-scene" id="hbScene" aria-hidden="true">
          <img class="hb-house" src="${IMG}house.webp" alt="" width="1000" height="941">
          <div class="hb-pup" id="hbPup">${PuppyMascot({ mood: 'happy', size: 160, waving: true, label: 'Puppy vẫy đuôi chào trước cửa nhà' })}
            <span class="hb-bark" id="hbBark">Gâu! Có thư cho bạn!</span></div>
          <button type="button" class="hb-mailbox" id="hbMailbox" tabindex="-1" title="Mở hòm thư">
            <img class="mb-body" src="${IMG}mailbox-body.webp" alt="" width="336" height="536">
            <span class="mb-door" id="mbDoor"><img class="front" src="${IMG}mailbox-door.webp" alt=""><img class="back" src="${IMG}mailbox-door.webp" alt=""></span>
            <img class="mb-flag" id="mbFlag" src="${IMG}mailbox-flag.webp" alt="" width="115" height="266">
          </button>
        </div>

        <!-- CẢNH 2: phong bì + lá thư (form đăng nhập) -->
        <div class="hb-env" id="hbEnv">
          <div class="env-back"></div>
          <div class="env-flap" id="envFlap"><span class="flap-front"></span><span class="flap-back"></span></div>
          <div class="letter-wrap" id="letterWrap">
            <div class="letter" id="letter">
              <header class="lt-head"><h2>Đăng nhập</h2>
                <button type="button" class="lt-help" id="helpBtn" aria-expanded="false" aria-controls="helpPop"><span>Hướng dẫn</span><i aria-hidden="true">?</i></button></header>


              <!-- 1. Mặc định: Google / email -->
              <div class="lt-view" data-v="email">
                <button type="button" class="lt-google" id="gBtn">${G_LOGO}<span>Đăng nhập bằng Google</span></button>
                <p class="lt-or">hoặc nhận mã qua email</p>
                <form id="emailForm" class="lt-form" novalidate>
                  <label for="lgEmail">Email</label>
                  <input id="lgEmail" class="lt-input" type="email" inputmode="email" autocomplete="email" placeholder="ten@gmail.com" required>
                  <p class="lt-err" id="emailErr" role="alert"></p>
                  <button class="lt-primary" type="submit">Gửi mã 6 số</button>
                </form>
                <p class="lt-note">Không cần mật khẩu: mã 6 số tới hộp thư sau vài giây.</p>
                <button type="button" class="lt-link" data-go="card">Học sinh: đăng nhập bằng thẻ</button>
                <hr class="lt-hr">
                <p class="lt-foot">Chưa có tài khoản?<br><button type="button" class="lt-link sm" id="regBtn">Đăng ký</button></p>
                <p class="lt-reg" id="regNote" hidden>Tài khoản được tạo tự động ở lần đăng nhập đầu tiên bằng Google hoặc email.</p>
              </div>

              <!-- 2. Nhập mã 6 số gửi qua email -->
              <div class="lt-view" data-v="code" hidden>
                <p class="lt-sub">Mã 6 số đã gửi tới <b id="sentTo"></b></p>
                <p class="lt-demo">Bản chạy thử chưa gửi email thật – mã thử <b>${demoCode.slice(0, 3)} ${demoCode.slice(3)}</b> đã điền sẵn.</p>
                <form id="codeForm" class="lt-form" novalidate>
                  <label for="lgCode6">Mã 6 số</label>
                  <input id="lgCode6" class="lt-input code6" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" value="${demoCode}" required>
                  <p class="lt-err" id="codeErr" role="alert"></p>
                  <fieldset class="lt-roles"><legend>Bạn vào với vai trò</legend>
                    <label><input type="radio" name="role" value="hs" checked><span>Học sinh</span></label>
                    <label><input type="radio" name="role" value="gv"><span>Giáo viên</span></label>
                    <label><input type="radio" name="role" value="ph"><span>Phụ huynh</span></label>
                  </fieldset>
                  <button class="lt-primary" type="submit">Xác nhận &amp; mở vở</button>
                </form>
                <button type="button" class="lt-link" data-go="email">← Đổi email khác</button>
              </div>

              <!-- 3. Học sinh: đăng nhập bằng thẻ -->
              <div class="lt-view" data-v="card" hidden>
                <p class="lt-sub">Học sinh: đăng nhập bằng thẻ thầy cô phát</p>
                <form id="cardForm" class="lt-form" novalidate>
                  <label for="lgClass">Mã lớp</label>
                  <input id="lgClass" class="lt-input" autocomplete="off" placeholder="VD: 7A1" required>
                  <label for="lgCard">Mã thẻ 6 ký tự</label>
                  <input id="lgCard" class="lt-input code6" autocomplete="off" maxlength="8" placeholder="VD: HS-012" required>
                  <p class="lt-err" id="cardErr" role="alert"></p>
                  <button class="lt-primary" type="submit">Mở vở học ngay</button>
                </form>
                <button type="button" class="lt-link" data-go="email">← Quay lại đăng nhập bằng email</button>
              </div>
            </div>
            <div class="letter-cover" id="letterCover" aria-hidden="true"></div>
          </div>
          <img class="env-pocket" src="${IMG}envelope.webp" alt="" width="900" height="644">
          <div class="lt-help-pop" id="helpPop" hidden>
                <b>Hướng dẫn nhanh</b>
                <ul>
                  <li><b>Thầy cô, phụ huynh</b> (hoặc học sinh có email): bấm <i>Đăng nhập bằng Google</i>, hoặc nhập email để nhận mã 6 số.</li>
                  <li><b>Học sinh</b>: bấm <i>Học sinh: đăng nhập bằng thẻ</i>, nhập <b>Mã lớp</b> và <b>Mã thẻ</b> in trên thẻ thầy cô phát.</li>
                  <li>Không cần mật khẩu. Tiến độ học được lưu để lần sau học tiếp.</li>
                  <li class="demo-li">Bản chạy thử: chưa gửi email thật – mọi email và mã thẻ đều vào được.</li>
                </ul>
                <button type="button" class="lt-link sm" id="helpClose">Đã hiểu</button>
              </div>
        </div>

      </section>

      <section class="hb-right">
        <h1 class="hb-title"><span>Chuẩn bị ở nhà,</span><span class="blue">tự tin trên lớp.</span></h1>
        <p class="hb-desc">Học liệu số chủ đề “Phân tử - Liên kết hóa học” KHTN 7</p>
        <p class="hb-tag">Học không khó - Có Puppy lo</p>
        <div class="hb-pills">
          <span class="hb-pill">${ICON.lesson}Bài giảng Xem – Thử – Hỏi</span>
          <span class="hb-pill">${ICON.lab}Xưởng phân tử</span>
          <span class="hb-pill">${ICON.book}Sổ chuẩn bị</span>
        </div>
        <div class="hb-pup2" id="hbPup2" aria-hidden="true">${PuppyMascot({ mood: 'happy', size: 170, waving: true, label: 'Puppy vẫy tay chào' })}</div>
      </section>
      <div class="hb-under" id="hbUnder">
          <button type="button" class="hb-quick" data-quick>⚡ Vào học thử nhanh (Lớp 7A1)</button>
          <p class="hb-demo">Bản chạy thử · chưa kết nối Google hay hộp thư thật · <button type="button" class="lt-link xs" id="hbReplay">↺ Xem lại cảnh mở thư</button></p>
        </div>
    </div>
    <p class="sr-only" id="hbLive" aria-live="polite"></p>
  </div>`;

  const page = $('#hbPage'), env = $('#hbEnv'), letter = $('#letter'), wrap = $('#letterWrap');
  const flap = $('#envFlap'), cover = $('#letterCover');
  let playing = null; // { cancelled }

  // ---------- trạng thái cuối (= trang 2 của file) ----------
  const finalState = () => {
    page.dataset.stage = 'letter';
    [env, wrap, letter, flap, cover, $('#hbScene'), $('#mbDoor'), $('#mbFlag'), $('#hbPup2')].forEach((el) => el.getAnimations({ subtree: true }).forEach((a) => a.cancel()));
    letter.inert = false; $('#hbUnder').inert = false;
    $('#hbLive').textContent = 'Lá thư đã mở. Mời bạn đăng nhập.';
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch {}
  };

  // ---------- hoạt hình mở thư (Web Animations API) ----------
  // chờ một lúc, hoặc dừng chờ ngay khi học sinh bấm vào hòm thư
  const wait = (me, ms) => new Promise((res) => { const t = setTimeout(res, me.rush ? 0 : ms); me.wake = () => { clearTimeout(t); res(); }; });
  // khoảng lá thư phải tụt xuống để nằm gọn trong túi phong bì (đo theo bố cục thật, đúng cả trên điện thoại)
  const setInside = () => {
    const pocketTop = $('.env-pocket', env).offsetTop, letterTop = wrap.offsetTop;
    env.style.setProperty('--inside', `${Math.max(0, pocketTop - letterTop + 8)}px`);
    return pocketTop - letterTop + 8;
  };
  async function playIntro() {
    const me = (playing = { cancelled: false, rush: false });
    setInside();
    const alive = () => !me.cancelled && page.isConnected;
    page.dataset.stage = 'house';
    letter.inert = true; $('#hbUnder').inert = true;
    $('#hbLive').textContent = 'Puppy đang đứng trước cửa nhà, hòm thư có thư mới.';
    // chờ ảnh tải xong để chuyển động không bị giật
    await Promise.all($$('img', page).map((im) => (im.complete ? 0 : im.decode().catch(() => 0))));
    if (!alive()) return;
    page.classList.add('ready');
    await wait(me, 1100); if (!alive()) return;
    $('#hbBark').classList.add('on');                      // Puppy sủa báo có thư
    await wait(me, 1300); if (!alive()) return;
    await openMailbox(me); if (!alive()) return;
    await flyEnvelope(me); if (!alive()) return;
    await openLetter(me); if (!alive()) return;
    finalState();
  }

  // 1) Nắp hòm thư gạt xuống, cờ hạ xuống
  async function openMailbox() {
    $('#hbBark').classList.remove('on');
    page.dataset.stage = 'opening';
    const door = $('#mbDoor').animate([
      { transform: 'perspective(260px) rotateX(0deg)' },
      { transform: 'perspective(260px) rotateX(-128deg)', offset: .78 },
      { transform: 'perspective(260px) rotateX(-116deg)' },
    ], { duration: 820, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' });
    $('#mbFlag').animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(96deg)', offset: .8 }, { transform: 'rotate(88deg)' }],
      { duration: 700, delay: 150, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
    await door.finished.catch(() => {});
  }

  // 2) Phong bì trượt ra khỏi hòm thư rồi bay sang chỗ lá thư (kĩ thuật FLIP)
  async function flyEnvelope() {
    page.dataset.stage = 'flying';
    const pocket = $('.env-pocket', env);
    const to = pocket.getBoundingClientRect();
    const door = $('#mbDoor').getBoundingClientRect(), box = $('#hbMailbox').getBoundingClientRect();
    // điểm xuất phát: miệng hòm thư (mặt trước), phong bì thu nhỏ
    const startW = Math.max(28, box.width * 0.62);
    const s = startW / to.width;
    const sx = door.left + door.width * 0.05 - to.left, sy = box.top + box.height * 0.22 - to.top;
    const envRect = env.getBoundingClientRect();
    const ox = to.left - envRect.left, oy = to.top - envRect.top; // gốc biến đổi = góc trái trên của túi phong bì
    env.style.transformOrigin = `${ox}px ${oy}px`;
    $('#hbScene').animate([{ opacity: 1, transform: 'none', filter: 'none' }, { opacity: 0, transform: 'translateX(-6%) scale(.94)', filter: 'blur(2px)' }],
      { duration: 900, delay: 520, easing: 'ease-in', fill: 'forwards' });
    $('#hbPup2').animate([{ opacity: 0, transform: 'translateY(24px) scale(.9)' }, { opacity: 1, transform: 'none' }],
      { duration: 700, delay: 1100, easing: 'cubic-bezier(.2,1.3,.5,1)', fill: 'forwards' });
    const fly = env.animate([
      { transform: `translate(${sx}px, ${sy}px) scale(${s}) rotate(-8deg)`, opacity: 0 },
      { transform: `translate(${sx - startW * 0.7}px, ${sy + 6}px) scale(${s}) rotate(-12deg)`, opacity: 1, offset: .22 },
      { transform: `translate(${sx * 0.35}px, ${sy * 0.2 - 60}px) scale(${0.62 + s * 0.3}) rotate(-6deg)`, opacity: 1, offset: .7 },
      { transform: 'translate(0, 0) scale(1) rotate(1.4deg)', opacity: 1 },
    ], { duration: 1500, easing: 'cubic-bezier(.33,.0,.2,1)', fill: 'forwards' });
    await fly.finished.catch(() => {});
  }

  // 3) Nắp phong bì mở → lá thư trượt lên → lá thư mở gấp ra
  async function openLetter() {
    page.dataset.stage = 'unfolding';
    const flip = flap.animate([
      { transform: 'perspective(900px) rotateX(0deg)', zIndex: 6 },
      { transform: 'perspective(900px) rotateX(90deg)', zIndex: 6, offset: .5 },
      { transform: 'perspective(900px) rotateX(90deg)', zIndex: 2, offset: .5001 },
      { transform: 'perspective(900px) rotateX(180deg)', zIndex: 2 },
    ], { duration: 620, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' });
    await flip.finished.catch(() => {});
    const slide = wrap.animate([{ transform: `translateY(${setInside()}px)` }, { transform: 'translateY(-10px)', offset: .82 }, { transform: 'translateY(0)' }],
      { duration: 900, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'forwards' });
    await slide.finished.catch(() => {});
    // lá thư gấp đôi mở ra: nửa giấy che lật lên, phần dưới lá thư hiện dần
    const unfold = cover.animate([
      { transform: 'perspective(1100px) rotateX(0deg)', opacity: 1 },
      { transform: 'perspective(1100px) rotateX(-90deg)', opacity: 1, offset: .55 },
      { transform: 'perspective(1100px) rotateX(-90deg)', opacity: 0 },
    ], { duration: 760, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' });
    letter.animate([{ clipPath: 'inset(0 0 50% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 760, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' });
    $$('.lt-view:not([hidden]) > *, .lt-head', letter).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 300 + i * 45, easing: 'ease-out', fill: 'backwards' }));
    await unfold.finished.catch(() => {});
  }

  const skip = () => { if (playing) playing.cancelled = true; finalState(); };
  $('#hbSkip').onclick = skip;
  $('#hbMailbox').onclick = () => { if (playing && page.dataset.stage === 'house') { playing.rush = true; playing.wake?.(); } };
  $('#hbReplay').onclick = () => { finalState(); requestAnimationFrame(() => playIntro()); };

  // ---------- form trong lá thư ----------
  const show = (v, focusSel) => {
    letter.dataset.view = v;
    $$('.lt-view', letter).forEach((x) => { const on = x.dataset.v === v; x.hidden = !on; x.classList.toggle('in', on); });
    if (focusSel) setTimeout(() => $(focusSel)?.focus({ preventScroll: true }), 60);
  };
  const finish = (acc, btn) => {
    if (btn) { btn.disabled = true; btn.classList.add('busy'); }
    page.classList.add('leaving');
    setTimeout(() => onLogin(Auth.signIn(acc)), 420);
  };
  const helpToggle = (open) => {
    const pop = $('#helpPop'); pop.hidden = !open;
    $('#helpBtn').setAttribute('aria-expanded', String(open));
  };
  $('#helpBtn').onclick = () => helpToggle($('#helpPop').hidden);
  $('#helpClose').onclick = () => helpToggle(false);
  $('#regBtn').onclick = () => { $('#regNote').hidden = false; $('#lgEmail').focus(); };
  $$('[data-go]', letter).forEach((b) => (b.onclick = () => show(b.dataset.go, b.dataset.go === 'card' ? '#lgClass' : '#lgEmail')));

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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { $('#emailErr').textContent = 'Email chưa đúng dạng, ví dụ: ten@gmail.com'; $('#lgEmail').focus(); return; }
    $('#emailErr').textContent = '';
    email = v;
    $('#sentTo').textContent = v;
    show('code', '#lgCode6');
  };
  $('#codeForm').onsubmit = (e) => {
    e.preventDefault();
    const code = $('#lgCode6').value.replace(/\D/g, '');
    if (code.length !== 6) { $('#codeErr').textContent = 'Mã gồm đúng 6 chữ số.'; return; }
    finish({ name: Auth.nameFromEmail(email), email, method: 'email', role: e.target.role.value }, e.submitter);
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
  $$('[data-quick]', page).forEach((b) => (b.onclick = () => {
    const s1 = Store.student('s1');
    finish({ name: s1?.name || 'Học sinh 7A1', method: 'demo', role: 'hs', studentId: 's1' }, b);
  }));

  show('email');
  if (reduce || seen) { page.classList.add('ready'); finalState(); } else playIntro();
}
