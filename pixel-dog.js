/* Pixel pets: Milky the dog (Jinky's) and Orange the cat (a full-stack developer's) walk a lane
   along the bottom of the footer and play matchmaker. One shared lane, speech bubble, petting,
   pause and accessibility system. No images, no libraries. */
(() => {
  const footer = document.querySelector('.site-footer');
  const btt = footer && footer.querySelector('a.btn[href^="#"]');
  if (!footer || footer.querySelector('.pd-lane')) return;

  /* ---------- Pixel art ---------- */
  const COL = { o: '#6E0F2C', c: '#FFF0F4', p: '#F7B9CB', r: '#8B1538', g: '#F2A154', d: '#D9822B' };
  const BLANK = '.'.repeat(18);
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
  // Collar tag: a 3x3 wine tag with a half-pixel cream letter
  const TAG = { M: ['o...o', 'oo.oo', 'o.o.o', 'o...o'], O: ['ooo', 'o.o', 'o.o', 'ooo'] };
  const tag = (x, y, ch) => {
    const g = TAG[ch], w = g[0].length / 2, h = g.length / 2;
    let s = `<rect x="${x}" y="${y}" width="3" height="3" fill="${COL.r}"/>`;
    g.forEach((r, j) => [...r].forEach((c, i) => {
      if (c === 'o') s += `<rect x="${x + (3 - w) / 2 + i / 2}" y="${y + (3 - h) / 2 + j / 2}" width=".5" height=".5" fill="${COL.c}"/>`;
    }));
    return s;
  };
  // 4-frame walk strip: odd frames dip the body 1px (head bob), one leg pair lifts, tail swings
  const LEGS = [[5, 8, 12, 15], [6, 7, 13, 14], [8, 5, 15, 12], [7, 6, 14, 13]];
  const walkFrame = (stand, tails, near, far, i) => {
    const dip = i % 2;
    const g = [...(dip ? [BLANK] : []), ...stand].map((r) => r.split(''));
    while (g.length < 16) g.push(BLANK.split(''));
    (tails[i < 2 ? 0 : 1] || []).forEach(([y, x, ch]) => { g[y + dip][x] = ch; });
    const L = LEGS[i];
    [[L[1], far, i === 3], [L[3], far, i === 3], [L[0], near, i === 1], [L[2], near, i === 1]]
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
  const strip = (stand, tails, near, far, tx, ty, ch) =>
    [0, 1, 2, 3].map((i) => toSvg(walkFrame(stand, tails, near, far, i), i * 18) + tag(tx + i * 18, ty + (i % 2), ch)).join('');
  const frames = (maps, tagFor) => {
    const out = {};
    Object.keys(maps).forEach((k) => { out[k] = toSvg(maps[k]) + (tagFor[k] ? tag(...tagFor[k]) : ''); });
    return out;
  };

  const GLYPH = {
    W: ['o...o', 'o...o', 'o.o.o', 'o.o.o', '.o.o.'], O: ['ooo', 'o.o', 'o.o', 'o.o', 'ooo'],
    F: ['ooo', 'o..', 'oo.', 'o..', 'o..'], '!': ['o', 'o', 'o', '.', 'o'], Z: ['ooo', '..o', '.o.', 'o..', 'ooo'],
    M: ['o...o', 'oo.oo', 'o.o.o', 'o...o', 'o...o'], E: ['ooo', 'o..', 'oo.', 'o..', 'ooo']
  };
  const pix = (w, h, body, k = 3) => `<svg viewBox="0 0 ${w} ${h}" width="${w * k}" height="${h * k}" shape-rendering="crispEdges">${body}</svg>`;
  const pixelText = (word, fill) => {
    let x = 0, s = '';
    for (const ch of word) {
      const g = GLYPH[ch];
      s += toSvg(g.map((r) => r.replace(/o/g, fill))).replace(/x="(\d+)"/g, (m, n) => `x="${+n + x}"`);
      x += g[0].length + 1;
    }
    return pix(x - 1, 5, s);
  };
  const HEART = ['.oo.oo.', 'oppoppo', 'opppppo', '.opppo.', '..opo..', '...o...'];
  const heartSvg = pix(7, 6, toSvg(HEART));
  const bigHeart = pix(7, 6, toSvg(HEART), 7);
  const zSvg = pixelText('Z', 'o');
  const zzz = `<span>${zSvg}</span><span>${zSvg}</span><span>${zSvg}</span>`;
  const purrSvg = pix(5, 3, toSvg(['.o...', 'o.o.o', '...o.']));
  const cupSvg = pix(5, 4, toSvg(['oooo.', 'occoo', 'occo.', '.oo..']));

  /* Milky the dog: side view, cream, wine collar with an "M" tag */
  const D_SIT = [
    '.......oo.........', '......opo.........', '....ooopo.........', '...occopco........',
    '..occocccco.......', 'oooccccccco.......', 'occccpcccco.......', '.oooocccccco......',
    '..oppoccccco......', '...oorrrrrro......', '....occccccooo....', '....occcccccccco..',
    '....occccccccccco.', '....occoccocccco..', '....occoccocccco..', '....oooooooooooo..'
  ];
  const D_LIE = [
    BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK,
    '.......oo.........', '......opo.....oo..', '....oooppooooocco.', '...occccccccccco..',
    'oooocooccccccccco.', 'occccpcccccccccco.', '.oooocccccccccco..', '..ooooooooooooo...'
  ];
  const D_STAND = [
    '.......oo.........', '......opo.........', '....ooopo.........', '...occopco........',
    '..occocccco.......', 'oooccccccco.......', 'occccpcccco.......', '.oooocccccrooo....',
    '..oppocccrrccccoo.', '....ooccrccccccco.', '.....occcccccccco.', '.....occcccccccco.',
    '.....oooooooooooo.'
  ];
  const D_TAIL_A = [[7, 14, 'o'], [7, 15, 'o'], [8, 13, 'o'], [8, 14, 'c'], [8, 15, 'c'], [8, 16, 'o'], [9, 13, 'o'], [9, 14, 'c'], [9, 15, 'o'], [10, 14, 'o']];
  const D_TAIL_B = [[6, 15, 'o'], [6, 16, 'o'], [7, 14, 'o'], [7, 15, 'c'], [7, 16, 'c'], [7, 17, 'o'], [8, 14, 'o'], [8, 15, 'c'], [8, 16, 'o'], [9, 13, 'o'], [9, 14, 'c'], [9, 15, 'o'], [10, 14, 'o']];
  const D_WALK_TAIL = [D_TAIL_A.map(([y, x, c]) => [y - 3, x, c]), D_TAIL_B.slice(0, 9).map(([y, x, c]) => [y - 1, x, c])];
  const D_BLINK = [[3, 5, 'c'], [4, 4, 'o'], [4, 5, 'o']];
  const D_HAPPY = [[3, 5, 'o'], [4, 4, 'o'], [4, 5, 'c'], [4, 6, 'o']];
  const D_BARK = [[6, 1, 'o'], [6, 2, 'o'], [6, 3, 'o'], [6, 4, 'o'], [7, 1, '.'], [7, 2, 'p'], [7, 3, 'p'], [7, 4, 'p']];
  const dBase = edit(D_SIT, D_TAIL_A);
  const dTag = [6, 9.6, 'M'];
  const DOG_F = frames({
    sit: dBase, wag: edit(D_SIT, D_TAIL_B), blink: edit(dBase, D_BLINK),
    happy: edit(D_SIT, D_TAIL_A, D_HAPPY), happy2: edit(D_SIT, D_TAIL_B, D_HAPPY),
    bark: edit(dBase, D_BARK), yawn: edit(dBase, D_BLINK, D_BARK, [[6, 5, 'o']]),
    scratch1: edit(dBase, D_BLINK, [[1, 10, 'o'], [1, 11, 'o'], [2, 10, 'c'], [2, 11, 'o'], [3, 10, 'o']]),
    scratch2: edit(dBase, D_BLINK, [[2, 10, 'o'], [2, 11, 'o'], [3, 10, 'c'], [3, 11, 'o'], [4, 11, 'o']]),
    sleep: D_LIE
  }, { sit: dTag, wag: dTag, blink: dTag, happy: dTag, happy2: dTag, bark: dTag, yawn: dTag, scratch1: dTag, scratch2: dTag });

  /* Orange the cat: orange tabby, cream muzzle/belly/paws, pink nose and ears, "O" tag */
  const C_SIT = [
    '..o.....o.........', '.opo...opo........', '.ogggdgggo........', '.ogogdgogo...oo...',
    '.ogccpccgo...ogo..', '..ogcccgo....ogo..', '..orrrrro....odo..', '..ogcccgo....ogo..',
    '.ogdcccdgo...ogo..', '.oggcccggo...odo..', '.ogdcccdggo..ogo..', '.oggcccgggo..ogo..',
    '.ogdcccdggo..odo..', '.oggcccgggo..ogo..', '.occocccoggggggo..', '.ooooooooooooooo..'
  ];
  const C_LOAF = [
    BLANK, BLANK, BLANK, BLANK, '..o.....o.........', '.opo...opo........', '.ogggdgggo........',
    '.ogogdgogoooooo...', '.ogccpccgogdgdgo..', '..ogcccgogggggggo.', '..orrrrrodgdgdggo.',
    '.oggcccggggggggggo', '.ogggggggggggggdgo', '.occcocccgggggggo.', '..oooooooooddddo..', '...........oooo...'
  ];
  const C_CURL = [
    BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, '...o..............', '..opoooooooo......',
    '.ogggdgdgdggoo....', 'ogdgggggggggdgo...', 'ogdgggggggggggdo..', 'oggccgggggggdggo..',
    'oggccgggggggggdo..', '.oooooooddddddgo..', '..odddddoooooooo..', '...ooooo..........'
  ];
  const C_STAND = [
    '..............oo..', '..o.....o....ogo..', '.opo...opo...odo..', '.ogggdgggo...ogo..',
    '.ogogdgogo...ogo..', '.ogccpccgo...odo..', '..ogcccgoooooogo..', '..orrrrrgdgdgdgo..',
    '..ogcccgggggggggo.', '...occcgdgdgdgdgo.', '...ocggggggggggo..', '....ogggggggggo...',
    '....oooooooooooo..'
  ];
  const C_SHUT = [[3, 3, 'd'], [3, 7, 'd']];
  const C_MOUTH = [[5, 4, 'o'], [5, 5, 'p'], [5, 6, 'o']];
  const C_PAW = [[7, 0, 'o'], [8, 0, 'c'], [9, 0, 'o'], [8, 1, 'c']];
  const C_LSHUT = [[7, 3, 'd'], [7, 7, 'd']];
  const cTag = [3.5, 6, 'O'], lTag = [3.5, 10, 'O'];
  const CAT_F = frames({
    sit: C_SIT, blink: edit(C_SIT, C_SHUT), meow: edit(C_SIT, C_MOUTH), yawn: edit(C_SIT, C_SHUT, C_MOUTH),
    flick: edit(C_SIT, [[3, 13, '.'], [3, 14, 'o'], [3, 15, 'o'], [4, 13, 'o'], [4, 14, 'g'], [4, 15, 'g'], [4, 16, 'o']]),
    groom1: edit(C_SIT, C_SHUT, [[5, 0, 'o'], [5, 1, 'c'], [5, 2, 'c'], [6, 1, 'o']]),
    groom2: edit(C_SIT, C_SHUT, [[5, 0, 'o'], [5, 1, 'c'], [5, 2, 'c'], [6, 1, 'o'], [5, 3, 'p']]),
    swat: edit(C_SIT, C_PAW), purr: edit(C_SIT, C_SHUT),
    loaf: C_LOAF, loafBlink: edit(C_LOAF, C_LSHUT),
    knead1: edit(C_LOAF, C_LSHUT, [[12, 2, 'c'], [12, 3, 'c'], [12, 4, 'c'], [13, 2, 'g'], [13, 3, 'g'], [13, 4, 'g']]),
    knead2: edit(C_LOAF, C_LSHUT, [[12, 6, 'c'], [12, 7, 'c'], [12, 8, 'c'], [13, 6, 'g'], [13, 7, 'g'], [13, 8, 'g']]),
    stand: walkFrame(C_STAND, [], 'g', 'd', 0), sleep: C_CURL
  }, { sit: cTag, blink: cTag, meow: cTag, yawn: cTag, flick: cTag, groom1: cTag, groom2: cTag, swat: cTag, purr: cTag, loaf: lTag, loafBlink: lTag, knead1: lTag, knead2: lTag, stand: [3.5, 7, 'O'] });

  /* ---------- Words ---------- */
  const MILKY_LINES = ['I’m Milky, professional footer guard', '100% cream, 0% chaos', 'I sit, I wag, I protect the footer',
    'good girl status: confirmed', 'I also accept belly rubs', 'my human Jinky designs the UI', 'she picks every color, even mine',
    'Jinky builds the frontend too', 'my human is open to opportunities 🐾', 'she says white space is room to breathe'];
  const ORANGE_LINES = ['I’m Orange. Not a fruit.', 'I knock things off tables for fun', 'I choose when to be pet',
    'I run on naps and treats', 'loaf mode: on', 'my human is a full-stack developer', 'he builds frontend, backend, database',
    'he says it works on his machine', 'he deploys on Fridays. I nap.', 'he feeds me, then commits'];
  const MILKY_REPLIES = ['he likes you. don’t tell him.', 'Orange, say hi nicely 🐾', 'he’s secretly a softie', 'he’s shy. it’s cute.'];
  const ORANGE_REPLIES = ['she does this every time', 'show-off. cute show-off.', 'she’s the friendly one', 'my turn next. maybe.'];
  const PET = ['that’s the spot', 'more pets please', 'best day ever', 'I love it here ♡', 'don’t stop'];
  const DUETS = [
    [['M', 'Orange! my human designs the frontend.'], ['O', 'mine builds the whole stack.'], ['M', 'design + code...'],
      ['O', '...that’s a match.'], ['M', 'meant to be 🐾'], ['O', 'meow. (merged.)']],
    [['M', 'do you think they’d get along?'], ['O', 'they’d debug each other’s hearts'], ['M', 'awww'], ['O', 'don’t tell him I said that']],
    [['O', 'your human has great taste in pink'], ['M', 'your human has great taste in pets'], ['O', 'obviously'],
      ['M', 'sit with me?'], ['O', '...fine.']],
    [['M', 'Jinky designs it'], ['O', 'he ships it'], ['M', 'we should introduce them'], ['O', 'already working on it']],
    [['O', 'my human codes all night'], ['M', 'mine too, plus pixels'], ['O', 'should we set up a pull request?'],
      ['M', 'a pull request... for love?'], ['O', 'approved.']]
  ];

  /* ---------- Lane and pets ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const fresh = (list, P, key) => { // random, never the same line twice in a row
    let i;
    do i = Math.floor(Math.random() * list.length); while (list.length > 1 && i === P[key]);
    P[key] = i;
    return list[i];
  };

  const lane = document.createElement('div');
  lane.className = 'pd-lane';
  lane.innerHTML = '<span class="pd-live" aria-live="polite"></span><span class="pd-bubble" aria-hidden="true"></span>';
  const live = lane.firstChild;
  const bubble = lane.lastChild;

  function makePet(def) {
    const el = document.createElement('div');
    el.className = 'pd-walker';
    el.innerHTML = `<button class="pd-pet" type="button" aria-label="${def.label}"><span class="pd-face" aria-hidden="true"><span class="pd-sprite">
      <svg class="pd-still" viewBox="0 0 18 16" shape-rendering="crispEdges"></svg>
      <span class="pd-walk"><svg viewBox="0 0 72 16" shape-rendering="crispEdges">${def.strip}</svg></span></span></span></button>`;
    lane.append(el);
    return Object.assign({ def, el, btn: el.firstChild, face: el.querySelector('.pd-face'), sprite: el.querySelector('.pd-sprite'),
      svg: el.querySelector('.pd-still'), x: 0, dir: -1, speed: 1, timers: [], clicks: 0, quick: [], pets: 0 }, def.state);
  }
  const milky = makePet({ name: 'Milky', label: 'Pet Milky the dog', F: DOG_F, base: 'sit', bob: 'pd-bob', happy: 'happy',
    lines: MILKY_LINES, replies: MILKY_REPLIES, strip: strip(D_STAND, D_WALK_TAIL, 'c', 'p', 7.2, 9.2, 'M') });
  const orange = makePet({ name: 'Orange', label: 'Pet Orange the cat', F: CAT_F, base: 'sit', bob: '', happy: 'purr', cat: true,
    lines: ORANGE_LINES, replies: ORANGE_REPLIES, strip: strip(C_STAND, [], 'g', 'd', 3.5, 7, 'O') });
  const pets = [milky, orange]; // Milky always stays on the left, so they never cross or overlap
  footer.classList.add('pd-has-lane');
  footer.append(lane);

  let running = false, onScreen = false, raf = 0, last = 0, laneW = 0, W = 0, gen = 0, lastDuet = -1e9, duetOn = false;
  let idleT = 0, bubbleT = 0, bubbleDone = null, talker = null, global = [];
  const other = (P) => (P === milky ? orange : milky);
  const maxX = () => Math.max(0, laneW - W);
  const gap = () => Math.max(4, Math.min(W, maxX() - W)); // about one sprite width between them
  const later = (P, fn, ms) => { const t = setTimeout(fn, ms); (P ? P.timers : global).push(t); return t; };
  const wait = (ms) => new Promise((r) => later(null, r, ms));
  const show = (P, name) => { P.svg.innerHTML = P.def.F[name]; };
  const mode = (P, cls) => { P.sprite.className = 'pd-sprite' + (cls ? ' ' + cls : ''); };
  const turn = (P, d) => { P.dir = d; P.face.classList.toggle('is-r', d > 0); };
  const place = (P) => { P.el.style.transform = `translateX(${Math.round(P.x)}px)`; };
  const face = (P, Q) => turn(P, Q.x > P.x ? 1 : -1);

  function fx(P, html, cls, ms, at) {
    const n = document.createElement('span');
    n.className = 'pd-fx ' + cls;
    n.setAttribute('aria-hidden', 'true');
    n.innerHTML = html;
    if (P) P.el.append(n); else { n.style.left = `${Math.round(at)}px`; lane.append(n); }
    later(P, () => n.remove(), ms);
    return n;
  }
  function hearts(P, n, at) {
    if (reduce.matches) return;
    for (let i = 0; i < n; i++) {
      const h = fx(P, heartSvg, 'pd-heart', 1400, at);
      h.style.setProperty('--hx', `${Math.round(rnd(-30, 30))}px`);
      h.style.animationDelay = `${i * 90}ms`;
    }
  }
  const middle = () => (milky.x + orange.x + W) / 2;

  /* ---------- Walking: one shared requestAnimationFrame loop ---------- */
  function stopWalk(P) {
    P.walking = false; P.target = null; P.zoom = false;
    P.sprite.classList.remove('is-walk', 'is-zoom');
  }
  function hold(P) { stopWalk(P); clearTimeout(P.nextT); }
  function tick(t) {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    let any = false;
    for (const P of pets) {
      if (!P.walking) continue;
      any = true;
      const O = other(P), m = maxX(), near = P.target != null ? W + 4 : W + gap();
      let x = P.x + P.dir * Math.max(40, W / 72 * 50) * P.speed * dt, hit = false, edge = false;
      if (P.target != null && (P.dir > 0 ? x >= P.target : x <= P.target)) x = P.target;
      if (O.x > P.x && x > O.x - near) { x = Math.max(P.x, O.x - near); hit = P.dir > 0; }
      if (O.x < P.x && x < O.x + near) { x = Math.min(P.x, O.x + near); hit = P.dir < 0; }
      if (x <= 0) { x = 0; edge = P.dir < 0; } else if (x >= m) { x = m; edge = P.dir > 0; }
      P.x = x;
      place(P);
      if (P.target != null) {
        if (x === P.target || hit || edge) { const cb = P.arrive; stopWalk(P); if (cb) cb(); }
      } else if (hit && canMeet()) meet();
      else if (hit || edge) turn(P, -P.dir);
      if (P.walking && t >= P.walkEnd && P.target == null) { const z = P.zoom; stopWalk(P); if (z) idle(P); else act(P); }
    }
    raf = any ? requestAnimationFrame(tick) : 0;
    if (!any) last = 0;
  }
  const loop = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  function walk(P, ms, speed = 1) {
    mode(P, '');
    P.sprite.classList.add('is-walk');
    P.sprite.classList.toggle('is-zoom', speed > 1);
    P.walking = true; P.speed = speed; P.zoom = speed > 1;
    P.walkEnd = performance.now() + ms;
    loop();
  }
  function startWalk(P) {
    if (!running || reduce.matches || P.asleep || P.busy || P.walking || duetOn) return;
    if (P.hovering || P.focused || P.talking) { resume(P, 600); return; }
    clearTimeout(P.nextT);
    if (P.away) { P.away = false; } else if (P.x <= 0) turn(P, 1); else if (P.x >= maxX()) turn(P, -1); else if (Math.random() < 0.4) turn(P, -P.dir);
    walk(P, rnd(6000, 12000));
  }
  function walkTo(P, x, cb) {
    hold(P);
    if (Math.abs(x - P.x) < 1 || reduce.matches) { cb(); return; }
    turn(P, x > P.x ? 1 : -1);
    walk(P, 60000, 1.6);
    P.zoom = false; P.target = x; P.arrive = cb;
  }
  function resume(P, ms) {
    clearTimeout(P.nextT);
    if (running && !reduce.matches) P.nextT = setTimeout(() => startWalk(P), ms);
  }

  /* ---------- Actions ---------- */
  function play(P, seq, cls, done) {
    hold(P);
    clearTimeout(P.frameT);
    P.busy = true;
    mode(P, cls);
    let i = 0;
    const next = () => {
      if (i >= seq.length) { P.busy = false; (done || idle)(P); return; }
      const [name, ms] = seq[i++];
      show(P, name);
      P.frameT = setTimeout(next, ms);
    };
    next();
  }
  function idle(P) {
    mode(P, reduce.matches || !running ? '' : P.def.bob);
    show(P, P.def.base);
    if (running && !reduce.matches) { blink(P); resume(P, rnd(800, 2000)); }
  }
  function blink(P) {
    clearTimeout(P.blinkT);
    P.blinkT = setTimeout(() => {
      if (!P.busy && !P.asleep && !P.walking) { show(P, 'blink'); later(P, () => { if (!P.busy && !P.asleep && !P.walking) show(P, P.def.base); }, 160); }
      blink(P);
    }, rnd(2500, 5000));
  }
  const rep = (f, n) => Array.from({ length: n }, () => f).flat();
  const nap = (P) => { fx(P, zzz, 'pd-zzz', 3600); play(P, [['sleep', 3600], ['blink', 300]], 'pd-sleep'); };
  const DOG_ACTS = {
    wag: (P) => play(P, rep([['wag', 160], ['sit', 160]], 5)),
    look: (P) => { const d = P.dir; turn(P, -d); play(P, [['sit', 700], ['blink', 150], ['sit', 700]], '', () => { turn(P, d); play(P, [['sit', 600], ['blink', 150], ['sit', 400]]); }); },
    scratch: (P) => play(P, rep([['scratch1', 120], ['scratch2', 120]], 6)),
    yawn: (P) => play(P, [['blink', 200], ['yawn', 900], ['blink', 250], ['sit', 200], ['sit', 700]], 'pd-stretch'),
    bark: (P) => { fx(P, pixelText('WOOF!', 'r'), 'pd-woof', 900); play(P, rep([['bark', 180], ['sit', 140]], 2)); },
    hop: (P) => play(P, [['happy', 900]], 'pd-hop'),
    nap
  };
  const CAT_ACTS = {
    flick: (P) => play(P, rep([['flick', 220], ['sit', 220]], 3)),
    loaf: (P) => play(P, [['loaf', 1500], ['loafBlink', 200], ['loaf', 1500]]),
    groom: (P) => play(P, rep([['groom1', 200], ['groom2', 200]], 5)),
    stretch: (P) => play(P, [['stand', 2200]], 'pd-stretch'),
    yawn: (P) => play(P, [['blink', 200], ['yawn', 1000], ['blink', 250], ['sit', 600]]),
    knead: (P) => play(P, rep([['knead1', 260], ['knead2', 260]], 5)),
    knock: (P) => { play(P, [['sit', 300], ['swat', 500], ['sit', 300]], '', () => say(P, 'plink', false, 1100).then(() => idle(P))); fx(P, cupSvg, 'pd-cup', 1000); },
    zoomies: (P) => { if (P.x <= 0) turn(P, 1); else if (P.x >= maxX()) turn(P, -1); walk(P, rnd(1200, 1800), 3); },
    meow: (P) => { fx(P, pixelText('MEOW', 'r'), 'pd-woof', 900); play(P, [['meow', 500], ['sit', 300], ['meow', 400]]); },
    nap
  };
  const act = (P) => { const A = P.def.cat ? CAT_ACTS : DOG_ACTS; A[pick(Object.keys(A))](P); };

  /* ---------- Speech bubble: one at a time, above the speaker, inside the lane ---------- */
  function say(P, text, duet = false, ms = 2000) {
    clearTimeout(bubbleT);
    if (bubbleDone) bubbleDone();
    if (talker && talker !== P) talker.talking = false;
    hold(P);
    P.talking = true; talker = P;
    bubble.textContent = text;
    if (duet) { const b = document.createElement('b'); b.textContent = `${P.def.name}: `; bubble.prepend(b); }
    live.textContent = `${P.def.name}: ${text}`;
    bubble.classList.remove('is-on');
    bubble.style.maxWidth = `${laneW}px`;
    const bw = bubble.offsetWidth, cx = P.x + W / 2, left = Math.max(0, Math.min(laneW - bw, cx - bw / 2));
    bubble.style.left = `${Math.round(left)}px`;
    bubble.style.setProperty('--tail', `${Math.round(Math.min(bw - 10, Math.max(10, cx - left)))}px`);
    void bubble.offsetWidth;
    bubble.classList.add('is-on');
    return new Promise((res) => {
      bubbleDone = () => { bubbleDone = null; P.talking = false; if (talker === P) talker = null; res(); };
      bubbleT = setTimeout(() => {
        bubble.classList.remove('is-on');
        const done = bubbleDone;
        if (done) done();
        if (!P.busy && !P.asleep && !duetOn) resume(P, 700);
      }, ms);
    });
  }

  /* ---------- Meeting and duets ---------- */
  const canMeet = () => !reduce.matches && running && !duetOn && Date.now() - lastDuet > 45000 &&
    pets.every((P) => !P.asleep && !P.hovering && !P.focused && !P.talking && P.target == null && !P.zoom);
  function gather(P) {
    hold(P); clearTimeout(P.frameT); P.busy = true;
    mode(P, ''); show(P, P.def.base);
  }
  function part() {
    duetOn = false;
    pets.forEach((P) => { P.busy = false; P.away = true; });
    turn(milky, -1); turn(orange, 1);
    pets.forEach((P) => { idle(P); resume(P, rnd(300, 900)); });
  }
  async function meet() {
    duetOn = true; lastDuet = Date.now();
    const g = gen;
    pets.forEach(gather);
    face(milky, orange); face(orange, milky);
    if (Math.random() < 0.25) { // cats are aloof: sometimes Orange just loafs and ignores her
      turn(orange, milky.x > orange.x ? -1 : 1);
      show(orange, 'loaf');
      await say(milky, '...Orange?');
      await wait(rnd(2500, 4000));
      if (g !== gen) return;
      lastDuet = Date.now() - 30000;
      part();
      return;
    }
    await duet(pick(DUETS), g);
  }
  async function duet(script, g) {
    duetOn = true; lastDuet = Date.now();
    pets.forEach(gather);
    face(milky, orange); face(orange, milky);
    for (const [who, text] of script) {
      await say(who === 'M' ? milky : orange, text, true, 2200);
      if (g !== gen) return;
    }
    hearts(null, 5, middle());
    pets.forEach((P) => { P.busy = true; show(P, P.def.happy); });
    await wait(1200);
    pets.forEach((P) => show(P, P.def.base));
    await wait(rnd(3000, 5000)); // sit side by side
    if (g !== gen) return;
    part();
  }

  // A visitor always beats a scripted duet: end it and hand the pets back
  function cut() {
    if (!duetOn) return;
    gen++; duetOn = false;
    global.forEach(clearTimeout); global = [];
    pets.forEach((P) => { hold(P); clearTimeout(P.frameT); P.busy = false; idle(P); });
  }

  /* ---------- Clicking and petting ---------- */
  function poke(P) {
    interacted(); cut();
    const O = other(P), now = Date.now();
    P.clicks++;
    if (milky.clicks >= 10 && orange.clicks >= 10) { milky.clicks = orange.clicks = 0; youWin(P); return; }
    P.quick = P.quick.filter((t) => now - t < 2000).concat(now);
    if (P.quick.length >= 5) {
      P.quick = [];
      say(P, 'ok ok I’m dizzy');
      if (!reduce.matches) play(P, [['blink', 900]], 'pd-spin');
      return;
    }
    const said = say(P, fresh(P.def.lines, P, 'lastLine'));
    if (reduce.matches) return;
    if (P.def.cat) pick([CAT_ACTS.meow, CAT_ACTS.flick])(P); else pick([DOG_ACTS.bark, DOG_ACTS.hop, DOG_ACTS.wag])(P);
    if (O.asleep || O.busy || O.talking) return;
    hold(O); face(O, P); mode(O, ''); show(O, O.def.base);
    const g = gen;
    said.then(() => {
      if (g !== gen || duetOn) return;
      const r = Math.random();
      if (r < 0.25 && canMeet()) duet(pick(DUETS), g);
      else if (r < 0.65 && !O.asleep && !O.busy) say(O, fresh(O.def.replies, O, 'lastReply'));
      else resume(O, 600);
    });
  }
  function youWin(P) {
    const g = gen;
    pets.forEach(gather);
    say(P, 'ok ok, you win');
    if (!reduce.matches) pets.forEach((Q) => play(Q, [[Q.def.happy, 450], [Q.def.base, 450], [Q.def.happy, 450]], 'pd-dance', (R) => { if (g === gen) { R.busy = false; idle(R); } }));
    else pets.forEach((Q) => { Q.busy = false; });
  }
  function pet(P) {
    interacted(); cut();
    const now = Date.now();
    P.lastPet = now;
    const O = other(P);
    if (O.lastPet && now - O.lastPet < 10000) { milky.lastPet = orange.lastPet = 0; together(); return; }
    if (P.def.cat) {
      if (now - (P.petLast || 0) > 3000) P.petStart = now; // a new petting session
      P.petLast = now;
      if (now - P.petStart >= 6000) { nope(P); return; }
      say(P, 'purr purr');
      if (reduce.matches) return;
      fx(P, purrSvg, 'pd-purr', 1800);
      play(P, [['purr', 1800]], 'pd-bob');
      clearTimeout(P.swatT);
      if (P.hovering || P.holding) P.swatT = later(P, () => nope(P), 6000 - (now - P.petStart));
      return;
    }
    P.pets++;
    const fav = P.pets === 10;
    say(P, fav ? 'you’re my favorite human ♡' : fresh(PET, P, 'lastPet2'));
    if (reduce.matches) return;
    hearts(P, fav ? 9 : 3);
    play(P, rep([['happy', 90], ['happy2', 90]], 9));
  }
  function nope(P) {
    P.petStart = 0; P.petLast = 0;
    clearTimeout(P.swatT);
    say(P, 'nope, enough.');
    if (!reduce.matches) play(P, [['swat', 260], ['sit', 300]], 'pd-hop1');
  }
  // Easter egg: both petted within 10s, so they sit side by side under a big heart
  function together() {
    const g = gen;
    duetOn = true; lastDuet = Date.now();
    const mid = Math.max(W + gap() / 2, Math.min(laneW - W - gap() / 2, middle()));
    let n = 0;
    const done = () => {
      if (++n < 2 || g !== gen) return;
      pets.forEach(gather);
      face(milky, orange); face(orange, milky);
      if (!reduce.matches) fx(null, bigHeart, 'pd-burst', 1600, middle());
      say(milky, 'see? meant to be.', false, 2400).then(() => wait(1500)).then(() => { if (g === gen) part(); });
    };
    walkTo(milky, Math.max(0, mid - gap() / 2 - W), done);
    walkTo(orange, Math.min(maxX(), mid + gap() / 2), done);
  }

  /* ---------- Sleep: both after 15s without interaction; Orange curls up next to Milky ---------- */
  function sleepAll() {
    if (!running || reduce.matches) return;
    if (duetOn || pets.some((P) => P.busy || P.talking || P.hovering || P.focused)) { idleT = setTimeout(sleepAll, 1000); return; }
    const lie = (P) => {
      hold(P);
      P.asleep = true;
      clearTimeout(P.blinkT);
      mode(P, 'pd-sleep');
      show(P, 'sleep');
      fx(P, zzz, 'pd-zzz', 86400000);
    };
    lie(milky);
    orange.asleep = true;
    walkTo(orange, Math.min(maxX(), milky.x + W + 4), () => { if (orange.asleep) { turn(orange, -1); lie(orange); } });
  }
  function wake() {
    pets.forEach((P) => {
      if (!P.asleep) return;
      P.asleep = false;
      stopWalk(P);
      P.el.querySelectorAll('.pd-zzz').forEach((n) => n.remove());
      play(P, [[P.def.happy, 600]], 'pd-hop1');
    });
  }
  function resetIdle() {
    clearTimeout(idleT);
    if (running && !reduce.matches) idleT = setTimeout(sleepAll, 15000);
  }
  function interacted() { if (!running) return; wake(); resetIdle(); }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => addEventListener(t, interacted, { passive: true }));

  /* ---------- Input on each pet (only the sprites take the pointer) ---------- */
  pets.forEach((P) => {
    const b = P.btn;
    let hoverT = 0, holdT = 0, petted = false, startX = 0;
    const still = () => { if (P.walking) { hold(P); idle(P); } };
    b.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      P.hovering = true; still();
      hoverT = setTimeout(() => pet(P), 1000);
    });
    b.addEventListener('pointerleave', (e) => {
      clearTimeout(hoverT); clearTimeout(P.swatT);
      if (e.pointerType === 'mouse') { P.hovering = false; if (!P.busy && !P.asleep && !duetOn) resume(P, 1200); }
    });
    b.addEventListener('pointerdown', (e) => {
      clearTimeout(hoverT);
      if (e.pointerType === 'mouse') return;
      P.holding = true; hold(P);
      petted = false; startX = e.clientX;
      holdT = setTimeout(() => { petted = true; pet(P); }, 500);
    });
    b.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && holdT && !petted && Math.abs(e.clientX - startX) > 12) { clearTimeout(holdT); petted = true; pet(P); }
    });
    ['pointerup', 'pointercancel'].forEach((t) => b.addEventListener(t, () => { clearTimeout(holdT); clearTimeout(P.swatT); holdT = 0; P.holding = false; }));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('click', (e) => {
      clearTimeout(hoverT);
      if (petted) { petted = false; return; }
      if (e.detail === 0) pet(P); else poke(P);
    });
    // Keyboard focus keeps the pet still so the focus ring doesn't wander off
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { P.focused = true; still(); } });
    b.addEventListener('blur', () => { P.focused = false; if (!P.busy && !P.asleep && !duetOn) resume(P, 800); });
  });
  if (btt) btt.addEventListener('click', () => {
    interacted(); cut();
    say(milky, 'wheee!');
    if (!reduce.matches) play(milky, [['happy', 700]], 'pd-hop1');
  });

  /* ---------- Layout, pause and reduced motion ---------- */
  function measure() {
    laneW = lane.clientWidth;
    W = milky.el.offsetWidth;
    const m = maxX(), d = W + gap();
    if (reduce.matches) { orange.x = m; milky.x = Math.max(0, m - W - 8); } else {
      milky.x = Math.min(Math.max(milky.x, 0), Math.max(0, m - d));
      orange.x = Math.min(Math.max(orange.x, milky.x + d), m);
    }
    pets.forEach(place);
  }
  function reset() {
    gen++;
    cancelAnimationFrame(raf); raf = 0;
    clearTimeout(bubbleT); if (bubbleDone) bubbleDone();
    bubble.classList.remove('is-on');
    global.forEach(clearTimeout); global = [];
    duetOn = false;
    lane.querySelectorAll('.pd-fx').forEach((n) => n.remove());
    pets.forEach((P) => {
      stopWalk(P);
      P.timers.forEach(clearTimeout); P.timers = [];
      [P.frameT, P.nextT, P.blinkT, P.swatT].forEach(clearTimeout);
      P.busy = P.asleep = P.talking = false;
    });
    talker = null;
    measure();
    turn(milky, 1); turn(orange, -1);
    pets.forEach(idle);
    resetIdle();
  }
  function sync() {
    const should = onScreen && document.visibilityState === 'visible';
    if (should === running) return;
    running = should;
    reset();
  }
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; sync(); }).observe(lane);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', reset);
  let rz = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(measure); });
  measure();
  milky.x = Math.round(maxX() * rnd(0, 0.3));
  orange.x = milky.x + W + gap() + Math.round((maxX() - milky.x - W - gap()) * rnd(0.3, 1));
  measure();
  turn(milky, 1); turn(orange, -1);
  pets.forEach((P) => show(P, P.def.base));
})();
