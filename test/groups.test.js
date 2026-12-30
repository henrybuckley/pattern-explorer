'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/groups.js');
const M = require('../src/motifs.js');

const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const isInteger = (x) => near(x, Math.round(x), 1e-9);

// Every copy of the motif's corners in a patch of cells around the origin.
function patternPoints(group, polygons, reach = 7) {
  const points = [];
  for (let i = -reach; i <= reach; i++) {
    for (let j = -reach; j <= reach; j++) {
      for (const op of group.ops) {
        const moved = G.shifted(group, op, i, j);
        for (const poly of polygons) for (const p of poly) points.push(G.apply(moved, p));
      }
    }
  }
  return points;
}

function lookup(points) {
  const size = 0.01;
  const grid = new Map();
  const key = (x, y) => `${Math.floor(x / size)},${Math.floor(y / size)}`;
  for (const p of points) {
    const k = key(p[0], p[1]);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(p);
  }
  return ([x, y]) => {
    const i = Math.floor(x / size), j = Math.floor(y / size);
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        for (const q of grid.get(`${i + di},${j + dj}`) || []) if (near(q[0], x, 1e-7) && near(q[1], y, 1e-7)) return true;
      }
    }
    return false;
  };
}

// Does the map take every point near the middle onto a point of the pattern?
function invariant(points, has, map, radius = 2) {
  for (const p of points) {
    if (Math.hypot(p[0], p[1]) > radius) continue;
    if (!has(map(p))) return false;
  }
  return true;
}

const rotation = (x, y, angle) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return ([px, py]) => [x + c * (px - x) - s * (py - y), y + s * (px - x) + c * (py - y)];
};
const reflection = (line, slide = 0) => ([px, py]) => {
  const across = px * line.n[0] + py * line.n[1] - line.offset;
  return [px - 2 * across * line.n[0] + slide * line.u[0], py - 2 * across * line.n[1] + slide * line.u[1]];
};

const box = { x0: -1, y0: -1, x1: 1, y1: 1 };
const motif = M.byId.F;
const patterns = new Map(G.groups.map((g) => {
  const points = patternPoints(g, M.place(g, motif, { angle: 0.3 }));
  return [g.id, { points, has: lookup(points) }];
}));

test('there are 17 groups with the usual names', () => {
  assert.deepEqual(G.groups.map((g) => g.id), [
    'p1', 'p2', 'pm', 'pg', 'cm', 'pmm', 'pmg', 'pgg', 'cmm', 'p4', 'p4m', 'p4g', 'p3', 'p3m1', 'p31m', 'p6', 'p6m',
  ]);
  assert.equal(new Set(G.groups.map((g) => g.orbifold)).size, 17);
});

test('every operation is an isometry', () => {
  for (const g of G.groups) {
    for (const op of g.ops) {
      assert.ok(near(op.a ** 2 + op.c ** 2, 1) && near(op.b ** 2 + op.d ** 2, 1) && near(op.a * op.b + op.c * op.d, 0), g.id);
    }
  }
});

test('the operations form a group, up to whole-cell translations', () => {
  const same = (p, q) => p.m.every((v, k) => near(v, q.m[k])) && isInteger(p.t[0] - q.t[0]) && isInteger(p.t[1] - q.t[1]);
  const times = (p, q) => {
    const [a, b, c, d] = p.m, [e, f, g, h] = q.m;
    return { m: [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h], t: [a * q.t[0] + b * q.t[1] + p.t[0], c * q.t[0] + d * q.t[1] + p.t[1]] };
  };
  for (const g of G.groups) {
    for (const p of g.fracOps) {
      for (const q of g.fracOps) assert.ok(g.fracOps.some((r) => same(times(p, q), r)), `${g.id} is not closed`);
    }
    // No operation is listed twice.
    g.fracOps.forEach((p, k) => assert.ok(!g.fracOps.some((q, l) => l !== k && same(p, q)), `${g.id} repeats an operation`));
  }
});

