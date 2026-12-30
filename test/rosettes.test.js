'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/groups.js');
const M = require('../src/motifs.js');
const I = require('../src/identify.js');
const N = require('../src/notation.js');
const T = require('../src/tiles.js');

const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const TAU = 2 * Math.PI;

// Every copy of the motif's corners: a rosette is just its operations.
function patternPoints(group, polygons) {
  const points = [];
  for (const op of group.ops) for (const poly of polygons) for (const p of poly) points.push(G.apply(op, p));
  return points;
}
function lookup(points) {
  const key = (x, y) => `${Math.round(x * 1e6)},${Math.round(y * 1e6)}`;
  const set = new Set(points.map(([x, y]) => key(x, y)));
  return ([x, y]) => set.has(key(x, y));
}
const invariant = (points, has, map) => points.every((p) => has(map(p)));
const rotation = (angle) => ([x, y]) => [Math.cos(angle) * x - Math.sin(angle) * y, Math.sin(angle) * x + Math.cos(angle) * y];
const reflection = (phi) => ([x, y]) => [Math.cos(2 * phi) * x + Math.sin(2 * phi) * y, Math.sin(2 * phi) * x - Math.cos(2 * phi) * y];

const patterns = new Map(G.rosettes.map((g) => {
  const points = patternPoints(g, M.place(g, M.byId.F, { angle: 0.3 }));
  return [g.id, { points, has: lookup(points) }];
}));

test('there is a Cn and a Dn for n = 1 to 12, with their names', () => {
  assert.equal(G.rosettes.length, 24);
  for (const g of G.rosettes) {
    assert.equal(g.label, `${g.type.toUpperCase()}${g.n}`);
    assert.equal(g.ops.length, g.type === 'd' ? 2 * g.n : g.n);
    assert.equal(G.rosette(g.type, g.n), g);
    assert.equal(G.byId[g.id], g);
  }
  assert.deepEqual(['r-c1', 'r-c5', 'r-d1', 'r-d5', 'r-d12'].map((id) => G.byId[id].orbifold), ['none', '5', '*', '*5', '*12']);
  // Their ids never clash with the other groups'.
  for (const g of G.rosettes) assert.ok(![...G.groups, ...G.friezes].some((w) => w.id === g.id));
});

test('every operation is an isometry fixing the centre, and they form a group', () => {
  const same = (p, q) => ['a', 'b', 'c', 'd', 'e', 'f'].every((k) => near(p[k], q[k]));
  for (const g of G.rosettes) {
    for (const op of g.ops) {
      assert.ok(near(op.a ** 2 + op.c ** 2, 1) && near(op.b ** 2 + op.d ** 2, 1) && near(op.a * op.b + op.c * op.d, 0), g.id);
      assert.ok(near(op.e, 0) && near(op.f, 0), `${g.id} moves the centre`);
    }
    for (const p of g.ops) for (const q of g.ops) assert.ok(g.ops.some((r) => same(r, G.compose(p, q))), `${g.id} is not closed`);
  }
});

test('each rosette is unchanged by every operation of its group', () => {
  for (const g of G.rosettes) {
    const { points, has } = patterns.get(g.id);
    for (const op of g.ops) assert.ok(invariant(points, has, (p) => G.apply(op, p)), g.id);
  }
});

test('each Cn rosette is changed by the mirrors of Dn, and by any smaller turn or other mirror', () => {
  for (const g of G.rosettes) {
    const { points, has } = patterns.get(g.id);
    if (g.type === 'c') {
      // Every mirror of Dn breaks a Cn pattern.
      for (const op of G.rosette('d', g.n).ops.filter((o) => o.det < 0)) assert.ok(!invariant(points, has, (p) => G.apply(op, p)), `${g.id} kept a mirror of D${g.n}`);
    }
    // No turn finer than 360°/n, and no mirror between the group's own.
    assert.ok(!invariant(points, has, rotation(TAU / (2 * g.n))), `${g.id} kept a turn of half the step`);
    if (g.n > 1) assert.ok(!invariant(points, has, rotation(TAU / (g.n + 1))), g.id);
    assert.ok(!invariant(points, has, reflection(G.ROSETTE_MIRROR + Math.PI / (2 * g.n))), `${g.id} kept a mirror halfway between`);
    // And no slide at all.
    assert.ok(!invariant(points, has, ([x, y]) => [x + 0.3, y]), g.id);
  }
});

