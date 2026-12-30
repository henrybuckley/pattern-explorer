// Tiles that cover the whole plane, with no gaps and no overlaps.
//
// Take one or more seed points and all their copies under the group. Give each
// copy the region of the plane nearer to it than to any other copy (its Voronoi,
// or Dirichlet, cell). Those regions fill the plane, and because the copies are
// arranged by the group, so are the regions: the cell of a copy is the copy of
// the cell. One seed makes one shape of tile; with two or three seeds the tiles
// come in two or three shapes, which together make up a fundamental domain.
//
// To make the tiles interlock like Escher's, each straight edge can be bent. An
// edge is shared with a neighbouring tile, and that neighbour is a copy of one of
// the seed tiles, so every edge of a seed tile is paired with another edge of a
// seed tile: the move that carries the neighbour back to its seed carries one
// edge onto the other. Bending one edge and carrying the bend across keeps the
// tiles fitting. An edge paired with itself (the move turns or reflects it onto
// itself) can only take a bend which that move leaves alone; on a mirror that
// means staying straight.
(function (root) {
  'use strict';

  const Groups = root.Groups || require('./groups.js');
  const { apply, shifted } = Groups;
  const NEAR = 1e-7;
  const REACH = 2.6; // neighbours further than this from a seed are never needed

  function inverse(op) {
    const det = op.a * op.d - op.b * op.c;
    const a = op.d / det, b = -op.b / det, c = -op.c / det, d = op.a / det;
    return { a, b, c, d, e: -(a * op.e + b * op.f), f: -(c * op.e + d * op.f), det: 1 / det };
  }

  const same = (p, q, eps = 1e-6) => Math.abs(p[0] - q[0]) < eps && Math.abs(p[1] - q[1]) < eps;

  // Every copy of every seed near seed `p`, with the move that made it.
  function neighbours(group, seeds, p) {
    const found = [];
    const [pu, pv] = group.toFrac(p);
    seeds.forEach((seed, m) => {
      group.ops.forEach((op, k) => {
        const [qu, qv] = group.toFrac(apply(op, seed));
        const i0 = Math.round(pu - qu), j0 = Math.round(pv - qv);
        // A rosette has no translations: only the copies its operations make.
        const span = group.rosette ? 0 : 4;
        for (let i = group.rosette ? 0 : i0 - span; i <= (group.rosette ? 0 : i0 + span); i++) {
          for (let j = group.rosette ? 0 : j0 - span; j <= (group.rosette ? 0 : j0 + span); j++) {
            const move = shifted(group, op, i, j);
            const q = apply(move, seed);
            const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (d > NEAR && d < REACH) found.push({ q, m, move, d });
          }
        }
      });
    });
    return found.sort((x, y) => x.d - y.d);
  }

  // The Voronoi cell of p: a convex polygon whose edges remember which
  // neighbour they face (null for the edges of the starting square).
  function voronoiCell(p, near) {
    const big = REACH;
    let poly = [
      { v: [p[0] - big, p[1] - big], next: null }, { v: [p[0] + big, p[1] - big], next: null },
      { v: [p[0] + big, p[1] + big], next: null }, { v: [p[0] - big, p[1] + big], next: null },
    ];
    for (const nb of near) {
      const nx = nb.q[0] - p[0], ny = nb.q[1] - p[1];
      const limit = (nx * nx + ny * ny) / 2;
      const side = (v) => (v[0] - p[0]) * nx + (v[1] - p[1]) * ny - limit; // <= 0 is kept
      // Skip neighbours too far to cut the cell.
      if (poly.every((c) => side(c.v) <= 0)) continue;
      const out = [];
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k], b = poly[(k + 1) % poly.length];
        const sa = side(a.v), sb = side(b.v);
        const cut = () => {
          const t = sa / (sa - sb);
          return [a.v[0] + t * (b.v[0] - a.v[0]), a.v[1] + t * (b.v[1] - a.v[1])];
        };
        if (sa <= 0 && sb <= 0) out.push(a);
        else if (sa <= 0) { out.push(a); out.push({ v: cut(), next: nb }); } else if (sb <= 0) out.push({ v: cut(), next: a.next });
      }
      poly = out;
    }
    // Drop edges of no length.
    return poly.filter((c, k) => !same(c.v, poly[(k + 1) % poly.length].v, 1e-9));
  }

  // Bends for an edge from P to Q: offsets across the edge, as a share of its
  // length, at points along it. The first has no symmetry; the others are left
  // alone by a half turn about the middle, and by a reflection across it.
  const BENDS = [
    (s) => 0.8 * Math.sin(Math.PI * s) + 0.55 * Math.sin(2 * Math.PI * s),
    (s) => Math.sin(2 * Math.PI * s),
    (s) => Math.sin(Math.PI * s),
  ];
  const STEPS = 16;

  function bend(P, Q, shape, amount) {
    const dx = Q[0] - P[0], dy = Q[1] - P[1];
    const points = [];
    for (let k = 0; k <= STEPS; k++) {
      const s = k / STEPS;
      const o = amount * shape(s);
      points.push([P[0] + s * dx - o * dy, P[1] + s * dy + o * dx]);
    }
    return points;
  }

  // Does `move` leave the curve as it is (perhaps running the other way)?
  function keeps(move, curve) {
    const moved = curve.map((p) => apply(move, p));
    const n = curve.length - 1;
    return moved.every((p, k) => same(p, curve[k])) || moved.every((p, k) => same(p, curve[n - k]));
  }

  // The tiles for some seeds, one polygon per seed, in the plane. `interlock`
  // from 0 (straight edges) to 1 sets how far edges bend.
  // Bending too far makes an edge cross its neighbour where the tile has a sharp
  // corner, so the bend is eased off until every tile is a simple polygon.
  function tiles(group, seeds, { interlock = 0 } = {}) {
    if (group.frieze) {
      // A border: seeds stay inside the strip, and cells are cut off at its edges.
      const most = group.strip * 0.92;
      seeds = seeds.map(([x, y]) => [x, Math.max(-most, Math.min(most, y))]);
    }
    if (group.rosette) {
      // Seeds stay inside the rosette's disc, and off its centre (where all
      // their copies would meet); cells are cut off at the rim.
      const most = group.radius * 0.92, least = group.radius * 0.04;
      seeds = seeds.map(([x, y]) => {
        const r = Math.hypot(x, y);
        if (r < 1e-12) return [least, 0];
        const k = Math.max(least, Math.min(most, r)) / r;
        return [x * k, y * k];
      });
    }
    let cells = seeds.map((p) => voronoiCell(p, neighbours(group, seeds, p)));
    if (group.frieze) cells = cells.map((cell) => clipToStrip(cell, group.strip));
    if (group.rosette) cells = cells.map((cell) => clipToDisc(cell, group.radius));
    if (!(interlock > 0)) return cells.map((cell) => cell.map((c) => c.v));
    let amount = 0.28 * interlock;
    for (let tries = 0; tries < 10; tries++, amount *= 0.8) {
      const bent = bendAll(cells, seeds, amount);
      if (bent.every(simple)) return bent;
    }
    return cells.map((cell) => cell.map((c) => c.v));
  }

  // Cut a cell off at y = ±h. New edges along the strip's edges face nothing
  // (next: null), so they are never bent.
  function clipToStrip(cell, h) {
    let poly = cell;
    for (const sign of [1, -1]) {
      const side = (v) => sign * v[1] - h; // <= 0 is kept
      const out = [];
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k], b = poly[(k + 1) % poly.length];
        const sa = side(a.v), sb = side(b.v);
        const cut = () => {
          const t = sa / (sa - sb);
          return [a.v[0] + t * (b.v[0] - a.v[0]), sign * h];
        };
        if (sa <= 0 && sb <= 0) out.push(a);
        else if (sa <= 0) { out.push(a); out.push({ v: cut(), next: null }); } else if (sb <= 0) out.push({ v: cut(), next: a.next });
      }
      poly = out;
    }
    return poly.filter((c, k) => !same(c.v, poly[(k + 1) % poly.length].v, 1e-9));
  }

  // Cut a convex cell (corners anticlockwise) off at the circle of radius R
  // about the origin. Where the cell runs outside, the rim is followed instead,
  // in short steps between the two crossing points; those edges face nothing
  // (next: null), so they are never bent. The steps depend only on the two
  // crossings, so copies of a tile carry their rims onto each other exactly.
  const RIM_STEP = (2 * Math.PI) / 120;
  function clipToDisc(cell, R) {
    const inside = (v) => v[0] * v[0] + v[1] * v[1] <= R * R;
    // The corners inside, and where the edges go in through the rim or out.
    const seq = [];
    for (let k = 0; k < cell.length; k++) {
      const a = cell[k], b = cell[(k + 1) % cell.length];
      if (inside(a.v)) seq.push(a);
      const dx = b.v[0] - a.v[0], dy = b.v[1] - a.v[1];
      const A = dx * dx + dy * dy, B = 2 * (a.v[0] * dx + a.v[1] * dy), C = a.v[0] ** 2 + a.v[1] ** 2 - R * R;
      const disc = B * B - 4 * A * C;
      if (A < 1e-18 || disc <= 0) continue;
      const root = Math.sqrt(disc);
      const at = (t) => [a.v[0] + t * dx, a.v[1] + t * dy];
      // Along the edge, the line goes in at the first root and out at the second.
      const tIn = (-B - root) / (2 * A), tOut = (-B + root) / (2 * A);
      if (tIn > 1e-12 && tIn < 1 - 1e-12) seq.push({ v: at(tIn), next: a.next });
      if (tOut > 1e-12 && tOut < 1 - 1e-12) seq.push({ v: at(tOut), next: null, out: true });
    }
    const rim = (from, to, list) => {
      let sweep = to - from;
      while (sweep <= 1e-12) sweep += 2 * Math.PI;
      const steps = Math.ceil(sweep / RIM_STEP);
      for (let k = 1; k < steps; k++) {
        const t = from + (sweep * k) / steps;
        list.push({ v: [R * Math.cos(t), R * Math.sin(t)], next: null });
      }
    };
    if (!seq.length) {
      // The whole disc lies inside the cell (a cell wholly outside never happens:
      // its seed is inside the disc).
      const all = [{ v: [R, 0], next: null }];
      rim(0, 2 * Math.PI, all);
      return all;
    }
    // After each way out, follow the rim to the next way in.
    const out = [];
    seq.forEach((c, k) => {
      out.push({ v: c.v, next: c.next });
      if (c.out) {
        const d = seq[(k + 1) % seq.length];
        rim(Math.atan2(c.v[1], c.v[0]), Math.atan2(d.v[1], d.v[0]), out);
      }
    });
    return out.filter((c, k) => !same(c.v, out[(k + 1) % out.length].v, 1e-9));
  }

  function crosses(a, b, c, d) {
    const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  }

  function simple(poly) {
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        if (crosses(poly[i], poly[(i + 1) % n], poly[j], poly[(j + 1) % n])) return false;
      }
    }
    return true;
  }

  function bendAll(cells, seeds, amount) {
    const curves = cells.map((cell) => cell.map(() => null));
    cells.forEach((cell, a) => {
      cell.forEach((corner, k) => {
        if (curves[a][k] || !corner.next) return;
        const P = corner.v, Q = cell[(k + 1) % cell.length].v;
        const { m, move } = corner.next;
        // The partner edge: in seed m's tile, facing the copy of seed a that
        // the inverse move makes.
        const back = inverse(move);
        const facing = apply(back, seeds[a]);
        const l = cells[m].findIndex((c) => c.next && same(c.next.q, facing));
        if (l < 0) { curves[a][k] = [P, Q]; return; }
        if (m === a && l === k) {
          // Paired with itself: only a bend the move leaves alone will do.
          const shape = BENDS.find((b) => keeps(move, bend(P, Q, b, amount)));
          curves[a][k] = shape ? bend(P, Q, shape, amount) : [P, Q];
          return;
        }
        const curve = bend(P, Q, BENDS[0], amount);
        curves[a][k] = curve;
        curves[m][l] = curve.map((p) => apply(back, p));
      });
    });
    return cells.map((cell, a) => {
      const out = [];
      cell.forEach((corner, k) => {
        let curve = curves[a][k] || [corner.v, cell[(k + 1) % cell.length].v];
        if (!same(curve[0], corner.v)) curve = [...curve].reverse();
        out.push(...curve.slice(0, -1));
      });
      return out;
    });
  }

  // Where the seeds sit before the user moves them, in the motif's unit circle.
  const SEEDS = {
    1: [[0, 0]],
    2: [[-0.55, -0.2], [0.5, 0.35]],
    3: [[-0.6, -0.3], [0.55, -0.25], [0.05, 0.62]],
  };

  root.Tiles = { tiles, voronoiCell, neighbours, inverse, SEEDS, BENDS };
  if (typeof module === 'object') module.exports = root.Tiles;
})(globalThis);
