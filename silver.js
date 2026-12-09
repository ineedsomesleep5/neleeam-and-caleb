// Silver: ornate silver frames, plaques and bezels, drawn here as SVG (no outside art).
// <div data-silver="cartouche|oval|invite|plaque|arch|bezel"> gets an <img> of its frame,
// sized to the element, with the ornaments spilling a little past its edges. The band's
// width is published as --band so the content can sit inside the opening, and a sheen
// layer, masked to the silver, can be swept across it from CSS with --sheen (0..1).
(() => {
  const TAU = Math.PI * 2;
  const f = (n) => (Math.round(n * 10) / 10).toString();
  const path = (pts, close = true) => {
    let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (let i = 1; i < pts.length; i++) d += 'L' + f(pts[i][0]) + ' ' + f(pts[i][1]);
    return close ? d + 'Z' : d;
  };

  // ---- outlines, as functions of how far in from the outer edge (d) ----
  const shapes = {
    rrect: (x, y, w, h, r) => (d) => {
      const X = x + d, Y = y + d, W = w - 2 * d, H = h - 2 * d, R = Math.max(0, r - d), p = [];
      const arc = (cx, cy, a0) => { for (let i = 0; i <= 10; i++) { const a = a0 + i / 10 * Math.PI / 2; p.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } };
      arc(X + W - R, Y + R, -Math.PI / 2); arc(X + W - R, Y + H - R, 0); arc(X + R, Y + H - R, Math.PI / 2); arc(X + R, Y + R, Math.PI);
      return p;
    },
    // a rectangle whose corners are scooped inward, as on old cast frames
    notch: (x, y, w, h, r) => (d) => {
      const rr = r + d, e = Math.sqrt(Math.max(0, rr * rr - d * d)), p = [];
      const corner = (cx, cy, p1, p2) => {
        let a1 = Math.atan2(p1[1] - cy, p1[0] - cx), a2 = Math.atan2(p2[1] - cy, p2[0] - cx);
        let da = a2 - a1; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        for (let i = 0; i <= 10; i++) { const a = a1 + da * i / 10; p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      };
      corner(x, y, [x + d, y + e], [x + e, y + d]);
      corner(x + w, y, [x + w - e, y + d], [x + w - d, y + e]);
      corner(x + w, y + h, [x + w - d, y + h - e], [x + w - e, y + h - d]);
      corner(x, y + h, [x + e, y + h - d], [x + d, y + h - e]);
      return p;
    },
    ellipse: (cx, cy, rx, ry) => (d) => {
      const p = [], n = 160;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * TAU; p.push([cx + Math.cos(a) * (rx - d), cy + Math.sin(a) * (ry - d)]); }
      return p;
    },
    // an old mirror: arched top and bottom, sides that swell a little, corners scooped inward
    mirror: (x, y, w, h, r, rise, bulge) => (d) => {
      const cx = x + w / 2, cy = y + h / 2, rr = r + d;
      const Rt = (w * w / 4 + rise * rise) / (2 * rise), hh = h - 2 * rise, Rs = (hh * hh / 4 + bulge * bulge) / (2 * bulge);
      const T = [cx, y + Rt], Bc = [cx, y + h - Rt], Rc = [x + w + bulge - Rs, cy], Lc = [x - bulge + Rs, cy];
      const TL = [x, y + rise], TR = [x + w, y + rise], BR = [x + w, y + h - rise], BL = [x, y + h - rise];
      const on = (C, R, a) => [C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R];
      const ang = (C, P) => Math.atan2(P[1] - C[1], P[0] - C[0]);
      // where the scoop around corner P meets the arc about C, moving from P's angle toward a1
      const hit = (C, R, P, a1) => {
        let lo = ang(C, P), hi = a1; if (hi - lo > Math.PI) hi -= TAU; if (lo - hi > Math.PI) hi += TAU;
        for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2, q = on(C, R, m); if (Math.hypot(q[0] - P[0], q[1] - P[1]) < rr) lo = m; else hi = m; }
        return (lo + hi) / 2;
      };
      const Rtd = Rt - d, Rsd = Rs - d, p = [];
      const run = (C, R, a0, a1, n, short) => {
        let da = a1 - a0; if (short) { while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; } else { while (da <= 0) da += TAU; while (da > TAU) da -= TAU; }
        for (let i = 0; i <= n; i++) p.push(on(C, R, a0 + da * i / n));
      };
      const tL = hit(T, Rtd, TL, -Math.PI / 2), tR = hit(T, Rtd, TR, -Math.PI / 2);
      const rT = hit(Rc, Rsd, TR, 0), rB = hit(Rc, Rsd, BR, 0);
      const bR = hit(Bc, Rtd, BR, Math.PI / 2), bL = hit(Bc, Rtd, BL, Math.PI / 2);
      const lB = hit(Lc, Rsd, BL, Math.PI), lT = hit(Lc, Rsd, TL, Math.PI);
      const scoop = (P, A, B) => run(P, rr, ang(P, A), ang(P, B), 12, true);
      run(T, Rtd, tL, tR, 60); scoop(TR, on(T, Rtd, tR), on(Rc, Rsd, rT));
      run(Rc, Rsd, rT, rB, 50); scoop(BR, on(Rc, Rsd, rB), on(Bc, Rtd, bR));
      run(Bc, Rtd, bR, bL, 60); scoop(BL, on(Bc, Rtd, bL), on(Lc, Rsd, lB));
      run(Lc, Rsd, lB, lT, 50); scoop(TL, on(Lc, Rsd, lT), on(T, Rtd, tL));
      return p;
    },
    // a rectangle with its corners cut off at 45 degrees
    chamfer: (x, y, w, h, c) => (d) => {
      const k = c + d * (Math.SQRT2 - 1), X = x + d, Y = y + d, X2 = x + w - d, Y2 = y + h - d;
      return [[X, y + k], [x + k, Y], [x + w - k, Y], [X2, y + k], [X2, y + h - k], [x + w - k, Y2], [x + k, Y2], [X, y + h - k]];
    },
    // an ellipse whose rim swells into even lobes
    scallop: (cx, cy, rx, ry, lobes, amp) => (d) => {
      const p = [], n = Math.max(160, lobes * 14);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + i / n * TAU, k = 1 + amp * Math.pow(Math.abs(Math.cos(a * lobes / 2)), 1.6);
        p.push([cx + Math.cos(a) * (rx - d) * k, cy + Math.sin(a) * (ry - d) * k]);
      }
      return p;
    },
    // a tablet with a gently arched top and softly rounded bottom corners
    archtop: (x, y, w, h, rise, rb) => (d) => {
      const R = (w * w / 4 + rise * rise) / (2 * rise), cx = x + w / 2, cy = y + R, Rd = R - d, X = x + d, X2 = x + w - d, half = w / 2 - d;
      const yS = cy - Math.sqrt(Math.max(0, Rd * Rd - half * half)), a0 = Math.atan2(yS - cy, X - cx), a1 = Math.atan2(yS - cy, X2 - cx);
      const rr = Math.max(0, rb - d), Yb = y + h - d, p = [];
      for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + i / 8 * Math.PI / 2; p.push([X + rr + Math.cos(a) * rr, Yb - rr + Math.sin(a) * rr]); }
      p.push([X, yS]);
      for (let i = 1; i < 60; i++) { const a = a0 + (a1 - a0) * i / 60; p.push([cx + Math.cos(a) * Rd, cy + Math.sin(a) * Rd]); }
      p.push([X2, yS]);
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push([X2 - rr + Math.cos(a) * rr, Yb - rr + Math.sin(a) * rr]); }
      return p;
    },
    arch: (x, y, w, h) => (d) => {
      const X = x + d, Y = y + d, W = w - 2 * d, H = h - 2 * d, R = W / 2, p = [[X, Y + H], [X, Y + R]];
      for (let i = 1; i < 60; i++) { const a = Math.PI + i / 60 * Math.PI; p.push([X + R + Math.cos(a) * R, Y + R + Math.sin(a) * R]); }
      p.push([X + W, Y + R], [X + W, Y + H]);
      return p;
    },
  };

  // walk a closed outline by arc length
  function walker(pts) {
    const seg = [], n = pts.length; let L = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([L, l, a, b]); L += l; }
    return { L, at(s) {
      s = ((s % L) + L) % L;
      let lo = 0, hi = seg.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (seg[m][0] <= s) lo = m; else hi = m - 1; }
      const [s0, l, a, b] = seg[lo], t = l ? (s - s0) / l : 0;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])];
    } };
  }

  // ---- ornament pieces (in local units) ----
  // a curl: a stroke whose curvature grows as it goes, so it runs out into a tight volute
  function curl(x, y, heading, L, turn, w0, w1 = w0 * .28, n = 90) {
    const a = 3.6 / L, k0 = turn * a / (Math.exp(a * L) - 1), ds = L / n, pts = [];
    let th = heading, px = x, py = y;
    for (let i = 0; i <= n; i++) {
      pts.push([px, py, th]);
      const k = k0 * Math.exp(a * i * ds);
      th += k * ds; px += Math.cos(th) * ds; py += Math.sin(th) * ds;
    }
    return ribbon(pts, (t) => w1 + (w0 - w1) * Math.pow(1 - t, .8) * (0.55 + 0.45 * Math.sin(Math.min(1, t * 6) * Math.PI / 2)), true);
  }
  // a band of varying width along points [x, y, heading]
  function ribbon(pts, wf, eye) {
    const L = [], R = [], n = pts.length - 1;
    pts.forEach(([x, y, th], i) => { const w = wf(i / n) / 2, nx = -Math.sin(th), ny = Math.cos(th); L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]); });
    let d = path(L.concat(R.reverse()));
    if (eye) { const [x, y] = pts[n], r = wf(1) * .9; d += `M${f(x + r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0Z`; }
    return d;
  }
  // a leaf with soft lobes, as two halves so its vein reads as a groove
  function leaf(x, y, heading, len, wid, bend = 0, lobes = 3) {
    const n = 40, pts = [];
    let th = heading - bend / 2, px = x, py = y; const ds = len / n;
    for (let i = 0; i <= n; i++) { pts.push([px, py, th]); th += bend / n; px += Math.cos(th) * ds; py += Math.sin(th) * ds; }
    const half = (side) => {
      const edge = pts.map(([px2, py2, t2], i) => {
        const u = Math.min(i / n, .985), w = wid * Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), .62) * (1 - .2 * (1 - Math.cos(u * lobes * TAU)) / 2) / 2;
        return [px2 - Math.sin(t2) * w * side, py2 + Math.cos(t2) * w * side];
      });
      const gap = wid * .035, spine = pts.map(([px2, py2, t2]) => [px2 - Math.sin(t2) * gap * side, py2 + Math.cos(t2) * gap * side]);
      return path(edge.concat(spine.reverse()));
    };
    return half(1) + half(-1);
  }
  // a scallop shell: a fan with a scalloped rim; its ribs are cut in as grooves
  let GR = '';
  function shell(x, y, dir, R, spread = 2.4, ribs = 9) {
    const ang = (u) => dir - spread / 2 + spread * u, rad = (u) => R * (0.8 + 0.2 * Math.sin(u * Math.PI));
    const P = [[x, y]];
    for (let i = 0; i <= ribs; i++) {
      const u = i / ribs, a = ang(u), r = rad(u), B1 = [x + Math.cos(a) * r, y + Math.sin(a) * r];
      if (!i) { P.push(B1); continue; }
      const um = (i - .5) / ribs, am = ang(um), rm = rad(um) * 1.16, B0 = P[P.length - 1], C = [x + Math.cos(am) * rm, y + Math.sin(am) * rm];
      for (let k = 1; k <= 7; k++) { const t = k / 7; P.push([(1 - t) * (1 - t) * B0[0] + 2 * (1 - t) * t * C[0] + t * t * B1[0], (1 - t) * (1 - t) * B0[1] + 2 * (1 - t) * t * C[1] + t * t * B1[1]]); }
    }
    for (let i = 1; i < ribs; i++) { const a = ang(i / ribs), r = rad(i / ribs) * .97; GR += `M${f(x + Math.cos(a) * R * .2)} ${f(y + Math.sin(a) * R * .2)}L${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}`; }
    const r0 = R * .19;
    return path(P) + dot(x, y, r0);
  }
  const dot = (x, y, r) => `M${f(x + r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0Z`;

  // ---- ornament groups, drawn about a point; mirrored by the caller ----
  // corner: origin at the frame's outer corner, x along the top edge, y down the side
  function cornerOrn(b) {
    let d = '';
    d += shell(b * .3, b * .3, -Math.PI * .75, b * 1.05, 2.1, 7);
    d += curl(b * .55, -b * .02, -0.15, b * 2.5, -Math.PI * 1.55, b * .4);
    d += curl(-b * .02, b * .55, Math.PI / 2 + 0.15, b * 2.5, Math.PI * 1.55, b * .4);
    d += leaf(b * .3, b * .1, -Math.PI * .56, b * 1.1, b * .62, -0.8, 2);
    d += leaf(b * .1, b * .3, -Math.PI * .94, b * 1.1, b * .62, 0.8, 2);
    d += dot(b * 1.7, b * .5, b * .08) + dot(b * .5, b * 1.7, b * .08);
    return d;
  }
  // crest: origin at the middle of the top edge, pointing up (-y)
  function crestOrn(b, big = 1) {
    const s = b * big; let d = '';
    d += shell(0, s * .25, -Math.PI / 2, s * 1.45, 2.5, 11);
    for (const m of [1, -1]) {
      const c = (x, y, h, L, t, w) => curl(m * x, y, m > 0 ? h : Math.PI - h, L, m * t, w);
      d += c(s * .75, s * .12, -0.35, s * 3.1, -Math.PI * 1.7, s * .42);
      d += c(s * .45, -s * .55, -1.25, s * 1.5, -Math.PI * 1.3, s * .2);
      d += leaf(m * s * .5, s * .05, m > 0 ? -1.0 : Math.PI + 1.0, s * 1.2, s * .66, m * -.8, 2);
      d += leaf(m * s * 1.25, -s * .02, m > 0 ? -0.2 : Math.PI + 0.2, s * 1.3, s * .58, m * -.9, 2);
    }
    d += dot(0, -s * 1.62, s * .13);
    return d;
  }
  // a little drop under the bottom edge: origin at the middle of the bottom edge, pointing down
  function dropOrn(b) {
    let d = shell(0, -b * .15, Math.PI / 2, b * .95, 2.2, 9);
    for (const m of [1, -1]) {
      d += curl(m * b * .55, b * .05, m > 0 ? 0.25 : Math.PI - 0.25, b * 2.1, m * Math.PI * 1.55, b * .26);
      d += leaf(m * b * .4, b * .2, m > 0 ? 0.9 : Math.PI - 0.9, b * 1.15, b * .4, m * .5);
    }
    return d;
  }
  // an ear on a side: origin at the middle of the right edge, pointing out (+x)
  function earOrn(b) {
    let d = shell(-b * .2, 0, 0, b * .95, 2, 7);
    for (const m of [1, -1]) {
      d += curl(b * .05, m * b * .55, m * (Math.PI / 2 - 0.3), b * 1.9, m * -Math.PI * 1.5, b * .24);
      d += leaf(b * .25, m * b * .35, m * 0.75, b * 1.05, b * .36, m * -.4);
    }
    return d;
  }
  // a laurel spray along an arc: origin, starting heading, length, bend (+ curls clockwise)
  function laurel(x, y, heading, len, bend, size) {
    let d = '', th = heading, px = x, py = y; const n = 9, ds = len / n;
    const stem = [];
    for (let i = 0; i <= n * 4; i++) { stem.push([px, py, th]); th += bend / (n * 4); px += Math.cos(th) * ds / 4; py += Math.sin(th) * ds / 4; }
    d += ribbon(stem, (t) => size * .14 * (1 - t * .6));
    for (let i = 1; i < n; i++) {
      const [sx, sy, st] = stem[i * 4], k = 1 - i / n * .45;
      d += leaf(sx, sy, st - 0.75, size * k, size * .38 * k, 0.25);
      d += leaf(sx, sy, st + 0.75, size * k, size * .38 * k, -0.25);
    }
    const [ex, ey, et] = stem[stem.length - 1];
    d += leaf(ex, ey, et, size * .7, size * .3, 0);
    return d;
  }

  // pieces of an ornament are joined with '|' so each is filled on its own and overlaps never cut holes
  // a palmette (anthemion): a fan of leaves over two volutes; origin at its foot, pointing up
  function palmette(b, n = 7) {
    const P = [];
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2, a = -Math.PI / 2 + k * .34, L = b * (1.6 - Math.abs(k) * .15);
      P.push(leaf(Math.sin(k * .3) * b * .08, -b * .12, a, L, b * .64 * (1 - Math.abs(k) * .07), k * .16, 2));
    }
    for (const m of [1, -1]) P.push(curl(m * b * .22, -b * .02, m > 0 ? 0.12 : Math.PI - 0.12, b * 1.7, m * Math.PI * 1.45, b * .25));
    P.push(dot(0, -b * .06, b * .24));
    return P.join('|');
  }
  // a soft, rounded petal: an egg shape from (x, y) out along a
  function petal(x, y, a, len, wid) {
    const p = [];
    for (let k = 0; k < 28; k++) {
      const t = k / 28 * TAU, u = (1 - Math.cos(t)) / 2, r = Math.sin(t) * wid / 2 * (0.75 + 0.35 * u);
      const px = u * len, c = Math.cos(a), sn = Math.sin(a);
      p.push([x + px * c - r * sn, y + px * sn + r * c]);
    }
    return path(p);
  }
  // a rosette: two rings of rounded petals round a boss
  function rosette(x, y, b, n = 8) {
    const P = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + .2; P.push(petal(x, y, a, b * .62, b * .42)); }
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU + .2; P.push(petal(x, y, a, b * .4, b * .26)); }
    P.push(dot(x, y, b * .19));
    return P.join('|');
  }
  // a ribbon bow: two loops, a knot and two forked tails; origin on the edge it is tied to, loops rising (-y)
  function bow(b) {
    const P = [];
    const ring = (cx, cy, rx, ry, t, rot) => {
      const o = [], q = [], c = Math.cos(rot), sn = Math.sin(rot);
      for (let i = 0; i < 48; i++) {
        const a = i / 48 * TAU, ex = Math.cos(a), ey = Math.sin(a);
        o.push([cx + (ex * rx) * c - (ey * ry) * sn, cy + (ex * rx) * sn + (ey * ry) * c]);
        q.push([cx + (ex * (rx - t)) * c - (ey * (ry - t * .8)) * sn, cy + (ex * (rx - t)) * sn + (ey * (ry - t * .8)) * c]);
      }
      return path(o) + path(q.reverse());
    };
    for (const m of [1, -1]) {
      P.push(ring(m * b * 1.0, -b * .62, b * 1.0, b * .5, b * .26, m * -.32));
      const pts = []; let th = m > 0 ? .55 : Math.PI - .55, x = m * b * .2, y = -b * .2; const n = 30, ds = b * 2 / n;
      for (let i = 0; i <= n; i++) { pts.push([x, y, th]); th += m * .3 / n; x += Math.cos(th) * ds; y += Math.sin(th) * ds; }
      const w = b * .34, L = [], R = [];
      pts.forEach(([px, py, t2], i) => { const ww = w * (.8 + .2 * i / n) / 2; L.push([px - Math.sin(t2) * ww, py + Math.cos(t2) * ww]); R.push([px + Math.sin(t2) * ww, py - Math.cos(t2) * ww]); });
      const [ex, ey, et] = pts[n];
      P.push(path(L.concat([[ex - Math.cos(et) * w * .7, ey - Math.sin(et) * w * .7]], R.reverse())));
    }
    P.push(`M${f(b * .36)} ${f(-b * .35)}a${f(b * .36)} ${f(b * .42)} 0 1 0 ${f(-b * .72)} 0a${f(b * .36)} ${f(b * .42)} 0 1 0 ${f(b * .72)} 0Z`);
    return P.join('|');
  }
  // corner with a rosette on the mitre, a leaf out and two small scrolls along the edges
  function cornerRosette(b) {
    return [rosette(b * .42, b * .42, b * 1.05), leaf(b * .15, b * .15, -Math.PI * .75, b * 1.25, b * .5, 0, 2),
      curl(b * 1.05, b * .02, 0.04, b * 1.9, -Math.PI * 1.4, b * .22), curl(b * .02, b * 1.05, Math.PI / 2 - 0.04, b * 1.9, Math.PI * 1.4, b * .22)].join('|');
  }
  // corner with a quarter fan of leaves
  function cornerFan(b) {
    const P = [];
    for (let i = 0; i < 5; i++) { const a = -Math.PI * (.95 - i * .1); P.push(leaf(b * .2, b * .2, a + Math.PI * 0, b * (1.25 - Math.abs(i - 2) * .14), b * .42, 0, 2)); }
    P.push(dot(b * .3, b * .3, b * .22));
    return P.join('|');
  }
  // a side ear made of a rosette between two scrolls; origin mid-edge, pointing out (+x)
  function scrollEar(b) {
    const P = [rosette(b * .45, 0, b * .9)];
    for (const m of [1, -1]) {
      P.push(curl(b * .05, m * b * .5, m * (Math.PI / 2 - 0.25), b * 2.0, m * -Math.PI * 1.55, b * .24));
      P.push(leaf(b * .3, m * b * .3, m * 0.6, b * 1.0, b * .34, m * -.4));
    }
    return P.join('|');
  }
  // half a garland of laurel, running out along an edge from a centre point (+x)
  function garlandHalf(b, len, bend) { return laurel(b * .25, -b * .05, -0.2, len, bend, b * .85); }

  // ---- the SVG ----
  function defs(b, id) {
    const blur = Math.max(.7, b * .045), ss = 2.2 + b * .02;
    return `<defs>
<linearGradient id="m${id}" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#7b8187"/><stop offset=".16" stop-color="#e9ecee"/><stop offset=".3" stop-color="#9da3a9"/>
<stop offset=".46" stop-color="#f6f7f8"/><stop offset=".6" stop-color="#8a9096"/><stop offset=".78" stop-color="#dde0e3"/><stop offset="1" stop-color="#6f757b"/></linearGradient>
<linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#eef0f2"/><stop offset=".5" stop-color="#cfd3d7"/><stop offset="1" stop-color="#b3b8bd"/></linearGradient>
<filter id="e${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="${f(blur)}" result="h"/>
<feDiffuseLighting in="h" surfaceScale="${f(ss)}" diffuseConstant="1.05" lighting-color="#fff" result="dl"><feDistantLight azimuth="235" elevation="50"/></feDiffuseLighting>
<feSpecularLighting in="h" surfaceScale="${f(ss)}" specularConstant="1.25" specularExponent="22" lighting-color="#fff" result="sl"><feDistantLight azimuth="235" elevation="38"/></feSpecularLighting>
<feComposite in="sl" in2="SourceAlpha" operator="in" result="s2"/>
<feComposite in="SourceGraphic" in2="dl" operator="arithmetic" k1="1.15" result="lit"/>
<feComposite in="s2" in2="lit" operator="arithmetic" k2=".85" k3="1" result="o"/>
<feComposite in="o" in2="SourceAlpha" operator="in" result="o2"/>
<feDropShadow in="o2" dx="${f(b * .03)}" dy="${f(b * .06)}" stdDeviation="${f(b * .06)}" flood-color="#0b0d0c" flood-opacity=".55"/>
</filter>
<filter id="o${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="${f(blur * .8)}" result="h"/>
<feDiffuseLighting in="h" surfaceScale="${f(ss * 1.2)}" diffuseConstant="1.05" lighting-color="#fff" result="dl"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting>
<feSpecularLighting in="h" surfaceScale="${f(ss * 1.2)}" specularConstant="1.3" specularExponent="20" lighting-color="#fff" result="sl"><feDistantLight azimuth="235" elevation="36"/></feSpecularLighting>
<feComposite in="sl" in2="SourceAlpha" operator="in" result="s2"/>
<feComposite in="SourceGraphic" in2="dl" operator="arithmetic" k1="1.15" result="lit"/>
<feComposite in="s2" in2="lit" operator="arithmetic" k2=".85" k3="1" result="o"/>
<feComposite in="o" in2="SourceAlpha" operator="in" result="o2"/>
<feDropShadow in="o2" dx="${f(b * .04)}" dy="${f(b * .08)}" stdDeviation="${f(b * .07)}" flood-color="#0b0d0c" flood-opacity=".6"/>
</filter></defs>`;
  }

  // worn, darker silver: a cooler, dimmer metal with tarnish settled in blotches and a fine stipple
  function aged(b, id, k = 1, tag = 'a') {
    return `<defs><filter id="${tag}${id}" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
<feColorMatrix in="SourceGraphic" type="matrix" values=".8 .03 0 0 .01  .02 .79 .02 0 .01  0 .03 .76 0 .01  0 0 0 1 0" result="dim"/>
<feTurbulence type="fractalNoise" baseFrequency="${f(1 / (b * 1.1))}" numOctaves="3" seed="11" result="n1"/>
<feColorMatrix in="n1" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${f(2.1 * k)} 0 0 0 ${f(-.82 - (1 - k) * .4)}" result="blot"/>
<feTurbulence type="fractalNoise" baseFrequency="${f(Math.min(.9, 6 / b))}" numOctaves="2" seed="4" result="n2"/>
<feColorMatrix in="n2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${f(1.3 * k)} 0 0 0 ${f(-.58 * k)}" result="grain"/>
<feMerge result="tar"><feMergeNode in="blot"/><feMergeNode in="grain"/></feMerge>
<feFlood flood-color="#26231d" result="pc"/><feComposite in="pc" in2="tar" operator="in" result="pt"/>
<feComposite in="pt" in2="SourceGraphic" operator="in" result="pt2"/>
<feMerge><feMergeNode in="dim"/><feMergeNode in="pt2"/></feMerge>
</filter></defs>`;
  }

  // deep green carving: the metal's brightness, read off and laid onto a ramp of velvet greens
  function velvet(id) {
    return `<defs><filter id="v${id}" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
<feColorMatrix in="SourceGraphic" type="matrix" values=".3 .59 .11 0 0  .3 .59 .11 0 0  .3 .59 .11 0 0  0 0 0 1 0" result="l"/>
<feComponentTransfer in="l"><feFuncR type="table" tableValues=".008 .018 .036 .075 .15 .34"/><feFuncG type="table" tableValues=".016 .034 .068 .13 .24 .45"/><feFuncB type="table" tableValues=".012 .025 .05 .1 .18 .36"/></feComponentTransfer>
</filter></defs>`;
  }

  // carved in the colour of the wall it hangs on: the lit carving's light and shade kept, its colour
  // and its shine taken away, so the frame reads as the same matte stuff as the wall, raised
  function flat(id, hex) {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const k = [.36, .52, .72, .9, 1.04, 1.26, 1.62];
    const t = ch => k.map(x => Math.min(1, ch * x).toFixed(4)).join(' ');
    return `<defs><filter id="w${id}" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
<feColorMatrix in="SourceGraphic" type="matrix" values=".3 .59 .11 0 0  .3 .59 .11 0 0  .3 .59 .11 0 0  0 0 0 1 0" result="l"/>
<feComponentTransfer in="l"><feFuncR type="table" tableValues="${t(c[0])}"/><feFuncG type="table" tableValues="${t(c[1])}"/><feFuncB type="table" tableValues="${t(c[2])}"/></feComponentTransfer>
</filter></defs>`;
  }

  // the molded band: an outer run (rope, beads or flutes), an ogee (leaves, egg-and-dart or laurel),
  // a flat, an inner run (beads, rope or dentils) and a lip; each ring its own piece so its edges catch the light
  function band(shape, b, id, solidFace, mould) {
    const [outer, mid, inner] = mould;
    const rings = [[.0, .13], [.15, .46], [.48, .66], [.86, 1]];
    let g = '';
    for (const [a, c] of rings) g += `<path fill-rule="evenodd" d="${path(shape(a * b))}${path(shape(c * b))}"/>`;
    const along = (dd, step, fn, phase = 0) => {
      const wk = walker(shape(dd)), n = Math.max(6, Math.round(wk.L / step)); let o = '';
      for (let i = 0; i < n; i++) { const [x, y, a] = wk.at((i + phase) / n * wk.L); o += fn(x, y, a, i); }
      return o;
    };
    const deg = (a, extra = 0) => f(a * 180 / Math.PI + extra);
    const rope = (dd) => { const rs = Math.max(3, b * .1); return along(dd, rs, (x, y, a) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rs * .62)}" ry="${f(b * .05)}" transform="rotate(${deg(a, 38)} ${f(x)} ${f(y)})"/>`); };
    const beads = (dd, r) => along(dd, r * 2.7, (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`);
    let ob = '', mb = '', ml = '', ib = '';
    if (outer === 'rope') ob = rope(.065 * b);
    else if (outer === 'beads') ob = beads(.065 * b, Math.max(.9, b * .058));
    else if (outer === 'flute') { const tw = Math.max(.7, b * .034), th = b * .11; ob = along(.065 * b, Math.max(2.2, b * .085), (x, y, a) => `<rect x="${f(x - tw / 2)}" y="${f(y - th / 2)}" width="${f(tw)}" height="${f(th)}" rx="${f(tw / 2)}" transform="rotate(${deg(a)} ${f(x)} ${f(y)})"/>`); }
    if (mid === 'leaves') {
      const lw = walker(shape(.44 * b)), step = b * .34, nl = Math.round(lw.L / step);
      for (let i = 0; i < nl; i++) { const [x, y, a] = lw.at(i / nl * lw.L); ml += leaf(x, y, a - Math.PI / 2, b * .3, b * .27, 0, 1); }
    } else if (mid === 'eggdart') {
      mb = along(.3 * b, b * .34, (x, y, a) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(b * .1)}" ry="${f(b * .125)}" transform="rotate(${deg(a)} ${f(x)} ${f(y)})"/>`);
      const dw = walker(shape(.44 * b)), nd = Math.max(6, Math.round(dw.L / (b * .34)));
      for (let i = 0; i < nd; i++) { const [x, y, a] = dw.at((i + .5) / nd * dw.L); ml += leaf(x, y, a + Math.PI / 2, b * .26, b * .09, 0, 1); }
    } else if (mid === 'laurel') {
      const lw = walker(shape(.3 * b)), nl = Math.round(lw.L / (b * .2));
      for (let i = 0; i < nl; i++) { const [x, y, a] = lw.at(i / nl * lw.L), s2 = i % 2 ? 1 : -1; ml += leaf(x - Math.sin(a) * s2 * b * .03, y + Math.cos(a) * s2 * b * .03, a + s2 * .42, b * .3, b * .13, 0, 1); }
    }
    if (inner === 'beads') ib = beads(.76 * b, Math.max(1, b * .07));
    else if (inner === 'rope') ib = rope(.76 * b);
    else if (inner === 'dentil') { const tw = b * .09, th = b * .14; ib = along(.76 * b, b * .17, (x, y, a) => `<rect x="${f(x - tw / 2)}" y="${f(y - th / 2)}" width="${f(tw)}" height="${f(th)}" transform="rotate(${deg(a)} ${f(x)} ${f(y)})"/>`); }
    let face = '';
    if (solidFace) face = `<path fill="url(#f${id})" d="${path(shape(1.04 * b))}" filter="url(#e${id})"/>`;
    const grp = (inner2, flt = 'e') => inner2 ? `<g fill="url(#m${id})" filter="url(#${flt}${id})">${inner2}</g>` : '';
    return `<path fill="#2c3034" fill-rule="evenodd" d="${path(shape(0))}${path(shape(b * 1.02))}"/>`
      + face + grp(g) + grp(ob) + grp(mb) + grp(ib)
      + (ml ? `<g fill="url(#m${id})" filter="url(#o${id})"><path d="${ml}"/></g>` : '');
  }

  let uid = 0;
  // Each kind of frame has a few designs; frames of the same kind take them in turn down the page,
  // so no two neighbours match. data-look="n" picks one by hand.
  const LOOKS = {
    cartouche: [{ out: 'notch', mould: ['rope', 'leaves', 'beads'], orn: 'cartouche' }],
    arch: [{ out: 'arch', mould: ['rope', 'leaves', 'beads'], orn: 'arch' }],
    // a plain oval: two runs of beads with a flat between, no ornament
    invite: [{ out: 'notch', mould: ['rope', 'leaves', 'beads'], orn: 'inviteFancy' }],
    plaque: [
      { out: 'notch', mould: ['rope', 'leaves', 'beads'], orn: 'plaqueShell' },
      { out: 'chamfer', mould: ['beads', 'eggdart', 'dentil'], orn: 'plaquePalmette' },
      { out: 'rrect', mould: ['flute', 'laurel', 'rope'], orn: 'plaqueBow' },
      { out: 'archtop', mould: ['rope', 'eggdart', 'beads'], orn: 'plaqueGarland' },
      { out: 'notch', mould: ['rope', 'leaves', 'beads'], orn: 'cartouche' },
      // the doorbell: an arched plate edged in beads, no ornament
      { out: 'mirror', mould: ['rope', 'leaves', 'beads'], orn: 'bellMirror', bw: .1, tone: 'old' },
    ],
    oval: [
      { out: 'ellipse', mould: ['rope', 'leaves', 'beads'], orn: 'ovalShell' },
      { out: 'ellipse', mould: ['beads', 'eggdart', 'rope'], orn: 'ovalBow' },
      { out: 'scallop', lobes: 26, amp: .03, mould: ['flute', 'laurel', 'beads'], orn: 'ovalPalmette' },
    ],
    bezel: [
      { out: 'ellipse', mould: ['rope', 'none', 'beads'] },
      { out: 'scallop', lobes: 12, amp: .1, mould: ['none', 'none', 'beads'] },
      { out: 'ellipse', mould: ['beads', 'none', 'rope'], orn: 'petals' },
      { out: 'scallop', lobes: 22, amp: .05, mould: ['flute', 'none', 'dentil'] },
      { out: 'ellipse', mould: ['rope', 'none', 'beads'], orn: 'crown' },
    ],
  };

  function svgFor(kind, w, h, look = 0, toneIn) {
    const id = ++uid, m = Math.min(w, h), L = (LOOKS[kind] || LOOKS.cartouche), lk = L[look % L.length];
    let b, bleed, x0, y0, shape, orn = '', solid = false, laurels = '';
    const B = (v) => Math.max(7, Math.min(v, 58));
    if (kind === 'bezel') { b = B(m * .16); bleed = b * (lk.orn ? 1.9 : .4) + (lk.amp || 0) * m * .5; }
    else if (kind === 'plaque') { b = B(m * (lk.bw || (lk.orn ? .13 : .075))); bleed = b * (lk.orn === 'cartouche' ? 4 : lk.orn === 'bellMirror' ? 3.6 : lk.orn ? 3.2 : .6); solid = true; }
    else if (kind === 'oval') { b = B(m * .085); bleed = b * 3.4 + (lk.amp || 0) * m * .5; }
    else if (kind === 'invite') { b = B(m * .085); bleed = b * 3.6; }
    else { b = B(m * .085); bleed = b * 4; }
    x0 = bleed; y0 = bleed;
    const cx = x0 + w / 2, cy = y0 + h / 2;
    if (lk.out === 'ellipse') shape = shapes.ellipse(cx, cy, w / 2, h / 2);
    else if (lk.out === 'scallop') shape = shapes.scallop(cx, cy, w / 2, h / 2, lk.lobes, lk.amp);
    else if (lk.out === 'arch') shape = shapes.arch(x0, y0, w, h);
    else if (lk.out === 'chamfer') shape = shapes.chamfer(x0, y0, w, h, b * 1.5);
    else if (lk.out === 'rrect') shape = shapes.rrect(x0, y0, w, h, b * 1.6);
    else if (lk.out === 'mirror') shape = shapes.mirror(x0, y0, w, h, b * 1.5, h * .065, w * .025);
    else if (lk.out === 'archtop') shape = shapes.archtop(x0, y0, w, h, Math.min(h * .14, w * .16), b * .9);
    else if (kind === 'plaque') shape = shapes.notch(x0, y0, w, h, b * 1.1);
    else shape = shapes.notch(x0, y0, w, h, b * 1.5);

    const O = (fn) => { GR = ''; const d = fn(); return { d, g: GR }; };
    let grooves = '';
    const at = (x, y, sx, sy, o, rot = 0) => {
      if (typeof o === 'string') o = { d: o, g: '' };
      const tr = `translate(${f(x)} ${f(y)})${rot ? ` rotate(${f(rot)})` : ''} scale(${sx} ${sy})`;
      if (o.g) grooves += `<path transform="${tr}" d="${o.g}"/>`;
      return o.d.split('|').map((d) => `<path transform="${tr}" d="${d}"/>`).join('');
    };
    const corners = (o) => at(x0, y0, 1, 1, o) + at(x0 + w, y0, -1, 1, o) + at(x0, y0 + h, 1, -1, o) + at(x0 + w, y0 + h, -1, -1, o);
    const sides = (o, y = cy) => at(x0 + w, y, 1, 1, o) + at(x0, y, -1, 1, o);
    const sprays = (y, len, bend, size) => { const lr = laurel(-b * .3, 0, Math.PI + 0.06, len, bend, size); return at(cx, y, 1, 1, lr) + at(cx, y, -1, 1, lr); };

    switch (lk.orn) {
      case 'cartouche':
        orn += corners(O(() => cornerOrn(b * 1.3)));
        orn += at(cx, y0, 1, 1, O(() => crestOrn(b, 1.7))) + at(cx, y0 + h, 1, 1, O(() => dropOrn(b * 1.35)));
        if (h > w * 1.15) orn += sides(O(() => earOrn(b * 1.05)));
        break;
      case 'arch': {
        const c = O(() => cornerOrn(b * 1.3));
        orn += at(x0, y0 + h, 1, -1, c) + at(x0 + w, y0 + h, -1, -1, c);
        orn += at(cx, y0, 1, 1, O(() => crestOrn(b, 1.7)));
        orn += sides(O(() => earOrn(b * 1.05)), y0 + w / 2);
        break;
      }
      case 'ovalShell':
        orn += at(cx, y0, 1, 1, O(() => crestOrn(b, 1.45)));
        laurels += sprays(y0 + h + b * .25, (w / 2) * 1.25, 1.25 * .95, b * 1.15);
        orn += at(cx, y0 + h + b * .1, 1, 1, O(() => dropOrn(b * .9)));
        break;
      case 'ovalBow':
        orn += at(cx, y0 + b * .35, 1, 1, bow(b * 1.25));
        orn += sides(rosette(0, 0, b * 1.15));
        orn += at(cx, y0 + h - b * .1, 1, -1, palmette(b * .95));
        break;
      case 'ovalPalmette': {
        orn += at(cx, y0 + b * .25, 1, 1, palmette(b * 1.35));
        const gl = laurel(b * .9, -b * .2, -0.05, (w / 2) * 1.3, 1.35, b * 1.0);
        laurels += at(cx, y0, 1, 1, gl) + at(cx, y0, -1, 1, gl);
        orn += at(cx, y0 + h - b * .2, 1, -1, bow(b * .85));
        break;
      }
      case 'plaqueShell':
        orn += corners(O(() => cornerOrn(b * .8)));
        orn += sides(O(() => earOrn(b * 1.3)));
        orn += at(cx, y0, 1, 1, O(() => crestOrn(b, 1.2))) + at(cx, y0 + h, 1, 1, O(() => dropOrn(b)));
        break;
      case 'plaquePalmette':
        orn += corners(cornerRosette(b * .85));
        orn += at(cx, y0 + b * .2, 1, 1, palmette(b * 1.3)) + at(cx, y0 + h - b * .2, 1, -1, palmette(b * .95));
        orn += sides(rosette(b * .15, 0, b * .9));
        break;
      case 'plaqueBow':
        orn += at(cx, y0 + b * .3, 1, 1, bow(b * 1.15));
        laurels += sprays(y0 + h + b * .35, w * .36, 0.45, b * .9);
        orn += at(cx, y0 + h + b * .1, 1, 1, rosette(0, 0, b * .95));
        orn += corners(dot(b * .55, b * .55, b * .2));
        break;
      case 'plaqueGarland': {
        const gh = garlandHalf(b, w * .34, .55);
        laurels += at(cx, y0 + b * .1, 1, 1, gh) + at(cx, y0 + b * .1, -1, 1, gh);
        orn += at(cx, y0 - b * .1, 1, 1, rosette(0, 0, b * 1.1));
        orn += sides(scrollEar(b * 1.0));
        orn += at(x0, y0 + h, 1, -1, cornerFan(b * .95)) + at(x0 + w, y0 + h, -1, -1, cornerFan(b * .95));
        orn += at(cx, y0 + h, 1, 1, O(() => dropOrn(b * .85)));
        break;
      }
      case 'inviteFancy': // the first cartouche, its scrolls a little smaller so it fits a phone
        orn += corners(O(() => cornerOrn(b * 1.08)));
        orn += at(cx, y0, 1, 1, O(() => crestOrn(b, 1.4))) + at(cx, y0 + h, 1, 1, O(() => dropOrn(b * 1.12)));
        orn += sides(O(() => earOrn(b * .9)));
        break;
      case 'bellMirror': // carved crests top and bottom, like an old hall mirror
        orn += at(cx, y0, 1, 1, O(() => crestOrn(b, 1.5)));
        orn += at(cx, y0 + h, 1, -1, O(() => crestOrn(b, 1.3)));
        break;
      case 'bellFancy': { // the invitation's scrollwork on the doorbell plate: crest, shoulders, ears, corners and drop
        const rise = Math.min(h * .14, w * .16), c = O(() => cornerOrn(b * 1.15));
        orn += at(x0, y0 + h, 1, -1, c) + at(x0 + w, y0 + h, -1, -1, c);
        orn += at(cx, y0, 1, 1, O(() => crestOrn(b, 1.55))) + at(cx, y0 + h, 1, 1, O(() => dropOrn(b * 1.2)));
        const sh = O(() => earOrn(b * .7));
        orn += at(x0 + w - b * .55, y0 + rise * .8, 1, 1, sh, -42) + at(x0 + b * .55, y0 + rise * .8, -1, 1, sh, 42);
        orn += sides(O(() => earOrn(b * 1.0)), y0 + h * .5);
        break;
      }
      case 'bellCrest':
        orn += at(cx, y0 + b * .3, 1, 1, palmette(b * 1.05));
        orn += at(cx, y0 + h, 1, 1, rosette(0, 0, b * 1.0));
        orn += at(x0, y0 + h, 1, -1, rosette(b * .5, b * .5, b * .85)) + at(x0 + w, y0 + h, -1, -1, rosette(b * .5, b * .5, b * .85));
        orn += sides(rosette(b * .1, 0, b * .7), y0 + h * .42);
        break;
      case 'petals': {
        const n = 14, P = [];
        for (let i = 0; i < n; i++) { const a = i / n * TAU, px = cx + Math.cos(a) * (w / 2 - b * .2), py = cy + Math.sin(a) * (h / 2 - b * .2); P.push(petal(px, py, a, b * 1.15, b * .55)); }
        orn += P.map((d) => `<path d="${d}"/>`).join('');
        break;
      }
      case 'crown':
        orn += at(cx, y0 + b * .15, 1, 1, palmette(b * .85, 5)) + at(cx, y0 + h, 1, 1, O(() => dropOrn(b * .75)));
        break;
    }
    const W = w + bleed * 2, H = h + bleed * 2;
    const ornG = orn ? `<g fill="url(#m${id})" filter="url(#o${id})">${orn}</g>` : '';
    const laurG = laurels ? `<g fill="url(#m${id})" filter="url(#o${id})">${laurels}</g>` : '';
    const sw = Math.max(.6, b * .035);
    const grG = grooves ? `<g fill="none" stroke-linecap="round"><g stroke="rgba(255,255,255,.55)" stroke-width="${f(sw)}" transform="translate(${f(sw * .7)} ${f(sw * .7)})">${grooves}</g><g stroke="rgba(28,32,36,.6)" stroke-width="${f(sw)}">${grooves}</g></g>` : '';
    const body = `${laurG}${band(shape, b, id, solid, lk.mould)}${ornG}${grG}`;
    const tone = toneIn || lk.tone;
    if (tone && tone.startsWith('flat')) {
      const hex = (tone.split(' ')[1] || '#191a17');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}">${defs(b, id)}${flat(id, hex)}<g filter="url(#w${id})">${body}</g></svg>`;
      const sil = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}"><g fill="#000">`
        + (solid ? `<path d="${path(shape(0))}"/>` : `<path fill-rule="evenodd" d="${path(shape(0))}${path(shape(b))}"/>`) + `${orn}${laurels}</g></svg>`;
      return { svg, sil, b, bleed };
    }
    if (tone === 'velvet') {
      // carved in the green of the velvet itself: the same lit carving, its light and shade mapped onto deep greens
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}">${defs(b, id)}${velvet(id)}<g filter="url(#v${id})">${body}</g></svg>`;
      const sil = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}"><g fill="#000">`
        + (solid ? `<path d="${path(shape(0))}"/>` : `<path fill-rule="evenodd" d="${path(shape(0))}${path(shape(b))}"/>`) + `${orn}${laurels}</g></svg>`;
      return { svg, sil, b, bleed };
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}">${defs(b, id)}${lk.tone === 'old' ? aged(b, id) + aged(b, id, .45, 'c') + `<g filter="url(#a${id})">${body}</g>` + (solid ? `<g filter="url(#c${id})"><path fill="url(#f${id})" d="${path(shape(1.04 * b))}" filter="url(#e${id})"/></g>` : '') : body}</svg>`;
    // a plain silhouette of the same silver, for masking the sheen
    const sil = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}"><g fill="#000">`
      + (solid ? `<path d="${path(shape(0))}"/>` : `<path fill-rule="evenodd" d="${path(shape(0))}${path(shape(b))}"/>`) + `${orn}${laurels}</g></svg>`;
    return { svg, sil, b, bleed };
  }


  // a lace-edged card: cream paper, a die-cut edge, pierced work, eyelets and a blind-embossed rule.
  // Four laces: round scallops with flowers, pointed scallops with picots, a fine edge with
  // ribbon slots, and deep fan scallops with pierced fans.
  const LACES = [
    { sp: 2.6, prof: (u) => .82 * Math.pow(Math.max(0, Math.sin(u * Math.PI)), .6) + .2 * Math.abs(Math.sin(u * Math.PI * 3)) * Math.sin(u * Math.PI), pierce: 'flower', eye: 'row', rules: 1 },
    { sp: 2.2, prof: (u) => .95 * Math.pow(1 - Math.abs(2 * u - 1), 1.35) + .06 * Math.sin(u * Math.PI), pierce: 'trefoil', eye: 'double', rules: 2, picot: true },
    { sp: 1.5, prof: (u) => .6 * Math.pow(Math.max(0, Math.sin(u * Math.PI)), .75), pierce: 'pin', eye: 'slots', rules: 1 },
    { sp: 3.7, prof: (u) => .72 * Math.pow(Math.max(0, Math.sin(u * Math.PI)), .5) + .26 * Math.abs(Math.sin(u * Math.PI * 4)) * Math.sin(u * Math.PI), pierce: 'fan', eye: 'row', rules: 2 },
  ];
  function laceFor(w, h, look = 0) {
    const lc = LACES[look % LACES.length];
    const id = ++uid, sc = Math.max(8, Math.min(17, Math.min(w, h) * .042)), bleed = sc * 3, x0 = bleed, y0 = bleed;
    const body = shapes.rrect(x0 + sc, y0 + sc, w - 2 * sc, h - 2 * sc, sc * 1.6);
    const wk = walker(body(0)), n = Math.round(wk.L / (sc * lc.sp)), step = wk.L / n, edge = [];
    for (let i = 0; i < n * 18; i++) {
      const sp = i / (n * 18) * wk.L, [x, y, a] = wk.at(sp), u = (sp % step) / step;
      const o = sc * lc.prof(u);
      edge.push([x + Math.sin(a) * o, y - Math.cos(a) * o]);
    }
    let holes = '', isl = '';
    const ell = (x, y, rx, ry, a) => { let d = ''; for (let k = 0; k <= 12; k++) { const t = k / 12 * TAU, px = Math.cos(t) * rx, py = Math.sin(t) * ry; d += (k ? 'L' : 'M') + f(x + px * Math.cos(a) - py * Math.sin(a)) + ' ' + f(y + px * Math.sin(a) + py * Math.cos(a)); } return d + 'Z'; };
    const fw = walker(body(sc * .25));
    for (let i = 0; i < n; i++) {
      const [x, y, a] = fw.at((i + .5) / n * fw.L), out = a - Math.PI / 2, ox = x + Math.sin(a) * sc * .05, oy = y - Math.cos(a) * sc * .05;
      if (lc.pierce === 'flower') {
        holes += dot(ox, oy, sc * .1);
        for (let k = 0; k < 6; k++) { const t = k / 6 * TAU + a; holes += ell(ox + Math.cos(t) * sc * .32, oy + Math.sin(t) * sc * .32, sc * .17, sc * .075, t); }
        const [x2, y2, a2] = fw.at(i / n * fw.L); holes += ell(x2 + Math.sin(a2) * sc * .1, y2 - Math.cos(a2) * sc * .1, sc * .16, sc * .07, a2 + Math.PI / 2);
      } else if (lc.pierce === 'trefoil') {
        for (const t of [-.62, 0, .62]) holes += ell(ox + Math.cos(out + t) * sc * .3, oy + Math.sin(out + t) * sc * .3, sc * .2, sc * .08, out + t);
        holes += dot(ox - Math.cos(out) * sc * .1, oy - Math.sin(out) * sc * .1, sc * .07);
      } else if (lc.pierce === 'pin') {
        holes += dot(ox, oy, sc * .075);
      } else if (lc.pierce === 'fan') {
        const bx = ox - Math.cos(out) * sc * .25, by = oy - Math.sin(out) * sc * .25;
        for (let k = -2; k <= 2; k++) { const t = out + k * .36; holes += ell(bx + Math.cos(t) * sc * .52, by + Math.sin(t) * sc * .52, sc * .26, sc * .075, t); }
        holes += dot(bx, by, sc * .1);
      }
      if (lc.picot) { const [tx, ty, ta] = wk.at((i + .5) / n * wk.L), r = sc * .13, o2 = sc * (lc.prof(.5) + .16); isl += dot(tx + Math.sin(ta) * o2, ty - Math.cos(ta) * o2, r); }
    }
    if (lc.eye === 'row' || lc.eye === 'double') {
      const rows = lc.eye === 'row' ? [[1.05, .065, .55]] : [[.95, .05, .48], [1.22, .05, .48]];
      rows.forEach(([o, r, gap], j) => { const pw = walker(body(sc * o)), np = Math.round(pw.L / (sc * gap)); for (let i = 0; i < np; i++) { const [x, y] = pw.at((i + j * .5) / np * pw.L); holes += dot(x, y, sc * r); } });
    } else if (lc.eye === 'slots') {
      const pw = walker(body(sc * 1.1)), np = Math.round(pw.L / (sc * 1.05));
      for (let i = 0; i < np; i++) { const [x, y, a] = pw.at(i / np * pw.L); holes += ell(x, y, sc * .3, sc * .075, a); }
    }
    const rule = lc.rules === 2 ? `${path(body(sc * 1.5))}${path(body(sc * 1.6))}${path(body(sc * 1.78))}${path(body(sc * 1.86))}` : `${path(body(sc * 1.55))}${path(body(sc * 1.72))}`;
    const W = w + bleed * 2, H = h + bleed * 2;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}"><defs>
