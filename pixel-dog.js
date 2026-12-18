/* Pixel pets: Milky (Jinky's dog) and Orange (a full-stack developer's cat) live in the footer. */
(() => {
const footer = document.querySelector('.site-footer');
const btt = footer && footer.querySelector('a.btn[href^="#"]');
if (!footer || footer.querySelector('.pd-lane')) return;

// --- Pixel art
const COL = { o: '#6E0F2C', c: '#FFF0F4', p: '#F7B9CB', r: '#8B1538', g: '#F2A154', d: '#D9822B' };
const BLANK = '.'.repeat(18);
const m = (s) => s.split(' ').map((r) => r.padEnd(18, '.'));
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
// Collar tag: a 3x3 wine tag, half-pixel cream letter
const TAG = { M: ['o...o', 'oo.oo', 'o.o.o', 'o...o'], O: ['ooo', 'o.o', 'o.o', 'ooo'] };
const tag = (x, y, ch) => {
  const g = TAG[ch], w = g[0].length / 2, h = g.length / 2;
  let s = `<rect x="${x}" y="${y}" width="3" height="3" fill="${COL.r}"/>`;
  g.forEach((r, j) => [...r].forEach((c, i) => {
    if (c === 'o') s += `<rect x="${x + (3 - w) / 2 + i / 2}" y="${y + (3 - h) / 2 + j / 2}" width=".5" height=".5" fill="${COL.c}"/>`;
  }));
  return s;
};
// Walk: odd frames dip 1px, a leg pair lifts. Run: legs reach out, then tuck in
const LEGS = [[5, 8, 12, 15], [6, 7, 13, 14], [8, 5, 15, 12], [7, 6, 14, 13]];
const RUN = [[5, 6, 14, 15, -1, 1], [7, 8, 12, 13, 1, -1], [6, 5, 15, 14, -1, 1], [8, 7, 13, 12, 1, -1]];
const walkFrame = (stand, tails, near, far, i, run) => {
  const dip = run ? 0 : i % 2;
  const g = [...(dip ? [BLANK] : []), ...stand].map((r) => r.split(''));
  while (g.length < 16) g.push(BLANK.split(''));
  (tails[i < 2 ? 0 : 1] || []).forEach(([y, x, ch]) => { g[y + dip][x] = ch; });
  const L = (run ? RUN : LEGS)[i], up = (n) => (run ? i % 2 : i === n);
  [[L[1], far, up(3), L[4]], [L[3], far, up(3), L[5]], [L[0], near, up(1), L[4]], [L[2], near, up(1), L[5]]]
    .sort((a, b) => b[2] - a[2])
    .forEach(([x, ch, lift, s = 0]) => {
      const end = lift ? 14 : 15;
      for (let y = 13 + dip, k = x; y <= end; y++, k += s) {
        g[y][k] = y === end ? 'o' : ch;
        [k - 1, k + 1].forEach((j) => { if (g[y][j] === '.' || y === end) g[y][j] = 'o'; });
      }
    });
  return g.map((r) => r.join(''));
};
const strip = (stand, tails, near, far, tx, ty, ch, run) =>
  [0, 1, 2, 3].map((i) => toSvg(walkFrame(stand, tails, near, far, i, run), i * 18) + tag(tx + i * 18, ty + (run ? 0 : i % 2), ch)).join('');
const E = (s) => s.split(' ').map((t) => [parseInt(t), parseInt(t.split(',')[1]), t.slice(-1)]); // 'y,xc' pixel edits
const clr = (y0, y1, x0, x1) => { const e = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) e.push([y, x, '.']); return e; };
const frames = (maps, t, tagFor) => {
  const out = {};
  Object.keys(maps).forEach((k) => { const g = k === 'sleep' ? 0 : tagFor[k] || t; out[k] = toSvg(maps[k]) + (g ? tag(...g) : ''); });
  return out;
};

const GLYPH = {
  W: ['o...o', 'o...o', 'o.o.o', 'o.o.o', '.o.o.'], O: ['ooo', 'o.o', 'o.o', 'o.o', 'ooo'],
  F: ['ooo', 'o..', 'oo.', 'o..', 'o..'], '!': ['o', 'o', 'o', '.', 'o'], Z: ['ooo', '..o', '.o.', 'o..', 'ooo'],
  M: ['o...o', 'oo.oo', 'o.o.o', 'o...o', 'o...o'], E: ['ooo', 'o..', 'oo.', 'o..', 'ooo']
};
const pix = (w, h, body, k = 3) => `<svg viewBox="0 0 ${w} ${h}" width="${w * k}" height="${h * k}">${body}</svg>`;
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
const D_SIT = m('.......oo ......opo ....ooopo ...occopco ..occocccco oooccccccco occccpcccco .oooocccccco ..oppoccccco ...oorrrrrro ....occccccooo ....occcccccccco ....occccccccccco ....occoccocccco ....occoccocccco ....oooooooooooo');
const D_LIE = m('        .......oo ......opo.....oo ....oooppooooocco ...occccccccccco oooocooccccccccco occccpcccccccccco .oooocccccccccco ..ooooooooooooo');
const D_STAND = m('.......oo ......opo ....ooopo ...occopco ..occocccco oooccccccco occccpcccco .oooocccccrooo ..oppocccrrccccoo ....ooccrccccccco .....occcccccccco .....occcccccccco .....oooooooooooo');
const D_TAIL_A = E('7,14o 7,15o 8,13o 8,14c 8,15c 8,16o 9,13o 9,14c 9,15o 10,14o');
const D_TAIL_B = E('6,15o 6,16o 7,14o 7,15c 7,16c 7,17o 8,14o 8,15c 8,16o 9,13o 9,14c 9,15o 10,14o');
const D_WALK_TAIL = [D_TAIL_A.map(([y, x, c]) => [y - 3, x, c]), D_TAIL_B.slice(0, 9).map(([y, x, c]) => [y - 1, x, c])];
const D_BLINK = E('3,5c 4,4o 4,5o');
const D_HAPPY = E('3,5o 4,4o 4,5c 4,6o');
const D_BARK = E('6,1o 6,2o 6,3o 6,4o 7,1. 7,2p 7,3p 7,4p');
const D_FRONT = m('....oo... ...opo... ...opoooo ...occccc ..occoccc ..occcccc ...occccp ....occcc ....orrrr ...occccc ..occcccc ..occcccc ..occcccc ..occoccc ..occoccc ..ooooooo').map((r) => r.slice(0, 9) + [...r.slice(0, 9)].reverse().join('')); // facing the camera (mirrored)
const D_RUN = edit(D_STAND, E('0,7. 0,8. 1,6. 1,7. 1,8. 2,7o 2,8o 2,9o 2,10o 3,9p 3,10o'));
const D_RUN_TAIL = [E('5,16o 6,14o 6,15c 6,16c 6,17o 7,14o 7,15o 7,16o'),
  E('7,14o 7,15o 7,16o 7,17o 8,15c 8,16c 8,17o 9,15o 9,16o')];
const dBase = edit(D_SIT, D_TAIL_A);
const dTag = [6, 9.6, 'M'];
const DOG_F = frames({
  sit: dBase, wag: edit(D_SIT, D_TAIL_B), blink: edit(dBase, D_BLINK),
  happy: edit(D_SIT, D_TAIL_A, D_HAPPY), happy2: edit(D_SIT, D_TAIL_B, D_HAPPY),
  bark: edit(dBase, D_BARK), yawn: edit(dBase, D_BLINK, D_BARK, [[6, 5, 'o']]),
  scratch1: edit(dBase, D_BLINK, E('1,10o 1,11o 2,10c 2,11o 3,10o')),
  scratch2: edit(dBase, D_BLINK, E('2,10o 2,11o 3,10c 3,11o 4,11o')),
  sleep: D_LIE, front: D_FRONT, stand: walkFrame(D_STAND, D_WALK_TAIL, 'c', 'p', 0)
}, dTag, { front: [7.5, 8.6, 'M'], stand: [7.2, 9.2, 'M'] });

/* Orange the cat: orange tabby, cream muzzle/belly/paws, pink nose and ears, "O" tag */
const C_SIT = m('..o.....o .opo...opo .ogggdgggo .ogogdgogo...oo .ogccpccgo...ogo ..ogcccgo....ogo ..orrrrro....odo ..ogcccgo....ogo .ogdcccdgo...ogo .oggcccggo...odo .ogdcccdggo..ogo .oggcccgggo..ogo .ogdcccdggo..odo .oggcccgggo..ogo .occocccoggggggo .ooooooooooooooo');
const C_LOAF = m('    ..o.....o .opo...opo .ogggdgggo .ogogdgogoooooo .ogccpccgogdgdgo ..ogcccgogggggggo ..orrrrrodgdgdggo .oggcccggggggggggo .ogggggggggggggdgo .occcocccgggggggo ..oooooooooddddo ...........oooo');
const C_CURL = m('      ...o ..opoooooooo .ogggdgdgdggoo ogdgggggggggdgo ogdgggggggggggdo oggccgggggggdggo oggccgggggggggdo .oooooooddddddgo ..odddddoooooooo ...ooooo');
const C_STAND = m('..............oo ..o.....o....ogo .opo...opo...odo .ogggdgggo...ogo .ogogdgogo...ogo .ogccpccgo...odo ..ogcccgoooooogo ..orrrrrgdgdgdgo ..ogcccgggggggggo ...occcgdgdgdgdgo ...ocggggggggggo ....ogggggggggo ....oooooooooooo');
const C_SHUT = E('3,3d 3,7d');
const C_MOUTH = E('5,4o 5,5p 5,6o');
const C_PAW = E('7,0o 8,0c 9,0o 8,1c');
const C_LSHUT = E('7,3d 7,7d');
const cTag = [3.5, 6, 'O'], lTag = [3.5, 10, 'O'];
const CAT_F = frames({
  sit: C_SIT, blink: edit(C_SIT, C_SHUT), meow: edit(C_SIT, C_MOUTH), yawn: edit(C_SIT, C_SHUT, C_MOUTH),
  flick: edit(C_SIT, E('3,13. 3,14o 3,15o 4,13o 4,14g 4,15g 4,16o')),
  groom1: edit(C_SIT, C_SHUT, E('5,0o 5,1c 5,2c 6,1o')),
  groom2: edit(C_SIT, C_SHUT, E('5,0o 5,1c 5,2c 6,1o 5,3p')),
  swat: edit(C_SIT, C_PAW), purr: edit(C_SIT, C_SHUT),
  loaf: C_LOAF, loafBlink: edit(C_LOAF, C_LSHUT),
  knead1: edit(C_LOAF, C_LSHUT, E('12,2c 12,3c 12,4c 13,2g 13,3g 13,4g')),
  knead2: edit(C_LOAF, C_LSHUT, E('12,6c 12,7c 12,8c 13,6g 13,7g 13,8g')),
  stand: walkFrame(C_STAND, [], 'g', 'd', 0), sleep: C_CURL
}, cTag, { loaf: lTag, loafBlink: lTag, knead1: lTag, knead2: lTag, stand: [3.5, 7, 'O'] });

// The intro letter (home.js) reuses three sitting frames of each pet
window.petFrames = [[DOG_F.sit, DOG_F.wag, DOG_F.blink], [CAT_F.sit, CAT_F.flick, CAT_F.blink]];

// --- Words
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

const FDUETS = [
  [['M', 'it’s moving again!'], ['O', 'I can see that.'], ['M', 'come on, come on!'], ['O', 'I walk, not run.'], ['M', 'race you!'], ['O', '...fine.']],
  [['O', 'where are we going?'], ['M', 'to the cursor!'], ['O', 'very scientific'], ['M', 'I love it']],
  [['M', 'my human designed this footer'], ['O', 'mine would’ve put it on three databases'], ['M', 'same energy'], ['O', 'meant to be.']]
];

// --- Lane and pets
const reduce = matchMedia('(prefers-reduced-motion: reduce)'), still = () => reduce.matches;
const pnow = () => performance.now();
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fresh = (list, P, key) => {
  let i;
  do i = Math.floor(Math.random() * list.length); while (list.length > 1 && list[i] === P[key]);
  return (P[key] = list[i]);
};

const lane = document.createElement('div');
lane.className = 'pd-lane';
lane.innerHTML = '<span class="pd-live" aria-live="polite"></span><span class="pd-bubble" aria-hidden="true"></span>';
const live = lane.firstChild;
const bubble = lane.lastChild;

function makePet(def) {
  const el = document.createElement('div');
  el.className = 'pd-walker';
  el.innerHTML = `<button class="pd-pet" type="button" aria-label="${def.label}"><span class="pd-face" aria-hidden="true"><span class="pd-sprite"><svg class="pd-still" viewBox="0 0 18 16"></svg><span class="pd-walk"><svg viewBox="0 0 72 16">${def.strip}</svg></span><span class="pd-run"><svg viewBox="0 0 72 16">${def.run}</svg></span></span></span></button>`;
  lane.append(el);
  return { def, el, btn: el.firstChild, face: el.querySelector('.pd-face'), sprite: el.querySelector('.pd-sprite'),
    svg: el.querySelector('.pd-still'), x: 0, dir: -1, speed: 1, timers: [], clicks: 0, quick: [], pets: 0, v: 0, pz: 0, ign: 0, dash: 0, pose: 'sit' };
}
const milky = makePet({ name: 'Milky', label: 'Pet Milky the dog', F: DOG_F, base: 'sit', bob: 'pd-bob', happy: 'happy',
  lines: MILKY_LINES, replies: MILKY_REPLIES, strip: strip(D_STAND, D_WALK_TAIL, 'c', 'p', 7.2, 9.2, 'M'),
  run: strip(D_RUN, D_RUN_TAIL, 'c', 'p', 7.2, 9.2, 'M', 1), front: 'front', found: 'found you!',
  goL: ['wait for me!', 'is that a treat?', 'I’m coming!', 'ooh, the cursor!', 'I’m a good follower', 'we’re going to see Jinky’s work!', 'fetch the cursor!'],
  runL: ['zoom zoom', 'wait for me!', 'I’m coming!'], sitL: ['I’ll wait here', 'pet me?', 'this is nice'] });
const orange = makePet({ name: 'Orange', label: 'Pet Orange the cat', F: CAT_F, base: 'sit', bob: '', happy: 'purr', cat: true,
  lines: ORANGE_LINES, replies: ORANGE_REPLIES, strip: strip(C_STAND, [], 'g', 'd', 3.5, 7, 'O'),
  run: strip(edit(C_STAND, clr(0, 5, 13, 16), E('1,2. 1,8. 3,16o 3,17o 4,15o 4,16g 4,17o 5,14o 5,15g 5,16o 6,15g 6,16o')), [], 'g', 'd', 3.5, 7, 'O', 1),
  front: 'sit', found: 'I was already here',
  goL: ['I’m not following you. Just walking.', 'you’re slow', 'I’ll go when I feel like it', '...fine, I’ll come', 'this better have snacks', 'my human would be proud'],
  runL: ['running is cardio', 'you’re slow'], sitL: ['I’m not waiting for you', 'don’t move', 'okay, I like it here'] });
const pets = [milky, orange]; // Milky always stays on the left, so they never cross or overlap
footer.classList.add('pd-has-lane');
footer.append(lane);

let running = false, onScreen = false, raf = 0, last = 0, laneW = 0, W = 0, gen = 0, lastDuet = -1e9, duetOn = false;
let idleT = 0, bubbleT = 0, bubbleDone = null, talker = null, global = [];
let follow = false, px = 0, ptT = 0, pv = 0, hist = [], leaveT = 0, chatT = 0, pressing = false, lastChat = 0, raceT = 0, bw = 0, who = 1, fd = 0;
const on = (el, type, fn) => el.addEventListener(type, fn, { passive: true });
const free = (P) => !P.busy && !P.asleep;
const other = (P) => (P === milky ? orange : milky);
const maxX = () => Math.max(0, laneW - W);
const gap = () => Math.max(4, Math.min(W, maxX() - W));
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
  n.ariaHidden = 'true';
  n.innerHTML = html;
  if (P) P.el.append(n); else { n.style.left = `${Math.round(at)}px`; lane.append(n); }
  later(P, () => n.remove(), ms);
  return n;
}
function hearts(P, n, at) {
  if (still()) return;
  for (let i = 0; i < n; i++) {
    const h = fx(P, heartSvg, 'pd-heart', 1400, at);
    h.style.setProperty('--hx', `${Math.round(rnd(-30, 30))}px`);
    h.style.animationDelay = `${i * 90}ms`;
  }
}
const middle = () => (milky.x + orange.x + W) / 2;

