'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/groups.js');
const M = require('../src/motifs.js');
const I = require('../src/identify.js');
const N = require('../src/notation.js');
const T = require('../src/tiles.js');

const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const isInteger = (x) => near(x, Math.round(x), 1e-9);
const H = G.STRIP;

// Every copy of the motif's corners along a stretch of the strip.
function patternPoints(group, polygons, reach = 8) {
  const points = [];
  for (let i = -reach; i <= reach; i++) {
    for (const op of group.ops) {
      const moved = G.shifted(group, op, i, 0);
      for (const poly of polygons) for (const p of poly) points.push(G.apply(moved, p));
    }
  }
  return points;
}

function lookup(points) {
  const key = (x, y) => `${Math.round(x * 1e6)},${Math.round(y * 1e6)}`;
  const set = new Set(points.map(([x, y]) => key(x, y)));
  return ([x, y]) => set.has(key(x, y));
}

function invariant(points, has, map, radius = 3) {
  for (const p of points) {
    if (Math.abs(p[0]) > radius) continue;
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

const patterns = new Map(G.friezes.map((g) => {
  const points = patternPoints(g, M.place(g, M.byId.F, { angle: 0.3 }));
  return [g.id, { points, has: lookup(points) }];
}));

const contains = (g, op) => g.fracOps.some((r) => r.m.every((v, k) => near(v, op.m[k])) && isInteger(r.t[0] - op.t[0]) && near(r.t[1], op.t[1]));

test('there are 7 friezes with both names and Conway\'s nicknames', () => {
  assert.deepEqual(G.friezes.map((g) => [g.label, g.orbifold, g.nickname]), [
    ['p1', '∞∞', 'hop'], ['p11g', '∞×', 'step'], ['p1m1', '*∞∞', 'sidle'], ['p2', '22∞', 'spinning hop'],
    ['p2mg', '2*∞', 'spinning sidle'], ['p11m', '∞*', 'jump'], ['p2mm', '*22∞', 'spinning jump'],
  ]);
  // Their ids never clash with the wallpaper groups'.
  for (const g of G.friezes) assert.ok(!G.groups.some((w) => w.id === g.id));
});

test('every operation is an isometry that keeps the strip, and they form a group', () => {
  const times = (p, q) => {
    const [a, b, c, d] = p.m, [e, f, g, h] = q.m;
    return { m: [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h], t: [a * q.t[0] + b * q.t[1] + p.t[0], c * q.t[0] + d * q.t[1] + p.t[1]] };
  };
  for (const g of G.friezes) {
    for (const op of g.ops) {
      assert.ok(near(op.a ** 2 + op.c ** 2, 1) && near(op.b ** 2 + op.d ** 2, 1) && near(op.a * op.b + op.c * op.d, 0), g.label);
      // The middle line goes onto itself, so the strip does too.
      assert.ok(near(op.c, 0) && near(op.f, 0), `${g.label} moves the strip`);
    }
    for (const p of g.fracOps) {
      for (const q of g.fracOps) assert.ok(contains(g, times(p, q)), `${g.label} is not closed`);
    }
  }
});

test('each frieze is unchanged by every operation of its group', () => {
  for (const g of G.friezes) {
    const { points, has } = patterns.get(g.id);
    for (const op of g.ops) {
      for (const i of [-1, 0, 1, 2]) {
        const moved = G.shifted(g, op, i, 0);
        assert.ok(invariant(points, has, (p) => G.apply(moved, p)), `${g.label}`);
      }
    }
  }
});

test('each frieze is changed by every operation of the other friezes not in its own group', () => {
  for (const g of G.friezes) {
    const { points, has } = patterns.get(g.id);
    for (const h of G.friezes.filter((other) => other !== g)) {
      h.fracOps.forEach((op, k) => {
        if (contains(g, op)) return;
        assert.ok(!invariant(points, has, (p) => G.apply(h.ops[k], p)), `${g.label} also has an operation of ${h.label}`);
      });
    }
  }
});

test('the rotation centres, mirrors and glides shown are real symmetries, and no more', () => {
  const box = { x0: -1.2, y0: -0.6, x1: 1.2, y1: 0.6 };
  for (const g of G.friezes) {
    const { points, has } = patterns.get(g.id);
    const { centres, mirrors, glides } = G.symmetryElements(g, box);
    for (const { x, y, order } of centres) {
      assert.equal(order, 2, g.label);
      assert.ok(near(y, 0, 1e-9), `${g.label}: centre off the middle line`);
      assert.ok(invariant(points, has, rotation(x, y, Math.PI)), `${g.label}: half turn at ${x}`);
    }
    for (const line of mirrors) assert.ok(invariant(points, has, reflection(line)), `${g.label}: mirror`);
    for (const line of glides) {
      assert.ok(invariant(points, has, reflection(line, line.glide)), `${g.label}: glide`);
      assert.ok(!invariant(points, has, reflection(line)), `${g.label}: a glide that is a mirror`);
      assert.ok(near(line.glide, 0.5, 1e-9), `${g.label}: glide length`);
    }
    // Every line is either across the strip or along its middle.
    for (const line of [...mirrors, ...glides]) {
      assert.ok(near(line.u[0], 0, 1e-9) || (near(line.u[1], 0, 1e-9) && near(line.offset, 0, 1e-9)), g.label);
    }
    // How many of each there are in one step: the standard table.
    const inStep = (x) => x > -1e-9 && x < 1 - 1e-9;
    const across = mirrors.filter((l) => near(l.u[0], 0, 1e-9) && inStep(-l.offset)).length;
    const along = mirrors.filter((l) => near(l.u[1], 0, 1e-9)).length;
    const turns = centres.filter((c) => inStep(c.x)).length;
    const expected = {
      p1: [0, 0, 0, 0], p11g: [0, 0, 1, 0], p1m1: [2, 0, 0, 0], p2: [0, 0, 0, 2],
      p2mg: [2, 0, 1, 2], p11m: [0, 1, 0, 0], p2mm: [2, 1, 0, 2],
    }[g.label];
    assert.deepEqual([across, along, glides.length, turns], expected, g.label);
  }
});

test('each fundamental domain has the right area and its copies do not overlap', () => {
  const area = (poly) => Math.abs(poly.reduce((s, p, k) => {
    const q = poly[(k + 1) % poly.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0)) / 2;
  const inside = (p, poly) => {
    let c = false;
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const [xa, ya] = poly[a], [xb, yb] = poly[b];
      if ((ya > p[1]) !== (yb > p[1]) && p[0] < ((xb - xa) * (p[1] - ya)) / (yb - ya) + xa) c = !c;
    }
    return c;
  };
  for (const g of G.friezes) {
    assert.ok(near(area(g.domainWorld), (2 * H) / g.ops.length, 1e-12), g.label);
    for (const [x, y] of g.domainWorld) assert.ok(Math.abs(y) <= H + 1e-12, `${g.label}: domain leaves the strip`);
    // Points in the strip lie in exactly one copy.
    for (let k = 0; k < 300; k++) {
      const p = [((k * 0.6180339887) % 1) * 2 - 1 + 0.0001, (((k * 0.7548776662) % 1) * 2 - 1) * H * 0.999 + 0.0001];
      let count = 0;
      for (const op of g.ops) {
        for (let i = -3; i <= 3; i++) {
          const move = G.shifted(g, op, i, 0);
          if (inside(p, g.domainWorld.map((q) => G.apply(move, q)))) count++;
        }
      }
      assert.equal(count, 1, `${g.label} at ${p}`);
    }
  }
});

test('the frieze flowchart reaches each frieze from its own symmetry, in at most four questions', () => {
  for (const g of G.friezes) {
    const route = I.path(G.features(g), 'frieze');
    assert.equal(route.group, g.id);
    assert.ok(route.steps.length <= 4, g.label);
  }
  const leaves = [];
  const used = new Set();
  (function walk(id) {
    if (I.isGroup(id, 'frieze')) return leaves.push(id);
    used.add(id);
    for (const option of I.FRIEZE_NODES[id].options) walk(option.next);
  })('start');
  assert.deepEqual([...leaves].sort(), G.friezes.map((g) => g.id).sort());
  assert.deepEqual([...used].sort(), Object.keys(I.FRIEZE_NODES).sort());
  for (const node of Object.values(I.FRIEZE_NODES)) assert.ok(['centres', 'mirrors', 'glides'].includes(node.show));
});

test('frieze names: every symbol explained, costs adding up to 2 with ∞ counting 1', () => {
  for (const g of G.friezes) {
    const c = N.crystallographic(g);
    assert.equal(c.parts.map((p) => p.part).join(''), g.full, g.label);
    assert.equal(c.short, g.label);
    for (const p of c.parts) assert.ok(p.meaning && !p.meaning.includes('undefined'), `${g.label} ${p.part}`);
    const o = N.orbifold(g.orbifold);
    assert.equal(o.parts.map((p) => p.part).join(''), g.orbifold);
    assert.equal(o.totalText, '2', `${g.label}: ${o.totalText}`);
    // The crystallographic name matches the mirrors and glides.
    const [, , across, along] = g.full;
    const { mirrors, glides } = G.symmetryElements(g, { x0: -1, y0: -0.5, x1: 1, y1: 0.5 });
    assert.equal(mirrors.some((l) => near(l.u[0], 0, 1e-9)), across === 'm', g.label);
    assert.equal(mirrors.some((l) => near(l.u[1], 0, 1e-9)), along === 'm', g.label);
    assert.equal(glides.length > 0, along === 'g', g.label);
  }
  assert.deepEqual(N.orbifold('*22∞').parts.map((p) => p.costText), ['1', '1/4', '1/4', '1/2']);
  assert.deepEqual(N.orbifold('∞×').parts.map((p) => p.costText), ['1', '1']);
});

test('the motif fits in every frieze\'s fundamental domain', () => {
  for (const g of G.friezes) {
    for (const poly of M.place(g, M.byId.F)) for (const [, y] of poly) assert.ok(Math.abs(y) < H, g.label);
  }
});

test('border tiles cover the strip exactly once, straight or bent, with 1 to 3 shapes', () => {
  const inside = (p, poly) => {
    let c = false;
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const [xa, ya] = poly[a], [xb, yb] = poly[b];
      if ((ya > p[1]) !== (yb > p[1]) && p[0] < ((xb - xa) * (p[1] - ya)) / (yb - ya) + xa) c = !c;
    }
    return c;
  };
  for (const g of G.friezes) {
    for (const shapes of [1, 2, 3]) {
      for (const interlock of [0, 0.6]) {
        const [seeds] = M.place(g, { polygons: [T.SEEDS[shapes]] }, { angle: 0.4, offset: [0.03, 0.02] });
        const tiles = T.tiles(g, seeds, { interlock });
        for (const tile of tiles) for (const [, y] of tile) if (!interlock) assert.ok(Math.abs(y) <= H + 1e-9, `${g.label}: tile leaves the strip`);
        for (let k = 0; k < 200; k++) {
          const p = [((k * 0.6180339887) % 1) * 2 - 1 + 0.0003, (((k * 0.7548776662) % 1) * 2 - 1) * H * 0.98 + 0.0002];
          let count = 0;
          for (const op of g.ops) {
            for (let i = -4; i <= 4; i++) {
              const move = G.shifted(g, op, i, 0);
              for (const tile of tiles) if (inside(p, tile.map((q) => G.apply(move, q)))) count++;
            }
          }
          assert.equal(count, 1, `${g.label}, ${shapes} shapes, interlock ${interlock}, at ${p}`);
        }
      }
    }
  }
});
