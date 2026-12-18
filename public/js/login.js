// login.js — Màn mở đầu "Học Bàn" (theo file Hướng dẫn của giáo viên, 2 trang):
//   Cảnh 1: ngôi nhà, Puppy đứng trước cửa vẫy đuôi, hòm thư xanh dựng cờ vàng.
//   Cảnh chuyển: nắp hòm thư gạt xuống → phong bì (đang dán tem Puppy) trượt ra, bay tới giữa trang
//                → tem bật ra, nắp phong bì lật mở 3D → lá thư gấp đôi trượt lên khỏi túi
//                → nửa trên lá thư lật mở theo nếp gấp (có đổ bóng như giấy thật).
//   Cảnh 2: lá thư chính là form đăng nhập (Google · mã 6 số qua email · thẻ học sinh).
// Mọi chuyển động chỉ dùng transform/opacity (chạy bằng GPU) để mượt cả trên điện thoại.
// Bản chạy thử: nút Google và mã email chưa nối dịch vụ thật — mọi email / mã thẻ đều vào được,
// mã thẻ khớp với lớp (do giáo viên cấp ở mục "Thẻ đăng nhập") sẽ mở đúng vở của học sinh đó.
// Có máy chủ (tài khoản thật): lá thư có 3 cách vào – Học sinh (mã lớp + PIN), Thầy cô (email + mật khẩu),
// Phụ huynh (mã phụ huynh). Máy chủ kiểm tra mã, cấp phiên đăng nhập và quyết định vai trò.
import * as Sound from './sound.js';
import * as Api from './api.js';
import * as Store from './store.js';
import * as Auth from './auth.js';
import { PuppyMascot } from './puppy-mascot.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const IMG = 'img/intro/';
const INTRO_KEY = 'hoc-ban.intro-seen';

const G_LOGO = `<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

// icon nét mảnh (màn chiếu · bình thí nghiệm · sổ) cho 3 thẻ tính năng
const ICON = {
  lesson: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="3.2" width="15" height="10.3" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7 17.2h6M10 13.5v3.7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M8.6 6.3v4.3l3.6-2.15z" fill="currentColor"/></svg>',
  lab: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.8 2.4h4.4M8.6 2.4v5.2L4 15.3a1.5 1.5 0 0 0 1.3 2.3h9.4a1.5 1.5 0 0 0 1.3-2.3l-4.6-7.7V2.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M6.2 12.6h7.6" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="14.8" r="1" fill="currentColor"/><circle cx="11.6" cy="13.9" r=".8" fill="currentColor"/></svg>',
  book: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 3.2h9.3a1.8 1.8 0 0 1 1.8 1.8v12H6.3a1.8 1.8 0 0 1-1.8-1.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M4.5 15.2a1.8 1.8 0 0 1 1.8-1.8h9.3M7.6 6.6h5M7.6 9.2h3.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
};
// icon trong form (nét 1.7, cùng một bộ)
const svg = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const FI = {
  mail: svg('<rect x="2.6" y="4.4" width="14.8" height="11.2" rx="2"/><path d="m3.4 5.6 6.6 5.2 6.6-5.2"/>'),
  lock: svg('<rect x="4.2" y="8.6" width="11.6" height="8.4" rx="1.8"/><path d="M6.8 8.6V6.4a3.2 3.2 0 0 1 6.4 0v2.2"/>'),
  card: svg('<rect x="2.4" y="4.2" width="15.2" height="11.6" rx="2"/><circle cx="7.3" cy="9.2" r="1.9"/><path d="M4.6 13.4c.6-1.3 1.6-1.9 2.7-1.9s2.1.6 2.7 1.9M12 8h3.4M12 11h2.4"/>'),
  school: svg('<path d="M2.6 7.6 10 4l7.4 3.6L10 11.2z"/><path d="M5.6 9.2v4c1.2 1.3 2.7 2 4.4 2s3.2-.7 4.4-2v-4"/>'),
  key: svg('<circle cx="6.8" cy="12.6" r="3.4"/><path d="m9.2 10.2 7-7M13.6 5.8l2 2M11.8 7.6l1.6 1.6"/>'),
  back: svg('<path d="M12.5 4.8 7.3 10l5.2 5.2"/>'),
  info: svg('<circle cx="10" cy="10" r="7.4"/><path d="M10 9.2v4.4M10 6.6v.1"/>'),
};
const WAVE = `<svg viewBox="0 0 40 8" preserveAspectRatio="none" aria-hidden="true"><path d="M1 5 Q5.5 0.5 10 5 T19 5 T28 5 T39 5" fill="none" stroke="#F5B52E" stroke-width="2.4" stroke-linecap="round"/></svg>`;

// ---- phong bì vẽ bằng vector (sắc nét ở mọi cỡ màn hình) ----
const FLAP_PATH = 'M0 0H100L55.4 26.9Q50 30.3 44.6 26.9Z';
const BOT_PATH = 'M0 47C14 38.6 33 25.6 50 23.3C67 25.6 86 38.6 100 47V48H0Z';
const ENV_DEFS = `<svg class="hb-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="hbE-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23338A"/><stop offset="1" stop-color="#1A276B"/></linearGradient>
  <linearGradient id="hbE-bot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F2E7A"/><stop offset="1" stop-color="#16225D"/></linearGradient>
  <linearGradient id="hbE-flap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3C94"/><stop offset="1" stop-color="#202F7C"/></linearGradient>
  <pattern id="hbE-tex" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".55" height="1.4" fill="#fff" fill-opacity=".035"/></pattern>
  <pattern id="hbE-lin" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="3.2" height="3.2" fill="#EEF2FC"/><rect width="1.1" height="3.2" fill="#D9E2F8"/></pattern>
