const test = require('node:test');
const assert = require('node:assert');
const Monotile = require('../src/monotile.js');

const area = (poly) => {
  let a = 0;
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - p[1] * q[0]; });
  return a / 2;
};
const centroid = (tiles) => {
  let x = 0, y = 0;
  for (const t of tiles) { x += t.centre[0]; y += t.centre[1]; }
  return [x / tiles.length, y / tiles.length];
};
const key = (p) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)}`;
function segmentDistance(c, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(a[0] + t * dx - c[0], a[1] + t * dy - c[1]);
}

// Every edge, as how many tiles use it. A hat's edges of length 1 are each two
// of its neighbours' edges of length 1/2 end to end, so they are split in half.
function edgeUse(tiles) {
  const edges = new Map();
  const add = (a, b) => {
    const k = [key(a), key(b)].sort().join('|');
    if (!edges.has(k)) edges.set(k, { a, b, n: 0 });
    edges.get(k).n++;
  };
  for (const t of tiles) {
    t.outline.forEach((a, i) => {
      const b = t.outline[(i + 1) % t.outline.length];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.95 && Math.hypot(b[0] - a[0], b[1] - a[1]) < 1.05 && t.outline.length === 13) {
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        add(a, m); add(m, b);
      } else add(a, b);
    });
  }
  return [...edges.values()];
}

// How far from c the patch reaches with no gap: the nearest edge used once.
const reach = (tiles, c) => Math.min(...edgeUse(tiles).filter((e) => e.n === 1).map((e) => segmentDistance(c, e.a, e.b)));

function inside(p, poly) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < xi + ((p[1] - yi) * (xj - xi)) / (yj - yi)) odd = !odd;
  }
  return odd;
}

// How many tiles cover each of many points within r of c.
function coverCounts(tiles, c, r) {
  const cell = 2, buckets = new Map();
  for (const t of tiles) {
    const xs = t.outline.map((p) => p[0]), ys = t.outline.map((p) => p[1]);
    for (let i = Math.floor(Math.min(...xs) / cell); i <= Math.floor(Math.max(...xs) / cell); i++) {
      for (let j = Math.floor(Math.min(...ys) / cell); j <= Math.floor(Math.max(...ys) / cell); j++) {
        const k = `${i},${j}`;
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(t);
      }
    }
  }
  const counts = [];
  let seed = 1;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let x = -r; x <= r; x += 0.29) {
    for (let y = -r; y <= r; y += 0.31) {
      if (Math.hypot(x, y) > r) continue;
      const p = [c[0] + x + 0.01 * rand(), c[1] + y + 0.01 * rand()];
      const near = buckets.get(`${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)}`) || [];
      counts.push(near.filter((t) => inside(p, t.outline)).length);
    }
  }
  return counts;
}

const patches = { hat: Monotile.tiling('hat', 3), spectre: Monotile.tiling('spectre', 4) };

for (const [which, tiles] of Object.entries(patches)) {
  test(`${which}: every tile has the same area`, () => {
    const a = Math.abs(area(tiles[0].outline));
    assert.ok(a > 1);
    for (const t of tiles) assert.ok(Math.abs(Math.abs(area(t.outline)) - a) < 1e-9, `${t.label} has area ${area(t.outline)}`);
  });

  test(`${which}: the tiles cover the middle once, with no gaps or overlaps`, () => {
    const c = centroid(tiles);
    const r = reach(tiles, c) - 0.5;
    assert.ok(r > 8, `reaches only ${r}`);
    const counts = coverCounts(tiles, c, r);
    assert.ok(counts.length > 2000);
    assert.deepStrictEqual([...new Set(counts)], [1]);
  });

  test(`${which}: every inside edge is shared by exactly two tiles`, () => {
    const edges = edgeUse(tiles);
    assert.ok(edges.every((e) => e.n <= 2));
    const c = centroid(tiles);
    const r = reach(tiles, c);
    const inner = edges.filter((e) => segmentDistance(c, e.a, e.b) < r);
    assert.ok(inner.length > 500);
    assert.ok(inner.every((e) => e.n === 2));
    // The edges used once are the rim: they are far fewer than the inner ones.
    assert.ok(edges.filter((e) => e.n === 1).length < edges.length / 2);
  });
}

test('hats: the mirror images are exactly the H1 hats, about 1 in 7 or 8', () => {
  for (const levels of [2, 3]) {
    const tiles = Monotile.tiling('hat', levels);
    for (const t of tiles) {
      assert.strictEqual(t.reflected, t.label === 'H1');
      assert.strictEqual(t.kind, t.label === 'H1' ? 1 : 0);
    }
    const ratio = tiles.length / tiles.filter((t) => t.reflected).length;
    assert.ok(ratio > 6.5 && ratio < 8.5, `1 in ${ratio}`);
  }
});

test('hats are turned only by multiples of 60°', () => {
  for (const t of patches.hat) assert.strictEqual(t.angle % 60, 0);
});

test('spectres: all tiles of one patch are the same way round, and the mystic ones are Gamma2', () => {
  for (let levels = 1; levels <= 4; levels++) {
    const tiles = Monotile.tiling('spectre', levels);
    const way = new Set(tiles.map((t) => t.reflected));
    assert.strictEqual(way.size, 1, `level ${levels} mixes both`);
    for (const t of tiles) assert.strictEqual(t.kind, t.label === 'Gamma2' ? 1 : 0);
    assert.ok(tiles.some((t) => t.kind === 1));
    for (const t of tiles) assert.strictEqual(t.angle % 30, 0);
  }
});

// The app draws 4 levels of hats scaled by 0.4 and 5 levels of spectres scaled
// by 0.27, centred on the middle of the tiles, out to a radius of 24.
test('the patches the app uses reach far enough', () => {
  const hats = Monotile.tiling('hat', 4);
  assert.ok(reach(hats, centroid(hats)) * 0.4 > 24);
  const spectres = Monotile.tiling('spectre', 5);
  assert.ok(reach(spectres, centroid(spectres)) * 0.27 > 24);
});

// ---- Clusters, reshaped hats and curved spectres --------------------------------

for (const [which, levels] of [['hat', 3], ['spectre', 4]]) {
  test(`${which}: at every level the clusters hold every tile exactly once`, () => {
    const tiles = Monotile.tiling(which, levels);
    assert.strictEqual(tiles.clusters.length, levels + 1); // the bottom clusters, then one level per step
    tiles.clusters.forEach((level, k) => {
      const seen = new Array(tiles.length).fill(0);
      for (const c of level) for (const i of c.tiles) seen[i]++;
      assert.ok(seen.every((n) => n === 1), `level ${k}`);
      // Each cluster lies inside one cluster of the next level up.
      if (k + 1 < tiles.clusters.length) {
        const parent = new Array(tiles.length);
        tiles.clusters[k + 1].forEach((c, j) => { for (const i of c.tiles) parent[i] = j; });
        for (const c of level) assert.strictEqual(new Set(c.tiles.map((i) => parent[i])).size, 1);
      }
    });
    assert.strictEqual(tiles.clusters[tiles.clusters.length - 1].length, 1);
  });

  test(`${which}: each cluster's outline is one closed loop of the right area`, () => {
    const tiles = Monotile.tiling(which, levels);
    const a = Math.abs(area(tiles[0].outline));
    for (const level of tiles.clusters.slice(0, 3)) {
      for (const c of level) {
        const loops = Monotile.boundary(c.tiles.map((i) => tiles[i].outline));
        assert.strictEqual(loops.length, 1);
        assert.ok(Math.abs(area(loops[0]) - a * c.tiles.length) < 1e-6);
      }
    }
  });
}

