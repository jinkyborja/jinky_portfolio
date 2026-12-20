/* Cobalt redesign: menu tag, screen reveals, gradient parallax. Theme: script.js. */
(() => {
  const btn = document.querySelector('.cb-menu-btn'), menu = document.getElementById('cbMenu');
  if (btn && menu) {
    const set = (open) => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', () => set(menu.hidden));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { set(false); btn.focus(); } });
    document.addEventListener('pointerdown', (e) => { if (!btn.parentElement.contains(e.target)) set(false); });
    btn.parentElement.addEventListener('focusout', (e) => { if (e.relatedTarget && !btn.parentElement.contains(e.relatedTarget)) set(false); });
  }

  const cases = [...document.querySelectorAll('.cb-case')];
  if (!('IntersectionObserver' in window)) { cases.forEach((c) => c.classList.add('is-in')); return; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const reveal = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); reveal.unobserve(e.target); }
  }), { rootMargin: '0px 0px -25% 0px' });

  let queued = false;
  const paint = () => {
    queued = false;
    visible.forEach((c) => {
      const r = c.getBoundingClientRect();
      const p = Math.max(-1, Math.min(1, r.top / innerHeight)); // 0 when the screen fills the viewport
      c.querySelector('.cb-bg').style.transform = reduce.matches ? '' : `translateY(${(p * -5).toFixed(2)}%)`;
    });
  };
  const queue = () => { if (!queued && visible.size) { queued = true; requestAnimationFrame(paint); } };
  const near = new IntersectionObserver((es) => { es.forEach((e) => visible[e.isIntersecting ? 'add' : 'delete'](e.target)); queue(); });
  cases.forEach((c) => { reveal.observe(c); near.observe(c); });
  addEventListener('scroll', queue, { passive: true });
  reduce.addEventListener?.('change', queue);
})();
