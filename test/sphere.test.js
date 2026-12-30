'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../src/sphere.js');
const N = require('../src/notation.js');
const D = require('../src/design.js');

const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const nearV = (u, v, eps = 1e-9) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) < eps;
// Points spread over the sphere, the same every run.
function samples(count) {
  const out = [];
  for (let k = 0; k < count; k++) {
    const z = 1 - (2 * (k + 0.5)) / count, r = Math.sqrt(1 - z * z), t = k * 2.399963229728653;
    out.push([r * Math.cos(t), r * Math.sin(t), z]);
  }
  return out;
}
const ORDERS = { '332': 12, '*332': 24, '3*2': 24, '432': 24, '*432': 48, '532': 60, '*532': 120 };
const FAMILY_ORDER = { nn: (n) => n, '*nn': (n) => 2 * n, 'n*': (n) => 2 * n, nx: (n) => 2 * n, '22n': (n) => 2 * n, '2*n': (n) => 4 * n, '*22n': (n) => 4 * n };
const allGroups = () => [
  ...S.POLY_KINDS.map((k) => S.group(k)),
  ...S.FAMILY_KINDS.flatMap((k) => [2, 3, 4, 5, 6, 7, 12].map((n) => S.group(k, n))),
];

test('each group has the right number of elements, and is a group', () => {
  for (const [kind, count] of Object.entries(ORDERS)) assert.equal(S.group(kind).order, count, kind);
  for (const [kind, f] of Object.entries(FAMILY_ORDER)) for (let n = S.N_MIN; n <= S.N_MAX; n++) assert.equal(S.group(kind, n).order, f(n), `${kind} n=${n}`);
  for (const g of allGroups()) {
    // Closed under multiplication, and every element orthogonal.
    for (const a of g.elements) {
      assert.ok(near(Math.abs(S.det(a)), 1, 1e-9));
      const aat = S.mul(a, S.transpose(a));
      S.I.forEach((x, i) => assert.ok(near(aat[i], x, 1e-9)));
    }
    for (const a of g.elements.slice(0, 12)) for (const b of g.elements) assert.ok(g.keys.has(S.key(S.mul(a, b))), `${g.label} closed`);
  }
});

test('the chiral groups have no mirror images; the others have as many as turns', () => {
  for (const g of allGroups()) {
    const chiral = ['332', '432', '532', 'nn', '22n'].includes(g.kind);
    assert.equal(g.chiral, chiral, g.label);
    assert.equal(g.mirrored, chiral ? 0 : g.order / 2, g.label);
  }
});

test('every element maps the grid of triangles, and so the tiling, onto itself', () => {
  for (const g of allGroups()) {
    const K = S.kaleidoscope(g.triple);
    assert.equal(K.elements.length, K.tri.count, `${g.triple}: 4/(1/p+1/q+1/r−1) triangles`);
    const tiles = K.elements.map((m) => K.tri.corners.map((c) => S.apply(m, c)));
    const tkey = (t) => t.map(S.vkey).sort().join('|');
    const all = new Set(tiles.map(tkey));
    assert.equal(all.size, K.elements.length, 'the triangles are all different');
    for (const m of g.elements) {
      assert.ok(K.keys.has(S.key(m)), `${g.label}: an element of its kaleidoscope`);
      for (const t of tiles.slice(0, 8)) assert.ok(all.has(tkey(t.map((v) => S.apply(m, v)))), `${g.label} keeps the tiling`);
    }
  }
});

test('the triangles have the right angles', () => {
  for (const t of [[3, 3, 2], [4, 3, 2], [5, 3, 2], [7, 2, 2], [24, 2, 2]]) {
    const tri = S.triangle(t);
    tri.corners.forEach((V, k) => {
      const U = tri.corners[(k + 1) % 3], W = tri.corners[(k + 2) % 3];
      const a = S.normalize(S.cross(V, U)), b = S.normalize(S.cross(V, W));
      assert.ok(near(Math.acos(S.dot(a, b)), Math.PI / t[k], 1e-9), `${t} corner ${k}`);
    });
    // Each mirror fixes the two corners on it.
    tri.mirrors.forEach((M, side) => {
      for (const j of [1, 2]) assert.ok(nearV(S.apply(M, tri.corners[(side + j) % 3]), tri.corners[(side + j) % 3]));
    });
  }
});