// --- Walking: one shared requestAnimationFrame loop
function stopWalk(P) {
  P.walking = false; P.target = null; P.zoom = false;
  P.sprite.classList.remove('is-walk', 'is-zoom', 'is-run');
}
function hold(P) { stopWalk(P); clearTimeout(P.nextT); }
function tick(t) {
  const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
  last = t;
  let any = false;
  if (follow) {
    const off = t < raceT ? (px < laneW / 2 ? 3 : -3) * W : 0;
    chase(milky, spots(px + off)[0], dt, t);
    chase(orange, spots(lagX(t) + off)[1], dt, t); // Orange reacts about 400ms late
    any = t - ptT < 600 || pets.some((P) => P.mv);
  }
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
  if (talker && (talker.mv || talker.walking)) perch(talker); // the bubble travels with its speaker
  raf = any ? requestAnimationFrame(tick) : 0;
  if (!any) last = 0;
}
const loop = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
function walk(P, ms, speed = 1) {
  mode(P, '');
  P.sprite.classList.add('is-walk');
  P.sprite.classList.toggle('is-zoom', speed > 1);
  P.walking = true; P.speed = speed; P.zoom = speed > 1;
  P.walkEnd = pnow() + ms;
  loop();
}
function startWalk(P) {
  if (follow) { loop(); return; }
  if (!running || still() || !free(P) || P.walking || duetOn) return;
  if (P.hovering || P.focused || P.talking) { resume(P, 600); return; }
  clearTimeout(P.nextT);
  if (P.away) { P.away = false; } else if (P.x <= 0) turn(P, 1); else if (P.x >= maxX()) turn(P, -1); else if (Math.random() < 0.4) turn(P, -P.dir);
  walk(P, rnd(6000, 12000));
}
function walkTo(P, x, cb) {
  hold(P);
  if (Math.abs(x - P.x) < 1 || still()) { cb(); return; }
  turn(P, x > P.x ? 1 : -1);
  walk(P, 60000, 1.6);
  P.zoom = false; P.target = x; P.arrive = cb;
}
function resume(P, ms) {
  clearTimeout(P.nextT);
  if (running && !still()) P.nextT = setTimeout(() => startWalk(P), ms);
}

