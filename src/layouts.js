// Real tile layouts: the named patterns tilers lay with tiles you can buy
// (stack bond, subway, herringbone, basketweave, hopscotch, Versailles and the
// rest), as opposed to the app's mathematical tile cells.
//
// Each layout is written plainly, in tile units (a tile's short side is 1):
// a few tiles in one repeat, and the two steps that repeat them. Nothing about
// symmetry is typed in. Instead the symmetry is found: every move that carries
// one tile onto another tile of the same shape is tried on the whole layout,
// and the moves that fit are its symmetries. From those come its wallpaper
// group (and the group of each way of colouring it, which can be smaller), and
// where that group's own mirrors, glides and centres lie, so the layout can be
// drawn in the app's version of the group with every overlay in place.
(function (root) {
  'use strict';

  const Groups = root.Groups || (typeof require === 'function' ? require('./groups.js') : null);
  const DEG = Math.PI / 180;
  const S3 = Math.sqrt(3);
  const EPS = 1e-6;

  // ---- Moves of the plane (as in groups.js: x' = a x + b y + e, y' = c x + d y + f)

  const apply = (m, [x, y]) => [m.a * x + m.b * y + m.e, m.c * x + m.d * y + m.f];
  const compose = (p, q) => ({ // p after q
    a: p.a * q.a + p.b * q.c, b: p.a * q.b + p.b * q.d,
    c: p.c * q.a + p.d * q.c, d: p.c * q.b + p.d * q.d,
    e: p.a * q.e + p.b * q.f + p.e, f: p.c * q.e + p.d * q.f + p.f,
  });
  function inverse(m) {
    const det = m.a * m.d - m.b * m.c;
    const a = m.d / det, b = -m.b / det, c = -m.c / det, d = m.a / det;
    return { a, b, c, d, e: -(a * m.e + b * m.f), f: -(c * m.e + d * m.f) };
  }
  // Turn by t degrees, after a flip (y to -y) if asked, then move to `at`.
  function placement(turn, flip, at) {
    const c = Math.cos(turn * DEG), s = Math.sin(turn * DEG), k = flip ? -1 : 1;
    return { a: c, b: -s * k, c: s, d: c * k, e: at[0], f: at[1] };
  }
  const det = (m) => m.a * m.d - m.b * m.c;

  // ---- Pieces: tile shapes centred on the origin, corners anticlockwise ------

  const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const area = (poly) => poly.reduce((s, [x, y], k) => {
    const [u, v] = poly[(k + 1) % poly.length];
    return s + x * v - u * y;
  }, 0) / 2;
  const mean = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

  // A circular arc from angle t0 to t1 (radians) about c, radius r, in `steps`
  // equal steps, without its last point.
  function arc(c, r, t0, t1, steps) {
    return Array.from({ length: steps }, (_, k) => {
      const t = t0 + ((t1 - t0) * k) / steps;
      return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)];
    });
  }

  // An edge from p to q bent into an S (a half turn about its middle keeps
  // it), by `amount` of its length, without its last point.
  function sEdge(p, q, amount, steps) {
    const dx = q[0] - p[0], dy = q[1] - p[1];
    return Array.from({ length: steps }, (_, k) => {
      const s = k / steps;
      const o = amount * Math.sin(2 * Math.PI * s);
      return [p[0] + s * dx - o * dy, p[1] + s * dy + o * dx];
    });
  }

  // ---- The layouts ----------------------------------------------------------
  //
  // build(n) gives, in tile units: cell, the two steps that repeat the layout
  // (they must be its smallest repeat); pieces, the shapes; tiles, each
  // { kind, at, turn, flip } placing a piece. n is the tile proportion 1:n
  // where the layout has a choice (ratios), and checker says how many colours
  // "Alternating" uses (for the layouts with one tile per repeat).

  const tile = (kind, x, y, turn = 0, flip = false) => ({ kind, at: [x, y], turn, flip });

  // Herringbone, with its bricks square to the axes: each brick's end
  // against the next one's side, w wide and l long.
  function herringbone(l, w, split = 1) {
    // One horizontal and one vertical unit per repeat; a unit is `split`
    // bricks side by side (two for double herringbone).
    const tiles = [];
    const bw = w / split;
    for (let k = 0; k < split; k++) {
      tiles.push(tile(0, l / 2, bw * (k + 0.5)));
      tiles.push(tile(0, l + bw * (k + 0.5), w - l / 2, 90));
    }
    return { cell: [[w, w], [2 * l, 0]], pieces: [rect(l, bw)], tiles };
  }

  const LAYOUTS = [
    {
      id: 'stack', name: 'Stack bond', common: 'grid', ratios: [1, 2, 3, 4], ratio: 1, checker: 2,
      look: 'Tiles in straight rows and columns, the joints lining up both ways: the plain grid.',
      build: (n) => ({ cell: [[n, 0], [0, 1]], pieces: [rect(n, 1)], tiles: [tile(0, n / 2, 0.5)] }),
    },
    {
      id: 'vstack', name: 'Vertical stack', common: 'tall grid', ratios: [2, 3, 4], ratio: 3, checker: 2,
      look: 'Long tiles standing upright in straight columns, the joints lining up both ways.',
      build: (n) => ({ cell: [[1, 0], [0, n]], pieces: [rect(n, 1)], tiles: [tile(0, 0.5, n / 2, 90)] }),
    },
    {
      id: 'run', name: 'Running bond', common: 'subway, brick', ratios: [1, 2, 3, 4], ratio: 2, checker: 3,
      look: 'Rows of tiles, each row half a tile along from the last, like brickwork: the subway tile wall.',
      build: (n) => ({ cell: [[n, 0], [n / 2, 1]], pieces: [rect(n, 1)], tiles: [tile(0, n / 2, 0.5)] }),
    },
    {
      id: 'third', name: 'Third offset', common: 'one-third running bond', ratios: [2, 3, 4], ratio: 3, checker: 3,
      look: 'Rows of tiles, each row a third of a tile along from the last, always the same way, so the joints climb in steps. Often used for long tiles, which bow slightly and would rock at a half offset.',
      build: (n) => ({ cell: [[n, 0], [n / 3, 1]], pieces: [rect(n, 1)], tiles: [tile(0, n / 2, 0.5)] }),
    },
    {
      id: 'hb', name: 'Herringbone', common: 'herringbone at 45°', ratios: [2, 3, 4], ratio: 2,
      look: 'Rectangles at right angles, each one\'s end against the next one\'s side, so the rows zigzag across the wall. The tiles lie at 45° to the walls.',
      build: (n) => turned(herringbone(n, 1), 45),
    },
    {
      id: 'hb90', name: 'Straight herringbone', common: 'herringbone at 90°', ratios: [2, 3, 4], ratio: 2,
      look: 'Herringbone with the tiles square to the walls, so the zigzag runs diagonally.',
      build: (n) => herringbone(n, 1),
    },
    {
      id: 'dhb', name: 'Double herringbone', common: 'pairs in herringbone', ratios: [4], ratio: 4,
      look: 'Herringbone laid with pairs of long tiles side by side, each pair acting as one wide tile.',
      build: (n) => turned(herringbone(n, 2, 2), 45),
    },
    {
      id: 'chev', name: 'Chevron', common: 'arrows', ratios: [2, 3, 4], ratio: 3,
      look: 'Tiles with their ends cut at 45°, laid in columns that slant opposite ways, so the ends meet in a line of Vs.',
      build: (n) => {
        // Parallelograms 1 wide (between the long sides) and n long along
        // their middle line, with upright ends.
        // The piece lies along x, its ends cut at 45°; turned 45° one way or
        // (flipped) the other, its ends stand upright.
        const c = n / Math.SQRT2, h = Math.SQRT2;
        const piece = [[-n / 2 - 0.5, -0.5], [n / 2 - 0.5, -0.5], [n / 2 + 0.5, 0.5], [-n / 2 + 0.5, 0.5]];
        return { cell: [[2 * c, 0], [0, h]], pieces: [piece], tiles: [tile(0, c / 2, h / 2 + c / 2, 45), tile(0, 1.5 * c, h / 2 + c / 2, -45, true)] };
      },
    },
    {
      id: 'bw', name: 'Basketweave', common: 'woven blocks', ratios: [2, 3, 4], ratio: 2,
      look: 'Square blocks of tiles side by side (two of 1:2, three of 1:3), the blocks lying across and along in turn, like a woven basket.',
      build: (n) => {
        const tiles = [];
        for (let k = 0; k < n; k++) {
          tiles.push(tile(0, n / 2, k + 0.5));
          tiles.push(tile(0, n + k + 0.5, n / 2, 90));
        }
        return { cell: [[n, n], [n, -n]], pieces: [rect(n, 1)], tiles };
      },
    },
    {
      id: 'bwdot', name: 'Basketweave with dots', common: 'woven, with small squares', ratios: [2, 3, 4], ratio: 2,
      look: 'Single tiles across and along in turn, each one\'s end against the middle of the next, with a small square filling the gap where four meet.',
      build: (n) => {
        const s = (n + 1) / 2, d = (n - 1) / 2;
        return {
          cell: [[s, s], [s, -s]],
          pieces: [rect(n, 1), rect(d, d)],
          tiles: [tile(0, 0, 0), tile(0, s, 0, 90), tile(1, s / 2, s / 2), tile(1, s / 2, -s / 2)],
        };
      },
    },
    {
      id: 'hop', name: 'Hopscotch', common: 'pinwheel, big and small squares', ratios: [2, 3, 4], ratio: 2,
      look: 'Big squares with small squares tucked in at their corners, each row of big squares stepped along by a small one. The proportion is the small square\'s side to the big one\'s.',
      build: (n) => ({
        cell: [[n, 1], [-1, n]],
        pieces: [rect(n, n), rect(1, 1)],
        tiles: [tile(0, n / 2, n / 2), tile(1, n - 0.5, n + 0.5)],
      }),
    },
    {
      id: 'wind', name: 'Windmill', common: 'four round a square', ratios: [2, 3, 4], ratio: 2,
      look: 'Four rectangles round a small square, like the sails of a windmill, the blocks they make laid in a grid.',
      build: (n) => {
        // Block n + 1 wide; the square in the middle is n - 1 wide.
        const b = n + 1, m = b / 2, o = (n - 1) / 2 + 0.5;
        return {
          cell: [[b, 0], [0, b]],
          pieces: [rect(n, 1), rect(n - 1, n - 1)],
          tiles: [
            tile(0, m - 0.5, m - o, 0), tile(0, m + o, m - 0.5, 90),
            tile(0, m + 0.5, m + o, 180), tile(0, m - o, m + 0.5, 270), tile(1, m, m),
          ],
        };
      },
    },
    {
      id: 'fr', name: 'Versailles', common: 'French pattern, four sizes', ratios: [], ratio: 1,
      look: 'Four sizes of tile, a big rectangle, a big square, a small rectangle and a small square (in the proportions 3×2, 2×2, 2×1 and 1×1), fitted together so no joint runs far.',
      build: () => ({
        cell: [[5, 1], [3, -2]],
        pieces: [rect(3, 2), rect(2, 2), rect(2, 1), rect(1, 1)],
        tiles: [tile(0, 1.5, 1), tile(1, 4, 1), tile(2, 6, 0.5), tile(3, 7.5, 0.5)],
      }),
    },
    {
      id: 'hex', name: 'Hexagon', common: 'honeycomb', ratios: [], ratio: 1, checker: 3,
      look: 'Regular hexagons, three at every corner: the honeycomb.',
      build: () => {
        const r = 1 / S3; // 1 across the flats
        const piece = Array.from({ length: 6 }, (_, k) => [r * Math.cos(k * 60 * DEG), r * Math.sin(k * 60 * DEG)]);
        return { cell: [[1.5 * r, 0.5], [0, 1]], pieces: [piece], tiles: [tile(0, 0, 0)] };
      },
    },
    {
      id: 'lhex', name: 'Long hexagon', common: 'elongated hexagon, picket', ratios: [2, 3, 4], ratio: 3, checker: 3,
      look: 'Hexagons drawn out into long pointed tiles, each fitting into the notch between two in the next row.',
      build: (n) => {
        // 1 wide, n from point to point, the points shaped like a regular hexagon's.
        const t = 0.5 / S3, p0 = [n / 2, 0], p1 = [n / 2 - t, 0.5], p2 = [-n / 2 + t, 0.5];
        const piece = [p0, p1, p2, [-n / 2, 0], [-p1[0], -0.5], [-p2[0], -0.5]];
        return { cell: [[p0[0] + p1[0], p1[1]], [p1[0] + p2[0], 1]], pieces: [piece], tiles: [tile(0, 0, 0)] };
      },
    },
    {
      id: 'fish', name: 'Fish scale', common: 'fan, scallop', ratios: [], ratio: 1, checker: 3,
      look: 'Round-bottomed tiles with a point on top, each row sitting in the dips of the row below, like the scales of a fish.',
      build: () => {
        // A semicircle (radius 1) below, two quarter circles above meeting in
        // a point. (Written with y up, then turned over: the page draws y down.)
        const K = 24;
        const piece = [
          ...arc([0, 0], 1, Math.PI, 2 * Math.PI, K),
          ...arc([1, 1], 1, 1.5 * Math.PI, Math.PI, K / 2),
          ...arc([-1, 1], 1, 0, -0.5 * Math.PI, K / 2),
        ].map(([x, y]) => [x, -y]);
        return { cell: [[2, 0], [1, -1]], pieces: [piece], tiles: [tile(0, 0, 0)] };
      },
    },
    {
      id: 'arab', name: 'Arabesque', common: 'lantern, ogee', ratios: [], ratio: 1, checker: 3,
      look: 'Tall tiles with S-curved shoulders, rising to an onion-dome point at top and bottom: the Moroccan lantern tile.',
      build: () => {
        // A tall hexagon whose four slanting edges are bent into S-curves.
        const p = [[0, 1], [-0.5, 0.35], [-0.5, -0.35], [0, -1], [0.5, -0.35], [0.5, 0.35]];
        const K = 16, A = 0.1;
        const piece = [
          ...sEdge(p[0], p[1], A, K), p[1], ...sEdge(p[2], p[3], -A, K),
          ...sEdge(p[3], p[4], A, K), p[4], ...sEdge(p[5], p[0], -A, K),
        ];
        // sEdge leaves out its last point; the straight sides come out by themselves.
        return { cell: [[1, 0], [0.5, 1.35]], pieces: [piece], tiles: [tile(0, 0, 0)] };
      },
    },
  ];

  // A layout turned as a whole by some degrees.
  function turned(spec, degrees) {
    const m = placement(degrees, false, [0, 0]);
    return {
      ...spec,
      cell: spec.cell.map((v) => apply(m, v)),
      tiles: spec.tiles.map((t) => ({ ...t, at: apply(m, t.at), turn: t.turn + degrees })),
    };
  }

  const byId = Object.fromEntries(LAYOUTS.map((l) => [l.id, l]));
  const ratioFor = (l, n) => (l.ratios.length ? (l.ratios.includes(n) ? n : l.ratio) : 1);

  // ---- The layout as tiles ----------------------------------------------------

  const key = ([x, y]) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)}`;
  const signature = (pts) => pts.map(key).sort().join(';');
  // The shape as it lies, up to where it is: which way the tile lies.
  const lie = (pts) => { const c = mean(pts); return signature(pts.map(([x, y]) => [x - c[0], y - c[1]])); };

  // Everything about one layout at one proportion that does not change:
  // its tiles over a patch, indexed, and the moves that fit it.
  const made = new Map();
  function layout(id, n) {
    const l = byId[id];
    if (!l) throw new Error(`No layout ${id}`);
    n = ratioFor(l, n);
    const k0 = `${id}:${n}`;
    if (made.has(k0)) return made.get(k0);
    const spec = l.build(n);
    const [T1, T2] = spec.cell;
    const cellArea = Math.abs(T1[0] * T2[1] - T1[1] * T2[0]);
    const pieces = spec.pieces.map((p) => (area(p) < 0 ? [...p].reverse() : p));
    const base = spec.tiles.map((t, index) => {
      const m = placement(t.turn, t.flip, t.at);
      let pts = pieces[t.kind].map((p) => apply(m, p));
      if (t.flip) pts = pts.reverse();
      return { kind: t.kind, index, m, pts };
    });
    // The pieces' own symmetries: turns by multiples of 30° and flips that
    // carry the piece onto itself.
    const own = pieces.map((piece) => {
      const sig = signature(piece);
      const out = [];
      for (let k = 0; k < 12; k++) for (const flip of [false, true]) {
        const m = placement(k * 30, flip, [0, 0]);
        if (signature(piece.map((p) => apply(m, p))) === sig) out.push(m);
      }
      return out;
    });
    // How far things reach: the shortest steps that repeat the layout, and the pieces.
    const [r1, r2] = reduced(T1, T2);
    const size = Math.max(Math.hypot(...r1), Math.hypot(...r2), ...pieces.flat().map((p) => Math.hypot(...p)));
    const out = { layout: l, n, spec, T1, T2, cellArea, pieces, base, own, size };
    out.patch = patchOf(out, 8 * size);
    out.index = new Map(out.patch.map((t) => [key(t.centre), t]));
    made.set(k0, out);
    return out;
  }

  // The two shortest steps that make the same lattice (Lagrange's reduction).
  function reduced(u, v) {
    let a = [...u], b = [...v];
    const len = (w) => w[0] * w[0] + w[1] * w[1];
    if (len(a) > len(b)) [a, b] = [b, a];
    for (let k = 0; k < 50; k++) {
      const m = Math.round((a[0] * b[0] + a[1] * b[1]) / len(a));
      b = [b[0] - m * a[0], b[1] - m * a[1]];
      if (len(b) >= len(a) - 1e-12) break;
      [a, b] = [b, a];
    }
    return [a, b];
  }

  // Every tile whose middle is within `radius` of the origin, with its cell (i, j).
  function patchOf(L, radius) {
    const { T1, T2, base } = L;
    const D = T1[0] * T2[1] - T1[1] * T2[0];
    // How many steps of each reach the radius: |i| <= radius |T2| / |D| + 2.
    const ri = Math.ceil((radius * Math.hypot(...T2)) / Math.abs(D)) + 2;
    const rj = Math.ceil((radius * Math.hypot(...T1)) / Math.abs(D)) + 2;
    const out = [];
    for (let i = -ri; i <= ri; i++) for (let j = -rj; j <= rj; j++) {
      const dx = i * T1[0] + j * T2[0], dy = i * T1[1] + j * T2[1];
      for (const b of base) {
        const pts = b.pts.map(([x, y]) => [x + dx, y + dy]);
        const centre = mean(pts);
        if (Math.hypot(...centre) > radius) continue;
        out.push({ kind: b.kind, index: b.index, i, j, pts, centre, sig: signature(pts), lie: lie(pts), m: { ...b.m, e: b.m.e + dx, f: b.m.f + dy } });
      }
    }
    return out;
  }

  // The colour class of a tile under a way of colouring.
  //  shape: one colour per shape (size) of tile; direction: per way the tile
  //  lies; checker: alternating, no two side by side alike.
  function classOf(L, mode) {
    if (mode === 'direction') {
      const lies = [...new Set(L.base.map((b) => lie(b.pts)))];
      return (t) => lies.indexOf(t.lie);
    }
    if (mode === 'checker') {
      const m = L.layout.checker || 2;
      return m === 2 ? (t) => (((t.i + t.j) % 2) + 2) % 2 : (t) => (((t.i - t.j) % 3) + 3) % 3;
    }
    return (t) => t.kind;
  }

  // The ways of colouring that make a difference for a layout.
  function colourings(id, n) {
    const L = layout(id, n);
    const list = ['shape'];
    const lies = new Set(L.base.map((b) => `${b.kind}|${lie(b.pts)}`));
    if (lies.size > L.pieces.length) list.push('direction');
    if (L.layout.checker && L.base.length === 1) list.push('checker');
    return list;
  }

  // Does the move carry the layout onto itself, colours and all? Tried on
  // the tiles near the middle.
  function fits(L, move, cls, core) {
    for (const t of core) {
      const pts = t.pts.map((p) => apply(move, p));
      const u = L.index.get(key(mean(pts)));
      if (!u || u.sig !== signature(pts) || cls(u) !== cls(t)) return false;
    }
    return true;
  }

  const coreOf = (L, reach = 1.6) => L.patch.filter((t) => Math.hypot(...t.centre) < reach * L.size);

  // Every move that fits, from one tile of each shape onto every tile of that
  // shape near the middle (so every symmetry is found, up to translations
  // that carry the middle far away).
  function symmetriesOf(L, cls, reach) {
    const core = coreOf(L, reach);
    const found = [];
    const seen = new Set();
    for (const t0 of L.base) {
      if (L.base.findIndex((b) => b.kind === t0.kind) !== t0.index) continue;
      const back = inverse(t0.m);
      for (const t of core) {
        if (t.kind !== t0.kind) continue;
        for (const s of L.own[t0.kind]) {
          const move = compose(t.m, compose(s, back));
          const k = [move.a, move.b, move.c, move.d, move.e, move.f].map((v) => Math.round(v * 1e5)).join(',');
          if (seen.has(k)) continue;
          seen.add(k);
          if (fits(L, move, cls, core)) found.push(move);
        }
      }
    }
    return found;
  }

  // The translations among some moves: the shortest one and the shortest
  // one not along it make a basis (true in the plane).
  function latticeOf(moves) {
    const vs = moves.filter((m) => Math.abs(m.a - 1) < EPS && Math.abs(m.d - 1) < EPS && Math.abs(m.b) < EPS && Math.abs(m.c) < EPS)
      .map((m) => [m.e, m.f]).filter((v) => Math.hypot(...v) > EPS).sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
    const b1 = vs[0];
    const b2 = vs.find((v) => Math.abs(b1[0] * v[1] - b1[1] * v[0]) > EPS);
    return b1 && b2 ? [b1, b2] : null;
  }

  // Name the group of a set of moves, with lattice basis [b1, b2].
  function classify(moves, [b1, b2]) {
    const D = b1[0] * b2[1] - b1[1] * b2[0];
    const small = [];
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) small.push([i * b1[0] + j * b2[0], i * b1[1] + j * b2[1]]);
    const shortest = Math.min(...small.map((v) => Math.hypot(...v)).filter((x) => x > EPS));
    let order = 1;
    const dirs = new Map(); // angle of a reflection's line → { mirror, glide }
    for (const m of moves) {
      if (det(m) > 0) {
        const angle = Math.atan2(m.c, m.a);
        if (Math.abs(angle) > EPS) order = Math.max(order, Math.round((2 * Math.PI) / Math.abs(angle)));
        continue;
      }
      let phi = Math.atan2(m.c, m.a) / 2;
      if (phi < -EPS) phi += Math.PI;
      if (phi > Math.PI - EPS) phi -= Math.PI;
      const u = [Math.cos(phi), Math.sin(phi)];
      const along = m.e * u[0] + m.f * u[1];
      const proj = small.map((v) => v[0] * u[0] + v[1] * u[1]);
      const pMin = Math.min(...proj.map(Math.abs).filter((x) => x > EPS));
      const aMin = Math.min(...small.filter((v) => Math.abs(v[0] * u[1] - v[1] * u[0]) < EPS).map((v) => Math.hypot(...v)).filter((x) => x > EPS));
      const frac = (x, p) => { const r = x / p - Math.round(x / p); return Math.abs(r) < 1e-5; };
      const mirror = frac(along, pMin);
      const glide = Math.abs(aMin / pMin - 2) < 1e-5 ? true : !mirror;
      const k = Math.round(phi * 1e4);
      const d = dirs.get(k) || { mirror: false, glide: false, u };
      d.mirror = d.mirror || mirror;
      d.glide = d.glide || glide;
      dirs.set(k, d);
    }
    const list = [...dirs.values()];
    if (!list.length) return { 1: 'p1', 2: 'p2', 3: 'p3', 4: 'p4', 6: 'p6' }[order];
    const mirrors = list.filter((d) => d.mirror).length;
    if (order === 1) return list[0].mirror ? (list[0].glide ? 'cm' : 'pm') : 'pg';
    if (order === 2) return mirrors === 2 ? (list.some((d) => d.glide) ? 'cmm' : 'pmm') : mirrors === 1 ? 'pmg' : 'pgg';
    if (order === 4) return mirrors === list.length ? 'p4m' : 'p4g';
    if (order === 3) {
      const along = list.some((d) => d.mirror && small.some((v) => Math.abs(Math.hypot(...v) - shortest) < EPS && Math.abs(v[0] * d.u[1] - v[1] * d.u[0]) < EPS));
      return along ? 'p31m' : 'p3m1';
    }
    void D;
    return 'p6m';
  }

  // The group of a layout under a way of colouring: its name, its moves and
  // its lattice.
  const groups = new Map();
  function groupOf(id, n, mode = 'shape') {
    const L = layout(id, n);
    const k = `${id}:${L.n}:${mode}`;
    if (groups.has(k)) return groups.get(k);
    // A way of colouring can need longer steps to repeat, so it looks further.
    const moves = symmetriesOf(L, classOf(L, mode), mode === 'shape' ? 1.6 : 2.4);
    const lattice = latticeOf(moves);
    const out = { id: lattice ? classify(moves, lattice) : null, moves, lattice };
    groups.set(k, out);
    return out;
  }

  // ---- Lining the layout up with the app's own group --------------------------
  //
  // The app's groups have their first lattice step a = [1, 0] and their
  // mirrors, glides and centres at set places. The frame is the move from
  // the group's plane to the layout's: tile = o + L R(theta) p. It is found
  // by trying the layout's lattice steps for a (and b to match the group's
  // kind of lattice) and its centres and lines for the origin, until all the
  // group's moves fit.

  const frames = new Map();
  function frameOf(id, n) {
    const L = layout(id, n);
    const k = `${id}:${L.n}`;
    if (frames.has(k)) return frames.get(k);
    const G = groupOf(id, n, 'shape');
    const spec = Groups.byId[G.id];
    const kind = spec.lattice;
    const [b1, b2] = G.lattice;
    const prim = Math.abs(b1[0] * b2[1] - b1[1] * b2[0]);
    const vecs = [];
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const v = [i * b1[0] + j * b2[0], i * b1[1] + j * b2[1]];
      if (Math.hypot(...v) > EPS) vecs.push(v);
    }
    const inLattice = (v) => {
      const D = b1[0] * b2[1] - b1[1] * b2[0];
      const u = (v[0] * b2[1] - b2[0] * v[1]) / D, w = (b1[0] * v[1] - v[0] * b1[1]) / D;
      return Math.abs(u - Math.round(u)) < 1e-6 && Math.abs(w - Math.round(w)) < 1e-6;
    };
    // Prefer short steps, and a that points nearly along x.
    const byLength = (p, q) => Math.hypot(...p) - Math.hypot(...q) || Math.abs(Math.atan2(p[1], p[0])) - Math.abs(Math.atan2(q[1], q[0]));
    vecs.sort(byLength);
    const pairs = [];
    for (const A of vecs) {
      const rot = (deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return [c * A[0] - s * A[1], s * A[0] + c * A[1]]; };
      const cross = (B) => A[0] * B[1] - A[1] * B[0];
      if (kind === 'square') { const B = rot(90); if (Math.abs(cross(B) - prim) < 1e-6 && inLattice(B)) pairs.push([A, B]); continue; }
      if (kind === 'hexagonal') { const B = rot(120); if (Math.abs(cross(B) - prim) < 1e-6 && inLattice(B)) pairs.push([A, B]); continue; }
      for (const B of vecs) {
        const c = cross(B);
        if (kind === 'oblique' && Math.abs(c - prim) < 1e-6) pairs.push([A, B]);
        const perp = Math.abs(A[0] * B[0] + A[1] * B[1]) < 1e-6;
        if (kind === 'rectangular' && perp && Math.abs(c - prim) < 1e-6) pairs.push([A, B]);
        if (kind === 'centred' && perp && Math.abs(c - 2 * prim) < 1e-6 && inLattice([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2])) pairs.push([A, B]);
      }
      if (pairs.length > 40) break;
    }
    // Places for the origin: centres of turns, and points on mirror and glide lines.
    const origins = [[0, 0]];
    for (const m of G.moves) {
      if (det(m) > 0 && Math.abs(m.a - 1) > EPS) {
        const m11 = 1 - m.a, m12 = -m.b, m21 = -m.c, m22 = 1 - m.d, D = m11 * m22 - m12 * m21;
        origins.push([(m.e * m22 - m12 * m.f) / D, (m11 * m.f - m21 * m.e) / D]);
      } else if (det(m) < 0) {
        let phi = Math.atan2(m.c, m.a) / 2;
        const nrm = [-Math.sin(phi), Math.cos(phi)];
        const off = (m.e * nrm[0] + m.f * nrm[1]) / 2;
        origins.push([nrm[0] * off, nrm[1] * off]);
      }
    }
    // One of each, up to the lattice.
    const D0 = b1[0] * b2[1] - b1[1] * b2[0];
    const reduce = (o) => {
      let u = (o[0] * b2[1] - b2[0] * o[1]) / D0, w = (b1[0] * o[1] - o[0] * b1[1]) / D0;
      u -= Math.floor(u + 1e-7); w -= Math.floor(w + 1e-7);
      return [u * b1[0] + w * b2[0], u * b1[1] + w * b2[1]];
    };
    const uniq = [...new Map(origins.map(reduce).map((o) => [key(o), o])).values()].sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
    const cls = classOf(L, 'shape');
    const core = coreOf(L);
    for (const [A, B] of pairs) {
      const len = Math.hypot(...A), theta = Math.atan2(A[1], A[0]);
      const back = placement(-theta / DEG, false, [0, 0]);
      const b = apply(back, B).map((x) => x / len);
      const g = Groups.variant(G.id, b);
      for (const o of uniq) {
        const T = { a: len * Math.cos(theta), b: -len * Math.sin(theta), c: len * Math.sin(theta), d: len * Math.cos(theta), e: o[0], f: o[1] };
        const Ti = inverse(T);
        if (g.ops.every((op) => fits(L, compose(T, compose(op, Ti)), cls, core))) {
          const out = { group: g, T, Ti, L: len, theta, A, B };
          frames.set(k, out);
          return out;
        }
      }
    }
    throw new Error(`No frame for ${id} 1:${n} in ${G.id}`);
  }

  // ---- The cell the app draws -------------------------------------------------
  //
  // The tiles whose middles lie in one cell of the group, in the group's
  // plane, each with the move from its piece (scaled into the group's
  // units) for textures that turn with the tile.
  const cells = new Map();
  function cell(id, n) {
    const L = layout(id, n);
    const k = `${id}:${L.n}`;
    if (cells.has(k)) return cells.get(k);
    const F = frameOf(id, n);
    const g = F.group;
    const s = 1 / F.L;
    const lies = [...new Set(L.base.map((b) => lie(b.pts)))];
    const polygons = [];
    for (const t of L.patch) {
      const pts = t.pts.map((p) => apply(F.Ti, p));
      const middle = mean(pts);
      const [u, v] = g.toFrac(middle);
      if (Math.floor(u + 1e-7) !== 0 || Math.floor(v + 1e-7) !== 0) continue;
      // piece (group units) → tile (group plane): Ti ∘ m ∘ scale(L)
      const op = compose(F.Ti, compose(t.m, { a: F.L, b: 0, c: 0, d: F.L, e: 0, f: 0 }));
      polygons.push({ points: pts, kind: t.kind, middle, op, lie: lies.indexOf(t.lie), i: t.i, j: t.j });
    }
    // How the layout's own steps relate to the group's: a = A in steps of the
    // layout (for alternating colours across cells).
    const steps = (v) => {
      const { T1, T2 } = L, D = T1[0] * T2[1] - T1[1] * T2[0];
      return [Math.round((v[0] * T2[1] - T2[0] * v[1]) / D), Math.round((T1[0] * v[1] - v[0] * T1[1]) / D)];
    };
    const out = {
      layout: L.layout, n: L.n, group: g, L: F.L, theta: F.theta, edge: s, polygons,
      pieces: L.pieces.map((p) => p.map(([x, y]) => [x * s, y * s])), kinds: L.pieces.length,
      stepA: steps(F.A), stepB: steps(F.B),
    };
    cells.set(k, out);
    return out;
  }

  // The alternating colour of a polygon of the cell, in the cell (I, J) of the group.
  function checkerOf(c, poly, I, J) {
    const m = c.layout.checker || 2;
    const i = poly.i + I * c.stepA[0] + J * c.stepB[0], j = poly.j + I * c.stepA[1] + J * c.stepB[1];
    return m === 2 ? (((i + j) % 2) + 2) % 2 : (((i - j) % 3) + 3) % 3;
  }

  // The groups found, written down so the page need not search for them all
  // (a test checks that searching finds exactly these): per layout and
  // proportion, the group of each way of colouring, in the order colourings() gives.
  const KNOWN = {
    stack: { 1: 'p4m p4m', 2: 'pmm cmm', 3: 'pmm cmm', 4: 'pmm cmm' }, vstack: { 2: 'pmm cmm', 3: 'pmm cmm', 4: 'pmm cmm' },
    run: { 1: 'cmm cm', 2: 'cmm cm', 3: 'cmm cm', 4: 'cmm cm' }, third: { 2: 'p2 p1', 3: 'p2 p1', 4: 'p2 p1' },
    hb: { 2: 'pgg p2', 3: 'pgg p2', 4: 'pgg p2' }, hb90: { 2: 'pgg p2', 3: 'pgg p2', 4: 'pgg p2' }, dhb: { 4: 'pgg p2' },
    chev: { 2: 'pmg p2', 3: 'pmg p2', 4: 'pmg p2' }, bw: { 2: 'p4g cmm', 3: 'p4g cmm', 4: 'p4g cmm' },
    bwdot: { 2: 'p4g cmm', 3: 'p4g cmm', 4: 'p4g cmm' }, hop: { 2: 'p4', 3: 'p4', 4: 'p4' }, wind: { 2: 'p4 p2', 3: 'p4 p2', 4: 'p4 p2' },
    fr: { 1: 'p1' }, hex: { 1: 'p6m p3m1' }, lhex: { 2: 'cmm cm', 3: 'cmm cm', 4: 'cmm cm' }, fish: { 1: 'cm p1' }, arab: { 1: 'cmm cm' },
  };
  // The group's name for a layout, proportion and way of colouring.
  function groupName(id, n, mode = 'shape') {
    const l = byId[id];
    n = ratioFor(l, n);
    const modes = colourings(id, n);
    const known = KNOWN[id] && KNOWN[id][n] ? KNOWN[id][n].split(' ') : null;
    const k = modes.indexOf(modes.includes(mode) ? mode : 'shape');
    return known ? known[k] : groupOf(id, n, modes[k]).id;
  }

  // The layouts in a wallpaper group, each at its own proportion if that is
  // in the group, else the first that is.
  function inGroup(groupId) {
    const out = [];
    for (const l of LAYOUTS) {
      const ns = l.ratios.length ? l.ratios : [1];
      const n = [l.ratio, ...ns].find((r) => groupName(l.id, r) === groupId);
      if (n !== undefined) out.push({ id: l.id, n });
    }
    return out;
  }

  // Every tile within a radius, in tile units: for the tests and pictures.
  function patch(id, n, radius) {
    const L = layout(id, n);
    return patchOf(L, radius).map((t) => ({ kind: t.kind, i: t.i, j: t.j, points: t.pts, centre: t.centre, lie: t.lie }));
  }

  // Plain colours for pictures, by colour class.
  const INK = ['#8d4a22', '#2b5590', '#236456', '#4d4389', '#7a6a1c'];
  const EDGE = '#e9e4d8';

  // A small square picture of the layout, as SVG text.
  function thumbnail(id, { size = 88, n, turn = 0, ink = INK, edge = EDGE, colour } = {}) {
    const l = byId[id];
    const L = layout(id, n ?? l.ratio);
    const half = Math.max(2.6, 1.2 * Math.sqrt(L.cellArea), 0.7 * L.size);
    const k = size / (2 * half);
    const f = (v) => Number(v.toFixed(2));
    const mode = colour || (L.pieces.length > 1 ? 'shape' : colourings(id, L.n).includes('direction') ? 'direction' : 'shape');
    const cls = classOf(L, mode);
    const m = placement(turn, false, [0, 0]);
    const body = patchOf(L, half * Math.SQRT2 + L.size).map((t) => ({ t, pts: t.pts.map((p) => apply(m, p)) }))
      .filter(({ pts }) => {
        // Kept if its bounding box meets the square shown.
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        return Math.min(...xs) < half && Math.max(...xs) > -half && Math.min(...ys) < half && Math.max(...ys) > -half;
      })
      .map(({ t, pts }) => {
        const s = pts.map(([x, y]) => `${f(size / 2 + x * k)},${f(size / 2 + y * k)}`).join(' ');
        return `<polygon points="${s}" fill="${ink[cls(t) % ink.length]}"/>`;
      }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" stroke="${edge}" stroke-width="${f(Math.max(0.8, k * 0.07))}" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  root.Layouts = {
    LAYOUTS, KNOWN, byId, ratioFor, layout, patch, groupOf, groupName, frameOf, cell, checkerOf, colourings, inGroup, thumbnail, classify, latticeOf,
    apply, compose, inverse, area, INK,
  };
  if (typeof module === 'object') module.exports = root.Layouts;
})(globalThis);
