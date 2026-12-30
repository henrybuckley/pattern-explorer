'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../src/hyperbolic.js');
const N = require('../src/notation.js');
const G = require('../src/groups.js');

const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const nearZ = (u, v, eps = 1e-9) => Math.hypot(u[0] - v[0], u[1] - v[1]) < eps;
// Points spread over the disc out to radius r, the same every run.
function samples(count, r) {
  const out = [];
  for (let k = 0; k < count; k++) {
    const t = k * 2.399963229728653, s = r * Math.sqrt((k + 0.5) / count);
    out.push([s * Math.cos(t), s * Math.sin(t)]);
  }
  return out;
}
// Every centre choice of every triple.
const TRIANGLES = H.TRIPLES.flatMap((t) => [...new Set(t)].map((a) => {
  const rest = [...t];
  rest.splice(rest.indexOf(a), 1);
  return [a, ...rest.sort((x, y) => x - y)];
}));

test('maps compose and invert correctly', () => {
  const maps = [H.rotation(0.7), H.translation([0.3, -0.2]), H.reflectLine(1.1), H.reflectIn([0.2, 0.1], [-0.4, 0.5]), H.turnAbout([0.1, 0.4], 2.2)];
  for (const f of maps) for (const g of maps) {
    for (const z of samples(20, 0.9)) {
      assert.ok(nearZ(H.apply(H.compose(f, g), z), H.apply(f, H.apply(g, z)), 1e-9));
      assert.ok(nearZ(H.apply(H.inverse(f), H.apply(f, z)), z, 1e-9));
    }
  }
});

test('every map keeps the disc and its distances (an isometry of the hyperbolic plane)', () => {
  const maps = [H.translation([0.5, 0.3]), H.reflectIn([0.6, 0], [0, 0.6]), H.turnAbout([-0.3, 0.2], 1)];
  const pts = samples(30, 0.95);
  for (const m of maps) {
    for (let k = 0; k + 1 < pts.length; k++) {
      const u = H.apply(m, pts[k]), v = H.apply(m, pts[k + 1]);
      assert.ok(H.abs(u) < 1 && H.abs(v) < 1);
      assert.ok(near(H.distance(u, v), H.distance(pts[k], pts[k + 1]), 1e-7));
    }
  }
});

test('a reflection is an involution, reverses orientation and fixes its own line', () => {
  for (const [z1, z2] of [[[0.2, 0.1], [-0.4, 0.5]], [[0, 0], [0.5, 0.5]], [[0.7, -0.1], [0.6, 0.3]]]) {
    const r = H.reflectIn(z1, z2);
    assert.equal(r.anti, true);
    for (const z of samples(40, 0.95)) assert.ok(nearZ(H.apply(r, H.apply(r, z)), z, 1e-9));
    for (const z of H.linePoints(z1, z2, 8, true)) assert.ok(nearZ(H.apply(r, z), z, 1e-9));
  }
});

test('each triangle has angles π/p, π/q, π/r, its mirrors are its sides, and the triple is hyperbolic', () => {
  for (const orders of TRIANGLES) {
    const tri = H.triangle(orders);
    const { A, B, C } = tri;
    assert.ok(near(H.angleAt(A, B, C), Math.PI / orders[0]));
    assert.ok(near(H.angleAt(B, C, A), Math.PI / orders[1]));
    assert.ok(near(H.angleAt(C, A, B), Math.PI / orders[2]));
    assert.ok(tri.angles.reduce((s, a) => s + a, 0) < Math.PI);
    // Mirror k is the side opposite corner k: it fixes the other two corners.
    tri.mirrors.forEach((m, k) => {
      tri.corners.forEach((z, j) => { if (j !== k) assert.ok(nearZ(H.apply(m, z), z, 1e-9)); });
      assert.ok(!nearZ(H.apply(m, tri.corners[k]), tri.corners[k], 1e-6));
    });
    // The incentre is equally far from all three sides.
    const d = [[A, B], [B, C], [C, A]].map(([u, v]) => H.distanceToLine(tri.incentre, u, v));
    assert.ok(near(d[0], d[1], 1e-9) && near(d[1], d[2], 1e-9));
    assert.ok(H.insideTriangle(tri.incentre, A, B, C));
  }
  assert.throws(() => H.triangle([2, 3, 6]));
});

