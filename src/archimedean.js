// The 11 Archimedean (uniform) tilings: regular polygons, edge to edge, with
// every corner alike. Each repeats, so each has a wallpaper group, and here it
// is made from that group: one or two polygons in a cell (one of each kind the
// group cannot carry onto another) are copied by the group's own operations.
// Nothing else is typed in, so the tiling has the group's symmetry by
// construction; the tests check that the copies really do fit together.
//
// The polygons are first written with edges 1 and the lattice's first vector
// along x, L edges long. The groups' lattices have a = [1, 0], so everything
// is then scaled down by L. The square and hexagonal lattices have the right
// shape already; the elongated triangular tiling needs a centred rectangular
// cell 2 + √3 times as tall as it is wide, so it gets its own version of cmm.
(function (root) {
  'use strict';

  const Groups = root.Groups || (typeof require === 'function' ? require('./groups.js') : null);
  const S2 = Math.SQRT2, S3 = Math.sqrt(3);
  const DEG = Math.PI / 180;

  // A regular n-gon with edge 1 about a centre, its first corner at the angle
  // given (degrees), corners anticlockwise.
  function ngon(n, [cx, cy], angle) {
    const r = 1 / (2 * Math.sin(Math.PI / n));
    return Array.from({ length: n }, (_, k) => {
      const t = angle * DEG + (2 * Math.PI * k) / n;
      return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
    });
  }

  // A regular n-gon on the edge from p to q, to the left of it, corners
  // anticlockwise. For an edge of an anticlockwise polygon, give its corners
  // the other way round to put the new polygon outside.
  function onEdge(n, p, q) {
    const out = [p, q];
    let [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const c = Math.cos(2 * Math.PI / n), s = Math.sin(2 * Math.PI / n);
    while (out.length < n) {
      [dx, dy] = [c * dx - s * dy, s * dx + c * dy];
      const last = out[out.length - 1];
      out.push([last[0] + dx, last[1] + dy]);
    }
    return out;
  }

  const corner = (poly, angle) => {
    // The corner of a polygon nearest the given direction from its centre.
    const n = poly.length;
    const cx = poly.reduce((s, p) => s + p[0], 0) / n, cy = poly.reduce((s, p) => s + p[1], 0) / n;
    let best = null, bestD = Infinity;
    for (const p of poly) {
      let d = Math.abs(Math.atan2(p[1] - cy, p[0] - cx) - angle * DEG) % (2 * Math.PI);
      d = Math.min(d, 2 * Math.PI - d);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  };

  const NAMES = { 3: 'triangle', 4: 'square', 6: 'hexagon', 8: 'octagon', 12: 'dodecagon' };
  const PLURALS = { 3: 'triangles', 4: 'squares', 6: 'hexagons', 8: 'octagons', 12: 'dodecagons' };
  const SNUB_HEX = Math.atan2(S3, 5) / DEG; // 19.1°: how far the snub hexagonal tiling's hexagons are turned

  // config: the polygons round every corner, in order. short: the usual
  // compact name. group: its wallpaper group. L: the lattice's first vector, in
  // edges. b: the second one for a lattice of another shape, in units of a.
  // pieces(): one polygon of each kind, in edge units.
  const TILINGS = [
    {
      id: '3.3.3.3.3.3', short: '3⁶', name: 'triangular tiling', group: 'p6m', L: 1,
      pieces: () => [onEdge(3, [0, 0], [1, 0])],
      look: 'Equilateral triangles, six at every corner.',
    },
    {
      id: '4.4.4.4', short: '4⁴', name: 'square tiling', group: 'p4m', L: 1,
      pieces: () => [ngon(4, [0, 0], 45)],
      look: 'Plain squares, four at every corner: the everyday tiled wall.',
    },
    {
      id: '6.6.6', short: '6³', name: 'hexagonal tiling (honeycomb)', group: 'p6m', L: S3,
      pieces: () => [ngon(6, [0, 0], 30)],
      look: 'Regular hexagons, three at every corner: the honeycomb.',
    },
    {
      id: '3.6.3.6', short: '(3.6)²', name: 'trihexagonal tiling', group: 'p6m', L: 2,
      pieces: () => {
        const hex = ngon(6, [0, 0], 0);
        return [hex, onEdge(3, hex[1], hex[0])];
      },
      look: 'Hexagons and triangles taking turns round every corner; its corners make the kagome lattice of Japanese basket weave.',
    },
    {
      id: '3.4.6.4', short: '3.4.6.4', name: 'rhombitrihexagonal tiling', group: 'p6m', L: 1 + S3,
      pieces: () => {
        const hex = ngon(6, [0, 0], -30);
        const v = corner(hex, 30);
        return [hex, onEdge(4, hex[1], hex[0]), [v, [v[0] + 1, v[1]], [v[0] + 0.5, v[1] + S3 / 2]]];
      },
      look: 'Each hexagon is ringed by squares, with triangles in the gaps between them.',
    },
    {
      id: '3.12.12', short: '3.12²', name: 'truncated hexagonal tiling', group: 'p6m', L: 2 + S3,
      pieces: () => {
        const d = ngon(12, [0, 0], -15);
        return [d, onEdge(3, corner(d, 45), corner(d, 15))];
      },
      look: 'Dodecagons edge to edge, with small triangles in the gaps.',
    },
    {
      id: '4.6.12', short: '4.6.12', name: 'truncated trihexagonal tiling', group: 'p6m', L: 3 + S3,
      pieces: () => {
        const d = ngon(12, [0, 0], -15);
        return [d, onEdge(4, corner(d, 15), corner(d, -15)), onEdge(6, corner(d, 45), corner(d, 15))];
      },
      look: 'Dodecagons kept apart by squares, with hexagons where three of them come close.',
    },
    {
      id: '4.8.8', short: '4.8²', name: 'truncated square tiling', group: 'p4m', L: 1 + S2,
      pieces: () => {
        const o = ngon(8, [0, 0], 22.5);
        return [o, onEdge(4, corner(o, 67.5), corner(o, 22.5))];
      },
      look: 'Octagons with small squares in the gaps: the octagon-and-dot floor of Victorian hallways.',
    },
    {
      id: '3.3.3.4.4', short: '3³.4²', name: 'elongated triangular tiling', group: 'cmm', L: 1, b: [0, 2 + S3],
      pieces: () => {
        const sq = ngon(4, [0, 0], 45);
        return [sq, onEdge(3, [-0.5, 0.5], [0.5, 0.5])];
      },
      look: 'Rows of squares between rows of triangles, each row of squares half a tile along from the last.',
    },
    {
      id: '3.3.4.3.4', short: '3².4.3.4', name: 'snub square tiling', group: 'p4g', L: Math.sqrt(2 + S3), snub: true,
      pieces: () => {
        const sq = ngon(4, [0, 0], 60);
        return [sq, onEdge(3, sq[1], sq[0])];
      },
      look: 'Squares turned this way and that, with pairs of triangles between them: a woven look.',
    },
    {
      id: '3.3.3.3.6', short: '3⁴.6', name: 'snub hexagonal tiling', group: 'p6', L: Math.sqrt(7), snub: true,
      pieces: () => {
        const hex = ngon(6, [0, 0], SNUB_HEX);
        const [v0, v1, v2] = hex;
        // At each hexagon corner four triangles meet: two on the hexagon's
        // edges and two between them, either side of the line out from the centre.
        const far = [2 * v1[0], 2 * v1[1]];
        const next = [v1[0] + v2[0], v1[1] + v2[1]];
        return [hex, onEdge(3, v1, v0), [v1, far, next]];
      },
      look: 'Each hexagon is ringed by triangles, turned a little to one side, so the tiling has no mirror image of itself: its mirror image is a different, left-handed version.',
    },
  ];

  const CORNERS = {
    '3.3.3.3.3.3': 'six triangles',
    '4.4.4.4': 'four squares',
    '6.6.6': 'three hexagons',
    '3.6.3.6': 'triangle, hexagon, triangle, hexagon',
    '3.4.6.4': 'triangle, square, hexagon, square',
    '3.12.12': 'a triangle and two dodecagons',
    '4.6.12': 'a square, a hexagon and a dodecagon',
    '4.8.8': 'a square and two octagons',
    '3.3.3.4.4': 'three triangles, then two squares',
    '3.3.4.3.4': 'two triangles, a square, a triangle, a square',
    '3.3.3.3.6': 'four triangles and a hexagon',
  };
  // Everyday names, for the browser of all 11.
  const COMMON = {
    '3.3.3.3.3.3': 'triangles',
    '4.4.4.4': 'plain squares',
    '6.6.6': 'honeycomb',
    '3.6.3.6': 'kagome, as in basket weave',
    '3.4.6.4': 'hexagons ringed by squares',
    '3.12.12': 'dodecagons and triangles',
    '4.6.12': 'dodecagons, hexagons and squares',
    '4.8.8': 'octagon and dot',
    '3.3.3.4.4': 'rows of squares and triangles',
    '3.3.4.3.4': 'woven squares and triangles',
    '3.3.3.3.6': 'pinwheel hexagons',
  };
  for (const t of TILINGS) {
    t.config = t.id.split('.').map(Number);
    t.corner = CORNERS[t.id];
    t.common = COMMON[t.id];
    t.label = `${t.id} ${t.name}`;
  }
  const byId = Object.fromEntries(TILINGS.map((t) => [t.id, t]));
  const forGroup = (id) => TILINGS.filter((t) => t.group === id);
  // The groups that have an Archimedean tiling, in the order of the 17.
  const GROUPS = Groups.groups.map((g) => g.id).filter((id) => TILINGS.some((t) => t.group === id));

  const centroid = (poly) => [
    poly.reduce((s, p) => s + p[0], 0) / poly.length,
    poly.reduce((s, p) => s + p[1], 0) / poly.length,
  ];
  const signedArea = (poly) => poly.reduce((s, [x, y], k) => {
    const [u, v] = poly[(k + 1) % poly.length];
    return s + x * v - u * y;
  }, 0) / 2;
  const key = ([x, y]) => `${Math.round(x * 1e6)},${Math.round(y * 1e6)}`;

  const cache = new Map();
  // The group the tiling is drawn in, and every polygon whose middle lies in
  // one cell, in the group's units (a = [1, 0]). Each polygon has n (its
  // sides), kind (which of the pieces it is a copy of), facing (which way it
  // points, as a number from 0 counted per n) and middle.
  function cell(id) {
    if (cache.has(id)) return cache.get(id);
    const t = byId[id];
    const group = t.b ? Groups.variant(t.group, t.b) : Groups.byId[t.group];
    const pieces = t.pieces().map((poly) => {
      const scaled = poly.map(([x, y]) => [x / t.L, y / t.L]);
      return signedArea(scaled) < 0 ? scaled.reverse() : scaled;
    });
    const seen = new Map();
    pieces.forEach((piece, kind) => {
      for (const op of group.ops) {
        let poly = piece.map((p) => Groups.apply(op, p));
        // Keep the corners anticlockwise after a reflection.
        if (op.det < 0) poly = poly.reverse();
        const [u, v] = group.toFrac(centroid(poly));
        const [dx, dy] = group.toWorld([-Math.floor(u + 1e-9), -Math.floor(v + 1e-9)]);
        poly = poly.map(([x, y]) => [x + dx, y + dy]);
        const middle = centroid(poly);
        const k = key(middle);
        // op: the move from the piece to this polygon (for textures that turn with it).
        if (!seen.has(k)) seen.set(k, { points: poly, n: poly.length, kind, middle, op: { ...op, e: op.e + dx, f: op.f + dy } });
      }
    });
    const polygons = [...seen.values()];
    // Which way each polygon points: the angle of a corner, up to the polygon's own turns.
    const facings = {};
    for (const p of polygons) {
      const step = 360 / p.n;
      const [cx, cy] = p.middle;
      const angle = Math.atan2(p.points[0][1] - cy, p.points[0][0] - cx) / DEG;
      p.angle = Math.round((((angle % step) + step) % step) * 1000) / 1000 % step;
      (facings[p.n] = facings[p.n] || new Set()).add(p.angle);
    }
    const order = Object.fromEntries(Object.entries(facings).map(([n, set]) => [n, [...set].sort((a, b) => a - b)]));
    for (const p of polygons) p.facing = order[p.n].indexOf(p.angle);
    const sides = [...new Set(polygons.map((p) => p.n))].sort((a, b) => a - b);
    const out = { tiling: t, group, L: t.L, edge: 1 / t.L, polygons, pieces, sides, kinds: pieces.length, facings: order };
    cache.set(id, out);
    return out;
  }

  // Every polygon of the tiling within a distance of the origin, in edge
  // units (edges of length 1), with its kind and facing: for the tests.
  function patch(id, radius) {
    const c = cell(id);
    const g = c.group;
    const L = c.L;
    const reach = radius / L + 2;
    const range = Groups.cellRange(g, { x0: -reach, y0: -reach, x1: reach, y1: reach }, [0, 1, 0, 1]);
    const out = [];
    for (let i = range.i0; i <= range.i1; i++) {
      for (let j = range.j0; j <= range.j1; j++) {
        const [tx, ty] = g.toWorld([i, j]);
        for (const p of c.polygons) {
          const middle = [(p.middle[0] + tx) * L, (p.middle[1] + ty) * L];
          if (Math.hypot(...middle) > radius) continue;
          out.push({ ...p, middle, points: p.points.map(([x, y]) => [(x + tx) * L, (y + ty) * L]) });
        }
      }
    }
    return out;
  }

  // Plain colours by shape, as in the page: blue triangles, orange squares,
  // green hexagons, purple octagons, gold dodecagons.
  const INK = {
    3: { fill: '#2b5590', edge: '#8db8f0' },
    4: { fill: '#8d4a22', edge: '#f2b17e' },
    6: { fill: '#236456', edge: '#8fe0c8' },
    8: { fill: '#4d4389', edge: '#c3b8ff' },
    12: { fill: '#7a6a1c', edge: '#f0e08a' },
  };

  // A small square picture of the tiling, as SVG text: a patch a few tiles
  // across (wider for the tilings with big tiles), coloured by shape.
  function thumbnail(id, { size = 96, ink = INK } = {}) {
    const t = byId[id];
    if (!t) throw new Error(`No Archimedean tiling ${id}`);
    const half = Math.max(2.6, 1.15 * t.L); // half the width shown, in edges
    const k = size / (2 * half);
    const f = (v) => Number(v.toFixed(2));
    const inView = (p) => p.points.some(([x, y]) => Math.abs(x) < half && Math.abs(y) < half);
    const body = patch(id, half * Math.SQRT2 + 2).filter(inView).map((p) => {
      const pts = p.points.map(([x, y]) => `${f(size / 2 + x * k)},${f(size / 2 - y * k)}`).join(' ');
      return `<polygon points="${pts}" fill="${ink[p.n].fill}" stroke="${ink[p.n].edge}"/>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" stroke-width="${f(Math.max(0.6, k * 0.06))}" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  root.Archimedean = { TILINGS, byId, forGroup, GROUPS, cell, patch, thumbnail, INK, NAMES, PLURALS, ngon, onEdge };
  if (typeof module === 'object') module.exports = root.Archimedean;
})(globalThis);
