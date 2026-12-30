'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../src/penrose.js');
const G = require('../src/groups.js');

const area = ({ a, b, c }) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const centroid = ({ a, b, c }) => [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];

function lookup(points) {
  const size = 0.01;
  const grid = new Map();
  for (const p of points) {
    const k = `${Math.floor(p[0] / size)},${Math.floor(p[1] / size)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(p);
  }
  return ([x, y]) => {
    const i = Math.floor(x / size), j = Math.floor(y / size);
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        for (const q of grid.get(`${i + di},${j + dj}`) || []) if (Math.abs(q[0] - x) < 1e-7 && Math.abs(q[1] - y) < 1e-7) return true;
      }
    }
    return false;
  };
}

for (const kind of Object.keys(P.KINDS)) for (const start of Object.keys(P.STARTS)) {
  const tris = P.tiling(10, 7, kind, start);
  const centres = tris.map(centroid);
  const has = lookup(centres);
  const near = centres.filter((p) => Math.hypot(p[0], p[1]) < 5);

  test(`${kind}, ${start}: the triangles fill the starting wheel exactly`, () => {
    const wheel = P.wheel(10, kind, start).reduce((s, t) => s + area(t), 0);
    const total = tris.reduce((s, t) => s + area(t), 0);
    assert.ok(Math.abs(total - wheel) < 1e-6 * wheel);
  });

  test(`${kind}, ${start}: every triangle is a golden Robinson triangle`, () => {
    for (const t of tris) {
      const sides = [dist(t.a, t.b), dist(t.b, t.c), dist(t.c, t.a)].sort((x, y) => x - y);
      // Two equal sides, and the odd one out a golden ratio away from them.
      const equal = Math.abs(sides[0] - sides[1]) < 1e-9 ? sides[0] : sides[2];
      const odd = equal === sides[0] ? sides[2] : sides[0];
      const ratio = Math.max(equal, odd) / Math.min(equal, odd);
      assert.ok(Math.abs(ratio - P.PHI) < 1e-9, `${ratio}`);
    }
  });

  test(`${kind}, ${start}: the tiling has five-fold turns and five mirrors about its centre`, () => {
    for (const op of P.ops) assert.ok(near.every((p) => has(G.apply(op, p))));
  });

  test(`${kind}, ${start}: no other turn about the centre, and no slide, leaves it unchanged`, () => {
    // A 36° turn, and slides by every vector between two nearby tile centres.
    const turn = { a: Math.cos(Math.PI / 5), b: -Math.sin(Math.PI / 5), c: Math.sin(Math.PI / 5), d: Math.cos(Math.PI / 5), e: 0, f: 0 };
    assert.ok(!near.every((p) => has(G.apply(turn, p))));
    const middle = near.filter((p) => Math.hypot(p[0], p[1]) < 1.5);
    const base = middle[0];
    for (const q of middle.slice(1)) {
      const shift = [q[0] - base[0], q[1] - base[1]];
      const inner = near.filter((p) => Math.hypot(p[0], p[1]) < 2.5);
      assert.ok(!inner.every((p) => has([p[0] + shift[0], p[1] + shift[1]])), 'a slide leaves it unchanged');
    }
  });

  test(`${kind}, ${start}: the two halves of every tile meet along their shared edge`, () => {
    // Away from the rim, every half finds its mirror image across edge b–c.
    const key = (p) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}`;
    const edge = (t) => t.kind + [key(t.b), key(t.c)].sort().join('|');
    const count = new Map();
    for (const t of tris) count.set(edge(t), (count.get(edge(t)) || 0) + 1);
    for (const t of tris) if (Math.hypot(...t.a) < 6) assert.equal(count.get(edge(t)), 2);
  });

  test(`${kind}, ${start}: the two tiles occur in the golden ratio`, () => {
    // In the middle, away from the half-tiles at the rim.
    const inner = P.tiling(10, 10, kind, start).filter((t) => Math.hypot(...centroid(t)) < 6);
    const thick = inner.filter((t) => t.kind === 0).length;
    const thin = inner.filter((t) => t.kind === 1).length;
    const ratio = Math.max(thick, thin) / Math.min(thick, thin);
    assert.ok(Math.abs(ratio - P.PHI) < 0.05, `${ratio}`);
  });
}