test('hat clusters are labelled H, T, P, F; spectre ones with the nine labels', () => {
  const hats = Monotile.tiling('hat', 2);
  assert.deepStrictEqual([...new Set(hats.clusters[0].map((c) => c.label))].sort(), ['F', 'H', 'P', 'T']);
  for (const c of hats.clusters[0]) assert.strictEqual(c.tiles.length, { H: 4, T: 1, P: 2, F: 2 }[c.label]);
  const spectres = Monotile.tiling('spectre', 3);
  assert.deepStrictEqual([...new Set(spectres.clusters[1].map((c) => c.label))].sort(), [...Monotile.LABELS].sort());
  for (const c of spectres.clusters[1]) assert.strictEqual(c.tiles.length, c.label === 'Gamma' ? 8 : 9);
});

test('reshaped hats still cover the middle once, from chevron to comet', () => {
  const hats = Monotile.tiling('hat', 3);
  const shaper = Monotile.hatShaper(hats);
  assert.strictEqual(shaper.bad, 0);
  for (const theta of [0, 10, 30, 45, 60, 75, 90]) {
    const { alpha, beta } = Monotile.hatScales(theta);
    const shaped = hats.map((t) => {
      const outline = t.outline.map((p) => shaper.at(p, alpha, beta));
      let cx = 0, cy = 0;
      for (const p of outline) { cx += p[0]; cy += p[1]; }
      return { outline, centre: [cx / outline.length, cy / outline.length] };
    });
    const a = Math.abs(area(shaped[0].outline));
    for (const t of shaped) assert.ok(Math.abs(Math.abs(area(t.outline)) - a) < 1e-9);
    // The same area as the hat, so the slider keeps the size steady.
    assert.ok(Math.abs(a - Math.abs(area(hats[0].outline))) < 1e-9, `area ${a} at ${theta}°`);
    const c = centroid(shaped);
    const counts = coverCounts(shaped, c, 7);
    assert.ok(counts.length > 1500);
    assert.deepStrictEqual([...new Set(counts)], [1], `at ${theta}°`);
  }
});

