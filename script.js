// Header scroll effect
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 60);
});

// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');

navToggle.addEventListener('click', () => {
  navMenu.classList.toggle('open');
  const isOpen = navMenu.classList.contains('open');
  navToggle.setAttribute('aria-expanded', isOpen);
  document.body.style.overflow = isOpen ? 'hidden' : '';
});

navMenu.querySelectorAll('.nav__link').forEach(link => {
  link.addEventListener('click', () => {
    navMenu.classList.remove('open');
    document.body.style.overflow = '';
  });
});

// Scroll reveal
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll(
  '.service-card, .product-card, .testimonial-card, .about__text, .about__image, .access__map, .access__info'
).forEach((el, i) => {
  el.classList.add('reveal');
  if (i % 3 === 1) el.classList.add('reveal--delay-1');
  if (i % 3 === 2) el.classList.add('reveal--delay-2');
  revealObserver.observe(el);
});

// Smooth active nav link highlighting
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav__link:not(.nav__link--cta)');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(link => {
        link.style.color = '';
        if (link.getAttribute('href') === `#${entry.target.id}`) {
          link.style.color = 'var(--color-accent)';
        }
      });
    }
  });
}, { threshold: 0.4 });

sections.forEach(s => sectionObserver.observe(s));

// Contact form validation & submission
const form = document.getElementById('contactForm');
const successModal = document.getElementById('formSuccess');

const validators = {
  name:    v => v.trim() ? '' : 'お名前を入力してください',
  kana:    v => v.trim() ? '' : 'フリガナを入力してください',
  email:   v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : '正しいメールアドレスを入力してください',
  menu:    v => v ? '' : 'メニューを選択してください',
  privacy: v => v ? '' : 'プライバシーポリシーへの同意が必要です',
};

function validateField(name, value) {
  if (!validators[name]) return '';
  return validators[name](value);
}

function showError(fieldId, message) {
  const errorEl = document.getElementById(`${fieldId}Error`);
  const inputEl = document.getElementById(fieldId);
  if (errorEl) errorEl.textContent = message;
  if (inputEl && message) inputEl.classList.add('error');
  else if (inputEl) inputEl.classList.remove('error');
}

// Live validation on blur
['name', 'kana', 'email', 'menu'].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('blur', () => {
    showError(id, validateField(id, el.value));
  });
  el.addEventListener('input', () => {
    if (el.classList.contains('error')) {
      showError(id, validateField(id, el.value));
    }
  });
});