// --- Actions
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
  if (follow && running) { sit(P); loop(); return; }
  P.pose = 'sit';
  mode(P, still() || !running ? '' : P.def.bob);
  show(P, P.def.base);
  if (running && !still()) { blink(P); resume(P, rnd(800, 2000)); }
}
function blink(P) {
  clearTimeout(P.blinkT);
  P.blinkT = setTimeout(() => {
    if (free(P) && !P.walking && !P.mv && P.pose === 'sit') { show(P, 'blink'); later(P, () => { if (free(P) && !P.walking && !P.mv) show(P, P.pose); }, 160); }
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

// --- Speech bubble: one at a time, above the speaker
function say(P, text, duet = false, ms = 2000) {
  clearTimeout(bubbleT);
  if (bubbleDone) bubbleDone();
  if (talker && talker !== P) talker.talking = false;
  if (!follow) hold(P);
  P.talking = true; talker = P; lastChat = pnow();
  bubble.textContent = text;
  if (duet) { const b = document.createElement('b'); b.textContent = `${P.def.name}: `; bubble.prepend(b); }
  live.textContent = `${P.def.name}: ${text}`;
  bubble.classList.remove('is-on');
  bubble.style.maxWidth = `${laneW}px`;
  bw = bubble.offsetWidth;
  perch(P);
  void bubble.offsetWidth;
  bubble.classList.add('is-on');
  return new Promise((res) => {
    bubbleDone = () => { bubbleDone = null; P.talking = false; if (talker === P) talker = null; res(); };
    bubbleT = setTimeout(() => {
      bubble.classList.remove('is-on');
      const done = bubbleDone;
      if (done) done();
      if (free(P) && !duetOn) resume(P, 700);
    }, ms);
  });
}

function perch(P) {
  const cx = P.x + W / 2, left = Math.round(Math.max(0, Math.min(laneW - bw, cx < laneW / 2 ? cx - 18 : cx - bw + 18)));
  bubble.style.translate = `${left}px`;
  bubble.style.setProperty('--tail', `${Math.round(Math.min(bw - 10, Math.max(10, cx - left)))}px`);
}

// --- Meeting and duets
const canMeet = () => !still() && running && !duetOn && Date.now() - lastDuet > 45000 &&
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
  await wait(rnd(3000, 5000));
  if (g !== gen) return;
  part();
}

// A visitor always beats a scripted duet
function cut() {
  if (!duetOn) return;
  gen++; duetOn = false;
  global.forEach(clearTimeout); global = [];
  pets.forEach((P) => { hold(P); clearTimeout(P.frameT); P.busy = false; idle(P); });
}

// --- Clicking and petting
function poke(P) {
  interacted(); cut();
  const O = other(P), now = Date.now();
  P.clicks++;
  if (milky.clicks >= 10 && orange.clicks >= 10) { milky.clicks = orange.clicks = 0; youWin(P); return; }
  P.quick = P.quick.filter((t) => now - t < 2000).concat(now);
  if (P.quick.length >= 5) {
    P.quick = [];
    say(P, 'ok ok I’m dizzy');
    if (!still()) play(P, [['blink', 900]], 'pd-spin');
    return;
  }
  const said = say(P, fresh(P.def.lines, P, 'lastLine'));
  if (still()) return;
  if (P.def.cat) pick([CAT_ACTS.meow, CAT_ACTS.flick])(P); else pick([DOG_ACTS.bark, DOG_ACTS.hop, DOG_ACTS.wag])(P);
  if (follow) { const t = pnow(); P.pz = t + 2200; O.pz = t + 4400; later(null, loop, 4500); }
  if (O.asleep || O.busy || O.talking) return;
  hold(O); face(O, P); mode(O, ''); show(O, O.def.base);
  const g = gen;
  said.then(() => {
    if (g !== gen || duetOn) return;
    const r = Math.random();
    if (r < 0.25 && canMeet() && !follow) duet(pick(DUETS), g);
    else if (r < 0.65 && !O.asleep && !O.busy) say(O, fresh(O.def.replies, O, 'lastReply'));
    else resume(O, 600);
  });
}
function youWin(P) {
  const g = gen;
  pets.forEach(gather);
  say(P, 'ok ok, you win');
  if (!still()) pets.forEach((Q) => play(Q, [[Q.def.happy, 450], [Q.def.base, 450], [Q.def.happy, 450]], 'pd-dance', (R) => { if (g === gen) { R.busy = false; idle(R); } }));
  else pets.forEach((Q) => { Q.busy = false; });
}
function pet(P) {
  interacted(); cut();
  const now = Date.now();
  P.lastPet = now;
  const O = other(P);
  if (O.lastPet && now - O.lastPet < 10000) { milky.lastPet = orange.lastPet = 0; together(); return; }
  if (P.def.cat) {
    if (now - (P.petLast || 0) > 3000) P.petStart = now;
    P.petLast = now;
    if (now - P.petStart >= 6000) { nope(P); return; }
    say(P, 'purr purr');
    if (still()) return;
    fx(P, purrSvg, 'pd-purr', 1800);
    play(P, [['purr', 1800]], 'pd-bob');
    clearTimeout(P.swatT);
    if (P.hovering || P.holding) P.swatT = later(P, () => nope(P), 6000 - (now - P.petStart));
    return;
  }
  P.pets++;
  const fav = P.pets === 10;
  say(P, fav ? 'you’re my favorite human ♡' : fresh(PET, P, 'lastPet2'));
  if (still()) return;
  hearts(P, fav ? 9 : 3);
  play(P, rep([['happy', 90], ['happy2', 90]], 9));
}
function nope(P) {
  P.petStart = 0; P.petLast = 0;
  clearTimeout(P.swatT);
  say(P, 'nope, enough.');
  if (!still()) play(P, [['swat', 260], ['sit', 300]], 'pd-hop1');
}
// Easter egg: both petted within 10s
function together() {
  const g = gen;
  duetOn = true; lastDuet = Date.now();
  const mid = Math.max(W + gap() / 2, Math.min(laneW - W - gap() / 2, middle()));
  let n = 0;
  const done = () => {
    if (++n < 2 || g !== gen) return;
    pets.forEach(gather);
    face(milky, orange); face(orange, milky);
    if (!still()) fx(null, bigHeart, 'pd-burst', 1600, middle());
    say(milky, 'see? meant to be.', false, 2400).then(() => wait(1500)).then(() => { if (g === gen) part(); });
  };
  walkTo(milky, Math.max(0, mid - gap() / 2 - W), done);
  walkTo(orange, Math.min(maxX(), mid + gap() / 2), done);
}

// --- Sleep after 15s idle; Orange curls up next to Milky
function sleepAll() {
  if (!running || still()) return;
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
  if (running && !still()) idleT = setTimeout(sleepAll, 15000);
}
function interacted() { if (!running) return; wake(); resetIdle(); }
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => on(window, t, interacted));

// --- Input on each pet (only the sprites take the pointer)
pets.forEach((P) => {
  const b = P.btn;
  let hoverT = 0, holdT = 0, petted = false, startX = 0;
  const stay = () => { if (P.walking) { hold(P); idle(P); } };
  on(b, 'pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    P.hovering = true; stay();
    hoverT = setTimeout(() => pet(P), 1000);
  });
  on(b, 'pointerleave', (e) => {
    clearTimeout(hoverT); clearTimeout(P.swatT);
    if (e.pointerType === 'mouse') { P.hovering = false; if (free(P) && !duetOn) resume(P, 1200); }
  });
  on(b, 'pointerdown', (e) => {
    clearTimeout(hoverT);
    if (e.pointerType === 'mouse') return;
    P.holding = true; hold(P);
    petted = false; startX = e.clientX;
    holdT = setTimeout(() => { petted = true; pet(P); }, 500);
  });
  on(b, 'pointermove', (e) => {
    if (e.pointerType !== 'mouse' && holdT && !petted && Math.abs(e.clientX - startX) > 12) { clearTimeout(holdT); petted = true; pet(P); }
  });
  ['pointerup', 'pointercancel'].forEach((t) => on(b, t, () => { clearTimeout(holdT); clearTimeout(P.swatT); holdT = 0; P.holding = false; }));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  on(b, 'click', (e) => {
    clearTimeout(hoverT);
    if (petted) { petted = false; return; }
    if (e.detail === 0) pet(P); else poke(P);
  });
  on(b, 'focus', () => { if (b.matches(':focus-visible')) { P.focused = true; stay(); } });
  on(b, 'blur', () => { P.focused = false; if (free(P) && !duetOn) resume(P, 800); });
});
if (btt) btt.addEventListener('click', () => {
  interacted(); cut();
  say(milky, 'wheee!');
  if (!still()) play(milky, [['happy', 700]], 'pd-hop1');
});

