// hint-engine.js — "bộ não" gợi ý ngoại tuyến của Puppy (chạy khi không có AI).
// Nguyên tắc sư phạm: KHÔNG đưa đáp án, chỉ đặt câu hỏi gợi mở theo bậc thang (gợi ý 1 → 2 → 3),
// khi HS đưa ra câu trả lời thì yêu cầu HS giải thích "vì sao".

export const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9%+\- ]/g, ' ').replace(/\s+/g, ' ').trim();

const ASK_ANSWER = /(dap an|cho (minh|em|to|tui|toi) (xin )?(ket qua|dap an|loi giai)|giai ho|giai giup|lam ho|lam giup|tra loi ho|noi luon|cho biet luon|answer|which one is (it|correct))/;
const GREET = /^(xin chao|chao|hi|hello|hey|alo)\b/;
const THANKS = /(cam on|thank)/;
const STUCK = /(khong hieu|chua hieu|bi|kho qua|khong biet|ko hieu|k hieu|help|giup)/;
const CHEM = /(phan tu|nguyen tu|nguyen to|don chat|hop chat|lien ket|ion|electron|hoa tri|cong thuc|khoi luong|amu|khi hiem|cong hoa tri|chat|oxygen|hydrogen|nuoc|muoi|h2o|co2|nacl|o2|%|phan tram|quy tac|molecule|atom|bond|valen|formula|mass|compound|element)/;

const say = {
  vi: {
    greet: 'Chào bạn! Puppy đây. Bạn đang học tới phần nào, có chỗ nào thấy *rối rối* không?',
    thanks: 'Không có chi! Bạn tự nghĩ ra được là *giỏi lắm* đó. Nhớ ghi điều còn thắc mắc vào Sổ chuẩn bị để hỏi thầy cô trên lớp nha!',
    refuse: 'Puppy *không nói đáp án* đâu, vì tự nghĩ ra thì bạn mới nhớ lâu! Mình đi từng bước nhỏ nhé.',
    offtopic: 'Câu này thú vị đó, nhưng hơi *xa bài* của mình rồi. Mình quay lại phân tử và liên kết hóa học nhé. Bạn đang vướng ở khái niệm, cách tính hay ví dụ?',
    generic: [
      'Bạn đang bí ở chỗ nào: *khái niệm*, *cách tính* hay *ví dụ*? Kể cho Puppy điều bạn *đã biết* trước nhé.',
      'Thử đọc lại đề và gạch chân từ khóa quan trọng. Đề đang hỏi *cái gì*, và đã cho *những gì*?',
      'Nếu phải giải thích cho một bạn lớp 6, bạn sẽ bắt đầu từ đâu? Thử nói một câu thôi!',
    ],
    noMore: 'Puppy hết gợi ý cho câu này rồi. Bạn thử trả lời, *sai cũng không sao*, rồi mình cùng xem lại nhé! Nếu vẫn chưa chắc, ghi câu này vào *Sổ chuẩn bị* để hỏi thầy cô.',
    right: 'Đúng hướng rồi đó! *Tuyệt!* Bây giờ bạn giải thích cho Puppy: *vì sao* lại ra như vậy?',
    wrong: 'Hmm, chưa khớp lắm. Không sao đâu! Mình kiểm tra lại một bước nhé:',
    explainAsk: 'Bạn giải thích cho Puppy *cách bạn ra* kết quả đó được không? Kể từng bước nha.',
    hintPrefix: (k, n) => `Gợi ý ${k}/${n}: `,
    unsure: 'Câu hỏi *hay* đó! Puppy chưa chắc trả lời đúng ý bạn, nên mình đừng đoán bừa nhé. Bạn ghi câu này vào *Sổ chuẩn bị* để thầy cô giải đáp trên lớp. Trong lúc chờ, bạn thử đọc lại bước học có từ khóa đó xem sao!',
  },
  en: {
    greet: "Hi! It's Puppy. Which part are you studying, and is anything feeling *a bit confusing*?",
    thanks: "You're welcome! Figuring it out yourself is *awesome*. Write down anything you still wonder about to ask your teacher in class!",
    refuse: "Puppy *won't give the answer*, because things you figure out yourself stick much longer! Let's go one small step at a time.",
    offtopic: "That's an interesting question, but it's a bit *far from our lesson*. Let's get back to molecules and bonding. Are you stuck on an idea, a calculation, or an example?",
    generic: [
      'Where are you stuck: the *idea*, the *calculation*, or an *example*? Tell Puppy what you *already know* first.',
      'Read the question again and underline the key words. What is it *asking*, and what does it *give* you?',
      'If you had to explain this to a younger friend, where would you start? Just one sentence!',
    ],
    noMore: "I'm out of hints for this one. Have a go at answering, *mistakes are fine*, and we'll check it together! If you're still unsure, add it to your notebook to ask in class.",
    right: "You're on the right track! *Great!* Now explain to Puppy: *why* does it work that way?",
    wrong: "Hmm, not quite. That's okay! Let's re-check one step:",
    explainAsk: 'Can you explain to Puppy *how you got* that? Tell me step by step.',
    hintPrefix: (k, n) => `Hint ${k}/${n}: `,
    unsure: "Great question! Puppy isn't sure it can answer that well, so let's not guess. Add it to your *notebook* so your teacher can explain in class. Meanwhile, re-read the step that mentions that key word!",
  },
};

