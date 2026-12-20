/* Homepage entrance: the page is only the hero until the hanging ID card is pulled down.

   html.locked    set in <head> before the first paint. hero.css hides everything after the hero.
   html.entering  while the hero rolls up like a blind and the sections arrive.
   The lock comes back on every load or reload. It stays off only when a visitor who already pulled
   the card returns from a case study or with the Back button (see the script in <head>). */
(() => {
  const root = document.documentElement;
  const hero = document.getElementById('intro');
  const badge = hero.querySelector('.hero__badge');
  const grab = hero.querySelector('.hero__grab');
  const hint = hero.querySelector('.hero__hint');
  const status = document.getElementById('entranceStatus');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!root.classList.contains('locked')) { grab.remove(); hint.remove(); return; }

  /* ---- Physics: the ribbon is a spring (len, px past its rest length) and a pendulum (ang, degrees) ---- */
  const len = { x: 0, v: 0 }, ang = { x: 0, v: 0 };
  let held = null;   // { id, r0, th0, y0, len, ang } while a pointer holds the card
  let goal = null;   // { len, ang } the spring follows while it is held or pulled by the keyboard
  let raf = 0, last = 0, open = false;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const threshold = () => clamp(hero.offsetHeight * 0.17, 64, 150); // how far down counts as a pull
  const spring = (s, to, k, c, dt) => { s.v += ((to - s.x) * k - s.v * c) * dt; s.x += s.v * dt; };
  const paint = () => {
    badge.style.setProperty('--pull', `${len.x.toFixed(2)}px`);
    badge.style.rotate = `${ang.x.toFixed(3)}deg`;
  };

  function frame(now) {
    const dt = Math.min(32, last ? now - last : 16) / 1000 / 4;
    last = now;
    for (let i = 0; i < 4; i += 1) {
      if (goal) { spring(len, goal.len, 520, 36, dt); spring(ang, goal.ang, 320, 24, dt); }
      else { spring(len, 0, 190, 11, dt); spring(ang, 0, 42, 2.6, dt); }
    }
    paint();
    const still = !goal && Math.abs(len.x) + Math.abs(ang.x) < 0.06 && Math.abs(len.v) + Math.abs(ang.v) < 0.6;
    if (still) { len.x = len.v = ang.x = ang.v = 0; paint(); badge.classList.remove('is-held'); raf = 0; return; }
    raf = requestAnimationFrame(frame);
  }
  function run() {
    if (reduce.matches) { // no springs: the card sits exactly where it is held, or at rest
      len.x = goal ? goal.len : 0; ang.x = goal ? goal.ang : 0; len.v = ang.v = 0;
      paint();
      if (!goal) badge.classList.remove('is-held');
    } else if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  }
  const tug = (power) => { if (!goal && !reduce.matches) { len.v = Math.max(len.v, power); ang.v = Math.max(ang.v, power * 0.05); run(); } };

  /* ---- Dragging: mouse, touch and pen ---- */
  // Distance and angle of a pointer from where the ribbon hangs. The badge's own box ignores its rotation here
  function polar(e) {
    const box = hero.getBoundingClientRect();
    const dx = e.clientX - (box.left + badge.offsetLeft + badge.offsetWidth / 2), dy = e.clientY - (box.top + badge.offsetTop);
    return { r: Math.hypot(dx, dy), th: Math.atan2(-dx, dy) * 180 / Math.PI };
  }
  badge.addEventListener('pointerdown', (e) => {
    if (open || held || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = polar(e);
    held = { id: e.pointerId, r0: p.r, th0: p.th, y0: e.clientY, len: len.x, ang: ang.x };
    goal = { len: len.x, ang: ang.x };
    badge.setPointerCapture(e.pointerId);
    badge.classList.add('is-held', 'is-grabbed');
    run();
  });
  badge.addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.id) return;
    const p = polar(e);
    goal = { len: clamp(held.len + p.r - held.r0, -24, threshold() * 1.4), ang: clamp(held.ang + p.th - held.th0, -38, 38) };
    run();
    if (e.clientY - held.y0 >= threshold()) enter();
  });
  function release(e) {
    if (!held || e.pointerId !== held.id) return;
    const tapped = Math.abs(len.x - held.len) < 6 && Math.abs(goal.len - held.len) < 6;
    held = goal = null;
    badge.classList.remove('is-grabbed');
    run();
    if (tapped) tug(260); // a tap is not a pull: the card bobs to show which way it goes
  }
  badge.addEventListener('pointerup', release);
  badge.addEventListener('pointercancel', release);
  badge.addEventListener('lostpointercapture', release);
  badge.addEventListener('dragstart', (e) => e.preventDefault());

  // Keyboard and screen readers (a click without a pointer): the card pulls itself down
  grab.addEventListener('click', (e) => { if (!e.detail && !e.pointerType) selfPull(); });
  grab.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); selfPull(); } });
  function selfPull() {
    if (open || held || goal) return;
    badge.classList.add('is-held');
    goal = { len: threshold(), ang: 0 };
    run();
    setTimeout(enter, reduce.matches ? 0 : 420);
  }

  /* ---- Before the pull: links into the page point back at the card ---- */
  const onLink = (e) => {
    const link = e.target.closest?.('a[href^="#"]');
    if (!link || link.classList.contains('skip-link')) return;
    e.preventDefault();
    e.stopPropagation();
    const menu = document.querySelector('.nav-toggle[aria-expanded="true"]');
    if (menu) menu.click();
    tug(420);
    hint.classList.remove('is-asking'); void hint.offsetWidth; hint.classList.add('is-asking');
    status.textContent = '';
    requestAnimationFrame(() => { status.textContent = 'Pull the ID card down to open the portfolio first.'; });
  };
  document.addEventListener('click', onLink, true);
  // A small tug now and then, while nobody is touching it
  const idle = setInterval(() => {
    if (!document.hidden && !goal && !raf && hero.classList.contains('is-in') && !root.matches('.intro-on, .intro-out')) tug(150);
  }, 6000);

  /* ---- The pull: show the page under the hero, then roll the hero up ---- */
  const block = (e) => { if (e.cancelable) e.preventDefault(); };
  function enter() {
    if (open) return;
    open = true;
    clearInterval(idle);
    document.removeEventListener('click', onLink, true);
    try { sessionStorage.setItem('cardPulled', '1'); } catch (e) { /* storage blocked: locked again next time */ }
    held = goal = null;
    badge.classList.remove('is-grabbed');
    run();

    root.classList.replace('locked', 'entering');
    dispatchEvent(new Event('resize')); // everything below was hidden: let it measure itself

    // Land on the first panel, or on the section the address asked for (#projects from a case study)
    const lead = document.querySelector('.lead');
    const asked = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const target = asked && asked !== hero && asked.closest('main') && asked.id !== 'main-content' ? asked : null;
    if (target) target.scrollIntoView({ behavior: 'instant' });
    else {
      const nav = document.querySelector('.topbar').getBoundingClientRect().bottom;
      const text = lead.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(lead).paddingTop);
      scrollTo({ top: Math.min(hero.offsetHeight, text - nav - 16), behavior: 'instant' });
    }

    const moves = [];
    if (reduce.matches) moves.push(document.getElementById('main-content').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 }));
    else {
      // The hero is already above the fold: hold it over the screen, then let it roll up to its own place
      const from = scrollY, to = Math.max(0, from - hero.offsetHeight - 40);
      const timing = { duration: 1250, easing: 'cubic-bezier(0.76, 0, 0.18, 1)', fill: 'backwards' };
      moves.push(hero.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], timing));
      const page = [...hero.parentElement.children].filter((el) => el !== hero);
      page.forEach((el) => moves.push(el.animate([{ translate: '0 24vh' }, { translate: '0 0' }], timing)));
    }
    // The first paint of the whole page is heavy: let it happen behind the hero, then move
    moves.forEach((m) => m.pause());
    requestAnimationFrame(() => requestAnimationFrame(() => moves.forEach((m) => m.play())));
    ['wheel', 'touchmove'].forEach((t) => addEventListener(t, block, { passive: false }));
    Promise.allSettled(moves.map((m) => m.finished)).then(() => {
      ['wheel', 'touchmove'].forEach((t) => removeEventListener(t, block));
      root.classList.remove('entering');
      grab.remove();
      hint.remove();
      status.textContent = '';
      dispatchEvent(new Event('resize')); // positions are final now
      dispatchEvent(new Event('scroll'));
      if (!target) document.getElementById('heroTitle').focus({ preventScroll: true });
    });
  }
})();
