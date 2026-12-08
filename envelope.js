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

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// felted paper: base colour, fibres, fine grain
function paper(base, w = 1024, h = 1024, seed = 1) {
  const [c, x] = canvas(w, h);
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  let s = seed * 9301;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 26000; i++) {
    const v = r() > .5 ? 255 : 0;
    x.fillStyle = `rgba(${v},${v},${v},${r() * .05})`;
    x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  x.lineWidth = .6;
  for (let i = 0; i < 900; i++) {
    const px = r() * w, py = r() * h, a = r() * Math.PI * 2, l = 6 + r() * 22;
    x.strokeStyle = `rgba(255,250,240,${r() * .07})`;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * .6 + r() * 6, py + Math.sin(a) * l * .6, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  return c;
}
function grainBump(w = 512, h = 512) {
  const [c, x] = canvas(w, h); const d = x.createImageData(w, h);
  for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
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

function build() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 50);

  scene.add(new THREE.HemisphereLight('#fff6ea', '#cbb89c', 1.35));
  const key = new THREE.DirectionalLight('#fff1dc', 2.4); key.position.set(-2.2, 3, 4.2);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.bias = -.0004;
  Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: .5, far: 12 });
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ffe3c2', .7); rim.position.set(3, -1, 2); scene.add(rim);

  // soft floor shadow, the envelope floats above the page
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: .16 }));
  floor.position.z = -.35; floor.receiveShadow = true; scene.add(floor);
  // The floor only catches the shadow. It must never hide the envelope: when the
  // envelope tilts, its far corner dips behind this plane and used to get cut off.
  floor.material.depthWrite = false; floor.renderOrder = -1;

  const bump = grainBump();
  const oliveMap = tex(paper(C.olive, 1024, 1024, 3));
  const oliveIn = tex(paper(C.oliveDeep, 1024, 1024, 5));
  const mat = (map, opts = {}) => new THREE.MeshStandardMaterial({ map, roughness: .92, metalness: 0, bumpMap: bump, bumpScale: .9, side: THREE.DoubleSide, ...opts });

  const env = new THREE.Group(); scene.add(env);
  const shadowed = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  // back panel (the inside of the envelope shows darker olive)
  const back = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W, H, .012), [mat(oliveMap), mat(oliveMap), mat(oliveMap), mat(oliveMap), mat(oliveIn), mat(oliveMap)]));
  env.add(back);

  // the card
  const cardW = W * .92, cardH = cardW * .68;
  const cardMat = new THREE.MeshStandardMaterial({ roughness: .88, bumpMap: bump, bumpScale: .4, emissive: '#ffffff', emissiveIntensity: .32 });
  const card = shadowed(new THREE.Mesh(new THREE.BoxGeometry(cardW, cardH, .006), [cardMat, cardMat, cardMat, cardMat, cardMat, cardMat]));
  card.position.set(0, -.02, .016); env.add(card);

  // front pocket: everything but the V under the flap
  const pocket = new THREE.Shape();
  pocket.moveTo(-W / 2, -H / 2); pocket.lineTo(W / 2, -H / 2); pocket.lineTo(W / 2, H / 2); pocket.lineTo(0, -H * .06); pocket.lineTo(-W / 2, H / 2); pocket.closePath();
  const pg = new THREE.ShapeGeometry(pocket); planarUV(pg, W, H);
  const front = shadowed(new THREE.Mesh(pg, mat(oliveMap, { side: THREE.FrontSide })));
  front.position.z = .03; env.add(front);
  // fold creases on the pocket
  const crease = new THREE.LineBasicMaterial({ color: '#4c4925', transparent: true, opacity: .35 });
  for (const s of [-1, 1]) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s * W / 2, -H / 2, .032), new THREE.Vector3(0, -H * .06, .032)]);
    const ln = new THREE.Line(g, crease); env.add(ln);
  }

  // flap on a hinge at the top edge
  const hinge = new THREE.Group(); hinge.position.set(0, H / 2, .036); env.add(hinge);
  const fs = new THREE.Shape(); fs.moveTo(-W / 2, 0); fs.lineTo(W / 2, 0); fs.lineTo(0, -D); fs.closePath();
  const fg = new THREE.ShapeGeometry(fs); planarUV(fg, W, D, 0, -D / 2);
  const flapOut = shadowed(new THREE.Mesh(fg, mat(oliveMap, { side: THREE.FrontSide })));
  const flapIn = new THREE.Mesh(fg, mat(oliveIn, { side: THREE.BackSide }));
  hinge.add(flapOut, flapIn);
  const lg = new THREE.PlaneGeometry(W + .12, D + .12); lg.translate(0, -(D + .12) / 2 + .06, 0);
  const lace = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ map: laceTexture(), transparent: true, alphaTest: .25, roughness: .95, side: THREE.DoubleSide }));
  lace.position.z = .003; lace.castShadow = true; hinge.add(lace);

  // wax seal
  const pts = [];
  for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI / 2; pts.push(new THREE.Vector2(.2 - .028 + Math.sin(a) * .028, .028 * Math.cos(a) + .012)); }
  pts.unshift(new THREE.Vector2(0, .04)); pts.push(new THREE.Vector2(.205, 0));
  const sgeo = new THREE.LatheGeometry(pts, 96); sgeo.rotateX(Math.PI / 2); sgeo.scale(.78, 1, 1); planarUV(sgeo, .32, .41);
  const [sealMap, sealBump] = sealTextures();
  const seal = shadowed(new THREE.Mesh(sgeo, new THREE.MeshStandardMaterial({ map: sealMap, bumpMap: sealBump, bumpScale: 2.2, roughness: .5, metalness: 0, color: '#fffaf0', side: THREE.DoubleSide })));
  seal.position.set(0, H / 2 - D + .02, .05); env.add(seal);

  const fadeables = [back, front, flapOut, flapIn, lace].flatMap((m) => Array.isArray(m.material) ? m.material : [m.material]);
  fadeables.forEach((m) => { m.transparent = true; });

  let dirty = true, visible = true, last = -1, sp = 0;
  let lang = document.body.dataset.lang || 'en';
  const setCard = () => { const t = cardTexture(lang); cardMat.map?.dispose(); cardMat.map = t; cardMat.emissiveMap = t; cardMat.needsUpdate = true; };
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
    floor.material.opacity = .16 * envFade;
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