test('every centre and mirror shown is a real symmetry, and there are no glides', () => {
  const box = { x0: -2, y0: -2, x1: 2, y1: 2 };
  for (const g of G.rosettes) {
    const { points, has } = patterns.get(g.id);
    const { centres, mirrors, glides } = G.symmetryElements(g, box);
    assert.equal(glides.length, 0, g.id);
    if (g.n === 1) assert.equal(centres.length, 0, g.id);
    else {
      assert.equal(centres.length, 1, g.id);
      const [c] = centres;
      assert.ok(near(c.x, 0) && near(c.y, 0) && c.order === g.n, g.id);
      assert.ok(invariant(points, has, rotation(TAU / c.order)), `${g.id}: the centre is not ${c.order}-fold`);
    }
    assert.equal(mirrors.length, g.type === 'd' ? g.n : 0, g.id);
    for (const m of mirrors) {
      assert.ok(near(m.offset, 0), `${g.id}: a mirror misses the centre`);
      assert.ok(invariant(points, has, reflection(m.phi)), `${g.id}: a mirror at ${m.phi} is not a symmetry`);
    }
    const f = G.features(g);
    assert.equal(f.maxRotation, g.n);
    assert.equal(f.mirror, g.type === 'd');
  }
});

test('the fundamental domain is a wedge whose copies fill the disc once', () => {
  const area = (poly) => Math.abs(poly.reduce((s, [x, y], k) => {
    const [u, v] = poly[(k + 1) % poly.length];
    return s + x * v - u * y;
  }, 0) / 2);
  const inside = (poly, [x, y]) => {
    let odd = false;
    for (let k = 0, l = poly.length - 1; k < poly.length; l = k++) {
      const [xk, yk] = poly[k], [xl, yl] = poly[l];
      if ((yk > y) !== (yl > y) && x < ((xl - xk) * (y - yk)) / (yl - yk) + xk) odd = !odd;
    }
    return odd;
  };
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const g of G.rosettes) {
    const width = (g.type === 'd' ? Math.PI : TAU) / g.n;
    // The wedge's area, against a sector of radius 1, allowing for the polygon's chords.
    assert.ok(Math.abs(area(g.domainWorld) - width / 2) < 0.01, `${g.id}: ${area(g.domainWorld)}`);
    const copies = g.ops.map((op) => g.domainWorld.map((p) => G.apply(op, p)));
    for (let k = 0; k < 100; k++) {
      const r = 0.95 * Math.sqrt(random()), t = TAU * random();
      const hits = copies.filter((c) => inside(c, [r * Math.cos(t), r * Math.sin(t)])).length;
      assert.equal(hits, 1, `${g.id}: a point is covered ${hits} times`);
    }
    // The motif sits inside it.
    assert.ok(inside(g.domainWorld, [g.home.x, g.home.y]) && g.home.r > 0.05, g.id);
  }
});

test('rosette tiles, straight or bent, cover the disc exactly once and stay inside it', () => {
  let seed = 3;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const inside = (poly, [x, y]) => {
    let odd = false;
    for (let k = 0, l = poly.length - 1; k < poly.length; l = k++) {
      const [xk, yk] = poly[k], [xl, yl] = poly[l];
      if ((yk > y) !== (yl > y) && x < ((xl - xk) * (y - yk)) / (yl - yk) + xk) odd = !odd;
    }
    return odd;
  };
  for (const g of G.rosettes) {
    for (const count of [1, 2, 3]) {
      for (const interlock of [0, 1]) {
        const { x, y, r } = g.home;
        const seeds = T.SEEDS[count].map(([u, v]) => [x + u * r * M.FILL, y + v * r * M.FILL]);
        const tiles = T.tiles(g, seeds, { interlock });
        const copies = g.ops.flatMap((op) => tiles.map((t) => t.map((p) => G.apply(op, p))));
        for (let k = 0; k < 80; k++) {
          const rr = 0.97 * Math.sqrt(random()), t = TAU * random();
          const hits = copies.filter((c) => inside(c, [rr * Math.cos(t), rr * Math.sin(t)])).length;
          assert.equal(hits, 1, `${g.id}, ${count} shapes, interlock ${interlock}: covered ${hits} times`);
        }
        // Nothing reaches past the rim.
        for (const t of tiles) for (const p of t) assert.ok(Math.hypot(...p) < 1 + 1e-9, g.id);
      }
    }
  }
});