test('the hat slider puts the chevron, hat, turtle and comet in the right places', () => {
  const ratio = (theta) => { const { alpha, beta } = Monotile.hatScales(theta); return (alpha * 0.5) / (beta * Math.sqrt(3) / 2); };
  assert.ok(Math.abs(Monotile.hatScales(0).alpha) < 1e-12);
  assert.ok(Math.abs(ratio(30) - 1 / Math.sqrt(3)) < 1e-9);
  assert.ok(Math.abs(ratio(60) - Math.sqrt(3)) < 1e-9);
  assert.ok(Math.abs(Monotile.hatScales(90).beta) < 1e-12);
});

test('curved spectre edges are the same curve from both neighbours', () => {
  const tiles = Monotile.tiling('spectre', 3);
  const drawn = new Map();
  let shared = 0;
  for (const t of tiles) {
    t.outline.forEach((a, i) => {
      const b = t.outline[(i + 1) % t.outline.length];
      const pts = Monotile.sCurvePoints(a, b, 12);
      const k = [key(a), key(b)].sort().join('|');
      if (!drawn.has(k)) { drawn.set(k, pts); return; }
      shared++;
      const other = drawn.get(k).slice().reverse();
      pts.forEach((p, j) => assert.ok(Math.hypot(p[0] - other[j][0], p[1] - other[j][1]) < 1e-9));
    });
  }
  assert.ok(shared > 1000);
  // The curve really bends, the other way on each half.
  const [p1, , p3] = [Monotile.sCurvePoints([0, 0], [1, 0], 4)[1], 0, Monotile.sCurvePoints([0, 0], [1, 0], 4)[3]];
  assert.ok(p1[1] > 0.04 && p3[1] < -0.04);
});

test('curved spectres keep their area and do not cross themselves', () => {
  const crosses = (a, b, c, d) => {
    const s = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
  };
  const curved = (outline) => outline.flatMap((a, i) => Monotile.sCurvePoints(a, outline[(i + 1) % outline.length], 16).slice(0, -1));
  const poly = curved(Monotile.SPECTRE);
  assert.ok(Math.abs(area(poly) - area(Monotile.SPECTRE)) < 0.01);
  for (let i = 0; i < poly.length; i++) {
    for (let j = i + 2; j < poly.length; j++) {
      if (i === 0 && j === poly.length - 1) continue;
      assert.ok(!crosses(poly[i], poly[(i + 1) % poly.length], poly[j], poly[(j + 1) % poly.length]), `segments ${i} and ${j}`);
    }
  }
});