test('each pattern is unchanged by every operation of its group', () => {
  for (const g of G.groups) {
    const { points, has } = patterns.get(g.id);
    for (const op of g.ops) {
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [-1, 1]]) {
        const moved = G.shifted(g, op, i, j);
        assert.ok(invariant(points, has, (p) => G.apply(moved, p)), `${g.id}: ${g.fracOps[g.ops.indexOf(op)].t}`);
      }
    }
  }
});

test('each pattern has no symmetry beyond its group', () => {
  // For any other group on the same lattice, at least one of its operations
  // that is not in this group must break the pattern; in fact every one must.
  const contains = (g, op) => g.fracOps.some((r) => r.m.every((v, k) => near(v, op.m[k]))
    && isInteger(r.t[0] - op.t[0]) && isInteger(r.t[1] - op.t[1]));
  for (const g of G.groups) {
    const { points, has } = patterns.get(g.id);
    for (const h of G.groups.filter((other) => other.lattice === g.lattice && other !== g)) {
      h.fracOps.forEach((op, k) => {
        if (contains(g, op)) return;
        assert.ok(!invariant(points, has, (p) => G.apply(h.ops[k], p)), `${g.id} also has an operation of ${h.id}`);
      });
    }
  }
});

test('the rotation centres, mirrors and glides found are symmetries, and no more than that', () => {
  for (const g of G.groups) {
    const { points, has } = patterns.get(g.id);
    const { centres, mirrors, glides } = G.symmetryElements(g, box);
    for (const { x, y, order } of centres) {
      assert.ok(invariant(points, has, rotation(x, y, 2 * Math.PI / order)), `${g.id}: ${order}-fold at ${x},${y}`);
      // Not a centre of any higher order.
      for (const higher of [2, 3, 4, 6].filter((n) => n > order)) {
        assert.ok(!invariant(points, has, rotation(x, y, 2 * Math.PI / higher)), `${g.id}: ${higher}-fold at ${x},${y}`);
      }
    }
    for (const line of mirrors) assert.ok(invariant(points, has, reflection(line)), `${g.id}: mirror`);
    for (const line of glides) {
      assert.ok(invariant(points, has, reflection(line, line.glide)), `${g.id}: glide`);
      assert.ok(!invariant(points, has, reflection(line)), `${g.id}: a glide line that is also a mirror`);
      // The slide is half of the shortest translation along the line.
      assert.ok(near(line.glide * 2, g.periodAlong(line.phi), 1e-6), `${g.id}: glide length`);
    }
  }
});

test('the elements match the standard tables', () => {
  // Rotation centres of each order in one conventional cell, mirror directions,
  // and glide directions (glide lines that are not mirrors).
  const expected = {
    p1: [{}, 0, 0], p2: [{ 2: 4 }, 0, 0], pm: [{}, 1, 0], pg: [{}, 0, 1], cm: [{}, 1, 1],
    pmm: [{ 2: 4 }, 2, 0], pmg: [{ 2: 4 }, 1, 1], pgg: [{ 2: 4 }, 0, 2], cmm: [{ 2: 8 }, 2, 2],
    p4: [{ 2: 2, 4: 2 }, 0, 0], p4m: [{ 2: 2, 4: 2 }, 4, 2], p4g: [{ 2: 2, 4: 2 }, 2, 4],
    p3: [{ 3: 3 }, 0, 0], p3m1: [{ 3: 3 }, 3, 3], p31m: [{ 3: 3 }, 3, 3],
    p6: [{ 2: 3, 3: 2, 6: 1 }, 0, 0], p6m: [{ 2: 3, 3: 2, 6: 1 }, 6, 6],
  };
  for (const g of G.groups) {
    const f = G.features(g);
    const [centres, mirrors, glides] = expected[g.id];
    assert.deepEqual(f.centresPerCell, centres, g.id);
    assert.equal(f.mirrorDirections, mirrors, g.id);
    assert.equal(f.glideDirections, glides, g.id);
  }
  // The pairs that are easy to confuse differ where the books say they do.
  const on = (id) => G.features(G.byId[id]).onMirror;
  assert.equal(on('p4m')[4], true);
  assert.equal(on('p4g')[4], false);
  assert.equal(on('p3m1')[3], true);
  assert.equal(on('p31m')[3], false);
  assert.equal(on('pmm')[2], true);
  assert.equal(on('cmm')[2], false);
});

