// puppy.js — trợ lý Puppy: góc màn hình + khung hỏi đáp gợi mở.
// Có AI (máy chủ /api/puppy) thì dùng AI theo luật "chỉ gợi ý"; không có thì dùng bộ gợi ý ngoại tuyến.
import './puppy-mascot.js'; // đăng kí thẻ <puppy-mascot>
import { createHintEngine } from './hint-engine.js';
import { fmt, esc } from './format.js';
import * as Voice from './voice.js';

const $ = (q, el = document) => el.querySelector(q);
let C, CONFIG, offline;
let ctx = {};
const chat = { items: [], open: false, busy: false, readAloud: JSON.parse(localStorage.getItem('goc-phan-tu.read') ?? 'true'), hintLevel: 0 };
const T = () => (Voice.settings.lang === 'en'
  ? { title: 'Ask Puppy', note: 'Puppy gives hints so you can figure it out yourself!', ph: 'What are you wondering about?', next: 'Next hint', tryA: 'I want to try answering', note2: 'Add to my notebook', send: 'Send', read: 'Read replies aloud', think: 'Puppy is thinking' }
  : { title: 'Hỏi Puppy', note: 'Puppy chỉ gợi ý để bạn tự nghĩ ra câu trả lời nhé!', ph: 'Bạn đang thắc mắc điều gì?', next: 'Gợi ý tiếp', tryA: 'Mình thử trả lời', note2: 'Ghi vào sổ thắc mắc', send: 'Gửi', read: 'Puppy đọc to câu trả lời', think: 'Puppy đang suy nghĩ' });

export function setPuppyContext(c) {
  const changed = c.lessonId !== ctx.lessonId || c.item !== ctx.item;
  ctx = c;
  if (changed) chat.hintLevel = 0;
}

let HOOKS = {};
export function mountPuppy(content, config, hooks = {}) {
  C = content; CONFIG = config; HOOKS = hooks; offline = createHintEngine(C);
  const dock = document.createElement('div');
  dock.id = 'pup-dock';
  dock.setAttribute('role', 'complementary'); dock.setAttribute('aria-label', 'Trợ lý Puppy');
  dock.innerHTML = `<div class="pup-bubble" hidden></div><button class="pup-btn" aria-label="Mở khung hỏi Puppy"><puppy-mascot mood="happy" size="92"></puppy-mascot></button>`;
  document.body.append(dock);
  $('.pup-btn', dock).onclick = () => (chat.open ? closeChat() : openChat());
  // lời mời "bấm vào Puppy": chỉ một lần mỗi phiên học (không hiện lại ở mỗi lần tải trang)
  let shown = false;
  try { shown = sessionStorage.getItem('hoc-ban.pupHint') === '1'; sessionStorage.setItem('hoc-ban.pupHint', '1'); } catch {}
  if (innerWidth > 760 && !shown) setTimeout(() => puppySay(Voice.settings.lang === 'en' ? 'Stuck? Click me to ask!' : 'Bí chỗ nào thì bấm vào Puppy nhé!', { speak: false }), 1500);
  // máy tính bảng & điện thoại: cuộn xuống → nút nổi lánh đi để không che nội dung; cuộn lên → hiện lại
  let lastY = scrollY, busy = false;
  addEventListener('scroll', () => {
    if (busy) return; busy = true;
    requestAnimationFrame(() => {
      busy = false;
      const y = scrollY, d = y - lastY;
      if (Math.abs(d) < 6) return;
      document.body.classList.toggle('fab-away', d > 0 && y > 80 && !chat.open);
      lastY = y;
    });
  }, { passive: true });
}

// Đổi biểu cảm của Puppy (nút trợ lý + khung chat): 'thinking' khi HS mở gợi ý, 'cheering' khi trả lời đúng.
let moodTimer;
let baseMood = 'happy';
export function setPuppyMood(mood, ms = 0) {
  const apply = (m) => document.querySelectorAll('#pup-dock puppy-mascot, #pup-chat header puppy-mascot').forEach((el) => { if (el.getAttribute('mood') !== m) el.setAttribute('mood', m); });
  clearTimeout(moodTimer);
  apply(mood);
  if (ms) moodTimer = setTimeout(() => apply(chat.busy ? 'thinking' : baseMood), ms);
}

let bubbleTimer;
export function puppySay(text, { speak = false } = {}) {
  const b = $('#pup-dock .pup-bubble');
  if (!b || chat.open) return;
  b.innerHTML = fmt(text, true); b.hidden = false;
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => (b.hidden = true), 6000);
  if (speak) Voice.speak(text);
}

export function openChat(opts = {}) {
  chat.open = true;
  if (opts.item) ctx = { ...ctx, item: opts.item };
  let pn = $('#pup-chat');
  if (!pn) {
    pn = document.createElement('div');
    pn.id = 'pup-chat'; pn.setAttribute('role', 'dialog'); pn.setAttribute('aria-label', T().title);
    document.body.append(pn);
  }
  $('#pup-dock .pup-bubble').hidden = true;
  render();
  if (!chat.items.length) addBot(Voice.settings.lang === 'en' ? `Hi! I'm Puppy 🐾 What part of the lesson is puzzling you? I'll give you *hints*, and you find the answer!` : `Chào bạn, Puppy đây 🐾 Bạn đang thắc mắc phần nào? Puppy sẽ *gợi ý*, còn bạn là người *tìm ra* câu trả lời nha!`, { speak: false });
  if (opts.prompt) send(opts.prompt);
  setTimeout(() => $('#pup-chat input')?.focus(), 50);
}
function closeChat() { chat.open = false; $('#pup-chat')?.remove(); }

