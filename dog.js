/* Pixel dog in the footer. Change the variant here. */
(() => {
  const DOG = {
    coat: 'golden-retriever',
    pose: 'walk',      // starting state: 'walk' | 'sit' | 'sleep'
    pixelSize: 88,     // rendered size in CSS px (a 22 x 22 grid scaled up)
    walkSpeed: 1.00,   // multiplier on ~60 px/s
    wander: true,
    followPointer: true,
    reactions: true
  };
  const COATS = {
    'golden-retriever': { G: '#D99A3B', D: '#A8691F', C: '#F3D9A4', F: '#D8B47A', K: '#24160C', P: '#F07A93', R: '#B0365F', Y: '#FFD166', W: '#F7C3D6', O: '#4A2C14' }
  };

  const yard = document.querySelector('[data-dog-yard]');
  if (!yard) return;
  const strip = yard.querySelector('[data-dog-strip]');
  const dogEl = yard.querySelector('[data-dog]');
  const btn = dogEl.querySelector('.dog__btn');
  const flip = dogEl.querySelector('.dog__flip');
  const bob = dogEl.querySelector('.dog__bob');
  const sheet = dogEl.querySelector('.dog__sheet');
  const shadow = dogEl.querySelector('.dog__shadow');
  const fx = dogEl.querySelector('.dog__fx');
  const bubble = dogEl.querySelector('[data-dog-bubble]');

  /* ---------- Sprite sheet: drawn on a 22 x 22 grid, exported as a PNG data URI ---------- */
  const N = 22;
  const pal = COATS[DOG.coat] || COATS['golden-retriever'];
  const draw = (fn) => {
    const g = [];
    const r = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < N && j >= 0 && j < N) g[j * N + i] = c; };
    const p = (s, c, dx = 0, dy = 0) => s.split(' ').forEach((q) => { const [a, b] = q.split(','); r(+a + dx, +b + dy, 1, 1, c); });
    fn(r, p);
    const out = g.slice();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (g[j * N + i]) continue;
      if ((i > 0 && g[j * N + i - 1]) || (i < N - 1 && g[j * N + i + 1]) || (j > 0 && g[(j - 1) * N + i]) || (j < N - 1 && g[(j + 1) * N + i])) out[j * N + i] = 'O';
    }
    return out;
  };
  const flower = (p, x, y) => { p(`${x - 1},${y} ${x + 1},${y} ${x},${y + 1}`, 'W'); p(`${x},${y}`, 'Y'); };
  const head = (r, dx, dy, shut, tongue) => {
    r(15 + dx, 4 + dy, 3, 1, 'G'); r(14 + dx, 5 + dy, 5, 4, 'G');
    r(19 + dx, 6 + dy, 1, 1, 'G'); r(19 + dx, 7 + dy, 2, 1, 'C'); r(18 + dx, 8 + dy, 3, 1, 'C');
    r(20 + dx, 6 + dy, 1, 1, 'K');
    if (shut) r(16 + dx, 6 + dy, 2, 1, 'K'); else r(17 + dx, 5 + dy, 1, 2, 'K');
    r(14 + dx, 5 + dy, 2, 4, 'D');
    if (tongue) r(19 + dx, 9 + dy, 1, 2, 'P');
  };
  const TAIL = {
    up: ['4,11 3,10 2,9 2,8 1,7', '4,10 3,9 3,8 2,7'],
    hi: ['3,10 3,9 3,8 2,7 2,6', '4,10 4,9 4,8 3,7 3,6'],
    low: ['4,12 3,12 2,12 1,13', '4,11 3,11 2,11 1,12']
  };
  const stand = (o = {}) => draw((r, p) => {
    const dy = o.dy || 0, L = o.legs || [[0, 0], [0, 0], [0, 0], [0, 0]], yb = 15 + dy;
    const leg = (x, [dx, lift], c) => { r(x, yb, 2, 2, c); r(x + dx, yb + 2, 2, 19 - lift - yb, c); };
    leg(8, L[1], 'F'); leg(14, L[3], 'F');
    const t = TAIL[o.tail || 'up']; p(t[0], 'D', 0, dy); p(t[1], 'G', 0, dy);
    r(6, 10 + dy, 8, 1, 'G'); r(5, 11 + dy, 10, 4, 'G'); r(7, 14 + dy, 6, 1, 'C');
    r(13, (o.hy ? 9 : 7) + dy, 3, 4, 'G');
    if (!o.hy) { r(15, 9 + dy, 2, 5, 'C'); r(13, 9 + dy, 4, 1, 'R'); flower(p, 15, 10 + dy); }
    leg(5, L[0], 'C'); leg(12, L[2], 'C');
    head(r, 0, (o.hy || 0) + dy, o.shut, o.tongue);
  });
  const sit = (flick, shut, tongue) => draw((r, p) => {
    r(15, 14, 2, 7, 'F');
    if (flick) { p('4,20 3,19 2,18 1,17', 'D'); p('4,19 3,18 2,17', 'G'); } else { p('4,20 3,20 2,20 1,20', 'D'); p('4,19 3,19 2,19', 'G'); }
    r(6, 13, 4, 1, 'G'); r(5, 14, 6, 5, 'G'); r(9, 10, 4, 1, 'G'); r(8, 11, 6, 4, 'G');
    r(11, 14, 2, 5, 'C'); r(9, 19, 4, 2, 'C');
    r(12, 7, 3, 4, 'G'); r(14, 9, 2, 5, 'C'); r(12, 8, 4, 1, 'R'); flower(p, 14, 9);
    r(13, 14, 2, 7, 'C');
    head(r, -1, -1, shut, tongue);
  });
  const sleep = (breath) => draw((r, p) => {
    p('3,20 2,20 1,19 1,18', 'D'); p('3,19 2,19 2,18', 'G');
    if (breath) r(6, 14, 6, 1, 'G');
    r(5, 15, 9, 1, 'G'); r(4, 16, 11, 4, 'G'); r(5, 20, 9, 1, 'C');
    r(15, 19, 5, 2, 'C'); r(12, 15, 1, 4, 'R'); p('12,17', 'Y');
    r(14, 14, 4, 1, 'G'); r(13, 15, 5, 4, 'G');
    r(18, 16, 1, 1, 'G'); r(18, 17, 2, 2, 'C'); r(19, 16, 1, 1, 'K');
    r(15, 16, 2, 1, 'K'); r(13, 15, 2, 4, 'D');
  });
  const W0 = [[-1, 0], [1, 0], [1, 0], [-1, 0]], W2 = [[1, 0], [-1, 0], [-1, 0], [1, 0]];
  const frames = [
    stand({ legs: W0 }), stand({ legs: [[0, 1], [0, 0], [0, 0], [0, 1]] }),
    stand({ legs: W2, tail: 'hi' }), stand({ legs: [[0, 0], [0, 1], [0, 1], [0, 0]], tail: 'hi' }),
    sit(false), sit(true),
    stand({ tail: 'hi', tongue: 1 }), stand({ tail: 'low', tongue: 1 }),
    stand({ dy: 2, legs: [[0, 0], [0, 0], [0, 0], [0, 0]] }),
    stand({ legs: [[-2, 1], [-2, 1], [2, 2], [2, 2]], tail: 'hi', shut: 1, tongue: 1 }),
    stand({ legs: [[0, 2], [0, 2], [0, 2], [0, 2]], tongue: 1 }),
    sleep(false), sleep(true),
    stand({ hy: 7, tail: 'hi' }), stand({ hy: 8, tail: 'up' }),
    stand({ tail: 'hi', shut: 1, tongue: 1 }), stand({ tail: 'low', shut: 1, tongue: 1 })
  ];
  const FR = { walk: [0, 1, 2, 3], sit: [4, 5], wag: [6, 7], jump: [8, 9, 10], sleep: [11, 12], sniff: [13, 14], pet: [15, 16] };
  const cv = document.createElement('canvas');
  cv.width = N * frames.length; cv.height = N;
  const cx = cv.getContext('2d');
  frames.forEach((g, f) => g.forEach((k, i) => { if (k) { cx.fillStyle = pal[k]; cx.fillRect(f * N + (i % N), (i / N) | 0, 1, 1); } }));
  const S = DOG.pixelSize;
  yard.style.setProperty('--dog', S + 'px');
  sheet.style.width = S * frames.length + 'px';
  sheet.src = cv.toDataURL('image/png');

  /* ---------- State ---------- */
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  const SAYS = ['Woof!', 'Arf!', 'Hi Jinky!'];
  const speed = 60 * DOG.walkSpeed;
  let W = 0, x = 0, dir = 1, state = 'walk', pauseAnim = 'sit', until = 0, nextPause = 0;
  let pointerX = null, tapX = null, moving = false, lastAct = performance.now();
  let clicks = [], jumpT0 = 0, spin = false, petEnd = 0, lastHeart = 0, lastZ = 0;
  let raf = 0, prev = 0, clock = 0, onScreen = false, lastSaid = '', sayTimer = 0;
  const now = () => performance.now();
  const lo = () => 6, hi = () => Math.max(6, W - S - 6);
  const go = (s, ms = 0, anim) => { state = s; until = now() + ms; if (anim) pauseAnim = anim; };

  const measure = () => { W = strip.clientWidth; x = Math.min(Math.max(x, lo()), hi()); if (!raf) render(rm.matches ? FR.sit[0] : null); };
  const setT = (el, v) => { if (el._t !== v) { el._t = v; el.style.transform = v; } };
  let shownFrame = 0;
  function render(f, jy = 0, rot = 0) {
    if (f != null) shownFrame = f;
    setT(dogEl, `translate3d(${Math.round(x)}px,0,0)`);
    setT(flip, `scaleX(${dir})`);
    setT(bob, `translate3d(0,${Math.round(jy)}px,0) rotate(${Math.round(rot)}deg)`);
    setT(sheet, `translate3d(${-shownFrame * S}px,0,0)`);
    setT(shadow, `translateX(-50%) scale(${(1 + jy / 70).toFixed(2)})`);
  }

  function say(text) {
    clearTimeout(sayTimer);
    bubble.classList.toggle('is-left', x + S / 2 > W / 2);
    bubble.textContent = text;
    bubble.classList.remove('is-on'); void bubble.offsetWidth;
    bubble.classList.add('is-on');
    sayTimer = setTimeout(() => { bubble.classList.remove('is-on'); sayTimer = setTimeout(() => { bubble.textContent = ''; }, 250); }, 1500);
  }
  const pick = () => { const l = SAYS.filter((s) => s !== lastSaid); return (lastSaid = l[(Math.random() * l.length) | 0]); };

  function puff(kind, still) {
    const el = document.createElement('span');
    el.className = kind === 'z' ? 'dog__z' : 'dog__heart';
    if (kind === 'z') el.textContent = 'z';
    const sleeping = kind === 'z';
    el.style.left = (dir > 0 ? S * (sleeping ? .78 : .74) : S * (sleeping ? .22 : .26)) - 7 + 'px';
    el.style.top = S * (sleeping ? .5 : .12) + 'px';
    fx.appendChild(el);
    if (still) { setTimeout(() => el.remove(), 1500); return; }
    const dx = (Math.random() * 16 - 8) + (sleeping ? 10 * dir : 0);
    el.animate([
      { transform: 'translate(0,4px) scale(.5)', opacity: 0 },
      { transform: 'translate(0,-6px) scale(1)', opacity: 1, offset: .25 },
      { transform: `translate(${dx}px,-36px) scale(1)`, opacity: 0 }
    ], { duration: sleeping ? 1800 : 1100, easing: 'ease-out' }).onfinish = () => el.remove();
  }

  function wake() { if (state === 'sleep') go('pause', 900, 'sit'); }
  function pet(t) {
    if (!DOG.reactions || rm.matches) return;
    if (state === 'jump') return;
    wake();
    if (state !== 'pet') lastHeart = 0;
    state = 'pet'; petEnd = t + 600;
  }

  /* ---------- One requestAnimationFrame loop ---------- */
  function tick(t) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(.05, Math.max(0, (t - prev) / 1000)); prev = t;
    clock += dt;
    let anim = 'walk', fps = 8 * DOG.walkSpeed, f = null, jy = 0, rot = 0;
    const cxDog = x + S / 2;
    if (state !== 'sleep' && state !== 'jump' && state !== 'pet' && pointerX == null && t - lastAct > 20000) go('sleep');
    if (state === 'sleep') {
      anim = 'sleep'; fps = 1.2;
      if (t - lastZ > 1500) { lastZ = t; puff('z'); }
    } else if (state === 'jump') {
      const dur = spin ? 900 : 650, k = (t - jumpT0) / dur;
      if (k >= 1) { spin = false; go('walk'); }
      else {
        anim = 'jump'; f = FR.jump[k < .18 ? 0 : k < .78 ? 1 : 2];
        jy = k < .18 ? 0 : -Math.sin((k - .18) / .82 * Math.PI) * (spin ? 16 : 20);
        if (spin) rot = Math.min(1, k / .9) * 360 * dir;
      }
    } else if (state === 'pet') {
      anim = 'pet'; fps = 12;
      if (t - lastHeart > 320) { lastHeart = t; puff('heart'); }
      if (t > petEnd) go('pause', 1600, 'sit');
    } else if (state === 'pause') {
      anim = pauseAnim; fps = pauseAnim === 'sniff' ? 5 : pauseAnim === 'wag' ? 8 : 3;
      if (pauseAnim === 'sit' && t - lastHeart < 2400) fps = 6;
      if (t > until) go('walk');
      else if (pointerX != null && Math.abs(pointerX - cxDog) > 56 && pauseAnim !== 'wag') go('walk');
    }
    if (state === 'walk') {
      const target = DOG.followPointer ? (pointerX != null ? pointerX : tapX) : null;
      if (target != null) {
        const d = target - cxDog;
        if (Math.abs(d) > (moving ? 40 : 56)) {
          dir = d > 0 ? 1 : -1; x += dir * speed * dt; moving = true;
          if (x <= lo() || x >= hi()) { x = Math.min(Math.max(x, lo()), hi()); moving = false; anim = 'wag'; }
        } else {
          moving = false; if (Math.abs(d) > 2) dir = d > 0 ? 1 : -1; anim = 'wag';
          if (pointerX == null) { tapX = null; go('pause', 1500, 'wag'); }
        }
      } else if (!DOG.wander) { moving = false; anim = 'sit'; fps = 2; }
      else {
        moving = true; x += dir * speed * dt;
        if (x <= lo()) { x = lo(); dir = 1; } else if (x >= hi()) { x = hi(); dir = -1; }
        if (t > nextPause) { nextPause = t + 4000 + Math.random() * 5000; moving = false; go('pause', 1000 + Math.random() * 2000, Math.random() < .5 ? 'sniff' : 'sit'); }
      }
    } else moving = false;
    if (f == null) { const l = FR[anim]; f = l[Math.floor(clock * fps) % l.length]; }
    render(f, jy, rot);
  }

  const run = () => {
    const want = onScreen && !document.hidden && !rm.matches;
    if (want && !raf) { prev = now(); raf = requestAnimationFrame(tick); }
    else if (!want && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const still = () => { x = (lo() + hi()) / 2; dir = 1; render(FR.sit[0]); };

  /* ---------- Input ---------- */
  ['pointermove', 'pointerdown', 'keydown', 'scroll', 'wheel', 'touchstart'].forEach((ev) =>
    addEventListener(ev, () => { lastAct = now(); wake(); }, { passive: true }));
  const stripX = (e) => e.clientX - strip.getBoundingClientRect().left;
  strip.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pointerX = stripX(e); });
  strip.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pointerX = null; });
  strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !btn.contains(e.target)) tapX = stripX(e); });

  let pv = null, pressed = false, dragged = 0, petted = false, lx = 0, ly = 0;
  btn.addEventListener('pointerdown', (e) => { pressed = true; dragged = 0; petted = false; lx = e.clientX; ly = e.clientY; });
  ['pointerup', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, () => { pressed = false; }));
  btn.addEventListener('pointerleave', () => { pv = null; });
  btn.addEventListener('pointermove', (e) => {
    const t = e.timeStamp;
    if (e.pointerType !== 'mouse') {
      if (!pressed) return;
      dragged += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly); lx = e.clientX; ly = e.clientY;
      if (dragged > 24) { petted = true; pet(t); }
      return;
    }
    if (!pv) { pv = { x: e.clientX, t, s: 0, flips: [] }; return; }
    const dx = e.clientX - pv.x, sp = Math.abs(dx) / Math.max(t - pv.t, 1);
    if (Math.abs(dx) >= 2) { const s = dx > 0 ? 1 : -1; if (pv.s && s !== pv.s) pv.flips.push(t); pv.s = s; pv.x = e.clientX; pv.t = t; }
    pv.flips = pv.flips.filter((v) => t - v < 1500);
    if (sp < 1.2 && (pv.flips.length >= 2 || (state === 'pet' && Math.abs(dx) >= 2))) pet(t);
  });

  btn.addEventListener('click', () => {
    lastAct = now();
    if (petted) { petted = false; return; }
    if (!DOG.reactions) return;
    if (rm.matches) { say(pick()); fx.textContent = ''; puff('heart', true); return; }
    const t = now();
    clicks = clicks.filter((v) => t - v < 3000); clicks.push(t);
    jumpT0 = t; state = 'jump';
    if (clicks.length >= 5) { clicks = []; spin = true; say('Zoomies!'); puff('heart'); puff('heart'); }
    else { spin = false; say(pick()); puff('heart'); }
  });

  /* ---------- Start ---------- */
  new ResizeObserver(measure).observe(strip);
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; run(); }).observe(strip);
  document.addEventListener('visibilitychange', run);
  rm.addEventListener('change', () => { if (rm.matches) still(); run(); });
  W = strip.clientWidth;
  x = lo() + (hi() - lo()) * .3;
  nextPause = now() + 3000 + Math.random() * 3000;
  if (DOG.pose === 'sleep') go('sleep'); else if (DOG.pose === 'sit') go('pause', 3000, 'sit');
  if (rm.matches) still(); else render(FR.walk[0]);
  yard.classList.add('is-ready');
  run();
})();
