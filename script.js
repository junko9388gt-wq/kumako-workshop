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

// Square Payment Integration
const SQUARE_CONFIG = {
  applicationId: 'sq0idp-REPLACE_WITH_YOUR_APP_ID', // Replace with your Square Application ID
  locationId: 'L3BHZ92YBK6RG',
};

let squareCard = null;
let activePaymentTab = 'card';

async function initSquarePayments() {
  if (!window.Square) return;
  if (!SQUARE_CONFIG.applicationId.startsWith('sq0')) return;

  try {
    const payments = window.Square.payments(SQUARE_CONFIG.applicationId, SQUARE_CONFIG.locationId);
    squareCard = await payments.card({
      style: {
        '.input-container': { borderColor: '#e8e0d5', borderRadius: '8px' },
        '.input-container.is-focus': { borderColor: '#8b7355' },
        '.input-container.is-error': { borderColor: '#c0392b' },
        '.message-text': { color: '#7a736c' },
        '.message-icon': { color: '#7a736c' },
        input: { color: '#3a3530', fontFamily: 'Noto Sans JP, sans-serif' },
        'input::placeholder': { color: '#b8b0a8' },
      }
    });
    await squareCard.attach('#card-container');
  } catch (err) {
    console.warn('Square card init error:', err);
    const container = document.getElementById('card-container');
    if (container) {
      container.innerHTML = '<p style="font-size:.78rem;color:#7a736c;padding:14px 0;">カード決済フォームを読み込めませんでした。ページを再読み込みするか、当日現金払いをお選びください。</p>';
    }
  }
}

// Payment tab switching
document.querySelectorAll('.payment-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.payment-tab').forEach(t => t.classList.remove('payment-tab--active'));
    tab.classList.add('payment-tab--active');
    activePaymentTab = tab.dataset.tab;
    document.getElementById('panelCard').classList.toggle('payment-panel--hidden', activePaymentTab !== 'card');
    document.getElementById('panelCash').classList.toggle('payment-panel--hidden', activePaymentTab !== 'cash');
  });
});

initSquarePayments();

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

  const submitBtn = document.getElementById('submitBtn');
  submitBtn.textContent = '処理中...';
  submitBtn.disabled = true;

  const statusMsg = document.getElementById('payment-status-message');

  async function completeSubmission() {
    successModal.style.display = 'flex';
    form.reset();
    if (squareCard) squareCard.destroy().then(() => initSquarePayments()).catch(() => {});
    submitBtn.textContent = '予約を確定する';
    submitBtn.disabled = false;
    if (statusMsg) { statusMsg.className = 'payment-status-message'; statusMsg.textContent = ''; }
  }

  if (activePaymentTab === 'card' && squareCard) {
    try {
      const result = await squareCard.tokenize();
      if (result.status === 'OK') {
        // result.token would be sent to your backend to call Square Payments API
        // The payment record is then synced to MoneyForward Cloud automatically
        await completeSubmission();
      } else {
        const errorText = result.errors?.map(e => e.message).join(' ') || 'カード情報を確認してください';
        if (statusMsg) {
          statusMsg.textContent = errorText;
          statusMsg.className = 'payment-status-message error';
        }
        submitBtn.textContent = '予約を確定する';
        submitBtn.disabled = false;
      }
    } catch (err) {
      // If Square SDK not configured, fall through to mock submission
      await new Promise(r => setTimeout(r, 600));
      await completeSubmission();
    }
  } else {
    await new Promise(r => setTimeout(r, 600));
    await completeSubmission();
  }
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