test('generated triangles are copies with the right angles, and neighbours share whole sides', () => {
  for (const orders of TRIANGLES) {
    const tri = H.triangle(orders);
    const list = H.tiling(tri, { minSize: 0.02 });
    const key = (z) => `${Math.round(z[0] * 1e7)},${Math.round(z[1] * 1e7)}`;
    const byMiddle = new Map(list.map((t) => [key(t.middle), t]));
    assert.equal(byMiddle.size, list.length, 'no triangle twice');
    for (const t of list.slice(0, 400)) {
      const [a, b, c] = t.corners;
      assert.ok(near(H.angleAt(a, b, c), tri.angles[0], 1e-7));
      assert.ok(near(H.angleAt(b, c, a), tri.angles[1], 1e-7));
      assert.ok(near(H.angleAt(c, a, b), tri.angles[2], 1e-7));
      // The neighbour across each side is in the list (the triangle was
      // reflected further) and has the two corners of that side.
      if (t.size < 0.02) continue;
      for (let side = 0; side < 3; side++) {
        const m = H.compose(t.map, tri.mirrors[side]);
        const other = byMiddle.get(key(H.apply(m, tri.incentre)));
        assert.ok(other, 'neighbour found');
        for (let j = 0; j < 3; j++) if (j !== side) assert.ok(nearZ(other.corners[j], t.corners[j], 1e-8));
        assert.notEqual(other.anti, t.anti, 'neighbours are mirror images');
      }
    }
  }
});

test('the triangles cover the middle of the disc exactly once, with no overlaps', () => {
  for (const orders of TRIANGLES) {
    const tri = H.triangle(orders);
    const list = H.tiling(tri, { minSize: 0.01 });
    const inverses = list.map((t) => H.inverse(t.map));
    let checked = 0;
    for (const z of samples(300, 0.75)) {
      let count = 0, edge = false;
      for (const inv of inverses) {
        const w = H.apply(inv, z);
        if (H.insideTriangle(w, tri.A, tri.B, tri.C)) {
          count++;
          // Skip points on a side, which belong to two triangles.
          const d = Math.min(H.distanceToLine(w, tri.A, tri.B), H.distanceToLine(w, tri.B, tri.C), H.distanceToLine(w, tri.C, tri.A));
          if (d < 1e-6) edge = true;
        }
      }
      if (edge) continue;
      assert.equal(count, 1, `${orders} at ${z}`);
      checked++;
    }
    assert.ok(checked > 280);
  }
});

test('turning about any corner by its angle twice carries the tiling onto itself', () => {
  for (const orders of TRIANGLES) {
    const tri = H.triangle(orders);
    const list = H.tiling(tri, { minSize: 0.01 });
    const key = (z) => `${Math.round(z[0] * 1e6)},${Math.round(z[1] * 1e6)}`;
    // A marker in each triangle, off every line of symmetry of the triangle
    // itself, so that only true symmetries of the tiling carry markers onto markers.
    const P = [0.6 * tri.A[0] + 0.3 * tri.B[0] + 0.1 * tri.C[0], 0.6 * tri.A[1] + 0.3 * tri.B[1] + 0.1 * tri.C[1]];
    const markers = list.map((t) => H.apply(t.full, P));
    const set = new Set(markers.map(key));
    tri.corners.forEach((c, k) => {
      const turn = H.turnAbout(c, 2 * tri.angles[k]);
      let hits = 0;
      for (const z of markers) {
        const m = H.apply(turn, z);
        if (H.abs(m) > 0.8) continue;
        assert.ok(set.has(key(m)));
        hits++;
      }
      assert.ok(hits > 10, `${orders} corner ${k}: ${hits}`);
      // A turn of half that is not a symmetry: it swaps a triangle with its mirror image.
      const half = H.turnAbout(c, tri.angles[k]);
      assert.ok(markers.filter((z) => H.abs(z) < 0.5).every((z) => !set.has(key(H.apply(half, z)))));
    });
  }
});