function render() {
  const pn = $('#pup-chat'); if (!pn) return;
  const t = T();
  const last = chat.items[chat.items.length - 1];
  const chips = !chat.busy && last?.who === 'bot' ? (last.chips || []) : [];
  pn.innerHTML = `
    <header><puppy-mascot mood="${chat.busy ? 'thinking' : 'happy'}" size="46"></puppy-mascot><div><b>${t.title}</b><small>${t.note}</small></div>
      <button class="x" aria-label="Đóng">✕</button></header>
    <div class="msgs">${chat.items.map((m) => `<div class="msg ${m.who}">${m.who === 'bot' ? `<span>${fmt(m.t, true)}</span><button class="say" title="Đọc to" data-t="${esc(m.t)}">🔊</button>` : `<span>${esc(m.t)}</span>`}</div>`).join('')}
      ${chat.busy ? `<div class="msg bot wait"><span><i></i><i></i><i></i> ${t.think}</span></div>` : ''}</div>
    <div class="chips">${chips.map((c) => `<button data-chip="${c}">${c === 'next' ? '💡 ' + t.next : c === 'try' ? '✋ ' + t.tryA : '📒 ' + t.note2}</button>`).join('')}</div>
    <form class="in"><button type="button" class="mic" title="Hỏi bằng giọng nói" ${window.SpeechRecognition || window.webkitSpeechRecognition ? '' : 'hidden'}>🎤</button>
      <input placeholder="${t.ph}" maxlength="400" ${chat.busy ? 'disabled' : ''}><button class="btn primary sm">${t.send}</button></form>
    <label class="tiny ra"><input type="checkbox" ${chat.readAloud ? 'checked' : ''}> ${t.read}</label>`;
  const msgs = $('.msgs', pn); msgs.scrollTop = msgs.scrollHeight;
  $('.x', pn).onclick = closeChat;
  $('form', pn).onsubmit = (e) => { e.preventDefault(); const v = $('input', pn).value.trim(); if (v) send(v); };
  pn.querySelectorAll('.say').forEach((b) => (b.onclick = () => Voice.speak(b.dataset.t)));
  pn.querySelectorAll('[data-chip]').forEach((b) => (b.onclick = () => chip(b.dataset.chip)));
  $('.ra input', pn).onchange = (e) => { chat.readAloud = e.target.checked; localStorage.setItem('goc-phan-tu.read', chat.readAloud); };
  $('.mic', pn).onclick = listen;
}

function addBot(text, { chips = [], speak = true } = {}) {
  chat.items.push({ who: 'bot', t: text, chips });
  render();
  if (speak && chat.readAloud) Voice.speak(text);
}

function chip(c) {
  const en = Voice.settings.lang === 'en';
  if (c === 'next') { chat.hintLevel++; return send(en ? 'Can I have another hint?' : 'Puppy cho mình gợi ý tiếp nhé', { next: true }); }
  if (c === 'try') { const i = $('#pup-chat input'); i.placeholder = en ? 'Type your answer and explain why…' : 'Gõ câu trả lời của bạn và giải thích vì sao…'; i.focus(); return; }
  if (c === 'note') {
    const id = ctx.lessonId || C.lessons[0].id;
    const q = [...chat.items].reverse().find((m) => m.who === 'em')?.t || ctx.item?.q || '';
    HOOKS.addNote?.(id, ctx.slide?.id || (ctx.quizMode ? 'quiz' : 'chung'), q);
    addBot(en ? 'Saved to your notebook and sent to your teacher!' : 'Đã ghi vào Sổ chuẩn bị và gửi tới thầy cô rồi! Lên lớp thầy cô sẽ giải đáp nha.', { speak: false });
  }
}

async function send(text, { next = false } = {}) {
  chat.items.push({ who: 'em', t: text });
  if (!next) chat.hintLevel = Math.min(chat.hintLevel + 1, 3);
  chat.busy = true; render();
  const lang = Voice.settings.lang;
  let res = null;
  if (CONFIG.ai) {
    try {
      const history = chat.items.slice(-9, -1).map((m) => ({ role: m.who === 'em' ? 'user' : 'assistant', text: m.t }));
      const r = await fetch('/api/puppy', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history, lang, lessonId: ctx.lessonId, slideId: ctx.slide?.id, item: ctx.item ? { q: ctx.item.q, options: ctx.item.options, answer: ctx.item.answer, hints: ctx.item.hints } : null, hintLevel: chat.hintLevel }),
      });
      if (r.ok) { const j = await r.json(); res = { text: j.reply, chips: ['next', 'try', 'note'] }; }
    } catch {}
  }
  if (!res) {
    await new Promise((r) => setTimeout(r, 450 + Math.random() * 400));
    res = offline(text, { lessonId: ctx.lessonId, item: ctx.item, lang }, { next });
  }
  chat.busy = false;
  addBot(res.text, { chips: res.chips || [] });
}

function listen() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  const r = new SR();
  r.lang = Voice.settings.lang === 'en' ? 'en-US' : 'vi-VN';
  r.interimResults = false;
  const mic = $('#pup-chat .mic'); mic.classList.add('on');
  r.onresult = (e) => { const t = e.results[0][0].transcript; if (t) send(t); };
  r.onend = () => mic?.classList.remove('on');
  r.start();
}
