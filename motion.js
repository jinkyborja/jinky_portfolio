/* Motion (see motion.css): entrances, laptop screens, next-case navigation, cursor tilt.
   Web Animations, IntersectionObserver and View Transitions only, no library. */
(() => {
  const root = document.documentElement;
  if (!('IntersectionObserver' in window)) { root.classList.remove('js'); return; } // nothing could reveal the content, so never hide it
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const full = matchMedia('(min-width: 1001px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const cases = $$('.cb-case'), screens = [...cases, ...$$('.cs-hero')], lab = $('.cb-lab');
  const watch = (els, fn, options) => { const io = new IntersectionObserver((es) => es.forEach((e) => fn(e, io)), options); els.forEach((el) => io.observe(el)); };
  const once = (els, fn, rootMargin) => watch(els, (e, io) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }, { rootMargin });

  /* Pause what nobody can see */
  watch($$('.cb-hero, .cb-case'), (e) => e.target.classList.toggle('is-off', !e.isIntersecting));
  const tab = () => root.classList.toggle('is-hidden', document.hidden);
  document.addEventListener('visibilitychange', tab); tab();

  /* ---------- Laptop screens ---------- */
  // is-loaded: show the sharp image. is-armed: it was decoded before its screen came in, so it may power on from black.
  $$('.cb-laptop__view').forEach((view) => {
    const img = $('img', view), host = view.closest('.cb-case, .cs-hero');
    const ready = () => { if (host && !host.classList.contains('is-in')) view.classList.add('is-armed'); view.classList.add('is-loaded'); };
    const decode = () => img.decode().then(ready, ready);
    if (img.complete && img.naturalWidth) decode(); else img.addEventListener('load', decode, { once: true });
  });
  // Preload each project's first image once the page itself has finished loading
  const preload = () => (window.requestIdleCallback || setTimeout)(() => $$('.cb-case .cb-laptop__view img').forEach((i) => { i.loading = 'eager'; }));
  if (document.readyState === 'complete') preload(); else addEventListener('load', preload);

  /* ---------- Entrances ---------- */
  const waves = (box) => { // length of a squiggle's 16 waves in screen pixels
    const w = box.clientWidth * 0.06, h = box.clientHeight * 0.375;
    return Math.ceil(16 * w * (1 + 2.667 * (h / w) ** 2) * 1.04);
  };
  const enter = (screen) => {
    const line = $('.cb-squiggle path', screen);
    if (line && full.matches) line.style.setProperty('--len', `${waves(line.ownerSVGElement)}px`);
    screen.classList.add('is-in');
  };
  once(screens, enter, '0px 0px -25% 0px');

  const reveals = $$('[data-reveal]');
  reveals.forEach((el) => {
    const i = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal')).indexOf(el);
    if (i > 0) el.style.setProperty('--d', `${Math.min(i, 5) * 90}ms`);
  });
  once(reveals, (el) => {
    const title = $('.cs-sec__title', el), n = el.closest('#process') && $('.cb-steps__n', el);
    if (title && !reduce.matches) lines(title);
    if (n && !reduce.matches) countUp(n, parseFloat(el.style.getPropertyValue('--d')) || 0);
    el.classList.add('is-visible');
  }, '0px 0px -8% 0px');
  if (lab) {
    [...lab.children].forEach((li, i) => li.style.setProperty('--d', `${Math.min(i, 3) * 90}ms`));
    once([lab], (el) => el.classList.add('is-visible'), '0px 0px -8% 0px');
  }

  function countUp(el, delay) {
    const end = Number(el.textContent);
    el.textContent = '00';
    for (let i = 1; i <= end; i++) setTimeout(() => { el.textContent = String(i).padStart(2, '0'); }, delay + 250 + (i * 600) / end);
  }

  /* Chapter headlines: split into the lines the browser made, reveal each, then put the plain text back (so resizing still wraps) */
  async function lines(title) {
    const text = title.textContent, node = title.firstChild;
    if (title.childNodes.length !== 1 || node.nodeType !== 3) return;
    const rows = [], range = document.createRange();
    for (const m of text.matchAll(/\S+/g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const { top } = range.getClientRects()[0] || { top: 0 }, last = rows[rows.length - 1];
      if (last && Math.abs(last.top - top) < 4) last.words.push(m[0]); else rows.push({ top, words: [m[0]] });
    }
    title.replaceChildren(...rows.flatMap((r, i) => {
      const s = document.createElement('span');
      s.textContent = r.words.join(' '); s.style.cssText = 'display:block;white-space:nowrap';
      return i ? [' ', s] : [s];
    }));
    await Promise.allSettled([...title.children].map((s, i) => s.animate(
      [{ clipPath: 'inset(-5% -5% 105% -5%)', transform: 'translateY(45%)' }, { clipPath: 'inset(-5% -5% -12% -5%)', transform: 'none' }],
      { duration: 650, delay: i * 110, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' }).finished));
    title.textContent = text;
  }

  /* ---------- Skills: each card writes itself, once ----------
     The text is always in the page; only clip-path, transform and opacity (and the squiggle's dash) move over it. */
  const skills = reduce.matches ? [] : $$('#skills .cb-card');
  if (skills.length) {
    const TITLE = 450, WAVE = 400, NOTE = 900, LIMIT = 4000, FASTEST = 22; // ms; FASTEST = least time per character
    const state = new Map(), queue = []; // state: undefined > 'waiting' > { stop } > 'done'
    let busy = 0, last = -Infinity;

    skills.forEach((card) => {
      $$('.cb-list li', card).forEach((li) => { // the row's own text gets a box to clip; the tag stays beside it
        const ink = document.createElement('span');
        ink.className = 'cb-ink'; ink.textContent = li.firstChild.textContent.trim();
        li.firstChild.replaceWith(ink, ' ');
      });
      const note = $('.cb-note', card), at = note ? note.textContent.indexOf('♡') : -1;
      if (at > -1) {
        const heart = document.createElement('span');
        heart.className = 'cb-ink__heart'; heart.textContent = '♡';
        note.replaceChildren(note.textContent.slice(0, at), heart);
      }
      card.classList.add('is-unwritten');
      card.addEventListener('click', () => finish(card));
    });

    function finish(card) {
      const s = state.get(card);
      if (!s || s === 'done') return;
      state.set(card, 'done');
      card.classList.remove('is-unwritten');
      if (s === 'waiting') { queue.splice(queue.indexOf(card), 1); return; }
      s.stop(); busy--;
      if (queue.length && !busy) write(queue.shift(), 0);
    }

    function write(card, wait) {
      const run = [], carets = [];
      const play = (el, frames, duration, delay, easing = 'linear', more) => { run.push(el.animate(frames, { duration, delay: wait + delay, easing, fill: 'both', ...more })); };
      const rows = $$('.cb-list li', card).map((li) => ({ li, ink: $('.cb-ink', li), tag: $('small', li) }));
      const sizes = rows.map(({ ink }) => ({ n: ink.textContent.length, w: ink.getBoundingClientRect().width })); // read first, then write
      const box = $('.cb-squiggle', card), path = $('path', box), len = waves(box), note = $('.cb-note', card);

      // Speed: shorten characters and pauses together, then only the pauses, so the card stays near the limit
      const chars = sizes.reduce((a, s) => a + s.n, 0), gaps = rows.length - 1, room = LIMIT - TITLE - WAVE - (note ? NOTE : 0);
      let each = full.matches ? 35 : 25, pause = 120;
      const k = room / (chars * each + gaps * pause);
      if (k < 1) { each = Math.max(FASTEST, each * k); pause = Math.max(0, Math.min(pause, (room - chars * each) / gaps)); }

      play($('.cb-card__title', card), [{ clipPath: 'inset(-5% 100% -5% -2%)' }, { clipPath: 'inset(-5% -2% -5% -2%)' }], TITLE, 0, 'ease-in-out');
      play(box, [{ opacity: 1 }, { opacity: 1 }], 1, TITLE, 'linear', { fill: 'forwards' });
      path.style.strokeDasharray = `${len}px`;
      play(path, [{ strokeDashoffset: `${len}px` }, { strokeDashoffset: '0px' }], WAVE, TITLE, 'ease-out');

      let t = TITLE + WAVE;
      rows.forEach(({ li, ink, tag }, i) => {
        const { n, w } = sizes[i], time = n * each, caret = document.createElement('span');
        caret.className = 'cb-caret'; caret.setAttribute('aria-hidden', 'true');
        li.append(caret); carets.push(caret);
        play(ink, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], time, t, `steps(${n})`);
        // no outline is drawn: a changing outlineOffset makes the browser paint the caret in step with the text, or it runs a letter ahead
        play(caret, [{ transform: 'translateX(0)', outlineOffset: '0px' }, { transform: `translateX(${w}px)`, outlineOffset: '1px' }], time, t, `steps(${n})`);
        play(caret, [{ opacity: 1 }, { opacity: 1, offset: time / (time + 150) }, { opacity: 0 }], time + 150, t, 'linear', { fill: 'forwards' });
        t += time;
        play(li, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 250, t, 'ease-out', { pseudoElement: '::after' });
        if (tag) play(tag, [{ opacity: 0, transform: 'scale(0.8)' }, { opacity: 1, transform: 'none' }], 200, t, 'cubic-bezier(0.34, 1.56, 0.64, 1)');
        if (i < gaps) t += pause;
      });
      if (note) {
        play(note, [{ clipPath: 'inset(-20% 100% -20% -4%)' }, { clipPath: 'inset(-20% -8% -20% -4%)' }], NOTE, t, 'ease-in-out');
        play($('.cb-ink__heart', note), [{ transform: 'scale(0.6)' }, { transform: 'scale(1.3)', offset: 0.6 }, { transform: 'none' }], 260, t + NOTE - 160, 'ease-out');
      }
      busy++;
      state.set(card, { stop() { run.forEach((a) => a.cancel()); carets.forEach((c) => c.remove()); path.style.strokeDasharray = ''; } });
      Promise.all(run.map((a) => a.finished)).then(() => finish(card), () => {}); // cancelled = already finished early
    }

    const seen = new IntersectionObserver((es) => es.forEach(({ target: card, isIntersecting, intersectionRatio }) => {
      const s = state.get(card);
      if (!s && isIntersecting && intersectionRatio > 0.345) {
        if (reduce.matches) { state.set(card, 'waiting'); queue.push(card); finish(card); }
        else if (full.matches) { // side by side: all together, 200ms apart
          const now = performance.now(), start = Math.max(now, last + 200);
          last = start; write(card, start - now);
        } else if (busy) { state.set(card, 'waiting'); queue.push(card); } // phones and tablets: one at a time
        else write(card, 0);
      } else if (s && !isIntersecting) finish(card); // scrolled away
      if (state.get(card) === 'done') seen.unobserve(card);
    }), { threshold: [0, 0.35] });
    skills.forEach((card) => seen.observe(card));
  }

  /* ---------- Desktop: cursor tilt, gradient parallax ---------- */
  $$('.cb-case .cb-laptop, .cs-laptop').forEach((lap) => {
    let frame = 0, e;
    const part = (v, from, size) => Math.max(-1, Math.min(1, ((v - from) / size - 0.5) * 2));
    const tilt = () => {
      frame = 0;
      const r = lap.parentElement.getBoundingClientRect(), x = part(e.clientX, r.left, r.width), y = part(e.clientY, r.top, r.height);
      lap.style.transform = `perspective(1200px) translate(${(x * 12).toFixed(1)}px, ${(y * 12).toFixed(1)}px) rotateX(${(y * -3).toFixed(2)}deg) rotateY(${(x * 3).toFixed(2)}deg)`;
    };
    lap.addEventListener('pointermove', (ev) => { if (!full.matches || ev.pointerType !== 'mouse') return; e = ev; if (!frame) frame = requestAnimationFrame(tilt); });
    lap.addEventListener('pointerleave', () => { cancelAnimationFrame(frame); frame = 0; lap.style.transform = ''; });
  });

  if (!cases.length) return; // the rest is for the homepage

  /* Shared links (#e-index): the web font can change heights after the browser's own jump, so line the screen up once more */
  const linked = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (linked && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    let touched = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => addEventListener(t, () => { touched = true; }, { passive: true, once: true }));
    const loaded = new Promise((r) => { if (document.readyState === 'complete') r(); else addEventListener('load', r); });
    loaded.then(() => document.fonts.ready).then(() => requestAnimationFrame(() => {
      const { top } = linked.getBoundingClientRect();
      if (!touched && Math.abs(top) > 2) scrollTo({ top: top + scrollY, behavior: 'instant' });
    }));
  }

  const visible = new Set(), hero = $('.cb-hero'), first = document.getElementById('essu-docuflow');
  const scrollCss = window.CSS && CSS.supports('animation-timeline: view()');
  let queued = false;
  const paint = () => {
    queued = false;
    const vh = innerHeight, y = scrollY, on = full.matches, tops = [...visible].map((c) => [c, c.getBoundingClientRect().top]);
    tops.forEach(([c, top]) => {
      if (c !== hero) c.firstElementChild.style.transform = on ? `translateY(${(Math.max(-1, Math.min(1, top / vh)) * -5).toFixed(2)}%)` : '';
      if (scrollCss) return;
      // Browsers without scroll-driven animations: same values, set here while the screen is on view
      if (c === hero) {
        const p = on ? Math.min(1, Math.max(0, y / vh)) : 0;
        $$('.cb-photo, .cb-stage__laptop, .cb-shot', c).forEach((el) => { el.style.opacity = p ? 1 - p : ''; el.style.transform = p ? `translateY(${p * 12}vh)` : ''; });
        $('.cb-word', c).style.transform = p ? `translateY(${p * 40}vh)` : '';
      } else if (c === first) {
        const q = on ? Math.min(1, Math.max(0, top / vh)) : 0;
        $('.cb-laptop__body', c).style.transform = q ? `translateY(${q * 30}vh) rotateX(${q * 14}deg) scale(${1 - q * 0.1})` : '';
      }
    });
  };
  const queue = () => { if (!queued && visible.size) { queued = true; requestAnimationFrame(paint); } };
  watch([hero, ...cases], (e) => { visible[e.isIntersecting ? 'add' : 'delete'](e.target); queue(); });
  addEventListener('scroll', queue, { passive: true });
  full.addEventListener?.('change', queue);

  /* ---------- Next case: arrow, PageDown, ArrowDown ---------- */
  const current = () => cases.find((c) => Math.abs(c.getBoundingClientRect().top) < innerHeight * 0.2);
  let stop = null; // ends a running transition early

  function land(target) {
    history.pushState(null, '', `#${target.id}`); // before scrolling, so Back returns to the old position
    scrollTo({ top: target.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    if (cases.includes(target) && !target.classList.contains('is-in')) { target.classList.add('is-jumped'); enter(target); }
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }

  async function go(from, target) {
    if (stop) return;
    const move = full.matches, out = $('.cb-laptop', from), into = $('.cb-laptop', target), card = $('.cb-info', target), bar = $('.cb-bar');
    stop = () => {};
    if (document.startViewTransition) {
      const name = (el, v) => { if (el) el.style.viewTransitionName = v; };
      root.classList.add('is-jumping');
      if (move) { name(out, 'lap-out'); name(bar, 'bar'); }
      const vt = document.startViewTransition(() => { name(out, ''); if (move) { name(into, 'lap-in'); name(card, 'card-in'); } land(target); });
      stop = () => vt.skipTransition();
      vt.ready.catch(() => {});
      await vt.finished.catch(() => {});
      [into, card, bar].forEach((el) => name(el, ''));
      root.classList.remove('is-jumping');
    } else if (!move) land(target);
    else {
      const running = [], veil = document.createElement('div');
      const play = (el, frames, duration, easing) => { const a = el.animate(frames, { fill: 'both', duration, easing }); running.push(a); return a.finished; };
      veil.className = 'cb-jump';
      veil.style.background = getComputedStyle($('.cb-bg', target) || target).backgroundImage;
      document.body.append(veil);
      stop = () => running.forEach((a) => a.finish());
      await Promise.all([play(out, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-22vh)' }], 350, 'ease-in'), play(veil, [{ opacity: 0 }, { opacity: 1 }], 350, 'ease')]);
      land(target);
      await Promise.all([play(veil, [{ opacity: 1 }, { opacity: 0 }], 250, 'ease'), into && play(into, [{ opacity: 0, transform: 'translateY(26vh)' }, { opacity: 1, transform: 'none' }], 550, 'cubic-bezier(0.2, 0.8, 0.2, 1)')]);
      running.forEach((a) => a.cancel()); veil.remove();
    }
    stop = null;
  }
  // Scrolling always wins: a wheel or touch ends the transition at once
  ['wheel', 'touchstart'].forEach((t) => addEventListener(t, () => stop && stop(), { passive: true }));

  cases.forEach((c) => $('.cb-next', c).addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!full.matches && !reduce.matches) return; // touch and small screens: a plain smooth scroll to the link
    e.preventDefault();
    go(c, $(e.currentTarget.getAttribute('href')));
  }));
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || (e.key !== 'PageDown' && e.key !== 'ArrowDown') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (stop) { e.preventDefault(); return; }
    if (e.repeat || innerWidth < 1001 || document.body.style.overflow === 'hidden') return;
    if (e.target.closest?.('input, textarea, select, .cb-bar, [role="dialog"]')) return;
    const c = current();
    if (!c) return; // between screens the keys scroll as usual
    e.preventDefault();
    go(c, $($('.cb-next', c).getAttribute('href')));
  });

  /* The address follows the project on view, without adding history entries */
  const ids = cases.map((c) => `#${c.id}`);
  let timer = 0;
  addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (stop) return;
      const mid = innerHeight / 2, c = cases.find((x) => { const r = x.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
      const hash = c ? `#${c.id}` : '';
      if (hash === location.hash || (!c && !ids.includes(location.hash))) return;
      try { history.replaceState(history.state, '', hash || location.pathname + location.search); } catch { /* the browser limits how often this may run */ }
    }, 200);
  }, { passive: true });
})();
