// editor.js — trình soạn học liệu cho giáo viên. Sửa trực tiếp, tự lưu nháp trên máy; bấm "Lưu lên máy chủ" để HS thấy.
import { esc } from './format.js';
import { renderVisual, setElements, VISUAL_TYPES } from './visuals.js';
import * as Voice from './voice.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const DRAFT = 'goc-phan-tu.draft';
let C = null;
let sel = { kind: 'site' };
let dirty = false;

const VIS_LABEL = { molecules: 'Mô hình phân tử', mass: 'Tính khối lượng phân tử', bohr: 'Mô hình nguyên tử (lớp electron)', ionic: 'Hoạt hình liên kết ion (NaCl)', covalent: 'Hoạt hình liên kết cộng hóa trị (H₂)', compare: 'So sánh chất ion – cộng hóa trị', valence: 'Hóa trị trong phân tử', rule: 'Cân quy tắc hóa trị (tương tác)', percent: 'Biểu đồ % khối lượng', image: 'Ảnh (tải lên)', video: 'Video (tải lên)', youtube: 'Video YouTube', embed: 'Nhúng trang (Canva, PhET, Google Slides…)' };

const status = (t, ok = true) => { $('#status').innerHTML = `<span class="${ok ? 'msg-ok' : 'msg-bad'}">${esc(t)}</span>`; };
const markDirty = () => { dirty = true; localStorage.setItem(DRAFT, JSON.stringify(C)); status('Đã lưu nháp trên máy (chưa lên máy chủ)'); };

function getPath(p) { return p.split('.').reduce((o, k) => o?.[k], C); }
function setPath(p, v) { const ks = p.split('.'); const last = ks.pop(); const o = ks.reduce((o, k) => (o[k] ??= /^\d+$/.test(k) ? [] : {}), C); o[last] = v; }

// ---- trường nhập ----
const F = {
  text: (label, p, ph = '') => `<div class="fld"><label>${label}</label><input type="text" data-p="${p}" value="${esc(getPath(p) ?? '')}" placeholder="${esc(ph)}"></div>`,
  num: (label, p) => `<div class="fld"><label>${label}</label><input type="number" data-p="${p}" data-k="num" value="${esc(getPath(p) ?? '')}"></div>`,
  area: (label, p, rows = 4, ph = '') => `<div class="fld"><label>${label}</label><textarea data-p="${p}" rows="${rows}" placeholder="${esc(ph)}">${esc(getPath(p) ?? '')}</textarea></div>`,
  lines: (label, p, rows = 3) => `<div class="fld"><label>${label} <span class="tiny">(mỗi dòng một ý)</span></label><textarea data-p="${p}" data-k="lines" rows="${rows}">${esc((getPath(p) || []).join('\n'))}</textarea></div>`,
  csv: (label, p) => `<div class="fld"><label>${label} <span class="tiny">(cách nhau bởi dấu phẩy)</span></label><input type="text" data-p="${p}" data-k="csv" value="${esc((getPath(p) || []).join(', '))}"></div>`,
  color: (label, p) => `<div class="fld"><label>${label}</label><input type="color" data-p="${p}" value="${esc(getPath(p) || '#1769C8')}"></div>`,
};
const HELP_BODY = `<div class="help">Định dạng: <code>**đậm**</code> · <code>*tô nhấn*</code> · dòng bắt đầu <code>- </code> là gạch đầu dòng · bảng: <code>| Cột 1 | Cột 2 |</code> · công thức gõ thường <code>H2O</code>, <code>Fe2O3</code> tự viết chỉ số dưới · ion: <code>Na^+</code>, <code>Cl^-</code></div>`;
const HELP_SCRIPT = `<div class="help">🎙️ <b>Kịch bản giảng</b> (Puppy đọc): <code>*ý chính*</code> → lấy nhịp trước ý chính, đọc chậm và rõ hơn (mỗi câu chỉ nên nhấn 1 ý) · <code>||</code> → chuyển ý, nghỉ hơi lâu hơn · câu kết thúc bằng <code>?</code> → chừa thời gian cho HS nghĩ · <code>…</code> → kéo dài hồi hộp · <code>[[H2O|hát hai ô]]</code> → đọc theo ý thầy cô. Viết như đang nói chuyện với HS, câu ngắn.</div>`;

