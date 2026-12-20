const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const lightbox = document.getElementById('lightbox');

let storageWarningShown = false;

function warnStorageFailure(error) {
  if (storageWarningShown) return;
  storageWarningShown = true;
  console.warn('Browser storage is unavailable; saved preferences may not persist.', error);
}

function readStoredPreference(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    warnStorageFailure(error);
    return null;
  }
}

function writeStoredPreference(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (error) {
    warnStorageFailure(error);
    return false;
  }
}

function removeStoredPreference(key) {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch (error) {
    warnStorageFailure(error);
    return false;
  }
}

// Analytics were removed: clear the old consent and visitor keys from returning browsers
['portfolio-analytics-consent', 'portfolio-analytics-visitor'].forEach(removeStoredPreference);

const storedTheme = readStoredPreference('portfolio-theme');
const savedTheme = storedTheme === 'dark' || storedTheme === 'light'
  ? storedTheme
  : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

if (themeToggle) {
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
    themeToggle.setAttribute('aria-pressed', String(isDark));
    writeStoredPreference('portfolio-theme', theme);
  }

  applyTheme(savedTheme);
  themeToggle.addEventListener('click', () => {
    const nextTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
  });
}

if (lightbox) {
  const lightboxImage = lightbox.querySelector('.lightbox__image');
  const lightboxClose = lightbox.querySelector('.lightbox__close');
  let activeTrigger = null;

  function openLightbox(trigger) {
    activeTrigger = trigger;
    lightboxImage.src = trigger.dataset.src;
    lightboxImage.alt = trigger.dataset.alt;
    lightbox.classList.add('lightbox--open');
    lightbox.classList.toggle('lightbox--overview', trigger.dataset.lightboxMode === 'overview');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('lightbox--open');
    lightbox.classList.remove('lightbox--overview');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lightboxImage.removeAttribute('src');
    if (activeTrigger) activeTrigger.focus();
  }

  document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
    trigger.addEventListener('click', () => openLightbox(trigger));
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox || event.target.classList.contains('lightbox__backdrop')
      || (lightbox.classList.contains('lightbox--overview') && event.target.classList.contains('lightbox__dialog'))) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!lightbox.classList.contains('lightbox--open')) return;

    if (event.key === 'Escape') {
      closeLightbox();
      return;
    }

    if (event.key === 'Tab') {
      const focusableElements = [...lightbox.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')];
      if (!focusableElements.length) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }
  });
}
