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

  /* UI Lab arrows: the list itself also scrolls by touch, wheel and arrow keys */
  const lab = document.querySelector('.cb-lab');
  if (lab) document.querySelectorAll('[data-lab]').forEach((b) => b.addEventListener('click', () => {
    lab.scrollBy({ left: Number(b.dataset.lab) * lab.clientWidth * 0.7, behavior: reduce.matches ? 'auto' : 'smooth' });
  }));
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