function questionEditor(p, title) {
  const q = getPath(p);
  if (!q) return `<div class="box"><h4>${title}</h4><button class="btn sm" data-act="addcheck" data-p="${p}">+ Thêm câu hỏi kiểm tra nhanh</button></div>`;
  return `<div class="box"><h4>${title}</h4>
    ${F.area('Câu hỏi', p + '.q', 2)}
    <label>Các lựa chọn (chọn nút tròn ở đáp án đúng)</label>
    ${[0, 1, 2, 3].map((i) => `<div class="opt-row"><input type="radio" name="${p}" data-p="${p}.answer" data-k="num" value="${i}" ${q.answer === i ? 'checked' : ''}><input type="text" data-p="${p}.options.${i}" value="${esc(q.options?.[i] ?? '')}" placeholder="Lựa chọn ${'ABCD'[i]}"></div>`).join('')}
    ${F.lines('Gợi ý từng bậc (từ nhẹ đến rõ, KHÔNG ghi đáp án)', p + '.hints', 3)}
    ${F.area('Giải thích (hiện sau khi HS trả lời đúng / nộp bài)', p + '.explain', 2)}
    <button class="btn sm ghost" data-act="delq" data-p="${p}">🗑 Xóa câu hỏi này</button></div>`;
}

function visualEditor(p) {
  const v = getPath(p) || {};
  const type = v.type || '';
  let extra = '';
  if (['image', 'video'].includes(type)) extra = F.text('Đường dẫn tệp', p + '.src') + `<div class="bar-actions"><label class="btn sm">⬆️ Tải tệp lên<input type="file" data-up="${p}.src" accept="${type === 'image' ? 'image/*' : 'video/*'}" hidden></label></div>` + F.text('Chú thích', p + '.caption');
  if (type === 'youtube') extra = F.text('Link YouTube', p + '.src', 'https://www.youtube.com/watch?v=...') + F.text('Chú thích', p + '.caption');
  if (type === 'embed') extra = F.text('Link nhúng (embed)', p + '.src') + F.text('Chú thích', p + '.caption');
  if (['molecules', 'bohr', 'valence'].includes(type)) extra = F.csv('Các chất / nguyên tố hiển thị (VD: H2O, CO2, NaCl, Cu, He, CH4, NH3, O2, N2, H2, HCl)', p + '.items');
  if (['mass', 'percent'].includes(type)) extra = F.csv('Các công thức để HS bấm chọn', p + '.options');
  if (type === 'rule') extra = `<div class="two">${F.text('Nguyên tố A', p + '.a')}${F.num('Hóa trị A', p + '.va')}${F.text('Nguyên tố B', p + '.b')}${F.num('Hóa trị B', p + '.vb')}</div>`;
  if (type === 'covalent') extra = '';
  return `<div class="box"><h4>🎨 Hình minh họa</h4><label>Loại hình</label><select data-p="${p}.type"><option value="">— Không có —</option>${VISUAL_TYPES.map((t) => `<option value="${t}" ${t === type ? 'selected' : ''}>${VIS_LABEL[t] || t}</option>`).join('')}</select>${extra}<div class="preview-v" id="pv"></div></div>`;
}

// ---- cây điều hướng ----
function tree() {
  const t = $('#tree');
  const a = (s, label) => `<a data-sel='${JSON.stringify(s)}' class="${JSON.stringify(s) === JSON.stringify(sel) ? 'on' : ''}">${label}</a>`;
  t.innerHTML = a({ kind: 'site' }, '🏠 Thông tin trang') + C.lessons.map((l, li) => `
    <div class="grp"><span>${esc(l.code)} · ${esc(l.title)}</span></div>
    ${a({ kind: 'lesson', li }, '📘 Thông tin & khởi động')}
    <div class="sub">${l.slides.map((s, si) => a({ kind: 'slide', li, si }, `${si + 1}. ${esc(s.title)}`)).join('')}
      <a data-act="addslide" data-li="${li}">＋ Thêm bước</a></div>
    ${a({ kind: 'quiz', li }, `📝 Thử sức (${l.quiz.length} câu)`)}
    ${a({ kind: 'puppy', li }, '🐶 Gợi ý của Puppy')}`).join('') + `<div class="grp"></div><a data-act="addlesson">＋ Thêm bài học</a>`;
  $$('[data-sel]', t).forEach((x) => (x.onclick = () => { sel = JSON.parse(x.dataset.sel); render(); }));
  $$('[data-act]', t).forEach((x) => (x.onclick = () => act(x.dataset.act, x.dataset)));
}

