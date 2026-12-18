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

/* ---- Intro: mailbox → envelope → a letter that writes itself → page (html.intro-on, set in <head>).
   One Web Animation per element on a shared clock. The CSS alone is the finished letter, so skipping = cancelling. ---- */
(() => {
  const root = document.documentElement;
  const original = document.querySelector('.welcome');
  if (!original) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const replay = document.getElementById('replayIntro');
  const parsed = new Promise((r) => { document.addEventListener('DOMContentLoaded', r); }); // pixel-dog.js has run
  const texture = document.querySelector('.script-bg').cloneNode(true);
  texture.firstElementChild.removeAttribute('id');
  original.prepend(texture);
  const spare = original.cloneNode(true);

  const START = 700; // ms before the mailbox pops in
  const at = (o, x = 0, y = 0, s = 1, r = 0) => ({ opacity: o, transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})` });
  const tf = (transform) => ({ transform });

  function build(box) {
    const $ = (s) => box.querySelector(s);
    const all = (s) => [...box.querySelectorAll(s)];
    const anims = [];
    // steps: [ms, properties, easing to the next step]
    const track = (el, steps, opts) => {
      const end = steps[steps.length - 1][0];
      const frames = steps.map(([t, props, easing = 'ease-in-out']) => ({ ...props, easing, offset: t / end }));
      if (steps[0][0]) frames.unshift({ ...steps[0][1], offset: 0 });
      anims.push(el.animate(frames, { duration: end, delay: START, fill: 'both', ...opts }));
    };
    const letter = $('.welcome__letter'), scroll = $('.welcome__scroll'), env = $('.env'), mb = $('.mb');
    const narrow = innerWidth < 768;

    // Measure once, untilted, before anything moves
    letter.style.rotate = 'none';
    const L = letter.getBoundingClientRect(), E = env.getBoundingClientRect(), u = mb.getBoundingClientRect().height / 320;
    const rows = []; // every line of handwriting
    all('[data-write]').forEach((el) => {
      const b = el.getBoundingClientRect(), size = parseFloat(getComputedStyle(el).fontSize), own = [], range = document.createRange();
      range.selectNodeContents(el);
      [...range.getClientRects()].filter((q) => q.width).forEach((q) => {
        const mid = q.top + q.height / 2, row = own.find((o) => Math.abs(o.mid - mid) < size / 2);
        if (row) row.r = Math.max(row.r, q.right); else own.push({ el, b, size, mid, l: q.left, r: q.right });
      });
      own.forEach((o, i) => rows.push(Object.assign(o, { i, n: own.length })));
    });
    const over = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
    letter.style.rotate = '';

    // 1. Mailbox (the first scenes run a little quicker on phones)
    const k = narrow ? 0.8 : 1, zoom = narrow ? 2100 : 2800, centre = narrow ? 2650 : 3900, open = centre + (narrow ? 50 : 100);
    track(mb, [[0, at(0, 0, 70, 0.7), 'ease-out'], [500 * k, at(1, 0, -14, 1.05)], [800 * k, at(1, 0, 5, 0.98)], [1050 * k, at(1)],
      [zoom, at(1), 'ease-in'], narrow ? [zoom + 400, at(0)] : [zoom + 750, at(0, -260 * u, -90 * u, 1.7)]]);
    track($('.mb-door'), [[1200 * k, tf('none')], [1480 * k, tf('rotate(104deg) scaleX(.5)')], [1600 * k, tf('rotate(96deg) scaleX(.5)')]]);
    track($('.mb-mouth'), [[1500 * k, tf('none')], [1800 * k, tf('scale(1.6, 1.7)')]]);
    track($('.mb-cheeks'), [0, 1, 2, 3, 4].map((n) => [(1500 + n * 300) * k, tf(n % 2 ? 'scale(1.06, 1.35)' : 'none')]));

    // 2-4. Envelope: falls, bounces, comes to the centre, turns pink, opens, sinks behind the paper
    const s0 = (80 * u) / E.width, ey = E.height * 0.2, land = at(1, 100 * u, 112 * u, s0, 6);
    track(env, [[1330 * k, at(0, 86 * u, -36 * u, s0 / 2)], [1720 * k, at(1, 126 * u, -40 * u, s0, -8), 'ease-in'],
      [2120 * k, at(1, 108 * u, 112 * u, s0, 10), 'ease-out'], [2270 * k, at(1, 104 * u, 92 * u, s0, 2), 'ease-in'], [2420 * k, at(1, 100 * u, 112 * u, s0, 8)], [2600 * k, land],
      [zoom, land], [centre, at(1, 0, ey)], [open + 700, at(1, 0, ey), 'ease-in'], [open + 1150, at(0, 0, ey + 150)]]);
    track($('.env-cream'), [[centre - 350, { opacity: 1 }], [centre, { opacity: 0 }]]);
    all('.env-shut').forEach((el) => track(el, [[open, { opacity: 1, transform: 'none' }, 'ease-in'], [open + 200, { opacity: 1, transform: 'scaleY(0)' }]]));
    track($('.env-open'), [[open + 200, tf('scaleY(0)'), 'ease-out'], [open + 400, tf('none')]]);
    track($('.env-paper'), [[open + 300, tf('none'), 'ease-out'], [open + 700, tf('translateY(-46px)')]]);
    all('.w-heart').forEach((el, i) => { // three at the mailbox, five around the envelope
      const near = i < 3, t = near ? (1650 + i * 260) * k : open + 150 + i * 90, side = i % 2 ? 1 : -1, s = 0.7 + (i % 3) * 0.25;
      const x = near ? (100 + i * 18) * u : (i - 5) * E.width * 0.24, y = near ? -70 * u : E.height * (i % 2 ? -0.2 : -0.5);
      track(el, [[t, at(0, x, y, s * 0.4), 'ease-out'], [t + 300, at(1, x + side * 6, y - 25, s)], [t + 1100, at(0, x + side * 16, y - 80, s, side * 14)]]);
    });
    const dy = E.top + ey - E.height * 0.06 - (L.top + L.height / 2);
    track(letter, [[open + 620, at(0, 0, dy, (E.width * 0.8) / L.width)], [open + 760, { opacity: 1 }], [open + 1150, at(1)]]);

    // 5-6. Writing: each line is unclipped left to right while the pen's tip rides its edge
    const write = open + 1400, pause = narrow ? 80 : 120;
    const pace = (5000 - pause * (rows.length - 1)) / rows.reduce((sum, o) => sum + (o.r - o.l) / o.size, 0); // ms per em
    const clip = (o, x) => {
      const h = o.b.height / o.n, w = o.b.width + 40, top = o.i ? h * o.i : -30, end = h * (o.i + 1) + (o.i === o.n - 1 ? 30 : 0);
      return { clipPath: `polygon(-30px -30px, ${w}px -30px, ${w}px ${top}px, ${x}px ${top}px, ${x}px ${end}px, -30px ${end}px)` };
    };
    const tip = (o, x) => at(1, x - L.left, o.mid - L.top + o.size * 0.28);
    const clips = new Map(), pen = [[write - 450, at(0, L.width * 0.9, L.height * 0.8), 'ease-out']], follow = [];
    let t = write;
    rows.forEach((o) => {
      const steps = clips.get(o.el) || [], end = t + ((o.r - o.l) / o.size) * pace;
      clips.set(o.el, steps);
      steps.push([t, clip(o, -30), 'linear'], [t, clip(o, o.l - o.b.left - 4), 'linear'], [end, clip(o, o.r - o.b.left + 5), 'linear']);
      pen.push([t, tip(o, o.l), 'linear'], [end, tip(o, o.r)]);
      // Letter taller than the screen: slide it up so the line being written stays in view
      follow.push([t, { translate: `0 ${-Math.min(over, Math.max(0, o.mid + 150 - innerHeight))}px` }]);
      o.end = end;
      t = end + pause;
    });
    const done = t - pause;
    clips.forEach((steps, el) => track(el, steps));
    track($('h2 span'), [[rows[0].end + 60, tf('scaleX(0)')], [rows[0].end + 460, tf('none')]], { pseudoElement: '::before' });
    pen.push([done + 120, at(1, L.width * 0.8, L.height * 0.9, 1, -14), 'ease-in'], [done + 420, at(0, L.width * 1.1, L.height, 1, -24)]);
    track($('.pen'), pen);
    anims.push($('.pen svg').animate([tf('none'), tf('translate(1px, -2px) rotate(2deg)'), tf('translate(-1px, 1px) rotate(-1deg)'), tf('none')],
      { duration: 210, delay: START + write, iterations: Math.floor((done - write) / 210) }));

    // 7. The pets hop in, then the button
    track($('.welcome__pets'), [[done, at(0, 0, 14, 0.6), 'ease-out'], [done + 200, at(1, 0, -12), 'ease-in'], [done + 380, at(1)]]);
    if (over) track(letter, [...follow, [done + 350, { translate: `0 ${-over}px` }]]);
    track($('.welcome__end'), [[done + 100, at(0, 0, 16), 'ease-out'], [done + 450, at(1)]]);
    return { anims, last: anims[anims.length - 1], letterAt: START + open + 760 };
  }

  function start(box) {
    const inerted = [...document.body.children].filter((el) => el !== box && !el.inert);
    const button = box.querySelector('[data-enter]');
    let playing = !reduced.matches, leaving = false, show = null;
    inerted.forEach((el) => { el.inert = true; });
    root.classList.add('intro-on');
    box.classList.add(...(playing ? ['is-playing'] : ['is-set', 'is-still']));
    box.focus({ preventScroll: true });

    const finish = (skipped) => {
      if (!playing) return;
      playing = false;
      const early = !show || show.last.currentTime < show.letterAt;
      if (show) show.anims.forEach((a) => a.cancel());
      box.classList.remove('is-playing');
      box.classList.add('is-set');
      const scroll = box.querySelector('.welcome__scroll');
      scroll.scrollTop = scroll.scrollHeight; // keeps the button in view on short screens
      if (skipped && early) box.querySelector('.welcome__letter').animate([{ opacity: 0, transform: 'scale(.94)' }, {}], { duration: 220, easing: 'ease-out' });
      if (skipped) button.focus({ preventScroll: true });
    };
    const onVisible = () => { if (playing && show) show.anims.forEach((a) => { if (a.playState !== 'finished') a[document.hidden ? 'pause' : 'play'](); }); };
    // Builds the timeline, or rebuilds it at the same moment when a resize or a late font moves the lines
    const play = () => {
      if (!playing) return;
      const now = show && show.last.currentTime;
      if (show) show.anims.forEach((a) => a.cancel());
      try { show = build(box); } catch (e) { finish(false); return; }
      if (now) show.anims.forEach((a) => { a.currentTime = now; });
      box.classList.add('is-set');
      show.last.onfinish = () => finish(false);
      onVisible();
    };
    const replan = () => { if (show) play(); };

    parsed.then(() => {
      // Milky and Orange: sit, tail and blink frames from pixel-dog.js, swapped by CSS
      box.querySelector('.welcome__pets').innerHTML = (window.petFrames || []).map((f) => `<svg viewBox="0 0 18 16"><g>${f.join('</g><g>')}</g></svg>`).join('');
      // Lines are measured, so the handwriting font must be in (or given up on) first
      return Promise.race([Promise.all(['500', '700'].map((w) => document.fonts.load(`${w} 1em Caveat`))), new Promise((r) => { setTimeout(r, 2000); })]);
    }).catch(() => {}).then(play);

    const leave = () => {
      if (leaving) return;
      leaving = true;
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage blocked: shows again next load */ }
      window.scrollTo({ top: 0, behavior: 'instant' });
      root.classList.replace('intro-on', 'intro-out');
      box.classList.add('is-leaving');
      document.removeEventListener('visibilitychange', onVisible);
      removeEventListener('resize', replan);
      document.fonts.removeEventListener('loadingdone', replan);
      setTimeout(() => {
        box.remove();
        root.classList.remove('intro-out');
        inerted.forEach((el) => { el.inert = false; });
        document.removeEventListener('keydown', onKey);
        document.getElementById('heroTitle').focus({ preventScroll: true });
      }, reduced.matches ? 200 : 720);
    };
    function onKey(e) {
      if (e.key === 'Tab') { // the button is the only stop, once it is visible
        e.preventDefault();
        if (!playing) button.focus();
      } else if (e.key === 'Escape' || (playing && (e.key === 'Enter' || e.key === ' '))) {
        e.preventDefault();
        if (playing) finish(true); else if (!e.repeat) leave();
      } else if (e.repeat && e.key === 'Enter') e.preventDefault(); // a held key must not skip and close at once
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisible);
    addEventListener('resize', replan);
    document.fonts.addEventListener('loadingdone', replan);
    box.addEventListener('click', (e) => {
      const go = e.target.closest('[data-enter]');
      if (go && (!playing || !e.detail)) leave(); // detail 0: pressed from a screen reader
      else finish(true);
    });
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
