/* ---- Intro: mailbox → envelope → a letter that writes itself → page (html.intro-on, set in <head>).
   One Web Animation per element on a shared clock. The CSS alone is the finished letter, so skipping = cancelling. ---- */
(() => {
  const root = document.documentElement;
  const original = document.querySelector('.welcome');
  if (!original) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const parsed = new Promise((r) => { document.addEventListener('DOMContentLoaded', r); }); // pixel-dog.js has run
  const texture = document.querySelector('.script-bg').cloneNode(true);
  texture.firstElementChild.removeAttribute('id');
  original.prepend(texture);

  const START = 700; // ms before the mailbox pops in
  const at = (o, x = 0, y = 0, s = 1, r = 0) => ({ opacity: o, transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})` });
  const tf = (transform) => ({ transform });

  function build(box) {
    const $ = (s) => box.querySelector(s);
    const all = (s) => [...box.querySelectorAll(s)];
    const anims = [];
    // steps: [ms, properties, easing to the next step]
    const track = (el, steps, opts) => {
      const end = steps[steps.length - 1][0];
      const frames = steps.map(([t, props, easing = 'ease-in-out']) => ({ ...props, easing, offset: t / end }));
      if (steps[0][0]) frames.unshift({ ...steps[0][1], offset: 0 });
      anims.push(el.animate(frames, { duration: end, delay: START, fill: 'both', ...opts }));
    };
    const letter = $('.welcome__letter'), scroll = $('.welcome__scroll'), env = $('.env'), mb = $('.mb');
    const narrow = innerWidth < 768;

    // Measure once, untilted, before anything moves
    letter.style.rotate = 'none';
    const L = letter.getBoundingClientRect(), E = env.getBoundingClientRect(), u = mb.getBoundingClientRect().height / 320;
    const rows = []; // every line of handwriting
    all('[data-write]').forEach((el) => {
      const b = el.getBoundingClientRect(), size = parseFloat(getComputedStyle(el).fontSize), own = [], range = document.createRange();
      range.selectNodeContents(el);
      [...range.getClientRects()].filter((q) => q.width).forEach((q) => {
        const mid = q.top + q.height / 2, row = own.find((o) => Math.abs(o.mid - mid) < size / 2);
        if (row) row.r = Math.max(row.r, q.right); else own.push({ el, b, size, mid, l: q.left, r: q.right });
      });
      own.forEach((o, i) => rows.push(Object.assign(o, { i, n: own.length })));
    });
    const over = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
    letter.style.rotate = '';

    // 1. Mailbox (the first scenes run a little quicker on phones)
    const k = narrow ? 0.8 : 1, zoom = narrow ? 2100 : 2800, centre = narrow ? 2650 : 3900, open = centre + (narrow ? 50 : 100);
    track(mb, [[0, at(0, 0, 70, 0.7), 'ease-out'], [500 * k, at(1, 0, -14, 1.05)], [800 * k, at(1, 0, 5, 0.98)], [1050 * k, at(1)],
      [zoom, at(1), 'ease-in'], narrow ? [zoom + 400, at(0)] : [zoom + 750, at(0, -260 * u, -90 * u, 1.7)]]);
    track($('.mb-door'), [[1200 * k, tf('none')], [1480 * k, tf('rotate(104deg) scaleX(.5)')], [1600 * k, tf('rotate(96deg) scaleX(.5)')]]);
    track($('.mb-mouth'), [[1500 * k, tf('none')], [1800 * k, tf('scale(1.6, 1.7)')]]);
    track($('.mb-cheeks'), [0, 1, 2, 3, 4].map((n) => [(1500 + n * 300) * k, tf(n % 2 ? 'scale(1.06, 1.35)' : 'none')]));

    // 2-4. Envelope: falls, bounces, comes to the centre, turns pink, opens, sinks behind the paper
    const s0 = (80 * u) / E.width, ey = E.height * 0.2, land = at(1, 100 * u, 112 * u, s0, 6);
    track(env, [[1330 * k, at(0, 86 * u, -36 * u, s0 / 2)], [1720 * k, at(1, 126 * u, -40 * u, s0, -8), 'ease-in'],
      [2120 * k, at(1, 108 * u, 112 * u, s0, 10), 'ease-out'], [2270 * k, at(1, 104 * u, 92 * u, s0, 2), 'ease-in'], [2420 * k, at(1, 100 * u, 112 * u, s0, 8)], [2600 * k, land],
      [zoom, land], [centre, at(1, 0, ey)], [open + 700, at(1, 0, ey), 'ease-in'], [open + 1150, at(0, 0, ey + 150)]]);
    track($('.env-cream'), [[centre - 350, { opacity: 1 }], [centre, { opacity: 0 }]]);
    all('.env-shut').forEach((el) => track(el, [[open, { opacity: 1, transform: 'none' }, 'ease-in'], [open + 200, { opacity: 1, transform: 'scaleY(0)' }]]));
    track($('.env-open'), [[open + 200, tf('scaleY(0)'), 'ease-out'], [open + 400, tf('none')]]);
    track($('.env-paper'), [[open + 300, tf('none'), 'ease-out'], [open + 700, tf('translateY(-46px)')]]);
    all('.w-heart').forEach((el, i) => { // three at the mailbox, five around the envelope
      const near = i < 3, t = near ? (1650 + i * 260) * k : open + 150 + i * 90, side = i % 2 ? 1 : -1, s = 0.7 + (i % 3) * 0.25;
      const x = near ? (100 + i * 18) * u : (i - 5) * E.width * 0.24, y = near ? -70 * u : E.height * (i % 2 ? -0.2 : -0.5);
      track(el, [[t, at(0, x, y, s * 0.4), 'ease-out'], [t + 300, at(1, x + side * 6, y - 25, s)], [t + 1100, at(0, x + side * 16, y - 80, s, side * 14)]]);
    });
    const dy = E.top + ey - E.height * 0.06 - (L.top + L.height / 2);
    track(letter, [[open + 620, at(0, 0, dy, (E.width * 0.8) / L.width)], [open + 760, { opacity: 1 }], [open + 1150, at(1)]]);

    // 5-6. Writing: each line is unclipped left to right while the pen's tip rides its edge
    const write = open + 1400, pause = narrow ? 80 : 120;
    const pace = (5000 - pause * (rows.length - 1)) / rows.reduce((sum, o) => sum + (o.r - o.l) / o.size, 0); // ms per em
    const clip = (o, x) => {
      const h = o.b.height / o.n, w = o.b.width + 40, top = o.i ? h * o.i : -30, end = h * (o.i + 1) + (o.i === o.n - 1 ? 30 : 0);
      return { clipPath: `polygon(-30px -30px, ${w}px -30px, ${w}px ${top}px, ${x}px ${top}px, ${x}px ${end}px, -30px ${end}px)` };
    };
    const tip = (o, x) => at(1, x - L.left, o.mid - L.top + o.size * 0.28);
    const clips = new Map(), pen = [[write - 450, at(0, L.width * 0.9, L.height * 0.8), 'ease-out']], follow = [];
    let t = write;
    rows.forEach((o) => {
      const steps = clips.get(o.el) || [], end = t + ((o.r - o.l) / o.size) * pace;
      clips.set(o.el, steps);
      steps.push([t, clip(o, -30), 'linear'], [t, clip(o, o.l - o.b.left - 4), 'linear'], [end, clip(o, o.r - o.b.left + 5), 'linear']);
      pen.push([t, tip(o, o.l), 'linear'], [end, tip(o, o.r)]);
      // Letter taller than the screen: slide it up so the line being written stays in view
      follow.push([t, { translate: `0 ${-Math.min(over, Math.max(0, o.mid + 150 - innerHeight))}px` }]);
      o.end = end;
      t = end + pause;
    });
    const done = t - pause;
    clips.forEach((steps, el) => track(el, steps));
    track($('h2 span'), [[rows[0].end + 60, tf('scaleX(0)')], [rows[0].end + 460, tf('none')]], { pseudoElement: '::before' });
    pen.push([done + 120, at(1, L.width * 0.8, L.height * 0.9, 1, -14), 'ease-in'], [done + 420, at(0, L.width * 1.1, L.height, 1, -24)]);
    track($('.pen'), pen);
    anims.push($('.pen svg').animate([tf('none'), tf('translate(1px, -2px) rotate(2deg)'), tf('translate(-1px, 1px) rotate(-1deg)'), tf('none')],
      { duration: 210, delay: START + write, iterations: Math.floor((done - write) / 210) }));

    // 7. The pets hop in, then the button
    track($('.welcome__pets'), [[done, at(0, 0, 14, 0.6), 'ease-out'], [done + 200, at(1, 0, -12), 'ease-in'], [done + 380, at(1)]]);
    if (over) track(letter, [...follow, [done + 350, { translate: `0 ${-over}px` }]]);
    track($('.welcome__end'), [[done + 100, at(0, 0, 16), 'ease-out'], [done + 450, at(1)]]);
    return { anims, last: anims[anims.length - 1], letterAt: START + open + 760 };
  }

  function start(box) {
    const inerted = [...document.body.children].filter((el) => el !== box && !el.inert);
    const button = box.querySelector('[data-enter]');
    let playing = !reduced.matches, leaving = false, show = null;
    inerted.forEach((el) => { el.inert = true; });
    root.classList.add('intro-on');
    box.classList.add(...(playing ? ['is-playing'] : ['is-set', 'is-still']));
    box.focus({ preventScroll: true });

    const finish = (skipped) => {
      if (!playing) return;
      playing = false;
      const early = !show || show.last.currentTime < show.letterAt;
      if (show) show.anims.forEach((a) => a.cancel());
      box.classList.remove('is-playing');
      box.classList.add('is-set');
      const scroll = box.querySelector('.welcome__scroll');
      scroll.scrollTop = scroll.scrollHeight; // keeps the button in view on short screens
      if (skipped && early) box.querySelector('.welcome__letter').animate([{ opacity: 0, transform: 'scale(.94)' }, {}], { duration: 220, easing: 'ease-out' });
      if (skipped) button.focus({ preventScroll: true });
    };
    const onVisible = () => { if (playing && show) show.anims.forEach((a) => { if (a.playState !== 'finished') a[document.hidden ? 'pause' : 'play'](); }); };
    // Builds the timeline, or rebuilds it at the same moment when a resize or a late font moves the lines
    const play = () => {
      if (!playing) return;
      const now = show && show.last.currentTime;
      if (show) show.anims.forEach((a) => a.cancel());
      try { show = build(box); } catch (e) { finish(false); return; }
      if (now) show.anims.forEach((a) => { a.currentTime = now; });
      box.classList.add('is-set');
      show.last.onfinish = () => finish(false);
      onVisible();
    };
    const replan = () => { if (show) play(); };

    parsed.then(() => {
      // Milky and Orange: sit, tail and blink frames from pixel-dog.js, swapped by CSS
      box.querySelector('.welcome__pets').innerHTML = (window.petFrames || []).map((f) => `<svg viewBox="0 0 18 16"><g>${f.join('</g><g>')}</g></svg>`).join('');
      // Lines are measured, so the handwriting font must be in (or given up on) first
      return Promise.race([Promise.all(['500', '700'].map((w) => document.fonts.load(`${w} 1em Caveat`))), new Promise((r) => { setTimeout(r, 2000); })]);
    }).catch(() => {}).then(play);

    const leave = () => {
      if (leaving) return;
      leaving = true;
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage blocked: shows again next load */ }
      window.scrollTo({ top: 0, behavior: 'instant' });
      root.classList.replace('intro-on', 'intro-out');
      box.classList.add('is-leaving');
      document.removeEventListener('visibilitychange', onVisible);
      removeEventListener('resize', replan);
      document.fonts.removeEventListener('loadingdone', replan);
      setTimeout(() => {
        box.remove();
        root.classList.remove('intro-out');
        inerted.forEach((el) => { el.inert = false; });
        document.removeEventListener('keydown', onKey);
        document.getElementById('heroTitle').focus({ preventScroll: true });
      }, reduced.matches ? 200 : 720);
    };
    function onKey(e) {
      if (e.key === 'Tab') { // the button is the only stop, once it is visible
        e.preventDefault();
        if (!playing) button.focus();
      } else if (e.key === 'Escape' || (playing && (e.key === 'Enter' || e.key === ' '))) {
        e.preventDefault();
        if (playing) finish(true); else if (!e.repeat) leave();
      } else if (e.repeat && e.key === 'Enter') e.preventDefault(); // a held key must not skip and close at once
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisible);
    addEventListener('resize', replan);
    document.fonts.addEventListener('loadingdone', replan);
    box.addEventListener('click', (e) => {
      const go = e.target.closest('[data-enter]');
      if (go && (!playing || !e.detail)) leave(); // detail 0: pressed from a screen reader
      else finish(true);
    });
  }

  if (root.classList.contains('intro-on')) start(original);
  else original.remove();
})();