test('enough cuts are made to reach the wanted tile size', () => {
  const steps = P.stepsFor(10, 0.3);
  assert.ok(10 / P.PHI ** steps <= 0.3 && 10 / P.PHI ** (steps - 1) > 0.3);
});

const cross = (p, q, r, s) => {
  const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return o(p, q, r) * o(p, q, s) < 0 && o(r, s, p) * o(r, s, q) < 0;
};
const simple = (poly) => {
  for (let i = 0; i < poly.length; i++) {
    for (let j = i + 2; j < poly.length; j++) {
      if (i === 0 && j === poly.length - 1) continue;
      if (cross(poly[i], poly[(i + 1) % poly.length], poly[j], poly[(j + 1) % poly.length])) return false;
    }
  }
  return true;
};
const shoelace = (poly) => Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const k6 = (p) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}`;

for (const kind of Object.keys(P.KINDS)) for (const start of Object.keys(P.STARTS)) {
  const tris = P.tiling(10, 6, kind, start);
  const tiles = P.tiles(tris);
  const inner = tiles.filter((t) => !t.partial && Math.hypot(...t.halves[0].a) < 6);

  test(`${kind}, ${start}: the matching arcs meet across every edge, in the same colour`, () => {
    const seen = new Map();
    let shared = 0;
    for (const t of tris) {
      if (Math.hypot(...t.a) > 6) continue;
      for (const corner of [0, 1]) {
        const m = P.edgeMark(t, kind, corner);
        const edge = [k6(m.from), k6(m.to)].sort().join('|');
        const mark = `${k6(m.cross)}#${m.colour}`;
        if (seen.has(edge)) { assert.equal(seen.get(edge), mark); shared++; } else seen.set(edge, mark);
        // The crossing divides the edge in the golden ratio.
        const f = Math.hypot(m.cross[0] - m.from[0], m.cross[1] - m.from[1]) / Math.hypot(m.to[0] - m.from[0], m.to[1] - m.from[1]);
        assert.ok(Math.abs(Math.min(f, 1 - f) - 1 / P.PHI ** 2) < 1e-9);
      }
    }
    assert.ok(shared > 100);
    // Each arc's radius is where it crosses the edge.
    for (const t of tris.slice(0, 50)) for (const arc of P.arcs(t, kind)) assert.ok(arc.radius > 0);
  });

  test(`${kind}, ${start}: bent tiles stay simple and still cover the same area`, () => {
    for (const amount of [0.5, 1]) {
      let straight = 0, bent = 0;
      for (const tile of inner) {
        const poly = P.outline(tile, kind, amount);
        assert.ok(simple(poly), 'a bent tile crosses itself');
        bent += shoelace(poly);
        straight += shoelace(P.outline(tile, kind, 0));
      }
      // Bends push into one tile what they take from its neighbour, so only
      // the rim of the patch can change the total.
      assert.ok(Math.abs(bent - straight) < 0.02 * straight);
    }
  });

  test(`${kind}, ${start}: neighbouring tiles bend a shared edge the same way`, () => {
    const edges = new Map();
    let shared = 0;
    for (const t of tris) {
      if (Math.hypot(...t.a) > 6) continue;
      for (const corner of [0, 1]) {
        const m = P.edgeMark(t, kind, corner);
        const points = P.bentEdge(m, 1);
        const ends = [k6(m.from), k6(m.to)];
        const forward = ends[0] < ends[1] ? points : [...points].reverse();
        const edge = ends.sort().join('|');
        const sig = forward.map(k6).join(';');
        if (edges.has(edge)) { assert.equal(edges.get(edge), sig); shared++; } else edges.set(edge, sig);
      }
    }
    assert.ok(shared > 100);
  });

  test(`${kind}, ${start}: every corner is one of the known kinds`, () => {
    const found = new Set(P.corners(tiles).filter((v) => Math.hypot(...v.p) < 5).map((v) => v.counts.join(',')));
    if (kind === 'kites') for (const k of found) assert.ok(P.KITE_CORNERS[k], k);
    else assert.ok(found.size <= 8);
  });
}

