// Our gallery: a garden trail of engagement photos that you walk through as you
// scroll, ending at the tones of the day under a flower arch.
//
// The walkable hall follows the approach of
// Musewalk (https://github.com/shuyan-5200/musewalk), rewritten small for this
// page. Musewalk's licence notice, as its terms ask:
//
//   MIT License
//
//   Copyright (c) 2026 Musewalk contributors
//
//   Permission is hereby granted, free of charge, to any person obtaining a copy
//   of this software and associated documentation files (the "Software"), to deal
//   in the Software without restriction, including without limitation the rights
//   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
//   copies of the Software, and to permit persons to whom the Software is
//   furnished to do so, subject to the following conditions:
//
//   The above copyright notice and this permission notice shall be included in all
//   copies or substantial portions of the Software.
//
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
//   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
//   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
//   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
//   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
//   SOFTWARE.
import * as THREE from './three.module.min.js';

const sec = document.getElementById('gallery');
if (sec) setup();

function setup() {
  const V3 = THREE.Vector3;
  const lang = () => (document.body.dataset.lang === 'es' ? 'es' : 'en');
  const items = [...sec.querySelectorAll('.gal__item')];
  const photos = items.map((b) => ({ src: b.querySelector('img').getAttribute('src'), alt: b.querySelector('img').alt, el: b }));
  const N = photos.length;
  const cap = (i) => (photos[i].el.querySelector(`.gal__cap [lang="${lang()}"]`) || {}).textContent || '';
  const $ = (s) => sec.querySelector(s);

  // ---- grid + lightbox (the flat layout) ----
  const lb = document.getElementById('gal-lb');
  let lbI = 0;
  const showLb = (i) => {
    lbI = (i + N) % N;
    const img = lb.querySelector('img');
    img.src = photos[lbI].src; img.alt = photos[lbI].alt;
    lb.querySelector('.lb__cap').textContent = cap(lbI);
    lb.querySelector('.lb__n').textContent = `${lbI + 1} / ${N}`;
  };
  items.forEach((b, i) => b.addEventListener('click', () => {
    showLb(i);
    if (typeof lb.showModal === 'function') { if (!lb.open) lb.showModal(); } else lb.setAttribute('open', '');
  }));
  const closeLb = () => { if (typeof lb.close === 'function') lb.close(); else lb.removeAttribute('open'); };
  lb.querySelector('[data-lb-prev]').addEventListener('click', () => showLb(lbI - 1));
  lb.querySelector('[data-lb-next]').addEventListener('click', () => showLb(lbI + 1));
  lb.querySelector('[data-lb-close]').addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') showLb(lbI - 1); if (e.key === 'ArrowRight') showLb(lbI + 1); });
  document.addEventListener('langchange', () => { if (lb.open) showLb(lbI); });

  if (sec.classList.contains('walk--flat')) return;

  // ---- the walk: scroll position (0..1 through the section) -> where you are on the trail ----
  // The section starts over the invitation's last screen. 0-9% the garden opens through
  // the invitation while you step in; to 66% one steady glide past the photos, turning a
  // little toward each without stopping; to 80% up to the arch; then the tones and our
  // note come up on cards, and from 84% the garden fades away so they rest on the page.
  // autoplay.js scrolls the page through this by itself.
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  const photoEl = $('.walk__photo'), capEl = $('.walk__cap'), numEl = $('.walk__num');
  let shownPhoto = -1;
  const envGl = document.getElementById('envelope-gl'), endEl = $('.walk__end');
  let lastOpen = -1, endFresh = false;
  function overlays(s) {
    const open = sstep(0.003, 0.075, s);
    if (open !== lastOpen) {
      lastOpen = open;
      sec.style.setProperty('--open', (open * 1.45).toFixed(4));
      sec.classList.toggle('is-closed', open <= 0);
      sec.classList.toggle('is-open', open >= 1);
      // the invitation drifts toward you as the garden opens through it
      if (envGl) { envGl.style.transform = open > 0 ? `scale(${(1 + open * .35).toFixed(4)})` : ''; envGl.style.opacity = open > 0 ? (1 - open * .6).toFixed(3) : ''; }
    }
    sec.style.setProperty('--intro', (sstep(0.02, 0.05, s) * (1 - sstep(0.13, 0.17, s))).toFixed(3));
    const end = sstep(0.76, 0.82, s), gone = sstep(0.84, 0.94, s);
    sec.style.setProperty('--end', end.toFixed(3));
    sec.style.setProperty('--gone', gone.toFixed(3));
    sec.classList.toggle('is-end', end > 0.5);
    // before the board comes up, line it up again with the cards as they are now
    if (s > 0.55 && !endFresh && W) { endFresh = true; W.refit(); } else if (s < 0.5) endFresh = false;
    const near = W && s > 0.06 && s < 0.66 ? W.near() : -1;
    if (near !== shownPhoto) {
      shownPhoto = near;
      photoEl.classList.toggle('is-on', near >= 0);
      if (near >= 0) { capEl.textContent = cap(near); numEl.textContent = `${near + 1} / ${N}`; }
    }
  }
  // the end cards shrink a little if a short screen cannot hold them
  const fitEnd = () => {
    sec.style.setProperty('--fit', 1);
    const avail = sec.querySelector('.walk__stage').clientHeight - 58 - 24, h = endEl.offsetHeight;
    sec.style.setProperty('--fit', Math.max(0.72, Math.min(1, avail / h)).toFixed(3));
  };
  addEventListener('resize', fitEnd); document.addEventListener('langchange', () => requestAnimationFrame(fitEnd));
  document.fonts?.ready.then(fitEnd); fitEnd();
  document.addEventListener('langchange', () => { if (shownPhoto >= 0) capEl.textContent = cap(shownPhoto); });

  const progress = () => {
    const r = sec.getBoundingClientRect(), span = r.height - innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  };

  // ---- run only while the section is on screen; build a little before ----
  let W = null, building = null, visible = false, raf = 0, last = 0, sm = -1;
  const isTouch = matchMedia('(pointer: coarse)').matches;
  // How richly the garden is drawn: the fuller, more lifelike garden on capable devices and a
  // lighter one on weaker phones (?q=high or ?q=lite forces one). If the full garden then runs
  // slowly, it renders at a lower resolution by itself.
  const tierGuess = (() => {
    const q = new URLSearchParams(location.search).get('q');
    if (q === 'high' || q === 'lite') return q;
    if (navigator.connection && navigator.connection.saveData) return 'lite';
    const mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency || 4;
    if (!isTouch) return cores >= 4 && (!mem || mem >= 4) ? 'high' : 'lite';
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) return Math.min(screen.width, screen.height) >= 375 ? 'high' : 'lite';
    return (mem || 4) >= 6 && cores >= 8 ? 'high' : 'lite';
  })();
  // Inside the gate on the invitation page (garden.html?window=1) the garden is first a small
  // window: drawn at a modest resolution, thirty times a second, swaying a little, and not at all
  // while the gate is off screen. Stepping in brings it to full size and the walk carries on.
  const EMBED = !!window.GARDEN_WINDOW, docEl = document.documentElement;
  const inWin = () => EMBED && docEl.classList.contains('is-window');
  let paused = false, winK = 0, aimAt = -1e9, lastDraw = 0;
  const readySoon = () => {
    const go = () => setTimeout(() => document.dispatchEvent(new Event('garden:ready')), 350);
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true }); // after autoplay.js has set the window's view
  };
  const restart = () => { if (visible && !paused) { cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame); } };
  if (EMBED) {
    document.addEventListener('garden:pause', (e) => { paused = !!e.detail.on; restart(); });
    document.addEventListener('garden:scale', (e) => { winK = +e.detail.k || 0; if (inWin()) W?.res(winK); });
    document.addEventListener('garden:aim', (e) => { if (e.detail.x == null) { aimAt = -1e9; return; } aimAt = performance.now(); W?.aim(e.detail.x, e.detail.y); });
    document.addEventListener('garden:enter', () => { paused = false; W?.res(0); restart(); });
    document.addEventListener('garden:rest', () => { sm = -1; W?.res(winK); W?.aim(0, 0); readySoon(); });
  }
  const ensure = () => (building ||= build().then((w) => {
    W = w;
    if (inWin()) w.res(winK);
    const s0 = progress();
    try { w.warm(s0); } catch (e) {} // compile shaders, upload textures, light it once
    requestAnimationFrame(() => sec.classList.add('is-live'));
    if (EMBED) readySoon();
    return w;
  })
    .catch((e) => { console.error(e); sec.classList.add('walk--failed'); return null; }));
  new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) ensure(); }, { rootMargin: '150% 0px' }).observe(sec);
  // Build the hall as soon as the page has loaded, even at the top, so it is lit and ready before you scroll in.
  const early = () => (window.requestIdleCallback ? requestIdleCallback(ensure, { timeout: 1200 }) : setTimeout(ensure, 300));
  if (document.readyState === 'complete') early(); else addEventListener('load', early, { once: true });
  new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    cancelAnimationFrame(raf);
    if (visible) { last = 0; raf = requestAnimationFrame(frame); }
    // leaving the garden (say, jumping back to the top): settle the overlays where the page now is,
    // so the invitation above is not left faded and enlarged from the last frame
    else { sm = progress(); overlays(sm); }
  }).observe(sec);
  // and keep them settled while it is off screen, however far or fast the page jumps
  addEventListener('scroll', () => { if (visible) return; const p = progress(); if (p !== sm) { sm = p; overlays(sm); } }, { passive: true });

  function frame(now) {
    if (!visible || (paused && inWin())) return;
    raf = requestAnimationFrame(frame);
    const win = inWin();
    if (win && now - lastDraw < 30) return; // the small window draws thirty times a second
    lastDraw = now;
    if (win && W && now - aimAt > 1500) W.aim(Math.sin(now / 4300) * .75, Math.sin(now / 6100 + 1) * .35); // a slow look around
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const target = progress();
    sm = sm < 0 ? target : sm + (target - sm) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(target - sm) < 1e-4) sm = target;
    if (sm < 0.95 && sm > 0.0005) W?.render(sm, dt, now / 1000); // nothing to draw once the garden has faded
    overlays(sm);
  }

  // ---------------------------------------------------------------------------
  async function build() {
    const host = $('.walk__gl');
    const maxH = isTouch ? 1100 : 1600;
    const pics = await Promise.all(photos.map(async (p) => {
      const img = new Image(); img.decoding = 'async'; img.src = p.src;
      await img.decode().catch(() => new Promise((r) => (img.complete && img.naturalWidth ? r() : (img.onload = img.onerror = r))));
      const s = Math.min(1, maxH / img.naturalHeight);
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c;
    }));
    try { await Promise.all(['64px "Pinyon Script"', '500 32px "Cormorant Garamond"', '600 32px "Cormorant Garamond"', '700 32px "Cormorant Garamond"'].map((f) => document.fonts.load(f))); } catch (e) {}

    const renderer = new THREE.WebGLRenderer({ antialias: !isTouch || tierGuess === 'high', powerPreference: 'high-performance' });
    const dpr = Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .86;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    host.appendChild(renderer.domElement);
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    let HQ = tierGuess === 'high';
    if (HQ && !/[?&]q=high/.test(location.search)) { // known slow graphics chips get the lighter garden
      try {
        const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
        if (/SwiftShader|llvmpipe|Software|Mali-[4T]|Mali-G(31|51|52|57)\b|Adreno \(TM\) [3-5]\d\d|PowerVR|Intel\(R\) HD Graphics [2-5]\d{2,3}\b/i.test(gpu)) HQ = false;
      } catch (e) {}
    }
    sec.dataset.quality = HQ ? 'high' : 'lite';

    const tex = (c, rep) => {
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
      if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
      return t;
    };
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    // a normal map from a texture's light and dark, so surfaces catch the low sun in their grain
    const nrm = (c, rep, k = 3) => {
      const w = c.width, h = c.height, rc = document.createElement('canvas'); rc.width = w; rc.height = h; const rx = rc.getContext('2d', { willReadFrequently: true }); rx.drawImage(c, 0, 0); const src = rx.getImageData(0, 0, w, h).data;
      const [o, x] = cv(w, h), d = x.createImageData(w, h), L = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) L[i] = (src[i * 4] * .3 + src[i * 4 + 1] * .59 + src[i * 4 + 2] * .11) / 255 * (src[i * 4 + 3] / 255);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const l = (ii, jj) => L[((jj + h) % h) * w + ((ii + w) % w)];
        let nx = -(l(i + 1, j) - l(i - 1, j)) * k, ny = (l(i, j + 1) - l(i, j - 1)) * k, nz = 1;
        const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
        const q = (j * w + i) * 4; d.data[q] = (nx * .5 + .5) * 255; d.data[q + 1] = (ny * .5 + .5) * 255; d.data[q + 2] = (nz * .5 + .5) * 255; d.data[q + 3] = 255;
      }
      x.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso;
      if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
      return t;
    };
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

    // ---- a garden trail: everything is drawn here, so the page loads nothing extra ----
    const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vnoise = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
    };
    // draw something at x,y and again across the edges, so the texture tiles without seams
    const wrapAt = (w, h, px, py, r, fn) => { for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const X0 = px + ox, Y0 = py + oy; if (X0 + r > 0 && X0 - r < w && Y0 + r > 0 && Y0 - r < h) fn(X0, Y0); } };

    const grassC = (() => {
      const W0 = 512, [c, x] = cv(W0, W0);
      x.fillStyle = '#5f733a'; x.fillRect(0, 0, W0, W0);
      for (let i = 0; i < 70; i++) {
        const r = 30 + rnd() * 90, col = rnd() > .5 ? '120,140,70' : '60,80,35', a = .12 + rnd() * .18;
        wrapAt(W0, W0, rnd() * W0, rnd() * W0, r, (px, py) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); });
      }
      const blades = ['#7d9447', '#4d6330', '#8aa152', '#5b7337', '#a2ad5e', '#3f5528'];
      x.lineWidth = 1.2;
      for (let i = 0; i < 16000; i++) {
        const l = 4 + rnd() * 10, dx = (rnd() - .5) * 4;
        x.strokeStyle = blades[Math.floor(rnd() * blades.length)]; x.globalAlpha = .3 + rnd() * .55;
        wrapAt(W0, W0, rnd() * W0, rnd() * W0, 14, (px, py) => { x.beginPath(); x.moveTo(px, py); x.lineTo(px + dx, py - l); x.stroke(); });
      }
      x.globalAlpha = 1;
      return c;
    })();

    // stepping stones set in the grass (the gaps are see-through)
    const stoneC = (() => {
      const w = 512, h = 1024, [c, x] = cv(w, h);
      const tones = ['#cfc3a9', '#c2b497', '#d8ccb3', '#bcad90', '#cabb9e', '#b7a88c'];
      const rows = 6, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        let xx = -rnd() * 40;
        while (xx < w - 20) {
          let sw = 140 + rnd() * 120; if (w - (xx + sw) < 90) sw = w - xx;
          const x0 = xx + 10 + rnd() * 6, y0 = r * rh + 10 + rnd() * 8, x1 = xx + sw - 10 - rnd() * 6, y1 = (r + 1) * rh - 10 - rnd() * 8;
          const pts = [];
          for (let k = 0; k < 10; k++) {
            const a = k / 10 * Math.PI * 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
            const rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, j = .86 + rnd() * .14;
            const sx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), .55), sy = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), .55);
            pts.push([cx + sx * rx * j, cy + sy * ry * j]);
          }
          x.save(); x.beginPath(); pts.forEach(([px, py], k) => (k ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath();
          x.fillStyle = tones[Math.floor(rnd() * tones.length)]; x.fill(); x.clip();
          for (let k = 0; k < 500; k++) { x.fillStyle = rnd() > .5 ? 'rgba(255,250,235,.18)' : 'rgba(70,60,40,.16)'; const s = 1 + rnd() * 3; x.fillRect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), s, s); }
          const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,248,228,.22)'); g.addColorStop(1, 'rgba(60,50,30,.22)');
          x.fillStyle = g; x.fillRect(x0, y0, x1 - x0, y1 - y0);
          x.strokeStyle = 'rgba(60,52,34,.45)'; x.lineWidth = 6; x.stroke();
          x.restore();
          xx += sw;
        }
      }
      return c;
    })();

    const leafC = HQ ? (() => { // the fuller garden: a sprig of real-shaped leaves, veined and shaded
      const S0 = 512, [c, x] = cv(S0, S0);
      const greens = ['#3a5526', '#47652c', '#567634', '#64843c', '#33492a', '#728f44', '#4f6b2a'];
      x.lineCap = 'round';
      for (let b = 0; b < 7; b++) { // little twigs from the middle
        const a = b / 7 * 6.283 + rnd() * .5; x.strokeStyle = 'rgba(70,52,34,.9)'; x.lineWidth = 3 - b * .2;
        x.beginPath(); x.moveTo(S0 / 2, S0 / 2); x.quadraticCurveTo(S0 / 2 + Math.cos(a + .3) * 90, S0 / 2 + Math.sin(a + .3) * 90, S0 / 2 + Math.cos(a) * 190, S0 / 2 + Math.sin(a) * 190); x.stroke();
      }
      for (let i = 0; i < 120; i++) {
        const a = rnd() * 6.283, r = Math.pow(rnd(), .6) * 200, px = S0 / 2 + Math.cos(a) * r, py = S0 / 2 + Math.sin(a) * r;
        const L = 26 + rnd() * 22, Wd = L * (.36 + rnd() * .12), ang = a + (rnd() - .5) * 1.4;
        x.save(); x.translate(px, py); x.rotate(ang);
        let base = greens[Math.floor(rnd() * greens.length)]; if (rnd() < .07) base = rnd() < .5 ? '#8f9a3e' : '#a08a3a';
        const g = x.createLinearGradient(0, -Wd, 0, Wd); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(.5, 'rgba(255,255,220,.12)'); g.addColorStop(1, 'rgba(0,0,0,.3)');
        x.beginPath(); x.moveTo(-L, 0); x.bezierCurveTo(-L * .45, -Wd * 1.1, L * .35, -Wd, L, 0); x.bezierCurveTo(L * .35, Wd, -L * .45, Wd * 1.1, -L, 0);
        x.fillStyle = base; x.fill(); x.fillStyle = g; x.fill();
        x.strokeStyle = 'rgba(225,235,180,.35)'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-L, 0); x.lineTo(L * .9, 0); x.stroke();
        x.lineWidth = .7; x.strokeStyle = 'rgba(225,235,180,.18)';
        for (let v = -.6; v < .8; v += .28) { x.beginPath(); x.moveTo(L * v, 0); x.lineTo(L * (v + .2), -Wd * .7); x.moveTo(L * v, 0); x.lineTo(L * (v + .2), Wd * .7); x.stroke(); }
        x.restore();
      }
      return c;
    })() : (() => { // a cluster of leaves, for the trees, the bushes and the arch
      const [c, x] = cv(256, 256);
      const greens = ['#3d5a28', '#4b6a2e', '#5c7c36', '#6d8c40', '#34502a', '#7a9446'];
      for (let i = 0; i < 90; i++) {
        const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), .7) * 100, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r;
        const L = 14 + rnd() * 14, ang = rnd() * Math.PI * 2;
        x.save(); x.translate(px, py); x.rotate(ang);
        x.fillStyle = greens[Math.floor(rnd() * greens.length)];
        x.beginPath(); x.ellipse(0, 0, L, L * .42, 0, 0, Math.PI * 2); x.fill();
        x.strokeStyle = 'rgba(230,240,190,.25)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-L, 0); x.lineTo(L, 0); x.stroke();
        x.fillStyle = 'rgba(255,250,210,.14)'; x.beginPath(); x.ellipse(0, -L * .15, L * .8, L * .2, 0, 0, Math.PI * 2); x.fill();
        x.restore();
      }
      return c;
    })();
    const hedgeC = (() => {
      const [c, x] = cv(256, 256);
      x.fillStyle = '#2f4522'; x.fillRect(0, 0, 256, 256);
      const greens = ['#3d5a28', '#4b6a2e', '#5c7c36', '#34502a', '#6a8a3e'];
      for (let i = 0; i < 1400; i++) {
        const L = 4 + rnd() * 5, ang = rnd() * Math.PI;
        x.fillStyle = greens[Math.floor(rnd() * greens.length)];
        wrapAt(256, 256, rnd() * 256, rnd() * 256, 10, (px, py) => { x.save(); x.translate(px, py); x.rotate(ang); x.beginPath(); x.ellipse(0, 0, L, L * .45, 0, 0, Math.PI * 2); x.fill(); x.restore(); });
      }
      return c;
    })();
    const barkC = HQ ? (() => { // deep, ridged bark with a little lichen
      const w = 256, h = 512, [c, x] = cv(w, h);
      x.fillStyle = '#5c4835'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) { // the ridges, lit, and the fissures between them
        let px = rnd() * w; const wd = 4 + rnd() * 12;
        x.strokeStyle = `rgba(150,128,100,${.25 + rnd() * .25})`; x.lineWidth = wd;
        for (const o of [-w, 0, w]) { x.beginPath(); let yy = -20, xx = px + o; x.moveTo(xx, yy); while (yy < h + 20) { yy += 18 + rnd() * 30; xx += (rnd() - .5) * 10; x.lineTo(xx, yy); } x.stroke(); }
      }
      for (let i = 0; i < 70; i++) {
        const px = rnd() * w; x.strokeStyle = `rgba(22,15,9,${.45 + rnd() * .4})`; x.lineWidth = 1.5 + rnd() * 3.5;
        for (const o of [-w, 0, w]) { x.beginPath(); let yy = rnd() * h - 60, xx = px + o; const end = yy + 60 + rnd() * 260; x.moveTo(xx, yy); while (yy < end) { yy += 10 + rnd() * 20; xx += (rnd() - .5) * 7; x.lineTo(xx, yy); } x.stroke(); if (end > h) { x.save(); x.translate(0, -h); x.stroke(); x.restore(); } }
      }
      for (let i = 0; i < 18; i++) { const r = 4 + rnd() * 14; wrapAt(w, h, rnd() * w, rnd() * h, r, (px, py) => { x.fillStyle = `rgba(${rnd() < .5 ? '150,160,120' : '120,130,90'},${.2 + rnd() * .2})`; x.beginPath(); x.ellipse(px, py, r, r * 1.6, 0, 0, 6.283); x.fill(); }); }
      return c;
    })() : (() => {
      const [c, x] = cv(128, 256);
      x.fillStyle = '#5a4634'; x.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 260; i++) {
        const px = rnd() * 128, w = 1 + rnd() * 4;
        x.fillStyle = rnd() > .5 ? `rgba(30,22,14,${.2 + rnd() * .35})` : `rgba(160,140,110,${.1 + rnd() * .2})`;
        const y0 = rnd() * 256, l = 20 + rnd() * 120;
        x.fillRect(px, y0, w, l); if (y0 + l > 256) x.fillRect(px, y0 - 256, w, l);
      }
      return c;
    })();
    const woodC = (() => {
      const [c, x] = cv(64, 256);
      x.fillStyle = '#86633f'; x.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(50,32,16,${.08 + rnd() * .14})`; x.lineWidth = 1; const gx = rnd() * 64; x.beginPath(); x.moveTo(gx, 0); x.bezierCurveTo(gx + 3, 90, gx - 3, 170, gx, 256); x.stroke(); }
      return c;
    })();
    const softC = (stops, w = 256, h = 256) => {
      const [c, x] = cv(w, h);
      const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, w, h);
      return c;
    };
    const dappleC = (() => { // leaf shade on the ground, with sun coming through the gaps
      const W0 = 512, [c, x] = cv(W0, W0);
      for (let i = 0; i < 34; i++) {
        const r = 40 + rnd() * 100;
        wrapAt(W0, W0, rnd() * W0, rnd() * W0, r, (px, py) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(22,28,12,.62)'); g.addColorStop(.7, 'rgba(22,28,12,.4)'); g.addColorStop(1, 'rgba(22,28,12,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); });
      }
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 90; i++) {
        const r = 5 + rnd() * 20;
        wrapAt(W0, W0, rnd() * W0, rnd() * W0, r, (px, py) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); });
      }
      x.globalCompositeOperation = 'source-over';
      return c;
    })();
    const shaftC = (() => { // a beam of late sun in the haze
      const [c, x] = cv(64, 256);
      const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,214,150,0)'); g.addColorStop(.35, 'rgba(255,214,150,.85)'); g.addColorStop(.75, 'rgba(255,214,150,.5)'); g.addColorStop(1, 'rgba(255,214,150,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 256);
      x.globalCompositeOperation = 'destination-in';
      const h2 = x.createLinearGradient(0, 0, 64, 0); h2.addColorStop(0, 'rgba(0,0,0,0)'); h2.addColorStop(.5, 'rgba(0,0,0,1)'); h2.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = h2; x.fillRect(0, 0, 64, 256);
      return c;
    })();
    const treelineC = (() => { // far-off trees in two hazy layers
      const [c, x] = cv(1024, 256);
      const layer = (fill, base, amp, n) => {
        x.fillStyle = fill; x.fillRect(0, base + 40, 1024, 256);
        for (let i = 0; i < n; i++) {
          const r = 16 + rnd() * 40, px = rnd() * 1024, py = base + 40 - rnd() * amp - (Math.sin(px / 160) * .5 + .5) * 26;
          for (const o of [-1024, 0, 1024]) { x.beginPath(); x.arc(px + o, py + r * .6, r, 0, Math.PI * 2); x.fill(); }
        }
      };
      layer('#b3a683', 70, 60, 110);
      layer('#86855c', 120, 50, 120);
      const g = x.createLinearGradient(0, 150, 0, 256); g.addColorStop(0, 'rgba(60,72,42,0)'); g.addColorStop(1, 'rgba(60,72,42,.5)');
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 150, 1024, 106); x.globalCompositeOperation = 'source-over';
      return c;
    })();
    const dotC = softC([[0, 'rgba(255,246,214,1)'], [.4, 'rgba(255,240,200,.6)'], [1, 'rgba(255,240,200,0)']], 64, 64);

    // ---- sky, haze and the late-afternoon sun ----
    const hazeC = new THREE.Color('#2b2a1d'); // dusk haze, dark and moody
    const scene = new THREE.Scene();
    const sunDir = new V3(.55, .5, -.85).normalize(); // a low golden-hour sun, ahead and to the right
    scene.background = hazeC;
    scene.fog = new THREE.Fog(hazeC, 10, 58);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vP;
        void main(){
          float h = clamp(vP.y, 0.0, 1.0);
          vec3 hor = vec3(0.420, 0.300, 0.190), mid = vec3(0.190, 0.170, 0.135), top = vec3(0.060, 0.075, 0.085);
          vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h));
          c = mix(c, top, smoothstep(0.18, 0.75, h));
          vec3 sd = normalize(vec3(0.55, 0.5, -0.85));
          float s = max(dot(normalize(vP), sd), 0.0);
          c += vec3(1.0, 0.62, 0.32) * (pow(s, 4.0) * 0.16 + pow(s, 60.0) * 0.45);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    sky.renderOrder = -10;
    scene.add(sky);
    scene.add(new THREE.HemisphereLight('#b9a681', '#24230f', HQ ? .45 : .62));
    if (HQ) { // the warm sky and the grass below light the garden from every side
      const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
      es.add(new THREE.Mesh(sky.geometry, sky.material));
      es.add(new THREE.Mesh(new THREE.SphereGeometry(90, 24, 8, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5), new THREE.MeshBasicMaterial({ color: '#6b6334', side: THREE.BackSide })));
      scene.environment = pm.fromScene(es, .02, .1, 250).texture; scene.environmentIntensity = .35;
      pm.dispose();
    }
    const sun = new THREE.DirectionalLight('#ff9a52', 2.6);
    const glow = new THREE.DirectionalLight('#ffcf9a', .3); glow.position.set(-.5, .6, 1); scene.add(glow); // warm bounce on the faces turned away from the sun
    sun.castShadow = true;
    {
      const sz = isTouch ? 2048 : Math.min(4096, renderer.capabilities.maxTextureSize);
      sun.shadow.mapSize.set(sz, sz);
      const c = sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 1; c.far = 110;
      sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
    }
    scene.add(sun, sun.target);

    const X = 3.2, EYE = 1.6, zFront = 3.4;
    const sideZ = (i) => -2.0 - i * 2.5; // the first pair is close enough to see from the start of the trail
    const zBack = sideZ(N - 1) - 4.6;
    const L = zFront - zBack, zMid = (zFront + zBack) / 2;
    const zNear = zFront + 8, zFar = zBack - 14; // how far the garden reaches
    sun.target.position.set(0, 0, (zFront + zBack) / 2 - 4); sun.position.copy(sun.target.position).addScaledVector(sunDir, 50);
    // the fuller garden lights everything physically (with the sky around it); the lighter one keeps it simple
    const lam = (o, pbr) => (HQ ? new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, ...o, ...pbr }) : new THREE.MeshLambertMaterial(o));
    const NS = (k) => new THREE.Vector2(k, k);
    const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    const add = (m, x, y, z, ry = 0, rx = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); scene.add(m); return m; };
    const lift = (m, f = -1) => { m.polygonOffset = true; m.polygonOffsetFactor = f; m.polygonOffsetUnits = f * 4; return m; };
    const D = 1 + (isTouch ? 0 : 1); // a phone gets about half as many plants

    // swaying in the breeze: bends each plant more toward its tip
    const windU = { value: 0 };
    const sway = (m, amp, rigid, freq = 1) => {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uT = windU;
        sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <project_vertex>', `
          vec4 wp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          float hh = max(wp.y - ${rigid.toFixed(3)}, 0.0);
          float kk = hh * hh * ${amp.toFixed(5)};
          float ph = wp.x * 0.37 + wp.z * 0.23;
          float tt = uT * ${freq.toFixed(3)};
          float gust = 0.55 + 0.45 * sin(tt * 0.45 + wp.z * 0.06 - wp.x * 0.03);
          wp.x += kk * gust * (sin(tt * 1.7 + ph) + 0.35 * sin(tt * 3.9 + ph * 2.3));
          wp.z += kk * gust * 0.6 * cos(tt * 1.3 + ph * 1.4);
          vec4 mvPosition = modelViewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;`);
      };
      m.customProgramCacheKey = () => `sway${amp}|${rigid}|${freq}`;
      return m;
    };
    const M4 = THREE.Matrix4, Qt = THREE.Quaternion, Eu = THREE.Euler;
    const mk = (p, q, s) => new M4().compose(p, q, s);
    const qE = (x, y, z, o = 'XYZ') => new Qt().setFromEuler(new Eu(x, y, z, o));
    const UP = new V3(0, 1, 0);
    function inst(geo, mat, list) { // list of [matrix, color?]
      if (!list.length) return null;
      const m = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([mx, c], i) => { m.setMatrixAt(i, mx); if (c) m.setColorAt(i, c); });
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.frustumCulled = false; scene.add(m); return m;
    }
    const col = (hex, v = .08) => { const c = new THREE.Color(hex); const k = 1 - v + rnd() * 2 * v; return c.multiplyScalar(k); };

    // ground, with gentle colour drifts so the grass doesn't look tiled
    {
      const gw = 90, gl = zNear - zFar + 40;
      const g = new THREE.PlaneGeometry(gw, gl, 60, 120); g.rotateX(-Math.PI / 2); g.translate(0, 0, (zNear + zFar) / 2);
      const p = g.attributes.position, cs = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), n = vnoise(x * .13, z * .13), n2 = vnoise(x * .05 + 9, z * .05);
        const k = .78 + .34 * n;
        cs[i * 3] = k * (.95 + .12 * n2); cs[i * 3 + 1] = k; cs[i * 3 + 2] = k * (.9 + .1 * n2);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cs, 3));
      const m = new THREE.Mesh(g, lam({ map: tex(grassC, [gw / 3.2, gl / 3.2]), vertexColors: true }, HQ && { roughness: .97, normalMap: nrm(grassC, [gw / 3.2, gl / 3.2], 4), normalScale: NS(.9) }));
      m.userData.noCast = true; scene.add(m);
    }
    // the trail of stepping stones
    // In the fuller garden each stone is a real slab: its own worn outline, bevelled edges and
    // a speckled face, set a little into the lawn, with the earth worn bare between them.
    function buildStones() {
      const stoneTex = (() => {
        const W0 = 512, [c, x] = cv(W0, W0);
        x.fillStyle = '#d9d2c2'; x.fillRect(0, 0, W0, W0);
        for (let i = 0; i < 60; i++) { // soft blotches of weathering
          const r = 20 + rnd() * 70, a = .05 + rnd() * .1, dark = rnd() < .55;
          wrapAt(W0, W0, rnd() * W0, rnd() * W0, r, (px, py) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, dark ? `rgba(80,70,50,${a})` : `rgba(255,252,240,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); });
        }
        for (let i = 0; i < 9000; i++) { // the grain of the stone
          const s0 = .6 + rnd() * 1.8, v = rnd();
          x.fillStyle = v < .5 ? `rgba(60,52,40,${.12 + rnd() * .25})` : v < .85 ? `rgba(255,250,236,${.12 + rnd() * .3})` : `rgba(120,96,70,${.2 + rnd() * .2})`;
          wrapAt(W0, W0, rnd() * W0, rnd() * W0, 3, (px, py) => x.fillRect(px, py, s0, s0));
        }
        for (let i = 0; i < 26; i++) { // a little lichen
          const r = 3 + rnd() * 9;
          wrapAt(W0, W0, rnd() * W0, rnd() * W0, r, (px, py) => { x.fillStyle = `rgba(${rnd() < .5 ? '170,168,120' : '120,130,80'},${.18 + rnd() * .2})`; x.beginPath(); x.arc(px, py, r, 0, 6.283); x.fill(); });
        }
        return c;
      })();
      const pos = [], nor = [], uv = [], colr = [], cC = new THREE.Color();
      const tones = ['#d8cdb4', '#cbbf9f', '#ddd3bd', '#c4b597', '#d0c3a6', '#bfb194'];
      const z0 = zBack + 2.3, z1 = zNear - 1.5;
      for (let z = z1; z > z0; z -= .76 + rnd() * .1) {
        let x = -PATHW / 2 + .05 + rnd() * .06;
        while (x < PATHW / 2 - .3) {
          let w = .6 + rnd() * .42; if (PATHW / 2 - (x + w) < .42) w = PATHW / 2 - .05 - x;
          const d = .5 + rnd() * .16, shp = new THREE.Shape(), K = 16;
          for (let k = 0; k < K; k++) {
            const a = k / K * Math.PI * 2, j = .9 + rnd() * .1, ca = Math.cos(a), sa = Math.sin(a);
            const px = Math.sign(ca) * Math.pow(Math.abs(ca), .45) * (w / 2 - .04) * j, py = Math.sign(sa) * Math.pow(Math.abs(sa), .45) * (d / 2 - .04) * j;
            if (k) shp.lineTo(px, py); else shp.moveTo(px, py);
          }
          shp.closePath();
          const g = new THREE.ExtrudeGeometry(shp, { depth: .035, bevelEnabled: true, bevelThickness: .022, bevelSize: .035, bevelSegments: 3, curveSegments: 2 });
          g.rotateX(-Math.PI / 2);
          const cx = x + w / 2 + (rnd() - .5) * .04, cz = z + (rnd() - .5) * .12;
          g.applyMatrix4(mk(new V3(cx, -.035 + rnd() * .012, cz), qE((rnd() - .5) * .05, (rnd() - .5) * .22, (rnd() - .5) * .05), new V3(1, 1, 1)));
          const P = g.attributes.position, Nn = g.attributes.normal;
          cC.set(tones[Math.floor(rnd() * tones.length)]).multiplyScalar(.8 + rnd() * .1);
          const ou = rnd() * 7, ov = rnd() * 7;
          for (let i = 0; i < P.count; i++) {
            pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i));
            uv.push((P.getX(i) - cx) * .9 + ou, (P.getZ(i) - cz) * .9 + ov + P.getY(i) * .9);
            const edge = Math.max(0, Math.min(1, (P.getY(i) + .03) / .06)); // darker where the stone meets the soil
            colr.push(cC.r * (.7 + .3 * edge), cC.g * (.7 + .3 * edge), cC.b * (.68 + .32 * edge));
          }
          g.dispose();
          x += w + .07 + rnd() * .06;
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
      const st = new THREE.Mesh(g, lam({ map: tex(stoneTex, [1, 1]), vertexColors: true }, { roughness: .88, normalMap: nrm(stoneTex, [1, 1], 5), normalScale: NS(.8) }));
      st.userData.noCast = true; scene.add(st);
      // bare, trodden earth along the trail, fading into the lawn at its edges
      const soil = (() => {
        const w = 256, h = 512, [c, x] = cv(w, h);
        x.fillStyle = '#6f5c3f'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) { const r = 10 + rnd() * 40; wrapAt(w, h, rnd() * w, rnd() * h, r, (px, py) => { const g2 = x.createRadialGradient(px, py, 0, px, py, r); g2.addColorStop(0, rnd() < .5 ? 'rgba(50,40,24,.3)' : 'rgba(150,128,90,.25)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(px - r, py - r, 2 * r, 2 * r); }); }
        for (let i = 0; i < 2600; i++) { const s0 = .8 + rnd() * 2.6; x.fillStyle = rnd() < .5 ? `rgba(190,172,140,${.2 + rnd() * .4})` : `rgba(40,32,20,${.2 + rnd() * .3})`; wrapAt(w, h, rnd() * w, rnd() * h, 3, (px, py) => x.fillRect(px, py, s0, s0 * (.6 + rnd() * .6))); }
        x.lineWidth = 1.1;
        for (let i = 0; i < 900; i++) { const l = 3 + rnd() * 8; x.strokeStyle = ['#6d8040', '#55692f', '#8a9a52'][Math.floor(rnd() * 3)]; x.globalAlpha = .35 + rnd() * .4; const px = rnd() * w, py = rnd() * h, k = Math.min(px, w - px) / (w / 2); if (rnd() > .35 + k * .6) { x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 3, py - l); x.stroke(); } }
        x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in';
        const e = x.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(.22, 'rgba(0,0,0,.7)'); e.addColorStop(.5, 'rgba(0,0,0,.82)'); e.addColorStop(.78, 'rgba(0,0,0,.7)'); e.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = e; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
        return c;
      })();
      const len = zNear - zBack - 1;
      const sm = lift(lam({ map: tex(soil, [1, len / 3]), transparent: true, depthWrite: false, vertexColors: true }, { roughness: 1 }));
      const sg = new THREE.PlaneGeometry(PATHW + .7, len, 1, 40), sP = sg.attributes.position, sA = new Float32Array(sP.count * 4);
      for (let i = 0; i < sP.count; i++) { // the worn earth thins out where the stones stop, into the lawn by the arch
        const fromFar = len / 2 - sP.getY(i);
        sA.set([1, 1, 1, Math.max(0, Math.min(1, (fromFar - .6) / 1.6))], i * 4);
      }
      sg.setAttribute('color', new THREE.BufferAttribute(sA, 4));
      const sp = add(new THREE.Mesh(sg, sm), 0, .004, (zNear + zBack) / 2 + .5, 0, -Math.PI / 2);
      sp.userData.noCast = true; sp.renderOrder = -1;
    }
    const PATHW = 2.4;
    if (HQ) buildStones(); else {
      const len = zNear - zBack - 4;
      const t = tex(stoneC, [1, len / 4.8]);
      const m = add(plane(PATHW, len, lift(lam({ map: t, alphaTest: .5 }))), 0, .006, zBack + 4 + len / 2 - 4, 0, -Math.PI / 2);
      m.position.z = (zNear + zBack) / 2; m.userData.noCast = true;
    }
    // far trees all around, so the garden reads as a clearing in a wood
    {
      const m = new THREE.MeshBasicMaterial({ map: tex(treelineC, [3, 1]), alphaTest: .5 });
      const len = zNear - zFar + 60;
      add(plane(len, 18, m), -40, 7, (zNear + zFar) / 2, Math.PI / 2);
      add(plane(len, 18, m), 40, 7, (zNear + zFar) / 2, -Math.PI / 2);
      const m2 = m.clone(); m2.map = tex(treelineC, [3, 1]);
      add(plane(84, 18, m2), 0, 7, zFar - 10);
    }

    // ---- trees: a pair beside every photo, a second row leaning over the trail, and woods beyond ----
    const leafMap = tex(leafC);
    const canopy = [], wood = [], bole = [], trunks = [];
    const woodG = new THREE.CylinderGeometry(.6, 1, 1, 8, 4); woodG.translate(0, .5, 0);
    const trunkG = new THREE.CylinderGeometry(.87, 1, 1, 12, 1); trunkG.translate(0, .5, 0);
    const limb = (a, b, r) => {
      const d = new V3().subVectors(b, a), len = d.length();
      wood.push([mk(a, new Qt().setFromUnitVectors(UP, d.normalize()), new V3(r, len, r))]);
    };
    const leafTints = HQ ? ['#ffffff', '#e8f0d8', '#d4e0c0', '#fff2cc', '#c8d6b4', '#b9c8a0', '#a8ba8e', '#f2e6b8'] : ['#ffffff', '#e8f0d8', '#d4e0c0', '#fff2cc', '#c8d6b4'];
    const cluster = (c, n, rx, ry, rz, list, sMin, sMax, yMin = 0) => {
      for (let k = 0; k < n; k++) {
        const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, rr = Math.cbrt(rnd()), s2 = Math.sqrt(1 - u * u);
        const p = new V3(c.x + rx * rr * s2 * Math.cos(th), Math.max(yMin, c.y + ry * rr * u), c.z + rz * rr * s2 * Math.sin(th));
        const s = sMin + rnd() * (sMax - sMin);
        const lc = col(leafTints[Math.floor(rnd() * leafTints.length)], .1);
        if (HQ) lc.multiplyScalar(.6 + .26 * rr + .16 * (u * .5 + .5)); // leaves deep inside a cluster, and on its underside, sit in their own shade
        list.push([mk(p, qE(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3), new V3(s, s, s)), lc]);
      }
    };
    const qb = (a, c, b, t) => new V3().copy(a).multiplyScalar((1 - t) * (1 - t)).addScaledVector(c, 2 * (1 - t) * t).addScaledVector(b, t * t);
    // a tree with a gently curved, tapering trunk, roots, and branches ending in leaf clusters
    function tree(base, h, lean, r0, o) {
      const top = new V3(base.x + lean.x, h, base.z + lean.z);
      const ctrl = base.clone().lerp(top, .45).add(new V3((rnd() - .5) * .8, 0, (rnd() - .5) * .8));
      const at = (t) => qb(base, ctrl, top, t), S = 6;
      let prev = base.clone().setY(-.1), r = r0;
      for (let k = 1; k <= S; k++) {
        const p = at(k / S), d = new V3().subVectors(p, prev), len = d.length();
        bole.push([mk(prev, new Qt().setFromUnitVectors(UP, d.normalize()), new V3(r, len * 1.04, r)), col('#ffffff', .1)]);
        prev = p; r *= .87;
      }
      for (let k = 0; k < 4; k++) { // roots
        const a = k * 1.6 + rnd();
        limb(base.clone().setY(.55), base.clone().add(new V3(Math.cos(a) * r0 * 2.8, -.06, Math.sin(a) * r0 * 2.8)), r0 * .5);
      }
      const ends = [top.clone().add(new V3(lean.x * .25, .6, lean.z * .25))], mids = [];
      for (let b = 0; b < o.br; b++) {
        const t = o.t0 + rnd() * (.92 - o.t0), p = at(t);
        const sd = o.sd || (rnd() < .5 ? -1 : 1), toward = b < o.inward ? -sd : sd, reach = o.reach * (.6 + rnd() * .6);
        const end = new V3(p.x + toward * reach, p.y + 1 + rnd() * 1.2, p.z + (o.zb || 0) * rnd() * 1.2 + (rnd() - .5) * o.reach * .9);
        const mid = p.clone().lerp(end, .5).add(new V3((rnd() - .5) * .5, .3 + rnd() * .3, (rnd() - .5) * .5));
        const rb = r0 * Math.pow(.87, t * S) * (.55 + rnd() * .15);
        limb(p, mid, rb); limb(mid, end, rb * .6);
        ends.push(end); mids.push(mid);
      }
      ends.forEach((e) => cluster(e, o.cards, o.spread * 1.1, o.spread * .55, o.spread, canopy, o.cmin, o.cmax, o.minY));
      mids.forEach((e) => cluster(e, Math.ceil(o.cards * .35), o.spread * .55, o.spread * .35, o.spread * .55, canopy, o.cmin * .8, o.cmax * .8, o.minY - .2));
      trunks.push({ x: base.x, z: base.z, r: r0 * 2.4 + .25 });
    }
    // a trunk on either side of every photo, so each one stands between two trees
    for (let i = 0; i < N; i++) {
      const pw = 1.82 * pics[i].width / pics[i].height, sd = i % 2 === 0 ? -1 : 1, z = sideZ(i);
      const near = { br: 4, inward: 3, t0: .64, reach: 2.4, cards: 13 * D + 4, spread: 1.6, cmin: .9, cmax: 1.6, minY: 3.2 };
      tree(new V3(sd * (3.5 + rnd() * .2), 0, z - pw / 2 - .55 - rnd() * .15), 4.9 + rnd() * .9, new V3(-sd * (.5 + rnd() * .6), 0, -.2 - rnd() * .3), .27 + rnd() * .07, { ...near, sd, zb: -1 });
      tree(new V3(sd * (3.95 + rnd() * .3), 0, z + pw / 2 + .5 + rnd() * .2), 4.7 + rnd() * .9, new V3(-sd * (.6 + rnd() * .6), 0, .1 + rnd() * .3), .25 + rnd() * .07, { ...near, sd, zb: 1 });
    }
    // at the start of the trail, before the first photo, and past the last
    for (const sd of [-1, 1]) for (const z of [zFront + 1.5, zFront + 5.5, zBack + 1.2]) {
      tree(new V3(sd * (3.6 + rnd() * .5), 0, z + (rnd() - .5)), 4.8 + rnd(), new V3(-sd * (.6 + rnd() * .6), 0, 0), .26 + rnd() * .06,
        { br: 4, inward: 3, t0: .6, reach: 2.4, cards: 13 * D + 4, spread: 1.6, cmin: .9, cmax: 1.6, minY: 3.2, sd });
    }
    // a second row a little further out, leaning in over the first
    for (const sd of [-1, 1]) {
      for (let z = zNear - 1 - (sd > 0 ? 2.4 : 0); z > zFar + 2; z -= 4.2 + rnd() * 1.4) {
        tree(new V3(sd * (6.6 + rnd() * 2.6), 0, z + (rnd() - .5) * 1.2), 5.2 + rnd() * 1.4, new V3(-sd * (1.1 + rnd()), 0, (rnd() - .5) * .6), .2 + rnd() * .1,
          { br: 3, inward: 2, t0: .6, reach: 2.4, cards: 12 * D + 4, spread: 1.7, cmin: .9, cmax: 1.7, minY: 3.4, sd });
      }
    }
    // the woods all around, so the garden sits in a forest that fades into the haze
    const wood3 = { br: 4, inward: 2, t0: .5, reach: 2.6, cards: 7 * D + 4, spread: 2.2, cmin: 1.4, cmax: 2.5, minY: 3.6, sd: 0 };
    for (const sd of [-1, 1]) for (let k = 0, n = 13 + 9 * D; k < n; k++) {
      const x = sd * (10.5 + rnd() * 15), z = zNear + 6 - rnd() * (zNear + 12 - zFar);
      tree(new V3(x, 0, z), 6.2 + rnd() * 3, new V3((rnd() - .5), 0, (rnd() - .5)), .28 + rnd() * .16, wood3);
    }
    for (let k = 0, n = 5 + 4 * D; k < n; k++) { // behind the arch
      const x = (rnd() - .5) * 22, z = zBack - 4.5 - rnd() * (zBack - 2 - zFar);
      tree(new V3(x, 0, z), 6.2 + rnd() * 3, new V3((rnd() - .5), 0, (rnd() - .5)), .28 + rnd() * .16, wood3);
    }
    const barkM = lam({ map: tex(barkC, [1, 1]), color: HQ ? '#bdb5a8' : '#b7a896' }, HQ && { roughness: .95, normalMap: nrm(barkC, [1, 1], 6), normalScale: NS(1.2) });
    inst(woodG, barkM, wood);
    inst(trunkG, lam({ map: tex(barkC, [2, 3]), color: HQ ? '#b3ab9e' : '#a99a88' }, HQ && { roughness: .95, normalMap: nrm(barkC, [2, 3], 6), normalScale: NS(1.2) }), bole);
    if (HQ) { // the ground darkens where each trunk meets it, the way it does under a real tree
      const [c, x] = cv(128, 128), g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.45, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const aoG = new THREE.PlaneGeometry(1, 1); aoG.rotateX(-Math.PI / 2);
      const aoM = lift(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#2a2410', transparent: true, depthWrite: false, opacity: .55 }), -2);
      const ao = inst(aoG, aoM, trunks.map((t) => [mk(new V3(t.x, .025, t.z), new Qt(), new V3(t.r * 2.2, 1, t.r * 2.2))]));
      ao.castShadow = ao.receiveShadow = false; ao.userData.noCast = true;
    }
    const cardG = new THREE.PlaneGeometry(1, 1);
    const leafM = (amp, rigid, freq) => sway(lam({ map: leafMap, alphaTest: .5, side: THREE.DoubleSide, emissive: '#1c2612' }, HQ && { roughness: .62, emissive: '#2a3312' }), amp, rigid, freq);
    // only some of the leaves block the sun, so the shade is dappled with light
    const thinShade = (keep) => {
      const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafMap, alphaTest: .5, side: THREE.DoubleSide });
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
          float hk = fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
          if (hk > ${keep.toFixed(2)}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
      };
      m.customProgramCacheKey = () => 'thin' + keep; return m;
    };
    inst(cardG, leafM(.006, 3.2, .7), canopy).customDepthMaterial = thinShade(.5);

    // light coming down through the leaves
    const shaftM = new THREE.MeshBasicMaterial({ map: tex(shaftC), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .26, fog: false });
    for (let z = zFront - 3; z > zBack + 1; z -= 5.5) {
      const m = add(plane(1.3 + rnd() * .8, 10, shaftM), (rnd() - .5) * 3.4, 4.2, z + (rnd() - .5) * 2);
      m.rotation.z = -.42;
    }

    // ---- the flowers: tulips, calla lilies and peonies, in drifts ----
    const tulipG = (() => {
      const pts = [[0, 0], [.016, .004], [.027, .014], [.033, .03], [.034, .047], [.031, .062], [.026, .074], [.021, .084]].map(([r, y]) => new THREE.Vector2(r, y));
      const g = new THREE.LatheGeometry(pts, 12), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.atan2(z, x), f = y / .084, k = 1 + .1 * Math.cos(3 * th) * f;
        p.setXYZ(i, x * k, y + .009 * Math.max(0, Math.cos(3 * th)) * f * f, z * k);
      }
      g.scale(1.35, 1.35, 1.35); g.computeVertexNormals(); return g;
    })();
    const callaG = (() => {
      const pts = [[.003, 0], [.007, .025], [.012, .05], [.019, .075], [.03, .097], [.043, .112], [.053, .12]].map(([r, y]) => new THREE.Vector2(r, y));
      const g = new THREE.LatheGeometry(pts, 14), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.atan2(z, x), f = y / .12, lip = (1 + Math.cos(th)) / 2, k = 1 + .25 * lip * f * f;
        p.setXYZ(i, x * k, y + .05 * lip * f * f - .025 * (1 - lip) * f * f, z * k);
      }
      g.scale(1.3, 1.3, 1.3); g.computeVertexNormals(); return g;
    })();
    const spadixG = new THREE.CylinderGeometry(.004, .006, .085, 5); spadixG.translate(0, .05, 0);
    // a peony: a ruffled heart of petals sitting in a cup of wider outer petals
    const shade = (g, f) => { // vertex colours, so petals are paler at the tips and deeper inside
      const p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = k; c[i * 3 + 1] = k * .97; c[i * 3 + 2] = k * .97; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
    };
    const peonyG = (() => {
      const g = new THREE.IcosahedronGeometry(.06, 2), p = g.attributes.position, v = new V3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); const n = v.clone().normalize();
        const ruf = .86 + .2 * Math.sin(n.x * 23 + n.z * 7 + n.y * 5) * Math.cos(n.y * 19 - n.x * 11 + n.z * 13);
        v.multiplyScalar(ruf); if (v.y < 0) v.y *= .45; if (v.y > .03) v.y = .03 + (v.y - .03) * .7;
        p.setXYZ(i, v.x, v.y + .045, v.z);
      }
      g.computeVertexNormals();
      return shade(g, (x, y, z) => .82 + .3 * Math.min(1, Math.max(0, (y - .03) / .06)) - .12 * Math.max(0, 1 - Math.hypot(x, z) / .025) * (y > .07 ? 1 : 0));
    })();
    const cupG = (() => {
      const pts = [[.004, 0], [.03, .006], [.058, .02], [.078, .042], [.088, .066], [.09, .08]].map(([r, y]) => new THREE.Vector2(r, y));
      const g = new THREE.LatheGeometry(pts, 35), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.atan2(z, x), f = y / .08;
        const lobe = Math.pow(Math.abs(Math.cos(3.5 * th)), .6); // seven outer petals with notches between
        const k = 1 + .08 * lobe * f;
        p.setXYZ(i, x * k, y * (1 - .35 * (1 - lobe) * f * f), z * k);
      }
      g.computeVertexNormals();
      return shade(g, (x, y) => .62 + .42 * Math.min(1, y / .07));
    })();
    const stemG = new THREE.CylinderGeometry(.006, .009, 1, 5, 4, true); stemG.translate(0, .5, 0);
    const strapG = (() => { // a long leaf that bends outward
      const g = new THREE.PlaneGeometry(1, 1, 1, 7); g.translate(0, .5, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), w = y < .18 ? .45 + y / .18 * .55 : 1 - Math.pow((y - .18) / .82, 1.7);
        p.setXYZ(i, p.getX(i) * w, y, .32 * y * y);
      }
      g.computeVertexNormals(); return g;
    })();
    const tuftG = (() => { // a tuft of grass blades
      const pos = [];
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * Math.PI * 2 + rnd(), h = .18 + rnd() * .16, ox = Math.cos(a), oz = Math.sin(a), w = .012;
        const bx = ox * .02, bz = oz * .02, tx = ox * (.05 + rnd() * .05), tz = oz * (.05 + rnd() * .05);
        pos.push(bx - oz * w, 0, bz + ox * w, bx + oz * w, 0, bz - ox * w, tx, h, tz);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
    })();

    const PAL = {
      tulip: ['#6a1a26', '#5e1621', '#b98a8c', '#efe1c6', '#e4b7ad', '#c4865a', '#a8707d'],
      calla: ['#f3ead6', '#f3ead6', '#f6efdf', '#5e1621', '#e4b7ad', '#d9b08a'],
      peony: ['#e8bcb4', '#f2e2cf', '#c59aa0', '#6e1a26', '#d9a189', '#ead0c6'],
    };
    const greens = ['#4d6a2c', '#58772f', '#466226', '#61803a'];
    const L_stem = [], L_leaf = [], L_tulip = [], L_calla = [], L_spadix = [], L_peony = [], L_bush = [], L_tuft = [];
    const pick = (arr, n) => arr[Math.min(arr.length - 1, Math.floor(n * arr.length))];
    const clearings = []; // around each easel and the sign, so nothing hides the photos
    const blocked = (x, z) => Math.abs(x) < PATHW / 2 + .15 || clearings.some((c) => Math.abs(x - c.x) < c.rx && Math.abs(z - c.z) < c.rz)
      || trunks.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < t.r * t.r);
    const plantStem = (b, h, tilt) => {
      const q = qE(tilt[0], 0, tilt[1]);
      L_stem.push([mk(b, q, new V3(1, h, 1)), col(pick(greens, rnd()), .06)]);
      return { top: new V3(0, h, 0).applyQuaternion(q).add(b), q };
    };
    const leafAt = (b, w, h, ry, lean) => L_leaf.push([mk(b, qE(lean, ry, 0), new V3(w, h, h)), col(pick(greens, rnd()), .1)]);
    function plant(x, z) {
      const kind = vnoise(x * .22 + 3, z * .22), cn = vnoise(x * .35 + 17, z * .35 - 4), far = Math.min(1, Math.max(0, (Math.abs(x) - 2) / 8));
      const big = 1 + far * .35, b = new V3(x, 0, z);
      if (kind < .36) {
        const h = (.38 + rnd() * .2) * big, { top, q } = plantStem(b, h, [(rnd() - .5) * .2, (rnd() - .5) * .2]);
        L_tulip.push([mk(top, q.multiply(qE((rnd() - .5) * .2, rnd() * 6.3, 0, 'YXZ')), new V3(big, big, big)), col(rnd() < .85 ? pick(PAL.tulip, cn) : pick(PAL.tulip, rnd()))]);
        const ry = rnd() * 6.3; leafAt(b, .07, (.22 + rnd() * .1) * big, ry, .1); leafAt(b, .06, (.18 + rnd() * .1) * big, ry + 2.6, .1);
      } else if (kind < .64) {
        const h = (.5 + rnd() * .25) * big, { top, q } = plantStem(b, h, [(rnd() - .5) * .25, (rnd() - .5) * .25]);
        const hq = q.multiply(qE(.5 + rnd() * .3, rnd() * 6.3, 0, 'YXZ'));
        const m = mk(top, hq, new V3(big, big, big));
        L_calla.push([m, col(rnd() < .85 ? pick(PAL.calla, cn) : pick(PAL.calla, rnd()), .05)]);
        L_spadix.push([m]);
        leafAt(b, .13, (.28 + rnd() * .12) * big, rnd() * 6.3, .15);
      } else {
        // a peony bush: a mound of leaves with a few big blooms
        const blooms = 1 + Math.floor(rnd() * 3), c = pick(PAL.peony, cn);
        for (let k = 0; k < blooms; k++) {
          const bb = new V3(x + (rnd() - .5) * .3, 0, z + (rnd() - .5) * .3);
          const h = (.42 + rnd() * .2) * big, { top, q } = plantStem(bb, h, [(rnd() - .5) * .3, (rnd() - .5) * .3]);
          const s = (.9 + rnd() * .35) * big;
          L_peony.push([mk(top, q.multiply(qE((rnd() - .5) * .4, rnd() * 6.3, 0, 'YXZ')), new V3(s, s * .9, s)), col(rnd() < .85 ? c : pick(PAL.peony, rnd()), .07)]);
        }
        cluster(new V3(x, .26 * big, z), 3 + D, .26, .14, .26, L_bush, .26 * big, .4 * big, .08);
      }
    }

    // ---- the photos, on easels along the trail ----
    const labelCv = [], labelTex = [];
    const drawLabel = (i) => {
      const x = labelCv[i].getContext('2d'), w = 512, h = 300;
      x.fillStyle = '#fbf6ec'; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(93,90,48,.55)'; x.lineWidth = 3; x.strokeRect(14, 14, w - 28, h - 28);
      x.fillStyle = '#322f14'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '96px "Pinyon Script", cursive'; x.fillText(cap(i), w / 2, h * .44, w - 60);
      x.fillStyle = '#6e1a26'; x.font = '600 30px "Cormorant Garamond", Georgia, serif';
      x.fillText(`${i + 1} · ${N}`, w / 2, h * .78);
      if (labelTex[i]) labelTex[i].needsUpdate = true;
    };
    const woodM = lam({ map: tex(woodC) }, HQ && { roughness: .78, normalMap: nrm(woodC, null, 3) });
    const frameM = lam({ color: '#8a6a3d' }, { roughness: .45 }), creamM = lam({ color: '#f6eee0' }, { roughness: .95 });
    const beam = (g, a, b, t) => {
      const d = new V3().subVectors(b, a), m = box(t, d.length(), t, woodM);
      m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); g.add(m); return m;
    };
    const spots = [];
    for (let i = 0; i < N; i++) {
      const pc = pics[i], asp = pc.width / pc.height;
      const ph = 1.82, pw = ph * asp, left = i % 2 === 0;
      const s = { x: left ? -X : X, z: sideZ(i), ry: left ? Math.PI / 2 : -Math.PI / 2, y: 1.78, pw, ph, left };
      spots.push(s);
      clearings.push({ x: s.x, z: s.z, rx: 1.25, rz: pw / 2 + .85 });
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z); g.rotation.y = s.ry;
      // the easel: two front legs, a back leg, a ledge and a clamp
      const yb = s.y - ph / 2 - .17, yt = s.y + ph / 2 + .12, lx = pw / 2 * .62;
      beam(g, new V3(-lx - .32, 0, .3), new V3(-.12, yt + .25, -.06), .06);
      beam(g, new V3(lx + .32, 0, .3), new V3(.12, yt + .25, -.06), .06);
      beam(g, new V3(0, 0, -1.0), new V3(0, yt + .05, -.1), .05);
      const ledge = box(pw + .5, .05, .16, woodM); ledge.position.set(0, yb, .2); g.add(ledge);
      const lip = box(pw + .5, .07, .02, woodM); lip.position.set(0, yb + .05, .28); g.add(lip);
      const clamp = box(.24, .07, .14, woodM); clamp.position.set(0, yt, .1); g.add(clamp);
      // the framed photo, leaning back a little on the easel
      const pg = new THREE.Group(); pg.position.set(0, s.y, .2); pg.rotation.x = -.06; g.add(pg);
      const fr = box(pw + .26, ph + .26, .06, frameM); fr.position.z = .0; pg.add(fr);
      const mt = plane(pw + .16, ph + .16, creamM); mt.position.z = .032; pg.add(mt);
      const ph3 = plane(pw, ph, new THREE.MeshBasicMaterial({ map: tex(pc), toneMapped: false })); ph3.position.z = .034; pg.add(ph3);
      // its little sign on a stake, on the side you walk toward
      const [lc] = cv(512, 300); labelCv[i] = lc; drawLabel(i);
      labelTex[i] = tex(lc);
      const sx = (left ? -1 : 1) * (pw / 2 + .62);
      beam(g, new V3(sx, 0, .45), new V3(sx, .78, .45), .04);
      const lab = plane(.56, .33, new THREE.MeshBasicMaterial({ map: labelTex[i], color: '#efe8dc', toneMapped: false }));
      lab.position.set(sx, .9, .47); lab.rotation.x = -.35; g.add(lab);
      scene.add(g);
    }

    // plant the beds, now that the clearings around the easels are known
    clearings.push({ x: 0, z: zBack, rx: 3.4, rz: 1.5 }); // the sign under the arch
    for (const sx of [-1, 1]) clearings.push({ x: sx * 6.6, z: zBack - .1, rx: 3.6, rz: .75 }); // the hedges beside it
    for (let i = 0, n = 2300 * D + 500; i < n; i++) {
      const sd = rnd() < .5 ? -1 : 1;
      const x = sd * (PATHW / 2 + .2 + Math.pow(rnd(), 1.5) * 10);
      const z = zNear - 2 - rnd() * (zNear - 2 - zFar);
      if (!blocked(x, z)) plant(x, z);
    }
    for (let i = 0, n = 900 * D; i < n; i++) { // grass softening the edges of the stones, and through the beds
      const sd = rnd() < .5 ? -1 : 1, edge = rnd() < .55;
      const x = sd * (edge ? PATHW / 2 - .08 + rnd() * .45 : PATHW / 2 + rnd() * 9);
      const z = zNear - 2 - rnd() * (zNear - 2 - zFar);
      if (!edge && blocked(x, z)) continue;
      const s = .8 + rnd() * .7;
      L_tuft.push([mk(new V3(x, 0, z), qE(0, rnd() * 6.3, 0), new V3(s, s, s)), col(pick(greens, rnd()), .14)]);
    }
    // a low shrub layer under the woods
    for (const sd of [-1, 1]) for (let k = 0, n = 30 + 30 * D; k < n; k++) {
      const x = sd * (8 + rnd() * 14), z = zNear + 4 - rnd() * (zNear + 8 - zFar);
      if (!blocked(x, z)) cluster(new V3(x, .45, z), 6 + 2 * D, .8 + rnd() * .5, .45, .8 + rnd() * .5, L_bush, .5, .95, .12);
    }
    // a lawn of real blades in patches, dense near the trail and coarser further out
    const patchG = (() => {
      const nb = HQ ? (isTouch ? 38 : 54) : (isTouch ? 22 : 34), pos = [], cl = [], nr = [], idx = [];
      const c0 = new THREE.Color('#2f4419'), c1 = new THREE.Color('#8ea54c'), c2 = new THREE.Color('#b9b764'), c3 = new THREE.Color('#c8b47a'), t = new THREE.Color();
      for (let k = 0; k < nb; k++) {
        const r = Math.sqrt(rnd()) * .42, a = rnd() * 6.283, bx = Math.cos(a) * r, bz = Math.sin(a) * r;
        const h = .15 + rnd() * .27, w = HQ ? .009 + rnd() * .009 : .016 + rnd() * .012, fa = rnd() * 6.283, px = -Math.sin(fa) * w, pz = Math.cos(fa) * w;
        const ln = (rnd() - .2) * .14, lx = Math.cos(a) * ln, lz = Math.sin(a) * ln, i0 = pos.length / 3;
        pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx - px * .7 + lx * .35, h * .5, bz - pz * .7 + lz * .35, bx + px * .7 + lx * .35, h * .5, bz + pz * .7 + lz * .35, bx + lx, h, bz + lz);
        const tip = t.copy(c1).lerp(c2, rnd() * .7), midc = c0.clone().lerp(tip, .55);
        if (HQ && rnd() < .12) tip.lerp(c3, .6 + rnd() * .4); // a few dry blades, as in a real lawn
        for (const c of [c0, c0, midc, midc, tip]) cl.push(c.r, c.g, c.b);
        for (let v = 0; v < 5; v++) nr.push(0, 1, 0);
        idx.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2, i0 + 2, i0 + 3, i0 + 4);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(idx); return g;
    })();
    const L_grass = [], grassTints = ['#ffffff', '#f3efd8', '#e4ecd0', '#fff2d2', '#dfe6c4'];
    const lawn = (x0, x1, step, s0, s1) => {
      for (let z = zNear + 2; z > zFar - 2; z -= step) for (let x = x0; x < x1; x += step) {
        const gx = x + (rnd() - .5) * step, gz = z + (rnd() - .5) * step;
        if (Math.abs(gx) < PATHW / 2 - .1) continue;
        const sc = s0 + rnd() * (s1 - s0);
        L_grass.push([mk(new V3(gx, 0, gz), qE(0, rnd() * 6.3, 0), new V3(sc, sc * (.85 + rnd() * .35), sc)), col(pick(grassTints, rnd()), .1)]);
      }
    };
    const inner = isTouch ? 6.5 : 7.5, st = isTouch ? .62 : .5, outer = isTouch ? 12 : 14, st2 = isTouch ? 1.2 : .9;
    lawn(-inner, inner, st, .95, 1.3);
    lawn(-outer, -inner, st2, 1.4, 1.9); lawn(inner, outer, st2, 1.4, 1.9);
    const grassMesh = inst(patchG, sway(lam({ vertexColors: true, side: THREE.DoubleSide }, { roughness: .55 }), .4, 0, 1.1), L_grass);
    grassMesh.userData.noCast = true;
    const flowerM = (o, amp = .35) => sway(lam(o, { roughness: .6 }), amp, 0, 1);
    inst(stemG, flowerM({}), L_stem);
    inst(strapG, flowerM({ side: THREE.DoubleSide }), L_leaf);
    inst(tulipG, flowerM({ side: THREE.DoubleSide }), L_tulip);
    inst(callaG, flowerM({ side: THREE.DoubleSide }), L_calla);
    inst(spadixG, flowerM({ color: '#e2b23c' }), L_spadix);
    inst(peonyG, flowerM({ vertexColors: true }), L_peony);
    inst(cupG, flowerM({ vertexColors: true, side: THREE.DoubleSide }), L_peony);
    inst(cardG, leafM(.12, 0, 1), L_bush);
    inst(tuftG, flowerM({ side: THREE.DoubleSide }, .6), L_tuft).userData.noCast = true;

    // pollen drifting in the sun
    const motes = (() => {
      const n = isTouch ? 160 : 320, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - .5) * 10; pos[i * 3 + 1] = .3 + rnd() * 4; pos[i * 3 + 2] = zBack - 2 + rnd() * (L + 4); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const p = new THREE.Points(g, new THREE.PointsMaterial({ map: tex(dotC), color: '#ffd58c', size: .055, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending }));
      scene.add(p); return p;
    })();

    // ---- the back wall: the goodbye card, traced from the page ----
    let PW = 4, PH = 3, PY = 2.3, plc, plx, plTex, plaque = null, tall = null;
    const swatches = [...sec.querySelectorAll('.walk__tones .sw')].map((el) => ({ c: el.style.background, el }));
    const wrap = (x, text, w) => {
      const words = text.split(/\s+/), lines = []; let line = '';
      for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (line && x.measureText(t).width > w) { lines.push(line); line = wd; } else line = t; }
      if (line) lines.push(line);
      return lines;
    };
    // words in mixed styles, wrapped to a width: [{t, f, c}] -> lines of runs
    const wrapRich = (x, segs, w) => {
      const words = [];
      segs.forEach((sg) => sg.t.split(/\s+/).filter(Boolean).forEach((t) => words.push({ t, f: sg.f, c: sg.c })));
      const lines = []; let line = [], lw = 0;
      for (const wd of words) {
        x.font = wd.f; const ww = x.measureText(wd.t).width, sp = line.length ? x.measureText(' ').width : 0;
        if (line.length && lw + sp + ww > w) { lines.push(line); line = []; lw = 0; }
        line.push({ ...wd, x: lw + (line.length ? sp : 0), w: ww }); lw += (line.length > 1 ? sp : 0) + ww;
      }
      if (line.length) lines.push(line);
      return lines;
    };
    const serif = (st) => `${st} "Cormorant Garamond", Georgia, serif`;
    // The board copies the layout of the cards that take over at the end (tones left,
    // our note right), so one melts into the other. On a wide screen it is traced from the
    // cards themselves, word by word, side by side or stacked as the page has them.
    const BW = 1152, BH = 492;
    let board = { w: BW, h: BH, wide: false };
    const endBox = sec.querySelector('.walk__end');
    const traceCards = (x) => {
      const base = endBox.getBoundingClientRect(), sc = base.width / endBox.offsetWidth || 1;
      const P = (r) => ({ x: (r.left - base.left) / sc, y: (r.top - base.top) / sc, w: r.width / sc, h: r.height / sc });
      x.fillStyle = '#fffaf4'; x.fillRect(0, 0, board.w, board.h);
      // the swatches
      for (const el of endBox.querySelectorAll('.sw')) {
        const r = P(el.getBoundingClientRect()); if (!r.w) continue;
        x.save(); x.shadowColor = 'rgba(50,47,20,.35)'; x.shadowBlur = 18; x.shadowOffsetY = 10;
        x.fillStyle = getComputedStyle(el).backgroundColor;
        const rad = Math.min(r.w / 2, r.h / 2);
        x.beginPath(); x.moveTo(r.x, r.y + r.h); x.lineTo(r.x, r.y + rad); x.arc(r.x + r.w / 2, r.y + rad, r.w / 2, Math.PI, 0); x.lineTo(r.x + r.w, r.y + r.h); x.closePath(); x.fill();
        x.restore();
        const gr = x.createLinearGradient(0, r.y + r.h - 40, 0, r.y + r.h);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = gr; x.fill();
      }
      // the line above the list in our note
      for (const ul of endBox.querySelectorAll('.guest-note ul')) {
        const r = P(ul.getBoundingClientRect()); if (!r.w) continue;
        x.strokeStyle = getComputedStyle(ul).borderTopColor; x.lineWidth = 1;
        x.beginPath(); x.moveTo(r.x, r.y + .5); x.lineTo(r.x + r.w, r.y + .5); x.stroke();
      }
      // buttons, as pills of their own colour
      for (const el of endBox.querySelectorAll('.btn')) {
        const r = P(el.getBoundingClientRect()); if (!r.w) continue;
        x.fillStyle = getComputedStyle(el).backgroundColor; x.beginPath(); x.roundRect(r.x, r.y, r.w, r.h, r.h / 2); x.fill();
      }
      // every word, where the page put it
      const walker = document.createTreeWalker(endBox, NodeFilter.SHOW_TEXT), range = document.createRange();
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement, cs = getComputedStyle(el);
        if (cs.visibility === 'hidden') continue;
        x.font = `${cs.fontStyle} ${cs.fontVariantCaps === 'small-caps' ? 'small-caps ' : ''}${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        x.fillStyle = cs.color; x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        const lsNative = 'letterSpacing' in x, lsPx = parseFloat(cs.letterSpacing) || 0;
        const under = !!el.closest('a') && !el.closest('.btn'), tf = cs.textTransform;
        for (const m of n.data.matchAll(/\S+/g)) {
          range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
          const rr = range.getClientRects()[0]; if (!rr || !rr.width) continue;
          const r = P(rr);
          let t = m[0]; if (tf === 'uppercase') t = t.toUpperCase(); else if (tf === 'lowercase') t = t.toLowerCase();
          const fm = x.measureText(t), asc = fm.fontBoundingBoxAscent, dsc = fm.fontBoundingBoxDescent;
          const by = r.y + (r.h - (asc + dsc)) / 2 + asc;
          if (lsNative || !lsPx) x.fillText(t, r.x, by);
          else { let cx = r.x; for (const ch of t) { x.fillText(ch, cx, by); cx += x.measureText(ch).width + lsPx; } } // older Safari: space the letters by hand
          if (under) { x.save(); x.strokeStyle = cs.color; x.globalAlpha = .45; x.lineWidth = 1; x.beginPath(); x.moveTo(r.x, by + 3.5); x.lineTo(r.x + r.w + 4, by + 3.5); x.stroke(); x.restore(); }
        }
      }
      x.letterSpacing = '0px';
    };
    const drawPlaque = () => {
      const x = plx, l = lang();
      const q = (sel) => (sec.querySelector(sel) || {}).textContent || '';
      x.setTransform(plc.width / board.w, 0, 0, plc.height / board.h, 0, 0);
      if (board.wide) { traceCards(x); plTex.needsUpdate = true; return; }
      x.fillStyle = '#fffaf4'; x.fillRect(0, 0, BW, BH);
      x.textBaseline = 'alphabetic';
      const body = serif('500 17.5px'), ink = '#3d3a22', soft = '#6e6a4a', wine = '#6e1a26';
      // the tones of the day
      const L = 34;
      x.textAlign = 'left'; x.fillStyle = soft; x.font = serif('600 12.5px');
      x.fillText(q(`.walk__tones .caps [lang="${l}"]`).toUpperCase().split('').join(String.fromCharCode(8202, 8202)), L, 53);
      x.fillStyle = '#322f14'; x.font = serif('500 44.5px');
      x.fillText(q(`.walk__tones h2 [lang="${l}"]`), L, 101, 500);
      let y = 137;
      x.font = body; x.fillStyle = ink;
      for (const ln of wrap(x, q(`.walk__tones p[lang="${l}"]:not(.note)`), 450)) { x.fillText(ln, L, y); y += 27; }
      y += 17; x.fillStyle = wine;
      for (const ln of wrap(x, q(`.walk__tones .note[lang="${l}"]`), 450)) { x.fillText(ln, L, y); y += 27; }
      const top = y + 8, sw = 91, sh = 152, gap = 10;
      x.textAlign = 'center';
      swatches.forEach((sm, i) => {
        const sx = L + i * (sw + gap);
        x.save(); x.shadowColor = 'rgba(50,47,20,.35)'; x.shadowBlur = 18; x.shadowOffsetY = 10;
        x.fillStyle = sm.c;
        x.beginPath(); x.moveTo(sx, top + sh); x.lineTo(sx, top + sw / 2); x.arc(sx + sw / 2, top + sw / 2, sw / 2, Math.PI, 0); x.lineTo(sx + sw, top + sh); x.closePath(); x.fill();
        x.restore();
        const gr = x.createLinearGradient(0, top + sh - 40, 0, top + sh);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = gr; x.fill();
        x.fillStyle = soft; x.font = serif('500 15px');
        x.fillText((sm.el.querySelector(`[lang="${l}"]`) || {}).textContent || '', sx + sw / 2, top + sh + 23);
      });
      // our note
      const nL = 626, nW = 492, cx = nL + nW / 2;
      x.fillStyle = '#322f14'; x.font = '43.5px "Pinyon Script", cursive';
      x.fillText(q(`.guest-note h3 [lang="${l}"]`), cx, 67, nW);
      y = 119; x.font = body; x.fillStyle = ink;
      for (const ln of wrap(x, q(`.guest-note p[lang="${l}"]`), nW)) { x.fillText(ln, cx, y); y += 27; }
      y += 5;
      x.strokeStyle = 'rgba(127,122,69,.3)'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(nL, y); x.lineTo(nL + nW, y); x.stroke();
      y += 40; x.textAlign = 'left';
      for (const li of sec.querySelectorAll(`.guest-note ul[lang="${l}"] li`)) {
        const bEl = li.querySelector('b'), bt = bEl ? bEl.textContent : '';
        for (const ln of wrapRich(x, [{ t: bt, f: serif('700 17.5px'), c: wine }, { t: li.textContent.slice(bt.length), f: body, c: ink }], nW)) {
          for (const r of ln) { x.font = r.f; x.fillStyle = r.c; x.fillText(r.t, nL + r.x, y); }
          y += 27;
        }
        y += 10;
      }
      plTex.needsUpdate = true;
    };
    const boardShape = () => {
      if (endBox.offsetWidth > 40) return { w: endBox.offsetWidth, h: endBox.offsetHeight, wide: true };
      return { w: BW, h: BH, wide: false };
    };
    function hangPlaque(shape) {
      const key = `${shape.wide}${shape.w}x${shape.h}`;
      if (key === tall) return;
      tall = key; board = shape;
      if (plaque) { scene.remove(plaque); plaque.traverse((o) => o.geometry?.dispose()); plTex.dispose(); plaque.userData.m.dispose(); }
      // one wide board inside the arch, the same on every screen
      // as wide as the arch allows, and no taller than 4 m when the cards stack on a phone
      PW = Math.min(5, 4 * board.w / board.h); PH = PW * board.h / board.w; PY = Math.max(2.1, PH / 2 + .35);
      const k = Math.min(2, 2400 / board.w);
      [plc, plx] = cv(Math.round(board.w * k), Math.round(board.h * k));
      plTex = tex(plc);
      drawPlaque();
      const g = new THREE.Group(); g.position.set(0, PY, zBack);
      const fr = box(PW + .3, PH + .3, .07, frameM); fr.position.z = .035; g.add(fr);
      const mt = plane(PW + .18, PH + .18, creamM); mt.position.z = .072; g.add(mt);
      const m = new THREE.MeshBasicMaterial({ map: plTex, toneMapped: false });
      const pl = plane(PW, PH, m); pl.position.z = .075; g.add(pl);
      // two posts hold the sign up
      const ph0 = PY - PH / 2 - .15 + .05;
      for (const sx of [-1, 1]) { const p = box(.12, ph0, .12, woodM); p.position.set(sx * (PW / 2 - .4), -PY + ph0 / 2, -.04); g.add(p); }
      g.userData.m = m;
      scene.add(g); plaque = g;
      shadeAll(g);
    }
    // what casts and catches the sun's shadow; the shadows are drawn once, not every frame
    function shadeAll(root) {
      root.traverse((o) => {
        if (!o.isMesh) return;
        const lit = o.material && (o.material.isMeshLambertMaterial || o.material.isMeshStandardMaterial);
        o.receiveShadow = !!lit && o.material !== creamM && o.material !== frameM; // the frames stay bright
        o.castShadow = !!lit && !o.userData.noCast;
      });
      renderer.shadowMap.needsUpdate = true;
    }

    // ---- a flower-covered arch over the sign, with hedges either side ----
    {
      const archM = lam({ color: '#efe7da' }, { roughness: .55 });
      const R = 2.75, H0 = 3.9, rise = .78, zs = [zBack + .38, zBack - .38];
      class Arc extends THREE.Curve {
        constructor(z) { super(); this.z = z; }
        getPoint(t, o = new V3()) { const a = Math.PI * (1 - t); return o.set(Math.cos(a) * R, H0 + Math.sin(a) * R * rise, this.z); }
      }
      zs.forEach((z) => {
        scene.add(new THREE.Mesh(new THREE.TubeGeometry(new Arc(z), 40, .055, 8), archM));
        for (const sx of [-1, 1]) add(new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, H0, 8), archM), sx * R, H0 / 2, z);
      });
      for (let k = 0; k <= 12; k++) {
        const a = Math.PI * k / 12, sl = box(.05, .05, .9, archM);
        sl.position.set(Math.cos(a) * R, H0 + Math.sin(a) * R * rise, zBack); scene.add(sl);
      }
      const AL = [], AB = [], pts = [];
      zs.forEach((z) => {
        const arc = new Arc(z);
        for (let k = 0; k < 26 * D; k++) pts.push(arc.getPoint(rnd()));
        for (const sx of [-1, 1]) for (let k = 0; k < 8 * D; k++) pts.push(new V3(sx * R, 1.1 + rnd() * (H0 - 1.1), z));
      });
      pts.forEach((p) => {
        cluster(p, 2, .24, .24, .24, AL, .32, .55);
        if (rnd() < .45) {
          const s = .9 + rnd() * .5;
          AB.push([mk(p.clone().add(new V3((rnd() - .5) * .3, (rnd() - .5) * .25, (rnd() - .5) * .3)), qE(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3), new V3(s, s, s)), col(pick(PAL.peony, rnd()), .07)]);
        }
      });
      inst(cardG, leafM(.0006, 0, .8), AL);
      inst(peonyG, sway(lam({ vertexColors: true }), .0006, 0, .8), AB);
      inst(cupG, sway(lam({ vertexColors: true, side: THREE.DoubleSide }), .0006, 0, .8), AB);
      const hm = lam({ map: tex(hedgeC, [5, 1]) }, HQ && { normalMap: nrm(hedgeC, [5, 1], 5), normalScale: NS(1.3) });
      for (const sx of [-1, 1]) add(box(7, 1.3, 1.1, hm), sx * (R + .45 + 3.5), .65, zBack - .1);
    }
    document.addEventListener('langchange', () => { for (let i = 0; i < N; i++) drawLabel(i); requestAnimationFrame(() => { tall = null; hangPlaque(boardShape()); makePath(); }); });
    // whenever the cards change size (fonts arriving, a new language, a resize), match them again
    const refit = () => { tall = null; hangPlaque(boardShape()); makePath(); };
    let refitRaf = 0;
    const refitSoon = () => { cancelAnimationFrame(refitRaf); refitRaf = requestAnimationFrame(refit); };
    document.fonts?.ready.then(refitSoon);
    if (document.readyState !== 'complete') addEventListener('load', refitSoon, { once: true });
    new ResizeObserver(refitSoon).observe(endBox);

    shadeAll(scene);

    // ---- the path you walk ----
    const camera = new THREE.PerspectiveCamera(60, 1, .1, 140);
    const vfov = () => (camera.aspect < .6 ? 80 : camera.aspect < .8 ? 72 : camera.aspect < 1.2 ? 64 : 56);
    let RT = null, nearI = -1;
    const n = 256, cum = new Float32Array(n + 1);
    const G0 = .09, G1 = .66, A1 = .8; // glide, then up to the arch
    // speed along the glide: ease in, steady, then hand over to the slow-down at the arch
    const prof = (t, r) => (t < .1 ? .35 + .65 * sstep(0, .1, t) : t < .86 ? 1 : 1 + (r - 1) * sstep(.86, 1, t));
    function makePath() {
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), a = camera.aspect;
      let d = Math.min(8, Math.max(PH * 1.45 / 2 / t, PW * 1.05 / 2 / (t * a))) + .3, yEnd = EYE;
      const vh = host.clientHeight || innerHeight, eEl = sec.querySelector('.walk__end'), ew = eEl ? eEl.offsetWidth * (parseFloat(sec.style.getPropertyValue('--fit')) || 1) : 0;
      // end level with the board, exactly where it lines up with the cards
      if (ew > 200) { d = PW * vh / (2 * t * ew) + .075; yEnd = PY + 29 / (vh / 2) * t * (d - .075); }
      const zEnd = zBack + d, zG = zEnd + 2.2, z0 = zFront - .8;
      const vA = 1.5 * (zEnd - zG) / (A1 - G1); // speed going into the slow-down
      let r = .6;
      for (let it = 0; it < 4; it++) {
        for (let i = 1; i <= n; i++) cum[i] = cum[i - 1] + prof((i - .5) / n, r) / n;
        r = Math.min(1, vA * (G1 - G0) * cum[n] / (zG - z0));
      }
      // turn toward a photo when it is this far ahead, and turn more on a narrow screen
      RT = { z0, zG, zEnd, vA, pEnd: yEnd === EYE ? Math.atan2(PY - EYE, d - .075) : 0, yEnd, c: Math.max(2, zG - spots[N - 1].z + .6), A: a < .8 ? .6 : .42 };
      // where to stand and how far to turn for each photo, so the whole frame is on screen
      const fits = (sp, c, yaw) => {
        const sg = sp.left ? 1 : -1, cx = sg * .3, cz = sp.z + c, px = sp.x - sg * .2, hw = (sp.pw + .26) / 2, hh = (sp.ph + .26) / 2;
        const cs = Math.cos(yaw), sn = Math.sin(yaw), m = .86;
        for (const dz of [-hw, hw]) for (const dy of [-hh, hh]) {
          const dx = px - cx, ddz = sp.z + dz - cz, dyy = sp.y + dy - EYE;
          const xr = dx * cs - ddz * sn, depth = -dx * sn - ddz * cs; // into the camera's view
          if (depth < .3 || Math.abs(xr / depth) > t * a * m || Math.abs(dyy / depth) > t * m) return false;
        }
        return true;
      };
      RT.cs = []; RT.ys = [];
      spots.forEach((sp, i) => {
        const sg = sp.left ? 1 : -1, dx = Math.abs(sp.x - sg * .2 - sg * .3);
        let c = RT.c, yaw = RT.A;
        // a wide screen keeps its gentle turn and only steps back if the frame would be cut
        if (a >= 1) for (; c < RT.c + 2.5; c += .05) if (fits(sp, c, sg * yaw)) { RT.cs[i] = c; RT.ys[i] = yaw; return; }
        c = RT.c;
        // a narrow screen looks straight at the photo, from no closer than a comfortable turn
        c = Math.max(RT.c, dx / Math.tan(a < 1 ? .92 : .8));
        for (; c < 9; c += .05) { yaw = Math.atan2(dx, c); if (fits(sp, c, sg * yaw)) break; }
        RT.cs[i] = c; RT.ys[i] = yaw;
      });
    }
    const pose = (s) => {
      let z, pitch = 0;
      if (s < G0) { // stepping in through the invitation
        // ends at the glide's first speed so there is no pause between
        const t = s / G0, v1 = (RT.zG - RT.z0) * prof(0, 1) / cum[n] / (G1 - G0) * G0;
        z = (2 * t ** 3 - 3 * t * t + 1) * (RT.z0 + 3.2) + (t ** 3 - 2 * t * t + t) * 0 + (-2 * t ** 3 + 3 * t * t) * RT.z0 + (t ** 3 - t * t) * v1;
        pitch = .06 * (1 - sstep(0, 1, t));
      } else if (s < G1) {
        const f = (s - G0) / (G1 - G0) * n, i = Math.min(n - 1, Math.floor(f));
        z = RT.z0 + (RT.zG - RT.z0) * (cum[i] + (cum[i + 1] - cum[i]) * (f - i)) / cum[n];
      } else {
        const L = A1 - G1, t = Math.min(1, (s - G1) / L);
        z = (2 * t ** 3 - 3 * t * t + 1) * RT.zG + (t ** 3 - 2 * t * t + t) * RT.vA * L + (-2 * t ** 3 + 3 * t * t) * RT.zEnd;
        pitch = RT.pEnd * sstep(.69, A1, s);
      }
      // a gentle turn toward each photo as you pass, left then right
      let yaw = 0, x = 0, best = .5; nearI = -1;
      const k = 1 - sstep(.62, .7, s);
      spots.forEach((p, i) => {
        const g = Math.exp(-(((z - (p.z + RT.cs[i])) / 1.5) ** 2)) * k, sg = p.left ? 1 : -1;
        yaw += sg * RT.ys[i] * g; x += sg * .3 * g; pitch += .03 * g;
        if (g > best) { best = g; nearI = i; }
      });
      return { x, z, yaw, pitch, y: EYE + (RT.yEnd - EYE) * sstep(.69, A1, s) };
    };

    // a little parallax from the mouse on desktop
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    if (!isTouch) addEventListener('pointermove', (e) => { look.tx = (e.clientX / innerWidth - .5) * 2; look.ty = (e.clientY / innerHeight - .5) * 2; }, { passive: true });

    let curU = 0, lastBob = 0;
    // if this device struggles to keep up, draw fewer pixels (twice at most), so the walk stays smooth
    const perf = { n: 0, sum: 0, steps: 0 };
    function watchFrames(dt) {
      if (inWin()) return;
      if (perf.steps >= 2 || dt > .1 || dt <= 0) return;
      if (++perf.n <= 40) return;
      perf.sum += dt;
      if (perf.n < 160) return;
      const avg = perf.sum / 120; perf.n = 0; perf.sum = 0;
      if (avg <= .034) return;
      const cur = renderer.getPixelRatio(), next = perf.steps ? Math.min(cur, .75) : Math.min(cur * .75, 1);
      perf.steps++;
      if (next < cur) { renderer.setPixelRatio(next); sec.dataset.res = String(next); }
    }
    function renderHall(u, dt, t) {
      watchFrames(dt);
      look.x += (look.tx - look.x) * (1 - Math.exp(-dt * 3)); look.y += (look.ty - look.y) * (1 - Math.exp(-dt * 3));
      const p = pose(u);
      const moving = Math.abs(u - curU) / Math.max(dt, 1e-3) * 30;
      lastBob += (Math.min(1, moving * .8) - lastBob) * (1 - Math.exp(-dt * 5));
      curU = u;
      const bob = Math.sin(t * 6.5) * .014 * lastBob;
      camera.position.set(p.x, p.y + bob, p.z);
      const still = 1 - sstep(.7, .8, u); // no mouse sway once the board lines up with the cards
      camera.rotation.set(p.pitch - look.y * .03 * still, p.yaw - look.x * .05 * still, 0, 'YXZ');
      motes.position.y = Math.sin(t * .2) * .08; motes.position.x = Math.sin(t * .13) * .15;
      windU.value = t;
      sky.position.copy(camera.position);
      renderer.render(scene, camera);
    }

    // ---- sizing ----
    function resize() {
      const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = vfov(); camera.updateProjectionMatrix();
      hangPlaque(boardShape());
      makePath();
    }
    new ResizeObserver(resize).observe(host);
    resize();

    return {
      render: renderHall,
      near() { return nearI; }, // the photo you are turning toward
      refit() { refit(); },
      warm(u) { renderer.compile(scene, camera); renderHall(u, 0, 0); },
      // the small window needs only about as many pixels as it shows; k = 0 is the full screen again
      res(k) { const r = k ? Math.max(.5, Math.min(dpr, dpr * k * 1.15)) : dpr; if (Math.abs(renderer.getPixelRatio() - r) > .01) renderer.setPixelRatio(r); },
      aim(x, y) { look.tx = x; look.ty = y; },
    };
  }
}