test('recentring after a slide draws the same tiling', () => {
  const tri = H.triangle([7, 2, 3]);
  const view = H.translation([0.55, 0.3]);
  const before = H.tiling(tri, { view, minSize: 0.01 });
  const again = H.recentre(view, before);
  const after = H.tiling(tri, { view: again, minSize: 0.01 });
  const key = (z) => `${Math.round(z[0] * 1e6)},${Math.round(z[1] * 1e6)}`;
  const set = new Set(after.map((t) => `${key(t.middle)}${t.anti}`));
  for (const t of before) if (H.abs(t.middle) < 0.7) assert.ok(set.has(`${key(t.middle)}${t.anti}`));
  // The starting triangle is now the one nearest the centre.
  assert.ok(H.abs(after[0].middle) <= Math.min(...after.filter((t) => !t.anti).map((t) => H.abs(t.middle))) + 1e-12);
});

test('every hyperbolic group\'s orbifold costs add up to more than 2, and its angles to less than 180°', () => {
  assert.equal(H.groups.length, 2 * H.TRIPLES.length);
  for (const g of H.groups) {
    const o = N.orbifold(g.orbifoldSymbols);
    assert.ok(near(o.total, g.cost, 1e-12));
    assert.ok(g.cost > 2, g.label);
    assert.equal(N.verdict(o.total), 'hyperbolic');
    assert.ok(g.angleSum < 180);
    assert.ok(g.area > 0);
    assert.equal(H.byId[g.id], g);
    // The panel links to the flat cousin, which really is a wallpaper group.
    for (const [id] of g.compare) if (id) assert.ok(H.byId[id] || G.byId[id], id);
  }
  // The flat triangle groups cost exactly 2.
  for (const s of ['*632', '*442', '*333']) assert.equal(N.verdict(N.orbifold(s).total), 'plane');
});

test('the motif\'s circle lies inside the fundamental domain, which has the right area', () => {
  for (const g of H.groups) {
    for (const centre of new Set(g.orders)) {
      const tri = H.triangleFor(g, centre);
      const poly = H.domain(g, tri);
      const home = H.incircle(poly);
      assert.ok(home.r > 0.01, `${g.label} centre ${centre}`);
      for (let k = 0; k < 24; k++) {
        const z = [home.x + home.r * 0.99 * Math.cos(k), home.y + home.r * 0.99 * Math.sin(k)];
        const w = g.type === 'star' || z[1] >= 0 ? z : H.conj(z);
        assert.ok(H.insideTriangle(w, tri.A, tri.B, tri.C), `${g.label}`);
      }
      assert.ok(near(tri.area, g.area, 1e-12));
    }
  }
});

test('tile pieces fill the triangle exactly, for one, two or three shapes', () => {
  const tri = H.triangle([5, 2, 4]);
  const g = H.group('star', '245');
  for (const shapes of [1, 2, 3]) {
    for (const junction of [null, H.add(tri.incentre, [0.02, 0.01])]) {
      const { pieces: ps, cuts } = H.pieces(g, tri, shapes, junction);
      assert.equal(cuts.length, shapes === 3 ? 3 : shapes);
      // With three shapes each piece holds exactly one corner of the triangle.
      if (shapes === 3) for (const p of ps) assert.equal(p.corners.filter((z) => tri.corners.some((c) => H.abs(H.sub(c, z)) < 1e-12)).length, 1);
      assert.equal(ps.length, shapes);
      // Sample points of the triangle: each is in exactly one piece.
      const polys = ps.map((p) => p.corners.flatMap((z, k) => H.linePoints(z, p.corners[(k + 1) % p.corners.length], 16)));
      const inside = (poly, z) => {
        let wind = false;
        for (let k = 0; k < poly.length; k++) {
          const p = poly[k], q = poly[(k + 1) % poly.length];
          if ((p[1] > z[1]) !== (q[1] > z[1]) && z[0] < p[0] + ((z[1] - p[1]) * (q[0] - p[0])) / (q[1] - p[1])) wind = !wind;
        }
        return wind;
      };
      let n = 0;
      const grid = [];
      for (let i = 0; i <= 30; i++) for (let j = 0; j <= 30; j++) grid.push([(0.35 * i) / 30, (0.25 * j) / 30]);
      for (const z of grid) {
        if (!H.insideTriangle(z, tri.A, tri.B, tri.C)) continue;
        if (Math.min(...polys.map((poly) => Math.min(...poly.map((p) => H.abs(H.sub(p, z)))))) < 3e-3) continue;
        assert.equal(polys.filter((poly) => inside(poly, z)).length, 1);
        n++;
      }
      assert.ok(n > 20);
    }
  }
});

