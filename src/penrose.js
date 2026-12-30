// Penrose tilings: five-fold symmetry, which no repeating pattern can have.
//
// In a pattern that repeats, every rotation centre has order 2, 3, 4 or 6 (the
// crystallographic restriction), so a 72° turn is impossible. Penrose's tilings
// get round that by never repeating. They are built here by repeatedly cutting
// "Robinson" triangles into smaller ones by the golden ratio, starting from a
// wheel of ten triangles around the origin, half of them mirrored. The result
// has five-fold turns and five mirrors about the origin, and no other symmetry.
//
// Two halves of a tile share their base, which is left undrawn, so the
// triangles pair up into thin and thick rhombs (Penrose's P3 tiling) or into
// kites and darts (P2). The cutting rules follow Jeff Preshing's well-known
// write-up of the method; the tests check every piece and every pairing.
(function (root) {
  'use strict';

  const PHI = (1 + Math.sqrt(5)) / 2;
  const KINDS = {
    rhombs: { name: 'Rhombs', tiles: ['thin rhomb', 'thick rhomb'] },
    kites: { name: 'Kites and darts', tiles: ['kite', 'dart'] },
  };

  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

  const STARTS = {
    sun: { name: 'Sun', title: 'Start from a sun: ten thin rhombs, or five kites, round the centre' },
    star: { name: 'Star', title: 'Start from a star: five thick rhombs, or five darts, round the centre' },
  };

  // Ten triangles meeting at the origin, every second one mirrored.
  //   Sun: their 36° corner at the origin: corner a for rhombs (ten thin
  //   rhombs point inwards), corner b, the tip of a half kite, for kites (a sun
  //   of five kites).
  //   Star: five whole tiles round the origin: thick rhombs by their 72°
  //   corner, or darts by their nose.
  function wheel(radius, kind = 'rhombs', start = 'sun') {
    const out = [];
    if (start === 'star') {
      const at = (t, r) => [r * Math.cos(t), r * Math.sin(t)];
      for (let k = 0; k < 5; k++) {
        const axis = (Math.PI / 10) * (1 + 4 * k);
        for (const side of [-1, 1]) {
          const off = axis + (side * Math.PI) / 5;
          out.push(kind === 'kites'
            ? { kind: 1, a: at(off, radius), b: at(axis, radius / PHI), c: [0, 0] }
            : { kind: 1, a: at(off, radius / PHI), b: [0, 0], c: at(axis, radius) });
        }
      }
      return out;
    }
    for (let i = 0; i < 10; i++) {
      let b = [radius * Math.cos(((2 * i - 1) * Math.PI) / 10), radius * Math.sin(((2 * i - 1) * Math.PI) / 10)];
      let c = [radius * Math.cos(((2 * i + 1) * Math.PI) / 10), radius * Math.sin(((2 * i + 1) * Math.PI) / 10)];
      if (i % 2 === 0) [b, c] = [c, b];
      out.push(kind === 'kites' ? { kind: 0, a: b, b: [0, 0], c } : { kind: 0, a: [0, 0], b, c });
    }
    return out;
  }

  // Cut every triangle into smaller ones, a golden ratio smaller.
  //   Rhombs: kind 0 is half a thin rhomb (36° at a), kind 1 half a thick one
  //   (108° at a). Kites: kind 0 is half a kite (its 36° tip at b, its tail
  //   at c), kind 1 half a dart (its 108° tail at b, its nose at c).
  // Either way the two halves of a tile share edge b–c, which is not drawn.
  function subdivide(triangles, kind = 'rhombs') {
    const out = [];
    for (const { kind: k, a, b, c } of triangles) {
      if (kind === 'kites') {
        if (k === 0) {
          const q = lerp(a, b, 1 / PHI);
          const r = lerp(b, c, 1 / PHI);
          out.push({ kind: 1, a: r, b: q, c: b }, { kind: 0, a: q, b: a, c: r }, { kind: 0, a: c, b: a, c: r });
        } else {
          const p = lerp(c, a, 1 / PHI);
          out.push({ kind: 1, a: b, b: p, c: a }, { kind: 0, a: p, b: c, c: b });
        }
      } else if (k === 0) {
        const p = lerp(a, b, 1 / PHI);
        out.push({ kind: 0, a: c, b: p, c: b }, { kind: 1, a: p, b: c, c: a });
      } else {
        const q = lerp(b, a, 1 / PHI);
        const r = lerp(b, c, 1 / PHI);
        out.push({ kind: 1, a: r, b: c, c: a }, { kind: 1, a: q, b: r, c: b }, { kind: 0, a: r, b: q, c: a });
      }
    }
    return out;
  }

  // How many cuts make tiles with sides about `edge` long, from a wheel this big.
  const stepsFor = (radius, edge) => Math.max(0, Math.ceil(Math.log(radius / edge) / Math.log(PHI)));

  function tiling(radius, steps, kind = 'rhombs', start = 'sun') {
    let triangles = wheel(radius, kind, start);
    for (let n = 0; n < steps; n++) triangles = subdivide(triangles, kind);
    return triangles;
  }

  // ---- Whole tiles, and what is drawn on them ------------------------------

  const key = (p) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}`;

  // Pairs the halves into whole tiles. Halves at the rim whose partner was
  // never made stay on their own, marked partial.
  function tiles(triangles) {
    const open = new Map();
    const out = [];
    for (const t of triangles) {
      const k = `${t.kind}|${key(t.b)}|${key(t.c)}`;
      const other = open.get(k);
      if (other) {
        open.delete(k);
        out.push({ kind: t.kind, halves: [other, t] });
      } else open.set(k, t);
    }
    for (const t of open.values()) out.push({ kind: t.kind, halves: [t], partial: true });
    return out;
  }

  // Penrose's matching arcs: in each half, one arc about corner b and one
  // about corner c, each crossing the outer edge from that corner to a. The
  // radius is the given fraction of that edge; colour 0 or 1. The values were
  // found by searching for the ones whose crossings agree between every pair of
  // neighbouring tiles, which the tests check; they meet every edge at a
  // golden point, 0.382 of the way along from one end.
  const ARCS = {
    rhombs: { radius: [[1 / PHI ** 2, 1 / PHI ** 2], [1 / PHI, 1 / PHI ** 2]], colour: [[1, 0], [1, 0]] },
    kites: { radius: [[1 / PHI ** 2, 1 / PHI ** 2], [1 / PHI, 1 / PHI]], colour: [[0, 1], [1, 0]] },
  };

  // The arcs of one half: [{ centre, radius, from, to, colour }], from and to
  // being the angles where it meets the half's edges.
  function arcs(half, kind) {
    const { radius, colour } = ARCS[kind];
    const angle = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
    return [['b', 'c'], ['c', 'b']].map(([at, other], corner) => {
      const centre = half[at];
      return {
        centre,
        radius: radius[half.kind][corner] * Math.hypot(half.a[0] - centre[0], half.a[1] - centre[1]),
        from: angle(centre, half.a),
        to: angle(centre, half[other]),
        colour: colour[half.kind][corner],
      };
    });
  }

  // The marking of an outer edge of a half: its ends, where its arc crosses it,
  // and the arc's colour. Both tiles that share an edge mark it the same way.
  function edgeMark(half, kind, corner) {
    const at = corner === 0 ? half.b : half.c;
    const f = ARCS[kind].radius[half.kind][corner];
    return { from: at, to: half.a, cross: lerp(at, half.a, f), colour: ARCS[kind].colour[half.kind][corner] };
  }

  // An outer edge bent according to its marking, as points from `from` to
  // `to` (both included). The bend runs from the end nearer the crossing and
  // depends on the colour, so both tiles that share the edge bend it alike, and
  // a tile only fits where the matching rules allow, as with Penrose's own
  // "chickens".
  function bentEdge(mark, amount, steps = 12) {
    const { from, to, cross, colour } = mark;
    const near = Math.hypot(cross[0] - from[0], cross[1] - from[1]) < Math.hypot(cross[0] - to[0], cross[1] - to[1]);
    const [n, f] = near ? [from, to] : [to, from];
    const dx = f[0] - n[0], dy = f[1] - n[1];
    const points = [];
    for (let k = 0; k <= steps; k++) {
      const s = k / steps;
      // Both shapes leave the corners flat, so sharp corners never fold over.
      const flat = Math.sin(Math.PI * s);
      const shape = colour ? 1.6 * flat * Math.sin(2 * Math.PI * s) * (1.2 - 0.6 * s) : 1.3 * flat * flat * (1.2 - 0.6 * s);
      const h = 0.12 * amount * shape;
      points.push([n[0] + s * dx - h * dy, n[1] + s * dy + h * dx]);
    }
    return near ? points : points.reverse();
  }

  // The outline of a half or of a whole tile, its outer edges bent by `amount`.
  function halfOutline(half, kind, amount) {
    const ba = amount ? bentEdge(edgeMark(half, kind, 0), amount) : [half.b, half.a];
    const ac = amount ? bentEdge(edgeMark(half, kind, 1), amount).reverse() : [half.a, half.c];
    return [...ba, ...ac.slice(1)];
  }
  function outline(tile, kind, amount = 0) {
    const [one, two] = tile.halves;
    const first = halfOutline(one, kind, amount);
    if (!two) return first;
    const second = halfOutline(two, kind, amount);
    // The second half runs b, a', c: go back round it from c to b.
    return [...first, ...second.reverse().slice(1, -1)];
  }

  // Ammann bars: on every tile, short straight segments that join across the
  // edges into five families of unbroken straight lines, spaced in a
  // never-repeating long-short sequence whose two gaps are in the golden ratio.
  // Each rhomb carries one line of each family. A line is given in the tile's own
  // frame (origin b, x along b to c, y towards the first half's corner a) by
  // the angle of its normal and its distance from b along that normal, in
  // units of the tiling's long edge. The values were found by fitting lines to
  // a large tiling until the segments met exactly; the tests check that they
  // do, from both starts.
  const Q = (PHI - 1) / 4; // 0.1545…
  const AMMANN = {
    rhombs: [
      [[0, Q], [36, -Q], [72, 1 - Q], [108, Q - 1], [144, Q]],
      [[0, (3 * PHI - 1) / 4], [36, Q], [72, -Q], [108, Q], [144, -Q]],
    ],
    // A kite carries three lines. A dart carries two, plus one ('notch') that
    // runs just behind its notch. That line also clips the corners of the two
    // kites that always fill the notch, so the dart draws it straight across,
    // over those corners, and the kites leave it out.
    kites: [
      [[0, Q], [72, Q], [108, -Q]],
      [[0, -(5 - 3 * PHI) / 4, 'notch'], [72, -3 * Q], [108, 3 * Q]],
    ],
  };

  // The parts of the line {p : p·n = d} inside a polygon, as segments.
  function clipLine(poly, n, d) {
    const hits = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const sp = p[0] * n[0] + p[1] * n[1] - d, sq = q[0] * n[0] + q[1] * n[1] - d;
      if ((sp < 0) !== (sq < 0)) {
        const t = sp / (sp - sq);
        hits.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
    const along = (p) => -p[0] * n[1] + p[1] * n[0];
    hits.sort((u, v) => along(u) - along(v));
    const out = [];
    for (let i = 0; i + 1 < hits.length; i += 2) out.push([hits[i], hits[i + 1]]);
    return out;
  }

  // A tile's Ammann segments: { from, to, family } with family 0-4 by the
  // line's direction.
  function ammann(tile, kind) {
    if (!AMMANN[kind]) return [];
    const { a, b, c } = tile.halves[0];
    const unit = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a[0] - c[0], a[1] - c[1]));
    const len = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ex = [(c[0] - b[0]) / len, (c[1] - b[1]) / len];
    let ey = [-ex[1], ex[0]];
    if ((a[0] - b[0]) * ey[0] + (a[1] - b[1]) * ey[1] < 0) ey = [-ey[0], -ey[1]];
    const poly = tile.halves.length === 2 ? [b, a, c, tile.halves[1].a] : [b, a, c];
    // A dart's notch (corner b) is filled by two kite corners whose shared edge
    // runs back along the dart's axis, one long edge, to the kites' tips.
    const tips = [b[0] - unit * ex[0], b[1] - unit * ex[1]];
    const notch = tile.halves.length === 2 ? [tips, a, c, tile.halves[1].a] : [tips, a, c, b];
    const out = [];
    for (const [deg, dist, where] of AMMANN[kind][tile.kind]) {
      const t = deg * Math.PI / 180;
      const n = [Math.cos(t) * ex[0] + Math.sin(t) * ey[0], Math.cos(t) * ex[1] + Math.sin(t) * ey[1]];
      const d = b[0] * n[0] + b[1] * n[1] + dist * unit;
      // Lines point along one of five directions, 36° apart.
      const ang = Math.atan2(n[1], n[0]);
      const family = ((Math.round((ang - Math.PI / 10) / (Math.PI / 5)) % 5) + 5) % 5;
      for (const [from, to] of clipLine(where === 'notch' ? notch : poly, n, d)) out.push({ from, to, family, n, d });
    }
    return out;
  }

  // Which way a tile points, as one of 5 directions (rhombs, which look the
  // same turned half round) or 10 (kites and darts).
  function direction(tile, kind) {
    const { b, c } = tile.halves[0];
    const turn = kind === 'kites' ? 2 * Math.PI : Math.PI;
    const t = ((Math.atan2(c[1] - b[1], c[0] - b[0]) % turn) + turn) % turn;
    return Math.round(t / (Math.PI / 5)) % (kind === 'kites' ? 10 : 5);
  }

  // Every corner where whole tiles meet, with how many of each tile meet
  // there. For kites and darts the seven possible corners have Conway's names.
  const KITE_CORNERS = { '5,0': 'sun', '0,5': 'star', '2,1': 'ace', '2,2': 'deuce', '3,2': 'jack', '4,1': 'queen', '2,3': 'king' };
  function corners(tileList) {
    const found = new Map();
    for (const tile of tileList) {
      if (tile.partial) continue;
      const [one, two] = tile.halves;
      for (const p of [one.a, one.b, one.c, two.a]) {
        const k = key(p);
        if (!found.has(k)) found.set(k, { p, counts: [0, 0] });
        found.get(k).counts[tile.kind]++;
      }
    }
    return [...found.values()];
  }
  const cornerName = (counts, kind) => (kind === 'kites' ? KITE_CORNERS[counts.join(',')] : null)
    || `${counts[0]} ${KINDS[kind].tiles[0]}${counts[0] === 1 ? '' : 's'}, ${counts[1]} ${KINDS[kind].tiles[1]}${counts[1] === 1 ? '' : 's'}`;

  // The symmetries of the whole tiling: turns by multiples of 72° about the
  // origin, and reflections in the five lines at 18° + 36° k through it.
  const MIRROR_ANGLES = [0, 1, 2, 3, 4].map((k) => (Math.PI / 10) * (1 + 2 * k));
  const mirrors = MIRROR_ANGLES.map((phi) => ({
    phi, offset: 0, glide: 0, u: [Math.cos(phi), Math.sin(phi)], n: [-Math.sin(phi), Math.cos(phi)],
  }));
  const ops = [];
  for (let k = 0; k < 5; k++) {
    const t = (2 * Math.PI * k) / 5;
    ops.push({ a: Math.cos(t), b: -Math.sin(t), c: Math.sin(t), d: Math.cos(t), e: 0, f: 0, det: 1 });
    const two = 2 * MIRROR_ANGLES[k];
    ops.push({ a: Math.cos(two), b: Math.sin(two), c: Math.sin(two), d: -Math.cos(two), e: 0, f: 0, det: -1 });
  }

  // Shown in the side panel in place of a wallpaper group.
  const group = {
    id: 'penrose',
    name: 'Penrose tiling',
    penrose: true,
    full: 'none: it never repeats',
    orbifold: '*55',
    latticeName: 'No',
    home: { x: 0, y: 0, r: 0.3 },
    look: 'Five-fold symmetry, which no repeating pattern can have. There is a single centre: turn the tiling 72° about it, or reflect it in one of the five mirrors through it, and it lands on itself. No slide does, because the tiling never repeats. Elsewhere, patches look almost five-fold but never quite are.',
    compare: [
      ['p6m', 'repeats, with 6-fold centres all over the plane. Penrose has one 5-fold centre and no lattice at all.'],
      ['p4m', 'has 4-fold turns, which fit a square lattice. A 72° turn fits no lattice, which is why Penrose cannot repeat.'],
      ['r-d5', 'is the symmetry of the Penrose tiling\'s centre on its own, as a single rosette: five mirrors and 5-fold turns, and nothing around them.'],
    ],
  };

  root.Penrose = { PHI, KINDS, STARTS, wheel, subdivide, tiling, stepsFor, mirrors, ops, group, MIRROR_ANGLES, tiles, arcs, edgeMark, bentEdge, outline, halfOutline, direction, corners, cornerName, KITE_CORNERS, ammann };
  if (typeof module === 'object') module.exports = root.Penrose;
})(globalThis);
