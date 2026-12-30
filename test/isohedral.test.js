'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/groups.js');
const I = require('../src/isohedral.js');
const E = require('../src/escher.js');

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const near = (p, q, eps = 1e-9) => Math.abs(p[0] - q[0]) < eps && Math.abs(p[1] - q[1]) < eps;

// Even-odd rule.
function inside(poly, [x, y]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function distToPolyline(poly, p) {
  let best = Infinity;
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k], b = poly[(k + 1) % poly.length];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
  }
  return best;
}

// Random bends on every edge that may bend, redrawn (smaller) until the tile is simple.
function randomShapes(proto, size = 0.22) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const shapes = {};
    for (const e of proto.edges) {
      if (e.master !== e.index || e.role === 'I') continue;
      const count = 1 + Math.floor(random() * 3);
      const half = e.role === 'S' || e.role === 'U';
      shapes[e.index] = Array.from({ length: count }, () => [half ? 0.05 + random() * 0.4 : 0.05 + random() * 0.9, (random() * 2 - 1) * size]);
    }
    if (I.valid(proto, shapes)) return shapes;
    size *= 0.98;
  }
  throw new Error(`${proto.type.id}: no simple random tile found`);
}

const protos = I.TYPES.map((t) => I.prototile(t.id));

// Tactile's 81 types; Grünbaum and Shephard's other twelve are left out.
const MISSING = [19, 35, 48, 60, 63, 65, 70, 75, 80, 87, 89, 92];

test("there are tactile's 81 types, each named by its IH number", () => {
  assert.equal(I.TYPES.length, 81);
  const ihs = I.TYPES.map((t) => t.ih);
  assert.equal(new Set(ihs).size, 81);
  for (let k = 1; k <= 93; k++) assert.equal(ihs.includes(k), !MISSING.includes(k), `IH${k}`);
  for (const t of I.TYPES) {
    assert.equal(t.id, `IH${String(t.ih).padStart(2, '0')}`);
    assert.ok(t.name && !/undefined/.test(t.name), `${t.id}: ${t.name}`);
  }
});

test('each type is placed in a wallpaper group, a whole tile per copy; every group but p3m1 has some', () => {
  for (const p of protos) {
    assert.ok(G.byId[p.type.group], `${p.type.id}: group ${p.type.group} exists`);
    assert.equal(p.group.id, p.type.group);
    assert.equal(p.vertices.length, p.type.sides, `${p.type.id}: sides`);
    assert.ok(I.simple(p.vertices), `${p.type.id}: straight tile is simple`);
    assert.ok(I.area(p.vertices) > 0, `${p.type.id}: anticlockwise`);
    // One tile for each copy the group makes in a cell, counting a tile with
    // symmetry of its own once.
    assert.ok(Math.abs(p.area * p.reps.length - p.group.cellArea) < 1e-9, `${p.type.id}: area`);
    assert.equal(p.reps.length * p.stab.length, p.group.ops.length, `${p.type.id}: copies × own symmetries = operations`);
  }
  const used = new Set(I.TYPES.map((t) => t.group));
  for (const g of G.groups) assert.equal(used.has(g.id), g.id !== 'p3m1', g.id);
});

// The old hand-built types of this file, matched to tactile's by fitting the
// corners: their Heesch names must come out of the moves found here.
const HEESCH = {
  IH41: 'T T T T', IH01: 'T T T T T T', IH84: 'C C C', IH46: 'C C C C', IH04: 'T C C T C C', IH43: 'T G T G',
  IH02: 'T G G T G G', IH06: 'C G C G G G', IH07: 'C3 C3 C3 C3 C3 C3', IH28: 'C C4 C4 C4 C4', IH55: 'C4 C4 C4 C4',
  IH39: 'C C3 C3', IH88: 'C C6 C6', IH31: 'C3 C3 C6 C6',
};
const cyclicMatch = (a, b) => {
  if (a.length !== b.length) return false;
  const rev = [...b].reverse();
  for (let s = 0; s < a.length; s++) {
    if (a.every((x, k) => x === b[(k + s) % b.length])) return true;
    if (a.every((x, k) => x === rev[(k + s) % b.length])) return true;
  }
  return false;
};