</defs></svg>`;
const POCKET = `<svg class="env-pocket" viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 0L50 22.6L100 0V48H0Z" fill="url(#hbE-side)"/>
  <path d="M0 0L50 22.6L0 48Z" fill="#fff" fill-opacity=".03"/>
  <path d="${BOT_PATH}" fill="#050A28" fill-opacity=".3" transform="translate(0 -.9)"/>
  <path d="${BOT_PATH}" fill="url(#hbE-bot)"/>
  <path d="M0 0L50 22.6L100 0V48H0Z" fill="url(#hbE-tex)"/>
  <path d="M0 0L50 22.6L100 0" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.3" vector-effect="non-scaling-stroke"/>
  <path d="M0 47C14 38.6 33 25.6 50 23.3C67 25.6 86 38.6 100 47" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="1" vector-effect="non-scaling-stroke"/>
</svg>`;
const FLAP_FRONT = `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
  <path d="${FLAP_PATH}" fill="#050A28" fill-opacity=".32" transform="translate(0 1.1)"/>
  <path d="${FLAP_PATH}" fill="url(#hbE-flap)"/>
  <path d="${FLAP_PATH}" fill="url(#hbE-tex)"/>
  <path d="M0 .2L44.6 27Q50 30.4 55.4 27L100 .2" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.3" vector-effect="non-scaling-stroke"/>
</svg>`;
const FLAP_BACK = `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
  <path d="${FLAP_PATH}" fill="url(#hbE-lin)"/>
  <path d="${FLAP_PATH}" fill="none" stroke="#1F2E79" stroke-opacity=".55" stroke-width="2" vector-effect="non-scaling-stroke"/>
</svg>`;
// tem dán miệng phong bì: hình tròn răng cưa vàng, dấu chân Puppy
const SEAL = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <circle cx="20" cy="21.2" r="18.4" fill="#0B1240" fill-opacity=".28"/>
  <circle cx="20" cy="20" r="16.6" fill="#F2B226" stroke="#F2B226" stroke-width="4.6" stroke-dasharray="2.3 1.95"/>
  <circle cx="20" cy="20" r="13.6" fill="none" stroke="#9A6400" stroke-opacity=".3" stroke-width="1"/>
  <g fill="#fff"><ellipse cx="20" cy="23.6" rx="5.5" ry="4.5"/><circle cx="13.7" cy="17.2" r="2.3"/><circle cx="17.7" cy="13.6" r="2.3"/><circle cx="22.3" cy="13.6" r="2.3"/><circle cx="26.3" cy="17.2" r="2.3"/></g>
</svg>`;

// Khối logo dùng chung cho màn mở đầu
export const brandHTML = (cls = '') => `
  <div class="hb-brand ${cls}">
    <img class="hb-logo" src="img/logo.svg" alt="" width="76" height="76">
    <div><b class="hb-name">HỌC BÀN</b>
      <small class="hb-slogan"><span class="wv">HỌC${WAVE}</span> TRƯỚC Ở NHÀ - LÊN LỚP CÙNG <span class="wv">BÀN${WAVE}</span></small></div>
  </div>`;

export function viewLogin(main, { onLogin, notice = '' }) {
  const server = Api.enabled();
  const demoCode = String(Math.floor(100000 + Math.random() * 900000));
  const views = server ? SERVER_VIEWS() : DEMO_VIEWS(demoCode);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem(INTRO_KEY) === '1'; } catch {}
  let email = '';

  main.innerHTML = `
  <div class="hb-page" id="hbPage" data-stage="house">
    ${ENV_DEFS}
    <header class="hb-top">${brandHTML()}<span class="hb-top-r"><button type="button" class="hb-skip" id="hbSkip">Bỏ qua ›</button><button type="button" class="hb-music" id="hbMusic" data-sfx="none" aria-pressed="false"><span class="ic" aria-hidden="true">♪</span><span class="t">Bật nhạc</span></button></span></header>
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
          <div class="env-wrap" id="envWrap">
            <div class="letter-slot" id="letterSlot">
              <div class="letter-move" id="letterMove">
                <div class="letter" id="letter">
                  <header class="lt-head">
                    <h2>Đăng nhập</h2>
                    <button type="button" class="lt-help" id="helpBtn" aria-expanded="false" aria-controls="helpPop"><i aria-hidden="true">?</i><span>Hướng dẫn</span></button>
                  </header>
                  <p class="lt-hello">Chào bạn! Puppy đã giữ sẵn vở học cho bạn.</p>

${views}
                  <p class="lt-sign" aria-hidden="true">Thân mến, Puppy 🐾</p>
                </div>

                <!-- nửa trên lá thư khi còn gấp: mặt trước (bản sao nội dung) / mặt sau (ghi địa chỉ, dán tem) -->
                <div class="fold" id="fold" aria-hidden="true">
                  <div class="fold-face front" id="foldFront"><i class="shade"></i></div>
                  <div class="fold-face back" id="foldBack">
                    <div class="fb-in">
                      <span class="fb-stamp"><img src="img/logo.svg" alt="" width="64" height="64"><small>KHTN 7</small></span>
                      <span class="fb-mark"><b>HỌC BÀN</b><small>THƯ MỜI</small></span>
                      <p class="fb-to"><small>Gửi:</small> Bạn nhỏ chăm học</p>
                      <p class="fb-from"><small>Từ:</small> Puppy 🐾 · Nhà Học Bàn</p>
                    </div>
                    <i class="shade"></i>
                  </div>
                </div>
                <i class="fold-cast" id="foldCast" aria-hidden="true"></i>
              </div>
            </div>

            <div class="env-body" id="envBody" aria-hidden="true">
              <i class="env-shadow"></i>
              <div class="env-back"></div>
              <div class="env-flap" id="envFlap">
                <div class="flap-face front" id="flapFront">${FLAP_FRONT}<span class="env-seal" id="envSeal">${SEAL}</span></div>
                <div class="flap-face back" id="flapBack">${FLAP_BACK}</div>
              </div>
              ${POCKET}
            </div>

            <div class="lt-help-pop" id="helpPop" hidden>
              <b>Hướng dẫn nhanh</b>
              <ul>${server ? `
                <li><b>Học sinh</b>: nhập <b>Mã lớp</b> và <b>Mã PIN</b> in trên thẻ thầy cô phát.</li>
                <li><b>Thầy cô</b>: bấm <i>Thầy cô: đăng nhập bằng email</i>, nhập email và mật khẩu do trường cấp.</li>
                <li><b>Phụ huynh</b>: bấm <i>Phụ huynh: nhập mã phụ huynh</i>, nhập mã trên thẻ phụ huynh thầy cô gửi.</li>
                <li>Dữ liệu học tập lưu trên máy chủ của trường – chỉ thầy cô lớp em và bố mẹ em xem được. Dùng máy chung thì nhớ bấm <b>Đăng xuất</b>.</li>` : `
                <li><b>Thầy cô, phụ huynh</b> (hoặc học sinh có email): bấm <i>Đăng nhập bằng Google</i>, hoặc nhập email để nhận mã 6 số.</li>
                <li><b>Học sinh</b>: bấm <i>Học sinh: đăng nhập bằng thẻ</i>, nhập <b>Mã lớp</b> và <b>Mã thẻ</b> in trên thẻ thầy cô phát.</li>
                <li>Không cần mật khẩu. Tiến độ học được lưu để lần sau học tiếp.</li>
                <li class="demo-li">Bản chạy thử: chưa gửi email thật – mọi email và mã thẻ đều vào được.</li>`}
              </ul>
              <button type="button" class="lt-link" id="helpClose">Đã hiểu</button>
            </div>
          </div>
        </div>
      </section>

      <section class="hb-right">
        <h1 class="hb-title"><span>Chuẩn bị ở nhà,</span><span class="blue">tự tin trên lớp.</span></h1>
        <p class="hb-desc">Học liệu số chủ đề “Phân tử - Liên kết hóa học” KHTN 7</p>
        <p class="hb-tag">Học không khó - Có Puppy lo</p>
        <ul class="hb-pills" aria-label="Trong Học Bàn có">
          <li class="hb-pill">${ICON.lesson}Bài giảng điện tử</li>
          <li class="hb-pill">${ICON.lab}Xưởng ghép phân tử</li>
          <li class="hb-pill">${ICON.book}Sổ chuẩn bị</li>
        </ul>
        <div class="hb-pup2" id="hbPup2" aria-hidden="true">${PuppyMascot({ mood: 'happy', size: 170, waving: true, label: 'Puppy vẫy tay chào' })}</div>
      </section>
      <div class="hb-under" id="hbUnder">${server ? `
        <p class="hb-demo">🔒 Dữ liệu học tập lưu trên máy chủ của trường · chỉ thầy cô lớp em và bố mẹ xem được · <button type="button" class="lt-link xs" id="hbReplay">↺ Xem lại cảnh mở thư</button></p>` : `
        <button type="button" class="hb-quick" data-quick>⚡ Vào học thử nhanh (Lớp 7A1)</button>
        <p class="hb-demo">Bản chạy thử · chưa kết nối Google hay hộp thư thật · <button type="button" class="lt-link xs" id="hbReplay">↺ Xem lại cảnh mở thư</button></p>`}
      </div>
    </div>
    <p class="sr-only" id="hbLive" aria-live="polite"></p>
  </div>`;

  const page = $('#hbPage'), env = $('#hbEnv'), letter = $('#letter');
  const slot = $('#letterSlot'), move = $('#letterMove'), body = $('#envBody');
  const flap = $('#envFlap'), fold = $('#fold'), foldFront = $('#foldFront');
  let playing = null; // { cancelled, rush, wake }
  let lift = 0;       // màn hình thấp (điện thoại): nâng phong bì lên cho thấy trọn lúc mở, rồi hạ về chỗ cũ khi lá thư trượt ra

  // ---------- trạng thái cuối (= trang 2 của file) ----------
  const finalState = () => {
    page.dataset.stage = 'letter';
    [env, $('#hbScene'), $('#mbDoor'), $('#mbFlag'), $('#hbPup2')].forEach((el) => el.getAnimations({ subtree: true }).forEach((a) => a.cancel()));
    $$('.letter', foldFront).forEach((c) => c.remove()); // bỏ bản sao dùng cho hoạt hình
    letter.inert = false; $('#hbUnder').inert = false;
    $('#hbLive').textContent = 'Lá thư đã mở. Mời bạn đăng nhập.';
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch {}
  };

  // ---------- hoạt hình (Web Animations API, chỉ transform/opacity) ----------
  // chờ một lúc, hoặc dừng chờ ngay khi học sinh bấm vào hòm thư
  const wait = (me, ms) => new Promise((res) => { const t = setTimeout(res, me.rush ? 0 : ms); me.wake = () => { clearTimeout(t); res(); }; });
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  // Lá thư gấp đôi phải nằm gọn trong túi: đo theo bố cục thật (đúng cả trên điện thoại)
  const measure = () => {
    const L = letter.offsetHeight, H = body.offsetHeight;
    const letterTop = slot.offsetTop + move.offsetTop;
    const D = Math.max(0, Math.round(body.offsetTop + H * 0.06 - (letterTop + L / 2)));
    env.style.setProperty('--inside', `${D}px`);
    return D;
  };
  // Mặt trước nửa trên = bản sao y hệt lá thư thật (chỉ để nhìn), cắt đúng nửa trên
  const buildFold = () => {
    $$('.letter', foldFront).forEach((c) => c.remove());
    const c = letter.cloneNode(true);
    c.removeAttribute('id');
    $$('[id]', c).forEach((x) => x.removeAttribute('id'));
    $$('[name]', c).forEach((x) => x.removeAttribute('name'));
    $$('[for]', c).forEach((x) => x.removeAttribute('for'));
    c.inert = true;
    c.style.height = `${letter.offsetHeight}px`;
    foldFront.prepend(c);
  };

  async function playIntro() {
    const me = (playing = { cancelled: false, rush: false });
    const alive = () => !me.cancelled && page.isConnected && playing === me;
    page.dataset.stage = 'house';
    $('#helpPop').hidden = true; $('#helpBtn').setAttribute('aria-expanded', 'false');
    letter.inert = true; $('#hbUnder').inert = true;
    $('#hbLive').textContent = 'Puppy đang đứng trước cửa nhà, hòm thư có thư mới.';
    // chờ ảnh tải xong để chuyển động không bị giật
    await Promise.all($$('img', page).map((im) => (im.complete ? 0 : im.decode().catch(() => 0))));
    if (!alive()) return;
    measure();
    page.classList.add('ready');
    await wait(me, 1100); if (!alive()) return;
    $('#hbBark').classList.add('on');                      // Puppy sủa báo có thư
    Sound.play('pup');
    await wait(me, 1300); if (!alive()) return;
    await openMailbox(); if (!alive()) return;
    await flyEnvelope(); if (!alive()) return;
    await openLetter(alive); if (!alive()) return;
    finalState();
  }

  // 1) Nắp hòm thư gạt xuống, cờ hạ xuống
  async function openMailbox() {
    $('#hbBark').classList.remove('on');
    page.dataset.stage = 'opening';
    Sound.play('mailbox');
    const door = $('#mbDoor').animate([
      { transform: 'perspective(260px) rotateX(0deg)' },
      { transform: 'perspective(260px) rotateX(-128deg)', offset: 0.78 },
      { transform: 'perspective(260px) rotateX(-116deg)' },
    ], { duration: 820, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' });
    $('#mbFlag').animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(96deg)', offset: 0.8 }, { transform: 'rotate(88deg)' }],
      { duration: 700, delay: 150, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
    await door.finished.catch(() => {});
  }

  // 2) Phong bì (đang dán kín) trượt ra khỏi hòm thư rồi bay tới giữa trang (kĩ thuật FLIP)
  async function flyEnvelope() {
    page.dataset.stage = 'flying';
    Sound.play('whoosh');
    const to = body.getBoundingClientRect();
    const door = $('#mbDoor').getBoundingClientRect(), box = $('#hbMailbox').getBoundingClientRect();
    const startW = Math.max(30, box.width * 0.62);
    const s = startW / to.width;
    const sx = door.left + door.width * 0.05 - to.left, sy = box.top + box.height * 0.2 - to.top;
    const envRect = env.getBoundingClientRect();
    env.style.transformOrigin = `${to.left - envRect.left}px ${to.top - envRect.top}px`; // gốc = góc trái trên phong bì
    lift = Math.max(0, Math.min(Math.round(to.bottom - (innerHeight - 18)), Math.round(to.top - 70)));
    $('#hbScene').animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }],
      { duration: 800, delay: 420, easing: 'ease-in', fill: 'forwards' });
    $('#hbPup2').animate([{ opacity: 0, transform: 'translateY(24px) scale(.9)' }, { opacity: 1, transform: 'none' }],
      { duration: 700, delay: 1000, easing: 'cubic-bezier(.2,1.3,.5,1)', fill: 'forwards' });
    const fly = env.animate([
      { transform: `translate(${sx}px, ${sy}px) scale(${s}) rotate(-6deg)`, opacity: 0 },
      { transform: `translate(${sx - startW * 0.55}px, ${sy + 4}px) scale(${s * 1.04}) rotate(-10deg)`, opacity: 1, offset: 0.16 },
      { transform: `translate(${sx * 0.38}px, ${sy * 0.3 - 36}px) scale(${0.58 + s * 0.42}) rotate(-4deg)`, opacity: 1, offset: 0.62 },
      { transform: `translate(0px, ${-lift}px) scale(1) rotate(0deg)`, opacity: 1 },
    ], { duration: 1400, easing: 'cubic-bezier(.42,.05,.2,1)', fill: 'forwards' });
    await fly.finished.catch(() => {});
  }

  // 3) Tem bật ra → nắp phong bì lật mở → lá thư gấp đôi trượt lên → nửa trên lật mở theo nếp gấp
  async function openLetter(alive) {
    page.dataset.stage = 'unfolding';
    env.style.transformOrigin = '';
    buildFold();
    const D = measure();
    const keep = { fill: 'forwards' };

    // tem dán miệng phong bì bật ra
    Sound.play('seal');
    $('#envSeal').animate([
      { transform: 'scale(1) rotate(0deg)', opacity: 1 },
      { transform: 'scale(1.16) rotate(-6deg)', opacity: 1, offset: 0.35 },
      { transform: 'translate(0, -55%) scale(.45) rotate(-28deg)', opacity: 0 },
    ], { duration: 440, easing: 'cubic-bezier(.4,0,.2,1)', ...keep });
    await sleep(260); if (!alive()) return;

    // nắp lật mở ra phía người xem rồi ra sau (đổi lớp đúng lúc nắp dựng đứng 90°)
    const F = 760, fEase = 'cubic-bezier(.5,0,.25,1)';
    Sound.play('paper');
    flap.animate([
      { transform: 'perspective(1100px) rotateX(0deg)', zIndex: 6 },
      { transform: 'perspective(1100px) rotateX(90deg)', zIndex: 6, offset: 0.5 },
      { transform: 'perspective(1100px) rotateX(90deg)', zIndex: 2, offset: 0.5001 },
      { transform: 'perspective(1100px) rotateX(180deg)', zIndex: 2 },
    ], { duration: F, easing: fEase, ...keep });
    $('#flapFront').animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5001 }, { opacity: 0 }], { duration: F, easing: fEase, ...keep });
    $('#flapBack').animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.5001 }, { opacity: 1 }], { duration: F, easing: fEase, ...keep });
    await sleep(F * 0.6); if (!alive()) return;

    // lá thư (đang gấp đôi) trượt lên khỏi túi, nhô quá một chút rồi đứng lại
    const S = 900;
    if (lift) env.animate([{ transform: `translateY(${-lift}px)` }, { transform: 'translateY(0px)' }], { duration: S + 250, easing: 'cubic-bezier(.45,0,.25,1)', ...keep });
    move.animate([
      { transform: `translateY(${D}px)` },
      { transform: 'translateY(-14px)', offset: 0.78 },
      { transform: 'translateY(0px)' },
    ], { duration: S, easing: 'cubic-bezier(.3,.7,.3,1)', ...keep });
    await sleep(S * 0.84); if (!alive()) return;

    // mở nếp gấp: nửa trên quay quanh nếp gấp từ -180° lên 0° (vượt nhẹ +5° rồi về, như giấy bật lại)
    const U = 1050, uEase = 'cubic-bezier(.4,0,.2,1)';
    Sound.play('paper');
    setTimeout(() => { if (alive()) Sound.play('letter'); }, U * 0.8);
    const mid = 0.84 * (90 / 185);           // thời điểm nửa trên dựng đứng (−90°)
    const a = mid - 0.0005, b = mid + 0.0005;
    const R = (d) => `perspective(1400px) rotateX(${d}deg)`;
    const u = fold.animate([{ transform: R(-180) }, { transform: R(5), offset: 0.84 }, { transform: R(0) }], { duration: U, easing: uEase, ...keep });
    $('.fold-face.front', fold).animate([{ opacity: 0 }, { opacity: 0, offset: a }, { opacity: 1, offset: b }, { opacity: 1 }], { duration: U, easing: uEase, ...keep });
    $('.fold-face.back', fold).animate([{ opacity: 1 }, { opacity: 1, offset: a }, { opacity: 0, offset: b }, { opacity: 0 }], { duration: U, easing: uEase, ...keep });
    $('.fold-face.front .shade', fold).animate([{ opacity: 0.55 }, { opacity: 0.55, offset: b }, { opacity: 0, offset: 0.84 }, { opacity: 0 }], { duration: U, easing: uEase, ...keep });
    $('.fold-face.back .shade', fold).animate([{ opacity: 0 }, { opacity: 0.45, offset: a }, { opacity: 0.45 }], { duration: U, easing: uEase, ...keep });
    $('#foldCast').animate([{ opacity: 0.9 }, { opacity: 0.55, offset: b }, { opacity: 0, offset: 0.8 }, { opacity: 0 }], { duration: U, easing: uEase, ...keep });
    await u.finished.catch(() => {});
  }

  const skip = () => { if (playing) playing.cancelled = true; playing = null; finalState(); };
  $('#hbSkip').onclick = skip;
  const musicBtn = $('#hbMusic');
  const paintMusic = () => {
    const on = Sound.prefs.music && Sound.unlocked() && Sound.playing();
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.classList.toggle('on', on);
    musicBtn.classList.toggle('hint', Sound.prefs.music && !on);
    $('.t', musicBtn).textContent = on ? 'Nhạc: Bật' : Sound.prefs.music ? 'Bật nhạc' : 'Nhạc: Tắt';
    musicBtn.title = on ? 'Tắt nhạc chờ' : 'Bật nhạc chờ (nhạc không lời)';
  };
  let viaUnlock = false;
  ['pointerdown', 'keydown'].forEach((ev) => musicBtn.addEventListener(ev, (e) => { viaUnlock = Sound.isUnlockEvent(e); }));
  musicBtn.onclick = () => {
    // cú chạm này vừa "mở khóa" âm thanh và nhạc chờ bắt đầu phát → giữ nguyên, không tắt
    if (Sound.prefs.music && (viaUnlock || !Sound.unlocked())) { viaUnlock = false; setTimeout(paintMusic, 200); return; }
    viaUnlock = false;
    Sound.setPrefs({ music: !Sound.prefs.music });
    if (Sound.prefs.music) Sound.play('toggleOn');
    paintMusic();
  };
  paintMusic();
  const offMusic = Sound.onChange(() => { if (!musicBtn.isConnected) offMusic(); else paintMusic(); });
  // trình duyệt chỉ cho phát nhạc sau lần chạm/gõ đầu tiên → cập nhật nút ngay sau lần đó
  ['pointerdown', 'keydown'].forEach((ev) => page.addEventListener(ev, () => setTimeout(paintMusic, 200), { once: true }));
  $('#hbMailbox').onclick = () => { if (playing && page.dataset.stage === 'house') { playing.rush = true; playing.wake?.(); } };
  $('#hbReplay').onclick = () => { skip(); requestAnimationFrame(() => playIntro()); };

  // ---------- form trong lá thư ----------
  const show = (v, focusSel) => {
    letter.dataset.view = v;
    $$('.lt-view', letter).forEach((x) => { const on = x.dataset.v === v; x.hidden = !on; x.classList.toggle('in', on); });
    if (focusSel) setTimeout(() => $(focusSel)?.focus({ preventScroll: true }), 60);
  };
  const setErr = (input, box, msg) => {
    if (msg && !$(box).textContent) Sound.play('error');
    $(box).textContent = msg;
    $(input)?.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  const finish = (acc, btn) => {
    Sound.play('login');
    if (btn) { btn.disabled = true; btn.classList.add('busy'); }
    page.classList.add('leaving');
    setTimeout(() => onLogin(Auth.signIn(acc)), 420);
  };
  const helpToggle = (open) => {
    $('#helpPop').hidden = !open;
    $('#helpBtn').setAttribute('aria-expanded', String(open));
  };
  $('#helpBtn').onclick = () => helpToggle($('#helpPop').hidden);
  $('#helpClose').onclick = () => helpToggle(false);
  const FOCUS = { card: '#lgClass', email: '#lgEmail', gv: '#lgEmail', ph: '#lgParent', code: '#lgCode6' };
  $$('[data-go]', letter).forEach((b) => (b.onclick = () => show(b.dataset.go, FOCUS[b.dataset.go])));
  if (server) { bindServer(); return; }
  $('#regBtn').onclick = () => { $('#regNote').hidden = false; $('#lgEmail').focus(); };

  // Google (chạy thử)
  $('#gBtn').onclick = (e) => {
    const b = e.currentTarget;
    b.querySelector('span').textContent = 'Đang kết nối Google…';
    finish({ name: 'Người dùng Google', method: 'google', role: 'hs' }, b);
  };
  // Email → mã 6 số
  $('#lgEmail').oninput = () => { if ($('#emailErr').textContent) setErr('#lgEmail', '#emailErr', ''); };
  $('#emailForm').onsubmit = (e) => {
    e.preventDefault();
    const v = $('#lgEmail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { setErr('#lgEmail', '#emailErr', 'Email chưa đúng dạng, ví dụ: ten@gmail.com'); $('#lgEmail').focus(); return; }
    setErr('#lgEmail', '#emailErr', '');
    email = v;
    $('#sentTo').textContent = v;
    Sound.play('confirm');
    show('code', '#lgCode6');
  };
  $('#lgCode6').oninput = (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); setErr('#lgCode6', '#codeErr', ''); };
  $('#codeForm').onsubmit = (e) => {
    e.preventDefault();
    const code = $('#lgCode6').value.replace(/\D/g, '');
    if (code.length !== 6) { setErr('#lgCode6', '#codeErr', 'Mã gồm đúng 6 chữ số.'); return; }
    finish({ name: Auth.nameFromEmail(email), email, method: 'email', role: e.target.role.value }, e.submitter);
  };
  // Học sinh: thẻ đăng nhập
  $('#lgCard').oninput = (e) => { e.target.value = e.target.value.toUpperCase(); setErr('#lgCard', '#cardErr', ''); };
  $('#lgClass').oninput = () => setErr('#lgCard', '#cardErr', '');
  $('#cardForm').onsubmit = (e) => {
    e.preventDefault();
    const cls = $('#lgClass').value.trim(), code = $('#lgCard').value.trim();
    if (!cls || !code) { setErr(cls ? '#lgCard' : '#lgClass', '#cardErr', 'Em nhập đủ Mã lớp và Mã thẻ nhé.'); return; }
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
  start();

  function start() { if (reduce || seen) { page.classList.add('ready'); finalState(); } else playIntro(); }

  // ---------- có máy chủ: đăng nhập thật ----------
  function bindServer() {
    const send = async (path, body, input, box, btn) => {
      setErr(input, box, '');
      btn.disabled = true; btn.classList.add('busy');
      try {
        const b = await Api.post(path, body);
        finish(Store.signedIn(b), btn);
      } catch (err) {
        btn.disabled = false; btn.classList.remove('busy');
        setErr(input, box, err.message);
        $(input)?.focus();
      }
    };
    $('#lgCard').oninput = (e) => { e.target.value = e.target.value.toUpperCase(); setErr('#lgCard', '#cardErr', ''); };
    $('#lgClass').oninput = (e) => { e.target.value = e.target.value.toUpperCase(); setErr('#lgCard', '#cardErr', ''); };
    $('#cardForm').onsubmit = (e) => {
      e.preventDefault();
      const cls = $('#lgClass').value.trim(), pin = $('#lgCard').value.trim();
      if (!cls || !pin) { setErr(cls ? '#lgCard' : '#lgClass', '#cardErr', 'Em nhập đủ Mã lớp và Mã PIN nhé.'); return; }
      send('/api/auth/student', { classCode: cls, pin }, '#lgCard', '#cardErr', e.submitter || $('#cardForm .lt-primary'));
    };
    $('#lgEmail').oninput = () => setErr('#lgEmail', '#gvErr', '');
    $('#lgPass').oninput = () => setErr('#lgPass', '#gvErr', '');
    $('#gvForm').onsubmit = (e) => {
      e.preventDefault();
      const email = $('#lgEmail').value.trim(), password = $('#lgPass').value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setErr('#lgEmail', '#gvErr', 'Email chưa đúng dạng, ví dụ: ten@truong.edu.vn'); $('#lgEmail').focus(); return; }
      if (!password) { setErr('#lgPass', '#gvErr', 'Thầy cô nhập mật khẩu nhé.'); $('#lgPass').focus(); return; }
      send('/api/auth/teacher', { email, password }, '#lgPass', '#gvErr', e.submitter || $('#gvForm .lt-primary'));
    };
    $('#lgParent').oninput = (e) => { e.target.value = e.target.value.toUpperCase(); setErr('#lgParent', '#phErr', ''); };
    $('#phLoginForm').onsubmit = (e) => {
      e.preventDefault();
      const code = $('#lgParent').value.replace(/[\s-]/g, '');
      if (code.length < 6) { setErr('#lgParent', '#phErr', 'Mã phụ huynh có dạng PH-XXX-XXX, anh/chị kiểm tra lại thẻ nhé.'); return; }
      send('/api/auth/parent', { parentCode: code }, '#lgParent', '#phErr', e.submitter || $('#phLoginForm .lt-primary'));
    };
    show('card');
    if (notice) $('#cardErr').textContent = notice;
    start();
  }
}

