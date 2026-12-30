'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/multigrid.js');
const P = require('../src/penrose.js');

const key = (p) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}`;
const area = ({ points: [a, b, , d] }) => Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]));

const CASES = [
  [5, [0.2, 0.2, 0.2, 0.2, 0.2]],
  [5, M.penroseShifts([0.13, 0.71, 0.42, 0.9, 0])],
  [5, [0.1, 0.27, 0.33, 0.61, 0.05]],
  [7, Array(7).fill(0.2)],
  [7, [0.1, 0.5, 0.3, 0.7, 0.2, 0.9, 0.4]],
  [8, Array(4).fill(0.5)],
  [8, [0.1, 0.35, 0.6, 0.85]],
  [12, Array(6).fill(0.5)],
  [12, [0.1, 0.3, 0.5, 0.7, 0.9, 0.2]],
];

for (const [order, shifts] of CASES) {
  const name = `${order}-fold, shifts ${shifts.map((v) => v.toFixed(2)).join(' ')}`;
  const tiles = M.tiling(order, shifts, 12);

  test(`${name}: every edge inside is shared by exactly two rhombs`, () => {
    const edges = new Map();
    const id = (p, q) => [key(p), key(q)].sort().join('|');
    for (const t of tiles) for (let i = 0; i < 4; i++) {
      const e = id(t.points[i], t.points[(i + 1) % 4]);
      edges.set(e, (edges.get(e) || 0) + 1);
    }
    for (const t of tiles) for (let i = 0; i < 4; i++) {
      const p = t.points[i], q = t.points[(i + 1) % 4];
      if (Math.hypot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) > 9) continue;
      assert.equal(edges.get(id(p, q)), 2);
    }
  });

  test(`${name}: the rhombs cover the plane without overlapping`, () => {
    // Their areas add up to the area they span, to within the ragged rim.
    const inside = tiles.filter((t) => Math.hypot(...t.centre) < 9).reduce((s, t) => s + area(t), 0);
    assert.ok(Math.abs(inside / (Math.PI * 81) - 1) < 0.06, `${inside / (Math.PI * 81)}`);
    // And no point is inside two of them.
    const probe = [[0.123, 0.456], [1.7, -2.2], [-3.1, 0.9], [4.05, 3.3]];
    for (const [x, y] of probe) {
      const inside2 = tiles.filter(({ points }) => points.every((p, i) => {
        const q = points[(i + 1) % 4];
        return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= 0;
      }) || points.every((p, i) => {
        const q = points[(i + 1) % 4];
        return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) <= 0;
      }));
      assert.equal(inside2.length, 1, `${x},${y}`);
    }
  });

  test(`${name}: the rhombs have unit sides and the right angles`, () => {
    const types = new Set();
    for (const t of tiles) {
      for (let i = 0; i < 4; i++) {
        const p = t.points[i], q = t.points[(i + 1) % 4];
        assert.ok(Math.abs(Math.hypot(q[0] - p[0], q[1] - p[1]) - 1) < 1e-9);
      }
      types.add(t.type);
    }
    assert.equal(types.size, Math.floor(M.ORDERS[order].families / 2));
  });
}

test('equal shifts give the full symmetry; uneven ones none', () => {
  const sym = (order, shifts) => M.symmetry(M.tiling(order, shifts, 20), order, shifts);
  assert.equal(sym(5, Array(5).fill(0.2)).turns, 5);
  assert.equal(sym(5, Array(5).fill(0.2)).mirrors.length, 5);
  assert.equal(sym(7, Array(7).fill(0.2)).turns, 7);
  assert.equal(sym(8, Array(4).fill(0.5)).turns, 8);
  assert.equal(sym(12, Array(6).fill(0.5)).turns, 12);
  assert.equal(sym(5, [0.1, 0.27, 0.33, 0.61, 0.05]).turns, 1);
  assert.equal(sym(12, [0.1, 0.3, 0.5, 0.7, 0.9, 0.2]).turns, 1);
  // Shifts that only move the grid keep its symmetry: gamma_j = 0.2 + c.e_j.
  const e = M.directions(5);
  const moved = e.map(([x, y]) => (((0.2 + 0.37 * x - 0.21 * y) % 1) + 1) % 1);
  assert.equal(sym(5, moved).turns, 5);
  // Equal shifts of 0.5 with five families give ten-fold turns.
  assert.equal(sym(5, Array(5).fill(0.5)).turns, 10);
});

test('five shifts adding up to a whole number give a Penrose tiling', () => {
  // Penrose rhomb tilings have only the corner types the deflated tiling has,
  // and thick and thin rhombs in the golden ratio.
  const signature = (counts) => counts.join(',');
  const deflated = P.corners(P.tiles(P.tiling(10, 7, 'rhombs')))
    .filter((v) => Math.hypot(...v.p) < 6).map((v) => signature(v.counts));
  const allowed = new Set(deflated);
  const tiles = M.tiling(5, M.penroseShifts([0.13, 0.71, 0.42, 0.9, 0]), 16);
  const corners = new Map();
  for (const t of tiles) {
    // Type 1 is the thick rhomb (72°), type 2 the thin (36°); the deflated
    // tiling counts thin first.
    const kind = t.type === 2 ? 0 : 1;
    for (const p of t.points) {
      const k = key(p);
      if (!corners.has(k)) corners.set(k, { p, counts: [0, 0] });
      corners.get(k).counts[kind]++;
    }
  }
  for (const v of corners.values()) {
    if (Math.hypot(...v.p) < 10) assert.ok(allowed.has(signature(v.counts)), signature(v.counts));
  }
  const thick = tiles.filter((t) => t.type === 1).length, thin = tiles.length - thick;
  assert.ok(Math.abs(thick / thin - P.PHI) < 0.06, `${thick / thin}`);
  // Shifts that do not add up to a whole number give other corners too.
  const other = M.tiling(5, [0.1, 0.27, 0.33, 0.61, 0.05], 16);
  const seen = new Map();
  for (const t of other) for (const p of t.points) {
    const k = key(p);
    if (!seen.has(k)) seen.set(k, { p, counts: [0, 0] });
    seen.get(k).counts[t.type === 2 ? 0 : 1]++;
  }
  assert.ok([...seen.values()].some((v) => Math.hypot(...v.p) < 10 && !allowed.has(signature(v.counts))));
});

test('three lines through one point are refused', () => {
  assert.throws(() => M.tiling(8, [0, 0, 0, 0], 6));
});
