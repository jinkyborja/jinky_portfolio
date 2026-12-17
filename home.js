/* Homepage-only motion: scroll reveals, handwriting parallax, floating decorations.
   Theme, nav and the UI Lab canvas stay in script.js. */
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

  // The page lists each phrase; rebuild them as lines of three phrases (the middle one centred
  // on the page axis), so every line is wider than the viewport and both edges cut evenly.
  const phrases = scriptLayer
    ? [...new Set([...scriptLayer.querySelectorAll('p')].map((p) => p.textContent.trim()))]
    : [];
  const lineText = (i) => [-1, 0, 1].map((d) => phrases[(i + d + phrases.length) % phrases.length]).join('  ');

  function fillScript() {
    const n = phrases.length;
    if (!n) return;
    if (!scriptLayer.dataset.built) {
      scriptLayer.textContent = '';
      scriptLayer.dataset.built = '1';
    }
    const add = () => {
      const p = document.createElement('p');
      p.textContent = lineText(scriptLayer.children.length);
      scriptLayer.append(p);
    };
    while (scriptLayer.children.length < 2 * n) add();
    // Lines repeat every n, so one block is a seamless loop; cover the viewport plus one loop.
    const lines = scriptLayer.children;
    period = lines[n].getBoundingClientRect().top - lines[0].getBoundingClientRect().top; // sub-pixel
    const step = period / n;
    while (step > 0 && lines.length * step < window.innerHeight + period + 2 * step) add();
  }

  function measure() {
    if (scriptLayer) fillScript();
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
    if (scriptLayer) fillScript(); // lines are built with or without motion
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
    if (!reduceMotion.matches) { measure(); requestUpdate(); } else if (scriptLayer) fillScript();
  }, { passive: true });
  window.addEventListener('load', () => { if (!reduceMotion.matches) { measure(); update(); } });
  reduceMotion.addEventListener?.('change', enableParallax);
  enableParallax();

  // Contact parachute: pause its float while the panel is off-screen (it's display:none below 1100px)
  const sky = document.querySelector('.contact__sky');
  if (sky && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => sky.classList.toggle('is-off', !e.isIntersecting)).observe(sky);
  }
})();

/* Contact "Download Resume" dropdown: a button that shows a plain list of two download links.
   Closes on outside click/tap, Escape (focus back to the button), Tab out, or picking a file. */
(() => {
  const wrap = document.querySelector('[data-resume-dropdown]');
  if (!wrap) return;
  const btn = wrap.querySelector('.resume-dd__btn');
  const panel = wrap.querySelector('.resume-dd__panel');
  const items = [...panel.querySelectorAll('a')];
  const isOpen = () => !panel.hidden;

  // Open downward unless the viewport has no room below; never past the screen edges
  function place() {
    panel.classList.remove('is-up');
    panel.style.left = '';
    const b = btn.getBoundingClientRect();
    const h = panel.offsetHeight + 8;
    const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0;
    const below = window.innerHeight - b.bottom, above = b.top - top;
    if (below < h && above > below) panel.classList.add('is-up');
    const r = panel.getBoundingClientRect(), edge = document.documentElement.clientWidth - 8;
    if (r.right > edge) panel.style.left = `${Math.round(Math.max(8 - b.left, edge - r.right))}px`;
  }
  function open(focusItem) {
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    place();
    if (focusItem) focusItem.focus();
  }
  function close(returnFocus) {
    if (!isOpen()) return;
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (returnFocus) btn.focus();
  }

  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  items.forEach((a) => a.addEventListener('click', () => setTimeout(() => close(true), 0)));
  wrap.addEventListener('keydown', (e) => {
    const i = items.indexOf(document.activeElement);
    let to = null;
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(true); return; }
    if (e.key === 'ArrowDown') to = i < 0 ? 0 : (i + 1) % items.length;
    else if (e.key === 'ArrowUp') to = i < 0 ? items.length - 1 : (i - 1 + items.length) % items.length;
    else if ((e.key === 'Home' || e.key === 'End') && i >= 0) to = e.key === 'Home' ? 0 : items.length - 1;
    if (to === null) return;
    e.preventDefault();
    if (isOpen()) items[to].focus(); else open(items[to]);
  });
  wrap.addEventListener('focusout', (e) => { if (!wrap.contains(e.relatedTarget)) close(); });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !wrap.contains(e.target)) close(); });
  ['resize', 'scroll'].forEach((t) => window.addEventListener(t, () => { if (isOpen()) place(); }, { passive: true }));
})();