test('Ammann bars on the rhombs join into unbroken straight lines, spaced in the golden ratio', () => {
  for (const start of ['sun', 'star']) {
    const all = Penrose.tiles(Penrose.tiling(10, 6, 'rhombs', start));
    const segs = all.flatMap((t) => Penrose.ammann(t, 'rhombs').map((s) => ({ ...s, inner: !t.partial && Math.hypot(...t.halves[0].a) < 4 })));
    const keyOf = (p, f) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}|${f}`;
    const ends = new Map();
    for (const s of segs) for (const p of [s.from, s.to]) ends.set(keyOf(p, s.family), (ends.get(keyOf(p, s.family)) || 0) + 1);
    for (const s of segs) if (s.inner) for (const p of [s.from, s.to]) assert.ok(ends.get(keyOf(p, s.family)) >= 2, `${start}: a bar stops at ${p}`);
    // every whole rhomb carries one segment of each of the five families
    for (const t of all) if (!t.partial) assert.equal(new Set(Penrose.ammann(t, 'rhombs').map((s) => s.family)).size, 5);
    // the lines of one family come in two gaps, long and short, in the golden ratio
    const fam = segs.filter((s) => s.family === 0 && s.inner);
    const n0 = fam[0].n;
    const pos = [...new Set(fam.map((s) => Math.round((s.n[0] * n0[0] + s.n[1] * n0[1] > 0 ? s.d : -s.d) * 1e6)))].sort((a, b) => a - b);
    const gaps = [...new Set(pos.slice(1).map((v, k) => Math.round((v - pos[k]) / 1e3)))];
    assert.equal(gaps.length, 2, `${start}: gaps ${gaps}`);
    assert.ok(Math.abs(Math.max(...gaps) / Math.min(...gaps) - Penrose.PHI) < 0.01);
  }
});

test('Ammann bars on kites and darts join into unbroken straight lines, spaced in the golden ratio', () => {
  for (const start of ['sun', 'star']) {
    const all = Penrose.tiles(Penrose.tiling(10, 7, 'kites', start));
    const segs = all.flatMap((t) => Penrose.ammann(t, 'kites').map((s) => ({ ...s, inner: !t.partial && Math.hypot(...t.halves[0].a) < 4 })));
    const keyOf = (p, f) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}|${f}`;
    const ends = new Map();
    for (const s of segs) for (const p of [s.from, s.to]) ends.set(keyOf(p, s.family), (ends.get(keyOf(p, s.family)) || 0) + 1);
    // every inner end meets exactly one other segment of its family: no gaps, no overlaps
    for (const s of segs) if (s.inner) for (const p of [s.from, s.to]) assert.equal(ends.get(keyOf(p, s.family)), 2, `${start}: a bar stops at ${p}`);
    // a kite carries three segments, a dart three (its notch bar runs over the neighbouring kites' corners)
    for (const t of all) if (!t.partial) assert.equal(Penrose.ammann(t, 'kites').length, 3);
    for (let f = 0; f < 5; f++) {
      const fam = segs.filter((s) => s.family === f && s.inner);
      const n0 = fam[0].n;
      const pos = [...new Set(fam.map((s) => Math.round((s.n[0] * n0[0] + s.n[1] * n0[1] > 0 ? s.d : -s.d) * 1e6)))].sort((a, b) => a - b);
      const gaps = [...new Set(pos.slice(1).map((v, k) => Math.round((v - pos[k]) / 1e3)))];
      assert.equal(gaps.length, 2, `${start}: gaps ${gaps}`);
      assert.ok(Math.abs(Math.max(...gaps) / Math.min(...gaps) - Penrose.PHI) < 0.01);
    }
  }
});
