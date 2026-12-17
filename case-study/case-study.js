/* Case study template: progress stem, contents, hero tilt, flow stepper,
   portal switcher with pins, tech chips, staggered reveals. No libraries. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Reading progress + contents ---------- */
  const bar = $('.cs-progress');
  const stem = $('.cs-stem');
  const main = $('main');
  const links = $$('.cs-toc__link');
  const sections = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  const current = $('.cs-toc__current');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const start = main.offsetTop;
    const end = main.offsetTop + main.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, (scrollY - start + 120) / Math.max(1, end - start + 120)));
    bar?.style.setProperty('--p', p.toFixed(4));
    stem?.style.setProperty('--p', p.toFixed(4));
    stem?.classList.toggle('is-done', p > .985);
    // active section: the last one whose top has passed 40% of the viewport
    let active = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) active = i; });
    links.forEach((a, i) => {
      if (i === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      a.classList.toggle('is-passed', i < active);
    });
    if (current && links[active]) current.textContent = links[active].textContent;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Mobile "Jump to" toggle
  const toc = $('.cs-toc');
  const tocBtn = $('.cs-toc__toggle');
  const setToc = (open) => { toc.classList.toggle('is-open', open); tocBtn.setAttribute('aria-expanded', String(open)); };
  tocBtn?.addEventListener('click', () => setToc(!toc.classList.contains('is-open')));
  links.forEach((a) => a.addEventListener('click', () => setToc(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && toc?.classList.contains('is-open')) { setToc(false); tocBtn.focus(); } });
  document.addEventListener('click', (e) => { if (toc?.classList.contains('is-open') && !toc.contains(e.target)) setToc(false); });

  /* ---------- Hero preview tilts toward the pointer (desktop only) ---------- */
  const frame = $('.cs-browser');
  if (frame) {
    const wrap = frame.parentElement;
    wrap.addEventListener('pointermove', (e) => {
      if (!fine.matches || reduce.matches) return;
      const r = wrap.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      frame.classList.add('is-tilting');
      frame.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`);
      frame.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`);
    });
    wrap.addEventListener('pointerleave', () => { frame.classList.remove('is-tilting'); frame.style.setProperty('--rx', '0deg'); frame.style.setProperty('--ry', '0deg'); });
  }

  /* ---------- Flow stepper ---------- */
  $$('[data-flow]').forEach((flow) => {
    const steps = $$('.cs-flow__step', flow);
    const details = $$('.cs-flow__detail', flow);
    const marker = $('.cs-flow__marker', flow);
    const markerNum = $('.cs-flow__marker-num', flow);
    const track = $('.cs-flow__track', flow);
    let index = 0;
    const place = () => {
      const num = $('.cs-flow__num', steps[index]);
      const t = track.getBoundingClientRect(), n = num.getBoundingClientRect();
      marker.style.setProperty('--mx', `${n.left - t.left}px`);
      marker.style.setProperty('--my', `${n.top - t.top}px`);
      markerNum.textContent = String(index + 1);
    };
    const go = (i, focus) => {
      index = (i + steps.length) % steps.length;
      steps.forEach((s, k) => {
        if (k === index) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
        s.tabIndex = k === index ? 0 : -1;
      });
      details.forEach((d, k) => d.classList.toggle('is-active', k === index));
      if (focus) steps[index].focus();
      place();
    };
    steps.forEach((s, k) => {
      s.addEventListener('click', () => go(k));
      s.addEventListener('keydown', (e) => {
        const map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        if (e.key in map) { e.preventDefault(); go(index + map[e.key], true); }
        else if (e.key === 'Home') { e.preventDefault(); go(0, true); }
        else if (e.key === 'End') { e.preventDefault(); go(steps.length - 1, true); }
      });
    });
    new ResizeObserver(place).observe(track);
    go(0);
  });

  /* ---------- Portal switcher: tabs, carousel, swipe, pins ---------- */
  $$('[data-portals]').forEach((root) => {
    const tabs = $$('[role="tab"]', root);
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const selectTab = (i, focus) => {
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i; });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => selectTab(k));
      t.addEventListener('keydown', (e) => {
        const n = tabs.length;
        if (e.key === 'ArrowRight') { e.preventDefault(); selectTab((k + 1) % n, true); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); selectTab((k - 1 + n) % n, true); }
        else if (e.key === 'Home') { e.preventDefault(); selectTab(0, true); }
        else if (e.key === 'End') { e.preventDefault(); selectTab(n - 1, true); }
      });
    });

    panels.forEach((panel) => {
      const screens = $$('.cs-screen', panel);
      const thumbs = $$('.cs-thumb', panel);
      const count = $('.cs-count', panel);
      const device = $('.cs-device', panel);
      let index = 0;
      const show = (i) => {
        index = (i + screens.length) % screens.length;
        screens.forEach((s, k) => s.classList.toggle('is-active', k === index));
        thumbs.forEach((t, k) => { if (k === index) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
        if (count) count.textContent = `${index + 1} / ${screens.length}`;
        closePins();
      };
      $('.cs-arrow--prev', panel)?.addEventListener('click', () => show(index - 1));
      $('.cs-arrow--next', panel)?.addEventListener('click', () => show(index + 1));
      thumbs.forEach((t, k) => t.addEventListener('click', () => show(k)));
      panel.addEventListener('keydown', (e) => {
        if (e.target.closest('[role="tab"]')) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
      });
      // Swipe on touch: a horizontal drag changes the screen and does not open the lightbox
      let sx = null, sy = 0, swiped = false;
      device.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; swiped = false; } });
      device.addEventListener('pointerup', (e) => {
        if (sx == null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = true; show(index + (dx < 0 ? 1 : -1)); }
      });
      device.addEventListener('pointercancel', () => { sx = null; });
      device.addEventListener('click', (e) => { if (swiped) { swiped = false; e.stopPropagation(); e.preventDefault(); } }, true);
      show(0);
    });
    selectTab(0);
  });

  // Pins: hover and focus show the note (CSS); tap or Enter toggles it; Escape closes.
  function closePins(except) { $$('.cs-pin[aria-expanded="true"]').forEach((p) => { if (p !== except) p.setAttribute('aria-expanded', 'false'); }); }
  $$('.cs-pin').forEach((pin) => {
    const note = pin.nextElementSibling;
    const x = parseFloat(pin.style.getPropertyValue('--x'));
    if (x > 62) note.classList.add('cs-pin__note--left'); else if (x < 38) note.classList.add('cs-pin__note--right');
    pin.addEventListener('click', (e) => { e.stopPropagation(); const open = pin.getAttribute('aria-expanded') !== 'true'; closePins(pin); pin.setAttribute('aria-expanded', String(open)); });
  });
  document.addEventListener('click', () => closePins());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePins(); });

  /* ---------- Tech chips: wiggle + a flower pops out on hover or tap ---------- */
  $$('.cs-chip').forEach((chip) => {
    chip.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      chip.classList.remove('is-popped'); void chip.offsetWidth; chip.classList.add('is-popped');
      clearTimeout(chip._t); chip._t = setTimeout(() => chip.classList.remove('is-popped'), 1400);
    });
  });

  /* ---------- Staggered scroll reveals ---------- */
  const items = $$('[data-reveal]');
  if (!('IntersectionObserver' in window) || reduce.matches) items.forEach((el) => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in'); io.unobserve(en.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    items.forEach((el) => io.observe(el));
  }
})();