test('orbifold costs add up to 2 − 2/(number of copies): less than 2', () => {
  for (const g of allGroups()) {
    const o = N.orbifold(g.orbifoldSymbols);
    assert.ok(near(o.total, 2 - 2 / g.order, 1e-12), `${g.label}: ${o.totalText}`);
    assert.equal(N.verdict(o.total), 'point');
  }
});

test('turn axes and mirrors are what the names say', () => {
  const orders = (g) => S.axes(g).map((a) => a.order).sort((x, y) => x - y);
  const count = (list, n) => list.filter((x) => x === n).length;
  const o532 = orders(S.group('532'));
  assert.deepEqual([count(o532, 5), count(o532, 3), count(o532, 2)], [12, 20, 30]);
  const o432 = orders(S.group('*432'));
  assert.deepEqual([count(o432, 4), count(o432, 3), count(o432, 2)], [6, 8, 12]);
  assert.equal(S.mirrors(S.group('*532')).length, 15);
  assert.equal(S.mirrors(S.group('*432')).length, 9);
  assert.equal(S.mirrors(S.group('*332')).length, 6);
  assert.equal(S.mirrors(S.group('3*2')).length, 3);
  assert.equal(S.mirrors(S.group('*22n', 5)).length, 6);
  assert.equal(S.mirrors(S.group('2*n', 5)).length, 5);
  assert.equal(S.mirrors(S.group('nx', 5)).length, 0);
  // n×: the turn-and-reflect move, by 180°/n.
  const r = S.rotoreflection(S.group('nx', 4));
  assert.ok(r && near(Math.abs(r.angle), Math.PI / 4));
  assert.ok(S.group('nx', 4).keys.has(S.key(S.mul(S.reflection(r.axis), S.rotation(r.axis, r.angle)))));
});

test('the fundamental domain: one triangle from each coset, touching', () => {
  for (const g of allGroups()) {
    const K = S.kaleidoscope(g.triple);
    const { triangles, centre } = S.domain(g);
    assert.equal(triangles.length, K.elements.length / g.order, g.label);
    // No two of them are copies of each other.
    for (let i = 0; i < triangles.length; i++) for (let j = 0; j < i; j++) {
      assert.ok(!g.keys.has(S.key(S.mul(triangles[i], S.transpose(triangles[j])))), g.label);
    }
    // The copies of the motif's home never overlap.
    const h = S.home(g);
    for (const m of g.elements.slice(1)) assert.ok(S.angle(S.apply(m, centre), centre) >= 2 * h.r - 1e-9 || h.r === 0.75);
  }
});

test('tiles: the cells round the copies of the seeds cover the sphere once', () => {
  const inside = (poly, v) => poly.every((a, i) => S.dot(S.cross(a, poly[(i + 1) % poly.length]), v) >= -1e-9);
  for (const g of [S.group('*532'), S.group('332'), S.group('3*2'), S.group('nx', 5), S.group('nn', 3), S.group('2*n', 2)]) {
    for (const shapes of [1, 2, 3]) {
      const h = S.home(g);
      const seeds = [[0.1, 0.05], [-0.3, 0.2], [0.25, -0.35]].slice(0, shapes).map((p) => S.toSphere(h, p.map((x) => x * h.r * 2)));
      const { cells } = S.tiles(g, seeds);
      assert.equal(cells.length, shapes);
      const copies = [];
      for (const c of cells) for (const m of g.elements) { const poly = c.polygon.map((v) => S.apply(m, v)); copies.push(S.det(m) > 0 ? poly : poly.reverse()); }
      for (const c of cells) assert.equal(S.orientation(c.polygon), 1);
      for (const p of samples(300).map((v) => S.apply(S.rotation([0.3, 0.7, 0.2], 0.37), v))) {
        // Inside exactly one copy (mirror images go round the other way, so they are turned back).
        const hits = copies.filter((poly) => inside(poly, p)).length;
        assert.equal(hits, 1, `${g.label} with ${shapes} seeds`);
      }
    }
  }
});