test('the rosette flowchart reaches every rosette in two questions', () => {
  for (const g of G.rosettes) {
    const route = I.path(G.features(g), 'rosette');
    assert.equal(route.group, g.id);
    assert.equal(route.steps.length, 2);
    assert.equal(I.chartOf(g), 'rosette');
  }
  for (const node of Object.values(I.ROSETTE_NODES)) assert.ok(['centres', 'mirrors', 'glides'].includes(node.show));
  assert.deepEqual(I.quizPool('rosette', G).map((g) => g.id).sort(), G.rosettes.map((g) => g.id).sort());
});

test('a rosette\'s orbifold costs: n costs (n-1)/n, *n costs 1 + (n-1)/2n, always under 2', () => {
  for (const g of G.rosettes) {
    const o = N.orbifold(g.orbifoldSymbols);
    const n = g.n;
    const expected = g.type === 'c' ? (n - 1) / n : 1 + (n - 1) / (2 * n);
    assert.ok(near(o.total, expected), `${g.id}: ${o.totalText}`);
    assert.ok(o.total < 2, g.id);
    assert.equal(N.verdict(o.total), 'point');
    if (n > 1) {
      const digit = o.parts.find((p) => p.part === String(n));
      assert.equal(digit.costText, g.type === 'c' ? (n - 1) + '/' + n : N.orbifold(['*', String(n)]).parts[1].costText);
    }
  }
  assert.equal(N.orbifold(['5']).totalText, '4/5');
  assert.equal(N.orbifold(['*', '5']).totalText, '7/5');
  assert.equal(N.orbifold(['*', '12']).parts[1].costText, '11/24');
  assert.equal(N.orbifold(['*', '4']).parts[1].costText, '3/8');
  // The magic theorem's other two cases.
  assert.equal(N.verdict(N.orbifold('*632').total), 'plane');
  assert.equal(N.verdict(N.orbifold('*237').total), 'hyperbolic');
});

test('a rosette\'s point-group name explains every symbol', () => {
  const names = Object.fromEntries(G.rosettes.map((g) => [g.id, N.crystallographic(g).full]));
  assert.deepEqual(['r-c1', 'r-c4', 'r-d1', 'r-d3', 'r-d4', 'r-d6', 'r-d12'].map((id) => names[id]), ['1', '4', 'm', '3m', '4mm', '6mm', '12mm']);
  for (const g of G.rosettes) {
    for (const p of N.crystallographic(g).parts) assert.ok(p.meaning && !p.meaning.includes('undefined'), `${g.id} ${p.part}`);
  }
});

test('only n = 1, 2, 3, 4 and 6 are said to fit a repeating pattern, each with a wallpaper group that shows it', () => {
  for (const g of G.rosettes) {
    assert.equal(g.crystal, [1, 2, 3, 4, 6].includes(g.n), g.id);
    if (g.crystal) {
      const w = G.byId[g.inWallpaper];
      assert.ok(w && !w.frieze && !w.rosette, g.id);
      // That group really has a point with exactly this symmetry: the turn,
      // and mirrors through it for Dn only.
      const f = G.features(w);
      if (g.n > 1) assert.ok(f.centresPerCell[g.n] && f.onMirror[g.n] === (g.type === 'd'), `${g.id} in ${w.id}`);
      else assert.equal(f.mirror, g.type === 'd', `${g.id} in ${w.id}`);
    }
    assert.ok(g.look && g.examples && g.compare.length >= 2, g.id);
    for (const [id] of g.compare) assert.ok(id === null || id === 'penrose' || G.byId[id], `${g.id} links to ${id}`);
  }
  assert.ok(G.byId['r-d5'].compare.some(([id]) => id === 'penrose'));
});
