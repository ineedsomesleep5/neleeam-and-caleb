// The signature move: their Canva envelope (olive paper, lace-trimmed flap,
// cream calla-lily wax seal) rebuilt in three.js. Scroll breaks the seal,
// opens the flap, and draws the invitation out toward the guest.
import * as THREE from './three.module.min.js';

const C = { olive: '#6c6939', oliveDeep: '#4d4a25', oliveInk: '#322f14', ivory: '#fffaf4',
            linen: '#f6efe3', sand: '#e9d7c2', wine: '#6e1a26', cream: '#efe6d4' };

const act = document.getElementById('envelope-act');
const host = document.getElementById('envelope-gl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

function canvas(w, h, rf = false) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', rf ? { willReadFrequently: true } : undefined)]; }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// seeded random, so the paper looks the same on every visit
function rng(seed) { let s = (seed * 9301) % 233280; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

// soft value noise: a few random pixels stretched over the sheet, layered at several scales
function cloud(x, w, h, cells, r, alpha, op = 'soft-light') {
  const [n, nx] = canvas(Math.max(2, Math.round(cells)), Math.max(2, Math.round(cells * h / w)));
  const d = nx.createImageData(n.width, n.height);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  nx.putImageData(d, 0, 0);
  x.save(); x.globalCompositeOperation = op; x.globalAlpha = alpha;
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(n, 0, 0, w, h); x.restore();
}

// felted cotton paper: a mottled base, specks, light and dark fibres. With `height`, it also
// draws a matching height map (the paper's tooth and raised fibres) for the lighting to catch.
function paper(base, w = 1024, h = 1024, seed = 1, height = false) {
  const [c, x] = canvas(w, h), r = rng(seed);
  const hc = height ? canvas(w, h) : null, y = hc && hc[1];
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  cloud(x, w, h, 5, r, .14); cloud(x, w, h, 13, r, .1); cloud(x, w, h, 38, r, .08); cloud(x, w, h, 140, r, .07);
  if (y) {
    y.fillStyle = '#808080'; y.fillRect(0, 0, w, h);
    cloud(y, w, h, 18, r, .45, 'source-over'); cloud(y, w, h, w / 9, r, .4, 'source-over');
    cloud(y, w, h, w / 3.2, r, .55, 'source-over'); cloud(y, w, h, w / 1.6, r, .35, 'source-over');
  }
  for (let i = 0; i < 26000; i++) {
    const v = r() > .5 ? 255 : 0;
    x.fillStyle = `rgba(${v},${v},${v},${r() * .05})`;
    x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  const fibre = (lt, aMax, lMin, lMax, lw) => {
    const px = r() * w, py = r() * h, a = r() * Math.PI * 2, l = lMin + r() * (lMax - lMin), bend = (r() - .5) * l * .5;
    const al = r() * aMax, mx = px + Math.cos(a) * l * .5 - Math.sin(a) * bend, my = py + Math.sin(a) * l * .5 + Math.cos(a) * bend;
    const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l;
    x.lineWidth = lw; x.strokeStyle = lt ? `rgba(255,250,236,${al})` : `rgba(30,26,10,${al * .8})`;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
    if (y) { y.lineWidth = lw * 1.6; y.strokeStyle = `rgba(255,255,255,${.12 + al * 2})`; y.beginPath(); y.moveTo(px, py); y.quadraticCurveTo(mx, my, ex, ey); y.stroke(); }
  };
  for (let i = 0; i < 1100; i++) fibre(true, .08, 5, 26, .6);
  for (let i = 0; i < 500; i++) fibre(false, .07, 4, 18, .5);
  for (let i = 0; i < 70; i++) fibre(true, .06, 40, 110, .5);
  if (hc) c.height_ = hc[0];
  return c;
}
function grainBump(w = 512, h = 512) {
  const [c, x] = canvas(w, h); const d = x.createImageData(w, h);
  for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
// a height canvas (red channel, light = raised) turned into a tangent-space normal map
function normalMap(hc, k = 2, w = hc.width, h = hc.height) {
  let src = hc;
  if (w !== hc.width || h !== hc.height) { const [s, sx] = canvas(w, h); sx.drawImage(hc, 0, 0, w, h); src = s; }
  const [o, ox] = canvas(w, h, true);
  const ix = src.getContext('2d', { willReadFrequently: true });
  const hd = ix.getImageData(0, 0, w, h).data, od = ox.createImageData(w, h), d = od.data;
  const at = (px, py) => hd[(((py + h) % h) * w + ((px + w) % w)) * 4] / 255;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const dx = (at(px + 1, py) - at(px - 1, py)) * k, dy = (at(px, py + 1) - at(px, py - 1)) * k;
    const l = Math.hypot(dx, dy, 1), i = (py * w + px) * 4;
    d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
  }
  ox.putImageData(od, 0, 0);
  return tex(o, false);
}

// planar UVs for flat shapes and the lathe seal
function planarUV(geo, w, h, ox = 0, oy = 0) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - ox) / w + .5; uv[i * 2 + 1] = (p.getY(i) - oy) / h + .5; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const W = 1.6, H = 1.08, D = H * .64;  // envelope width, height, flap depth

// ── lace trim along the flap's two edges (transparent texture) ──
function laceTexture() {
  const S = 1400, [c, x] = canvas(S, Math.round(S * (D + .12) / (W + .12)));
  const sx = S / (W + .12), toPx = (px, py) => [(px + (W + .12) / 2) * sx, (-py + .06) * sx];
  const edge = (a, b) => {
    const [x0, y0] = toPx(...a), [x1, y1] = toPx(...b);
    const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = -uy, ny = ux;
    const step = 44, band = 46;
    x.save(); x.strokeStyle = 'rgba(236,228,206,.95)'; x.fillStyle = 'rgba(236,228,206,.92)';
    // inner straight band with tiny holes
    x.lineWidth = 12; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    x.lineWidth = 3.5;
    for (let d = 0; d < len - step / 2; d += step) {
      const cx = x0 + ux * (d + step / 2), cy = y0 + uy * (d + step / 2);
      // scallop: half circle outward (normal side) with an inner eyelet
      x.beginPath(); x.arc(cx + nx * 4, cy + ny * 4, step / 2, Math.atan2(uy, ux) + Math.PI, Math.atan2(uy, ux), ny < 0); x.stroke();
      x.beginPath(); x.arc(cx + nx * (band * .55), cy + ny * (band * .55), 7, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.arc(cx - nx * 12, cy - ny * 12, 3.6, 0, Math.PI * 2); x.fill();
      for (let k = -1; k <= 1; k += 2) { x.beginPath(); x.moveTo(cx + nx * 4 + ux * k * step / 2, cy + ny * 4 + uy * k * step / 2); x.lineTo(cx + nx * band * .55, cy + ny * band * .55); x.stroke(); }
    }
    x.restore();
  };
  // edges run from the hinge corners to the tip; the scallops face outward (toward the paper below)
  edge([-W / 2, 0], [0, -D]); edge([0, -D], [W / 2, 0]);
  { const r = rng(5); x.save(); x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 9000; i++) { const v = r() > .5 ? 255 : 90; x.fillStyle = `rgba(${v},${v * .95 | 0},${v * .85 | 0},${r() * .16})`; x.fillRect(r() * S, r() * c.height, 2, 2); }
    x.restore(); }
  return tex(c);
}

// ── wax seal face: oval frame of beads, calla lily, N & C ──
function sealTextures() {
  const S = 1024, [c, x] = canvas(S, S), [b, y] = canvas(S, S);
  const draw = (g, fill, stroke, bump) => {
    g.fillStyle = fill; g.fillRect(0, 0, S, S);
    g.strokeStyle = stroke; g.fillStyle = stroke; g.lineCap = 'round';
    const cx = S / 2, cy = S / 2;
    g.lineWidth = bump ? 16 : 7; g.beginPath(); g.ellipse(cx, cy, S * .4, S * .44, 0, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * S * .365, cy + Math.sin(a) * S * .405, bump ? 10 : 6, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = bump ? 12 : 5;
    // lily stem and leaves
    g.beginPath(); g.moveTo(cx, cy + 150); g.bezierCurveTo(cx - 8, cy + 60, cx + 10, cy - 20, cx + 4, cy - 70); g.stroke();
    g.beginPath(); g.moveTo(cx, cy + 120); g.bezierCurveTo(cx - 90, cy + 70, cx - 110, cy - 10, cx - 70, cy - 30); g.bezierCurveTo(cx - 60, cy + 30, cx - 20, cy + 70, cx, cy + 120); g.stroke();
    g.beginPath(); g.moveTo(cx + 4, cy + 100); g.bezierCurveTo(cx + 90, cy + 60, cx + 95, cy, cx + 70, cy - 10); g.bezierCurveTo(cx + 50, cy + 40, cx + 30, cy + 70, cx + 4, cy + 100); g.stroke();
    // calla bloom
    g.beginPath(); g.moveTo(cx + 4, cy - 70); g.bezierCurveTo(cx - 70, cy - 120, cx - 40, cy - 230, cx + 40, cy - 260);
    g.bezierCurveTo(cx + 20, cy - 200, cx + 70, cy - 140, cx + 4, cy - 70); g.stroke();
    g.beginPath(); g.moveTo(cx + 10, cy - 100); g.quadraticCurveTo(cx + 2, cy - 160, cx + 22, cy - 200); g.stroke();
    g.font = `500 ${bump ? 120 : 112}px "Cormorant Garamond"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N & C', cx, cy + 238);
  };
  draw(x, C.cream, 'rgba(150,132,104,.55)', false);
  { const r = rng(11); cloud(x, S, S, 7, r, .22); cloud(x, S, S, 22, r, .14); cloud(x, S, S, 90, r, .08);
    const g = x.createRadialGradient(S / 2, S / 2, S * .1, S / 2, S / 2, S * .52);
    g.addColorStop(0, 'rgba(255,253,246,.18)'); g.addColorStop(.72, 'rgba(255,250,240,0)'); g.addColorStop(1, 'rgba(120,98,70,.28)');
    x.fillStyle = g; x.fillRect(0, 0, S, S); }
  draw(y, '#808080', '#d8d8d8', true);
  // soft blur on the bump so the emboss reads as pressed wax, not engraving
  const [b2, y2] = canvas(S, S); y2.filter = 'blur(6px)'; y2.drawImage(b, 0, 0);
  return [tex(c), tex(b2, false)];
}

// ── the invitation card ──
function cardTexture(lang) {
  const w = 2048, h = Math.round(2048 * 0.68), c = paper(C.linen, w, h, 7), x = c.getContext('2d');
  x.strokeStyle = 'rgba(93,90,48,.55)'; x.lineWidth = 3; x.strokeRect(70, 70, w - 140, h - 140);
  x.lineWidth = 1.5; x.strokeRect(88, 88, w - 176, h - 176);
  const es = lang === 'es';
  x.textAlign = 'center'; x.fillStyle = C.oliveInk;
  const caps = (t, y, size, ls = .22) => {
    x.font = `500 ${size}px "Cormorant Garamond"`; t = t.toUpperCase();
    if ('letterSpacing' in x) { x.letterSpacing = `${size * ls}px`; x.fillText(t, w / 2, y); x.letterSpacing = '0px'; return; }
    // older Safari has no canvas letter spacing: set each letter by hand
    const sp = size * ls, ws = [...t].map((ch) => x.measureText(ch).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
    const al = x.textAlign; x.textAlign = 'left'; let cx = w / 2 - tw / 2;
    [...t].forEach((ch, i) => { x.fillText(ch, cx, y); cx += ws[i] + sp; }); x.textAlign = al;
  };
  caps(es ? 'Junto a sus familias' : 'Together with their families', 250, 44);
  x.font = `400 250px "Pinyon Script"`; x.fillStyle = C.oliveInk;
  x.fillText('Neleeam & Caleb', w / 2, 520);
  x.font = `italic 500 64px "Cormorant Garamond"`; x.fillStyle = '#4a472a';
  x.fillText(es ? 'tienen el honor de invitarle a su boda' : 'request the honour of your presence at their wedding', w / 2, 660);
  x.fillStyle = C.wine;
  caps(es ? 'Viernes, 12 de marzo de 2027' : 'Friday, the twelfth of March, 2027', 820, 56, .16);
  x.fillStyle = C.oliveInk;
  caps(es ? 'a las tres de la tarde' : 'at three o’clock in the afternoon', 905, 44);
  caps('2011 Prairie Chapel Road', 1000, 44);
  x.font = `400 92px "Pinyon Script"`; x.fillStyle = '#5d5a30';
  x.fillText(es ? 'Etiqueta' : 'Black tie', w / 2, 1180);
  const t = tex(c); return t;
}

// How finely the paper is drawn: the fuller, lifelike version on capable devices and a lighter
// one on weaker phones (?q=high or ?q=lite forces one), matching the garden further down.
function qualityGuess(renderer) {
  const q = new URLSearchParams(location.search).get('q');
  if (q === 'high' || q === 'lite') return q;
  if (navigator.connection && navigator.connection.saveData) return 'lite';
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency || 4;
  let tier;
  if (!isTouch) tier = cores >= 4 && (!mem || mem >= 4) ? 'high' : 'lite';
  else {
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    tier = ios ? (Math.min(screen.width, screen.height) >= 375 ? 'high' : 'lite') : ((mem || 4) >= 6 && cores >= 8 ? 'high' : 'lite');
  }
  if (tier === 'high') try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/SwiftShader|llvmpipe|Software|Mali-[4T]|Mali-G(31|51|52|57)\b|Adreno \(TM\) [3-5]\d\d|PowerVR|Intel\(R\) HD Graphics [2-5]\d{2,3}\b/i.test(gpu)) tier = 'lite';
  } catch (e) {}
  return tier;
}

function build() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  const HQ = qualityGuess(renderer) === 'high';
  act.dataset.quality = HQ ? 'high' : 'lite';
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = HQ ? 1.02 : .98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = HQ ? THREE.VSMShadowMap : THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 50);

  // Light like a table by a window: a broad soft key from the upper left that falls off
  // across the paper, a warm fill, and (on capable devices) a soft room for reflections.
  scene.add(new THREE.HemisphereLight('#fff6ea', '#cbb89c', HQ ? .85 : 1.35));
  const key = new THREE.SpotLight('#fff1dc', HQ ? 2.75 : 2.6, 0, .42, .95, 0);
  key.position.set(-2.4, 3.1, 5.2); key.target.position.set(.15, -.1, 0); scene.add(key.target);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 2; key.shadow.camera.far = 12;
  if (HQ) { key.shadow.radius = 7; key.shadow.blurSamples = 24; key.shadow.bias = -.01; } // VSM: a firm bias keeps the tilted flap from shading itself
  else { key.shadow.radius = 9; key.shadow.bias = -.0004; }
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ffe3c2', .7); rim.position.set(3, -1, 2); scene.add(rim);
  if (HQ) {
    const pm = new THREE.PMREMGenerator(renderer), room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y * .5 + .5; gl_FragColor = vec4(mix(vec3(.62,.55,.45), vec3(1.0,.96,.9), h), 1.0); }',
    })));
    const box = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.0, 2.7) }));
    box.position.set(-4, 5, 6); box.lookAt(0, 0, 0); room.add(box); // the window
    scene.environment = pm.fromScene(room, .04).texture; scene.environmentIntensity = .38;
    pm.dispose();
  }

  // soft floor shadow, the envelope floats just above the page
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: HQ ? .2 : .16 }));
  floor.position.z = HQ ? -.26 : -.35; floor.receiveShadow = true; scene.add(floor);
  // The floor only catches the shadow. It must never hide the envelope: when the
  // envelope tilts, its far corner dips behind this plane and used to get cut off.
  floor.material.depthWrite = false; floor.renderOrder = -1;
  const floorOpacity = floor.material.opacity;

  const PS = HQ ? 1536 : 1024;
  const oliveC = paper(C.olive, PS, PS, 3, HQ), oliveInC = paper(C.oliveDeep, PS, PS, 5, HQ);
  // the pocket: the bottom flap folds up over the two side flaps, so its edges throw a hairline
  // shadow and stand a fraction proud of the paper beneath
  const pocketC = (() => {
    const [c, x] = canvas(PS, PS); x.drawImage(oliveC, 0, 0);
    const px = (u, v) => [(u / W + .5) * PS, (.5 - v / H) * PS];
    const tip = px(0, -H * .06), bl = px(-W / 2, -H / 2), br = px(W / 2, -H / 2);
    const tri = (g) => { g.beginPath(); g.moveTo(...bl); g.lineTo(...tip); g.lineTo(...br); g.closePath(); };
    x.save(); x.filter = 'blur(7px)'; x.fillStyle = 'rgba(20,18,4,.32)'; x.translate(0, -5); tri(x); x.fill(); x.restore();
    x.save(); tri(x); x.clip(); x.drawImage(oliveC, 0, 0);
    x.strokeStyle = 'rgba(255,246,214,.13)'; x.lineWidth = 3; tri(x); x.stroke(); x.restore();
    // cut edges are a little lighter where the dye thins out
    x.strokeStyle = 'rgba(255,246,214,.1)'; x.lineWidth = 5; x.strokeRect(2, 2, PS - 4, PS - 4);
    if (oliveC.height_) {
      const [h, y] = canvas(PS, PS); y.drawImage(oliveC.height_, 0, 0);
      y.save(); y.filter = 'blur(3px)'; y.globalCompositeOperation = 'lighter'; y.fillStyle = 'rgb(26,26,26)'; tri(y); y.fill(); y.restore();
      c.height_ = h;
    }
    return c;
  })();
  const bump = grainBump();
  const oliveMap = tex(oliveC), oliveIn = tex(oliveInC), pocketMap = tex(pocketC);
  const nOlive = HQ && normalMap(oliveC.height_, 3.2, 1024, 1024), nOliveIn = HQ && normalMap(oliveInC.height_, 3.2, 1024, 1024), nPocket = HQ && normalMap(pocketC.height_, 3.2, 1024, 1024);
  const mat = (map, nm, opts = {}) => HQ
    ? new THREE.MeshPhysicalMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(.9, .9), roughness: .9, metalness: 0, sheen: .3, sheenRoughness: .8, sheenColor: new THREE.Color('#a8a070'), side: THREE.DoubleSide, ...opts })
    : new THREE.MeshStandardMaterial({ map, roughness: .92, metalness: 0, bumpMap: bump, bumpScale: .9, side: THREE.DoubleSide, ...opts });

  const env = new THREE.Group(); scene.add(env);
  const shadowed = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  // back panel (the inside of the envelope shows darker olive)
  const back = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W, H, .012), [mat(oliveMap, nOlive), mat(oliveMap, nOlive), mat(oliveMap, nOlive), mat(oliveMap, nOlive), mat(oliveIn, nOliveIn), mat(oliveMap, nOlive)]));
  env.add(back);

  // the card: letterpress, so the type sits pressed into soft cotton stock
  const cardW = W * .92, cardH = cardW * .68;
  const cardMat = new THREE.MeshStandardMaterial({ roughness: .86, emissive: '#ffffff', emissiveIntensity: HQ ? .3 : .32,
    ...(HQ ? { normalScale: new THREE.Vector2(1, 1) } : { bumpMap: bump, bumpScale: .4 }) });
  const card = shadowed(new THREE.Mesh(new THREE.BoxGeometry(cardW, cardH, .006), [cardMat, cardMat, cardMat, cardMat, cardMat, cardMat]));
  card.position.set(0, -.02, .016); env.add(card);
  const toothC = HQ && (() => { const [c, x] = canvas(1024, 697), r = rng(17); x.fillStyle = '#808080'; x.fillRect(0, 0, 1024, 697);
    cloud(x, 1024, 697, 1024 / 3, r, .5, 'source-over'); cloud(x, 1024, 697, 1024 / 1.5, r, .3, 'source-over'); cloud(x, 1024, 697, 60, r, .3, 'source-over'); return c; })();
  const cardNormal = (t) => {
    const [h, y] = canvas(1024, 697);
    y.drawImage(toothC, 0, 0);
    y.save(); y.globalCompositeOperation = 'multiply'; y.globalAlpha = .9; y.filter = 'blur(1.2px)'; y.drawImage(t.image, 0, 0, 1024, 697); y.restore();
    return normalMap(h, 3.4);
  };

  // front pocket: everything but the V under the flap
  const pocket = new THREE.Shape();
  pocket.moveTo(-W / 2, -H / 2); pocket.lineTo(W / 2, -H / 2); pocket.lineTo(W / 2, H / 2); pocket.lineTo(0, -H * .06); pocket.lineTo(-W / 2, H / 2); pocket.closePath();
  const pg = new THREE.ShapeGeometry(pocket); planarUV(pg, W, H);
  const front = shadowed(new THREE.Mesh(pg, mat(pocketMap, nPocket, { side: THREE.FrontSide })));
  front.position.z = .03; env.add(front);
  // fold creases on the pocket
  const crease = new THREE.LineBasicMaterial({ color: '#4c4925', transparent: true, opacity: HQ ? .22 : .35 });
  for (const s of [-1, 1]) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s * W / 2, -H / 2, .032), new THREE.Vector3(0, -H * .06, .032)]);
    const ln = new THREE.Line(g, crease); env.add(ln);
  }

  // flap on a hinge at the top edge
  const hinge = new THREE.Group(); hinge.position.set(0, H / 2, .036); env.add(hinge);
  const fs = new THREE.Shape(); fs.moveTo(-W / 2, 0); fs.lineTo(W / 2, 0); fs.lineTo(0, -D); fs.closePath();
  const fg = new THREE.ShapeGeometry(fs); planarUV(fg, W, D, 0, -D / 2);
  const flapOut = shadowed(new THREE.Mesh(fg, mat(oliveMap, nOlive, { side: THREE.FrontSide })));
  const flapIn = new THREE.Mesh(fg, mat(oliveIn, nOliveIn, { side: THREE.BackSide }));
  hinge.add(flapOut, flapIn);
  // the closed flap lies a paper's thickness above the pocket: a soft shadow just under its edges
  const flapShade = (() => {
    const S = 512, [c, x] = canvas(S, Math.round(S * (D + .2) / (W + .2)));
    const k = S / (W + .2), p = (u, v) => [(u + (W + .2) / 2) * k, (-v + .1) * k];
    x.filter = 'blur(6px)'; x.fillStyle = 'rgba(255,255,255,.55)';
    x.beginPath(); x.moveTo(...p(-W / 2, 0)); x.lineTo(...p(W / 2, 0)); x.lineTo(...p(0, -D)); x.closePath(); x.fill();
    const g = new THREE.PlaneGeometry(W + .2, D + .2); g.translate(0, -(D + .2) / 2 + .1, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex(c, false), color: '#1c1a08', transparent: true, depthWrite: false, opacity: .5 }));
    m.position.set(.012, H / 2 - .016, .033); env.add(m); return m;
  })();
  const laceMap = laceTexture();
  const lg = new THREE.PlaneGeometry(W + .12, D + .12); lg.translate(0, -(D + .12) / 2 + .06, 0);
  const lace = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ map: laceMap, transparent: true, alphaTest: .25, roughness: .95, side: THREE.DoubleSide, ...(HQ ? { bumpMap: laceMap, bumpScale: 3 } : {}) }));
  lace.position.z = .003; lace.castShadow = true; hinge.add(lace);
  if (HQ) lace.customDepthMaterial = new THREE.MeshDepthMaterial({ map: laceMap, alphaTest: .25, depthPacking: THREE.RGBADepthPacking });

  // wax seal: poured, so its rim is never a perfect oval
  const pts = [];
  for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI / 2; pts.push(new THREE.Vector2(.2 - .028 + Math.sin(a) * .028, .028 * Math.cos(a) + .012)); }
  pts.unshift(new THREE.Vector2(0, .04)); pts.push(new THREE.Vector2(.205, 0)); pts.push(new THREE.Vector2(.225, -.004));
  const sgeo = new THREE.LatheGeometry(pts, 128); sgeo.rotateX(Math.PI / 2);
  {
    const p = sgeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); if (r < 1e-5) continue;
      const a = Math.atan2(y, x), t = THREE.MathUtils.smoothstep(r, .1, .2);
      const f = 1 + t * (.012 * Math.sin(3 * a + 1.3) + .009 * Math.sin(7 * a + .4) + .005 * Math.sin(12 * a + 2.2) + (r > .21 ? .022 * Math.sin(5 * a + .7) + .01 * Math.sin(11 * a) : 0));
      p.setXY(i, x * f, y * f);
    }
    sgeo.computeVertexNormals();
  }
  sgeo.scale(.78, 1, 1); planarUV(sgeo, .32, .41);
  const [sealMap, sealBump] = sealTextures();
  const sealMat = HQ
    ? new THREE.MeshPhysicalMaterial({ map: sealMap, bumpMap: sealBump, bumpScale: 2.6, roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .35, color: '#fffaf0', side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ map: sealMap, bumpMap: sealBump, bumpScale: 2.2, roughness: .5, metalness: 0, color: '#fffaf0', side: THREE.DoubleSide });
  const seal = shadowed(new THREE.Mesh(sgeo, sealMat));
  seal.position.set(0, H / 2 - D + .02, .05); env.add(seal);
  const sealShade = (() => {
    const S = 256, [c, x] = canvas(S, S), g = x.createRadialGradient(S / 2, S / 2, S * .2, S / 2, S / 2, S * .5);
    g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.62, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.4, .5), new THREE.MeshBasicMaterial({ map: tex(c, false), color: '#1a1806', transparent: true, depthWrite: false, opacity: .55 }));
    m.position.set(.014, H / 2 - D + .002, .0395); env.add(m); return m;
  })();

  const fadeables = [back, front, flapOut, flapIn, lace].flatMap((m) => Array.isArray(m.material) ? m.material : [m.material]);
  fadeables.forEach((m) => { m.transparent = true; });

  let dirty = true, visible = true, last = -1, sp = 0;
  let lang = document.body.dataset.lang || 'en';
  const setCard = () => {
    const t = cardTexture(lang); cardMat.map?.dispose(); cardMat.map = t; cardMat.emissiveMap = t;
    if (HQ) { cardMat.normalMap?.dispose(); cardMat.normalMap = cardNormal(t); }
    cardMat.needsUpdate = true;
  };
  setCard();
  document.addEventListener('langchange', (e) => { lang = e.detail; setCard(); dirty = true; });

  // fit the camera to the viewport: envelope ~56% of width on desktop, ~86% on a phone
  let camZ = 5, aspect = 1;
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight; aspect = w / h;
    renderer.setSize(w, h, false); camera.aspect = aspect;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const frac = aspect < .8 ? .84 : .42;
    camZ = Math.max((W / frac) / (2 * t * aspect), (H / .44) / (2 * t));
    camera.position.set(0, 0, camZ); camera.updateProjectionMatrix(); dirty = true;
  };
  addEventListener('resize', resize); resize();

  // pointer drift, desktop only
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    addEventListener('pointermove', (e) => { pointer.tx = e.clientX / innerWidth - .5; pointer.ty = e.clientY / innerHeight - .5; });
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);

  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!visible) return;
    // the act owns one extra screen at its end, where the garden opens over the card;
    // the envelope's own story plays over the first 3.2 screens as before
    const p = Math.min(1, (parseFloat(act.style.getPropertyValue('--sc-p')) || 0) * 4.2 / 3.2);
    sp += (p - sp) * (reduce ? 1 : .14);           // lerped playhead: no jitter from wheel steps
    pointer.x += (pointer.tx - pointer.x) * .06; pointer.y += (pointer.ty - pointer.y) * .06;
    const idle = reduce ? 0 : Math.sin(now / 1400) * .012;
    if (!dirty && Math.abs(sp - last) < 1e-4 && Math.abs(pointer.tx - pointer.x) < 1e-3 && !idle) return;
    last = sp; dirty = false;

    const settle = ease(seg(sp, 0, .16));
    const sealT = seg(sp, .12, .24), flapT = ease(seg(sp, .2, .42)), riseT = ease(seg(sp, .38, .58)), outT = ease(seg(sp, .54, .8));

    env.rotation.set(lerp(-.42, 0, settle) + pointer.y * .12 * (1 - outT), lerp(-.32, 0, settle) + pointer.x * .18 * (1 - outT), lerp(.05, 0, settle));
    const baseY = -(aspect < .8 ? .08 : .14);
    env.position.set(0, baseY + lerp(-.06, 0, settle) + idle - outT * 1.3, 0);

    // seal lifts off and falls away
    seal.position.z = .05 + easeOut(sealT) * .5; seal.position.y = H / 2 - D + .02 - sealT * sealT * .9;
    seal.rotation.set(sealT * 1.4, sealT * .6, sealT * .9); seal.visible = sealT < 1;
    seal.material.transparent = true; seal.material.opacity = 1 - seg(sealT, .6, 1);
    sealShade.material.opacity = .55 * (1 - seg(sealT, 0, .25)); sealShade.visible = sealShade.material.opacity > .005;

    // flap swings up toward the guest, then tucks behind once past vertical
    const a = -Math.PI * .985 * flapT; hinge.rotation.x = a; hinge.position.z = a < -Math.PI / 2 ? -.014 : .036;

    // card rises out, then flies to the camera and turns square to it
    const t2 = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fillZ = camZ - Math.max((cardW / (aspect < .8 ? .94 : .62)) / (2 * t2 * aspect), (cardH / .7) / (2 * t2));
    card.position.y = lerp(-.02, H * .6, riseT) + outT * (1.3 - H * .6 - baseY - .02);
    card.position.z = lerp(.016, fillZ, outT);
    card.rotation.x = 0;
    if (outT > 0) { env.updateMatrixWorld(); }
    // keep the flying card in world space so the envelope can fall away without it
    const envFade = 1 - seg(sp, .6, .74);
    fadeables.forEach((m) => { m.opacity = envFade; m.depthWrite = envFade > .98; });
    crease.opacity = .35 * envFade;
    for (const m of [back, front, flapOut, flapIn, lace]) m.visible = envFade > .01;
    back.castShadow = front.castShadow = flapOut.castShadow = lace.castShadow = envFade > .5;
    floor.material.opacity = floorOpacity * envFade;
    flapShade.material.opacity = .5 * envFade * (1 - seg(flapT, 0, .12)); flapShade.visible = flapShade.material.opacity > .005;
    card.castShadow = outT < .2;

    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);
  act.classList.add('gl-ready');
}

Promise.all([
  document.fonts.load('250px "Pinyon Script"'), document.fonts.load('500 60px "Cormorant Garamond"'), document.fonts.load('italic 500 60px "Cormorant Garamond"'),
]).catch(() => {}).then(() => {
  try { build(); } catch (e) { console.error(e); act.classList.add('gl-failed'); }
});