form.addEventListener('submit', e => {
  e.preventDefault();

  let isValid = true;

  ['name', 'kana', 'email', 'menu'].forEach(id => {
    const el = document.getElementById(id);
    const error = validateField(id, el.value);
    showError(id, error);
    if (error) isValid = false;
  });

  const privacy = document.getElementById('privacy');
  const privacyError = validateField('privacy', privacy.checked);
  showError('privacy', privacyError);
  if (privacyError) isValid = false;

  if (!isValid) {
    form.querySelector('.error, [class*="error"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  // Simulate submission
  const submitBtn = form.querySelector('[type="submit"]');
  submitBtn.textContent = '送信中...';
  submitBtn.disabled = true;

  setTimeout(() => {
    successModal.style.display = 'flex';
    form.reset();
    submitBtn.textContent = '送信する';
    submitBtn.disabled = false;
  }, 800);
});

// Close modal on outside click
successModal.addEventListener('click', e => {
  if (e.target === successModal) successModal.style.display = 'none';
});

// BGM Player
const bgmPlayer = document.getElementById('bgmPlayer');
const bgmAudio  = document.getElementById('bgmAudio');
const bgmBtn    = document.getElementById('bgmBtn');
const bgmVolume = document.getElementById('bgmVolume');

const hasSrc = bgmAudio.querySelector('source') !== null;
if (!hasSrc) bgmPlayer.classList.add('no-audio');

bgmAudio.volume = parseFloat(bgmVolume.value);

bgmBtn.addEventListener('click', () => {
  if (!hasSrc) return;
  if (bgmAudio.paused) {
    bgmAudio.play().then(() => {
      bgmPlayer.classList.add('playing');
      bgmBtn.setAttribute('aria-label', 'BGMを停止');
    }).catch(() => {});
  } else {
    bgmAudio.pause();
    bgmPlayer.classList.remove('playing');
    bgmBtn.setAttribute('aria-label', 'BGMを再生');
  }
});

bgmVolume.addEventListener('input', () => {
  bgmAudio.volume = parseFloat(bgmVolume.value);
});

bgmAudio.addEventListener('ended', () => {
  bgmPlayer.classList.remove('playing');
});

// Secretary Chat
(function () {
  const secretaryEl   = document.getElementById('secretary');
  const panel         = document.getElementById('secretaryPanel');
  const btn           = document.getElementById('secretaryBtn');
  const closeBtn      = document.getElementById('secretaryClose');
  const messagesEl    = document.getElementById('secretaryMessages');
  const inputEl       = document.getElementById('secretaryInput');
  const sendBtn       = document.getElementById('secretarySend');
  const quickReplies  = document.getElementById('secretaryQuickReplies');
  const badge         = document.getElementById('secretaryBadge');

  let isOpen = false;

  const BOT_RESPONSES = [
    {
      patterns: ['営業時間', '何時', '時間', 'open', '開いて', '閉まる'],
      answer: '営業時間は以下のとおりです。\n\n🌿 平日：10:00〜20:00（最終受付 19:00）\n🌿 土日祝：10:00〜18:00（最終受付 17:00）\n🌿 定休日：毎週水曜日・第2火曜日\n\nお気軽にご来店ください。'
    },
    {
      patterns: ['定休日', '休み', '水曜', '火曜', 'お休み'],
      answer: '定休日は毎週水曜日と第2火曜日です。\n\nそれ以外の日は平日・土日祝ともに営業しております。ご予約はお電話またはこちらのフォームからどうぞ。'
    },
    {
      patterns: ['メニュー', '料金', '値段', '価格', '施術', 'コース', 'プラン'],
      answer: '主なメニューはこちらです。\n\n🌸 アロマトリートメント（全身）\n　60分 ¥8,800 / 90分 ¥12,100 / 120分 ¥15,400\n\n✨ プレミアムアロマフェイシャル（人気No.1）\n　75分 ¥11,000 / 90分 ¥13,200\n\n🌿 ヘッドスパアロマコース\n　45分 ¥6,600 / 60分 ¥8,800\n\n🫧 アロマバスリトリートコース\n　105分 ¥16,500\n\n他にもマタニティケア、ブレンドオイルレッスンがございます。すべて税込です。'
    },
    {
      patterns: ['アクセス', '場所', '住所', '駅', '道', '行き方', '表参道'],
      answer: '📍 〒150-0001\n東京都渋谷区神宮前X-XX-XX アロマビル 2F\n\n🚇 東京メトロ表参道駅 A2出口より徒歩5分\n\n📞 03-0000-0000\n✉️ info@kumako-aroma.jp'
    },
    {
      patterns: ['予約', '申し込み', '申込', '受付', '空き', '空き状況'],
      answer: 'ご予約はこちらからどうぞ。\n\n1️⃣ このページ下部の「ご予約フォーム」から送信\n2️⃣ お電話：03-0000-0000（受付 10:00〜18:00 水曜定休）\n\nご希望日の前日18時までにご連絡いただけますと幸いです。初回カウンセリング（15分）は無料です。'
    },
    {
      patterns: ['初回', 'カウンセリング', '初めて', 'はじめて', '無料'],
      answer: '初めてのお客様には、無料カウンセリング（15分）をご用意しています。\n\nお体の状態・お悩み・ご希望をお聞きしたうえで、最適なコースをご提案します。アレルギーや妊娠中の方もお気軽にご相談ください。\n\nご予約フォームの「ご希望のメニュー」で「無料カウンセリングのみ」をお選びください。'
    },
    {
      patterns: ['キャンセル', '変更', '取り消し', '断る'],
      answer: 'キャンセル・日程変更は**前日18時まで**にご連絡ください。\n\n⚠ 当日キャンセルの場合、施術料金の50%をいただく場合がございます。\n\nお電話（03-0000-0000）またはメール（info@kumako-aroma.jp）にてご連絡ください。'
    },
    {
      patterns: ['マタニティ', '妊娠', '妊婦', '産後'],
      answer: 'マタニティアロマケアをご用意しています。\n\n🤰 妊娠中・産後のむくみや腰痛に配慮した、やさしいタッチケアです。\n　60分 ¥9,900 / 90分 ¥13,200\n\n妊娠週数やお体の状態によりご案内が変わる場合があります。まずはカウンセリングでご相談ください。'
    },
    {
      patterns: ['商品', '精油', 'オイル', '購入', '買', 'グッズ'],
      answer: 'サロンで使用している精油・アロマグッズをご購入いただけます。\n\n🌹 ローズオットーエッセンシャルオイル ¥4,400 / 1ml\n💜 ラベンダーエッセンシャルオイル ¥1,650 / 10ml\n🌲 ヒノキエッセンシャルオイル ¥1,980 / 10ml\n🕯️ アロマキャンドルギフトセット ¥3,850\n\nお問い合わせはページ下部のフォームからどうぞ。'
    },
    {
      patterns: ['ありがとう', 'ありがとうございます', 'thank', 'thanks'],
      answer: 'こちらこそ、ありがとうございます。\nご不明な点がございましたら、いつでもお気軽にどうぞ。\nスタッフ一同、皆様のご来店をお待ちしております。🌿'
    },
    {
      patterns: ['こんにちは', 'はじめまして', 'hello', 'hi', 'よろしく'],
      answer: 'こんにちは！Kumako Aroma Salon の秘書です。\nご予約・メニュー・アクセスなど、何でもお気軽にお尋ねください。'
    },
  ];

  const DEFAULT_RESPONSE = 'ご質問ありがとうございます。詳しくはお電話（03-0000-0000）またはページ下部のご予約フォームにてお問い合わせください。スタッフが丁寧にご案内いたします。';

  function findResponse(text) {
    const lower = text.toLowerCase();
    for (const item of BOT_RESPONSES) {
      if (item.patterns.some(p => lower.includes(p))) {
        return item.answer;
      }
    }
    return DEFAULT_RESPONSE;
  }

  function appendMessage(text, role) {
    const wrap = document.createElement('div');
    wrap.className = `secretary__msg secretary__msg--${role}`;

    if (role === 'bot') {
      const avatar = document.createElement('div');
      avatar.className = 'secretary__msg-avatar';
      avatar.textContent = 'K';
      wrap.appendChild(avatar);
    }

    const bubble = document.createElement('div');
    bubble.className = 'secretary__msg-bubble';
    bubble.textContent = text;
    wrap.appendChild(bubble);

    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function showTyping() {
    const wrap = document.createElement('div');
    wrap.className = 'secretary__msg secretary__msg--bot';
    wrap.id = 'secretaryTyping';

    const avatar = document.createElement('div');
    avatar.className = 'secretary__msg-avatar';
    avatar.textContent = 'K';

    const dots = document.createElement('div');
    dots.className = 'secretary__typing';
    dots.innerHTML = '<span></span><span></span><span></span>';

    wrap.appendChild(avatar);
    wrap.appendChild(dots);
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function removeTyping() {
    const el = document.getElementById('secretaryTyping');
    if (el) el.remove();
  }

  function botReply(userText) {
    showTyping();
    setTimeout(() => {
      removeTyping();
      appendMessage(findResponse(userText), 'bot');
    }, 700 + Math.random() * 400);
  }

  function sendMessage(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    appendMessage(trimmed, 'user');
    inputEl.value = '';
    botReply(trimmed);
  }

  function openPanel() {
    isOpen = true;
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    btn.setAttribute('aria-expanded', 'true');
    badge.classList.add('hidden');
    inputEl.focus();
  }

  function closePanel() {
    isOpen = false;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    btn.setAttribute('aria-expanded', 'false');
  }

  btn.addEventListener('click', () => {
    if (isOpen) closePanel(); else openPanel();
  });

  closeBtn.addEventListener('click', closePanel);

  sendBtn.addEventListener('click', () => sendMessage(inputEl.value));

  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputEl.value);
    }
  });

  quickReplies.querySelectorAll('.secretary__quick-btn').forEach(qBtn => {
    qBtn.addEventListener('click', () => {
      sendMessage(qBtn.dataset.query);
    });
  });

  // Initial greeting
  setTimeout(() => {
    appendMessage('こんにちは！Kumako Aroma Salon の秘書です。\nご予約・メニュー・アクセスなど、何でもお気軽にお尋ねください。', 'bot');
  }, 300);
}());