// Các màn trong lá thư (dựng lúc mở trang để dùng biến FI, G_LOGO…)
function DEMO_VIEWS(demoCode) {
  return `                  <!-- 1. Mặc định: Google / email -->
                  <div class="lt-view" data-v="email">
                    <button type="button" class="lt-google" id="gBtn">${G_LOGO}<span>Đăng nhập bằng Google</span></button>
                    <p class="lt-or"><span>hoặc nhận mã qua email</span></p>
                    <form id="emailForm" class="lt-form" novalidate>
                      <label class="lt-label" for="lgEmail">Email</label>
                      <div class="lt-control">${FI.mail}<input id="lgEmail" class="lt-input" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="ten@gmail.com" required aria-describedby="emailErr"></div>
                      <p class="lt-err" id="emailErr" role="alert"></p>
                      <button class="lt-primary" type="submit" data-sfx="none">Gửi mã 6 số</button>
                    </form>
                    <p class="lt-note">${FI.lock} Không cần mật khẩu – mã 6 số tới hộp thư sau vài giây.</p>
                    <button type="button" class="lt-alt" data-go="card">${FI.card}<span>Học sinh: đăng nhập bằng thẻ</span></button>
                    <p class="lt-foot">Chưa có tài khoản? <button type="button" class="lt-link" id="regBtn">Đăng ký</button></p>
                    <p class="lt-reg" id="regNote" hidden>${FI.info}<span>Tài khoản được tạo tự động ở lần đăng nhập đầu tiên bằng Google hoặc email.</span></p>
                  </div>

                  <!-- 2. Nhập mã 6 số gửi qua email -->
                  <div class="lt-view" data-v="code" hidden>
                    <p class="lt-sub">Mã 6 số đã gửi tới <b id="sentTo"></b></p>
                    <p class="lt-demo">${FI.info}<span>Bản chạy thử chưa gửi email thật – mã thử <b>${demoCode.slice(0, 3)} ${demoCode.slice(3)}</b> đã điền sẵn.</span></p>
                    <form id="codeForm" class="lt-form" novalidate>
                      <label class="lt-label" for="lgCode6">Mã 6 số</label>
                      <input id="lgCode6" class="lt-input code6" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" value="${demoCode}" required aria-describedby="codeErr">
                      <p class="lt-err" id="codeErr" role="alert"></p>
                      <fieldset class="lt-roles"><legend>Bạn vào với vai trò</legend>
                        <label><input type="radio" name="role" value="hs" checked><span>🎒 Học sinh</span></label>
                        <label><input type="radio" name="role" value="gv"><span>🍎 Giáo viên</span></label>
                        <label><input type="radio" name="role" value="ph"><span>🏠 Phụ huynh</span></label>
                      </fieldset>
                      <button class="lt-primary" type="submit" data-sfx="none">Xác nhận &amp; mở vở</button>
                    </form>
                    <button type="button" class="lt-back" data-go="email">${FI.back}<span>Đổi email khác</span></button>
                  </div>

                  <!-- 3. Học sinh: đăng nhập bằng thẻ -->
                  <div class="lt-view" data-v="card" hidden>
                    <p class="lt-sub">Học sinh: đăng nhập bằng thẻ thầy cô phát</p>
                    <form id="cardForm" class="lt-form" novalidate>
                      <label class="lt-label" for="lgClass">Mã lớp</label>
                      <div class="lt-control">${FI.school}<input id="lgClass" class="lt-input" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="VD: 7A1" required></div>
                      <label class="lt-label" for="lgCard">Mã thẻ 6 ký tự</label>
                      <div class="lt-control">${FI.key}<input id="lgCard" class="lt-input mono" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="VD: HS-012" required aria-describedby="cardErr"></div>
                      <p class="lt-err" id="cardErr" role="alert"></p>
                      <button class="lt-primary" type="submit" data-sfx="none">Mở vở học ngay</button>
                    </form>
                    <button type="button" class="lt-back" data-go="email">${FI.back}<span>Quay lại đăng nhập bằng email</span></button>
                  </div>`;
}
function SERVER_VIEWS() {
  return `                  <!-- 1. Học sinh: mã lớp + mã PIN (mặc định) -->
                  <div class="lt-view" data-v="card">
                    <p class="lt-sub">Học sinh: nhập thẻ thầy cô phát</p>
                    <form id="cardForm" class="lt-form" novalidate>
                      <label class="lt-label" for="lgClass">Mã lớp</label>
                      <div class="lt-control">${FI.school}<input id="lgClass" class="lt-input mono" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="VD: 7A1-K3M9" required></div>
                      <label class="lt-label" for="lgCard">Mã PIN 6 ký tự</label>
                      <div class="lt-control">${FI.key}<input id="lgCard" class="lt-input mono" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="VD: K3M9QZ" required aria-describedby="cardErr"></div>
                      <p class="lt-err" id="cardErr" role="alert"></p>
                      <button class="lt-primary" type="submit" data-sfx="none">Mở vở học ngay</button>
                    </form>
                    <div class="lt-alts">
                      <button type="button" class="lt-alt" data-go="gv">${FI.mail}<span>Thầy cô: đăng nhập bằng email</span></button>
                      <button type="button" class="lt-alt" data-go="ph">${FI.card}<span>Phụ huynh: nhập mã phụ huynh</span></button>
                    </div>
                  </div>

                  <!-- 2. Thầy cô: email + mật khẩu -->
                  <div class="lt-view" data-v="gv" hidden>
                    <p class="lt-sub">Thầy cô đăng nhập</p>
                    <form id="gvForm" class="lt-form" novalidate>
                      <label class="lt-label" for="lgEmail">Email</label>
                      <div class="lt-control">${FI.mail}<input id="lgEmail" class="lt-input" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="ten@truong.edu.vn" required aria-describedby="gvErr"></div>
                      <label class="lt-label" for="lgPass">Mật khẩu</label>
                      <div class="lt-control">${FI.lock}<input id="lgPass" class="lt-input" type="password" autocomplete="current-password" required aria-describedby="gvErr"></div>
                      <p class="lt-err" id="gvErr" role="alert"></p>
                      <button class="lt-primary" type="submit" data-sfx="none">Vào bàn làm việc</button>
                    </form>
                    <p class="lt-note">${FI.info} Quên mật khẩu? Nhờ người quản trị trang của trường đặt lại.</p>
                    <button type="button" class="lt-back" data-go="card">${FI.back}<span>Quay lại đăng nhập học sinh</span></button>
                  </div>

                  <!-- 3. Phụ huynh: mã phụ huynh -->
                  <div class="lt-view" data-v="ph" hidden>
                    <p class="lt-sub">Phụ huynh: nhập mã trên thẻ phụ huynh</p>
                    <form id="phLoginForm" class="lt-form" novalidate>
                      <label class="lt-label" for="lgParent">Mã phụ huynh</label>
                      <div class="lt-control">${FI.key}<input id="lgParent" class="lt-input mono" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="VD: PH-K3M-9QZ" required aria-describedby="phErr"></div>
                      <p class="lt-err" id="phErr" role="alert"></p>
                      <button class="lt-primary" type="submit" data-sfx="none">Xem việc học của con</button>
                    </form>
                    <p class="lt-note">${FI.lock} Mỗi mã chỉ mở được báo cáo của một học sinh. Thầy cô cấp mã mới khi cần.</p>
                    <button type="button" class="lt-back" data-go="card">${FI.back}<span>Quay lại đăng nhập học sinh</span></button>
                  </div>`;
}