export function createHintEngine(content) {
  const st = { topic: null, step: 0, generic: 0 };

  function findTopic(q, lessonId) {
    const nq = norm(q);
    let best = null, score = 0;
    for (const l of content.lessons) {
      for (const t of l.puppy || []) {
        for (const k of t.keys) {
          if (nq.includes(norm(k))) {
            const sc = norm(k).length + (l.id === lessonId ? 5 : 0);
            if (sc > score) { score = sc; best = { id: l.id + ':' + t.keys[0], steps: t.steps }; }
          }
        }
      }
    }
    return best;
  }

  // Câu hỏi khái niệm thường gặp (data/content.json → "faq"): ưu tiên khi HS hỏi "vì sao / là gì / khác gì…"
  const WHY = /(tai sao|vi sao|sao lai|la gi|\bkhac\b|cho nao|the nao|nhu the nao|co phai|de lam gi|why|what is|difference)/;
  function findFaq(q) {
    const nq = norm(q);
    let best = null, score = 0;
    (content.faq || []).forEach((f, i) => {
      for (const k of f.keys) {
        const nk = norm(k);
        if (nk && nq.includes(nk) && nk.length > score) { score = nk.length; best = { id: 'faq:' + i, steps: f.steps }; }
      }
    });
    return best;
  }

  function looksLikeAnswer(q) { return /\d|^[a-d]$|^(dap an|chon|la) [a-d]\b|\b[A-Z][a-z]?\d/.test(q.trim()) && q.trim().split(/\s+/).length <= 12; }

  function checkAgainst(q, item) {
    const nq = norm(q);
    const correct = norm(item.options[item.answer]);
    const letter = 'abcd'[item.answer];
    const pick = nq.match(/(?:^|chon |la |dap an )([a-d])(?:$| )/);
    if (pick) return pick[1] === letter;
    const nums = correct.match(/\d+(?: \d+)?/g);
    if (nums && nums.some((x) => nq.includes(x))) return true;
    return nq.length > 1 && (nq.includes(correct) || correct.includes(nq));
  }

  // ctx: { lessonId, item (câu hỏi đang xem, có hints), lang }
  return function reply(q, ctx = {}, { next = false } = {}) {
    const L = say[ctx.lang === 'en' ? 'en' : 'vi'];
    const nq = norm(q);
    const steps = ctx.item?.hints?.length ? ctx.item.hints : null;
    const giveStep = (topicId, arr, prefix = true) => {
      if (st.topic !== topicId) { st.topic = topicId; st.step = 0; }
      if (st.step >= arr.length) return { text: L.noMore, chips: ['try'] };
      const k = st.step++;
      return { text: (prefix ? L.hintPrefix(k + 1, arr.length) : '') + arr[k], chips: st.step < arr.length ? ['next', 'try'] : ['try', 'note'] };
    };

    if (next) {
      const arr = st.topic?.startsWith('item:') && steps ? steps : st.topicSteps;
      if (arr) return giveStep(st.topic, arr);
      return { text: L.generic[st.generic++ % L.generic.length], chips: [] };
    }
    if (!nq) return { text: L.greet };
    if (GREET.test(nq) && nq.split(' ').length <= 4) return { text: L.greet };
    if (THANKS.test(nq)) return { text: L.thanks };

    // HS gửi câu trả lời cho câu hỏi đang làm
    if (ctx.item && looksLikeAnswer(q)) {
      return checkAgainst(q, ctx.item)
        ? { text: L.right, chips: [] }
        : (() => { const r = giveStep('item:' + ctx.item.q, steps || [L.explainAsk]); return { text: L.wrong + ' ' + r.text, chips: r.chips }; })();
    }

    if (ASK_ANSWER.test(nq)) {
      if (steps) { const r = giveStep('item:' + ctx.item.q, steps); return { text: L.refuse + ' ' + r.text, chips: r.chips }; }
      return { text: L.refuse + ' ' + L.generic[0], chips: [] };
    }

    // Câu hỏi đang xem + HS than bí / hỏi chung chung
    if (steps && (STUCK.test(nq) || /cau nay|bai nay|this (one|question)/.test(nq) || nq.length < 25)) {
      return giveStep('item:' + ctx.item.q, steps);
    }

    const faq = findFaq(q);
    if (faq && (WHY.test(nq) || !findTopic(q, ctx.lessonId))) { st.topicSteps = faq.steps; return giveStep(faq.id, faq.steps, false); }
    const topic = findTopic(q, ctx.lessonId);
    if (topic) { st.topicSteps = topic.steps; return giveStep(topic.id, topic.steps, false); }
    if (looksLikeAnswer(q)) return { text: L.explainAsk };
    if (WHY.test(nq) && CHEM.test(nq)) return { text: L.unsure, chips: ['note'] };
    if (!CHEM.test(nq) && !STUCK.test(nq)) return { text: L.offtopic };
    const g = L.generic[st.generic++ % L.generic.length];
    return { text: g, chips: [] };
  };
}
