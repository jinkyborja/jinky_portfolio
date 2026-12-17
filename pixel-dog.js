/* Pixel dog that sits on the footer "Back to top" button. No images, no libraries. */
(() => {
  const btt = document.querySelector('.site-footer a.btn[href^="#"]');
  if (!btt || btt.closest('.pd-perch')) return;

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
  const TAIL_A = [[7, 14, 'o'], [7, 15, 'o'], [8, 13, 'o'], [8, 14, 'c'], [8, 15, 'c'], [8, 16, 'o'], [9, 13, 'o'], [9, 14, 'c'], [9, 15, 'o'], [10, 14, 'o']];
  const TAIL_B = [[6, 15, 'o'], [6, 16, 'o'], [7, 14, 'o'], [7, 15, 'c'], [7, 16, 'c'], [7, 17, 'o'], [8, 14, 'o'], [8, 15, 'c'], [8, 16, 'o'], [9, 13, 'o'], [9, 14, 'c'], [9, 15, 'o'], [10, 14, 'o']];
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
  const toSvg = (map) => {
    let s = '';
    map.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        const ch = row[x];
        let e = x;
        while (row[e + 1] === ch) e++;
        if (ch !== '.') s += `<rect x="${x}" y="${y}" width="${e - x + 1}" height="1" fill="${COL[ch]}"/>`;
        x = e + 1;
      }
    });
    return s;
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

  const perch = document.createElement('span');
  perch.className = 'pd-perch';
  btt.replaceWith(perch);
  perch.innerHTML = `<span class="pd-live" aria-live="polite"></span>
    <span class="pd-bubble" aria-hidden="true"></span>
    <button class="pd-dog" type="button" aria-label="Pet the dog"><span class="pd-sprite" aria-hidden="true"><svg viewBox="0 0 18 16" shape-rendering="crispEdges"></svg></span></button>`;
  perch.append(btt);
  const dog = perch.querySelector('.pd-dog');
  const sprite = perch.querySelector('.pd-sprite');
  const svg = sprite.firstChild;
  const bubble = perch.querySelector('.pd-bubble');
  const live = perch.querySelector('.pd-live');

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const CLICK = ['woof!', 'hi there!', 'you found me!', 'bork!', 'psst... scroll up?', 'I’m guarding the footer',
    'thanks for visiting ♡', 'hire Jinky? \u{1F43E}', 'snack time?', 'good human'];
  const PET = ['that’s the spot', 'more pets please', 'best day ever', 'I love it here ♡', 'don’t stop'];

  let timers = [], frameTimer = 0, nextTimer = 0, blinkTimer = 0, idleTimer = 0, bubbleTimer = 0;
  let busy = false, asleep = false, running = false, onScreen = false, pets = 0, clicks = [];

  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const show = (name) => { svg.innerHTML = F[name]; };
  const mode = (cls) => { sprite.className = 'pd-sprite' + (cls ? ' ' + cls : ''); };

  function clearAll() {
    timers.forEach(clearTimeout); timers = [];
    [frameTimer, nextTimer, blinkTimer, idleTimer].forEach(clearTimeout);
    perch.querySelectorAll('.pd-fx').forEach((n) => n.remove());
  }

  function play(seq, cls) {
    clearTimeout(frameTimer);
    busy = true;
    mode(cls);
    let i = 0;
    const step = () => {
      if (i >= seq.length) { busy = false; idle(); return; }
      const [name, ms, flip] = seq[i++];
      show(name);
      sprite.classList.toggle('pd-flip', !!flip);
      frameTimer = setTimeout(step, ms);
    };
    step();
  }

  function idle() {
    mode(reduce.matches || !running ? '' : 'pd-bob');
    show('sit');
    if (running && !reduce.matches) { scheduleBlink(); scheduleNext(); }
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      if (!busy && !asleep) { show('blink'); later(() => { if (!busy && !asleep) show('sit'); }, 160); }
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
    spin: () => play([['sit', 800]], 'pd-spin')
  };

  function scheduleNext() {
    clearTimeout(nextTimer);
    nextTimer = setTimeout(() => {
      if (!busy && !asleep && running) ACTIONS[pick(Object.keys(ACTIONS))]();
      else scheduleNext();
    }, rnd(3000, 6000));
  }

  function fx(html, cls, ms) {
    const n = document.createElement('span');
    n.className = 'pd-fx ' + cls;
    n.setAttribute('aria-hidden', 'true');
    n.innerHTML = html;
    perch.append(n);
    setTimeout(() => n.remove(), ms);
    return n;
  }

  function hearts(n) {
    if (reduce.matches) return;
    for (let i = 0; i < n; i++) {
      const h = fx(heartSvg, 'pd-heart', 1400);
      h.style.setProperty('--hx', `${Math.round(rnd(-36, 36))}px`);
      h.style.animationDelay = `${i * 90}ms`;
    }
  }

  function say(text) {
    clearTimeout(bubbleTimer);
    bubble.textContent = text;
    live.textContent = text;
    bubble.style.setProperty('--shift', '0px');
    bubble.classList.add('is-on');
    const r = bubble.getBoundingClientRect(), pad = 8, vw = document.documentElement.clientWidth;
    let shift = 0;
    if (r.right > vw - pad) shift = vw - pad - r.right;
    if (r.left + shift < pad) shift = pad - r.left;
    bubble.style.setProperty('--shift', `${Math.round(shift)}px`);
    bubbleTimer = setTimeout(() => { bubble.classList.remove('is-on'); }, 2000);
  }

  function sleep() {
    if (!running || reduce.matches) return;
    if (busy) { idleTimer = setTimeout(sleep, 1000); return; }
    asleep = true;
    clearTimeout(nextTimer); clearTimeout(blinkTimer);
    mode('pd-sleep');
    show('sleep');
    fx(`<span>${pixelText('Z', 'o')}</span><span>${pixelText('Z', 'o')}</span><span>${pixelText('Z', 'o')}</span>`, 'pd-zzz', 86400000);
  }
  function wake() {
    if (!asleep) return;
    asleep = false;
    perch.querySelectorAll('.pd-zzz').forEach((n) => n.remove());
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
    if (e.pointerType === 'mouse') hoverT = setTimeout(pet, 1000);
  });
  dog.addEventListener('pointerleave', () => clearTimeout(hoverT));
  dog.addEventListener('pointerdown', (e) => {
    clearTimeout(hoverT);
    if (e.pointerType === 'mouse') return;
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

  btt.addEventListener('click', () => {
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
  function reset() { clearAll(); busy = asleep = false; idle(); resetIdle(); }
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; sync(); }).observe(perch);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', reset);
  show('sit');
})();