test("the moves found for the edges are the group's, and give Heesch's names", () => {
  for (const p of protos) {
    for (const e of p.edges) assert.ok(I.locate(p.group, e.move), `${p.type.id}: edge ${e.index} move is in the group`);
    if (p.stab.length === 1) assert.ok(p.heesch, `${p.type.id}: a tile without symmetry has a Heesch name`);
  }
  for (const [id, word] of Object.entries(HEESCH)) {
    const p = I.prototile(id);
    assert.ok(cyclicMatch(word.split(' '), p.heesch.split(' ')), `${id}: ${p.heesch} vs ${word}`);
  }
});

test('straight edges are exactly the ones on mirrors', () => {
  for (const p of protos) {
    const moves = I.nearMoves(p.group);
    for (const e of p.edges) {
      // On a mirror: a reflection of the group keeps both ends of the edge.
      const onMirror = moves.some((m) => m.a * m.d - m.b * m.c < 0 && near(G.apply(m, e.a), e.a, 1e-9) && near(G.apply(m, e.b), e.b, 1e-9));
      assert.equal(onMirror, e.role === 'I', `${p.type.id}: edge ${e.index} (${e.role}) on a mirror: ${onMirror}`);
    }
    if (G.byId[p.type.group].mirrored === 0) assert.equal(p.edges.filter((e) => e.letter === 'G' || e.letter === 'I').length, 0);
  }
});

function checkFit(p, shapes, label) {
  const { polygon, curves } = I.outline(p, shapes);
  assert.ok(I.simple(polygon), `${label}: simple`);
  assert.ok(Math.abs(I.area(polygon) - p.area) < 1e-9, `${label}: bending keeps the area (${I.area(polygon)} vs ${p.area})`);
  // Each edge is identical to the edge of the neighbour across it.
  for (const e of p.edges) {
    const mine = curves[e.index], theirs = curves[e.from].map((q) => G.apply(e.move, q)).reverse();
    // Proper moves run the shared edge the other way; mirror-images the same way.
    const proper = e.move.a * e.move.d - e.move.b * e.move.c > 0;
    const other = proper ? theirs : theirs.reverse();
    assert.equal(mine.length, other.length);
    mine.forEach((q, k) => assert.ok(near(q, other[k], 1e-9), `${label}: edge ${e.index} matches edge ${e.from} at point ${k}`));
  }
  // Copies cover every sampled point of a cell exactly once.
  const g = p.group;
  const box = { x0: -0.2, y0: -0.2, x1: 1.6, y1: 1.4 };
  const tiles = I.copies(p, box).map((c) => polygon.map((q) => G.apply(c.move, q)));
  for (let s = 0; s < 100; s++) {
    const q = g.toWorld([random(), random()]);
    let count = 0;
    for (const t of tiles) if (inside(t, q)) count++;
    if (count !== 1) {
      // A point right on an edge can count 0 or 2; anything else is a real fault.
      const edge = Math.min(...tiles.map((t) => distToPolyline(t, q)));
      assert.ok(edge < 1e-9, `${label}: point ${q} covered ${count} times`);
    }
  }
  return polygon;
}

test('straight tiles meet edge to edge, covering the plane once', () => {
  for (const p of protos) checkFit(p, {}, `${p.type.id} straight`);
});

test('randomly bent tiles still meet edge to edge, covering the plane once', () => {
  for (const p of protos) for (let r = 0; r < 2; r++) checkFit(p, randomShapes(p), `${p.type.id} bent #${r}`);
});

test('bends follow the edge shapes: S-curves turn onto themselves, mirror-curves reflect, straight edges stay straight', () => {
  for (const p of protos) {
    const shapes = randomShapes(p);
    // Give the straight edges a bend too: it must be ignored.
    for (const e of p.edges) if (e.role === 'I') shapes[e.index] = [[0.5, 0.3]];
    const { curves } = I.outline(p, shapes);
    for (const e of p.edges) {
      const c = curves[e.index];
      const m = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
      if (e.role === 'S') c.forEach((q, k) => assert.ok(near([2 * m[0] - q[0], 2 * m[1] - q[1]], c[c.length - 1 - k], 1e-9), `${p.type.id}: S edge`));
      if (e.role === 'U') {
        // Reflect across the line through the middle, square to the edge.
        const d = [e.b[0] - e.a[0], e.b[1] - e.a[1]], L2 = d[0] * d[0] + d[1] * d[1];
        const refl = (q) => { const s = ((q[0] - m[0]) * d[0] + (q[1] - m[1]) * d[1]) / L2; return [q[0] - 2 * s * d[0], q[1] - 2 * s * d[1]]; };
        c.forEach((q, k) => assert.ok(near(refl(q), c[c.length - 1 - k], 1e-9), `${p.type.id}: U edge`));
      }
      if (e.role === 'I') assert.equal(c.length, 2, `${p.type.id}: straight edge has no bend`);
    }
  }
});