// ---- biểu mẫu ----
function render() {
  tree();
  const f = $('#form');
  const { kind, li, si } = sel;
  const L = `lessons.${li}`;
  if (kind === 'site') {
    f.innerHTML = `<h2>Thông tin trang</h2>${F.text('Tên trang', 'site.title')}${F.text('Khẩu hiệu', 'site.tagline')}${F.text('Tên chủ đề', 'site.topic')}${F.text('Giáo viên', 'site.teacher')}
      ${F.area('Lời chào của Puppy (tiếng Việt)', 'site.welcome', 2)}${F.area('Lời chào của Puppy (English)', 'site.welcome_en', 2)}
      <div class="bar-actions"><button class="btn sm" data-say="site.welcome">▶ Nghe Puppy chào</button></div>`;
  } else if (kind === 'lesson') {
    f.innerHTML = `<h2>${esc(getPath(L + '.code'))} – Thông tin bài</h2><div class="two">${F.text('Mã bài (VD: Bài 5)', L + '.code')}${F.num('Thời lượng gợi ý (phút)', L + '.minutes')}</div>
      ${F.text('Tên bài', L + '.title')}${F.text('Tên bài (English)', L + '.title_en')}${F.color('Màu chủ đạo', L + '.color')}
      ${F.lines('Mục tiêu bài học', L + '.goals', 4)}
      <div class="box"><h4>⭐ Khởi động</h4>${F.area('Câu hỏi khởi động', L + '.warmup.question', 2)}${F.area('Câu hỏi khởi động (English)', L + '.warmup.question_en', 2)}${F.text('Gợi ý', L + '.warmup.hint')}</div>
      <div class="bar-actions"><button class="btn sm ghost" data-act="dellesson" data-li="${li}">🗑 Xóa cả bài này</button><button class="btn sm" data-act="mvlesson" data-li="${li}" data-d="-1">↑ Lên</button><button class="btn sm" data-act="mvlesson" data-li="${li}" data-d="1">↓ Xuống</button></div>`;
  } else if (kind === 'slide') {
    const S = `${L}.slides.${si}`;
    f.innerHTML = `<h2>Bước ${si + 1}: ${esc(getPath(S + '.title'))}</h2>
      <div class="two">${F.text('Tiêu đề', S + '.title')}${F.text('Tiêu đề (English)', S + '.title_en')}</div>
      ${F.area('Nội dung hiển thị', S + '.body', 8)}${HELP_BODY}
      ${visualEditor(S + '.visual')}
      <div class="box"><h4>🎙️ Puppy giảng</h4>${HELP_SCRIPT}
        ${F.area('Kịch bản tiếng Việt', S + '.script.vi', 6)}<div class="bar-actions"><button class="btn sm" data-say="${S}.script.vi" data-lang="vi">▶ Nghe thử (Việt)</button><button class="btn sm" data-stop>■ Dừng</button></div>
        ${F.area('Kịch bản English', S + '.script.en', 6)}<div class="bar-actions"><button class="btn sm" data-say="${S}.script.en" data-lang="en">▶ Listen (English)</button></div></div>
      ${questionEditor(S + '.check', '✅ Câu hỏi kiểm tra nhanh')}
      <div class="bar-actions"><button class="btn sm" data-act="mvslide" data-d="-1">↑ Lên</button><button class="btn sm" data-act="mvslide" data-d="1">↓ Xuống</button><button class="btn sm ghost" data-act="delslide">🗑 Xóa bước này</button></div>`;
    const pv = $('#pv'); const v = getPath(S + '.visual');
    if (pv) { pv.innerHTML = renderVisual(v, pv) || '<p class="tiny">Chưa có hình.</p>'; }
  } else if (kind === 'quiz') {
    const qs = getPath(L + '.quiz');
    f.innerHTML = `<h2>Thử sức – ${esc(getPath(L + '.code'))}</h2><p class="muted">Bộ câu hỏi HS làm sau khi xem hết các bước.</p>
      ${qs.map((_, i) => questionEditor(`${L}.quiz.${i}`, `Câu ${i + 1}`)).join('')}
      <button class="btn" data-act="addquiz">＋ Thêm câu hỏi</button>`;
  } else if (kind === 'puppy') {
    const ts = getPath(L + '.puppy') || [];
    f.innerHTML = `<h2>🐶 Gợi ý của Puppy – ${esc(getPath(L + '.code'))}</h2>
      <div class="help">Khi HS hỏi có chứa <b>từ khóa</b>, Puppy trả lời bằng <b>từng bước gợi ý</b> (mỗi lần HS bấm "Gợi ý tiếp" mới hiện bước sau). Từ khóa gõ không dấu cũng được. Viết gợi ý dạng <b>câu hỏi dẫn dắt</b>, đừng nêu đáp án. (Khi bật AI, Puppy cũng dùng các gợi ý này làm mẫu.)</div>
      ${ts.map((_, i) => `<div class="box">${F.csv('Từ khóa HS hay hỏi', `${L}.puppy.${i}.keys`)}${F.lines('Các bước gợi ý', `${L}.puppy.${i}.steps`, 4)}<button class="btn sm ghost" data-act="delhint" data-i="${i}">🗑 Xóa</button></div>`).join('')}
      <button class="btn" data-act="addhint">＋ Thêm chủ đề gợi ý</button>`;
  }
  bind(f);
}

