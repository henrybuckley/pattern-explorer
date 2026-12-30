'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/groups.js');
const A = require('../src/archimedean.js');

const R = 6.83; // the tests look at the tiling within this many edges of the origin
const NEAR = 1e-6;
const key = ([x, y]) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`;

const area = (poly) => poly.reduce((s, [x, y], k) => {
  const [u, v] = poly[(k + 1) % poly.length];
  return s + x * v - u * y;
}, 0) / 2;

// For an anticlockwise convex polygon: strictly inside, with a margin.
function inside(poly, [x, y], margin = 1e-9) {
  for (let k = 0; k < poly.length; k++) {
    const [ax, ay] = poly[k], [bx, by] = poly[(k + 1) % poly.length];
    if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) <= margin) return false;
  }
  return true;
}

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const patches = Object.fromEntries(A.TILINGS.map((t) => [t.id, A.patch(t.id, R + 16)]));

test('there are 11 tilings, with the expected groups', () => {
  assert.equal(A.TILINGS.length, 11);
  const groups = Object.fromEntries(A.TILINGS.map((t) => [t.id, t.group]));
  assert.deepEqual(groups, {
    '3.3.3.3.3.3': 'p6m', '4.4.4.4': 'p4m', '6.6.6': 'p6m', '3.12.12': 'p6m', '4.6.12': 'p6m', '4.8.8': 'p4m',
    '3.4.6.4': 'p6m', '3.6.3.6': 'p6m', '3.3.3.4.4': 'cmm', '3.3.4.3.4': 'p4g', '3.3.3.3.6': 'p6',
  });
});

for (const t of A.TILINGS) {
  const tiles = patches[t.id];

  test(`${t.id}: every polygon is regular, with edges 1, and the cell is filled exactly`, () => {
    for (const { points: p, n } of tiles) {
      assert.ok(area(p) > 0, 'corners anticlockwise');
      const turn = 2 * Math.PI / n;
      for (let k = 0; k < n; k++) {
        const a = p[k], b = p[(k + 1) % n], c = p[(k + 2) % n];
        assert.ok(Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - 1) < NEAR, 'edge length 1');
        const t1 = Math.atan2(b[1] - a[1], b[0] - a[0]), t2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
        let d = t2 - t1;
        while (d < -Math.PI) d += 2 * Math.PI;
        while (d > Math.PI) d -= 2 * Math.PI;
        assert.ok(Math.abs(d - turn) < NEAR, 'equal angles');
      }
    }
    const c = A.cell(t.id);
    const total = c.polygons.reduce((s, p) => s + area(p.points), 0);
    assert.ok(Math.abs(total - c.group.cellArea) < 1e-9, `area ${total} not ${c.group.cellArea}`);
  });

  test(`${t.id}: covers the plane exactly once`, () => {
    for (let s = 0; s < 3000; s++) {
      const r = R * Math.sqrt(random()), a = random() * 2 * Math.PI;
      const p = [r * Math.cos(a), r * Math.sin(a)];
      // Points on an edge are skipped: they belong to two tiles.
      if (tiles.some((tile) => inside(tile.points, p, -1e-7) && !inside(tile.points, p, 1e-7))) continue;
      const count = tiles.filter((tile) => inside(tile.points, p)).length;
      assert.equal(count, 1, `${count} tiles at ${p}`);
    }
  });

  test(`${t.id}: edge to edge`, () => {
    const edges = new Map();
    const corners = new Map();
    for (const { points: p } of tiles) {
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length];
        edges.set(`${key(a)}>${key(b)}`, (edges.get(`${key(a)}>${key(b)}`) || 0) + 1);
        corners.set(key(a), a);
      });
    }
    for (const { points: p } of tiles) {
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length];
        if (Math.hypot(...a) > R || Math.hypot(...b) > R) return;
        assert.equal(edges.get(`${key(a)}>${key(b)}`), 1, 'each edge once each way');
        assert.equal(edges.get(`${key(b)}>${key(a)}`), 1, `edge ${key(a)}-${key(b)} shared with exactly one other tile, end to end`);
        // No corner lies part way along the edge.
        for (const q of corners.values()) {
          const along = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1]));
          const across = (q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0]);
          if (Math.abs(across) < NEAR) assert.ok(along < NEAR || along > 1 - NEAR, 'no corner inside an edge');
        }
      });
    }
  });

  test(`${t.id}: every corner is ${t.corner}`, () => {
    const at = new Map();
    for (const tile of tiles) {
      for (const q of tile.points) {
        if (Math.hypot(...q) > R) continue;
        const k = key(q);
        if (!at.has(k)) at.set(k, { q, round: [] });
        at.get(k).round.push(tile);
      }
    }
    assert.ok(at.size > 20);
    const want = t.config;
    const variants = [];
    for (const list of [want, [...want].reverse()]) {
      for (let s = 0; s < list.length; s++) variants.push([...list.slice(s), ...list.slice(0, s)].join('.'));
    }
    for (const { q, round } of at.values()) {
      // In order round the corner, by the direction of each tile's middle.
      const sorted = round.map((tile) => ({ n: tile.n, a: Math.atan2(tile.middle[1] - q[1], tile.middle[0] - q[0]) }))
        .sort((x, y) => x.a - y.a);
      const angles = sorted.reduce((s, x) => s + (Math.PI * (x.n - 2)) / x.n, 0);
      assert.ok(Math.abs(angles - 2 * Math.PI) < NEAR, 'the angles make a full turn');
      assert.ok(variants.includes(sorted.map((x) => x.n).join('.')), `${sorted.map((x) => x.n).join('.')} at ${q}`);
    }
  });

  // The isometry carrying the edge p0 p1 onto q0 q1.
  function carry(p0, p1, q0, q1) {
    const a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), b = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
    return (det) => {
      let m;
      if (det > 0) {
        const c = Math.cos(b - a), s = Math.sin(b - a);
        m = { a: c, b: -s, c: s, d: c };
      } else {
        const c = Math.cos(a + b), s = Math.sin(a + b);
        m = { a: c, b: s, c: s, d: -c };
      }
      m.e = q0[0] - (m.a * p0[0] + m.b * p0[1]);
      m.f = q0[1] - (m.c * p0[0] + m.d * p0[1]);
      m.det = det;
      return m;
    };
  }

  const byMiddle = new Map(tiles.map((tile) => [key(tile.middle), tile]));
  const near = tiles.filter((tile) => Math.hypot(...tile.middle) < R);
  // Whether an isometry (in edge units) carries the tiling onto itself.
  function keeps(m) {
    return near.every((tile) => {
      const image = tile.points.map((p) => G.apply(m, p));
      const match = byMiddle.get(key(G.apply(m, tile.middle)));
      if (!match || match.n !== tile.n) return false;
      const corners = new Set(match.points.map(key));
      return image.every((p) => corners.has(key(p)));
    });
  }

  const c = A.cell(t.id);
  const g = c.group;
  const L = c.L;
  const inEdges = (op) => ({ ...op, e: op.e * L, f: op.f * L });

  test(`${t.id}: kept by every operation of ${t.group}`, () => {
    for (const op of g.ops) assert.ok(keeps(inEdges(op)), `${t.id} not kept by ${JSON.stringify(op)}`);
    assert.ok(keeps(inEdges(G.shifted(g, G.IDENTITY, 1, 0))), 'slide a');
    assert.ok(keeps(inEdges(G.shifted(g, G.IDENTITY, 0, 1))), 'slide b');
  });

  test(`${t.id}: has no symmetry beyond ${t.group}`, () => {
    // Any symmetry carries the first polygon onto a polygon of the same kind,
    // in one of 2n ways. Try them all, for every polygon in one cell.
    const first = c.polygons[0];
    const p = first.points.map(([x, y]) => [x * L, y * L]);
    const found = [];
    for (const target of c.polygons) {
      if (target.n !== first.n) continue;
      const q = target.points.map(([x, y]) => [x * L, y * L]);
      const n = q.length;
      for (let k = 0; k < n; k++) {
        for (const det of [1, -1]) {
          const m = carry(p[0], p[1], q[k], q[(k + det + n) % n])(det);
          if (keeps(m)) found.push(m);
        }
      }
    }
    // Each must be one of the group's operations followed by a whole-cell slide.
    for (const m of found) {
      const match = g.ops.some((op) => {
        const o = inEdges(op);
        if (['a', 'b', 'c', 'd'].some((k) => Math.abs(o[k] - m[k]) > NEAR)) return false;
        const [u, v] = g.toFrac([(m.e - o.e) / L, (m.f - o.f) / L]);
        return Math.abs(u - Math.round(u)) < NEAR && Math.abs(v - Math.round(v)) < NEAR;
      });
      assert.ok(match, `${t.id} has an extra symmetry ${JSON.stringify(m)}`);
    }
    assert.equal(found.length, g.ops.length, 'one symmetry per operation of the group in each cell');
  });
}

test('3.3.4.3.4 (snub square) is p4g, not p4m: no mirror passes through a quarter-turn centre', () => {
  const c = A.cell('3.3.4.3.4');
  const L = c.L;
  const tiles = A.patch('3.3.4.3.4', R + 16);
  const byMiddle = new Map(tiles.map((tile) => [key(tile.middle), tile]));
  const p4m = G.byId.p4m;
  const extra = p4m.ops.filter((op) => op.det < 0);
  assert.equal(extra.length, 4);
  for (const op of extra) {
    // A square's middle sits on the quarter-turn centre at the origin, so a
    // p4m mirror there would carry that square onto itself, and its neighbours
    // onto tiles.
    const ok = tiles.filter((tile) => Math.hypot(...tile.middle) < 4).every((tile) => {
      const m = byMiddle.get(key(G.apply({ ...op, e: op.e * L, f: op.f * L }, tile.middle)));
      return m && tile.points.map((p) => key(G.apply(op, p))).every((k) => m.points.some((q) => key(q) === k));
    });
    assert.equal(ok, false);
  }
});

test('3.3.3.3.6 (snub hexagonal) has no mirrors or glides, and its mirror image is a different tiling', () => {
  const c = A.cell('3.3.3.3.6');
  assert.ok(c.group.ops.every((op) => op.det > 0));
  // Reflected in the x axis, the hexagon at the origin is turned the other way.
  const hex = A.patch('3.3.3.3.6', 1).find((tile) => tile.n === 6);
  const turned = hex.points.map(([x, y]) => Math.atan2(-y, x));
  const own = hex.points.map(([x, y]) => Math.atan2(y, x));
  const mod60 = (a) => ((a * 180 / Math.PI) % 60 + 60) % 60;
  assert.ok(Math.abs(mod60(turned[0]) - mod60(own[0])) > 1);
});

test('the snub tilings have triangles facing several ways, for colouring by direction', () => {
  assert.equal(A.cell('3.3.4.3.4').facings[3].length, 4);
  assert.equal(A.cell('3.3.4.3.4').facings[4].length, 2);
  assert.equal(A.cell('3.3.3.3.6').kinds, 3);
});

// ---- Finding them: the lists the page builds its menus and browser from ----

test('every tiling names a real wallpaper group, and GROUPS lists exactly those', () => {
  const used = new Set(A.TILINGS.map((t) => t.group));
  for (const id of used) assert.ok(G.byId[id] && !G.byId[id].frieze, `${id} is one of the 17`);
  assert.deepEqual([...A.GROUPS].sort(), [...used].sort());
  assert.deepEqual(A.GROUPS, ['cmm', 'p4m', 'p4g', 'p6', 'p6m']);
});

test('forGroup splits the 11 among their groups with none left over', () => {
  const counts = Object.fromEntries(A.GROUPS.map((id) => [id, A.forGroup(id).length]));
  assert.deepEqual(counts, { cmm: 1, p4m: 2, p4g: 1, p6: 1, p6m: 6 });
  assert.equal(A.GROUPS.flatMap((id) => A.forGroup(id)).length, 11);
  assert.equal(G.groups.length, 17);
  for (const g of G.groups) if (!A.GROUPS.includes(g.id)) assert.equal(A.forGroup(g.id).length, 0);
});

test('each tiling is drawn in the group it is listed under', () => {
  for (const t of A.TILINGS) assert.equal(A.cell(t.id).group.id, t.group, t.id);
});

test('every tiling has an everyday name, a corner description and a group for the browser', () => {
  for (const t of A.TILINGS) {
    assert.ok(t.common && t.common.length > 3, `${t.id} common name`);
    assert.ok(t.corner, `${t.id} corner`);
  }
  assert.equal(new Set(A.TILINGS.map((t) => t.common)).size, 11, 'no two share an everyday name');
});

test('thumbnails render from the data in Node: finite coordinates, every shape coloured, view covered', () => {
  for (const t of A.TILINGS) {
    const size = 88;
    const svg = A.thumbnail(t.id, { size });
    assert.match(svg, /^<svg [^>]*viewBox="0 0 88 88"/, t.id);
    assert.ok(svg.endsWith('</svg>'));
    assert.ok(!/NaN|undefined|Infinity/.test(svg), `${t.id} has only finite numbers`);
    const polys = [...svg.matchAll(/<polygon points="([^"]+)" fill="([^"]+)"/g)];
    assert.ok(polys.length >= 8, `${t.id} shows several tiles (${polys.length})`);
    // Each polygon has as many corners as one of the tiling's shapes, and its shape's colour.
    for (const [, pts, fill] of polys) {
      const n = pts.trim().split(' ').length;
      assert.ok(t.config.includes(n), `${t.id}: a ${n}-gon`);
      assert.equal(fill, A.INK[n].fill);
    }
    // Every shape of the tiling appears.
    const shown = new Set(polys.map(([, pts]) => pts.trim().split(' ').length));
    assert.deepEqual([...shown].sort((a, b) => a - b), [...new Set(t.config)].sort((a, b) => a - b), t.id);
    // The picture has no gaps: sample points across it each lie inside some polygon.
    const shapes = polys.map(([, pts]) => pts.trim().split(' ').map((p) => p.split(',').map(Number)));
    const inside = ([x, y], poly) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
      const p = [2.3 + i * 10.6, 3.7 + j * 10.1];
      assert.ok(shapes.some((poly) => inside(p, poly)), `${t.id}: (${p}) is covered`);
    }
  }
  assert.throws(() => A.thumbnail('9.9.9'));
});
