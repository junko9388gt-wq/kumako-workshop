// ===== Square 予約設定 =====
// Square ダッシュボード > アカウントと設定 > 場所 で確認した「場所ID」を入力してください
const SQUARE_LOCATION_ID = 'YOUR_LOCATION_ID';

(function initSquareBooking() {
  const block = document.getElementById('squareBookingBlock');
  const btn   = document.getElementById('squareBookingBtn');
  if (!block || !btn) return;

  if (SQUARE_LOCATION_ID && SQUARE_LOCATION_ID !== 'YOUR_LOCATION_ID') {
    btn.href = `https://squareup.com/appointments/book/${SQUARE_LOCATION_ID}`;
  } else {
    block.classList.add('square-booking--unconfigured');
    btn.textContent = '設定が必要です（README参照）';
    btn.removeAttribute('href');
    btn.style.pointerEvents = 'none';
  }
})();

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