function bind(f) {
  $$('[data-p]', f).forEach((el) => {
    const ev = el.tagName === 'SELECT' || el.type === 'radio' || el.type === 'color' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      let v = el.value;
      if (el.dataset.k === 'num') v = v === '' ? undefined : +v;
      if (el.dataset.k === 'lines') v = v.split('\n').map((x) => x.trim()).filter(Boolean);
      if (el.dataset.k === 'csv') v = v.split(',').map((x) => x.trim()).filter(Boolean);
      setPath(el.dataset.p, v);
      markDirty();
      if (el.tagName === 'SELECT' || el.dataset.p.includes('.visual.')) { if (el.tagName === 'SELECT') render(); else { const pv = $('#pv'); if (pv) pv.innerHTML = renderVisual(getPath(el.dataset.p.replace(/\.visual\..*/, '.visual')), pv) || ''; } }
      if (/\.title$/.test(el.dataset.p)) tree();
    });
  });
  $$('[data-act]', f).forEach((x) => (x.onclick = () => act(x.dataset.act, x.dataset)));
  $$('[data-say]', f).forEach((b) => (b.onclick = () => Voice.speak(getPath(b.dataset.say) || '', { lang: b.dataset.lang || 'vi' })));
  $$('[data-stop]', f).forEach((b) => (b.onclick = () => Voice.stop()));
  $$('[data-up]', f).forEach((inp) => (inp.onchange = () => uploadFile(inp.files[0], inp.dataset.up)));
}

