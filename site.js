// The page's small motions and controls.
// --v on each [data-v] element runs 0 -> 1 as it crosses the screen (0: its top meets the
// bottom of the screen, 1: its bottom leaves the top); CSS turns that into the rise, the
// parallax and the light sweeping across the silver. Also: the countdown, the language,
// and the back-to-top arrow.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (window.ScrollCraft) ScrollCraft.mount(document.body);

  // ---- --v, written only for what is near the screen ----
  const els = [...document.querySelectorAll('[data-v]')];
  const near = new Set();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting ? near.add(e.target) : near.delete(e.target)), { rootMargin: '30% 100%' });
    els.forEach((el) => io.observe(el));
  } else els.forEach((el) => near.add(el));
  const last = new WeakMap();
  const frame = () => {
    const vh = innerHeight;
    near.forEach((el) => {
      const r = el.getBoundingClientRect();
      const v = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      const q = Math.round(v * 1000) / 1000;
      if (last.get(el) !== q) { last.set(el, q); el.style.setProperty('--v', q); }
    });
    if (!reduce) requestAnimationFrame(frame);
  };
  if (reduce) els.forEach((el) => el.style.setProperty('--v', 1));
  else requestAnimationFrame(frame);

  // ---- the day's table: each piece settles once as it comes into view ----
  const pcs = document.querySelectorAll('.table > .pc');
  if (reduce || !('IntersectionObserver' in window)) pcs.forEach((p) => p.classList.add('is-in'));
  else {
    const pio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); pio.unobserve(e.target); } }), { rootMargin: '0px 100% -12% 100%' });
    pcs.forEach((p) => pio.observe(p));
  }

  // ---- the countdown to three o'clock on March 12, 2027 (Central time) ----
  const target = Date.parse('2027-03-12T15:00:00-06:00');
  const cd = {}; document.querySelectorAll('[data-cd]').forEach((el) => { cd[el.dataset.cd] = el; });
  const pad = (n) => String(n).padStart(2, '0');
  const tickCd = () => {
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    if (cd.d) cd.d.textContent = d; if (cd.h) cd.h.textContent = pad(h);
    if (cd.m) cd.m.textContent = pad(m); if (cd.s) cd.s.textContent = pad(s);
  };
  if (cd.d) { tickCd(); setInterval(tickCd, 1000); }

  // ---- back to top ----
  document.querySelectorAll('[data-top]').forEach((b) => b.addEventListener('click', () => {
    try { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { scrollTo(0, 0); }
  }));

  // ---- language ----
  const setLang = (l) => {
    document.body.dataset.lang = l; root.lang = l;
    document.querySelectorAll('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.setLang === l));
    try { localStorage.setItem('fel-lang', l); } catch (e) {}
    document.dispatchEvent(new CustomEvent('langchange', { detail: l }));
  };
  document.querySelectorAll('[data-set-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.setLang)));
  let saved = null; try { saved = localStorage.getItem('fel-lang'); } catch (e) {}
  setLang(saved || ((navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en'));
})();
