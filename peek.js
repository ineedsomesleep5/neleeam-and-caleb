// The garden gate: the black arched window looks onto the garden itself. The garden page
// runs small inside it (it loads only as the gate comes near, draws at a modest size and
// pauses off screen), the guest looks through, and pressing the arch grows the window
// to fill the screen and the walk begins, with no new page to load. The garden's own
// "Back to the invitation" (or the browser's Back) shrinks it into the arch again.
// Without WebGL, with reduced motion or Data Saver, the arch keeps its still picture and
// stays a plain link to the garden page.
(() => {
  const arch = document.querySelector('.gate__arch'), view = arch && arch.querySelector('.gate__view');
  if (!view || !('IntersectionObserver' in window)) return;
  let gl = false; try { gl = !!document.createElement('canvas').getContext('webgl2'); } catch (e) {}
  if (!gl || matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return;

  const root = document.documentElement;
  const links = [...document.querySelectorAll('#garden a[href="garden.html"]')];
  const EASE = 'cubic-bezier(.62,0,.24,1)', DUR = 1150;
  let frame = null, ready = false, state = 'window', onScreen = false, pushed = false, pendingHash = '';
  const send = (m) => { try { frame && frame.contentWindow && frame.contentWindow.postMessage(m, '*'); } catch (e) {} };
  const lang = () => (document.body.dataset.lang === 'es' ? 'es' : 'en');
  // how small the garden's full screen is drawn to fill the arch
  const scale = () => { const r = view.getBoundingClientRect(); return Math.max(r.width / innerWidth, r.height / innerHeight); };
  const fit = () => {
    if (!frame || state !== 'window') return;
    const k = scale();
    // the garden is laid out at the size of the whole screen, so growing it later changes nothing inside
    frame.style.width = `${innerWidth}px`; frame.style.height = `${innerHeight}px`;
    frame.style.setProperty('--k', k.toFixed(4));
    send({ type: 'garden-scale', k });
  };

  function load() {
    frame = document.createElement('iframe');
    frame.className = 'gate__live';
    frame.title = 'Our garden / Nuestro jardín';
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    const q = new URLSearchParams(location.search).get('q'); // ?q=high or ?q=lite carries through to the garden
    frame.src = 'garden.html?window=1' + (q === 'high' || q === 'lite' ? `&q=${q}` : '');
    view.appendChild(frame);
    fit();
  }
  new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '110% 0px' }).observe(arch);
  new IntersectionObserver((es) => {
    onScreen = es.some((e) => e.isIntersecting);
    if (state === 'window') send({ type: 'garden-pause', on: !onScreen });
  }).observe(arch);
  addEventListener('resize', fit);
  document.addEventListener('langchange', () => send({ type: 'garden-lang', lang: lang() }));

  addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow) return;
    const d = e.data || {};
    if (d.type === 'garden-ready') {
      ready = true;
      send({ type: 'garden-lang', lang: lang() });
      fit();
      send({ type: 'garden-pause', on: !onScreen });
      arch.classList.add('is-live');
    } else if (d.type === 'garden-exit' && state === 'open') {
      pendingHash = typeof d.hash === 'string' ? d.hash : '';
      if (pushed) history.back(); else leave();
    } else if (d.type === 'garden-lang' && state === 'open' && (d.lang === 'en' || d.lang === 'es') && d.lang !== lang()) {
      document.querySelector(`[data-set-lang="${d.lang}"]`)?.click();
    }
  });

  // looking through the window: the garden turns a little with the pointer
  arch.addEventListener('pointermove', (e) => {
    if (state !== 'window' || e.pointerType !== 'mouse') return;
    const r = view.getBoundingClientRect();
    send({ type: 'garden-aim', x: ((e.clientX - r.left) / r.width - .5) * 2, y: ((e.clientY - r.top) / r.height - .5) * 2 });
  });
  arch.addEventListener('pointerleave', () => { if (state === 'window') send({ type: 'garden-aim', x: null }); });

  links.forEach((a) => a.addEventListener('click', (e) => {
    if (!ready || state !== 'window' || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    enter();
  }));

  const rad = (r) => `${(r.width / 2).toFixed(1)}px ${(r.width / 2).toFixed(1)}px 0 0`;
  const box = (r) => ({ top: `${r.top}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: rad(r) });
  const screenBox = () => ({ top: '0px', left: '0px', width: `${innerWidth}px`, height: `${innerHeight}px`, borderRadius: '0px' });

  function enter() {
    state = 'opening';
    const k = scale();
    arch.classList.add('is-going');
    const r = view.getBoundingClientRect();
    view.classList.add('is-pinned');
    Object.assign(view.style, box(r));
    root.classList.add('garden-open');
    send({ type: 'garden-enter' });
    const a = view.animate([box(r), screenBox()], { duration: DUR, easing: EASE, fill: 'forwards' });
    frame.animate([{ transform: `translate(-50%, -50%) scale(${k})` }, { transform: 'translate(-50%, -50%) scale(1)' }], { duration: DUR, easing: EASE, fill: 'forwards' });
    a.finished.then(() => {
      view.getAnimations().forEach((x) => x.cancel()); frame.getAnimations().forEach((x) => x.cancel());
      view.removeAttribute('style');
      view.classList.add('is-full');
      root.classList.add('garden-lock');
      frame.removeAttribute('aria-hidden'); frame.tabIndex = 0;
      state = 'open';
      try { frame.focus({ preventScroll: true }); frame.contentWindow.focus(); } catch (e) {}
      try { history.pushState({ garden: 1 }, ''); pushed = true; } catch (e) { pushed = false; }
    });
  }

  function leave() {
    if (state !== 'open') return;
    state = 'closing'; pushed = false;
    send({ type: 'garden-leave' });
    root.classList.remove('garden-lock');
    view.classList.remove('is-full');
    const r = view.getBoundingClientRect(); // where the window sits in the arch
    view.classList.add('is-pinned');
    Object.assign(view.style, screenBox());
    frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
    const k = Math.max(r.width / innerWidth, r.height / innerHeight);
    const a = view.animate([screenBox(), box(r)], { duration: DUR * .9, easing: EASE, fill: 'forwards' });
    frame.animate([{ transform: 'translate(-50%, -50%) scale(1)' }, { transform: `translate(-50%, -50%) scale(${k})` }], { duration: DUR * .9, easing: EASE, fill: 'forwards' });
    root.classList.remove('garden-open');
    a.finished.then(() => {
      // the walk ended somewhere along the trail: fade to the still picture while the window steps back to the start
      arch.classList.remove('is-live');
      view.getAnimations().forEach((x) => x.cancel()); frame.getAnimations().forEach((x) => x.cancel());
      view.removeAttribute('style');
      view.classList.remove('is-pinned');
      arch.classList.remove('is-going');
      state = 'window';
      fit();
      send({ type: 'garden-rest' });
      send({ type: 'garden-pause', on: !onScreen });
      const el = pendingHash && document.getElementById(pendingHash);
      pendingHash = '';
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      else arch.focus({ preventScroll: true });
    });
  }
  addEventListener('popstate', () => { if (state === 'open') leave(); });
})();
