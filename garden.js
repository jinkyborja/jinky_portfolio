/* Garden interactions — homepage only. A decorative layer on top of script.js (which stays untouched).
   Motion system: transforms + opacity only; spring = --ease-pop, soft = --ease-soft (see garden.css).
   prefers-reduced-motion: no intro, cursor, trail, critters, fireflies, parallax or grow animations.
   Touch: no cursor effects, but taps still sprout letters, boop flowers and plant. */
(() => {
  'use strict';

  const html = document.documentElement;
  const hero = document.querySelector('[data-garden-hero]');
  if (!hero) return;

  const bed = hero.querySelector('[data-garden-bed]');
  const arch = hero.querySelector('[data-arch]');
  const archBack = hero.querySelector('[data-arch-back]');
  const archFront = hero.querySelector('[data-arch-front]');
  const headline = hero.querySelector('[data-headline]');
  const statusEl = hero.querySelector('[data-garden-status]');
  const plantButton = hero.querySelector('[data-plant-button]');
  const plantLabel = hero.querySelector('[data-plant-label]');
  const sproutRow = document.querySelector('[data-sprouts]');

  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineMQ = window.matchMedia('(hover: hover) and (pointer: fine)');
  const motionOK = () => !reduceMQ.matches;
  const fancyPointer = () => fineMQ.matches && motionOK();

  const SPECIES = ['sunflower', 'daisy', 'tulip', 'cherry', 'lavender', 'peony', 'cosmos', 'poppy', 'hibiscus', 'sampaguita'];
  const LABELS = {
    sunflower: 'sunflower', daisy: 'daisy', tulip: 'tulip', cherry: 'cherry blossom', lavender: 'lavender sprig',
    peony: 'peony', cosmos: 'cosmos', poppy: 'poppy', hibiscus: 'hibiscus', sampaguita: 'sampaguita'
  };
  const PETAL_COLOURS = ['#F9C3D0', '#FAD0DC', '#FFFFFF', '#F7C948', '#E2B6F2', '#F38DA8'];
  const MAX_FREE = 30;

  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const scaleFor = (el) => clamp(el.clientWidth / 1100, 0.62, 1);
  const introDelay = () => (html.hasAttribute('data-intro') ? 1.85 : 0.1);

  /* ---------- Intro: seed → flower → page (once per session, skippable) ---------- */
  function setupIntro() {
    if (!html.hasAttribute('data-intro')) return;
    try { sessionStorage.setItem('garden-intro-seen', '1'); } catch (error) { /* storage blocked: intro may replay */ }
    const overlay = document.querySelector('[data-intro-overlay]');
    const skipButton = document.querySelector('[data-intro-skip]');
    let done = false;

    function finish() {
      if (done) return;
      done = true;
      html.removeAttribute('data-intro');
      html.classList.remove('is-skipping');
      document.removeEventListener('keydown', onKey, true);
    }
    function skip() {
      if (done) return;
      html.style.setProperty('--intro-delay', '0s');
      html.classList.add('is-skipping');
      window.setTimeout(finish, 260);
    }
    function onKey(event) {
      if (event.key === 'Tab' || event.key === 'Shift') return;
      skip();
    }
    overlay?.addEventListener('click', skip);
    skipButton?.addEventListener('click', skip);
    document.addEventListener('keydown', onKey, true);
    window.setTimeout(finish, 2350);
  }

  /* ---------- Plants ---------- */
  function createPlant(species, { x = 50, h, s, z = 1, tilt = rand(-4, 4) }) {
    const plant = document.createElement('span');
    plant.className = `plant sp-${species}`;
    plant.dataset.species = species;
    plant.style.cssText = [
      `--x:${x.toFixed(2)}%`, `--h:${h.toFixed(0)}px`, `--s:${s.toFixed(0)}px`, `--z:${z}`,
      `--tilt:${tilt.toFixed(1)}deg`, `--sway:${rand(4.2, 7).toFixed(2)}s`, `--delay:${(-rand(0, 7)).toFixed(2)}s`
    ].join(';');
    const bend = rand(-3.5, 3.5);
    const leafLeft = h > 80
      ? `<svg class="plant__leaf plant__leaf--l" style="--ly:${rand(0.42, 0.6).toFixed(2)}" viewBox="0 0 60 30"><use href="#leaf"/></svg>`
      : '';
    plant.innerHTML = `<span class="plant__lean">`
      + `<svg class="plant__stem" viewBox="0 0 20 100" preserveAspectRatio="none"><path d="M10 100C${(10 + bend).toFixed(1)} 66 ${(10 - bend).toFixed(1)} 33 10 0"/></svg>`
      + `<svg class="plant__leaf plant__leaf--r" style="--ly:${rand(0.16, 0.34).toFixed(2)}" viewBox="0 0 60 30"><use href="#leaf"/></svg>`
      + leafLeft
      + `<svg class="plant__head" viewBox="0 0 100 100"><use href="#fl-${species}"/></svg>`
      + `</span>`;
    return plant;
  }

  function grow(plant, delaySeconds = 0) {
    plant.classList.remove('is-dormant');
    if (!motionOK()) return;
    plant.style.setProperty('--gd', `${delaySeconds}s`);
    plant.classList.add('is-growing');
    window.setTimeout(() => plant.classList.remove('is-growing'), (delaySeconds + 1.2) * 1000);
  }

  // Flowers lean toward the pointer and perk up (sunflowers turn to face it — they follow the sun).
  function makeReactive(eventTarget, containers) {
    let px = null;
    let py = null;
    let frame = 0;

    function update() {
      frame = 0;
      containers.forEach((container) => {
        if (!container) return;
        const box = container.getBoundingClientRect();
        container.querySelectorAll('.plant').forEach((plant) => {
          const s = parseFloat(plant.style.getPropertyValue('--s')) || 50;
          const dx = box.left + plant.offsetLeft + plant.offsetWidth / 2 - (px ?? -9999);
          const dy = box.top + plant.offsetTop + s / 2 - (py ?? -9999);
          const radius = 190;
          const distance = Math.hypot(dx, dy * 0.7);
          if (px === null || distance > radius) {
            plant.style.removeProperty('--lean');
            plant.style.removeProperty('--perk');
            plant.style.removeProperty('--turn');
            return;
          }
          const strength = 1 - distance / radius;
          const toward = -(Math.sign(dx) || 1);
          const sunflower = plant.dataset.species === 'sunflower';
          plant.style.setProperty('--lean', `${((sunflower ? 18 : 12) * toward * strength).toFixed(2)}deg`);
          plant.style.setProperty('--perk', (1 + 0.22 * strength).toFixed(3));
          plant.style.setProperty('--turn', `${((sunflower ? 26 : 10) * toward * strength).toFixed(1)}deg`);
        });
      });
    }

    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    eventTarget.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !fancyPointer()) return;
      px = event.clientX;
      py = event.clientY;
      schedule();
    }, { passive: true });
    eventTarget.addEventListener('pointerleave', () => { px = null; py = null; schedule(); });
  }

  /* ---------- Petals ---------- */
  let petalLayer = null;
  function getPetalLayer() {
    if (!petalLayer) {
      petalLayer = document.createElement('div');
      petalLayer.className = 'petal-layer';
      petalLayer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(petalLayer);
    }
    return petalLayer;
  }

  function flyPetal(x, y, toX, toY, { colour = pick(PETAL_COLOURS), small = false, duration = 700, spin = rand(-540, 540) } = {}) {
    const petal = document.createElement('span');
    petal.className = small ? 'garden-petal garden-petal--sm' : 'garden-petal';
    petal.style.setProperty('--pc', colour);
    getPetalLayer().appendChild(petal);
    const start = rand(0, 360);
    const animation = petal.animate([
      { transform: `translate(${x}px, ${y}px) rotate(${start}deg)`, opacity: 1 },
      { transform: `translate(${toX}px, ${toY}px) rotate(${start + spin}deg)`, opacity: 0 }
    ], { duration, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
    animation.finished.catch(() => {}).finally(() => petal.remove());
    return animation;
  }

  function burstAt(cx, cy, colours = PETAL_COLOURS, count = 10, reach = [40, 95]) {
    if (!motionOK()) return;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.3, 0.3);
      const distance = rand(reach[0], reach[1]);
      flyPetal(cx, cy, cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance + 24, { colour: pick(colours), duration: rand(500, 700) });
    }
  }

  function boop(plant) {
    if (!plant) return;
    plant.classList.remove('is-booped');
    void plant.offsetWidth; // restart the animation
    plant.classList.add('is-booped');
    window.setTimeout(() => plant.classList.remove('is-booped'), 750);
    const head = plant.querySelector('.plant__head').getBoundingClientRect();
    const style = getComputedStyle(plant);
    const c1 = style.getPropertyValue('--c1').trim();
    const c2 = style.getPropertyValue('--c2').trim() || c1;
    burstAt(head.left + head.width / 2, head.top + head.height / 2, [c1, c2], 8);
  }

  function petalShower() {
    arch.classList.remove('is-happy');
    void arch.offsetWidth;
    arch.classList.add('is-happy');
    window.setTimeout(() => arch.classList.remove('is-happy'), 1800);
    if (!motionOK()) return;
    const box = arch.getBoundingClientRect();
    for (let i = 0; i < 16; i++) {
      const x = rand(box.left - 20, box.right + 20);
      const y = box.top + rand(-30, 40);
      flyPetal(x, y, x + rand(-60, 60), y + rand(180, 340), { duration: 700, spin: rand(-360, 360) });
    }
  }

  /* ---------- Headline: letters wiggle and sprout tiny flowers ---------- */
  function sproutLetter(ch) {
    if (!ch || ch.dataset.sprouting || !ch.textContent.trim()) return;
    ch.dataset.sprouting = '1';
    ch.classList.remove('is-wiggle', 'is-landed');
    void ch.offsetWidth;
    ch.classList.add('is-wiggle');
    const species = pick(SPECIES);
    ch.insertAdjacentHTML('beforeend', `<svg class="ch-sprout sp-${species}" viewBox="0 0 100 150" aria-hidden="true"><path class="ch-sprout__stem" d="M50 150C45 128 55 112 50 90"/><use href="#fl-${species}" width="100" height="100"/></svg>`);
    const sprout = ch.lastElementChild;
    window.setTimeout(() => {
      sprout.classList.add('is-leaving');
      window.setTimeout(() => {
        sprout.remove();
        ch.classList.remove('is-wiggle');
        delete ch.dataset.sprouting;
      }, 400);
    }, 1300);
  }

  if (headline) {
    headline.addEventListener('pointerover', (event) => {
      if (event.pointerType !== 'mouse') return;
      const ch = event.target instanceof Element ? event.target.closest('.hl__ch') : null;
      if (ch) sproutLetter(ch);
    });
  }

  /* ---------- Garden bed, arch garden, About sprouts ---------- */
  const BED = [
    // [species, x%, stem height, head size, wide-screen only]
    ['tulip', 2, 92, 44, 0], ['lavender', 5.5, 120, 52, 1], ['daisy', 9, 66, 46, 0], ['sunflower', 13.5, 150, 72, 0],
    ['cosmos', 18, 96, 52, 1], ['poppy', 22, 70, 50, 0], ['sampaguita', 26, 52, 40, 1], ['peony', 30.5, 112, 62, 0],
    ['daisy', 35, 78, 42, 1], ['hibiscus', 39.5, 124, 58, 0], ['tulip', 44, 86, 44, 1], ['cherry', 48, 60, 44, 0],
    ['cosmos', 52.5, 104, 50, 1], ['sunflower', 57, 136, 64, 0], ['lavender', 61, 92, 48, 1], ['poppy', 65.5, 116, 54, 0],
    ['sampaguita', 70, 70, 42, 1], ['peony', 74.5, 98, 56, 0], ['daisy', 79, 74, 44, 0], ['tulip', 83, 112, 42, 1],
    ['sunflower', 87.5, 140, 66, 0], ['cosmos', 92, 90, 48, 1], ['lavender', 96, 118, 50, 0], ['daisy', 99, 70, 40, 1]
  ];

  function plantBed() {
    const scale = scaleFor(bed);
    const narrow = bed.clientWidth < 700;
    let order = 0;
    BED.forEach(([species, x, h, s, wideOnly]) => {
      if (narrow && wideOnly) return;
      const plant = createPlant(species, { x, h: h * scale, s: s * scale });
      plant.classList.add('is-dormant');
      bed.appendChild(plant);
      grow(plant, introDelay() + 0.2 + order * 0.04);
      order += 1;
    });
  }

  // Tall flowers grow behind the arch and peek over it; short ones overlap the frame in front.
  function plantArchGarden() {
    const frame = arch.querySelector('.arch__frame');
    const height = frame.offsetHeight || 480;
    const scale = height / 500;
    // x is a % of the garden strip (the frame covers roughly 15–85% of it)
    const back = [
      ['lavender', 5, 0.42, 40], ['sunflower', 11, 0.8, 64], ['cosmos', 19, 1.0, 48], ['daisy', 29, 1.1, 42],
      ['hibiscus', 72, 1.06, 52], ['tulip', 81, 0.88, 44], ['sunflower', 89, 0.64, 60], ['lavender', 95, 0.4, 40]
    ];
    const front = [['daisy', 13, 0.12, 40], ['sampaguita', 21, 0.2, 34], ['poppy', 79, 0.1, 44], ['tulip', 87, 0.18, 38]];
    let order = 0;
    const add = (container, list) => list.forEach(([species, x, frac, s]) => {
      const plant = createPlant(species, { x, h: frac * height, s: s * scale, tilt: rand(-6, 6) });
      plant.classList.add('is-dormant');
      container.appendChild(plant);
      grow(plant, introDelay() + 0.35 + order * 0.07);
      order += 1;
    });
    add(archBack, back);
    add(archFront, front);
  }

  function plantSprouts() {
    if (!sproutRow) return;
    const species = ['tulip', 'daisy', 'sampaguita', 'cosmos', 'lavender', 'poppy', 'cherry', 'sunflower', 'peony', 'hibiscus', 'daisy', 'tulip', 'cosmos'];
    const count = sproutRow.clientWidth < 560 ? 7 : 13;
    const scale = scaleFor(sproutRow);
    const sprouts = [];
    for (let i = 0; i < count; i++) {
      const x = 4 + i * (92 / (count - 1)) + rand(-1.2, 1.2);
      const plant = createPlant(species[i % species.length], { x, h: rand(34, 80) * scale, s: rand(32, 46) * scale });
      plant.classList.add('is-dormant');
      sproutRow.appendChild(plant);
      sprouts.push(plant);
    }
    makeReactive(sproutRow, [sproutRow]);
    if (!motionOK() || !('IntersectionObserver' in window)) {
      sprouts.forEach((plant) => grow(plant));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      sprouts.forEach((plant, i) => grow(plant, i * 0.06));
    }, { threshold: 0.35 });
    observer.observe(sproutRow);
  }

  /* ---------- Plant anywhere: grows where you click, then fades. Max 30 at once. ---------- */
  const plantedLayer = document.createElement('div');
  plantedLayer.className = 'planted-layer';
  plantedLayer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(plantedLayer);
  const freePlants = [];
  let plantedCount = 0;
  let toastTimer = 0;
  const MILESTONES = {
    1: 'Your first flower! Plant as many as you like 🌱',
    10: '10 flowers. It’s a proper garden now 🌼',
    25: '25 blooms! The bees are on their way 🐝',
    50: '50 flowers. You might be a gardener 💐'
  };

  function say(message) {
    if (!statusEl || !message) return;
    statusEl.textContent = message;
    statusEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      statusEl.classList.remove('is-visible');
      window.setTimeout(() => { if (!statusEl.classList.contains('is-visible')) statusEl.textContent = ''; }, 400);
    }, 2600);
  }

  function fadeOut(plant) {
    const index = freePlants.indexOf(plant);
    if (index >= 0) freePlants.splice(index, 1);
    window.clearTimeout(plant.fadeTimer);
    plant.classList.add('is-fading');
    window.setTimeout(() => plant.remove(), motionOK() ? 720 : 0);
  }

  // Opening the resume menu clears any click-planted flower that would sit on top of its cards.
  const cvMenuEl = document.getElementById('cvMenu');
  if (cvMenuEl) {
    new MutationObserver(() => {
      if (!cvMenuEl.classList.contains('is-open')) return;
      const box = cvMenuEl.getBoundingClientRect();
      freePlants.slice().forEach((plant) => {
        const hit = [plant, ...plant.querySelectorAll('*')].some((el) => {
          const r = el.getBoundingClientRect();
          return r.width && r.left < box.right + 8 && r.right > box.left - 8 && r.top < box.bottom + 40 && r.bottom > box.top - 8;
        });
        if (hit) fadeOut(plant);
      });
    }).observe(cvMenuEl, { attributes: true, attributeFilter: ['class'] });
  }

  function plantFree(pageX, pageY, { announce = false } = {}) {
    const species = pick(SPECIES);
    const plant = createPlant(species, { h: rand(40, 100), s: rand(38, 58), z: 1 });
    plant.classList.add('plant--free', 'is-dormant');
    plant.style.setProperty('--px', `${pageX}px`);
    plant.style.setProperty('--py', `${pageY}px`);
    plant.insertAdjacentHTML('afterbegin', '<span class="plant__soil"></span>');
    plantedLayer.appendChild(plant);
    grow(plant);
    freePlants.push(plant);
    if (freePlants.length > MAX_FREE) fadeOut(freePlants[0]);
    plant.fadeTimer = window.setTimeout(() => fadeOut(plant), rand(7000, 9500));

    plantedCount += 1;
    if (motionOK()) {
      const x = pageX - window.scrollX;
      const y = pageY - window.scrollY;
      for (let i = 0; i < 5; i++) flyPetal(x, y, x + rand(-28, 28), y - rand(8, 26), { colour: '#C9A27A', small: true, duration: 450, spin: 90 });
    }
    const milestone = MILESTONES[plantedCount];
    if (announce) say(milestone || `You planted a ${LABELS[species]} 🌷`);
    else if (milestone) say(milestone);
  }

  // "Empty space" = anything that is not content or a control.
  const NO_PLANT = [
    'a', 'button', 'input', 'textarea', 'select', 'label', 'summary', '[role="button"]', '[tabindex]',
    'p', 'li', 'h1', 'h2', 'h3', 'h4', 'img', 'figure', '.gallery-viewport', '.analytics-consent', '.lightbox',
    '.topbar', '.hero__packet', '.about-facts', '.cv-menu', '.garden-intro', '.garden-intro__skip'
  ].join(',');

  /* ---------- Fireflies (fade in with dark mode) ---------- */
  function addFireflies(container, count, unit) {
    for (let i = 0; i < count; i++) {
      const fly = document.createElement('span');
      fly.className = 'firefly';
      fly.style.cssText = [
        `--x:${rand(2, 96).toFixed(1)}${unit}`, `--y:${rand(4, 92).toFixed(1)}${unit === '%' ? '%' : 'vh'}`,
        `--d:${rand(7, 14).toFixed(1)}s`, `--b:${rand(2.6, 5).toFixed(1)}s`, `--bd:${(-rand(0, 5)).toFixed(1)}s`,
        `--fx:${rand(-70, 70).toFixed(0)}px`, `--fy:${rand(-60, 40).toFixed(0)}px`
      ].join(';');
      container.appendChild(fly);
    }
  }

  function setupFireflies() {
    if (!motionOK()) return;
    const heroFlies = document.createElement('div');
    heroFlies.className = 'garden-hero__fireflies';
    heroFlies.setAttribute('aria-hidden', 'true');
    addFireflies(heroFlies, 10, '%');
    hero.querySelector('.garden-hero__sky')?.appendChild(heroFlies);
    const pageFlies = document.createElement('div');
    pageFlies.className = 'firefly-layer';
    pageFlies.setAttribute('aria-hidden', 'true');
    addFireflies(pageFlies, 10, 'vw');
    document.body.prepend(pageFlies);
  }

  /* ---------- Cursor: flower cursor, petal trail, hero parallax ---------- */
  function setupCursor() {
    hero.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !fancyPointer()) return;
      const box = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
      hero.style.setProperty('--my', (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--mx', '0');
      hero.style.setProperty('--my', '0');
    });

    if (!fineMQ.matches) return;

    // Custom flower cursor (the hotspot dot sits exactly on the pointer)
    const cursor = document.createElement('div');
    cursor.className = 'flower-cursor is-hidden';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<svg class="flower-cursor__bloom sp-cherry" viewBox="0 0 100 100"><use href="#fl-cherry"/></svg><span class="flower-cursor__dot"></span>';
    html.appendChild(cursor);
    const syncCursorMode = () => html.classList.toggle('has-flower-cursor', fancyPointer());
    syncCursorMode();
    reduceMQ.addEventListener?.('change', syncCursorMode);

    let cx = 0;
    let cy = 0;
    let frame = 0;
    const INTERACTIVE = 'a, button, [role="button"], summary, label, select, .plant__head, .hl__ch, [data-arch]';
    const NATIVE = '.gallery-viewport, input, textarea, .lightbox';
    document.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !fancyPointer()) return;
      cx = event.clientX;
      cy = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      cursor.classList.toggle('is-link', !!target?.closest(INTERACTIVE));
      cursor.classList.toggle('is-hidden', !!target?.closest(NATIVE));
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; });
    }, { passive: true });
    document.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    document.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
    document.documentElement.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));

    // Petal trail
    let lastX = -999;
    let lastY = -999;
    let alive = 0;
    document.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !fancyPointer()) return;
      if (alive >= 10 || Math.hypot(event.clientX - lastX, event.clientY - lastY) < 46) return;
      lastX = event.clientX;
      lastY = event.clientY;
      alive += 1;
      flyPetal(lastX, lastY, lastX + rand(-24, 24), lastY + rand(36, 70), { small: true, duration: 700, spin: rand(-240, 240) })
        .finished.catch(() => {}).finally(() => { alive -= 1; });
    }, { passive: true });
  }

  /* ---------- Portrait: small 3D tilt toward the cursor (the flowers lean via makeReactive) ---------- */
  function setupArchTilt() {
    let frame = 0;
    let rx = 0;
    let ry = 0;
    const apply = () => { frame = 0; arch.style.setProperty('--rx', rx.toFixed(3)); arch.style.setProperty('--ry', ry.toFixed(3)); };
    arch.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !fancyPointer()) return;
      const box = arch.getBoundingClientRect();
      rx = clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1, 1);
      ry = clamp(((event.clientY - box.top) / box.height) * 2 - 1, -1, 1);
      if (!frame) frame = requestAnimationFrame(apply);
    }, { passive: true });
    arch.addEventListener('pointerleave', () => { rx = 0; ry = 0; if (!frame) frame = requestAnimationFrame(apply); });
  }

  /* ---------- Skills bouquet: each flower opens to show its skills ---------- */
  function setupBouquet() {
    const bouquet = document.querySelector('[data-bouquet]');
    if (!bouquet) return;
    const groups = [...bouquet.querySelectorAll('[data-bq-group]')];
    groups.forEach((group) => group.querySelectorAll('.sk').forEach((pill, k) => pill.style.setProperty('--k', k)));

    const setOpen = (group, open) => {
      group.classList.toggle('is-closed', !open);
      group.querySelector('.bq__head').setAttribute('aria-expanded', String(open));
    };
    const shake = () => {
      if (!motionOK()) return;
      bouquet.classList.remove('is-shaking');
      void bouquet.offsetWidth;
      bouquet.classList.add('is-shaking');
    };
    const burstFrom = (group) => {
      if (!motionOK()) return;
      const box = group.querySelector('.bq__bloom').getBoundingClientRect();
      const style = getComputedStyle(group);
      const colours = [style.getPropertyValue('--c1').trim(), style.getPropertyValue('--c2').trim() || style.getPropertyValue('--c1').trim(), '#FFFFFF'];
      burstAt(box.left + box.width / 2, box.top + box.height / 2, colours, 10, [40, 90]);
    };

    groups.forEach((group) => {
      group.querySelector('.bq__head').addEventListener('click', () => {
        const opening = group.classList.contains('is-closed');
        setOpen(group, opening);
        if (opening) burstFrom(group);
        shake();
      });
    });

    // The bouquet arrives as buds, then blooms one flower after another when it scrolls into view.
    if (motionOK() && 'IntersectionObserver' in window) {
      groups.forEach((group) => setOpen(group, false));
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        groups.forEach((group, i) => window.setTimeout(() => setOpen(group, true), 150 + i * 260));
      }, { threshold: 0.25 });
      observer.observe(bouquet);
    }
  }

  /* ---------- Contact: a moonlit flower row, fireflies, a bouquet from the Email button, an Easter egg ---------- */
  const night = document.querySelector('[data-night]');
  const nightFlowers = night?.querySelector('[data-night-flowers]');
  const NIGHT_ROW = [
    // [species, x%, stem height, head size, wide-screen only, easter egg]
    ['sunflower', 3, 120, 60, 0], ['lavender', 7.5, 84, 44, 1], ['tulip', 11.5, 60, 42, 0], ['cosmos', 16, 104, 50, 1],
    ['daisy', 20.5, 70, 44, 0], ['sunflower', 25.5, 140, 64, 1], ['tulip', 30, 88, 44, 0], ['lavender', 34.5, 110, 46, 1],
    ['cosmos', 39, 66, 46, 0], ['daisy', 43.5, 100, 46, 1], ['sunflower', 48.5, 128, 62, 0], ['tulip', 53, 74, 42, 1],
    ['lavender', 57, 96, 46, 0], ['sampaguita', 61.5, 62, 44, 0, 1], ['cosmos', 66, 118, 52, 1], ['daisy', 70.5, 80, 44, 0],
    ['tulip', 75, 108, 44, 1], ['sunflower', 79.5, 92, 58, 0], ['lavender', 84, 124, 48, 1], ['daisy', 88.5, 66, 42, 0],
    ['cosmos', 93, 98, 50, 1], ['tulip', 97, 78, 42, 0]
  ];

  function setupNight() {
    if (!night || !nightFlowers) return;
    const narrow = nightFlowers.clientWidth < 700;
    const scale = narrow ? 0.7 : scaleFor(nightFlowers);
    const plants = [];
    NIGHT_ROW.forEach(([species, x, h, s, wideOnly, egg]) => {
      if (narrow && wideOnly) return;
      const plant = createPlant(species, { x, h: h * scale, s: s * scale, tilt: rand(-5, 5) });
      if (egg) plant.dataset.egg = '1';
      plant.classList.add('is-dormant');
      nightFlowers.appendChild(plant);
      plants.push(plant);
    });
    const growAll = () => plants.forEach((plant, i) => grow(plant, 0.05 + i * 0.05));
    if (motionOK() && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        growAll();
      }, { threshold: 0.2 });
      observer.observe(nightFlowers);
    } else {
      growAll();
    }

    const flies = night.querySelector('[data-night-fireflies]');
    if (flies && motionOK()) addFireflies(flies, 16, '%');

    // Hovering Email bursts a little bouquet out of the button (petals + tiny flowers that fly out and fade)
    const email = night.querySelector('[data-bouquet-burst]');
    let lastBurst = 0;
    email?.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse' || !motionOK() || performance.now() - lastBurst < 1100) return;
      lastBurst = performance.now();
      bouquetBurst(email);
    });
  }

  const BURST_SPECIES = ['tulip', 'daisy', 'cherry', 'sunflower', 'cosmos', 'sampaguita', 'peony'];
  function bouquetBurst(el) {
    const box = el.getBoundingClientRect();
    const cx = box.left + box.width * 0.5;
    const cy = box.top + box.height * 0.4;
    const layer = getPetalLayer();
    for (let i = 0; i < 8; i++) {
      const angle = (-165 + (150 / 7) * i + rand(-8, 8)) * (Math.PI / 180);
      const dist = rand(80, 150);
      const tx = cx + Math.cos(angle) * dist * 1.25;
      const ty = cy + Math.sin(angle) * dist;
      if (i % 2) {
        flyPetal(cx, cy, tx, ty, { duration: rand(800, 1100) });
        continue;
      }
      const species = pick(BURST_SPECIES);
      const size = rand(22, 34);
      const bloom = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      bloom.setAttribute('viewBox', '0 0 100 100');
      bloom.setAttribute('class', `burst-bloom sp-${species}`);
      bloom.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px`;
      bloom.innerHTML = `<use href="#fl-${species}"/>`;
      layer.appendChild(bloom);
      const spin = rand(-200, 200);
      bloom.animate([
        { transform: `translate(${cx}px, ${cy}px) scale(.2) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${(cx + tx) / 2}px, ${(cy + ty) / 2 - 20}px) scale(1.1) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${tx}px, ${ty + 30}px) scale(.8) rotate(${spin}deg)`, opacity: 0 }
      ], { duration: rand(950, 1250), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).finished.catch(() => {}).finally(() => bloom.remove());
    }
  }

  // Easter egg: the glowing sampaguita (the national flower) says hello
  let mabuhayTimer = 0;
  function mabuhay(plant) {
    const bubble = night?.querySelector('[data-mabuhay]');
    if (!bubble) return;
    const garden = bubble.parentElement.getBoundingClientRect();
    const head = plant.querySelector('.plant__head').getBoundingClientRect();
    bubble.style.setProperty('--egg-x', `${(head.left + head.width * 0.6 - garden.left).toFixed(0)}px`);
    bubble.style.setProperty('--egg-y', `${(garden.bottom - head.top + 6).toFixed(0)}px`);
    bubble.classList.remove('is-on');
    void bubble.offsetWidth;
    bubble.classList.add('is-on');
    window.clearTimeout(mabuhayTimer);
    mabuhayTimer = window.setTimeout(() => bubble.classList.remove('is-on'), 2600);
  }

  /* ---------- Scroll: sky parallax + flowers sway with scroll velocity ---------- */
  function setupScroll(swayZones) {
    hero.querySelectorAll('[data-speed]').forEach((el) => el.style.setProperty('--speed', el.dataset.speed));
    if (!motionOK()) return;
    let heroVisible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; }).observe(hero);
    }
    let lastY = window.scrollY;
    let velocity = 0;
    let frame = 0;
    function tick() {
      frame = 0;
      const y = window.scrollY;
      velocity = velocity * 0.82 + clamp((y - lastY) / 30, -1, 1) * 0.18;
      lastY = y;
      if (heroVisible) hero.style.setProperty('--sy', y.toFixed(0));
      const settled = Math.abs(velocity) < 0.01;
      swayZones.forEach((zone) => zone?.style.setProperty('--sv', settled ? '0' : velocity.toFixed(3)));
      if (!settled) frame = requestAnimationFrame(tick);
    }
    window.addEventListener('scroll', () => { if (!frame && motionOK()) frame = requestAnimationFrame(tick); }, { passive: true });
  }

  /* ---------- Critters: a butterfly that lands on the headline, a bee that buzzes about ---------- */
  const BUTTERFLY = '<svg viewBox="0 0 38 32"><g class="critter__wing critter__wing--l"><path class="critter__ln" fill="#F38DA8" d="M19 15C14 2 2 0 3 10C4 16 12 17 19 16Z"/><path class="critter__ln" fill="#F9C3D0" d="M19 17C12 18 6 26 10 29C14 31 18 24 19 18Z"/><circle cx="9" cy="8" r="1.8" fill="#FFF6E4"/></g><g class="critter__wing critter__wing--r"><path class="critter__ln" fill="#F38DA8" d="M19 15C24 2 36 0 35 10C34 16 26 17 19 16Z"/><path class="critter__ln" fill="#F9C3D0" d="M19 17C26 18 32 26 28 29C24 31 20 24 19 18Z"/><circle cx="29" cy="8" r="1.8" fill="#FFF6E4"/></g><path class="critter__ln" fill="none" stroke-width="2.6" d="M19 9V27"/><path class="critter__ln" fill="none" d="M19 10C17 5 15 4 13 3M19 10C21 5 23 4 25 3"/></svg>';
  const BEE = '<svg viewBox="0 0 26 22"><ellipse class="critter__wing critter__ln" cx="10" cy="6" rx="4.5" ry="5.5" fill="rgba(255,255,255,.85)"/><ellipse class="critter__wing critter__ln" cx="16" cy="6" rx="4.5" ry="5.5" fill="rgba(255,255,255,.85)"/><ellipse class="critter__ln" cx="13" cy="14" rx="9" ry="6.5" fill="#F7C948"/><path d="M10 8.2V19.8M14.5 7.8V20.2" stroke="#3B2A3F" stroke-width="2.4"/><circle cx="21.5" cy="13" r="3" fill="#3B2A3F"/></svg>';

  function setupCritters() {
    if (!motionOK()) return;
    const make = (kind, svg) => {
      const el = document.createElement('div');
      el.className = `critter critter--${kind}`;
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = svg;
      hero.appendChild(el);
      return el;
    };
    let width = hero.clientWidth;
    let height = hero.clientHeight;
    if ('ResizeObserver' in window) new ResizeObserver(() => { width = hero.clientWidth; height = hero.clientHeight; }).observe(hero);

    const critters = [
      { el: make('butterfly', BUTTERFLY), x: width * 0.55, y: height * 0.2, vx: 0, vy: 0, speed: 0.11, tx: 0, ty: 0, mode: 'wander', w: 38, h: 32, nextLand: performance.now() + rand(5000, 8000) },
      { el: make('bee', BEE), x: width * 0.3, y: height * 0.75, vx: 0, vy: 0, speed: 0.17, tx: 0, ty: 0, mode: 'wander', w: 26, h: 22 }
    ];
    const newTarget = (c, bee) => {
      c.tx = rand(width * 0.05, width * 0.95);
      c.ty = bee ? rand(height * 0.55, height * 0.9) : rand(height * 0.08, height * 0.7);
    };
    critters.forEach((c, i) => newTarget(c, i === 1));

    let running = false;
    let last = 0;
    let landedLetter = null;

    function step(now) {
      if (!running) return;
      const dt = Math.min(40, last ? now - last : 16);
      last = now;
      critters.forEach((c, i) => {
        const bee = i === 1;
        if (!bee && c.mode === 'wander' && now > c.nextLand && headline) {
          const letters = [...headline.querySelectorAll('.hl__ch')].filter((ch) => ch.textContent.trim());
          landedLetter = pick(letters);
          const r = landedLetter.getBoundingClientRect();
          const hb = hero.getBoundingClientRect();
          c.tx = r.left - hb.left + r.width / 2;
          c.ty = r.top - hb.top + r.height * 0.12 - c.h / 2;
          c.mode = 'landing';
        }
        if (c.mode === 'landed') return;
        const dx = c.tx - c.x;
        const dy = c.ty - c.y;
        const dist = Math.hypot(dx, dy);
        if (c.mode === 'landing' && dist < 3) {
          c.mode = 'landed';
          c.vx = 0;
          c.vy = 0;
          c.el.classList.add('is-landed');
          landedLetter?.classList.remove('is-wiggle', 'is-landed');
          void landedLetter?.offsetWidth;
          landedLetter?.classList.add('is-landed');
          window.setTimeout(() => {
            c.mode = 'wander';
            c.el.classList.remove('is-landed');
            landedLetter?.classList.remove('is-landed');
            c.nextLand = performance.now() + rand(9000, 15000);
            newTarget(c, false);
          }, 2600);
          return;
        }
        if (c.mode === 'wander' && dist < 30) newTarget(c, bee);
        const speed = c.speed * (c.mode === 'landing' ? clamp(dist / 80, 0.25, 1) : 1);
        const wobble = bee ? Math.sin(now / 90 + i) * 0.06 : Math.sin(now / 260) * 0.04;
        c.vx += ((dx / (dist || 1)) * speed - c.vx) * 0.04;
        c.vy += ((dy / (dist || 1)) * speed - c.vy) * 0.04 + wobble * 0.1;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        const tilt = clamp(c.vx * (bee ? 140 : 90), -28, 28);
        const bob = bee ? 0 : Math.sin(now / 180) * 3;
        c.el.style.transform = `translate3d(${(c.x - c.w / 2).toFixed(1)}px, ${(c.y - c.h / 2 + bob).toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)${bee && c.vx < 0 ? ' scaleX(-1)' : ''}`;
      });
      requestAnimationFrame(step);
    }

    const start = () => { if (!running && motionOK()) { running = true; last = 0; requestAnimationFrame(step); } };
    const stop = () => { running = false; };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => (entry.isIntersecting && !document.hidden ? start() : stop())).observe(hero);
    } else {
      start();
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  }

  /* ---------- Theme toggle: sun ⇄ moon (script.js still handles the click and the saved key) ---------- */
  function setupThemeOrb() {
    const toggle = document.getElementById('themeToggle');
    if (!toggle || toggle.querySelector('.tt-orb')) return;
    toggle.insertAdjacentHTML('afterbegin', '<span class="tt-orb" aria-hidden="true">'
      + '<svg class="tt-moon" viewBox="0 0 24 24"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1Z"/></svg>'
      + '<svg class="tt-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.6"/><path d="M12 2.2v2.6M12 19.2v2.6M2.2 12h2.6M19.2 12h2.6M5 5l1.8 1.8M17.2 17.2 19 19M5 19l1.8-1.8M17.2 6.8 19 5"/></svg>'
      + '</span>');
  }

  /* ---------- One click handler for the whole garden ---------- */
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element) || target.closest('.garden-intro')) return;

    const burstButton = target.closest('[data-burst], .btn--primary, .project__link--primary, .contact-action--primary');
    if (burstButton) {
      const box = burstButton.getBoundingClientRect();
      const keyboard = event.detail === 0;
      burstAt(keyboard ? box.left + box.width / 2 : event.clientX, keyboard ? box.top + box.height / 2 : event.clientY, PETAL_COLOURS, 12, [36, 80]);
      return;
    }
    const head = target.closest('.plant__head');
    if (head) {
      const plant = head.closest('.plant');
      boop(plant);
      if (plant?.dataset.egg) mabuhay(plant);
      return;
    }
    const letter = target.closest('.hl__ch');
    if (letter) { sproutLetter(letter); return; }
    if (arch.contains(target)) { petalShower(); return; }
    if (target.closest(NO_PLANT)) return;
    if (String(window.getSelection?.() || '').length) return;
    plantFree(event.pageX, event.pageY);
  });

  if (plantButton) {
    if (!window.matchMedia('(hover: hover)').matches && plantLabel) plantLabel.textContent = 'Tap any empty spot to plant a flower';
    plantButton.addEventListener('click', () => {
      const box = bed.getBoundingClientRect();
      plantFree(window.scrollX + rand(box.left + box.width * 0.05, box.right - box.width * 0.05), window.scrollY + box.bottom - rand(20, 40), { announce: true });
    });
  }

  /* ---------- Go ---------- */
  setupIntro();
  setupThemeOrb();
  plantBed();
  plantArchGarden();
  makeReactive(hero, [bed, archBack, archFront]);
  makeReactive(document, [plantedLayer]);
  if (night) makeReactive(night, [nightFlowers]);
  plantSprouts();
  setupFireflies();
  setupCursor();
  setupArchTilt();
  setupBouquet();
  setupNight();
  setupScroll([bed, archBack, archFront, sproutRow, plantedLayer, nightFlowers]);
  setupCritters();
})();