// The markers (one per triangle, off every line of symmetry) of the tiling
// out to a radius: a map is a symmetry if it carries markers onto markers.
function markersOf(tri, r) {
  const list = H.tiling(tri, { minSize: 0.004, max: 60000 });
  const m = H.marker(tri);
  const all = list.map((t) => H.apply(t.map, m));
  return { inside: all.filter((z) => H.abs(z) < r), keys: new Set(all.map(H.markerKey)), all };
}
const isMarker = (set, z) => {
  // Look for a marker within a tiny distance, allowing for rounding at the edge of a key.
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
    if (set.keys.has(H.markerKey([z[0] + dx * 1e-6, z[1] + dy * 1e-6]))) return true;
  }
  return false;
};
const onLine = (g, z) => (g.line ? Math.abs(-Math.sin(g.angle) * z[0] + Math.cos(g.angle) * z[1]) < 1e-7 : Math.abs(H.abs(H.sub(z, g.k)) - g.r) < 1e-7);

test('the shortest glides of *pqr map their axes to themselves and carry the tiling onto itself, and are not mirrors', () => {
  for (const t of H.TRIPLES) {
    const tri = H.triangle([t[2], t[0], t[1]]);
    const set = markersOf(tri, 0.6);
    const glides = H.glides(tri);
    assert.ok(glides.length > 0, `${t} has glides`);
    for (const g of glides) {
      const c = H.classify(g.map);
      assert.equal(c.kind, 'glide');
      assert.ok(near(c.length, g.length, 1e-7));
      // Its axis goes to itself, each point moved along it by the glide's length.
      for (const s of [-0.6, 0, 0.5]) {
        const p = H.apply(H.inverse(H.straighten(g.axis)), [Math.tanh(s), 0]);
        const q = H.apply(g.map, p);
        assert.ok(onLine(g.axis, p) && onLine(g.axis, q), `${t} axis kept`);
        assert.ok(near(H.distance(p, q), g.length, 1e-6), `${t} moved by its length`);
      }
      // A symmetry of the tiling...
      for (const z of set.inside) assert.ok(isMarker(set, H.apply(g.map, z)), `${t} glide keeps the tiling`);
      // ...but the reflection in its axis is not.
      const r = H.reflectInLine(g.axis);
      assert.ok(set.inside.some((z) => H.abs(H.apply(r, z)) < 0.9 && !isMarker(set, H.apply(r, z))), `${t} axis is not a mirror`);
    }
  }
});

test('the slide (reflections in two mirrors that never meet) carries the tiling onto itself along the line crossing both', () => {
  for (const t of H.TRIPLES) {
    const tri = H.triangle([t[2], t[0], t[1]]);
    const set = markersOf(tri, 0.55);
    const s = H.slide(tri);
    assert.ok(s, `${t} has a slide`);
    const c = H.classify(s.map);
    assert.equal(c.kind, 'slide');
    assert.equal(s.map.anti, false);
    // Both mirrors are sides of the tiling and do not meet.
    for (const m of s.mirrors) {
      const r = H.reflectInLine(m);
      for (const z of set.inside) assert.ok(isMarker(set, H.apply(r, z)), `${t} mirror is a mirror`);
    }
    // The axis crosses each mirror at right angles: reflecting in a mirror keeps the axis.
    for (const m of s.mirrors) {
      const r = H.reflectInLine(m);
      const [e1, e2] = H.ends(s.axis);
      const f1 = H.apply(r, e1), f2 = H.apply(r, e2);
      assert.ok((nearZ(f1, e2, 1e-6) && nearZ(f2, e1, 1e-6)), `${t} axis at right angles`);
    }
    // It is twice the distance between the mirrors, and keeps the tiling.
    const p = H.nearestPoint(s.axis), q = H.apply(s.map, p);
    assert.ok(near(H.distance(p, q), s.length, 1e-6));
    for (const z of set.inside) assert.ok(isMarker(set, H.apply(s.map, z)), `${t} slide keeps the tiling`);
    // It is not a turn or a glide, and moves every point.
    assert.ok(s.length > 0.3);
  }
});

