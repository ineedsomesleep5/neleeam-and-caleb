// The page plays by itself: the invitation opens, the garden opens through it,
// the walk passes the photos, the tones and our note come up, and the garden fades
// away so they rest on the page.
// Any scroll, swipe, key or tap pauses it; after 4 seconds of stillness it carries
// on from wherever the guest is. The pause button in the top bar holds it until it
// is pressed again, and the arrow beside it glides back to the invitation and plays
// it all again. Off with reduced motion or without the 3D walk.
(() => {
  const env = document.getElementById('envelope-act'), gal = document.getElementById('gallery');
  const toggleBtn = document.querySelector('[data-walk-toggle]'), topBtn = document.querySelector('[data-walk-top]');
  const root = document.documentElement;
  // jump without the page's smooth scrolling, in every browser (older Safari has no behavior:'instant')
  const jump = (y) => { const b = root.style.scrollBehavior; root.style.scrollBehavior = 'auto'; window.scrollTo(0, y); root.style.scrollBehavior = b; };
  const glideTop = () => { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { jump(0); } };
  if (topBtn) topBtn.addEventListener('click', glideTop); // replaced below when the page plays itself

  if (!gal) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || gal.classList.contains('walk--flat')) return;
  // a link to a part of the page goes straight there
  const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) return;

  // inside the gate on the invitation page it waits, just inside the garden, until the guest steps in
  const EMBED = !!window.GARDEN_WINDOW;
  const inWin = () => EMBED && root.classList.contains('is-window');
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  const go = (y) => { lastSet = y; jump(y); };

  // keyframes: [seconds, scroll y]; built from the layout so they follow resizing
  let keys = [], slopes = [], gate = 0;
  function layout() {
    const ih = innerHeight;
    // the garden starts on the invitation's last screen, where the card is done
    const g0 = gal.offsetTop, span = gal.offsetHeight - ih;
    const at = (f) => g0 + span * f;
    gate = g0;
    // with the envelope first, the walk follows it; on the garden page it starts at the door
    const pts = env
      ? [[0, 0], [5.4, env.offsetTop + (g0 - env.offsetTop) * .78], [7.6, g0], [10.4, at(.09)], [25, at(.66)], [28.4, at(.8)], [32, at(.84)], [35.6, at(.94)], [37, at(1)]]
      : [[0, 0], [3.4, at(.09)], [18, at(.66)], [21.4, at(.8)], [25, at(.84)], [28.6, at(.94)], [30, at(1)]];
    keys = pts;
    // smooth, never-backwards curve through the keys (monotone cubic)
    const d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
    slopes = pts.map((p, i) => {
      if (i === 0 || i === pts.length - 1) return 0;
      const a = d[i - 1], b = d[i];
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });
  }
  const yAt = (t) => {
    const k = keys;
    if (t <= k[0][0]) return k[0][1];
    for (let i = 0; i < k.length - 1; i++) {
      const [t0, y0] = k[i], [t1, y1] = k[i + 1];
      if (t <= t1) {
        const h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * slopes[i] + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * h * slopes[i + 1];
      }
    }
    return k[k.length - 1][1];
  };
  const tAt = (y) => { // where on the timeline a scroll position falls
    const k = keys;
    if (y <= k[0][1]) return 0;
    if (y >= k[k.length - 1][1]) return k[k.length - 1][0];
    let lo = 0, hi = k[k.length - 1][0];
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (yAt(m) < y) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };

  let t = 0, lastSet = -1, playing = false, speed = 0, lastInput = 0, touching = false, prev = 0, started = false;
  let held = false, rewind = null, waitSince = 0;
  const now = () => performance.now();
  const END = () => keys[keys.length - 1][1] - 2;

  function pause() {
    lastInput = now();
    rewind = null;
    if (playing) { playing = false; speed = 0; }
  }
  ['wheel', 'keydown', 'pointerdown', 'mousedown'].forEach((e) => addEventListener(e, pause, { passive: true }));
  addEventListener('touchstart', () => { touching = true; pause(); }, { passive: true });
  addEventListener('touchmove', pause, { passive: true });
  addEventListener('touchend', () => { touching = false; lastInput = now(); }, { passive: true });
  addEventListener('touchcancel', () => { touching = false; lastInput = now(); }, { passive: true });
  addEventListener('scroll', () => { if (Math.abs(scrollY - lastSet) > 2) pause(); }, { passive: true });
  addEventListener('resize', () => { layout(); if (inWin()) go(yAt(t = keys[1][0])); else if (playing) t = tAt(scrollY); });

  // ---- the two buttons in the top bar ----
  const startRewind = () => {
    held = false; playing = false; speed = 0;
    const from = scrollY;
    rewind = { from, start: now(), dur: 1000 * Math.min(3.2, 1.2 + from / (innerHeight * 10)) };
  };
  if (topBtn) {
    topBtn.removeEventListener('click', glideTop);
    topBtn.addEventListener('click', () => { if (started) startRewind(); else glideTop(); });
  }
  if (toggleBtn) {
    toggleBtn.hidden = false;
    toggleBtn.addEventListener('click', () => {
      if (!started) return;
      if (scrollY >= END()) { startRewind(); return; } // the walk is over: play it again from the top
      held = !held;
      if (!held) { t = tAt(scrollY); playing = true; speed = 0; } // carry on straight away
      else { playing = false; speed = 0; rewind = null; }
    });
  }
  let shown = null;
  const showState = () => {
    const h = held || (started && !rewind && !playing && scrollY >= END());
    if (h === shown || !toggleBtn) return;
    shown = h;
    toggleBtn.classList.toggle('is-held', h);
    toggleBtn.setAttribute('aria-pressed', String(!h));
  };

  function tick(ms) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.2, (ms - (prev || ms)) / 1000); prev = ms; // a slow frame should not slow the walk
    showState();
    if (!started || document.hidden || inWin()) return;
    if (rewind) { // gliding back up to the invitation
      const u = Math.min(1, (now() - rewind.start) / rewind.dur), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      go(Math.round(rewind.from * (1 - e)));
      if (u >= 1) { rewind = null; t = 0; lastInput = now() - 3000; } // a breath at the top, then it plays again
      return;
    }
    if (!playing) {
      // carry on after 4 seconds of stillness, from wherever the guest is
      if (!held && !touching && now() - lastInput > 4000 && scrollY < END()) { t = tAt(scrollY); playing = true; speed = 0; }
      else return;
    }
    // wait at the garden's edge until it is lit and ready (but not forever on a slow device)
    const ready = gal.classList.contains('is-live') || gal.classList.contains('walk--failed');
    let nt = t + dt * speed;
    if (!ready && yAt(nt) > gate) {
      if (!waitSince) waitSince = now();
      if (now() - waitSince < 12000) nt = Math.min(nt, tAt(gate));
    } else if (ready) waitSince = 0;
    speed = Math.min(1, speed + dt / 1.1); // ease in when starting or resuming
    t = nt;
    const y = yAt(t);
    if (Math.abs(y - scrollY) >= 0.5) go(y); else lastSet = scrollY;
    if (t >= keys[keys.length - 1][0]) playing = false;
  }

  if (EMBED) {
    // stepped in: the walk carries on by itself once the window has grown to the screen
    document.addEventListener('garden:enter', () => { held = false; rewind = null; playing = false; speed = 0; t = tAt(scrollY); lastInput = now() - 2300; });
    document.addEventListener('garden:leave', () => { playing = false; speed = 0; rewind = null; });
    document.addEventListener('garden:rest', () => { layout(); go(yAt(t = keys[1][0])); lastInput = now(); });
  }
  function start() {
    layout();
    if (EMBED) { go(yAt(t = keys[1][0])); lastInput = now(); started = true; requestAnimationFrame(tick); return; }
    go(0);
    t = 0; lastInput = 0;
    setTimeout(() => { started = true; if (scrollY < 4) { playing = true; speed = 0; } }, 1000);
    requestAnimationFrame(tick);
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