test('cutting a polygon at a plane keeps the right part, going the right way round', () => {
  // A square round the x axis, anticlockwise seen from outside.
  const sq = S.subdivide([[1, 0.5, -0.5], [1, 0.5, 0.5], [1, -0.5, 0.5], [1, -0.5, -0.5]].map(S.normalize), 0.05);
  assert.equal(S.orientation(sq), 1);
  const top = S.clip(sq, [0, 0, 1], 1);
  assert.ok(top.every((v) => v[2] >= -1e-12));
  assert.equal(S.orientation(top), 1);
  assert.ok(top.some((v) => near(v[2], 0) && near(v[1], 0, 0.05)), 'the new edge passes the middle');
  assert.deepEqual(S.clip(sq, [-1, 0, 0], 1), []);
  // A whole hemisphere cut by a plane through its centre: a quarter, with a long new edge.
  const hemi = [];
  for (let k = 0; k < 72; k++) hemi.push([Math.cos(k * Math.PI / 36), Math.sin(k * Math.PI / 36), 0]);
  const q = S.clip(hemi, [1, 0, 0], 1);
  assert.ok(q.some((v) => near(v[2], 1, 0.01)), 'goes over the pole');
});

test('uniform polyhedra: every corner alike, all edges equal, Euler', () => {
  const list = S.UNIFORM();
  assert.equal(list.filter((u) => u.kind === 'regular').length, 5);
  assert.equal(list.filter((u) => u.kind === 'Archimedean').length, 11);
  assert.ok(list.some((u) => u.solid === 'dodecahedron' && u.everyday === 'three pentagons at every corner'));
  for (const u of list) {
    const { faces, vertices } = S.uniformFaces(u);
    const edges = new Map();
    for (const f of faces) {
      assert.equal(S.orientation(f.corners), 1, u.name);
      f.corners.forEach((a, i) => {
        const b = f.corners[(i + 1) % f.corners.length];
        edges.set([S.vkey(a), S.vkey(b)].sort().join('|'), S.angle(a, b));
      });
    }
    const lengths = [...edges.values()];
    for (const l of lengths) assert.ok(near(l, lengths[0], 1e-9), `${u.name}: equal edges`);
    assert.equal(vertices.length - edges.size + faces.length, 2, `${u.name}: V − E + F = 2`);
    // Round every corner, the same polygons in the same order as the name.
    for (const v of vertices) {
      const round = faces.filter((f) => f.corners.some((c) => nearV(c, v, 1e-7)));
      const { e1, e2 } = S.frame(v);
      round.sort((f, g) => Math.atan2(S.dot(f.centre, e2), S.dot(f.centre, e1)) - Math.atan2(S.dot(g.centre, e2), S.dot(g.centre, e1)));
      assert.equal(S.canonical(round.map((f) => f.sides)).join('.'), u.name, `${u.name} at a corner`);
    }
    // Shown in its own kaleidoscope, which is a group here.
    const g = S.uniformGroup(u);
    assert.equal(g.triple.join(), u.orders.join());
    assert.ok(!g.chiral);
  }
});

test('ids, lookups and links', () => {
  for (const g of allGroups()) assert.equal(S.byId(g.id), g);
  assert.equal(S.byId('s-*22n-1'), null);
  assert.equal(S.byId('s-*22n-13'), null);
  assert.equal(S.byId('s-999'), null);
  for (const u of S.UNIFORM()) assert.equal(S.uniformById(u.id), u);
  // The fullest link of a sphere pattern stays under claude.ai's limit.
  const d = {
    group: 's-2*n-12', motif: 'tiles', tileShapes: 3, angle: 123.45, size: 1.234, offset: [-0.1234, 0.5678], zoom: 5.5, turn: 0,
    palette: { index: 11, mode: 'mirror', shift: 3, groutWidth: 0.035 }, finish: { id: 'mahogany', variation: 0.7 },
    show: { lattice: true, domain: true, centres: true, mirrors: true, glides: false }, colour: false, strokes: [],
    sphView: [-0.12345, 0.54321, -0.98765], sphUniform: '532:e3',
  };
  const code = D.encode(d);
  assert.ok(code.length <= D.CLAUDE_MOST, `${code.length}: ${code}`);
  const back = D.decode(code);
  assert.equal(back.group, 's-2*n-12');
  assert.deepEqual(back.sphView, [-0.12345, 0.54321, -0.98765]);
  assert.equal(back.sphUniform, '532:e3');
  assert.equal(back.interlock, 0.5, 'no interlock on the sphere');
});
