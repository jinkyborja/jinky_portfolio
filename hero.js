/* Homepage hero: picks the photo layers, starts the entrance, moves the layers on scroll.

   To use the standing photo, put BOTH files in images/. Nothing else has to change:
     hero-photo.jpg    the full photo, background included
     hero-cutout.png   the person cut out of that same photo, same pixel size, transparent background
   If either one is missing or broken, the portrait (jinky-cutout) stays. Crop: --focus in hero.css. */
(() => {
  const root = document.documentElement, hero = document.getElementById('intro');
  if (!hero) return;
  const word = hero.querySelector('.hero__word'), person = hero.querySelector('.hero__person');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const face = person.querySelector('img');
  let layers = [face];

  const exists = (url) => fetch(url, { method: 'HEAD' }).then((r) => {
    if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) throw new Error('no photo');
  });
  async function usePhoto() {
    const files = ['images/hero-photo.jpg', 'images/hero-cutout.png'];
    const late = new Promise((_, no) => { setTimeout(no, 2500); });
    await Promise.race([Promise.all(files.map(exists)), late]);
    const shots = await Promise.all(files.map(async (src, i) => {
      const img = new Image();
      img.className = `hero__shot hero__shot--${i ? 'cut' : 'bg'}`;
      img.alt = i ? 'Portrait of Jinky Suson' : '';
      img.src = src;
      await img.decode();
      return img;
    }));
    word.before(shots[0]);
    person.after(shots[1]);
    hero.classList.add('has-photo');
    layers = shots;
  }

  // The intro letter covers the page on a first visit: wait until it starts to leave
  const uncovered = new Promise((done) => {
    const check = () => !root.classList.contains('intro-on');
    if (check()) { done(); return; }
    const seen = new MutationObserver(() => { if (check()) { seen.disconnect(); done(); } });
    seen.observe(root, { attributes: true, attributeFilter: ['class'] });
  });
  const portrait = () => face.decode().catch(() => {});
  Promise.all([usePhoto().catch(portrait), uncovered]).then(() => { hero.classList.add('is-in'); update(); });

  // Scroll: the wordmark moves at 0.6x, the person slides down a little and fades slightly
  let ticking = false;
  function update() {
    ticking = false;
    const h = hero.offsetHeight, y = reduce.matches || root.classList.contains('entering') ? 0 : Math.min(Math.max(scrollY, 0), h);
    word.style.transform = y ? `translateY(${(y * 0.4).toFixed(1)}px)` : '';
    layers.forEach((el) => {
      el.style.translate = y ? `0 ${(y * 0.12).toFixed(1)}px` : '';
      if (el === face) el.style.opacity = y ? (1 - (y / h) * 0.4).toFixed(3) : '';
    });
  }
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });
  reduce.addEventListener?.('change', ask);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => hero.classList.toggle('is-off', !e.isIntersecting)).observe(hero);
})();