<linearGradient id="pg${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbf3"/><stop offset=".55" stop-color="#fbf4e6"/><stop offset="1" stop-color="#f3e8d4"/></linearGradient>
<filter id="pp${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="7" result="n"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 .42  0 0 0 0 .36  0 0 0 0 .26  .32 0 0 0 -.1" result="nc"/>
<feComposite in="nc" in2="SourceAlpha" operator="in" result="tx"/>
<feGaussianBlur in="SourceAlpha" stdDeviation=".9" result="h"/>
<feDiffuseLighting in="h" surfaceScale="1.6" diffuseConstant="1.08" lighting-color="#fff" result="dl"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
<feComposite in="SourceGraphic" in2="dl" operator="arithmetic" k1="1.13" result="lit"/>
<feMerge result="m"><feMergeNode in="lit"/><feMergeNode in="tx"/></feMerge>
<feComposite in="m" in2="SourceAlpha" operator="in" result="m2"/>
<feDropShadow in="m2" dx="0" dy="${f(sc * .9)}" stdDeviation="${f(sc * 1.1)}" flood-color="#1a160c" flood-opacity=".38"/>
</filter>
<filter id="pr${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation=".7" result="h"/>
<feDiffuseLighting in="h" surfaceScale="2" diffuseConstant="1.1" lighting-color="#fff" result="dl"><feDistantLight azimuth="235" elevation="45"/></feDiffuseLighting>
<feComposite in="SourceGraphic" in2="dl" operator="arithmetic" k1="1" result="lit"/>
<feComposite in="lit" in2="SourceAlpha" operator="in"/>
</filter></defs>
<path fill="url(#pg${id})" fill-rule="evenodd" filter="url(#pp${id})" d="${path(edge)}${holes}${isl}"/>
<path fill="#f7efe1" fill-rule="evenodd" filter="url(#pr${id})" d="${rule}"/></svg>`;
    const sil = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}"><path fill-rule="evenodd" d="${path(edge)}${holes}${isl}"/></svg>`;
    return { svg, sil, b: sc * 2.4, bleed };
  }

  const url = (s) => 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s) + '")';
  const src = (s) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);

  // The engraved silver is costly to draw (lighting filters), so each frame is drawn once
  // into a bitmap at the screen's resolution; scrolling then only moves a picture.
  // Frames are drawn as they come near the screen, nearest first, one per frame.
  // If a browser will not let the drawing be read back, the SVG itself is shown.
  const queue = new Set(); let busy = false;
  const nearSet = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { nearSet.add(e.target); if (e.target._job) { queue.add(e.target._job); kick(); } } else nearSet.delete(e.target); });
  }, { rootMargin: '150% 100%' }) : null;
  function bake(el, img, sh, svg, W, H) {
    const job = { el, img, sh, svg, W, H }; img._job = job; el._job = job;
    if (!io || nearSet.has(el)) { queue.add(job); kick(); }
  }
  const kick = () => { if (!busy) { busy = true; requestAnimationFrame(next); } };
  function next() {
    // nearest to the middle of the screen first
    let best = null, bd = Infinity;
    const mid = innerHeight / 2;
    queue.forEach((j) => { if (j.img._job !== j) { queue.delete(j); return; } const r = j.el.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = j; } });
    if (!best) { busy = false; return; }
    queue.delete(best);
    const { el, img, sh, svg, W, H } = best, job = best;
    const show = (u) => { img.src = u; img.onload = () => { img.style.visibility = ''; sh.style.visibility = ''; el.classList.add('is-silvered'); }; };
    const done = () => requestAnimationFrame(next);
    // cap each bitmap (iPhones refuse canvases once their total memory runs out, and then draw them blank)
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    if (W * H * dpr * dpr > 3.2e6) dpr = Math.max(1, Math.sqrt(3.2e6 / (W * H)));
    const raw = new Image();
    const fail = () => {
      // keep whatever silver is already there; try again a moment later, and only then fall back to the raw drawing
      if (img._job !== job) return done();
      if (!job.tries) { job.tries = 1; setTimeout(() => { if (img._job === job) { queue.add(job); kick(); } }, 600); }
      else if (!img._url) show(raw.src);
      done();
    };
    raw.onload = () => {
      let c = null;
      try {
        c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(W * dpr)); c.height = Math.max(1, Math.round(H * dpr));
        const ctx = c.getContext('2d');
        if (!ctx) { c.width = c.height = 0; return fail(); }
        ctx.drawImage(raw, 0, 0, c.width, c.height);
        c.toBlob((bl) => {
          c.width = c.height = 0; // hand the canvas memory back straight away
          if (img._job === job) {
            if (bl && bl.size > 200) { const u = URL.createObjectURL(bl); const old = img._url; img._url = u; img._size = W + 'x' + H; show(u); if (old) setTimeout(() => URL.revokeObjectURL(old), 1000); done(); }
            else fail();
          } else done();
        }, 'image/png');
      } catch (e) { if (c) c.width = c.height = 0; fail(); }
    };
    raw.onerror = fail;
    raw.src = src(svg);
  }

  function stretch(el, w, h) {
    const bl = el._bleed || 0;
    el.querySelectorAll(':scope > .silver__img, :scope > .silver__sheen').forEach((n) => { n.style.width = w + bl * 2 + 'px'; n.style.height = h + bl * 2 + 'px'; });
  }

  function paint(el) {
    const kind = el.dataset.silver || 'cartouche';
    const w = Math.round(el.clientWidth), h = Math.round(el.clientHeight);
    if (w < 8 || h < 8) return;
    if (el._silverSize === w + 'x' + h) return;
    // a small change (a phone's toolbar sliding in or out) just stretches the drawing a hair; no redraw
    const p = el._drawn;
    if (p && Math.abs(w - p[0]) <= Math.max(3, p[0] * .06) && Math.abs(h - p[1]) <= Math.max(3, p[1] * .06)) { el._silverSize = w + 'x' + h; stretch(el, w, h); return; }
    el._silverSize = w + 'x' + h; el._drawn = [w, h];
    if (el._look == null) {
      el._look = el.dataset.look != null ? +el.dataset.look
        : [...document.querySelectorAll('[data-silver="' + kind + '"]')].indexOf(el);
      if (!(el._look >= 0)) el._look = 0;
    }
    const { svg, sil, b, bleed } = kind === 'lace' ? laceFor(w, h, el._look) : svgFor(kind, w, h, el._look, el.dataset.tone);
    let img = el.querySelector(':scope > .silver__img'), sh = el.querySelector(':scope > .silver__sheen');
    if (!img) {
      img = document.createElement('img'); img.className = 'silver__img'; img.alt = ''; img.setAttribute('aria-hidden', 'true'); img.decoding = 'async';
      sh = document.createElement('span'); sh.className = 'silver__sheen'; sh.setAttribute('aria-hidden', 'true');
      img.style.visibility = sh.style.visibility = 'hidden'; // until the silver is drawn
      el.prepend(sh); el.prepend(img);
    }
    for (const n of [img, sh]) { n.style.left = n.style.top = -bleed + 'px'; n.style.width = w + bleed * 2 + 'px'; n.style.height = h + bleed * 2 + 'px'; }
    el._bleed = bleed;
    bake(el, img, sh, svg, w + bleed * 2, h + bleed * 2);
    sh.style.webkitMaskImage = sh.style.maskImage = url(sil);
    el.style.setProperty('--band', b.toFixed(1) + 'px');
  }

  const all = () => document.querySelectorAll('[data-silver]');
  let t = 0;
  const ro = new ResizeObserver((es) => { clearTimeout(t); t = setTimeout(() => es.forEach((e) => paint(e.target)), 120); });
  function init() { all().forEach((el) => { if (io) io.observe(el); paint(el); ro.observe(el); }); }
  window.Silver = { paint, init, svgFor };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