test('each fundamental domain tiles the plane under its group', () => {
  const inside = (polygon, [x, y], margin) => {
    // Convex polygon, either winding.
    let sign = 0;
    for (let k = 0; k < polygon.length; k++) {
      const [px, py] = polygon[k];
      const [qx, qy] = polygon[(k + 1) % polygon.length];
      const len = Math.hypot(qx - px, qy - py);
      const cross = ((qx - px) * (y - py) - (qy - py) * (x - px)) / len;
      if (Math.abs(cross) < margin) return false;
      const s = Math.sign(cross);
      if (sign && s !== sign) return false;
      sign = s;
    }
    return true;
  };
  const area = (poly) => Math.abs(poly.reduce((s, [x, y], k) => {
    const [u, v] = poly[(k + 1) % poly.length];
    return s + x * v - u * y;
  }, 0)) / 2;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const g of G.groups) {
    const domain = g.domainWorld;
    assert.ok(near(area(domain) * g.ops.length, g.cellArea, 1e-9), `${g.id}: area`);
    const xs = domain.map((p) => p[0]), ys = domain.map((p) => p[1]);
    let tried = 0;
    while (tried < 300) {
      const p = [Math.min(...xs) + random() * (Math.max(...xs) - Math.min(...xs)), Math.min(...ys) + random() * (Math.max(...ys) - Math.min(...ys))];
      if (!inside(domain, p, 1e-4)) continue;
      tried++;
      let copies = 0;
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          for (const op of g.ops) if (inside(domain, G.apply(G.shifted(g, op, i, j), p), 1e-9)) copies++;
        }
      }
      assert.equal(copies, 1, `${g.id}: a point of the domain has another copy inside it`);
    }
  }
});

test('copies of the motif in its default place never overlap', () => {
  for (const g of G.groups) {
    const { x, y, r } = g.home;
    const centres = patternPoints(g, [[[x, y]]], 2);
    for (const c of centres) {
      if (near(c[0], x) && near(c[1], y)) continue;
      assert.ok(Math.hypot(c[0] - x, c[1] - y) > 2 * r * M.FILL - 1e-9, g.id);
    }
  }
});

test('operations are read the way the International Tables write them', () => {
  assert.deepEqual(G.parseOperation('-x+1/2,y+1/2'), { m: [-1, 0, 0, 1], t: [0.5, 0.5] });
  assert.deepEqual(G.parseOperation('x-y,x'), { m: [1, -1, 1, 0], t: [0, 0] });
  assert.throws(() => G.parseOperation('x,z'));
});

test('the overlays find every element in a view away from the origin', () => {
  const boxes = [{ x0: 0, y0: 0, x1: 8, y1: 5 }, { x0: -3, y0: -6, x1: 6, y1: 1 }, { x0: 2, y0: 3, x1: 9, y1: 7 }];
  const inside = (box) => (c) => c.x > box.x0 + 1e-6 && c.x < box.x1 - 1e-6 && c.y > box.y0 + 1e-6 && c.y < box.y1 - 1e-6;
  const crosses = (box) => (line) => {
    const v = [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]].map(([x, y]) => x * line.n[0] + y * line.n[1] - line.offset);
    return Math.min(...v) < -1e-6 && Math.max(...v) > 1e-6;
  };
  for (const g of Groups.groups) {
    const all = Groups.symmetryElements(g, { x0: -20, y0: -20, x1: 20, y1: 20 });
    for (const box of boxes) {
      const found = Groups.symmetryElements(g, box);
      assert.equal(found.centres.filter(inside(box)).length, all.centres.filter(inside(box)).length, `${g.id} centres`);
      assert.equal(found.mirrors.filter(crosses(box)).length, all.mirrors.filter(crosses(box)).length, `${g.id} mirrors`);
      assert.equal(found.glides.filter(crosses(box)).length, all.glides.filter(crosses(box)).length, `${g.id} glides`);
    }
  }
});