// A copy of a tile is g(tile) for some g in the group, so the symmetries of
// the tiling are the group's moves times the bent tile's own symmetries. If
// the bent tile has only the symmetries its edges force (the ones counted as
// stab, which the group already has), the tiling has exactly its group.
// (A tile with every edge on a mirror cannot bend: it is a plain polygon, and
// may have symmetry its group does not count, such as the mirrors through the
// middle of IH72's rectangle. Grünbaum and Shephard tell those types apart by
// marks on the tiles; the colours do that here.)
test('a bent tile has only the symmetry its edges force, so the tiling has exactly its group', () => {
  for (const p of protos) {
    if (p.edges.every((e) => e.role === 'I')) continue;
    const shapes = randomShapes(p, 0.15);
    // The outline, and points to try all along it (a straight edge has only
    // its ends in the outline).
    const polygon = I.outline(p, shapes).polygon;
    const probes = [];
    polygon.forEach((q, k) => {
      const r = polygon[(k + 1) % polygon.length];
      const steps = Math.max(1, Math.round(Math.hypot(r[0] - q[0], r[1] - q[1]) / 0.05));
      for (let s = 0; s < steps; s++) probes.push([q[0] + ((r[0] - q[0]) * s) / steps, q[1] + ((r[1] - q[1]) * s) / steps]);
    });
    const V = p.vertices, n = V.length;
    let found = 0;
    for (let s = 0; s < n; s++) {
      for (const dir of [1, -1]) {
        // The isometry taking corner 0 to corner s and corner 1 to s ± 1.
        const A = V[0], B = V[1], C = V[s], D = V[(s + dir + n) % n];
        const l1 = Math.hypot(B[0] - A[0], B[1] - A[1]), l2 = Math.hypot(D[0] - C[0], D[1] - C[1]);
        if (Math.abs(l1 - l2) > 1e-9) continue;
        const a1 = Math.atan2(B[1] - A[1], B[0] - A[0]), a2 = Math.atan2(D[1] - C[1], D[0] - C[0]);
        for (const flip of [false, true]) {
          const map = (q) => {
            const x = q[0] - A[0], y = q[1] - A[1];
            const r = Math.hypot(x, y); let ang = Math.atan2(y, x) - a1;
            if (flip) ang = -ang;
            return [C[0] + r * Math.cos(ang + a2), C[1] + r * Math.sin(ang + a2)];
          };
          const worst = Math.max(...probes.filter((_, k) => k % 2 === 0).map((q) => distToPolyline(polygon, map(q))));
          if (worst < 1e-6) {
            found++;
            // It must be one of the symmetries the group already counts.
            const probe = [V[0][0] * 0.7 + V[1][0] * 0.3 + 0.01, V[0][1] * 0.7 + V[1][1] * 0.3 - 0.02];
            assert.ok(p.stab.some((st) => near(G.apply(st, probe), map(probe), 1e-6)), `${p.type.id}: corner 0 → ${s} is a known symmetry`);
          } else assert.ok(worst > 1e-4, `${p.type.id}: corner 0 → ${s} is clearly not a symmetry`);
        }
      }
    }
    assert.equal(found, p.stab.length, `${p.type.id}: ${found} symmetries of the bent tile vs ${p.stab.length}`);
  }
});

test('a tile put in the wrong group, or at a wrong place, is caught', () => {
  // The slid four-sided tile copied by p2 instead of p1: copies overlap.
  const p = I.prototile('IH41');
  const g = G.variant('p2', p.group.b);
  const wrong = { ...p, group: g, reps: [0, 1], canon: [{ op: 0, i: 0, j: 0 }, { op: 1, i: 0, j: 0 }] };
  assert.throws(() => checkFit(wrong, {}, 'wrong'));
  // A placement that does not carry the tiling onto its group is refused.
  assert.throws(() => I.prototile('IH55', [], { place: [0.4, 0.1, -0.1, 0.4, 0.05, 0] }));
});

