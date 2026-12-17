/* Homepage-only motion: scroll reveals, handwriting parallax, floating decorations.
   Theme, nav, analytics consent and the UI Lab canvas stay in script.js. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- Scroll reveal (fade + rise + tilt settle), staggered among siblings ---- */
  const revealItems = [...document.querySelectorAll('[data-reveal]')];
  revealItems.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((child) => child.hasAttribute('data-reveal'));
    const index = Math.min(siblings.indexOf(el), 4);
    if (index > 0) el.style.setProperty('--reveal-delay', `${index * 90}ms`);
  });

  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach((el) => revealObserver.observe(el));
  }

  /* ---- Parallax: background handwriting + floating hearts/sparkles ---- */
  const scriptLayer = document.getElementById('scriptBg');
  const floaters = [...document.querySelectorAll('[data-float]')];
  let period = 0;
  let floaterBases = [];
  let ticking = false;

  function measure() {
    if (scriptLayer) {
      const lines = scriptLayer.querySelectorAll('p');
      // Lines 1–6 repeat as 7–12, so one block's height is a seamless loop period.
      period = lines.length > 6 ? lines[6].offsetTop - lines[0].offsetTop : 0;
    }
    floaterBases = floaters.map((el) => {
      el.style.translate = '';
      const rect = el.getBoundingClientRect();
      return {
        el,
        speed: parseFloat(el.dataset.float) || 0,
        center: rect.top + window.scrollY + rect.height / 2
      };
    });
  }

  function update() {
    ticking = false;
    const y = window.scrollY;
    const viewportMiddle = y + window.innerHeight / 2;
    if (scriptLayer && period > 0) {
      scriptLayer.style.translate = `0 ${-((y * 0.08) % period)}px`;
    }
    floaterBases.forEach(({ el, speed, center }) => {
      const offset = Math.max(-70, Math.min(70, (center - viewportMiddle) * speed));
      el.style.translate = `0 ${offset.toFixed(1)}px`;
    });
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  function enableParallax() {
    if (reduceMotion.matches) {
      window.removeEventListener('scroll', requestUpdate);
      if (scriptLayer) scriptLayer.style.translate = '';
      floaters.forEach((el) => { el.style.translate = ''; });
      return;
    }
    measure();
    update();
    window.addEventListener('scroll', requestUpdate, { passive: true });
  }

  window.addEventListener('resize', () => {
    if (!reduceMotion.matches) { measure(); requestUpdate(); }
  }, { passive: true });
  window.addEventListener('load', () => { if (!reduceMotion.matches) { measure(); update(); } });
  reduceMotion.addEventListener?.('change', enableParallax);
  enableParallax();
})();