// --- Follow mode: while the pointer is over the footer, both trail it
const bang = pixelText('!', 'r');
const dustSvg = pix(5, 3, toSvg(['.p.p.', 'p.p.p', '.p.p.']), 2);
const K = () => (W < 60 ? 0.8 : 1);
const spots = (x) => {
  const m = maxX(), n = W + gap();
  let L = x - 2 * W, R = x + W;
  if (L < 0) { L = x + W; R = L + 2 * W; } else if (R > m) { R = x - 2 * W; L = R - 2 * W; }
  L = Math.max(0, Math.min(L, m - n));
  return [L, Math.min(m, Math.max(R, L + n))];
};
const lagX = (t) => { let x = hist.length ? hist[0][1] : px; for (const [a, b] of hist) if (a <= t - 400) x = b; return x; };
const dust = (P) => fx(P, dustSvg, 'pd-dust', 400);
function look(P) { // sit facing the pointer, or face the camera when it's right above
  P.lookT = ptT;
  if (pnow() < P.ign) return;
  const c = P.x + W / 2, up = Math.abs(px - c) < W * 0.4, pose = up ? P.def.front : P.pose === 'front' ? 'sit' : P.pose;
  if (!up) turn(P, px > c ? 1 : -1);
  if (pose !== P.pose) show(P, P.pose = pose);
}
function sit(P) {
  P.mv = P.run = false; P.v = 0; P.sitAt = pnow();
  mode(P, P.def.bob); show(P, P.pose = 'sit'); look(P);
  blink(P); fidget(P);
}
function fidget(P) {
  clearTimeout(P.fidT);
  P.fidT = setTimeout(() => {
    if (!follow || P.mv || !free(P)) return;
    const cat = P.def.cat, f = { sit: cat ? 'flick' : 'wag', loaf: 'loafBlink' }[P.pose];
    if (cat && P.pose === 'sit' && pnow() - P.sitAt > 3000) show(P, P.pose = 'loaf');
    else if (f) { show(P, f); later(P, () => { if (follow && !P.mv && free(P)) show(P, P.pose); }, 250); }
    fidget(P);
  }, rnd(1000, 2200));
}
function chase(P, T, dt, t) {
  if (!free(P) || P.walking) { P.mv = false; P.v = 0; return; }
  const k = K(), dist = T - P.x, d = Math.abs(dist) / W, cat = P.def.cat;
  const halt = P.hovering || P.focused || pressing || t < P.pz || t < P.ign;
  let want = 0;
  if (!halt && (P.mv ? Math.abs(dist) > 2 : d > 1)) {
    if (cat && !P.mv && d > 2 && t > P.ign + 9000 && Math.random() < 0.2) { // aloof: ignore it a while, then catch up running
      P.ign = t + rnd(2000, 4000); P.dash = P.ign + 1500;
      turn(P, dist > 0 ? -1 : 1); later(P, loop, P.ign - t + 20);
      return;
    }
    const run = t < P.dash || d > (P.run ? 1.2 : cat ? 6 : 3.5) || (t - ptT < 120 && pv > (cat ? 900 : 450));
    want = Math.sign(dist) * Math.min(k * (run ? (cat ? 140 : 170) : (cat ? 52 : 62)), Math.sqrt(1600 * k * Math.abs(dist)));
  }
  const a = 800 * k * dt;
  P.v += Math.max(-a, Math.min(a, want - P.v));
  if (!want && Math.abs(P.v) < 3) { if (P.mv) arrive(P, t, !halt); else if (ptT > P.lookT) look(P); return; }
  const O = other(P), n = W + gap();
  let x = P.x + P.v * dt;
  x = Math.max(0, Math.min(maxX(), O.x > P.x ? Math.min(x, Math.max(P.x, O.x - n)) : Math.max(x, Math.min(P.x, O.x + n))));
  if (dt && x === P.x && want) { P.pz = t + 700; later(P, loop, 720); } // blocked by the other pet: wait a moment
  P.x = x; place(P);
  const run = Math.abs(P.v) > 100 * k;
  if (!P.mv || run !== P.run) {
    clearTimeout(P.fidT); mode(P, run ? 'is-run' : 'is-walk');
    if (run && !P.run) { dust(P); P.peak = true; }
    P.run = run;
  }
  P.mv = true;
  if (P.v) turn(P, P.v > 0 ? 1 : -1);
}
function arrive(P, t, there) {
  const skid = P.peak;
  P.mv = P.run = P.peak = false; P.v = 0;
  if (skid) {
    P.lookT = 1e12; dust(P); mode(P, 'pd-skid'); show(P, 'stand');
    later(P, () => { if (!P.mv && free(P)) sit(P); }, 280);
  } else sit(P);
  if (there && !talker && !duetOn && t - lastChat > 3000 && Math.random() < 0.5 && P.lastGo !== P.def.found) say(P, P.lastGo = P.def.found);
}
function notice() {
  follow = true;
  clearTimeout(chatT); chatT = later(null, chat, rnd(2000, 3500));
  pets.forEach((P, i) => {
    if (P.busy && !duetOn) { clearTimeout(P.frameT); P.busy = false; } // drop a patrol action to look
    if (!free(P) || P.target != null) return;
    hold(P); P.pz = pnow() + i * 400; sit(P);
    later(P, () => { if (follow && free(P)) { look(P); fx(P, bang, 'pd-woof', 700); loop(); } }, i * 400);
  });
}
function unfollow() {
  follow = false; hist = [];
  pets.forEach((P) => { clearTimeout(P.fidT); P.mv = P.run = P.peak = false; P.v = 0; if (free(P) && !P.walking) idle(P); });
}
function chat() {
  if (!follow) return;
  chatT = later(null, chat, rnd(3000, 5000));
  if (talker || duetOn || pnow() - lastChat < 3000) return;
  if (pets.every((P) => free(P) && !P.run) && Date.now() - lastDuet > 45000 && Math.random() < 0.4) { walkDuet(FDUETS[fd++ % 3]); return; }
  let P = pets[who ^= 1];
  if (!free(P)) P = other(P);
  if (free(P)) say(P, fresh(P.run ? P.def.runL : P.mv ? P.def.goL : P.def.sitL, P, 'lastGo'));
}
async function walkDuet(script) {
  const g = gen;
  duetOn = true; lastDuet = Date.now();
  for (const [w, line] of script) { await say(w === 'M' ? milky : orange, line, true, 2200); if (g !== gen) return; }
  duetOn = false;
  if (script === FDUETS[0]) { raceT = pnow() + 1500; pets.forEach((P) => { P.dash = raceT; }); }
  pets.forEach((P) => resume(P, 600));
}
let tap = null, wokeT = 0;
const laneX = (e) => e.clientX - lane.getBoundingClientRect().left;
function aim(x, t) {
  px = x; ptT = t; hist.push([t, x]);
  while (hist.length > 1 && hist[1][0] < t - 1000) hist.shift();
  clearTimeout(leaveT);
  if (!follow) notice();
  if (t - wokeT > 300) { wokeT = t; interacted(); }
  loop();
}
on(footer, 'pointermove', (e) => {
  if (e.pointerType === 'touch' || !running || still()) return;
  const t = pnow(), x = laneX(e);
  pv = Math.abs(x - px) / Math.max(8, t - ptT) * 1000;
  aim(x, t);
});
on(footer, 'pointerleave', (e) => { if (e.pointerType !== 'touch' && follow) { clearTimeout(leaveT); leaveT = setTimeout(unfollow, 2000); } });
on(footer, 'pointerdown', (e) => { // pressing a link or button: the pets get out of the way
  const hit = e.target.closest('a, button');
  if (hit && !hit.classList.contains('pd-pet')) pressing = true;
  else if (!hit && e.pointerType === 'touch') tap = [e.clientX, e.clientY, pnow()];
});
on(window, 'pointerup', (e) => {
  if (pressing) { pressing = false; loop(); }
  if (tap && running && !still() && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 10 && pnow() - tap[2] < 600) {
    pv = 0; hist = []; aim(laneX(e), pnow());
    leaveT = setTimeout(unfollow, 9000);
  }
  tap = null;
});
on(window, 'pointercancel', () => { tap = null; pressing = false; loop(); }); // a scroll took over the touch

// --- Layout, pause and reduced motion
function measure() {
  laneW = lane.clientWidth;
  W = milky.el.offsetWidth;
  const m = maxX(), d = W + gap();
  if (still()) { orange.x = m; milky.x = Math.max(0, m - W - 8); } else {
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
  duetOn = follow = pressing = false; raceT = 0; hist = [];
  clearTimeout(leaveT);
  lane.querySelectorAll('.pd-fx').forEach((n) => n.remove());
  pets.forEach((P) => {
    stopWalk(P);
    P.timers.forEach(clearTimeout); P.timers = [];
    [P.frameT, P.nextT, P.blinkT, P.swatT, P.fidT].forEach(clearTimeout);
    P.busy = P.asleep = P.talking = P.mv = P.run = P.peak = false;
    P.v = P.pz = P.ign = P.dash = 0;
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
// The Contact letter opened: one awake pet comments, once per visit, if the lane is on screen
let lettered = false;
addEventListener('pd-letter', () => {
  const P = pets.filter(free)[Math.random() < 0.5 ? 0 : 1] || pets.find(free);
  if (lettered || !running || !P) return;
  lettered = true;
  say(P, P === milky ? 'that’s from my human!' : 'pretending not to read it');
});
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