test('neighbouring tiles get different colours, with 2 to 4 colours', () => {
  for (const p of protos) {
    const col = I.colouring(p);
    assert.ok(col, `${p.type.id}: colouring found`);
    assert.ok(col.colours >= 2 && col.colours <= 4);
    for (const c of I.copies(p, { x0: -1, y0: -1, x1: 2, y1: 2 }, 0)) {
      const mine = col.of(c.op, c.i, c.j);
      for (const e of p.edges) {
        const L = I.locate(p.group, G.compose(c.move, e.move));
        assert.notEqual(col.of(L.op, L.i, L.j), mine, `${p.type.id}: neighbours differ`);
      }
    }
    for (const want of [3, 4]) assert.ok(I.colouring(p, want).colours <= 4);
  }
});

test('a tile that crosses itself is refused', () => {
  const p = I.prototile('IH41');
  // An edge that runs forward and doubles back over itself.
  assert.equal(I.valid(p, { 0: [[0.8, 0.3], [0.2, 0.3]] }), false);
  assert.equal(I.valid(p, { 0: [[0.5, 0.1]] }), true);
});

test('bends given on any edge move onto its master edge unchanged', () => {
  for (const p of protos) {
    const shapes = randomShapes(p, 0.15);
    const { curves } = I.outline(p, shapes);
    for (const e of p.edges) {
      if (e.role === 'I' || e.master === e.index) continue;
      // The master's points, read off this edge, and moved back.
      const m = p.edges[e.master];
      const pts = I.controls(m.role, shapes[m.index] || []).slice(1, -1);
      const d = [m.b[0] - m.a[0], m.b[1] - m.a[1]], out = [d[1], -d[0]];
      const onE = pts.map(([t, n]) => G.apply(e.toThis, [m.a[0] + t * d[0] + n * out[0], m.a[1] + t * d[1] + n * out[1]]));
      const f = [e.b[0] - e.a[0], e.b[1] - e.a[1]], L2 = f[0] * f[0] + f[1] * f[1], fo = [f[1], -f[0]];
      let local = onE.map((q) => [((q[0] - e.a[0]) * f[0] + (q[1] - e.a[1]) * f[1]) / L2, ((q[0] - e.a[0]) * fo[0] + (q[1] - e.a[1]) * fo[1]) / L2]);
      // The move may run the edge the other way round.
      if (near(G.apply(e.toThis, m.a), e.b, 1e-9)) local = local.reverse();
      const back = I.onMaster(p, e.index, local);
      assert.equal(back.master, m.index);
      const again = I.outline(p, { ...shapes, [m.index]: back.points }).curves[e.index];
      curves[e.index].forEach((q, k) => assert.ok(near(q, again[k], 1e-7), `${p.type.id}: edge ${e.index}`));
    }
  }
});

// ---- Ready-made designs (src/escher.js) ----

test('each ready-made design fits: simple tile, edge to edge, covering the plane once', () => {
  assert.ok(E.PRESETS.length >= 6 && E.PRESETS.length <= 14);
  assert.equal(new Set(E.PRESETS.map((d) => d.id)).size, E.PRESETS.length);
  assert.equal(new Set(E.PRESETS.map((d) => d.name)).size, E.PRESETS.length);
  for (const d of E.PRESETS) {
    assert.ok(I.byId[d.type], `${d.id}: type ${d.type} exists`);
    assert.ok(!I.byId[d.id], `${d.id}: not a type's id`);
    const p = I.prototile(d.type, d.params, { place: d.place });
    assert.ok(I.valid(p, d.shapes), `${d.id}: does not cross itself`);
    // Bends only on edges that carry them.
    for (const k of Object.keys(d.shapes)) {
      const e = p.edges[+k];
      assert.ok(e && e.master === e.index && e.role !== 'I', `${d.id}: edge ${k} carries a bend`);
    }
    checkFit(p, d.shapes, d.id);
  }
});

