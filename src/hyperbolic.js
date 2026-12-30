// Hyperbolic patterns, drawn in the Poincaré disc, as in Escher's Circle
// Limit prints.
//
// A kaleidoscope of three mirrors meeting at angles of 180°/p, 180°/q and
// 180°/r makes a triangle; reflecting it in its sides again and again tiles
// the plane with copies of it. The angles of a flat triangle add up to 180°,
// so that only works for 1/p + 1/q + 1/r = 1 (*632, *442 and *333, the
// wallpaper groups p6m, p4m and p3m1). When they add up to less, the
// triangles fit together only in the hyperbolic plane: these are the
// triangle groups *pqr, and their turns alone make the groups pqr.
//
// The hyperbolic plane is drawn here in Poincaré's disc: the whole infinite
// plane squeezed into a disc of radius 1. Angles are true, but lengths shrink
// towards the rim, so equal triangles look smaller there. Straight lines
// (geodesics) are diameters of the disc or arcs of circles that meet its rim
// at right angles. Every symmetry of the disc is a Möbius map,
// z ↦ (az + b)/(cz + d), or one followed by the reflection z ↦ z̄.
//
// Points are complex numbers [x, y]. A map is { a, b, c, d, anti }: it sends
// z to (a w + b)/(c w + d), where w is z, or z̄ when anti is true (a
// reflection or glide, which reverses orientation).
(function (root) {
  'use strict';

  // ---- Complex numbers --------------------------------------------------------

  const add = (u, v) => [u[0] + v[0], u[1] + v[1]];
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1]];
  const mul = (u, v) => [u[0] * v[0] - u[1] * v[1], u[0] * v[1] + u[1] * v[0]];
  const conj = (u) => [u[0], -u[1]];
  const abs2 = (u) => u[0] * u[0] + u[1] * u[1];
  const abs = (u) => Math.hypot(u[0], u[1]);
  const div = (u, v) => { const d = abs2(v); return [(u[0] * v[0] + u[1] * v[1]) / d, (u[1] * v[0] - u[0] * v[1]) / d]; };
  const scale = (u, s) => [u[0] * s, u[1] * s];
  const polar = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
  const ONE = [1, 0], ZERO = [0, 0];

  // ---- Maps of the disc -------------------------------------------------------

  const IDENTITY = { a: ONE, b: ZERO, c: ZERO, d: ONE, anti: false };

  function apply(m, z) {
    const w = m.anti ? conj(z) : z;
    return div(add(mul(m.a, w), m.b), add(mul(m.c, w), m.d));
  }

  // Scale the four numbers so they stay of a sensible size after many
  // compositions (the map itself is unchanged).
  function normalise(m) {
    const det = sub(mul(m.a, m.d), mul(m.b, m.c));
    const s = 1 / Math.sqrt(abs(det));
    return { a: scale(m.a, s), b: scale(m.b, s), c: scale(m.c, s), d: scale(m.d, s), anti: m.anti };
  }

  // f after g: z ↦ f(g(z)). If f conjugates its argument, it conjugates g's
  // numbers as well.
  function compose(f, g) {
    const [a, b, c, d] = f.anti ? [conj(g.a), conj(g.b), conj(g.c), conj(g.d)] : [g.a, g.b, g.c, g.d];
    return normalise({
      a: add(mul(f.a, a), mul(f.b, c)),
      b: add(mul(f.a, b), mul(f.b, d)),
      c: add(mul(f.c, a), mul(f.d, c)),
      d: add(mul(f.c, b), mul(f.d, d)),
      anti: f.anti !== g.anti,
    });
  }

  function inverse(m) {
    // For w = (a z + b)/(c z + d): z = (d w − b)/(−c w + a). With a
    // conjugation, z̄ is that, so z is its conjugate: conjugate the numbers.
    const inv = { a: m.d, b: scale(m.b, -1), c: scale(m.c, -1), d: m.a, anti: m.anti };
    return m.anti ? normalise({ a: conj(inv.a), b: conj(inv.b), c: conj(inv.c), d: conj(inv.d), anti: true }) : normalise(inv);
  }

  // A turn by t about the centre of the disc.
  const rotation = (t) => ({ a: polar(1, t), b: ZERO, c: ZERO, d: ONE, anti: false });
  // The hyperbolic slide (translation) that carries the centre to the point c
  // (|c| < 1) along the diameter through it.
  const translation = (c) => normalise({ a: ONE, b: c, c: conj(c), d: ONE, anti: false });
  // The slide along the line through a and b that carries a to b.
  const slideFromTo = (a, b) => {
    const toCentre = translation(scale(a, -1));
    return compose(inverse(toCentre), compose(translation(apply(toCentre, b)), toCentre));
  };
  // A turn by t about the point c.
  const turnAbout = (c, t) => compose(translation(c), compose(rotation(t), translation(scale(c, -1))));
  // Reflection in the diameter at angle t.
  const reflectLine = (t) => ({ a: polar(1, 2 * t), b: ZERO, c: ZERO, d: ONE, anti: true });
  // Reflection (inversion) in a circle with centre k that meets the rim at
  // right angles, so its radius ρ has |k|² = 1 + ρ²: z ↦ (k z̄ − 1)/(z̄ − k̄).
  const reflectCircle = (k) => normalise({ a: k, b: [-1, 0], c: ONE, d: scale(conj(k), -1), anti: true });

  // The hyperbolic line (geodesic) through two points of the disc: a
  // diameter ({ line: true, angle }) or a circle meeting the rim at right
  // angles ({ k: centre, r: radius }).
  function geodesic(z1, z2) {
    // The centre k satisfies 2 k·z = 1 + |z|² for both points.
    const det = 2 * (z1[0] * z2[1] - z1[1] * z2[0]);
    const scaleOf = Math.max(abs(z1), abs(z2), 1e-300);
    if (Math.abs(det) < 1e-12 * scaleOf * abs(sub(z1, z2))) {
      const z = abs2(z1) > abs2(z2) ? z1 : z2;
      return { line: true, angle: Math.atan2(z[1], z[0]) };
    }
    const r1 = 1 + abs2(z1), r2 = 1 + abs2(z2);
    const k = [(r1 * z2[1] - r2 * z1[1]) / det, (r2 * z1[0] - r1 * z2[0]) / det];
    return { k, r: Math.sqrt(Math.max(0, abs2(k) - 1)) };
  }
  const reflectIn = (z1, z2) => {
    const g = geodesic(z1, z2);
    return g.line ? reflectLine(g.angle) : reflectCircle(g.k);
  };

  // Hyperbolic distance between two points of the disc (curvature −1).
  const distance = (z1, z2) => {
    const s = (2 * abs2(sub(z1, z2))) / ((1 - abs2(z1)) * (1 - abs2(z2)));
    return Math.acosh(1 + s);
  };
  // Distance from z to the line through z1 and z2: slide z1 to the centre and
  // turn z2 onto the real axis; then sinh d = 2|Im w| / (1 − |w|²).
  function distanceToLine(z, z1, z2) {
    const m = translation(scale(z1, -1));
    const w2 = apply(m, z2);
    const w = mul(apply(m, z), polar(1, -Math.atan2(w2[1], w2[0])));
    return Math.asinh((2 * Math.abs(w[1])) / (1 - abs2(w)));
  }
  // The angle at z between the lines to u and to v.
  function angleAt(z, u, v) {
    const m = translation(scale(z, -1));
    const a = apply(m, u), b = apply(m, v);
    let t = Math.abs(Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
    return t > Math.PI ? 2 * Math.PI - t : t;
  }

  // ---- The triangle -----------------------------------------------------------

  // The triangle with corners A, B, C of angles π/a, π/b, π/c, with A at the
  // centre of the disc and B on the positive real axis (so AB lies along a
  // mirror through the centre). The sides follow from the hyperbolic law of
  // cosines for angles: cosh |AB| = (cos γ + cos α cos β)/(sin α sin β).
  function triangle([a, b, c]) {
    const [al, be, ga] = [Math.PI / a, Math.PI / b, Math.PI / c];
    if (1 / a + 1 / b + 1 / c >= 1 - 1e-12) throw new Error(`*${a}${b}${c} is not hyperbolic`);
    const ab = Math.acosh((Math.cos(ga) + Math.cos(al) * Math.cos(be)) / (Math.sin(al) * Math.sin(be)));
    const ac = Math.acosh((Math.cos(be) + Math.cos(al) * Math.cos(ga)) / (Math.sin(al) * Math.sin(ga)));
    // A point at hyperbolic distance d from the centre is tanh(d/2) from it in the disc.
    const A = [0, 0], B = [Math.tanh(ab / 2), 0], C = polar(Math.tanh(ac / 2), al);
    // The mirrors in the sides opposite A, B and C.
    const mirrors = [reflectIn(B, C), reflectIn(A, C), reflectIn(A, B)];
    const incentre = incentreOf(A, B, C, al);
    return { orders: [a, b, c], angles: [al, be, ga], A, B, C, corners: [A, B, C], mirrors, incentre, area: Math.PI - al - be - ga };
  }

  // The point equally far from all three sides, on the bisector of the angle
  // at A (the ray at angle α/2), found by halving the interval.
  function incentreOf(A, B, C, al) {
    const dir = polar(1, al / 2);
    let lo = 0, hi = abs(C);
    // Where the ray meets BC, the distance to BC is 0: shrink hi until inside.
    for (let k = 0; k < 60; k++) {
      const t = (lo + hi) / 2, z = scale(dir, t);
      if (distanceToLine(z, A, B) < distanceToLine(z, B, C) && insideTriangle(z, A, B, C)) lo = t; else hi = t;
    }
    return scale(dir, (lo + hi) / 2);
  }

  // Whether z is inside the triangle ABC with A at the centre and B on the
  // real axis: between the two diameters, and on A's side of the line BC.
  function insideTriangle(z, A, B, C) {
    const t = Math.atan2(z[1], z[0]);
    const tc = Math.atan2(C[1], C[0]);
    if (t < -1e-12 || t > tc + 1e-12 || abs(z) >= 1) return false;
    const g = geodesic(B, C);
    if (g.line) return true;
    return abs2(sub(z, g.k)) > g.r * g.r; // the circle's centre lies beyond BC
  }

  // Points along the line from z1 to z2, for drawing it as a polygon.
  function linePoints(z1, z2, steps = 12, includeEnd = false) {
    const m = translation(scale(z1, -1)), back = inverse(m);
    const w = apply(m, z2);
    const points = [];
    // Along a diameter, hyperbolic steps of equal length.
    const d = Math.atanh(abs(w)) * 2;
    for (let k = 0; k < (includeEnd ? steps + 1 : steps); k++) points.push(apply(back, scale(w, Math.tanh((d * k) / steps / 2) / abs(w))));
    return points;
  }

  // ---- The tiling -------------------------------------------------------------

  // Every triangle of the tiling big enough to see, found breadth first from
  // the starting one by reflecting in its sides. view (a map) is applied after
  // each triangle's own map, for a disc that has been slid or turned; a
  // triangle smaller than minSize (in the disc's units) is kept but not
  // reflected further. Each triangle is { map, corners, size, anti, depth },
  // with map carrying the starting triangle onto it (before view) and corners
  // as drawn (after view). With reach, triangles farther than that from the
  // disc's centre are left out, for a view so close that they are off it (but
  // always as far as the starting one, since the rest are found through it).
  function tiling(tri, { view = IDENTITY, minSize = 0.004, max = 60000, reach = Infinity } = {}) {
    const key = (z) => `${Math.round(z[0] * 1e8)},${Math.round(z[1] * 1e8)}`;
    const seen = new Set();
    const out = [];
    const make = (map, depth) => {
      const full = compose(view, map);
      const corners = tri.corners.map((z) => apply(full, z));
      const middle = apply(full, tri.incentre);
      const size = Math.max(abs(sub(corners[0], corners[1])), abs(sub(corners[1], corners[2])), abs(sub(corners[2], corners[0])));
      return { map, full, corners, middle, size, anti: map.anti, depth };
    };
    const first = make(IDENTITY, 0);
    seen.add(key(first.middle));
    const near = Math.max(reach, abs(first.middle));
    const queue = [first];
    for (let head = 0; head < queue.length; head++) {
      const t = queue[head];
      out.push(t);
      if (t.size < minSize || out.length + queue.length - head > max) continue;
      for (let side = 0; side < 3; side++) {
        const next = make(compose(t.map, tri.mirrors[side]), t.depth + 1);
        const k = key(next.middle);
        if (seen.has(k)) continue;
        seen.add(k);
        if (abs(next.middle) - 1.5 * next.size > near) continue;
        queue.push(next);
      }
    }
    return out;
  }

  // The view map that shows the same picture as `view` with the starting
  // triangle as near the centre as possible: since the pattern is unchanged
  // by every map in its group, view ∘ g draws the same pattern for any g in
  // the group. Only orientation-keeping g are used, so mirror images keep
  // their colour.
  function recentre(view, triangles) {
    let best = null;
    for (const t of triangles) {
      if (t.anti) continue;
      if (!best || abs2(t.middle) < abs2(best.middle)) best = t;
    }
    return best ? compose(view, best.map) : view;
  }

  // The same, however far the view has gone: the point that is drawn in
  // the middle of the disc is folded back into the starting triangle by
  // reflecting it in the triangle's sides, and the reflections, put
  // together, give g. (recentre only looks among triangles already found,
  // which can all be too small to draw after a big slide near the rim.)
  function recentreOn(view, tri) {
    const sides = [[tri.corners[1], tri.corners[2]], [tri.corners[0], tri.corners[2]], [tri.corners[0], tri.corners[1]]];
    const lines = sides.map(([u, v]) => geodesic(u, v));
    // Which side of a line a point is on.
    const sign = (g, z) => (g.line ? Math.sign(Math.cos(g.angle) * z[1] - Math.sin(g.angle) * z[0]) : Math.sign(abs2(sub(z, g.k)) - g.r * g.r));
    const inner = lines.map((g) => sign(g, tri.incentre));
    let z = apply(inverse(view), [0, 0]);
    if (!Number.isFinite(z[0]) || !Number.isFinite(z[1])) return IDENTITY;
    let g = IDENTITY;
    for (let step = 0; step < 1000; step++) {
      const k = lines.findIndex((line, j) => sign(line, z) === -inner[j]);
      if (k < 0) break;
      z = apply(tri.mirrors[k], z);
      g = compose(g, tri.mirrors[k]);
    }
    // Keep orientation, so mirror images keep their colour: an odd number
    // of reflections takes one more, into a neighbour of the middle triangle.
    if (g.anti) g = compose(g, tri.mirrors[0]);
    return normalise(compose(view, g));
  }

  // ---- The groups -------------------------------------------------------------

  // The triangles offered, as the orders of their corners (smallest first).
  const TRIPLES = [[2, 3, 7], [2, 3, 8], [2, 4, 5], [2, 4, 6], [2, 5, 5], [2, 6, 6], [3, 3, 4], [3, 3, 5], [3, 4, 4], [4, 4, 4]];
  // The flat triangle groups, with angles adding up to exactly 180°.
  const FLAT = { '236': ['p6m', 'p6'], '244': ['p4m', 'p4'], '333': ['p3m1', 'p3'] };
  // The nearest flat one: each order no more than the hyperbolic one's.
  const flatBelow = (t) => ['236', '244', '333'].map((s) => [...s].map(Number)).filter((f) => f.every((n, k) => n <= t[k]))
    .sort((x, y) => y.reduce((s, n) => s + n, 0) - x.reduce((s, n) => s + n, 0))[0];

  const degrees = (n) => `${Math.round(1800 / n) / 10}°`;
  const sumDegrees = (t) => Math.round(t.reduce((s, n) => s + 1800 / n, 0)) / 10;
  const list = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0]);

  // The orbifold cost: * costs 1 and a corner of order n after it (n−1)/2n;
  // without the star a centre costs (n−1)/n. The total is over 2 exactly
  // when 1/p + 1/q + 1/r < 1, which is when the angles add up to under 180°.
  const cost = (type, t) => (type === 'star' ? 1 + t.reduce((s, n) => s + (n - 1) / (2 * n), 0) : t.reduce((s, n) => s + (n - 1) / n, 0));

  function build(type, t) {
    const digits = t.join('');
    const star = type === 'star';
    const label = `${star ? '*' : ''}${digits}`;
    const flat = flatBelow(t);
    const flatKey = flat.join('');
    const distinct = [...new Set(t)].sort((x, y) => y - x);
    const angles = t.map(degrees);
    const sum = sumDegrees(t);
    const look = star
      ? `A kaleidoscope: mirrors meet at ${list(angles)}, the angles of each triangle, and every triangle is the mirror image of its neighbours. Those angles add up to ${sum}°, less than the 180° of a flat triangle, so the triangles cannot close up on a flat surface: they fit only in the hyperbolic plane. Here it is squeezed into a disc, where copies look smaller towards the rim, though in the hyperbolic plane they are all the same size.`
      : `Only the turns of *${digits}: ${list(distinct.map((n) => `${n}-fold`))} centres at the corners of the triangles, and no mirrors, so every copy is turned, none reflected, as in Escher's fish and angel prints. Each copy fills two neighbouring triangles. The corners' angles add up to ${sum}°, less than 180°, so it fits only in the hyperbolic plane, squeezed here into a disc.`;
    const compare = [
      [star ? `h-${digits}` : `h-*${digits}`, star ? 'keeps the turns but has no mirrors: each copy is turned, never reflected.' : 'adds mirrors along the sides of every triangle, a kaleidoscope.'],
      [star ? FLAT[flatKey][0] : FLAT[flatKey][1], `is the flat pattern with corners of ${list(flat.map(String))} (${star ? '*' : ''}${[...flat].sort((x, y) => y - x).join('')}): its angles add up to exactly 180°, so it fits on a flat wall.`],
      [null, `A rosette, ${star ? 'D' : 'C'}n, has a single centre and costs less than 2: a pattern about one point.`],
    ];
    const g = {
      id: `h-${label}`, label, hyperbolic: true, type, orders: t, lattice: 'hyperbolic',
      full: label, orbifold: label, orbifoldSymbols: [...(star ? ['*'] : []), ...t.map(String)],
      name: `Hyperbolic ${label}`,
      cost: cost(type, t), angleSum: sum, area: Math.PI * (1 - t.reduce((s, n) => s + 1 / n, 0)),
      look, compare, flat: flatKey,
      mirrored: star,
    };
    return g;
  }

  const groups = [];
  for (const type of ['star', 'rot']) for (const t of TRIPLES) groups.push(build(type, t));
  const byId = Object.fromEntries(groups.map((g) => [g.id, g]));
  // The group of a type ('star' or 'rot') and a triple given as '237'.
  const group = (type, digits) => byId[`h-${type === 'star' ? '*' : ''}${digits}`] || byId[`h-${type === 'star' ? '*' : ''}237`];

  // The triangle for a group with a chosen order at the centre of the disc.
  // The other two follow, smaller first.
  const triangleCache = new Map();
  function triangleFor(g, centre) {
    const t = g.orders;
    const a = t.includes(centre) ? centre : Math.max(...t);
    const rest = [...t];
    rest.splice(rest.indexOf(a), 1);
    rest.sort((x, y) => x - y);
    const key = [a, ...rest].join(',');
    if (!triangleCache.has(key)) triangleCache.set(key, triangle([a, ...rest]));
    return triangleCache.get(key);
  }

  // The fundamental domain, as a polygon (lines drawn as many short steps):
  // the triangle for *pqr; for pqr the triangle and its mirror image across
  // AB, a kite, since no mirror separates them.
  function domain(g, tri) {
    const { A, B, C } = tri;
    if (g.type === 'star') return [...linePoints(A, B), ...linePoints(B, C), ...linePoints(C, A)];
    const D = conj(C);
    return [...linePoints(A, D), ...linePoints(D, B), ...linePoints(B, C), ...linePoints(C, A)];
  }

  // The biggest circle (in the disc's own units) inside a polygon, for
  // placing a motif: its centre and radius.
  function incircle(polygon) {
    const edges = polygon.map((p, k) => [p, polygon[(k + 1) % polygon.length]]);
    const inside = (z) => {
      let wind = false;
      for (const [p, q] of edges) {
        if ((p[1] > z[1]) !== (q[1] > z[1]) && z[0] < p[0] + ((z[1] - p[1]) * (q[0] - p[0])) / (q[1] - p[1])) wind = !wind;
      }
      return wind;
    };
    const clearance = (z) => {
      let best = Infinity;
      for (const [p, q] of edges) {
        const d = sub(q, p), l = abs2(d);
        const s = Math.max(0, Math.min(1, ((z[0] - p[0]) * d[0] + (z[1] - p[1]) * d[1]) / l));
        best = Math.min(best, abs(sub(z, add(p, scale(d, s)))));
      }
      return best;
    };
    const xs = polygon.map((p) => p[0]), ys = polygon.map((p) => p[1]);
    let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    let best = { x: 0, y: 0, r: -1 };
    for (let round = 0; round < 6; round++) {
      const steps = 30;
      for (let i = 0; i <= steps; i++) {
        for (let j = 0; j <= steps; j++) {
          const z = [x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * j) / steps];
          if (!inside(z)) continue;
          const r = clearance(z);
          if (r > best.r) best = { x: z[0], y: z[1], r };
        }
      }
      const w = (x1 - x0) / 6, h = (y1 - y0) / 6;
      [x0, x1, y0, y1] = [best.x - w, best.x + w, best.y - h, best.y + h];
    }
    return best;
  }

  // The tiles, cut from the starting triangle: with three shapes, a piece
  // round each corner, meeting at the point J inside the triangle and at a
  // point on each side; with two, a piece round A and one round B, split by
  // a cut through J to C; with one, the whole triangle, so the tiles are
  // the polygons round the copies of A (the regular tiling {a, c} when the
  // corner B has order 2). Returns { pieces, cuts }: each piece is
  // { corners, index }, with corners joined by hyperbolic lines, and cuts
  // are the tile edges. Every triangle gets its own copy, the mirror images
  // a mirror-image copy, which for pqr the page colours apart, so that no
  // mirror keeps the pattern.
  function pieces(g, tri, shapes, junction) {
    const { A, B, C } = tri;
    const J = junction || tri.incentre;
    const mid = (u, v) => linePoints(u, v, 2)[1];
    const mAB = mid(A, B), mBC = mid(B, C), mCA = mid(C, A);
    // Each piece is round one corner (with two shapes, C is only a corner
    // of both tiles), so the copies of it round that corner make one tile.
    // The sides of the triangle then lie inside tiles (the pieces across
    // them belong to the same tile), so only the cuts are tile edges:
    // with one shape, the side BC; with two, from the middle of AB through J
    // to C; with three, from J to the middle of each side.
    if (shapes === 1) return { pieces: [{ corners: [A, B, C], index: 0 }], cuts: [[B, C]] };
    if (shapes === 2) return { pieces: [{ corners: [A, mAB, J, C], index: 0 }, { corners: [B, C, J, mAB], index: 1 }], cuts: [[mAB, J], [J, C]] };
    return {
      pieces: [{ corners: [A, mAB, J, mCA], index: 0 }, { corners: [B, mBC, J, mAB], index: 1 }, { corners: [C, mCA, J, mBC], index: 2 }],
      cuts: [[mAB, J], [mBC, J], [mCA, J]],
    };
  }

  // ---- Kinds of move ----------------------------------------------------------

  // Where a hyperbolic line meets the rim: its two ends.
  function ends(g) {
    if (g.line) return [polar(1, g.angle), polar(-1, g.angle)];
    const t = Math.atan2(g.k[1], g.k[0]), phi = Math.acos(1 / abs(g.k));
    return [polar(1, t - phi), polar(1, t + phi)];
  }
  // The line with these two ends on the rim.
  function lineBetween(e1, e2) {
    const t1 = Math.atan2(e1[1], e1[0]), t2 = Math.atan2(e2[1], e2[0]);
    let d = Math.abs(t1 - t2);
    if (d > Math.PI) d = 2 * Math.PI - d;
    if (Math.abs(d - Math.PI) < 1e-9) return { line: true, angle: t1 };
    const mid = Math.atan2(e1[1] + e2[1], e1[0] + e2[0]);
    const k = polar(1 / Math.cos(d / 2), mid);
    return { k, r: Math.tan(d / 2) };
  }
  const reflectInLine = (g) => (g.line ? reflectLine(g.angle) : reflectCircle(g.k));
  // The point of a line nearest the centre of the disc.
  const nearestPoint = (g) => (g.line ? [0, 0] : polar(abs(g.k) - g.r, Math.atan2(g.k[1], g.k[0])));

  // What kind of move a map is. A map that keeps orientation is a turn
  // (elliptic), a slide (hyperbolic: it moves points along a line, its axis,
  // by its length) or neither (parabolic, or the identity); one that reverses
  // it is a reflection (doing it twice does nothing) or a glide (a reflection
  // in its axis and a slide along it). Returns { kind, length, axis } with
  // the axis as a line, for slides and glides.
  function classify(m) {
    const twice = m.anti ? compose(m, m) : m;
    const det = sub(mul(twice.a, twice.d), mul(twice.b, twice.c));
    const tr = add(twice.a, twice.d);
    // tr² / det is real for any map of the disc: 4 cosh²(ℓ/2) for a slide of ℓ.
    const q = div(mul(tr, tr), det);
    const t = q[0];
    if (m.anti && Math.abs(t - 4) < 1e-7 && abs(twice.b) < 1e-7 * abs(twice.a) && abs(twice.c) < 1e-7 * abs(twice.a)) return { kind: 'reflection' };
    if (t < 4 - 1e-9) return { kind: 'turn', angle: 2 * Math.acos(Math.sqrt(Math.max(0, t)) / 2) };
    if (t <= 4 + 1e-9) return { kind: m.anti ? 'reflection' : 'identity' };
    const length = 2 * Math.acosh(Math.sqrt(t) / 2);
    // The axis joins the two points of the rim the slide (twice, for a glide) keeps.
    const [a, b, c, d] = [twice.a, twice.b, twice.c, twice.d];
    // c z² + (d − a) z − b = 0
    let e1, e2;
    if (abs(c) < 1e-14 * abs(a)) {
      // c = 0: z ↦ (a z + b)/d keeps ∞ and b/(d − a); in the disc that only
      // happens for the identity-like maps handled above.
      return { kind: m.anti ? 'reflection' : 'identity' };
    }
    const B = sub(d, a), disc = add(mul(B, B), scale(mul(c, b), 4));
    const s = polar(Math.sqrt(abs(disc)), Math.atan2(disc[1], disc[0]) / 2);
    e1 = div(add(scale(B, -1), s), scale(c, 2));
    e2 = div(sub(scale(B, -1), s), scale(c, 2));
    // Put them exactly on the rim.
    e1 = scale(e1, 1 / abs(e1)); e2 = scale(e2, 1 / abs(e2));
    const axis = lineBetween(e1, e2);
    return { kind: m.anti ? 'glide' : 'slide', length: m.anti ? length / 2 : length, axis, ends: [e1, e2] };
  }

  // A marker in a triangle, off its own lines of symmetry, so that only the
  // group's maps carry markers onto markers.
  const marker = (tri) => [0.6 * tri.A[0] + 0.3 * tri.B[0] + 0.1 * tri.C[0], 0.6 * tri.A[1] + 0.3 * tri.B[1] + 0.1 * tri.C[1]];
  const markerKey = (z) => `${Math.round(z[0] * 1e6)},${Math.round(z[1] * 1e6)}`;

  // The map that carries a line onto the real diameter, its nearest point to
  // the centre going to the centre: for showing a slide or glide along it.
  function straighten(axis) {
    const p = nearestPoint(axis);
    const m = translation(scale(p, -1));
    const [e1] = ends(axis);
    const w = apply(m, e1);
    return compose(rotation(-Math.atan2(w[1], w[0])), m);
  }

  // The shortest glides of *pqr whose axes are not mirrors (a reflection
  // followed by a slide along a mirror is drawn as the mirror). Found among
  // the maps of the triangles near the starting one; any other is one of
  // these moved by the group. Returns [{ map, length, axis }], shortest first.
  // A line, by its two ends, the same whichever way round.
  const lineKey = (g) => ends(g).map((e) => markerKey([Math.round(e[0] * 1e5) / 1e5, Math.round(e[1] * 1e5) / 1e5])).sort().join('|');
  // The mirrors of *pqr (the sides of the triangles) that pass near the
  // middle of the disc, by key.
  const mirrorCache = new Map();
  function mirrorLines(tri) {
    const key = tri.orders.join();
    if (mirrorCache.has(key)) return mirrorCache.get(key);
    const lines = new Map();
    for (const t of tiling(tri, { minSize: 0.01, max: 20000 })) {
      for (const [u, v] of [[t.corners[0], t.corners[1]], [t.corners[1], t.corners[2]], [t.corners[2], t.corners[0]]]) {
        const g = geodesic(u, v);
        if (abs(nearestPoint(g)) > 0.9) continue;
        const k = lineKey(g);
        if (!lines.has(k)) lines.set(k, g);
      }
    }
    mirrorCache.set(key, lines);
    return lines;
  }

  const glideCache = new Map();
  function glides(tri) {
    const key = tri.orders.join();
    if (glideCache.has(key)) return glideCache.get(key);
    const list = tiling(tri, { minSize: 0.03, max: 4000 });
    const mirrors = mirrorLines(tri);
    const found = [];
    for (const t of list) {
      if (!t.anti || t.depth > 14) continue;
      const c = classify(t.map);
      if (c.kind !== 'glide' || abs(nearestPoint(c.axis)) > 0.7) continue;
      // Not along a mirror: the reflection in the axis is not in the group.
      if (mirrors.has(lineKey(c.axis))) continue;
      found.push({ map: t.map, length: c.length, axis: c.axis, ends: c.ends });
    }
    found.sort((x, y) => x.length - y.length || abs(nearestPoint(x.axis)) - abs(nearestPoint(y.axis)));
    const shortest = found.length ? found.filter((f) => f.length < found[0].length + 1e-7) : [];
    glideCache.set(key, shortest);
    return shortest;
  }

  // The part of a line inside a triangle, as its two ends, or null.
  function clip(axis, [A, B, C]) {
    const back = inverse(straighten(axis));
    const at = (x) => apply(back, [x, 0]);
    const inside = (x) => insideTriangle(at(x), A, B, C);
    const steps = 4000;
    let first = null, last = null;
    for (let k = 1; k < steps; k++) {
      const x = -1 + (2 * k) / steps;
      if (inside(x)) { if (first === null) first = k; last = k; }
    }
    if (first === null) return null;
    const edge = (inX, outX) => { for (let k = 0; k < 50; k++) { const m = (inX + outX) / 2; if (inside(m)) inX = m; else outX = m; } return (inX + outX) / 2; };
    const x0 = edge(-1 + (2 * first) / steps, -1 + (2 * (first - 1)) / steps);
    const x1 = edge(-1 + (2 * last) / steps, -1 + (2 * (last + 1)) / steps);
    return x1 - x0 > 1e-6 ? [at(x0), at(x1)] : null;
  }
  // The pieces of the shortest glide axes inside the starting triangle:
  // copied into every triangle, they draw every such axis.
  const segmentCache = new Map();
  function glideSegments(tri) {
    const key = tri.orders.join();
    if (segmentCache.has(key)) return segmentCache.get(key);
    const seen = new Set(), out = [];
    for (const g of glides(tri)) {
      const k = lineKey(g.axis);
      if (seen.has(k)) continue;
      seen.add(k);
      const piece = clip(g.axis, tri.corners);
      if (piece) out.push(piece);
    }
    segmentCache.set(key, out);
    return out;
  }

  // A slide that is the product of reflections in two mirrors that never
  // meet: it moves the plane along the line crossing both at right angles,
  // by twice the distance between them. The shortest such slide among the
  // mirrors near the centre, its axis as near the centre as possible.
  // Returns { map, length, axis, mirrors: [line, line] }. (It keeps
  // orientation, so it is in pqr too.)
  const slideCache = new Map();
  function slide(tri) {
    const key = tri.orders.join();
    if (slideCache.has(key)) return slideCache.get(key);
    const all = [...mirrorLines(tri).values()].filter((g) => abs(nearestPoint(g)) < 0.75);
    let best = null;
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const map = compose(reflectInLine(all[i]), reflectInLine(all[j]));
        const c = classify(map);
        if (c.kind !== 'slide') continue;
        const near = abs(nearestPoint(c.axis));
        if (!best || c.length < best.length - 1e-7 || (c.length < best.length + 1e-7 && near < best.near)) {
          best = { map, length: c.length, axis: c.axis, ends: c.ends, mirrors: [all[i], all[j]], near };
        }
      }
    }
    slideCache.set(key, best);
    return best;
  }

  // ---- Uniform tilings ----------------------------------------------------------

  // Wythoff's construction: put a seed point in the triangle and copy it by
  // the group; the copies are the corners of a tiling by regular polygons,
  // with every corner alike. Each corner V of the triangle gets a polygon
  // round it, made of the copies of the seed under the turns and mirrors at
  // V: n_V sides if the seed is on one of V's mirrors, 2n_V if on neither,
  // none if the seed is V itself. For equal sides the seed must be equally
  // far from every mirror it is not on: at a corner, on a side where the
  // bisector of the opposite corner meets it, or at the incentre.

  // The seed: { type: 'v' (at the corner of order n), 'e' (on the side
  // opposite the corner of order n) or 'i' (the incentre), n }.
  // With two corners of order n (an isosceles triangle), a seed at a corner
  // goes at the later one, and one on a side opposite the earlier one, so
  // that the corner in the middle of the disc gets a polygon.
  function cornerOf(tri, n, last) {
    const k = last ? tri.orders.lastIndexOf(n) : tri.orders.indexOf(n);
    return [k, (k + 1) % 3, (k + 2) % 3].map((j) => tri.corners[j]);
  }
  function seedPoint(tri, seed) {
    if (seed.type === 'i') return tri.incentre;
    if (seed.type === 'v') return cornerOf(tri, seed.n, true)[0];
    const [V, U, W] = cornerOf(tri, seed.n);
    // On UW, equally far from VU and VW.
    let lo = 0, hi = 1;
    const pts = (s) => {
      const m = translation(scale(U, -1)), back = inverse(m);
      const w = apply(m, W);
      const d = 2 * Math.atanh(abs(w));
      return apply(back, scale(w, Math.tanh((d * s) / 2) / abs(w)));
    };
    for (let k = 0; k < 60; k++) {
      const s = (lo + hi) / 2, z = pts(s);
      if (distanceToLine(z, V, U) < distanceToLine(z, V, W)) lo = s; else hi = s;
    }
    return pts((lo + hi) / 2);
  }

  // The polygons round the seed, in order round it, as numbers of sides
  // (polygons of two sides, which are just edges, are left out).
  function arrangement([a, b, c], seed) {
    const others = (n) => { const t = [a, b, c]; t.splice(t.indexOf(n), 1); return t; };
    let faces;
    if (seed.type === 'i') faces = [2 * a, 2 * b, 2 * c];
    else if (seed.type === 'v') {
      const [y, z] = others(seed.n);
      faces = [];
      for (let k = 0; k < seed.n; k++) faces.push(y, z);
    } else {
      const [y, z] = others(seed.n);
      faces = [y, 2 * seed.n, z, 2 * seed.n];
    }
    return faces.filter((f) => f >= 3);
  }
  // The usual way to write it: the smallest of its turns and reflections.
  function canonical(faces) {
    const n = faces.length;
    const less = (x, y) => { for (let i = 0; i < n; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
    let best = faces;
    for (const seq of [faces, [...faces].reverse()]) {
      for (let k = 0; k < n; k++) {
        const r = [...seq.slice(k), ...seq.slice(0, k)];
        if (less(r, best)) best = r;
      }
    }
    return best;
  }
  const POLYGON = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 10: 'decagon', 12: 'dodecagon' };
  const polygonName = (n, plural) => `${POLYGON[n] || `${n}-gon`}${plural ? 's' : ''}`;
  const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

  // An everyday description: "heptagons, three round every corner", "a
  // triangle and two 14-gons at every corner".
  function describe(faces) {
    const kinds = [...new Set(faces)];
    if (kinds.length === 1) return `${polygonName(faces[0], true)}, ${NUMBER[faces.length] || faces.length} round every corner`;
    const parts = kinds.sort((x, y) => x - y).map((n) => {
      const k = faces.filter((f) => f === n).length;
      return k === 1 ? `${/^[aeiou]/.test(polygonName(n)) || n === 11 || n === 18 ? 'an' : 'a'} ${polygonName(n)}` : `${NUMBER[k] || k} ${polygonName(n, true)}`;
    });
    return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)} at every corner`;
  }

  // The uniform tilings of a triangle whose full symmetry is that
  // triangle's group *pqr. In a triangle with two equal corners, a seed
  // on its line of symmetry gives a tiling with more symmetry than that
  // (the triangle cut in half makes it), so those are left out.
  const uniformCache = new Map();
  function uniformTilings(t) {
    const key = t.join('');
    if (uniformCache.has(key)) return uniformCache.get(key);
    const [a, b, c] = t;
    const iso = a === b || b === c || a === c;
    const apex = iso ? (a === b ? c : b === c ? a : b) : null;
    const seeds = [];
    const two = t.includes(2) && t.filter((n) => n === 2).length === 1;
    const distinct = [...new Set(t)].sort((x, y) => y - x);
    for (const n of distinct) seeds.push({ type: 'v', n });
    for (const n of distinct) seeds.push({ type: 'e', n });
    seeds.push({ type: 'i' });
    const out = [];
    const seen = new Set();
    for (const seed of seeds) {
      // Seeds on the line of symmetry of an isosceles triangle (or of any line
      // of symmetry of an equilateral one) are left out.
      if (iso) {
        if (a === b && b === c) continue;
        if (seed.type === 'i' || seed.n === apex) continue;
      }
      const faces = canonical(arrangement(t, seed));
      const name = faces.join('.');
      if (seen.has(name)) continue;
      seen.add(name);
      let kind = '', short = '';
      const regular = new Set(faces).size === 1;
      if (regular) short = `{${faces[0]},${faces.length}}`;
      if (two) {
        const [x, y] = t.filter((n) => n !== 2).sort((p, q) => q - p);
        const pair = (u, v) => `{${u},${v}}`;
        if (seed.type === 'v' && seed.n === 2) kind = `rectified ${pair(x, y)}`;
        else if (seed.type === 'v') kind = 'regular';
        else if (seed.type === 'e' && seed.n === 2) kind = `cantellated ${pair(x, y)}`;
        else if (seed.type === 'e') { const u = seed.n, v = u === x ? y : x; kind = `truncated ${pair(u, v)}`; }
        else kind = `omnitruncated ${pair(x, y)}`;
      } else kind = seed.type === 'v' ? 'seed at a corner' : seed.type === 'e' ? 'seed on a side' : 'seed at the incentre';
      out.push({ id: `${key}:${seed.type}${seed.n || ''}`, triple: key, seed, faces, name, short, regular, kind, everyday: describe(faces) });
    }
    uniformCache.set(key, out);
    return out;
  }
  const uniformById = (id) => uniformTilings(id.split(':')[0].split('').map(Number)).find((u) => u.id === id);

  // The foot of the perpendicular from z to the line through u and v.
  function foot(z, u, v) {
    const r = apply(reflectIn(u, v), z);
    if (abs(sub(r, z)) < 1e-12) return z;
    return linePoints(z, r, 2)[1];
  }

  // The pieces of a uniform tiling in the starting triangle: as for the
  // tiles, a piece round each corner, meeting at the seed, but cut from the
  // seed straight to the nearest point of each side (where the edge to the
  // seed's mirror image crosses it). Cuts of no length are left out.
  // Each piece also says how many sides its polygon has: none when the
  // seed is its corner, n (its corner's order) when the seed is on one of
  // its corner's mirrors, 2n when it is on neither.
  function uniformPieces(tri, seed) {
    const { A, B, C } = tri;
    const P = seedPoint(tri, seed);
    const fAB = foot(P, A, B), fBC = foot(P, B, C), fCA = foot(P, C, A);
    const on = (u, v) => distanceToLine(P, u, v) < 1e-9;
    const sides = (k, V, s1, s2) => (distance(P, V) < 1e-9 ? 0 : on(...s1) || on(...s2) ? tri.orders[k] : 2 * tri.orders[k]);
    const pieces = [
      { corners: [A, fAB, P, fCA], index: 0, sides: sides(0, A, [A, B], [C, A]) },
      { corners: [B, fBC, P, fAB], index: 1, sides: sides(1, B, [A, B], [B, C]) },
      { corners: [C, fCA, P, fBC], index: 2, sides: sides(2, C, [B, C], [C, A]) },
    ];
    const cuts = [[P, fAB], [P, fBC], [P, fCA]].filter(([u, v]) => abs(sub(u, v)) > 1e-9);
    return { pieces, cuts, seed: P };
  }

  // Which corner to put in the middle of the disc to show a uniform
  // tiling: the one with the biggest polygon round it.
  function uniformCentre(u) {
    const t = u.triple.split('').map(Number);
    let best = null;
    for (const n of [...new Set(t)]) {
      const rest = [...t]; rest.splice(rest.indexOf(n), 1); rest.sort((a, b) => a - b);
      const tri = triangle([n, ...rest]);
      const sides = uniformPieces(tri, u.seed).pieces[0].sides;
      if (!best || sides > best.sides) best = { n, sides };
    }
    return best.n;
  }

  root.Hyperbolic = {
    uniformCentre,
    ends, lineBetween, lineKey, mirrorLines, clip, glideSegments, reflectInLine, nearestPoint, classify, straighten, glides, slide, marker, markerKey,
    seedPoint, arrangement, canonical, describe, uniformTilings, uniformById, foot, uniformPieces,
    add, sub, mul, div, conj, abs, abs2, polar,
    IDENTITY, apply, compose, inverse, normalise, rotation, translation, slideFromTo, turnAbout, reflectLine, reflectCircle, reflectIn,
    geodesic, distance, distanceToLine, angleAt, triangle, insideTriangle, linePoints, tiling, recentre, recentreOn,
    TRIPLES, FLAT, groups, byId, group, cost, triangleFor, domain, incircle, pieces,
  };
  if (typeof module === 'object') module.exports = root.Hyperbolic;
})(globalThis);
