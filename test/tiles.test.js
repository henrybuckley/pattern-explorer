'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/groups.js');
const M = require('../src/motifs.js');
const T = require('../src/tiles.js');

const area = (poly) => poly.reduce((s, [x, y], k) => {
  const [u, v] = poly[(k + 1) % poly.length];
  return s + x * v - u * y;
}, 0) / 2;

// Even-odd rule, so it also works for the bent, non-convex tiles.
function inside(poly, [x, y]) {
  let odd = false;
  for (let k = 0, l = poly.length - 1; k < poly.length; l = k++) {
    const [xk, yk] = poly[k], [xl, yl] = poly[l];
    if ((yk > y) !== (yl > y) && x < ((xl - xk) * (y - yk)) / (yl - yk) + xk) odd = !odd;
  }
  return odd;
}

function seedsFor(group, count) {
  const { x, y, r } = group.home;
  return T.SEEDS[count].map(([u, v]) => [x + u * r * M.FILL, y + v * r * M.FILL]);
}

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

for (const interlock of [0, 0.7, 1]) {
  test(`tiles cover the plane exactly once (interlock ${interlock})`, () => {
    for (const g of G.groups) {
      for (const count of [1, 2, 3]) {
        const tiles = T.tiles(g, seedsFor(g, count), { interlock });
        const total = tiles.reduce((s, t) => s + Math.abs(area(t)), 0) * g.ops.length;
        assert.ok(Math.abs(total - g.cellArea) < 1e-6, `${g.id} with ${count}: area ${total} not ${g.cellArea}`);
        // Every copy of every tile, near the cell.
        const copies = [];
        for (let i = -2; i <= 2; i++) {
          for (let j = -2; j <= 2; j++) {
            for (const op of g.ops) for (const t of tiles) copies.push(t.map((p) => G.apply(G.shifted(g, op, i, j), p)));
          }
        }
        for (let n = 0; n < 150; n++) {
          const p = g.toWorld([random(), random()]);
          const hits = copies.filter((c) => inside(c, p)).length;
          assert.equal(hits, 1, `${g.id} with ${count} shapes: a point is covered ${hits} times`);
        }
      }
    }
  });
}

test('one seed gives a tile that is a fundamental domain', () => {
  for (const g of G.groups) {
    const [tile] = T.tiles(g, seedsFor(g, 1));
    assert.ok(Math.abs(Math.abs(area(tile)) * g.ops.length - g.cellArea) < 1e-9, g.id);
  }
});

test('edges on mirrors stay straight, so the tiles keep the mirrors', () => {
  // In pm every tile is bounded by two mirrors; bending must leave them alone.
  const g = G.byId.pm;
  const [tile] = T.tiles(g, seedsFor(g, 1), { interlock: 1 });
  const xs = tile.map((p) => p[0]);
  assert.ok(Math.abs(Math.min(...xs) - 0) < 1e-9 && Math.abs(Math.max(...xs) - 0.5) < 1e-9);
});

test('interlocking bends the edges that may bend', () => {
  const g = G.byId.p4;
  const straight = T.tiles(g, seedsFor(g, 1))[0];
  const bent = T.tiles(g, seedsFor(g, 1), { interlock: 1 })[0];
  assert.ok(bent.length > straight.length * 4);
});
