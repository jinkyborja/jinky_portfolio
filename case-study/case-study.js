/* Case-study template script (shared by all four case studies).
   Theme, nav, analytics consent: ../../script.js.  Reveals + parallax: ../../home.js.
   This file: the screenshot viewer (lightbox) with keyboard support. */
(() => {
  const box = document.getElementById('csLightbox');
  const triggers = [...document.querySelectorAll('[data-cs-zoom]')];
  if (!box || !triggers.length) return;

  const img = box.querySelector('.cs-lightbox__img');
  const text = box.querySelector('.cs-lightbox__text');
  const count = box.querySelector('.cs-lightbox__count');
  const prev = box.querySelector('.cs-lightbox__prev');
  const next = box.querySelector('.cs-lightbox__next');
  let index = 0;
  let opener = null;

  box.classList.toggle('cs-lightbox--single', triggers.length < 2);

  function show(i) {
    index = (i + triggers.length) % triggers.length;
    const trigger = triggers[index];
    const thumb = trigger.querySelector('img');
    img.src = trigger.dataset.full || thumb.currentSrc || thumb.src;
    img.alt = thumb ? thumb.alt : '';
    text.textContent = trigger.dataset.caption || '';
    count.textContent = triggers.length > 1 ? `${index + 1} / ${triggers.length}` : '';
  }

  function open(i, trigger) {
    opener = trigger;
    show(i);
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    box.querySelector('.cs-lightbox__close').focus();
  }

  function close() {
    box.hidden = true;
    document.body.style.overflow = '';
    img.removeAttribute('src');
    if (opener) opener.focus();
  }

  triggers.forEach((trigger, i) => trigger.addEventListener('click', () => open(i, trigger)));
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  box.querySelectorAll('[data-cs-close]').forEach((el) => el.addEventListener('click', close));

  document.addEventListener('keydown', (event) => {
    if (box.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key === 'ArrowLeft' && triggers.length > 1) { event.preventDefault(); show(index - 1); return; }
    if (event.key === 'ArrowRight' && triggers.length > 1) { event.preventDefault(); show(index + 1); return; }
    if (event.key === 'Tab') {
      const focusable = [...box.querySelectorAll('button')].filter((b) => b.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      else if (!box.contains(document.activeElement)) { event.preventDefault(); first.focus(); }
    }
  });
})();
