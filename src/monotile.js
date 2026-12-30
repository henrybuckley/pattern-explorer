// The 2023 aperiodic monotiles: the "hat" and the "spectre" (Smith, Myers,
// Kaplan and Goodman-Strauss). Each is a single shape whose copies tile the
// plane only without repeating. Both are built by substitution: clusters of
// tiles ("metatiles") are grouped into larger clusters of the same kinds, again
// and again.
//
// Both constructions are reimplemented from Craig S. Kaplan's code:
// - the hat from hatviz (github.com/isohedral/hatviz),
//   Copyright (c) 2023, Craig S. Kaplan, BSD 3-Clause License;
// - the spectre (outline, Gamma1/Gamma2 pair, quad points, the seven placing
//   rules, the reflection, the super-quad and the substitution table) from
//   spectreviz (cs.uwaterloo.ca/~csk/spectre/spectreviz.tar.gz),
//   Copyright (c) 2023, Craig S. Kaplan, BSD 3-Clause License.
// The full licence text, with its conditions and disclaimer, is in
// LICENSES.md, which goes with this file.
(function (root) {
  'use strict';

  const hr3 = Math.sqrt(3) / 2;
  const I = [1, 0, 0, 0, 1, 0];

  const mul = (A, B) => [
    A[0] * B[0] + A[1] * B[3], A[0] * B[1] + A[1] * B[4], A[0] * B[2] + A[1] * B[5] + A[2],
    A[3] * B[0] + A[4] * B[3], A[3] * B[1] + A[4] * B[4], A[3] * B[2] + A[4] * B[5] + A[5],
  ];
  function inv(T) {
    const det = T[0] * T[4] - T[1] * T[3];
    return [T[4] / det, -T[1] / det, (T[1] * T[5] - T[2] * T[4]) / det,
      -T[3] / det, T[0] / det, (T[2] * T[3] - T[0] * T[5]) / det];
  }
  const rot = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0];
  const trans = (x, y) => [1, 0, x, 0, 1, y];
  const apply = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2], M[3] * p[0] + M[4] * p[1] + M[5]];
  const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const rotAbout = (p, a) => mul(trans(p[0], p[1]), mul(rot(a), trans(-p[0], -p[1])));
  // The map taking the unit segment to p→q, and segment p1→q1 to p2→q2.
  const matchSeg = (p, q) => [q[0] - p[0], p[1] - q[1], p[0], q[1] - p[1], q[0] - p[0], p[1]];
  const matchTwo = (p1, q1, p2, q2) => mul(matchSeg(p2, q2), inv(matchSeg(p1, q1)));
  function intersect(p1, q1, p2, q2) {
    const d = (q2[1] - p2[1]) * (q1[0] - p1[0]) - (q2[0] - p2[0]) * (q1[1] - p1[1]);
    const u = ((q2[0] - p2[0]) * (p1[1] - p2[1]) - (q2[1] - p2[1]) * (p1[0] - p2[0])) / d;
    return [p1[0] + u * (q1[0] - p1[0]), p1[1] + u * (q1[1] - p1[1])];
  }

  // ---- The hat ---------------------------------------------------------------

  const hex = (x, y) => [x + 0.5 * y, hr3 * y];
  const HAT = [hex(0, 0), hex(-1, -1), hex(0, -2), hex(2, -2), hex(2, -1), hex(4, -2), hex(5, -1),
    hex(4, 0), hex(3, 0), hex(2, 2), hex(0, 3), hex(0, 2), hex(-1, 2)];

  const hatTile = (label) => ({ label });
  const meta = (shape, label) => ({ shape, label, children: [] });
  const vertex = (m, n, i) => apply(m.children[n].T, m.children[n].geom.shape[i]);

  function hatStart() {
    const H = meta([[0, 0], [4, 0], [4.5, hr3], [2.5, 5 * hr3], [1.5, 5 * hr3], [-0.5, hr3]], 'H');
    const S = H.shape;
    H.children.push({ T: matchTwo(HAT[5], HAT[7], S[5], S[0]), geom: hatTile('H') });
    H.children.push({ T: matchTwo(HAT[9], HAT[11], S[1], S[2]), geom: hatTile('H') });
    H.children.push({ T: matchTwo(HAT[5], HAT[7], S[3], S[4]), geom: hatTile('H') });
    H.children.push({ T: mul(trans(2.5, hr3), mul([-0.5, -hr3, 0, hr3, -0.5, 0], [0.5, 0, 0, 0, -0.5, 0])), geom: hatTile('H1') });
    const T = meta([[0, 0], [3, 0], [1.5, 3 * hr3]], 'T');
    T.children.push({ T: [0.5, 0, 0.5, 0, 0.5, hr3], geom: hatTile('T') });
    const two = (label) => [
      { T: [0.5, 0, 1.5, 0, 0.5, hr3], geom: hatTile(label) },
      { T: mul(trans(0, 2 * hr3), mul([0.5, hr3, 0, -hr3, 0.5, 0], [0.5, 0, 0, 0, 0.5, 0])), geom: hatTile(label) },
    ];
    const P = meta([[0, 0], [4, 0], [3, 2 * hr3], [-1, 2 * hr3]], 'P');
    P.children.push(...two('P'));
    const F = meta([[0, 0], [3, 0], [3.5, hr3], [3, 2 * hr3], [-1, 2 * hr3]], 'F');
    F.children.push(...two('F'));
    return { H, T, P, F };
  }

  const PATCH_RULES = [
    ['H'], [0, 0, 'P', 2], [1, 0, 'H', 2], [2, 0, 'P', 2], [3, 0, 'H', 2], [4, 4, 'P', 2],
    [0, 4, 'F', 3], [2, 4, 'F', 3], [4, 1, 3, 2, 'F', 0], [8, 3, 'H', 0], [9, 2, 'P', 0],
    [10, 2, 'H', 0], [11, 4, 'P', 2], [12, 0, 'H', 2], [13, 0, 'F', 3], [14, 2, 'F', 1],
    [15, 3, 'H', 4], [8, 2, 'F', 1], [17, 3, 'H', 0], [18, 2, 'P', 0], [19, 2, 'H', 2],
    [20, 4, 'F', 3], [20, 0, 'P', 2], [22, 0, 'H', 2], [23, 4, 'F', 3], [23, 0, 'F', 3],
    [16, 0, 'P', 2], [9, 4, 0, 2, 'T', 2], [4, 0, 'F', 3],
  ];

  function hatPatch(shapes) {
    const out = meta([]);
    for (const r of PATCH_RULES) {
      if (r.length === 1) { out.children.push({ T: I, geom: shapes[r[0]] }); continue; }
      let P, Q, X, k;
      if (r.length === 4) {
        const ch = out.children[r[0]];
        const poly = ch.geom.shape;
        P = apply(ch.T, poly[(r[1] + 1) % poly.length]);
        Q = apply(ch.T, poly[r[1]]);
        [X, k] = [shapes[r[2]], r[3]];
      } else {
        P = vertex(out, r[2], r[3]);
        Q = vertex(out, r[0], r[1]);
        [X, k] = [shapes[r[4]], r[5]];
      }
      const np = X.shape;
      out.children.push({ T: matchTwo(np[k], np[(k + 1) % np.length], P, Q), geom: X });
    }
    return out;
  }

  function recentre(m) {
    let cx = 0, cy = 0;
    for (const p of m.shape) { cx += p[0]; cy += p[1]; }
    cx /= m.shape.length;
    cy /= m.shape.length;
    m.shape = m.shape.map((p) => [p[0] - cx, p[1] - cy]);
    const M = trans(-cx, -cy);
    for (const ch of m.children) ch.T = mul(M, ch.T);
    return m;
  }

  function hatMetatiles(patch) {
    const ev = (n, i) => vertex(patch, n, i);
    const bps1 = ev(8, 2), bps2 = ev(21, 2);
    const rbps = apply(rotAbout(bps1, -2 * Math.PI / 3), bps2);
    const p72 = ev(7, 2), p252 = ev(25, 2);
    const llc = intersect(bps1, rbps, ev(6, 2), p72);
    let w = sub(ev(6, 2), llc);
    const Hs = [llc, bps1];
    w = apply(rot(-Math.PI / 3), w);
    Hs.push(add(Hs[1], w));
    Hs.push(ev(14, 2));
    w = apply(rot(-Math.PI / 3), w);
    Hs.push(sub(Hs[3], w));
    Hs.push(ev(6, 2));
    const pick = (shape, list, label) => {
      const m = meta(shape, label);
      for (const n of list) m.children.push({ T: patch.children[n].T, geom: patch.children[n].geom });
      return m;
    };
    const H = pick(Hs, [0, 9, 16, 27, 26, 6, 1, 8, 10, 15], 'H');
    const P = pick([p72, add(p72, sub(bps1, llc)), bps1, llc], [7, 2, 3, 4, 28], 'P');
    const F = pick([bps2, ev(24, 2), ev(25, 0), p252, add(p252, sub(llc, bps1))], [21, 20, 22, 23, 24, 25], 'F');
    const AAA = Hs[2];
    const BBB = add(Hs[1], sub(Hs[4], Hs[5]));
    const CCC = apply(rotAbout(BBB, -Math.PI / 3), AAA);
    const T = pick([BBB, CCC, AAA], [11], 'T');
    return { H: recentre(H), T: recentre(T), P: recentre(P), F: recentre(F) };
  }

  // Every tile under a metatile, as { label, T, path }, where path lists the
  // clusters it lies in, biggest first, as indices into `nodes`.
  function flatten(geom, T, out, nodes = [], path = []) {
    if (!geom.children) { out.push({ label: geom.label, T, path: path.slice() }); return out; }
    path.push(nodes.length);
    nodes.push({ label: geom.label });
    for (const ch of geom.children) flatten(ch.geom, mul(T, ch.T), out, nodes, path);
    path.pop();
    return out;
  }

  // ---- The spectre -------------------------------------------------------------

  const SPECTRE = [[0, 0], [1, 0], [1.5, -hr3], [1.5 + hr3, 0.5 - hr3], [1.5 + hr3, 1.5 - hr3],
    [2.5 + hr3, 1.5 - hr3], [3 + hr3, 1.5], [3, 2], [3 - hr3, 1.5], [2.5 - hr3, 1.5 + hr3],
    [1.5 - hr3, 1.5 + hr3], [0.5 - hr3, 1.5 + hr3], [-hr3, 1.5], [0, 1]];
  const LABELS = ['Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Phi', 'Psi'];
  const SUPER_RULES = {
    Gamma: ['Pi', 'Delta', null, 'Theta', 'Sigma', 'Xi', 'Phi', 'Gamma'],
    Delta: ['Xi', 'Delta', 'Xi', 'Phi', 'Sigma', 'Pi', 'Phi', 'Gamma'],
    Theta: ['Psi', 'Delta', 'Pi', 'Phi', 'Sigma', 'Pi', 'Phi', 'Gamma'],
    Lambda: ['Psi', 'Delta', 'Xi', 'Phi', 'Sigma', 'Pi', 'Phi', 'Gamma'],
    Xi: ['Psi', 'Delta', 'Pi', 'Phi', 'Sigma', 'Psi', 'Phi', 'Gamma'],
    Pi: ['Psi', 'Delta', 'Xi', 'Phi', 'Sigma', 'Psi', 'Phi', 'Gamma'],
    Sigma: ['Xi', 'Delta', 'Xi', 'Phi', 'Sigma', 'Pi', 'Lambda', 'Gamma'],
    Phi: ['Psi', 'Delta', 'Psi', 'Phi', 'Sigma', 'Pi', 'Phi', 'Gamma'],
    Psi: ['Psi', 'Delta', 'Psi', 'Phi', 'Sigma', 'Psi', 'Phi', 'Gamma'],
  };

  function spectreStart() {
    const quad = [SPECTRE[3], SPECTRE[5], SPECTRE[7], SPECTRE[11]];
    const system = {};
    for (const label of LABELS) {
      system[label] = label === 'Gamma'
        ? { label, quad, children: [
          { T: I, geom: { label: 'Gamma1' } },
          { T: mul(trans(SPECTRE[8][0], SPECTRE[8][1]), rot(Math.PI / 6)), geom: { label: 'Gamma2' } },
        ] }
        : { label, quad, children: [{ T: I, geom: { label } }] };
    }
    return system;
  }

  const SPECTRE_RULES = [[60, 3, 1], [0, 2, 0], [60, 3, 1], [60, 3, 1], [0, 2, 0], [60, 3, 1], [-120, 3, 3]];

  function spectreSupertiles(system) {
    const quad = system.Delta.quad;
    let Ts = [I];
    let total = 0, rotation = I, turned = quad;
    for (const [angle, from, to] of SPECTRE_RULES) {
      if (angle) {
        total += angle;
        rotation = rot(total * Math.PI / 180);
        turned = quad.map((q) => apply(rotation, q));
      }
      const target = apply(Ts[Ts.length - 1], quad[from]);
      const t = trans(target[0] - turned[to][0], target[1] - turned[to][1]);
      Ts.push(mul(t, rotation));
    }
    const R = [-1, 0, 0, 0, 1, 0];
    Ts = Ts.map((T) => mul(R, T));
    const superQuad = [apply(Ts[6], quad[2]), apply(Ts[5], quad[1]), apply(Ts[3], quad[2]), apply(Ts[0], quad[1])];
    const out = {};
    for (const label of LABELS) {
      out[label] = { label, quad: superQuad, children: SUPER_RULES[label].map((sub, i) => (sub ? { T: Ts[i], geom: system[sub] } : null)).filter(Boolean) };
    }
    return out;
  }

  // ---- The tilings --------------------------------------------------------------

  // The tiles of a patch, scaled so that it reaches at least `radius` from the
  // middle; each tile { kind, outline, centre, angle } with kind 1 for the
  // odd one out (the hat's mirror image, the spectre's "mystic" pair) and the
  // angle it is turned through, in degrees.
  //
  // The array also carries `clusters`: clusters[k] lists the clusters k + 1
  // steps up from the tiles, each { label, tiles } with the indices of its
  // tiles. For hats clusters[0] are the metatiles H, T, P and F (1 to 4 hats);
  // for spectres clusters[0] are the single tiles of the nine kinds (Gamma is
  // a pair) and clusters[1] the first supertiles (8 or 9 tiles).
  function tiling(which, levels) {
    let flat, shape, odd;
    const nodes = [];
    if (which === 'hat') {
      let tiles = hatStart();
      for (let k = 0; k < levels; k++) tiles = hatMetatiles(hatPatch(tiles));
      flat = flatten(tiles.H, I, [], nodes);
      shape = HAT;
      odd = (label) => label === 'H1';
    } else {
      let system = spectreStart();
      for (let k = 0; k < levels; k++) system = spectreSupertiles(system);
      flat = flatten(system.Delta, I, [], nodes);
      shape = SPECTRE;
      odd = (label) => label === 'Gamma2';
    }
    const tiles = flat.map(({ label, T }) => {
      const outline = shape.map((p) => apply(T, p));
      let cx = 0, cy = 0;
      for (const p of outline) { cx += p[0]; cy += p[1]; }
      const reflected = T[0] * T[4] - T[1] * T[3] < 0;
      return {
        label,
        kind: odd(label) ? 1 : 0,
        reflected,
        outline,
        centre: [cx / outline.length, cy / outline.length],
        angle: ((Math.round(Math.atan2(T[3], T[0]) * 180 / Math.PI) % 360) + 360) % 360,
      };
    });
    const depth = flat[0].path.length;
    tiles.clusters = [];
    for (let k = 0; k < depth; k++) {
      const byNode = new Map();
      flat.forEach((f, i) => {
        const n = f.path[depth - 1 - k];
        if (!byNode.has(n)) byNode.set(n, { label: nodes[n].label, tiles: [] });
        byNode.get(n).tiles.push(i);
      });
      tiles.clusters.push([...byNode.values()]);
    }
    return tiles;
  }

  // ---- Outlines of clusters ----------------------------------------------------

  const key = (p) => `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)}`;
  const signedArea = (poly) => {
    let a = 0;
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - p[1] * q[0]; });
    return a / 2;
  };

  // The outline of a group of tiles that meet edge to edge, as a list of
  // closed loops of points: the edges used by only one of them, chained. An
  // edge whose midpoint is a corner of one of the tiles is first cut there
  // (a hat's long edge meets two half-length edges of its neighbours).
  function boundary(polys) {
    const corners = new Set();
    for (const poly of polys) for (const p of poly) corners.add(key(p));
    const uses = new Map();
    const pieces = [];
    for (let poly of polys) {
      if (signedArea(poly) < 0) poly = poly.slice().reverse();
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        for (const [p, q] of corners.has(key(m)) ? [[a, m], [m, b]] : [[a, b]]) {
          const k = [key(p), key(q)].sort().join('|');
          uses.set(k, (uses.get(k) || 0) + 1);
          pieces.push([p, q, k]);
        }
      });
    }
    const from = new Map();
    for (const e of pieces) {
      if (uses.get(e[2]) !== 1) continue;
      const k = key(e[0]);
      if (!from.has(k)) from.set(k, []);
      from.get(k).push(e);
    }
    const loops = [];
    for (const list of from.values()) {
      while (list.length) {
        const loop = [];
        let e = list.pop();
        const start = key(e[0]);
        for (;;) {
          loop.push(e[0]);
          const k = key(e[1]);
          if (k === start) break;
          const next = from.get(k);
          if (!next || !next.length) break; // not closed: should not happen
          e = next.pop();
        }
        loops.push(loop);
      }
    }
    return loops;
  }

  // ---- Reshaping the hat -------------------------------------------------------

  // The hat is Tile(1, √3) of the paper: its edges are of two lengths, the
  // short ones (a) at multiples of 60° and the long ones (b) at 30° more. Every
  // Tile(a, b) fits together in the same way, so a hat tiling can be reshaped
  // by writing each corner as start + A + B, where A adds up the short edges
  // and B the long ones along any path of edges from a fixed start, and then
  // scaling A and B separately. Each tile's short edges add up to nothing, and
  // so do its long ones, which makes the sums the same along every path.
  //
  // hatShaper(tiles) works out A and B for every corner once; its `bad` counts
  // edges where two paths disagree (none, in a patch with no holes), and
  // at(p, alpha, beta) gives where corner p goes when the short edges are
  // scaled by alpha and the long ones by beta.
  function hatShaper(tiles) {
    const edges = new Map();
    const link = (p, q, type) => {
      for (const [s, t] of [[p, q], [q, p]]) {
        const k = key(s);
        if (!edges.has(k)) edges.set(k, { p: s, out: [] });
        edges.get(k).out.push({ to: key(t), type, v: sub(t, s) });
      }
    };
    for (const t of tiles) {
      t.outline.forEach((a, i) => {
        const b = t.outline[(i + 1) % t.outline.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 0.7) link(a, b, 0);
        else if (len < 0.95) link(a, b, 1);
        else {
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          link(a, m, 0); link(m, b, 0);
        }
      });
    }
    const parts = new Map();
    const first = edges.keys().next().value;
    const origin = edges.get(first).p;
    parts.set(first, [[0, 0], [0, 0]]);
    const queue = [first];
    let bad = 0;
    while (queue.length) {
      const k = queue.shift();
      const [A, B] = parts.get(k);
      for (const e of edges.get(k).out) {
        const next = e.type ? [A, add(B, e.v)] : [add(A, e.v), B];
        const had = parts.get(e.to);
        if (!had) { parts.set(e.to, next); queue.push(e.to); }
        else if (Math.hypot(...sub(had[0], next[0])) + Math.hypot(...sub(had[1], next[1])) > 1e-6) bad++;
      }
    }
    const at = (p, alpha, beta) => {
      const ab = parts.get(key(p));
      return [origin[0] + alpha * ab[0][0] + beta * ab[1][0], origin[1] + alpha * ab[0][1] + beta * ab[1][1]];
    };
    return { bad: bad / 2, at };
  }

  // The edge scales for a point on the slider from the chevron (0°) through
  // the hat (30°) and the turtle (60°) to the comet (90°): Tile(a, b) with
  // a = sin θ and b = cos θ, scaled to keep the hat's area. alpha and beta are
  // relative to the hat's own edges.
  function hatScales(theta) {
    const t = theta * Math.PI / 180;
    const alpha = 2 * Math.sin(t), beta = Math.cos(t) / hr3;
    // The hat's corners as sums of short and long edges, to measure its area.
    const parts = [[[0, 0], [0, 0]]];
    for (let i = 0; i + 1 < HAT.length; i++) {
      const v = sub(HAT[i + 1], HAT[i]);
      const [A, B] = parts[i];
      parts.push(Math.hypot(...v) < 1.4 || Math.hypot(...v) > 1.9 ? [add(A, v), B] : [A, add(B, v)]);
    }
    const shaped = (a, b) => parts.map(([A, B]) => [a * A[0] + b * B[0], a * A[1] + b * B[1]]);
    const s = Math.sqrt(Math.abs(signedArea(HAT) / signedArea(shaped(alpha, beta))));
    return { alpha: alpha * s, beta: beta * s };
  }

  // ---- Curved spectre edges ----------------------------------------------------

  // The two control points of a cubic Bézier S-curve from a to b. The curve
  // is the same drawn either way and turned half a turn about its middle, so
  // two neighbours' copies of a shared edge coincide; its mirror image is the
  // other S, which is why mirror-image spectres could no longer fit.
  const BULGE = 0.17;
  function sCurve(a, b) {
    const d = sub(b, a), n = [-d[1] * BULGE, d[0] * BULGE];
    return [[a[0] + d[0] / 3 + n[0], a[1] + d[1] / 3 + n[1]], [a[0] + (2 * d[0]) / 3 - n[0], a[1] + (2 * d[1]) / 3 - n[1]]];
  }
  // Points along the curve, from a to b, for tests and checks.
  function sCurvePoints(a, b, steps = 8) {
    const [c1, c2] = sCurve(a, b);
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      out.push([w[0] * a[0] + w[1] * c1[0] + w[2] * c2[0] + w[3] * b[0], w[0] * a[1] + w[1] * c1[1] + w[2] * c2[1] + w[3] * b[1]]);
    }
    return out;
  }

  root.Monotile = { HAT, SPECTRE, LABELS, tiling, boundary, hatShaper, hatScales, sCurve, sCurvePoints };
  if (typeof module === 'object') module.exports = root.Monotile;
})(globalThis);