test('each uniform tiling has equal edges and every corner alike, with the polygons its name says', () => {
  let count = 0;
  for (const t of H.TRIPLES) {
    for (const u of H.uniformTilings(t)) {
      count++;
      for (const centre of [...new Set(t)]) {
        const rest = [...t]; rest.splice(rest.indexOf(centre), 1); rest.sort((a, b) => a - b);
        const tri = H.triangle([centre, ...rest]);
        const seed = H.seedPoint(tri, u.seed);
        assert.ok(H.insideTriangle(seed, tri.A, tri.B, tri.C) || [tri.A, tri.B, tri.C].some((v) => H.distance(v, seed) < 1e-9) || [[tri.A, tri.B], [tri.B, tri.C], [tri.C, tri.A]].some(([a, b]) => H.distanceToLine(seed, a, b) < 1e-9), `${u.id} seed in the triangle`);
        // The corners: copies of the seed, each once.
        const list = H.tiling(tri, { minSize: 0.01, max: 20000 });
        const corners = new Map();
        for (const tt of list) { const z = H.apply(tt.map, seed); corners.set(H.markerKey([Math.round(z[0] * 1e4) / 1e4, Math.round(z[1] * 1e4) / 1e4]), z); }
        const pts = [...corners.values()];
        const r0 = Math.min(...pts.map(H.abs));
        const middle = pts.filter((z) => H.abs(z) < Math.max(0.62, r0 + 0.05));
        assert.ok(middle.length > 0, `${u.id} centre ${centre}: no corners near the middle`);
        let edge = null, signature = null;
        for (const v of middle) {
          const d = pts.map((w) => H.distance(v, w)).filter((x) => x > 1e-6);
          const shortest = Math.min(...d);
          if (edge === null) edge = shortest;
          assert.ok(near(shortest, edge, 1e-6), `${u.id} edges equal`);
          // Its neighbours, in order round it, and the angles between them.
          // Seen from v moved to the middle, where angles are true.
          const toMiddle = H.translation([-v[0], -v[1]]);
          const nb = pts.filter((w) => near(H.distance(v, w), edge, 1e-6)).map((w) => { const x = H.apply(toMiddle, w); return Math.atan2(x[1], x[0]); });
          nb.sort((a, b) => a - b);
          const gaps = nb.map((a, k) => ((k + 1 < nb.length ? nb[k + 1] : nb[0] + 2 * Math.PI) - a));
          assert.equal(nb.length, u.faces.length, `${u.id}: ${u.faces.length} edges at every corner`);
          // The angle of a regular n-gon with this side: cosh(ℓ/2) = cos(π/n) / sin(α/2).
          const expected = u.faces.map((n) => 2 * Math.asin(Math.cos(Math.PI / n) / Math.cosh(edge / 2)));
          const cyclic = (a, b) => [a, [...a].reverse()].some((s) => s.some((_, k) => s.every((x, i) => near(x, b[(i + k) % b.length], 1e-5))));
          assert.ok(cyclic(expected, gaps), `${u.id}: angles ${gaps.map((x) => (x * 180 / Math.PI).toFixed(2))} vs ${expected.map((x) => (x * 180 / Math.PI).toFixed(2))}`);
          const sig = gaps.map((x) => x.toFixed(5)).sort().join();
          if (signature === null) signature = sig;
          assert.equal(sig, signature, `${u.id}: every corner alike`);
        }
      }
    }
  }
  assert.equal(count, 38, `${count} uniform tilings`);
});

