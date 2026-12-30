'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../src/pentagon.js');

const area = (pts) => Math.abs(pts.reduce((s, p, i) => {
  const q = pts[(i + 1) % pts.length];
  return s + p[0] * q[1] - q[0] * p[1];
}, 0)) / 2;
function inside(pts, [x, y]) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const key = (p) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)}`;
// Tiles near a point, through a coarse grid of their centres.
function near(tiles, size = 2) {
  const grid = new Map();
  for (const t of tiles) {
    const k = `${Math.floor(t.centre[0] / size)},${Math.floor(t.centre[1] / size)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(t);
  }
  return ([x, y]) => {
    const i = Math.floor(x / size), j = Math.floor(y / size);
    const out = [];
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) out.push(...(grid.get(`${i + di},${j + dj}`) || []));
    return out;
  };
}
// A fixed sequence of "random" numbers, so a failure can be repeated.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
}

const SHAPE_AREA = {
  pentagon: (5 / 4) / Math.tan(Math.PI / 5),
  diamond: Math.sin(Math.PI / 5),
};

for (const start of Object.keys(P.STARTS)) {
  for (const levels of [3, 4]) {
    const tiles = P.tiling(start, levels, 1);
    const around = near(tiles);
    const R = 0.98 * P.COVERED[start] * P.PHI ** (2 * levels);
    const inner = tiles.filter((t) => Math.hypot(...t.centre) < R);
    const name = `P1 from a ${P.STARTS[start]}, ${levels} levels`;

    test(`${name}: sampled points in the middle are covered exactly once`, () => {
      const random = rng(levels * 7 + start.charCodeAt(0));
      let n = 0;
      while (n < 4000) {
        const p = [(2 * random() - 1) * R, (2 * random() - 1) * R];
        if (Math.hypot(...p) > R) continue;
        n++;
        const count = around(p).filter((t) => inside(t.points, p)).length;
        assert.equal(count, 1, `point ${p} is covered ${count} times`);
      }
    });

    test(`${name}: only the four shapes, all edges 1, in six kinds`, () => {
      const kinds = new Set(tiles.map((t) => t.type));
      assert.deepEqual([...kinds].sort(), ['B', 'D', 'G', 'P', 'Q', 'R']);
      const corners = { pentagon: 5, star: 10, boat: 7, diamond: 4 };
      for (const t of tiles) {
        assert.equal(t.shape, P.TYPES[t.type].shape);
        assert.equal(t.points.length, corners[t.shape]);
        t.points.forEach((p, i) => {
          const q = t.points[(i + 1) % t.points.length];
          assert.ok(Math.abs(Math.hypot(q[0] - p[0], q[1] - p[1]) - 1) < 1e-9);
        });
      }
      // Pentagons are regular, diamonds 36° rhombs; a boat is a star less
      // two of its points and the notch between them.
      for (const t of tiles) {
        if (SHAPE_AREA[t.shape]) assert.ok(Math.abs(area(t.points) - SHAPE_AREA[t.shape]) < 1e-9);
        if (t.shape === 'diamond') {
          const [a, b, c] = t.points;
          const ang = Math.acos(((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])));
          assert.ok(Math.abs(Math.min(ang, Math.PI - ang) - Math.PI / 5) < 1e-9);
        }
      }
      const star = tiles.find((t) => t.shape === 'star'), boat = tiles.find((t) => t.shape === 'boat');
      const point = Math.sin(Math.PI / 5) / 2; // one point of the star: a 36° triangle
      assert.ok(Math.abs(area(star.points) - (SHAPE_AREA.pentagon / P.PHI ** 2 + 5 * point)) < 1e-9);
      const notch = Math.sin((3 * Math.PI) / 5) / (2 * P.PHI ** 2); // the 108° gap between two points
      assert.ok(Math.abs(area(boat.points) - (area(star.points) - 2 * point - notch)) < 1e-9);
    });

    test(`${name}: tiles meet edge to edge: no corner lies inside another tile's edge`, () => {
      let checked = 0;
      for (const t of inner) {
        t.points.forEach((p, i) => {
          const q = t.points[(i + 1) % t.points.length];
          for (const o of around(p)) {
            for (const r of o.points) {
              // Edges have length 1, so u runs from 0 to 1 along the edge.
              const u = (r[0] - p[0]) * (q[0] - p[0]) + (r[1] - p[1]) * (q[1] - p[1]);
              const d = Math.abs((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0]));
              assert.ok(!(u > 1e-6 && u < 1 - 1e-6 && d < 1e-6), `a corner inside an edge at ${r}`);
              checked++;
            }
          }
        });
      }
      assert.ok(checked > 10000);
    });

    test(`${name}: an exact 5-fold centre with five mirrors, and nothing more`, () => {
      const all = new Set(tiles.map((t) => `${t.type}|${key(t.centre)}`));
      const maps = (f) => inner.every((t) => all.has(`${t.type}|${key(f(t.centre))}`));
      const turn = (a) => ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
      const mirror = (phi) => ([x, y]) => {
        const c = Math.cos(2 * phi), s = Math.sin(2 * phi);
        return [c * x + s * y, s * x - c * y];
      };
      for (let k = 1; k < 5; k++) assert.ok(maps(turn((2 * Math.PI * k) / 5)), `turn ${72 * k}°`);
      for (const phi of P.MIRROR_ANGLES) assert.ok(maps(mirror(phi)), `mirror at ${(phi * 180) / Math.PI}°`);
      assert.ok(!maps(turn(Math.PI / 5)), 'a 36° turn should fail');
      assert.ok(!maps(turn(Math.PI)), 'a half turn should fail');
      assert.ok(!maps(mirror(0)), 'the mirror at 0° should fail');
      assert.ok(!maps(([x, y]) => [x + 1, y]), 'a slide should fail');
    });
  }
}

