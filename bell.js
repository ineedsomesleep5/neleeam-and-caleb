// The doorbell. Scrolling through #bell-act slides one card out of the plate's letter slot; the card
// then floats to the middle of the screen, the chapel gives way to green velvet and the silver frame
// closes around it, so the card that came out is the invitation. Ringing the bell glides the page
// through the same motion. Any wheel, touch or key during the glide hands control back.
(() => {
  const act = document.getElementById('bell-act');
  if (!act) return;
  const btn = act.querySelector('[data-bell]');
  const slot = act.querySelector('.bell__slot');
  const inv = act.querySelector('.inv');
  const card = act.querySelector('.inv__card');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  let last = -1, lastW = 0;
  const end = () => act.offsetTop + act.offsetHeight - innerHeight;

  const draw = () => {
    const r = act.getBoundingClientRect();
    const run = Math.max(1, r.height - innerHeight);
    let p = clamp(-r.top / run);
    if (reduce) p = p < .02 ? 0 : 1;
    if (Math.abs(p - last) > .0003 || innerWidth !== lastW) {
      last = p; lastW = innerWidth;
      const a = easeOut(seg(p, .06, .36));      // card out of the slot
      const z = ease(seg(p, .42, .82));          // card floats to the middle, chapel gives way
      const fr = ease(seg(p, .72, .94));         // silver frame closes around it
      const f = seg(p, .46, .8);                 // velvet
      // where the card sits when it has just come out of the slot
      inv.style.transform = 'none';
      const s = slot.getBoundingClientRect();
      const box = inv.getBoundingClientRect();
      const cw = card.offsetWidth, ch = card.offsetHeight;
      const s0 = (s.width * .84) / cw;
      const sx = s.left + s.width / 2, sy = s.top + s.height / 2;
      const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      const outY = sy - ch * s0 / 2 + (1 - a) * ch * s0;      // slides up out of the slot
      const x = lerp(sx, cx, z), y = lerp(outY, cy, z), k = lerp(s0, 1, z);
      const tilt = Math.sin(z * Math.PI) * -3;
      inv.style.transform = `translate(${(x - cx).toFixed(1)}px, ${(y - cy).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg) scale(${k.toFixed(4)})`;
      inv.style.setProperty('--cut', ((1 - a) * 100).toFixed(2) + '%');
      inv.style.visibility = a <= 0.001 ? 'hidden' : 'visible';
      inv.style.pointerEvents = p > .9 ? 'auto' : 'none';
      act.style.setProperty('--a', a.toFixed(4));
      act.style.setProperty('--z', z.toFixed(4));
      act.style.setProperty('--f', f.toFixed(4));
      inv.style.setProperty('--fr', fr.toFixed(4));
      act.classList.toggle('is-open', p > .06);
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  // ring: glide down to the finished invitation over a few seconds
  let glide = null;
  const stop = () => { if (glide) { cancelAnimationFrame(glide); glide = null; } };
  ['wheel', 'touchstart', 'keydown'].forEach((e) => addEventListener(e, stop, { passive: true }));
  const root = document.documentElement;
  btn && btn.addEventListener('click', () => {
    btn.classList.add('is-rung'); setTimeout(() => btn.classList.remove('is-rung'), 220);
    const y1 = end(), y0 = scrollY;
    if (reduce) { scrollTo(0, y1); return; }
    stop();
    const T = 5200, t0 = performance.now() + 260, prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    const step = (t) => {
      const u = clamp((t - t0) / T);
      scrollTo(0, y0 + (y1 - y0) * ease(u));
      if (u < 1) glide = requestAnimationFrame(step); else { glide = null; root.style.scrollBehavior = prev; }
    };
    glide = requestAnimationFrame(step);
  });
})();