test('the regular tilings come in dual pairs, and each name and description matches its polygons', () => {
  for (const t of H.TRIPLES.filter((x) => x[0] === 2 && x[1] !== x[2])) {
    const regular = H.uniformTilings(t).filter((u) => u.regular);
    assert.equal(regular.length, 2, `${t}: two regular tilings`);
    const [p, q] = [regular[0].faces[0], regular[0].faces.length];
    assert.deepEqual([regular[1].faces[0], regular[1].faces.length], [q, p], `${t}: dual pair`);
  }
  assert.equal(H.describe([3, 14, 14]), 'a triangle and two 14-gons at every corner');
  assert.equal(H.describe([7, 7, 7]), 'heptagons, three round every corner');
  assert.equal(H.describe([4, 6, 14]), 'a square, a hexagon and a 14-gon at every corner');
  const names = H.uniformTilings([2, 3, 7]).map((u) => u.name);
  for (const n of ['7.7.7', '3.3.3.3.3.3.3', '3.7.3.7', '3.14.14', '6.6.7', '3.4.7.4', '4.6.14']) assert.ok(names.includes(n), n);
});

test('recentring works however far the disc has been slid, and draws the same tiling', () => {
  for (const orders of [[7, 2, 3], [4, 4, 4], [5, 2, 5]]) {
    const tri = H.triangle(orders);
    // Far out: the starting triangle is far too small to draw.
    let view = H.IDENTITY;
    for (let k = 0; k < 12; k++) view = H.compose(H.slideFromTo([0.3, 0.1], [-0.9, 0.2]), view);
    assert.ok(H.abs(H.apply(view, tri.incentre)) > 0.999999);
    const again = H.recentreOn(view, tri);
    // The point in the middle is now in the starting triangle, or one next to it.
    const after = H.tiling(tri, { view: again, minSize: 0.01 });
    assert.ok(after.length > 100);
    assert.ok(after.slice(0, 4).some((t) => H.insideTriangle([0, 0], ...t.corners)), `${orders}: middle covered`);
    assert.equal(again.anti, false);
    // The same picture: compare with a moderate slide, recentred both ways.
    const view2 = H.translation([0.5, -0.35]);
    const a = H.tiling(tri, { view: H.recentreOn(view2, tri), minSize: 0.01 });
    const b = H.tiling(tri, { view: view2, minSize: 0.002, max: 60000 });
    const key = (z) => `${Math.round(z[0] * 1e6)},${Math.round(z[1] * 1e6)}`;
    const set = new Set(b.map((t) => `${key(t.middle)}${t.anti}`));
    for (const t of a) if (H.abs(t.middle) < 0.7) assert.ok(set.has(`${key(t.middle)}${t.anti}`), `${orders}: same tiling`);
  }
});

test('close up, only triangles off the view are left out', () => {
  for (const id of ['237', '245', '334']) {
    const tri = H.triangleFor(H.group('star', id), 0);
    for (const view of [H.IDENTITY, H.translation([0.2, -0.1])]) {
      const all = H.tiling(tri, { view, minSize: 0.02 });
      for (const reach of [0.35, 0.7]) {
        const near = H.tiling(tri, { view, minSize: 0.02, reach });
        const at = (t) => t.middle.map((x) => Math.round(x * 1e6)).join();
        const have = new Set(near.map(at));
        assert.ok(near.length < all.length);
        // Points along each side as well as the corners, as sides bow towards the centre.
        const seen = all.filter((t) => [0, 1, 2].some((k) => {
          const p = tri.corners[k], q = tri.corners[(k + 1) % 3];
          const toP = H.translation([-p[0], -p[1]]);
          const w = H.apply(toP, q);
          return [0, 0.25, 0.5, 0.75, 1].some((s) => H.abs(H.apply(H.compose(t.full, H.inverse(toP)), [w[0] * s, w[1] * s])) < reach);
        }));
        assert.ok(seen.length > 5);
        for (const t of seen) assert.ok(have.has(at(t)), `${id} at ${reach}: a triangle in view is missing`);
      }
    }
  }
});