test('each ready-made design gets its colours, its eyes sit inside it, and its text is short', () => {
  for (const d of E.PRESETS) {
    const p = I.prototile(d.type, d.params, { place: d.place });
    const col = I.colouring(p, d.colours);
    assert.equal(col.colours, d.colours, `${d.id}: ${d.colours} colours`);
    const { polygon } = I.outline(p, d.shapes);
    for (const m of d.marks) {
      if (m.eye) assert.ok(inside(polygon, m.eye) && distToPolyline(polygon, m.eye) > m.r, `${d.id}: eye inside`);
    }
    assert.ok(d.about.length <= 140, `${d.id}: short description`);
    assert.ok(!/escher/i.test(d.name), `${d.id}: plain name`);
  }
});

test('every tiling type has a plain design that fits, ready to reshape', () => {
  for (const t of I.TYPES) {
    const d = E.get(t.id);
    assert.equal(d.type, t.id);
    const p = I.prototile(d.type, d.params);
    assert.ok(I.valid(p, d.shapes), `${t.id}: plain design is simple`);
    assert.ok(I.colouring(p, d.colours).colours === d.colours);
    assert.ok(d.zoom >= 2 && d.zoom <= 5);
  }
  assert.equal(E.get('nothing'), null);
});

// Links made with the first version of the designs numbered the edges of the
// old hand-built types. Each case reshapes an old design the way such a link
// did; the numbers are the old tile's outline (points, sums, area), worked
// out with that version.
const OLD_LINKS = [
  { id: 'fish', eb: { 0: [], 1: [[0.15, 0.084], [0.35, 0.26], [0.5, 0.356], [0.56, 0.26], [0.63, 0.292], [0.85, 0.116]] }, n: 114, sx: 79.60325, sy: 24.3899, area: 0.5 },
  { id: 'bird', eb: { 0: [], 1: [[0.2, 0.1], [0.45, 0.34], [0.55, 0.46], [0.62, 0.3], [0.82, 0.14]] }, n: 98, sx: 7.61425, sy: 52.2431875, area: 0.35 },
  { id: 'puzzle', eb: { 0: [], 1: [[0.38, 0.02], [0.42, -0.036], [0.35, -0.124], [0.5, -0.204], [0.65, -0.124], [0.58, -0.036], [0.62, 0.02]] }, n: 130, sx: 46.327125, sy: 50.172875, area: 0.25 },
  { id: 'flower', eb: { 0: [], 1: [[0.5, 0.22]] }, n: 34, sx: 14.670711591, sy: 7.78722262, area: 0.144337567 },
  { id: 'turtle', eb: { 0: [], 3: [[0.2, 0.06], [0.23, 0.26], [0.31, 0.324], [0.39, 0.26], [0.42, 0.06], [0.68, -0.02], [0.76, -0.26], [0.84, -0.02]] }, n: 274, sx: 61.203418192, sy: 105.018719045, area: 0.288675135 },
  { id: 'fox', eb: { 0: [], 2: [[0.1, 0.1], [0.2, 0.3], [0.35, 0.5], [0.45, 0.46], [0.6, 0.18], [0.8, 0.06]] }, n: 194, sx: 111.604814048, sy: 58.070490057, area: 0.866025404 },
  { id: 'leaf', eb: { 0: [], 3: [[0.5, 0.084]] }, n: 98, sx: 20.025625, sy: 109.376685, area: 0.7 },
];

test('links from the first version still open with their reshaping, exactly', () => {
  for (const c of OLD_LINKS) {
    const d = E.byId[c.id];
    const shapes = E.fromLink(d, c.eb, true);
    assert.ok(shapes, `${c.id}: old link read`);
    const poly = I.outline(I.prototile(d.type, d.params, { place: d.place }), shapes).polygon;
    assert.equal(poly.length, c.n, `${c.id}: points`);
    assert.ok(Math.abs(poly.reduce((s, p) => s + p[0], 0) - c.sx) < 1e-7, `${c.id}: x sum`);
    assert.ok(Math.abs(poly.reduce((s, p) => s + p[1], 0) - c.sy) < 1e-7, `${c.id}: y sum`);
    assert.ok(Math.abs(I.area(poly) - c.area) < 1e-8, `${c.id}: area`);
  }
  // New links number the edges as isohedral.js does.
  const d = E.byId.fish;
  assert.deepEqual(E.fromLink(d, { 1: [[0.5, 0.1]] })[1], [[0.5, 0.1]]);
  assert.equal(E.fromLink(d, { 9: [[0.5, 0.1]] }), null);
});
