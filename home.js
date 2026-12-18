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

/* Contact letter (desktop): the parachute's envelope opens a non-modal letter card */
(() => {
  const env = document.querySelector('.chute__env'), card = document.getElementById('letter');
  if (!env || !card) return;
  const panel = card.parentElement, sky = env.closest('.contact__sky'), chute = env.closest('.chute');
  const wide = matchMedia('(min-width: 1100px)'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const isOpen = () => env.getAttribute('aria-expanded') === 'true';
  let hideT;
  // The parachute lands in the free space below it; the card takes the spot nearest the open envelope
  // that keeps it (tilt included) clear of the copy, buttons, envelope and panel edges
  function place() {
    const p = panel.getBoundingClientRect(), c = chute.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    const drop = Math.round(Math.max(0, Math.min(c.height * 0.75, p.bottom - 24 - c.bottom)));
    sky.style.setProperty('--drop', `${drop}px`);
    const e = env.getBoundingClientRect(), et = e.top + drop - e.height * 0.45 - p.top; // open flap's tip
    const ox = h * 0.018 + 1, oy = w * 0.018 + 1;
    const R = (l, t, r, b) => [l - p.left - 12, t - p.top - 12, r - p.left + 12, b - p.top + 12];
    const rs = [...panel.querySelectorAll('.contact__availability, .contact__actions > *')].map((el) => { const b = el.getBoundingClientRect(); return R(b.left, b.top, b.right, b.bottom); });
    rs.push(R(e.left, et + p.top + 4, e.right, e.bottom + drop));
    panel.querySelectorAll('.contact__title, .contact__serif').forEach((el) => { // line boxes, not the taller text boxes
      const lh = parseFloat(getComputedStyle(el).lineHeight) / 2, tw = document.createTreeWalker(el, 4), g = document.createRange();
      for (let n; (n = tw.nextNode());) { g.selectNodeContents(n); for (const b of g.getClientRects()) { const m = (b.top + b.bottom) / 2; rs.push(R(b.left, m - lh, b.right, m + lh)); } }
    });
    const ex = e.left + e.width / 2 - p.left;
    let best = [p.width - 24 - ox - w, 40], cost = Infinity;
    for (let y = 40 + oy; y + h + oy <= p.height - 24; y += 8) {
      for (let x = 24 + ox; x + w + ox <= p.width - 24; x += 8) {
        const d = Math.hypot(x + w / 2 - ex, y + h - et);
        if (d < cost && !rs.some((r) => x - ox < r[2] && x + w + ox > r[0] && y - oy < r[3] && y + h + oy > r[1])) { cost = d; best = [x, y]; }
      }
    }
    Object.assign(card.style, { left: `${best[0]}px`, top: `${best[1]}px` });
    card.style.setProperty('--fx', `${Math.round(ex - best[0] - w / 2)}px`);
    card.style.setProperty('--fy', `${Math.round(et + e.height - best[1] - h / 2)}px`);
  }
  function toggle(open, focus = true) {
    if (open === isOpen()) return;
    clearTimeout(hideT);
    if (open) { card.hidden = false; place(); void card.offsetWidth; } // the card starts at the envelope
    else hideT = setTimeout(() => { card.hidden = true; }, reduce.matches ? 0 : 460);
    card.classList.toggle('is-open', open);
    sky.classList.toggle('is-open', open);
    env.setAttribute('aria-expanded', open);
    if (open) { env.classList.add('was-opened'); card.querySelector('.letter__close').focus({ preventScroll: true }); dispatchEvent(new Event('pd-letter')); }
    else if (focus) env.focus({ preventScroll: true });
  }
  env.addEventListener('click', () => toggle(!isOpen()));
  card.querySelector('.letter__close').addEventListener('click', () => toggle(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
  document.addEventListener('pointerdown', (e) => {
    if (!card.contains(e.target) && !env.contains(e.target)) toggle(false, !e.target.closest('a, button, input, [tabindex]'));
  });
  addEventListener('resize', () => { if (isOpen()) place(); }, { passive: true });
  wide.addEventListener?.('change', () => { if (!wide.matches) toggle(false, false); });
})();

/* ---- Intro letter: envelope → letter → page. The <head> script decides if it shows (html.intro-on). ---- */
(() => {
  const root = document.documentElement;
  const original = document.querySelector('.welcome');
  if (!original) return;
  const replay = document.getElementById('replayIntro');
  const texture = document.querySelector('.script-bg').cloneNode(true);
  texture.firstElementChild.removeAttribute('id');
  original.prepend(texture);
  const spare = original.cloneNode(true);

  function start(box) {
    const title = box.querySelector('h2');
    const inerted = [...document.body.children].filter((el) => el !== box && !el.inert);
    let leaving = false;
    inerted.forEach((el) => { el.inert = true; });
    root.classList.add('intro-on');
    box.focus({ preventScroll: true });

    const open = () => {
      if (leaving || box.classList.contains('is-open')) return;
      const pets = box.querySelector('.welcome__pets');
      // Milky and Orange: sit, tail and blink frames from pixel-dog.js, swapped by CSS
      pets.innerHTML = (window.petFrames || []).map((f) => `<svg viewBox="0 0 18 16"><g>${f.join('</g><g>')}</g></svg>`).join('');
      box.classList.add('is-open');
      title.focus({ preventScroll: true });
    };
    const leave = () => {
      if (leaving) return;
      leaving = true;
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage blocked: shows again next load */ }
      window.scrollTo({ top: 0, behavior: 'instant' });
      root.classList.replace('intro-on', 'intro-out');
      box.classList.add('is-leaving');
      setTimeout(() => {
        box.remove();
        root.classList.remove('intro-out');
        inerted.forEach((el) => { el.inert = false; });
        document.removeEventListener('keydown', onKey);
        document.getElementById('heroTitle').focus({ preventScroll: true });
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 720);
    };
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); leave(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === box) { e.preventDefault(); open(); return; }
      if (e.key !== 'Tab') return;
      // Keep Tab inside: the envelope, or the letter's button once it is open
      const stops = [...box.querySelectorAll(box.classList.contains('is-open') ? '[data-enter]' : '.welcome__env')];
      const i = stops.indexOf(document.activeElement);
      const next = e.shiftKey ? (i < 1 ? stops.length - 1 : i - 1) : (i + 1) % stops.length;
      e.preventDefault();
      stops[next].focus();
    }
    document.addEventListener('keydown', onKey);
    box.querySelector('.welcome__env').addEventListener('click', open);
    box.querySelectorAll('[data-enter]').forEach((b) => b.addEventListener('click', leave));
  }

  if (root.classList.contains('intro-on')) start(original);
  else original.remove();

  replay.hidden = false;
  replay.addEventListener('click', () => {
    try { sessionStorage.removeItem('introSeen'); } catch (e) { /* nothing stored */ }
    const box = spare.cloneNode(true);
    document.body.prepend(box);
    start(box);
  });
})();
