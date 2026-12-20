/* Shared by every page: menu tag, scroll reveals, gradient parallax, UI Lab arrows, resume dropdown.
   Theme and the UI Lab image viewer: script.js. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const canWatch = 'IntersectionObserver' in window;

  /* Menu tag */
  const btn = document.querySelector('.cb-menu-btn'), menu = document.getElementById('cbMenu');
  if (btn && menu) {
    const box = btn.parentElement;
    const set = (open) => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', () => set(menu.hidden));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { set(false); btn.focus(); } });
    document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) set(false); });
    box.addEventListener('focusout', (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget)) set(false); });
  }

  /* Hero photo: a tall (3/4-body) cut-out needs no fade and no extra laptop */
  const stage = document.querySelector('.cb-stage'), photo = stage?.querySelector('.cb-photo img');
  if (photo) {
    const fit = () => stage.classList.toggle('is-full', photo.naturalHeight > photo.naturalWidth * 1.25);
    if (photo.complete) fit();
    photo.addEventListener('load', fit);
  }

  /* Reveals: once, staggered among siblings */
  const items = [...document.querySelectorAll('[data-reveal]')], cases = [...document.querySelectorAll('.cb-case')];
  if (!canWatch) {
    items.forEach((el) => el.classList.add('is-visible'));
    cases.forEach((el) => el.classList.add('is-in'));
  } else {
    items.forEach((el) => {
      const i = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal')).indexOf(el);
      if (i > 0) el.style.setProperty('--d', `${Math.min(i, 5) * 80}ms`);
    });
    const once = (cls, rootMargin) => {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add(cls); io.unobserve(e.target); }
      }), { rootMargin });
      return io;
    };
    const a = once('is-visible', '0px 0px -8% 0px'), b = once('is-in', '0px 0px -25% 0px');
    items.forEach((el) => a.observe(el));
    cases.forEach((el) => b.observe(el));

    /* Parallax: only the gradient of the project screens on view */
    const visible = new Set();
    let queued = false;
    const paint = () => {
      queued = false;
      const tops = [...visible].map((c) => [c, c.getBoundingClientRect().top]);
      tops.forEach(([c, top]) => {
        const p = Math.max(-1, Math.min(1, top / innerHeight)); // 0 when the screen fills the viewport
        c.firstElementChild.style.transform = reduce.matches ? '' : `translateY(${(p * -5).toFixed(2)}%)`;
      });
    };
    const queue = () => { if (!queued && visible.size) { queued = true; requestAnimationFrame(paint); } };
    const near = new IntersectionObserver((es) => { es.forEach((e) => visible[e.isIntersecting ? 'add' : 'delete'](e.target)); queue(); });
    cases.forEach((c) => near.observe(c));
    if (cases.length) addEventListener('scroll', queue, { passive: true });
    reduce.addEventListener?.('change', queue);
  }

  /* UI Lab: the frame in the middle is the current one. Arrows, arrow keys and mouse drag; touch scrolls natively */
  const lab = document.querySelector('.cb-lab');
  if (lab) {
    const cells = [...lab.children], count = document.querySelector('[data-lab-count]'), two = (n) => String(n).padStart(2, '0');
    const left = (c) => c.offsetLeft - lab.offsetLeft + c.offsetWidth / 2 - lab.clientWidth / 2;
    const now = () => cells.reduce((b, c, i) => (Math.abs(left(c) - lab.scrollLeft) < Math.abs(left(cells[b]) - lab.scrollLeft) ? i : b), 0);
    let aim = 0, idle = 0, drag = null, moved = false;
    const show = (i) => { aim = Math.max(0, Math.min(cells.length - 1, i)); lab.scrollTo({ left: left(cells[aim]), behavior: reduce.matches ? 'auto' : 'smooth' }); };
    lab.addEventListener('scroll', () => {
      count.textContent = `${two(now() + 1)} / ${two(cells.length)}`;
      clearTimeout(idle); idle = setTimeout(() => { aim = now(); if (!drag) lab.classList.remove('is-drag'); }, 160);
    }, { passive: true });
    document.querySelectorAll('[data-lab]').forEach((b) => b.addEventListener('click', () => show(aim + Number(b.dataset.lab))));
    lab.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { e.preventDefault(); show(aim + d); }
    });
    lab.addEventListener('pointerdown', (e) => { moved = false; if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, from: lab.scrollLeft, i: now() }; });
    addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) < 6) return;
      moved = true; lab.classList.add('is-drag'); lab.scrollLeft = drag.from - dx;
    });
    const drop = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, i = drag.i; drag = null;
      if (moved) { const n = now(); show(n === i && Math.abs(dx) > 60 ? i - Math.sign(dx) : n); } // a short pull still turns one frame
    };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    lab.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true); // a drag never opens the viewer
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
    const top = document.querySelector('.cb-bar')?.getBoundingClientRect().bottom || 0;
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
