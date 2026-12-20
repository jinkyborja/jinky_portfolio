/* Homepage hero: picks the photo layers, starts the entrance, moves the layers on scroll.

   To use the standing photo, put BOTH files in images/. Nothing else has to change:
     hero-photo.jpg    the full photo, background included
     hero-cutout.png   the person cut out of that same photo, same pixel size, transparent background
   If either one is missing or broken, the portrait (jinky-cutout) stays.
   The photo is placed by the head it finds in hero-cutout.png: centred, and always below the wordmark. */
(() => {
  const root = document.documentElement, hero = document.getElementById('intro');
  if (!hero) return;
  const word = hero.querySelector('.hero__word'), person = hero.querySelector('.hero__person');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const face = person.querySelector('img');
  const letters = hero.querySelector('.hero__letters');
  const below = [hero.querySelector('.hero__script'), hero.querySelector('.hero__badge')];
  let layers = [face], head = null;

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
    head = findHead(shots[1]);
    placePhoto();
    word.before(shots[0]);
    person.after(shots[1]);
    hero.classList.add('has-photo');
    layers = shots;
  }


  // Where the person starts in the cut-out: top of the head, and the middle of the rows just below it (shares of the image)
  function findHead(img) {
    const w = 200, h = Math.round((w * img.naturalHeight) / img.naturalWidth), c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, w, h);
    const a = x.getImageData(0, 0, w, h).data, rows = [];
    for (let y = 0; y < h; y++) {
      const on = [];
      for (let i = 0; i < w; i++) if (a[(y * w + i) * 4 + 3] > 100) on.push(i);
      if (on.length > 1) rows.push([y, (on[0] + on[on.length - 1]) / 2]);
    }
    if (!rows.length || rows[0][0] === 0 && rows.length === h) throw new Error('the cut-out has no transparent background');
    const near = rows.slice(0, Math.max(1, Math.round(h * 0.08)));
    return { top: rows[0][0] / h, x: (near.reduce((s, r) => s + r[1], 0) / near.length + 0.5) / w, shape: img.naturalHeight / img.naturalWidth };
  }
  // Big enough to reach both sides and the bottom edge with the head centred, starting 6.4% of the hero below the letters
  function placePhoto() {
    if (!head) return;
    const W = hero.clientWidth, H = hero.clientHeight, fs = parseFloat(getComputedStyle(letters).fontSize);
    const from = letters.offsetTop + letters.offsetHeight - fs * 0.077 + H * 0.064;
    const w = Math.max(W / (2 * Math.min(head.x, 1 - head.x)), (H - from) / (1 - head.top) / head.shape);
    hero.style.setProperty('--shot-w', `${w.toFixed(1)}px`);
    hero.style.setProperty('--shot-x', `${(W / 2 - head.x * w).toFixed(1)}px`);
    hero.style.setProperty('--shot-y', `${(from - head.top * w * head.shape).toFixed(1)}px`);
  }

  // The intro letter covers the page on a first visit: wait until it starts to leave
  const uncovered = new Promise((done) => {
    const check = () => !root.classList.contains('intro-on');
    if (check()) { done(); return; }
    const seen = new MutationObserver(() => { if (check()) { seen.disconnect(); done(); } });
    seen.observe(root, { attributes: true, attributeFilter: ['class'] });
  });
  const portrait = () => face.decode().catch(() => {});
  Promise.all([usePhoto().catch(portrait), uncovered]).then(() => { placePhoto(); hero.classList.add('is-in'); update(); });
  document.fonts?.ready.then(placePhoto);

  // Scroll: the wordmark moves at 0.88x with the badge and script tag; the person moves further down than it, so they never meet
  let ticking = false;
  function update() {
    ticking = false;
    const h = hero.offsetHeight, y = reduce.matches ? 0 : Math.min(Math.max(scrollY, 0), h);
    const drift = y ? `0 ${(y * 0.12).toFixed(1)}px` : '';
    word.style.translate = drift;
    below.forEach((el) => { el.style.translate = drift; });
    layers.forEach((el) => {
      el.style.translate = y ? `0 ${(y * 0.2).toFixed(1)}px` : '';
      if (el === face) el.style.opacity = y ? (1 - (y / h) * 0.4).toFixed(3) : '';
    });
  }
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { placePhoto(); ask(); }, { passive: true });
  reduce.addEventListener?.('change', ask);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => hero.classList.toggle('is-off', !e.isIntersecting)).observe(hero);
})();