test('P1: each pentagon meets 5, 3 or 2 pentagons edge to edge, as its kind says', () => {
  const tiles = P.tiling('P', 4, 1);
  const pentagons = tiles.filter((t) => t.shape === 'pentagon');
  const edges = new Map();
  for (const t of pentagons) {
    t.points.forEach((p, i) => {
      const k = [key(p), key(t.points[(i + 1) % 5])].sort().join('|');
      edges.set(k, (edges.get(k) || 0) + 1);
    });
  }
  const want = { P: 5, Q: 3, R: 2 };
  let checked = 0;
  for (const t of pentagons) {
    if (Math.hypot(...t.centre) > 15) continue;
    const n = t.points.filter((p, i) => edges.get([key(p), key(t.points[(i + 1) % 5])].sort().join('|')) === 2).length;
    assert.equal(n, want[t.type]);
    checked++;
  }
  assert.ok(checked > 200);
});

test('P1: every inner edge is shared by exactly two tiles', () => {
  const tiles = P.tiling('G', 4, 1);
  const edges = new Map();
  for (const t of tiles) {
    t.points.forEach((p, i) => {
      const k = [key(p), key(t.points[(i + 1) % t.points.length])].sort().join('|');
      edges.set(k, (edges.get(k) || 0) + 1);
    });
  }
  let checked = 0;
  for (const t of tiles) {
    if (Math.hypot(...t.centre) > 12) continue;
    t.points.forEach((p, i) => {
      assert.equal(edges.get([key(p), key(t.points[(i + 1) % t.points.length])].sort().join('|')), 2);
      checked++;
    });
  }
  assert.ok(checked > 1000);
});

test('P1: the patches the app draws cover their disc, and pruning loses nothing in it', () => {
  for (const start of Object.keys(P.STARTS)) {
    const radius = 26, size = 0.45;
    const tiles = P.patch(start, radius, size);
    const full = P.tiling(start, tiles.levels, size);
    const inDisc = (list) => new Set(list.filter((t) => Math.hypot(...t.centre) < radius).map((t) => `${t.type}|${key(t.centre)}`));
    assert.deepEqual(inDisc(tiles), inDisc(full));
    const around = near(tiles, 1);
    const random = rng(start.charCodeAt(0));
    for (let n = 0; n < 3000; n++) {
      const r = radius * Math.sqrt(random()), a = 2 * Math.PI * random();
      const p = [r * Math.cos(a), r * Math.sin(a)];
      assert.equal(around(p).filter((t) => inside(t.points, p)).length, 1, `point ${p}`);
    }
  }
});

test('P1: directions count turns of 36° up to each shape\'s own symmetry', () => {
  const tiles = P.tiling('P', 4, 1);
  const seen = {};
  for (const t of tiles) {
    assert.ok(t.direction >= 0 && t.direction < P.PERIOD[t.shape]);
    (seen[t.shape] = seen[t.shape] || new Set()).add(t.direction);
  }
  assert.equal(seen.boat.size, 10);
  assert.equal(seen.diamond.size, 5);
  assert.equal(seen.pentagon.size, 2);
});