const blankQ = () => ({ q: '', options: ['', '', '', ''], answer: 0, hints: [], explain: '' });
function act(a, d) {
  const L = C.lessons[sel.li];
  const sure = (m) => confirm(m);
  if (a === 'addlesson') { C.lessons.push({ id: 'bai' + Date.now().toString(36), code: 'Bài mới', title: 'Tên bài', color: '#1769C8', minutes: 20, goals: [], warmup: { question: '', hint: '' }, slides: [], quiz: [], puppy: [] }); sel = { kind: 'lesson', li: C.lessons.length - 1 }; }
  if (a === 'dellesson' && sure('Xóa cả bài này?')) { C.lessons.splice(+d.li, 1); sel = { kind: 'site' }; }
  if (a === 'mvlesson') { const i = +d.li, j = i + +d.d; if (C.lessons[j]) { [C.lessons[i], C.lessons[j]] = [C.lessons[j], C.lessons[i]]; sel.li = j; } }
  if (a === 'addslide') { const l = C.lessons[+d.li]; l.slides.push({ id: 's' + Date.now().toString(36), title: 'Bước mới', body: '', visual: { type: '' }, script: { vi: '', en: '' } }); sel = { kind: 'slide', li: +d.li, si: l.slides.length - 1 }; }
  if (a === 'delslide' && sure('Xóa bước này?')) { L.slides.splice(sel.si, 1); sel = { kind: 'lesson', li: sel.li }; }
  if (a === 'mvslide') { const i = sel.si, j = i + +d.d; if (L.slides[j]) { [L.slides[i], L.slides[j]] = [L.slides[j], L.slides[i]]; sel.si = j; } }
  if (a === 'addcheck') setPath(d.p, blankQ());
  if (a === 'delq' && sure('Xóa câu hỏi này?')) { const ks = d.p.split('.'); const last = ks.pop(); const parent = getPath(ks.join('.')); if (Array.isArray(parent)) parent.splice(+last, 1); else delete parent[last]; }
  if (a === 'addquiz') L.quiz.push(blankQ());
  if (a === 'addhint') (L.puppy ||= []).push({ keys: [], steps: [] });
  if (a === 'delhint' && sure('Xóa chủ đề gợi ý này?')) L.puppy.splice(+d.i, 1);
  markDirty(); render();
}

async function uploadFile(file, p) {
  if (!file) return;
  const pw = $('#pw').value;
  if (!pw) return status('Nhập mật khẩu giáo viên để tải tệp lên', false);
  status('Đang tải lên…');
  const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); });
  const res = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': pw }, body: JSON.stringify({ name: file.name, data }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) return status(j.error || 'Tải lên thất bại', false);
  setPath(p, j.url); markDirty(); render(); status('Đã tải lên ✓');
}

$('#save').onclick = async () => {
  const pw = $('#pw').value;
  if (!pw) return status('Nhập mật khẩu giáo viên trước', false);
  sessionStorage.setItem('goc-pw', pw);
  const r = await fetch('/api/content', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-admin-password': pw }, body: JSON.stringify(C) }).catch(() => null);
  const j = await r?.json().catch(() => ({}));
  if (r?.ok) { dirty = false; localStorage.removeItem(DRAFT); status('Đã lưu lên máy chủ ✓ – học sinh sẽ thấy nội dung mới'); }
  else status((j && j.error) || 'Không lưu được. Nếu đang dùng trang tĩnh, hãy "Xuất JSON" rồi thay tệp data/content.json.', false);
};
$('#preview').onclick = () => { localStorage.setItem(DRAFT, JSON.stringify(C)); window.open('index.html?preview=1#/', '_blank'); };
$('#export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(C, null, 2)], { type: 'application/json' }));
  a.download = 'content.json'; a.click();
};
$('#import').onchange = async (e) => {
  try { const j = JSON.parse(await e.target.files[0].text()); if (!j.lessons) throw 0; C = j; markDirty(); sel = { kind: 'site' }; render(); }
  catch { status('Tệp JSON không hợp lệ', false); }
};
addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

(async function init() {
  $('#pw').value = sessionStorage.getItem('goc-pw') || '';
  let server = null;
  for (const u of ['/api/content', 'data/content.json']) { try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) { server = await r.json(); break; } } catch {} }
  const draft = localStorage.getItem(DRAFT);
  if (draft && confirm('Có bản nháp chưa lưu lên máy chủ. Mở tiếp bản nháp?')) C = JSON.parse(draft);
  else C = server;
  if (!C) { $('#form').innerHTML = '<p>Không tải được học liệu.</p>'; return; }
  setElements(C.elements);
  const cfg = await fetch('/api/config').then((r) => r.json()).catch(() => ({}));
  Voice.setServerTTS(cfg.tts);
  if (!cfg.admin) status('Máy chủ chưa đặt ADMIN_PASSWORD – chỉ xuất/nhập JSON được', false);
  render();
})();
