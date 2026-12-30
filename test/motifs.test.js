'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/groups.js');
const M = require('../src/motifs.js');

// Any symmetry of a shape fixes the centroid of its corners and sends the first
// corner to a corner at the same distance, as a turn or a reflection. Trying
// all of those shows whether the corners have any symmetry at all.
function symmetries(points) {
  const n = points.length;
  const cx = points.reduce((s, p) => s + p[0], 0) / n;
  const cy = points.reduce((s, p) => s + p[1], 0) / n;
  const rel = points.map(([x, y]) => [x - cx, y - cy]);
  const has = ([x, y]) => rel.some(([u, v]) => Math.abs(u - x) < 1e-6 && Math.abs(v - y) < 1e-6);
  const [x0, y0] = rel[0];
  const r0 = Math.hypot(x0, y0);
  const found = [];
  for (const [x, y] of rel) {
    if (Math.abs(Math.hypot(x, y) - r0) > 1e-6) continue;
    const turn = Math.atan2(y, x) - Math.atan2(y0, x0);
    const c = Math.cos(turn), s = Math.sin(turn);
    const turned = rel.map(([u, v]) => [c * u - s * v, s * u + c * v]);
    if (Math.abs(turn) > 1e-9 && turned.every(has)) found.push('turn');
    // Reflection across the line at half the sum of the two angles.
    const phi = (Math.atan2(y, x) + Math.atan2(y0, x0)) / 2;
    const c2 = Math.cos(2 * phi), s2 = Math.sin(2 * phi);
    if (rel.map(([u, v]) => [c2 * u + s2 * v, s2 * u - c2 * v]).every(has)) found.push('mirror');
  }
  return found;
}

test('no motif has any symmetry of its own', () => {
  for (const motif of M.MOTIFS) assert.deepEqual(symmetries(motif.polygons.flat()), [], motif.name);
});

test('the check above does notice a symmetric shape', () => {
  assert.ok(symmetries([[0, 0], [2, 0], [2, 1], [0, 1]]).length > 0);
});

test('motifs fit the unit circle and sit inside the fundamental domain', () => {
  for (const motif of M.MOTIFS) {
    const radius = Math.max(...motif.polygons.flat().map(([x, y]) => Math.hypot(x, y)));
    assert.ok(Math.abs(radius - 1) < 1e-9, motif.name);
  }
  for (const g of G.groups) {
    for (const motif of M.MOTIFS) {
      for (const p of M.place(g, motif, { angle: 1 }).flat()) {
        assert.ok(Math.hypot(p[0] - g.home.x, p[1] - g.home.y) <= g.home.r * M.FILL + 1e-9, `${g.id} ${motif.name}`);
      }
    }
  }
});
