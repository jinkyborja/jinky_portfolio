/* Garden interactions — homepage only. Decorative layer on top of script.js (which stays untouched).
   - Click/tap anywhere in the hero (or press the "plant a flower" button) to plant a flower.
   - Click a flower to boop it. Flowers lean and perk up near the cursor (fine pointers only).
   - Petal trail behind the cursor (fine pointers only), fireflies in dark mode.
   - prefers-reduced-motion: no trail, no fireflies, no seed drops or grow animations. */
(() => {
  'use strict';

  const hero = document.querySelector('[data-garden-hero]');
  if (!hero) return;

  const bed = hero.querySelector('[data-garden-bed]');
  const arch = hero.querySelector('[data-arch]');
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
  const MAX_PLANTED = 24;

  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const scaleFor = (el) => clamp(el.clientWidth / 1100, 0.62, 1);

  /* ---------- Plants ---------- */
  function createPlant(species, { x, h, s, z = 1, tilt = rand(-4, 4) }) {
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

  // Lean away from the cursor (sunflowers turn toward it — they follow the sun).
  function makeReactive(eventTarget, container) {
    let px = null;
    let py = null;
    let frame = 0;

    function update() {
      frame = 0;
      const box = container.getBoundingClientRect();
      container.querySelectorAll('.plant').forEach((plant) => {
        const s = parseFloat(plant.style.getPropertyValue('--s')) || 50;
        const dx = box.left + plant.offsetLeft + plant.offsetWidth / 2 - (px ?? -9999);
        const dy = box.top + plant.offsetTop + s / 2 - (py ?? -9999);
        const radius = 170;
        const distance = Math.hypot(dx, dy * 0.7);
        if (px === null || distance > radius) {
          plant.style.removeProperty('--lean');
          plant.style.removeProperty('--perk');
          plant.style.removeProperty('--turn');
          return;
        }
        const strength = 1 - distance / radius;
        const dir = Math.sign(dx) || 1;
        const sunflower = plant.dataset.species === 'sunflower';
        plant.style.setProperty('--lean', `${((sunflower ? -9 : 16) * dir * strength).toFixed(2)}deg`);
        plant.style.setProperty('--perk', (1 + 0.22 * strength).toFixed(3));
        plant.style.setProperty('--turn', `${((sunflower ? -24 : 10) * dir * strength).toFixed(1)}deg`);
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

  /* ---------- Petals (trail, bursts, showers) ---------- */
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

  function flyPetal(x, y, toX, toY, { colour = pick(PETAL_COLOURS), small = false, duration = 1000, spin = rand(-540, 540) } = {}) {
    const petal = document.createElement('span');
    petal.className = small ? 'garden-petal garden-petal--sm' : 'garden-petal';
    petal.style.setProperty('--pc', colour);
    getPetalLayer().appendChild(petal);
    const start = rand(0, 360);
    const animation = petal.animate([
      { transform: `translate(${x}px, ${y}px) rotate(${start}deg)`, opacity: 1 },
      { transform: `translate(${toX}px, ${toY}px) rotate(${start + spin}deg)`, opacity: 0 }
    ], { duration, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    animation.finished.catch(() => {}).finally(() => petal.remove());
    return animation;
  }

  function burst(plant) {
    if (!motionOK()) return;
    const head = plant.querySelector('.plant__head').getBoundingClientRect();
    const cx = head.left + head.width / 2;
    const cy = head.top + head.height / 2;
    const style = getComputedStyle(plant);
    const colours = [style.getPropertyValue('--c1').trim(), style.getPropertyValue('--c2').trim() || style.getPropertyValue('--c1').trim()];
    const count = 8;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.3, 0.3);
      const distance = rand(40, 95);
      flyPetal(cx, cy, cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance + 30, { colour: pick(colours), duration: rand(700, 1100) });
    }
  }

  function boop(plant) {
    if (!plant) return;
    plant.classList.remove('is-booped');
    void plant.offsetWidth; // restart the animation
    plant.classList.add('is-booped');
    window.setTimeout(() => plant.classList.remove('is-booped'), 900);
    burst(plant);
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
      flyPetal(x, y, x + rand(-60, 60), y + rand(180, 340), { duration: rand(1300, 2000), spin: rand(-360, 360) });
    }
  }

  /* ---------- Planting ---------- */
  let plantedCount = 0;
  let toastTimer = 0;
  const MILESTONES = {
    1: 'Your first flower! Keep planting 🌱',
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

  function groundLine() {
    const box = bed.getBoundingClientRect();
    return box.bottom - 34;
  }

  function dropSeed(clientX, clientY) {
    const heroBox = hero.getBoundingClientRect();
    const fall = groundLine() - clientY;
    const seed = document.createElement('span');
    seed.className = 'garden-seed';
    seed.setAttribute('aria-hidden', 'true');
    seed.style.left = `${clientX - heroBox.left}px`;
    seed.style.top = `${clientY - heroBox.top}px`;
    hero.appendChild(seed);
    const animation = seed.animate([
      { transform: 'translateY(0) rotate(0deg) scale(.6)' },
      { transform: `translateY(${fall}px) rotate(300deg) scale(1)` }
    ], { duration: clamp(fall * 1.3, 320, 800), easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' });
    return animation.finished.catch(() => {}).then(() => seed.remove());
  }

  function plantAt(clientX, clientY, { announce = false } = {}) {
    const box = bed.getBoundingClientRect();
    const x = clamp(((clientX - box.left) / box.width) * 100, 3, 97);
    const scale = scaleFor(bed);
    const species = pick(SPECIES);
    const plant = createPlant(species, { x, h: rand(55, 135) * scale, s: rand(42, 66) * scale, z: 3 });
    plant.classList.add('plant--planted', 'is-dormant');

    const finish = () => {
      bed.appendChild(plant);
      grow(plant);
      plantedCount += 1;
      if (motionOK()) {
        const groundY = groundLine();
        for (let i = 0; i < 5; i++) flyPetal(clientX, groundY, clientX + rand(-30, 30), groundY - rand(10, 30), { colour: '#C9A27A', small: true, duration: 500, spin: 90 });
      }
      const planted = bed.querySelectorAll('.plant--planted:not(.is-wilting)');
      if (planted.length > MAX_PLANTED) {
        const oldest = planted[0];
        if (motionOK()) {
          oldest.classList.add('is-wilting');
          window.setTimeout(() => oldest.remove(), 480);
        } else {
          oldest.remove();
        }
      }
      const milestone = MILESTONES[plantedCount];
      if (announce) say(milestone || `You planted a ${LABELS[species]} 🌷`);
      else if (milestone) say(milestone);
    };

    if (motionOK() && clientY < groundLine() - 12) dropSeed(clientX, clientY).then(finish);
    else finish();
  }

  /* ---------- Initial garden bed ---------- */
  const BED = [
    // [species, x%, stem height, head size, wide-screen only]
    ['tulip', 2.5, 92, 44, 0], ['lavender', 6.5, 120, 52, 1], ['daisy', 10.5, 66, 46, 0], ['sunflower', 16, 148, 72, 0],
    ['cosmos', 22, 96, 52, 1], ['poppy', 27, 70, 50, 0], ['sampaguita', 32, 52, 40, 1], ['peony', 37.5, 112, 62, 0],
    ['daisy', 43, 78, 42, 1], ['hibiscus', 48.5, 124, 58, 0], ['tulip', 54, 86, 44, 1], ['cherry', 59, 60, 44, 0],
    ['cosmos', 64.5, 104, 50, 1], ['sunflower', 70, 136, 64, 0], ['lavender', 75, 92, 48, 1], ['poppy', 80.5, 116, 54, 0],
    ['sampaguita', 85.5, 70, 42, 1], ['peony', 90.5, 98, 56, 0], ['daisy', 95.5, 74, 44, 0], ['tulip', 98.5, 112, 42, 1]
  ];

  function plantBed() {
    const scale = scaleFor(bed);
    const narrow = bed.clientWidth < 620;
    let order = 0;
    BED.forEach(([species, x, h, s, wideOnly]) => {
      if (narrow && wideOnly) return;
      const plant = createPlant(species, { x, h: h * scale, s: s * scale });
      plant.classList.add('is-dormant');
      bed.appendChild(plant);
      grow(plant, 0.25 + order * 0.06);
      order += 1;
    });
  }

  /* ---------- About: sprouts grow when scrolled into view ---------- */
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
    makeReactive(sproutRow, sproutRow);

    if (!motionOK() || !('IntersectionObserver' in window)) {
      sprouts.forEach((plant) => grow(plant));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      sprouts.forEach((plant, i) => grow(plant, i * 0.09));
    }, { threshold: 0.35 });
    observer.observe(sproutRow);
  }

  /* ---------- Fireflies (dark mode only via CSS) ---------- */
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
    addFireflies(heroFlies, 9, '%');
    hero.querySelector('.garden-hero__sky')?.appendChild(heroFlies);

    const pageFlies = document.createElement('div');
    pageFlies.className = 'firefly-layer';
    pageFlies.setAttribute('aria-hidden', 'true');
    addFireflies(pageFlies, 10, 'vw');
    document.body.prepend(pageFlies);
  }

  /* ---------- Cursor: hero parallax + petal trail ---------- */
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

    let lastX = -999;
    let lastY = -999;
    let alive = 0;
    document.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !fancyPointer()) return;
      if (alive >= 14 || Math.hypot(event.clientX - lastX, event.clientY - lastY) < 38) return;
      lastX = event.clientX;
      lastY = event.clientY;
      alive += 1;
      flyPetal(lastX, lastY, lastX + rand(-26, 26), lastY + rand(40, 85), { small: true, duration: rand(900, 1300), spin: rand(-240, 240) })
        .finished.catch(() => {}).finally(() => { alive -= 1; });
    }, { passive: true });
  }

  /* ---------- Events ---------- */
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const head = target.closest('.plant__head');
    if (head) {
      boop(head.closest('.plant'));
      return;
    }
    if (!hero.contains(target)) return;
    if (target.closest('a, button, input, select, textarea, summary, [role="button"]')) return;
    if (String(window.getSelection?.() || '').length) return;
    if (arch.contains(target)) {
      petalShower();
      return;
    }
    plantAt(event.clientX, event.clientY);
  });

  if (plantButton) {
    if (!window.matchMedia('(hover: hover)').matches && plantLabel) plantLabel.textContent = 'Tap anywhere to plant a flower';
    plantButton.addEventListener('click', () => {
      const box = bed.getBoundingClientRect();
      const x = rand(box.left + box.width * 0.04, box.right - box.width * 0.04);
      plantAt(x, box.top - rand(40, 120), { announce: true });
    });
  }

  plantBed();
  makeReactive(hero, bed);
  plantSprouts();
  setupFireflies();
  setupCursor();
})();
