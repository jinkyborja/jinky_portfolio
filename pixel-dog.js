/* Pixel dog that walks a lane along the bottom of the footer. No images, no libraries. */
(() => {
  const footer = document.querySelector('.site-footer');
  const btt = footer && footer.querySelector('a.btn[href^="#"]');
  if (!footer || footer.querySelector('.pd-lane')) return;

  const COL = { o: '#6E0F2C', c: '#FFF0F4', p: '#F7B9CB', r: '#8B1538' };
  const SIT = [
    '.......oo.........', '......opo.........', '....ooopo.........', '...occopco........',
    '..occocccco.......', 'oooccccccco.......', 'occccpcccco.......', '.oooocccccco......',
    '..oppoccccco......', '...oorrrrrro......', '....occccccooo....', '....occcccccccco..',
    '....occccccccccco.', '....occoccocccco..', '....occoccocccco..', '....oooooooooooo..'
  ];
  const LIE = [
    '..................', '..................', '..................', '..................',
    '..................', '..................', '..................', '..................',
    '.......oo.........', '......opo.....oo..', '....oooppooooocco.', '...occccccccccco..',
    'oooocooccccccccco.', 'occccpcccccccccco.', '.oooocccccccccco..', '..ooooooooooooo...'
  ];
  // Standing pose for the walk cycle (rows 0-12); legs are drawn per frame
  const STAND = [
    '.......oo.........', '......opo.........', '....ooopo.........', '...occopco........',
    '..occocccco.......', 'oooccccccco.......', 'occccpcccco.......', '.oooocccccrooo....',
    '..oppocccrrccccoo.', '....ooccrccccccco.', '.....occcccccccco.', '.....occcccccccco.',
    '.....oooooooooooo.'
  ];
  const TAIL_A = [[7, 14, 'o'], [7, 15, 'o'], [8, 13, 'o'], [8, 14, 'c'], [8, 15, 'c'], [8, 16, 'o'], [9, 13, 'o'], [9, 14, 'c'], [9, 15, 'o'], [10, 14, 'o']];
  const TAIL_B = [[6, 15, 'o'], [6, 16, 'o'], [7, 14, 'o'], [7, 15, 'c'], [7, 16, 'c'], [7, 17, 'o'], [8, 14, 'o'], [8, 15, 'c'], [8, 16, 'o'], [9, 13, 'o'], [9, 14, 'c'], [9, 15, 'o'], [10, 14, 'o']];
  const WALK_TAIL = [
    [[4, 14, 'o'], [4, 15, 'o'], [5, 13, 'o'], [5, 14, 'c'], [5, 15, 'c'], [5, 16, 'o'], [6, 13, 'o'], [6, 14, 'c'], [6, 15, 'o'], [7, 14, 'o']],
    [[5, 15, 'o'], [5, 16, 'o'], [6, 14, 'o'], [6, 15, 'c'], [6, 16, 'c'], [6, 17, 'o'], [7, 14, 'o'], [7, 15, 'c'], [7, 16, 'o']]
  ];
  // Leg x per frame: near front, far front, near back, far back
  const LEGS = [[5, 8, 12, 15], [6, 7, 13, 14], [8, 5, 15, 12], [7, 6, 14, 13]];
  const BLINK = [[3, 5, 'c'], [4, 4, 'o'], [4, 5, 'o']];
  const HAPPY = [[3, 5, 'o'], [4, 4, 'o'], [4, 5, 'c'], [4, 6, 'o']];
  const BARK = [[6, 1, 'o'], [6, 2, 'o'], [6, 3, 'o'], [6, 4, 'o'], [7, 1, '.'], [7, 2, 'p'], [7, 3, 'p'], [7, 4, 'p']];
  const YAWN = [...BLINK, ...BARK, [6, 5, 'o']];
  const PAW1 = [[1, 10, 'o'], [1, 11, 'o'], [2, 10, 'c'], [2, 11, 'o'], [3, 10, 'o']];
  const PAW2 = [[2, 10, 'o'], [2, 11, 'o'], [3, 10, 'c'], [3, 11, 'o'], [4, 11, 'o']];

  const edit = (map, ...lists) => {
    const g = map.map((r) => r.split(''));
    lists.flat().forEach(([y, x, ch]) => { g[y][x] = ch; });
    return g.map((r) => r.join(''));
  };
  const toSvg = (map, ox = 0) => {
    let s = '';
    map.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        const ch = row[x];
        let e = x;
        while (row[e + 1] === ch) e++;
        if (ch !== '.') s += `<rect x="${x + ox}" y="${y}" width="${e - x + 1}" height="1" fill="${COL[ch]}"/>`;
        x = e + 1;
      }
    });
    return s;
  };
  // Frame i of the walk: odd frames dip the body 1px (head bob), one leg pair lifts, tail swings
  const walkFrame = (i) => {
    const dip = i % 2, blank = '.'.repeat(18);
    const g = [...(dip ? [blank] : []), ...STAND].map((r) => r.split(''));
    while (g.length < 16) g.push(blank.split(''));
    WALK_TAIL[i < 2 ? 0 : 1].forEach(([y, x, ch]) => { g[y + dip][x] = ch; });
    const L = LEGS[i];
    [[L[1], 'p', i === 3], [L[3], 'p', i === 3], [L[0], 'c', i === 1], [L[2], 'c', i === 1]]
      .sort((a, b) => b[2] - a[2])
      .forEach(([x, ch, lift]) => {
        const end = lift ? 14 : 15;
        for (let y = 13 + dip; y <= end; y++) {
          g[y][x] = y === end ? 'o' : ch;
          [x - 1, x + 1].forEach((k) => { if (g[y][k] === '.' || y === end) g[y][k] = 'o'; });
        }
      });
    return g.map((r) => r.join(''));
  };

  const base = edit(SIT, TAIL_A);
  const F = {
    sit: base, wag: edit(SIT, TAIL_B), blink: edit(base, BLINK),
    happy: edit(SIT, TAIL_A, HAPPY), happy2: edit(SIT, TAIL_B, HAPPY),
    bark: edit(base, BARK), yawn: edit(base, YAWN),
    scratch1: edit(base, BLINK, PAW1), scratch2: edit(base, BLINK, PAW2),
    sleep: LIE
  };
  Object.keys(F).forEach((k) => { F[k] = toSvg(F[k]); });
  const strip = [0, 1, 2, 3].map((i) => toSvg(walkFrame(i), i * 18)).join('');

  const GLYPH = {
    W: ['o...o', 'o...o', 'o.o.o', 'o.o.o', '.o.o.'], O: ['ooo', 'o.o', 'o.o', 'o.o', 'ooo'],
    F: ['ooo', 'o..', 'oo.', 'o..', 'o..'], '!': ['o', 'o', 'o', '.', 'o'],
    Z: ['ooo', '..o', '.o.', 'o..', 'ooo']
  };
  const HEART = ['.oo.oo.', 'oppoppo', 'opppppo', '.opppo.', '..opo..', '...o...'];
  const pix = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}" shape-rendering="crispEdges">${body}</svg>`;
  const pixelText = (word, fill) => {
    let x = 0, s = '';
    for (const ch of word) {
      const g = GLYPH[ch];
      s += toSvg(g.map((r) => r.replace(/o/g, fill))).replace(/x="(\d+)"/g, (m, n) => `x="${+n + x}"`);
      x += g[0].length + 1;
    }
    return pix(x - 1, 5, s);
  };
  const heartSvg = pix(7, 6, toSvg(HEART));
  const zzz = () => `<span>${pixelText('Z', 'o')}</span><span>${pixelText('Z', 'o')}</span><span>${pixelText('Z', 'o')}</span>`;

  // The lane sits in padding reserved at the bottom of the footer. It ignores the pointer;
  // only the dog button takes clicks. It is the footer's last child, so the tab order is fixed.
  const lane = document.createElement('div');
  lane.className = 'pd-lane';
  lane.innerHTML = `<span class="pd-live" aria-live="polite"></span>
    <div class="pd-walker"><span class="pd-bubble" aria-hidden="true"></span>
    <button class="pd-dog" type="button" aria-label="Pet the dog"><span class="pd-face" aria-hidden="true"><span class="pd-sprite">
    <svg class="pd-still" viewBox="0 0 18 16" shape-rendering="crispEdges"></svg>
    <span class="pd-walk"><svg viewBox="0 0 72 16" shape-rendering="crispEdges">${strip}</svg></span></span></span></button></div>`;
  footer.classList.add('pd-has-lane');
  footer.append(lane);
  const walker = lane.querySelector('.pd-walker');
  const dog = lane.querySelector('.pd-dog');
  const face = lane.querySelector('.pd-face');
  const sprite = lane.querySelector('.pd-sprite');
  const svg = lane.querySelector('.pd-still');
  const bubble = lane.querySelector('.pd-bubble');
  const live = lane.querySelector('.pd-live');

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const CLICK = ['woof!', 'hi there!', 'you found me!', 'bork!', 'psst... scroll up?', 'I’m guarding the footer',
    'thanks for visiting ♡', 'hire Jinky? \u{1F43E}', 'snack time?', 'good human'];
  const PET = ['that’s the spot', 'more pets please', 'best day ever', 'I love it here ♡', 'don’t stop'];

  let timers = [], frameTimer = 0, nextTimer = 0, blinkTimer = 0, idleTimer = 0, bubbleTimer = 0;
  let busy = false, asleep = false, running = false, onScreen = false, pets = 0, clicks = [];
  let x = 0, dir = -1, walking = false, raf = 0, last = 0, walkEnd = 0, laneW = 0, dogW = 0;
  let hovering = false, focused = false, talking = false;

  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const show = (name) => { svg.innerHTML = F[name]; };
  const mode = (cls) => { sprite.className = 'pd-sprite' + (cls ? ' ' + cls : ''); };
  const turn = (d) => { dir = d; face.classList.toggle('is-r', d > 0); };
  const place = () => { walker.style.transform = `translateX(${Math.round(x)}px)`; };
  const maxX = () => Math.max(0, laneW - dogW);
  function measure() {
    laneW = lane.clientWidth; dogW = walker.offsetWidth;
    x = reduce.matches ? maxX() : Math.min(Math.max(x, 0), maxX());
    place();
  }

  function clearAll() {
    timers.forEach(clearTimeout); timers = [];
    [frameTimer, nextTimer, blinkTimer, idleTimer].forEach(clearTimeout);
    lane.querySelectorAll('.pd-fx').forEach((n) => n.remove());
  }

  function stopWalk() {
    walking = false;
    cancelAnimationFrame(raf);
    sprite.classList.remove('is-walk');
  }
  function step(t) {
    if (!walking) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    x += dir * Math.max(40, dogW / 72 * 50) * dt; // 50px/s, 40px/s for the small dog
    const m = maxX();
    if (x <= 0) { x = 0; turn(1); } else if (x >= m) { x = m; turn(-1); }
    place();
    if (t >= walkEnd) { stopWalk(); ACTIONS[pick(Object.keys(ACTIONS))](); return; }
    raf = requestAnimationFrame(step);
  }
  function startWalk() {
    if (!running || reduce.matches || asleep || busy || walking) return;
    if (hovering || focused || talking) { resume(600); return; }
    clearTimeout(nextTimer);
    if (x <= 0) turn(1); else if (x >= maxX()) turn(-1); else if (Math.random() < 0.4) turn(-dir);
    mode('');
    sprite.classList.add('is-walk');
    walking = true; last = 0;
    walkEnd = performance.now() + rnd(6000, 12000);
    raf = requestAnimationFrame(step);
  }
  function resume(ms) {
    clearTimeout(nextTimer);
    if (running && !reduce.matches) nextTimer = setTimeout(startWalk, ms);
  }
  // Stand still for petting, a bubble or keyboard focus
  function hold() { stopWalk(); clearTimeout(nextTimer); }

  function play(seq, cls) {
    hold();
    clearTimeout(frameTimer);
    busy = true;
    mode(cls);
    let i = 0;
    const next = () => {
      if (i >= seq.length) { busy = false; idle(); return; }
      const [name, ms, flip] = seq[i++];
      show(name);
      sprite.classList.toggle('pd-flip', !!flip);
      frameTimer = setTimeout(next, ms);
    };
    next();
  }

  function idle() {
    mode(reduce.matches || !running ? '' : 'pd-bob');
    show('sit');
    if (running && !reduce.matches) { scheduleBlink(); resume(rnd(800, 2000)); }
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      if (!busy && !asleep && !walking) { show('blink'); later(() => { if (!busy && !asleep) show('sit'); }, 160); }
      scheduleBlink();
    }, rnd(2500, 5000));
  }

  const rep = (frames, n) => Array.from({ length: n }, () => frames).flat();
  const ACTIONS = {
    wag: () => play(rep([['wag', 160], ['sit', 160]], 5)),
    look: () => play([['sit', 700, 1], ['blink', 150, 1], ['sit', 700, 1], ['sit', 600], ['blink', 150], ['sit', 400]]),
    scratch: () => play(rep([['scratch1', 120], ['scratch2', 120]], 6)),
    yawn: () => play([['blink', 200], ['yawn', 900], ['blink', 250], ['sit', 200], ['sit', 700]], 'pd-stretch'),
    bark: () => { fx(pixelText('WOOF!', 'r'), 'pd-woof', 900); play(rep([['bark', 180], ['sit', 140]], 2)); },
    hop: () => play([['happy', 900]], 'pd-hop'),
    nap: () => { fx(zzz(), 'pd-zzz', 3600); play([['sleep', 3600], ['blink', 300]], 'pd-sleep'); }
  };

  function fx(html, cls, ms) {
    const n = document.createElement('span');
    n.className = 'pd-fx ' + cls;
    n.setAttribute('aria-hidden', 'true');
    n.innerHTML = html;
    walker.append(n);
    later(() => n.remove(), ms);
    return n;
  }

  function hearts(n) {
    if (reduce.matches) return;
    for (let i = 0; i < n; i++) {
      const h = fx(heartSvg, 'pd-heart', 1400);
      h.style.setProperty('--hx', `${Math.round(rnd(-30, 30))}px`);
      h.style.animationDelay = `${i * 90}ms`;
    }
  }

  // The bubble sits beside the dog, on whichever side has more room, and wraps to fit it
  function say(text) {
    clearTimeout(bubbleTimer);
    hold();
    talking = true;
    bubble.textContent = text;
    live.textContent = text;
    const right = laneW - x - dogW, left = x, gap = 14;
    bubble.classList.toggle('is-left', left > right);
    bubble.style.setProperty('--room', `${Math.max(90, Math.max(left, right) - gap - 4)}px`);
    bubble.classList.add('is-on');
    bubbleTimer = setTimeout(() => {
      bubble.classList.remove('is-on');
      talking = false;
      if (!busy && !asleep) resume(700);
    }, 2000);
  }

  function sleep() {
    if (!running || reduce.matches) return;
    if (busy || talking) { idleTimer = setTimeout(sleep, 1000); return; }
    hold();
    asleep = true;
    clearTimeout(blinkTimer);
    mode('pd-sleep');
    show('sleep');
    fx(zzz(), 'pd-zzz', 86400000);
  }
  function wake() {
    if (!asleep) return;
    asleep = false;
    lane.querySelectorAll('.pd-zzz').forEach((n) => n.remove());
    play([['happy', 600]], 'pd-hop1');
  }
  function resetIdle() {
    clearTimeout(idleTimer);
    if (running && !reduce.matches) idleTimer = setTimeout(sleep, 15000);
  }
  function interacted() { if (!running) return; wake(); resetIdle(); }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => addEventListener(t, interacted, { passive: true }));

  function pet() {
    interacted();
    pets++;
    const fav = pets === 10;
    say(fav ? 'you’re my favorite human ♡' : pick(PET));
    if (reduce.matches) return;
    hearts(fav ? 9 : 3);
    play(rep([['happy', 90], ['happy2', 90]], 9));
  }

  function poke() {
    interacted();
    const now = Date.now();
    clicks = clicks.filter((t) => now - t < 2000).concat(now);
    if (clicks.length >= 5) {
      clicks = [];
      say('ok ok I’m dizzy');
      if (!reduce.matches) play([['blink', 900]], 'pd-spin');
      return;
    }
    say(pick(CLICK));
    if (reduce.matches) return;
    pick([ACTIONS.bark, ACTIONS.hop, ACTIONS.wag])();
  }

  let hoverT = 0, holdT = 0, petted = false, startX = 0;
  dog.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovering = true;
    if (walking) { hold(); idle(); }
    hoverT = setTimeout(pet, 1000);
  });
  dog.addEventListener('pointerleave', (e) => {
    clearTimeout(hoverT);
    if (e.pointerType === 'mouse') { hovering = false; if (!busy && !asleep) resume(1200); }
  });
  dog.addEventListener('pointerdown', (e) => {
    clearTimeout(hoverT);
    if (e.pointerType === 'mouse') return;
    hold();
    petted = false; startX = e.clientX;
    holdT = setTimeout(() => { petted = true; pet(); }, 500);
  });
  dog.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && holdT && !petted && Math.abs(e.clientX - startX) > 12) {
      clearTimeout(holdT); petted = true; pet();
    }
  });
  ['pointerup', 'pointercancel'].forEach((t) => dog.addEventListener(t, () => { clearTimeout(holdT); holdT = 0; }));
  dog.addEventListener('contextmenu', (e) => e.preventDefault());
  dog.addEventListener('click', (e) => {
    clearTimeout(hoverT);
    if (petted) { petted = false; return; }
    if (e.detail === 0) pet(); else poke();
  });
  // Keyboard focus keeps the dog still, so the focus ring doesn't wander off
  dog.addEventListener('focus', () => { if (dog.matches(':focus-visible')) { focused = true; if (walking) { hold(); idle(); } } });
  dog.addEventListener('blur', () => { focused = false; if (!busy && !asleep) resume(800); });

  if (btt) btt.addEventListener('click', () => {
    interacted();
    say('wheee!');
    if (!reduce.matches) play([['happy', 700]], 'pd-hop1');
  });

  function sync() {
    const should = onScreen && document.visibilityState === 'visible';
    if (should === running) return;
    running = should;
    reset();
  }
  function reset() { stopWalk(); clearAll(); busy = asleep = false; measure(); idle(); resetIdle(); }
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; sync(); }).observe(lane);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', reset);
  let rz = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(measure); });
  show('sit');
  measure();
  x = Math.round(maxX() * rnd(0.2, 0.8));
  if (reduce.matches) x = maxX();
  place();
})();
