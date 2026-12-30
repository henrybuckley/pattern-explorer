// Patterns on a sphere: the finite symmetry groups of the ball.
//
// A move of the sphere that keeps distances is a 3×3 orthogonal matrix:
// a turn about an axis (determinant +1), a reflection in a plane through the
// centre, or a turn followed by a reflection (determinant −1). Each group
// here is a finite list of such matrices, found by multiplying its
// generators together until nothing new appears.
//
// In Conway's orbifold names there are 14 kinds: seven families with a
// whole number n (nn, *nn, n*, n×, 22n, 2*n, *22n, the patterns of a
// pyramid, prism or antiprism) and seven polyhedral groups (332, *332, 3*2,
// 432, *432, 532, *532, the turns and mirrors of the tetrahedron, cube and
// octahedron, dodecahedron and icosahedron). Their orbifold costs add up
// to less than 2: exactly 2 − 2/(number of copies), Conway's magic theorem.
//
// Every one of them lies inside a kaleidoscope *pqr: three mirrors meeting
// at angles of 180°/p, 180°/q and 180°/r, with 1/p + 1/q + 1/r > 1, whose
// reflections cut the sphere into 4/(1/p + 1/q + 1/r − 1) triangles. A
// group's own matrices are all among the kaleidoscope's, so each of them
// carries that grid of triangles onto itself.
//
// Tiles: the region of the sphere nearest each copy of a seed point (one
// to three seeds), found by cutting a hemisphere down with the planes
// halfway between copies. Uniform polyhedra: Wythoff's construction, a
// point at a corner of the triangle, on a side or in the middle, joined to
// its mirror images.
(function (root) {
  'use strict';

  // ---- Vectors and matrices ------------------------------------------------------
  // A vector is [x, y, z]; a matrix is 9 numbers, row by row.

  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const add = (u, v) => [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
  const scale = (u, s) => [u[0] * s, u[1] * s, u[2] * s];
  const length = (u) => Math.hypot(u[0], u[1], u[2]);
  const normalize = (u) => { const l = length(u); return l ? scale(u, 1 / l) : [0, 0, 1]; };
  // The angle between two unit vectors, accurate when they are close.
  const angle = (u, v) => Math.atan2(length(cross(u, v)), dot(u, v));

  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  function mul(A, B) {
    const C = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[3 * i + j] = A[3 * i] * B[j] + A[3 * i + 1] * B[3 + j] + A[3 * i + 2] * B[6 + j];
    return C;
  }
  const apply = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
  const transpose = (M) => [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
  const det = (M) => M[0] * (M[4] * M[8] - M[5] * M[7]) - M[1] * (M[3] * M[8] - M[5] * M[6]) + M[2] * (M[3] * M[7] - M[4] * M[6]);
  // A turn about a unit axis by angle t (right-handed).
  function rotation(axis, t) {
    const [x, y, z] = normalize(axis), c = Math.cos(t), s = Math.sin(t), k = 1 - c;
    return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
  }
  // The reflection in the plane through the centre with unit normal n.
  const reflection = (n) => { const [x, y, z] = normalize(n); return [1 - 2 * x * x, -2 * x * y, -2 * x * z, -2 * y * x, 1 - 2 * y * y, -2 * y * z, -2 * z * x, -2 * z * y, 1 - 2 * z * z]; };
  // The turn carrying unit vector u onto unit vector v by the shortest way.
  function turnOnto(u, v) {
    const axis = cross(u, v), s = length(axis);
    if (s < 1e-12) {
      if (dot(u, v) > 0) return I;
      const other = Math.abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      return rotation(cross(u, other), Math.PI);
    }
    return rotation(axis, Math.atan2(s, dot(u, v)));
  }
  // Makes a nearly orthogonal matrix exactly so (after many small turns).
  function orthonormal(M) {
    const a = normalize([M[0], M[1], M[2]]);
    let b = [M[3], M[4], M[5]];
    b = normalize(sub(b, scale(a, dot(a, b))));
    const c = cross(a, b);
    return [...a, ...b, ...c];
  }
  const key = (M) => M.map((x) => Math.round(x * 1e6) + 0).join(',');
  const vkey = (v) => v.map((x) => Math.round(x * 1e6) + 0).join(',');

  // Every product of the generators: the group they make.
  function closure(gens) {
    const out = [I];
    const seen = new Set([key(I)]);
    for (let head = 0; head < out.length; head++) {
      for (const g of gens) {
        const m = mul(g, out[head]);
        const k = key(m);
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(m);
        if (out.length > 1000) throw new Error('not a finite group');
      }
    }
    return out;
  }

  // An axis of a turn (det +1, not the identity): the direction it leaves alone.
  function axisOf(M) {
    const v = [M[7] - M[5], M[2] - M[6], M[3] - M[1]];
    if (length(v) > 1e-9) return normalize(v);
    // A half turn: M + I has the axis in every column.
    const cols = [[M[0] + 1, M[3], M[6]], [M[1], M[4] + 1, M[7]], [M[2], M[5], M[8] + 1]];
    return normalize(cols.reduce((best, c) => (length(c) > length(best) ? c : best)));
  }
  // The normal of a reflection (det −1, trace 1): I − M = 2nnᵀ.
  function normalOf(M) {
    const cols = [[1 - M[0], -M[3], -M[6]], [-M[1], 1 - M[4], -M[7]], [-M[2], -M[5], 1 - M[8]]];
    return normalize(cols.reduce((best, c) => (length(c) > length(best) ? c : best)));
  }
  const trace = (M) => M[0] + M[4] + M[8];
  const isReflection = (M) => det(M) < 0 && Math.abs(trace(M) - 1) < 1e-6;

  // ---- Spherical triangles --------------------------------------------------------

  // The triangle with angles 180°/p at A, 180°/q at B and 180°/r at C: A at
  // the north pole, B due "east" of it (in the xz-plane), C turned from B by
  // A's angle. Corners go round anticlockwise seen from outside. mirrors
  // are the planes of the sides BC, CA, AB as inward unit normals, with
  // their reflections.
  const triangleCache = new Map();
  function triangle(orders) {
    const k = orders.join(',');
    if (triangleCache.has(k)) return triangleCache.get(k);
    const [al, be, ga] = orders.map((n) => Math.PI / n);
    const side = (x, y, z) => Math.acos(Math.max(-1, Math.min(1, (Math.cos(x) + Math.cos(y) * Math.cos(z)) / (Math.sin(y) * Math.sin(z)))));
    const b = side(be, al, ga), c = side(ga, al, be);
    const A = [0, 0, 1];
    const B = [Math.sin(c), 0, Math.cos(c)];
    const C = [Math.sin(b) * Math.cos(al), Math.sin(b) * Math.sin(al), Math.cos(b)];
    const corners = [A, B, C];
    const normals = [normalize(cross(B, C)), normalize(cross(C, A)), normalize(cross(A, B))];
    const incentre = normalize(cross(sub(normals[0], normals[1]), sub(normals[1], normals[2])));
    const inside = dot(incentre, normals[0]) > 0 ? incentre : scale(incentre, -1);
    const tri = {
      orders: [...orders], A, B, C, corners, normals,
      mirrors: normals.map(reflection),
      incentre: inside,
      inradius: Math.asin(Math.min(1, dot(inside, normals[0]))),
      count: Math.round(4 / (1 / orders[0] + 1 / orders[1] + 1 / orders[2] - 1)),
    };
    triangleCache.set(k, tri);
    return tri;
  }

  // The kaleidoscope: every product of the three reflections, with a set of
  // keys to test membership. Each element m carries the starting triangle
  // onto the triangle m·T.
  const kaleidoscopeCache = new Map();
  function kaleidoscope(orders) {
    const k = orders.join(',');
    if (kaleidoscopeCache.has(k)) return kaleidoscopeCache.get(k);
    const tri = triangle(orders);
    const elements = closure(tri.mirrors);
    const K = { tri, elements, keys: new Set(elements.map(key)) };
    kaleidoscopeCache.set(k, K);
    return K;
  }

  // ---- The groups -------------------------------------------------------------------

  const N_MIN = 2, N_MAX = 12;
  const Rz = (t) => rotation([0, 0, 1], t);
  const FLIP_Z = [1, 0, 0, 0, 1, 0, 0, 0, -1];
  const HALF_X = [1, 0, 0, 0, -1, 0, 0, 0, -1];
  const INVERT = [-1, 0, 0, 0, -1, 0, 0, 0, -1];

  // n as written in a name: n ≥ 10 is set apart by spaces.
  const nText = (n) => String(n);
  const joinSymbols = (symbols) => symbols.join(symbols.some((s) => s.length > 1) ? ' ' : '');

  // The seven families. Each lies in the kaleidoscope *22n (or *2 2 2n for
  // n× and 2*n), with the n-fold axis through the north pole.
  const FAMILIES = [
    { kind: 'nn', symbols: (n) => [nText(n), nText(n)], schoenflies: (n) => `C${n}`, triple: (n) => [n, 2, 2],
      gens: (n) => [Rz(2 * Math.PI / n)], short: 'turns only, about one axis',
      look: (n) => `Only turns: ${n}-fold, about one axis through the north and south poles, which are two different ${n}-fold centres. No mirrors, so every copy is turned, none reflected, like the blades of a propeller or the petals of a pinwheel on a stick.`,
      example: 'a propeller or a pinwheel' },
    { kind: '*nn', symbols: (n) => ['*', nText(n), nText(n)], schoenflies: (n) => `C${n}v`, triple: (n) => [n, 2, 2],
      gens: (n) => [Rz(2 * Math.PI / n), reflection([0, 1, 0])], short: 'mirrors through one axis',
      look: (n) => `${n} mirrors, all through the axis from pole to pole, like the segments of an orange or the sides of a ${n}-sided pyramid. Turns of ${n}-fold about that axis come with them; nothing swaps the two poles.`,
      example: (n) => `a ${n}-sided pyramid` },
    { kind: 'n*', symbols: (n) => [nText(n), '*'], schoenflies: (n) => `C${n}h`, triple: (n) => [n, 2, 2],
      gens: (n) => [Rz(2 * Math.PI / n), FLIP_Z], short: 'turns, and a mirror round the equator',
      look: (n) => `${n}-fold turns about the axis, and one mirror: the equator, which swaps the northern and southern halves. The turns go the same way in both halves, so it looks like a flat pinwheel cut from card.`,
      example: 'a flat pinwheel cut from card' },
    { kind: 'nx', symbols: (n) => [nText(n), '×'], schoenflies: (n) => `S${2 * n}`, triple: (n) => [2 * n, 2, 2],
      gens: (n) => [mul(FLIP_Z, Rz(Math.PI / n))], short: 'turn and reflect at once',
      look: (n) => `No mirrors at all, yet half the copies are mirror images: the move that makes them turns the ball ${Math.round(1800 / n) / 10}° about the axis and reflects it in the equator at the same time, so the copies zigzag up and down round the middle like the points of a crown tilted alternately.`,
      example: 'a crown with points tilted alternately up and down' },
    { kind: '22n', symbols: (n) => ['2', '2', nText(n)], schoenflies: (n) => `D${n}`, triple: (n) => [n, 2, 2],
      gens: (n) => [Rz(2 * Math.PI / n), HALF_X], short: 'turns only: the n-fold axis and half turns across it',
      look: (n) => `Only turns: ${n}-fold about the axis, and half turns about ${n} axes round the equator, which turn the ball upside down. No mirrors, so like a twisted drum or a lantern twisted in its frame, it has a left- and a right-handed version.`,
      example: 'a twisted drum' },
    { kind: '2*n', symbols: (n) => ['2', '*', nText(n)], schoenflies: (n) => `D${n}d`, triple: (n) => [2 * n, 2, 2],
      gens: (n) => [Rz(2 * Math.PI / n), HALF_X, reflection([-Math.sin(Math.PI / (2 * n)), Math.cos(Math.PI / (2 * n)), 0])], short: 'mirrors through the axis, with half turns between them',
      look: (n) => `${n} mirrors through the axis, and half turns about axes round the equator that lie halfway between the mirrors: the symmetry of an antiprism, a band of triangles pointing alternately up and down.${n === 2 ? ' A tennis ball\'s seam has this symmetry.' : ''}`,
      example: (n) => (n === 2 ? 'a tennis ball\'s seam' : `a ${n}-sided antiprism`) },
    { kind: '*22n', symbols: (n) => ['*', '2', '2', nText(n)], schoenflies: (n) => `D${n}h`, triple: (n) => [n, 2, 2],
      gens: (n) => triangle([n, 2, 2]).mirrors, short: 'mirrors through the axis and round the equator',
      look: (n) => `A kaleidoscope: ${n} mirrors through the axis and one round the equator, cutting the ball into ${4 * n} triangles, each the mirror image of its neighbours. The symmetry of a ${n}-sided prism or drum.`,
      example: (n) => `a ${n}-sided prism or drum` },
  ];
  const FAMILY = Object.fromEntries(FAMILIES.map((f) => [f.kind, f]));

  // The seven polyhedral groups.
  const POLYHEDRAL = [
    { kind: '332', short: 'the turns of a tetrahedron', symbols: ['3', '3', '2'], schoenflies: 'T', triple: [3, 3, 2], chiral: true, solid: 'tetrahedron',
      look: 'The turns of a tetrahedron and nothing else: 3-fold about each corner and the middle of the face opposite, and half turns about the lines through the middles of opposite edges. No mirrors, so it comes in left- and right-handed forms, like a tetrahedron with a pinwheel on each face.',
      example: 'a tetrahedron with a pinwheel on each face' },
    { kind: '*332', short: 'the symmetry of a tetrahedron', symbols: ['*', '3', '3', '2'], schoenflies: 'Td', triple: [3, 3, 2], solid: 'tetrahedron',
      look: 'The symmetry of a regular tetrahedron: 6 mirrors, each through one edge and the middle of the opposite edge, cutting the ball into 24 triangles. Two kinds of 3-fold corner, at the tetrahedron\'s corners and at the middles of its faces.',
      example: 'a tetrahedron' },
    { kind: '3*2', short: 'a tetrahedron\'s turns with three mirrors at right angles', symbols: ['3', '*', '2'], schoenflies: 'Th', triple: [4, 3, 2], solid: 'cube',
      look: 'The turns of a tetrahedron with 3 mirrors at right angles, like the three planes of a box. The 3-fold centres lie off the mirrors, so it is not a kaleidoscope. A volleyball, whose panels come in groups of three strips, has this symmetry.',
      example: 'a volleyball' },
    { kind: '432', short: 'the turns of a cube', symbols: ['4', '3', '2'], schoenflies: 'O', triple: [4, 3, 2], chiral: true, solid: 'cube',
      look: 'The turns of a cube and nothing else: 4-fold through the middles of its faces, 3-fold through its corners, half turns through the middles of its edges. No mirrors, so it comes in left- and right-handed forms, like the snub cube.',
      example: 'the snub cube' },
    { kind: '*432', short: 'the symmetry of a cube or octahedron', symbols: ['*', '4', '3', '2'], schoenflies: 'Oh', triple: [4, 3, 2], solid: 'cube',
      look: 'The full symmetry of a cube or an octahedron: 9 mirrors cut the ball into 48 triangles, with corners where 4, 3 and 2 mirrors cross.',
      example: 'a cube or an octahedron' },
    { kind: '532', short: 'the turns of a dodecahedron', symbols: ['5', '3', '2'], schoenflies: 'I', triple: [5, 3, 2], chiral: true, solid: 'dodecahedron',
      look: 'The turns of a dodecahedron or icosahedron and nothing else: 5-fold, 3-fold and half turns, 60 copies in all. No mirrors, so it comes in left- and right-handed forms, like the snub dodecahedron.',
      example: 'the snub dodecahedron' },
    { kind: '*532', short: 'the symmetry of a dodecahedron or icosahedron', symbols: ['*', '5', '3', '2'], schoenflies: 'Ih', triple: [5, 3, 2], solid: 'dodecahedron',
      look: 'The largest kaleidoscope on the sphere: 15 mirrors cut the ball into 120 triangles, with corners where 5, 3 and 2 mirrors cross. The symmetry of the dodecahedron and the icosahedron, of a football (a truncated icosahedron), and of many viruses.',
      example: 'a football, or many viruses' },
  ];

  // Builds a group object (as the app uses for the other families).
  function build(kind, n) {
    const fam = FAMILY[kind];
    const poly = POLYHEDRAL.find((p) => p.kind === kind);
    if (!fam && !poly) return null;
    const symbols = fam ? fam.symbols(n) : poly.symbols;
    const label = joinSymbols(symbols);
    const triple = fam ? fam.triple(n) : poly.triple;
    const K = kaleidoscope(triple);
    let gens;
    if (fam) gens = fam.gens(n);
    else if (poly.kind === '3*2') gens = [Rz(Math.PI), rotation(K.tri.B, 2 * Math.PI / 3), INVERT];
    else gens = null;
    let elements = gens ? closure(gens) : K.elements;
    if (poly && poly.chiral) elements = K.elements.filter((m) => det(m) > 0);
    const id = fam ? `s-${kind}-${n}` : `s-${kind}`;
    const mirrored = elements.filter((m) => det(m) < 0).length;
    const g = {
      id, label, sphere: true, kind, n: fam ? n : null, family: !!fam,
      orbifold: label, orbifoldSymbols: symbols, full: label,
      schoenflies: fam ? fam.schoenflies(n) : poly.schoenflies,
      name: `Sphere ${label}`,
      triple, order: elements.length, elements, keys: new Set(elements.map(key)), mirrored,
      chiral: mirrored === 0,
      look: fam ? fam.look(n) : poly.look,
      example: fam ? (typeof fam.example === 'function' ? fam.example(n) : fam.example) : poly.example,
      short: fam ? fam.short : poly.short,
      solid: poly ? poly.solid : null,
      lattice: 'sphere',
    };
    g.compare = compareOf(g);
    return g;
  }

  const KINDS = [...POLYHEDRAL.map((p) => p.kind), ...FAMILIES.map((f) => f.kind)];
  const POLY_KINDS = POLYHEDRAL.map((p) => p.kind);
  const FAMILY_KINDS = FAMILIES.map((f) => f.kind);
  const groupCache = new Map();
  // The group of a kind ('*532', '22n', …) with n for the families.
  function group(kind, n = 5) {
    const nn = Math.max(N_MIN, Math.min(N_MAX, Math.round(n) || 5));
    const k = FAMILY[kind] ? `${kind}-${nn}` : kind;
    if (!groupCache.has(k)) groupCache.set(k, build(kind, nn));
    return groupCache.get(k);
  }
  // A group by its id: 's-*532' or 's-22n-6'.
  function byId(id) {
    const m = /^s-([0-9n*x]+)(?:-(\d{1,2}))?$/.exec(String(id));
    if (!m) return null;
    const kind = m[1];
    if (FAMILY[kind]) {
      const n = Number(m[2]);
      return n >= N_MIN && n <= N_MAX ? group(kind, n) : null;
    }
    return POLY_KINDS.includes(kind) && !m[2] ? group(kind) : null;
  }

  function compareOf(g) {
    const out = [];
    const id = (kind) => (FAMILY[kind] ? `s-${kind}-${g.n}` : `s-${kind}`);
    const pairs = {
      '332': [['*332', 'adds 6 mirrors: the full symmetry of the tetrahedron.'], ['432', 'has the cube\'s turns, which include these.']],
      '*332': [['332', 'keeps only the turns.'], ['*432', 'has more mirrors: the cube\'s.']],
      '3*2': [['*432', 'has these and the cube\'s other 6 mirrors.'], ['332', 'keeps only the turns.']],
      '432': [['*432', 'adds 9 mirrors.'], ['532', 'has the icosahedron\'s turns: 5-fold instead of 4-fold.']],
      '*432': [['432', 'keeps only the turns.'], ['*532', 'is the icosahedron\'s kaleidoscope, with 120 copies.']],
      '532': [['*532', 'adds 15 mirrors.'], ['432', 'has the cube\'s turns.']],
      '*532': [['532', 'keeps only the turns.'], ['*432', 'is the cube\'s kaleidoscope, with 48 copies.']],
      nn: [['*nn', 'adds mirrors through the axis.'], ['22n', 'adds half turns that swap the poles.']],
      '*nn': [['nn', 'keeps only the turns.'], ['*22n', 'adds a mirror round the equator.']],
      'n*': [['nn', 'keeps only the turns.'], ['*22n', 'adds mirrors through the axis.']],
      nx: [['nn', 'keeps only the turns (every other one of these moves).'], ['2*n', 'adds mirrors and half turns.']],
      '22n': [['nn', 'keeps only the turns about the main axis.'], ['*22n', 'adds mirrors.']],
      '2*n': [['22n', 'keeps only the turns.'], ['nx', 'keeps only the turn-and-reflect moves along the axis.']],
      '*22n': [['22n', 'keeps only the turns.'], ['*nn', 'keeps only the mirrors through the axis.']],
    };
    for (const [kind, text] of pairs[g.kind] || []) out.push([id(kind), text]);
    out.push([g.family ? 'r-d' + Math.min(12, g.n) : 'h-*237', g.family ? 'is the flat rosette with the same turns and mirrors through its centre: seen from above one pole, these patterns look like it.' : 'is a kaleidoscope with angles that add up to less than 180°: it fits only on the hyperbolic plane.']);
    return out;
  }

  // The turn axes, each pole once, with its order: [{ pole, order }].
  function axes(g) {
    if (g.axes) return g.axes;
    const best = new Map();
    for (const m of g.elements) {
      if (det(m) < 0 || trace(m) > 3 - 1e-9) continue;
      const a = axisOf(m);
      // The angle of the turn about a.
      const c = (trace(m) - 1) / 2;
      const t = Math.acos(Math.max(-1, Math.min(1, c)));
      const order = Math.round((2 * Math.PI) / t);
      for (const pole of [a, scale(a, -1)]) {
        const k = vkey(pole);
        if (!best.has(k) || best.get(k).order < order) best.set(k, { pole, order });
      }
    }
    g.axes = [...best.values()];
    return g.axes;
  }
  // The mirrors, as unit normals (each plane once).
  function mirrors(g) {
    if (g.mirrorList) return g.mirrorList;
    const seen = new Set(), out = [];
    for (const m of g.elements) {
      if (!isReflection(m)) continue;
      let n = normalOf(m);
      if (n[2] < -1e-9 || (Math.abs(n[2]) < 1e-9 && (n[1] < -1e-9 || (Math.abs(n[1]) < 1e-9 && n[0] < 0)))) n = scale(n, -1);
      const k = vkey(n);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(n);
    }
    g.mirrorList = out;
    return out;
  }
  // The turn-and-reflect moves that are neither a reflection nor the
  // centre's inversion and whose turn part (the turn before the reflection)
  // is not itself in the group: the n× moves. Returns one with the axis and
  // the turn, or null.
  function rotoreflection(g) {
    for (const m of g.elements) {
      if (det(m) > 0 || isReflection(m)) continue;
      const turn = mul(m, INVERT); // −m is a turn about the same axis by t + 180°
      if (trace(turn) > 3 - 1e-9) continue; // the inversion
      const a = axisOf(turn);
      const r = mul(reflection(a), m); // m = reflection(a) · r
      if (g.keys.has(key(r))) continue;
      const t = Math.acos(Math.max(-1, Math.min(1, (trace(r) - 1) / 2)));
      // The smallest such turn.
      if (Math.abs(t - Math.PI / g.n) > 1e-6) continue;
      // The sense of the turn about a.
      const sense = Math.sign(dot(axisOf(r), a)) || 1;
      return { axis: a, angle: sense * t, matrix: m };
    }
    return null;
  }

  // A fundamental domain: as many neighbouring triangles of the
  // kaleidoscope as there are cosets, none two the same under the group.
  // Returns the triangles' matrices and the edges round the outside, as
  // pairs of corners.
  function domain(g) {
    if (g.domainCache) return g.domainCache;
    const K = kaleidoscope(g.triple);
    const want = K.elements.length / g.order;
    const chosen = [I];
    const queue = [I];
    const sameOrbit = (m, d) => g.keys.has(key(mul(m, transpose(d))));
    for (let head = 0; head < queue.length && chosen.length < want; head++) {
      for (const s of K.tri.mirrors) {
        const m = mul(queue[head], s);
        if (chosen.some((d) => key(d) === key(m))) continue;
        if (chosen.some((d) => sameOrbit(m, d))) continue;
        chosen.push(m);
        queue.push(m);
        if (chosen.length >= want) break;
      }
    }
    const keys = new Set(chosen.map(key));
    const edges = [];
    const { corners } = K.tri;
    for (const d of chosen) {
      K.tri.mirrors.forEach((s, side) => {
        if (keys.has(key(mul(d, s)))) return;
        const [u, v] = [corners[(side + 1) % 3], corners[(side + 2) % 3]];
        edges.push([apply(d, u), apply(d, v)]);
      });
    }
    // A point well inside, for the motif: the middle of the triangles' middles.
    const middle = normalize(chosen.reduce((s, d) => add(s, apply(d, K.tri.incentre)), [0, 0, 0]));
    const centre = chosen.length === 1 ? K.tri.incentre : middle;
    g.domainCache = { triangles: chosen, edges, centre };
    return g.domainCache;
  }

  // Where the motif goes: the point, a frame of the plane touching the
  // sphere there, and a radius (half the distance to the nearest copy of
  // the point, so copies of the motif never overlap).
  function home(g) {
    if (g.homeCache) return g.homeCache;
    const c = domain(g).centre;
    let nearest = Math.PI;
    for (const m of g.elements) {
      const d = angle(c, apply(m, c));
      if (d > 1e-6) nearest = Math.min(nearest, d);
    }
    const { e1, e2 } = frame(c);
    g.homeCache = { centre: c, e1, e2, r: Math.min(0.75, nearest / 2) };
    return g.homeCache;
  }

  // A frame of the tangent plane at c: e1, e2 with e1 × e2 = c.
  function frame(c) {
    const ref = Math.abs(c[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
    const e1 = normalize(cross(ref, c));
    const e2 = cross(c, e1);
    return { e1, e2 };
  }
  // From the plane touching the sphere at c to the sphere, keeping distances
  // from c and directions (the "exponential map"), and back again.
  function toSphere(h, [x, y]) {
    const r = Math.hypot(x, y);
    if (r < 1e-12) return h.centre;
    const s = Math.sin(r) / r;
    return normalize(add(scale(h.centre, Math.cos(r)), add(scale(h.e1, x * s), scale(h.e2, y * s))));
  }
  function fromSphere(h, v) {
    const c = dot(v, h.centre);
    const t = [dot(v, h.e1), dot(v, h.e2)];
    const s = Math.hypot(t[0], t[1]);
    if (s < 1e-12) return [0, 0];
    const r = Math.atan2(s, c);
    return [(t[0] / s) * r, (t[1] / s) * r];
  }

  // ---- Cutting spherical polygons -------------------------------------------------

  // Keeps the part of a polygon (unit vectors, short edges) on the side
  // x·n ≥ 0 of a plane through the centre. dir is +1 if the polygon goes
  // anticlockwise seen from outside, −1 if clockwise: where it leaves the
  // half and comes back, the new edge follows the plane's great circle the
  // way the polygon goes round (any length, in short steps).
  function clip(poly, n, dir = 1, step = 0.12) {
    const len = poly.length;
    if (!len) return poly;
    const d = poly.map((v) => dot(v, n));
    const start = d.findIndex((x) => x >= 0);
    if (start < 0) return [];
    if (d.every((x) => x >= 0)) return poly;
    const out = [];
    let exit = null;
    for (let s = 0; s < len; s++) {
      const i = (start + s) % len, j = (i + 1) % len;
      const a = poly[i], b = poly[j], da = d[i], db = d[j];
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) {
        const t = da / (da - db);
        const p = normalize(add(a, scale(sub(b, a), t)));
        if (da >= 0) { out.push(p); exit = p; } else {
          if (exit) {
            const tangent = normalize(scale(cross(n, exit), dir));
            let th = Math.atan2(dot(p, tangent), dot(p, exit));
            if (th < 0) th += 2 * Math.PI;
            const steps = Math.ceil(th / step);
            for (let k = 1; k < steps; k++) {
              const f = (k * th) / steps;
              out.push(add(scale(exit, Math.cos(f)), scale(tangent, Math.sin(f))));
            }
          }
          out.push(p);
          exit = null;
        }
      }
    }
    return out;
  }
  // Breaks long edges into steps no longer than `step` (radians).
  function subdivide(poly, step = 0.1, closed = true) {
    const out = [];
    const last = closed ? poly.length : poly.length - 1;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      out.push(a);
      if (i >= last) continue;
      const b = poly[(i + 1) % poly.length];
      const t = angle(a, b);
      const steps = Math.ceil(t / step);
      if (steps <= 1) continue;
      const s = Math.sin(t);
      for (let k = 1; k < steps; k++) {
        const f = (k * t) / steps;
        out.push(add(scale(a, Math.sin(t - f) / s), scale(b, Math.sin(f) / s)));
      }
    }
    return out;
  }
  // Which way a polygon goes round, seen from outside: +1 anticlockwise.
  function orientation(poly) {
    let c = [0, 0, 0];
    for (const v of poly) c = add(c, v);
    let s = 0;
    for (let i = 0; i < poly.length; i++) s += dot(cross(poly[i], poly[(i + 1) % poly.length]), c);
    return s >= 0 ? 1 : -1;
  }

  // ---- Tiles: the region nearest each copy of a seed --------------------------------

  // seeds: unit vectors. Returns { cells: [{ polygon, index, seed }], orbit }
  // with one cell per seed (anticlockwise, short edges); every copy of a
  // cell by the group is a tile.
  function tiles(g, seeds) {
    const pts = [];
    const seen = new Set();
    seeds.forEach((s, index) => {
      for (const m of g.elements) {
        const p = apply(m, s);
        const k = vkey(p);
        if (seen.has(k)) continue;
        seen.add(k);
        pts.push({ p, index });
      }
    });
    const cells = [];
    seeds.forEach((s, index) => {
      const others = pts.filter((q) => angle(q.p, s) > 1e-7);
      if (!others.length) return;
      // Start from the hemisphere facing away from the nearest copy.
      const nearest = others.reduce((b, q) => (angle(q.p, s) < angle(b.p, s) ? q : b));
      const m0 = normalize(sub(s, nearest.p));
      const { e1, e2 } = frame(m0);
      let poly = [];
      for (let k = 0; k < 72; k++) {
        const t = (k * 2 * Math.PI) / 72;
        poly.push(add(scale(e1, Math.cos(t)), scale(e2, Math.sin(t))));
      }
      for (const q of others) {
        if (q === nearest) continue;
        poly = clip(poly, normalize(sub(s, q.p)), 1);
        if (!poly.length) break;
      }
      // Corners where the cell's sides meet only, then short steps between.
      cells.push({ polygon: simplify(poly), index, seed: s });
    });
    return { cells, orbit: pts };
  }
  // Leaves out repeated points, then breaks long edges into short steps.
  // (Only points closer than 1e-9 to the one before go: thinning out points
  // in a line lost real corners next to near-duplicate points.)
  function simplify(poly) {
    const out = poly.filter((v, i) => i === 0 || angle(v, poly[i - 1]) > 1e-9);
    while (out.length > 3 && angle(out[0], out.at(-1)) <= 1e-9) out.pop();
    return subdivide(out.length >= 3 ? out : poly, 0.1);
  }

  // ---- Uniform polyhedra (Wythoff's construction) -------------------------------------

  // The seed: { type: 'v' (at the corner of order n), 'e' (on the side
  // opposite that corner, equally far from its two other sides) or 'i' (the
  // incentre), n }. With two corners of order n, a seed at a corner goes at
  // the later one, a seed on a side opposite the earlier one, as for the
  // hyperbolic tilings.
  function seedPoint(tri, seed) {
    if (seed.type === 'i') return tri.incentre;
    const k = seed.type === 'v' ? tri.orders.lastIndexOf(seed.n) : tri.orders.indexOf(seed.n);
    if (seed.type === 'v') return tri.corners[k];
    const nVW = tri.normals[(k + 1) % 3], nVU = tri.normals[(k + 2) % 3], nUW = tri.normals[k];
    const p = normalize(cross(sub(nVU, nVW), nUW));
    return dot(p, tri.incentre) > 0 ? p : scale(p, -1);
  }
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
  const POLYGON = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 8: 'octagon', 10: 'decagon' };
  const polygonName = (n, plural) => `${POLYGON[n] || `${n}-gon`}${plural ? 's' : ''}`;
  const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
  // "Three pentagons at every corner", "a triangle and two hexagons at every corner".
  function describe(faces) {
    const kinds = [...new Set(faces)].sort((x, y) => x - y);
    const parts = kinds.map((n) => {
      const k = faces.filter((f) => f === n).length;
      return k === 1 ? `${n === 8 ? 'an' : 'a'} ${polygonName(n)}` : `${NUMBER[k] || k} ${polygonName(n, true)}`;
    });
    return `${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]} at every corner`;
  }
  const SOLIDS = {
    '3.3.3': ['tetrahedron', 'regular'], '4.4.4': ['cube', 'regular'], '3.3.3.3': ['octahedron', 'regular'],
    '5.5.5': ['dodecahedron', 'regular'], '3.3.3.3.3': ['icosahedron', 'regular'],
    '3.6.6': ['truncated tetrahedron', 'Archimedean'], '3.4.3.4': ['cuboctahedron', 'Archimedean'],
    '3.8.8': ['truncated cube', 'Archimedean'], '4.6.6': ['truncated octahedron', 'Archimedean'],
    '3.4.4.4': ['rhombicuboctahedron', 'Archimedean'], '4.6.8': ['truncated cuboctahedron', 'Archimedean'],
    '3.5.3.5': ['icosidodecahedron', 'Archimedean'], '3.10.10': ['truncated dodecahedron', 'Archimedean'],
    '5.6.6': ['truncated icosahedron, a football', 'Archimedean'], '3.4.5.4': ['rhombicosidodecahedron', 'Archimedean'],
    '4.6.10': ['truncated icosidodecahedron', 'Archimedean'],
    '3.4.4': ['triangular prism', 'prism'], '4.4.5': ['pentagonal prism', 'prism'], '4.4.6': ['hexagonal prism', 'prism'], '4.4.8': ['octagonal prism', 'prism'],
  };
  // The kaleidoscopes the browser shows, and the n of the prisms.
  const UNIFORM_TRIPLES = [[3, 3, 2], [4, 3, 2], [5, 3, 2], [3, 2, 2], [5, 2, 2], [6, 2, 2], [8, 2, 2]];

  // The uniform polyhedra of a kaleidoscope whose full symmetry is that
  // kaleidoscope: seeds on a line of symmetry of an isosceles triangle are
  // left out (they belong to a bigger kaleidoscope), and so is anything
  // with fewer than three faces at a corner.
  const uniformCache = new Map();
  function uniformTilings(t) {
    const k = t.join('');
    if (uniformCache.has(k)) return uniformCache.get(k);
    const [a, b, c] = t;
    const iso = a === b || b === c || a === c;
    const apex = iso ? (a === b ? c : b === c ? a : b) : null;
    const distinct = [...new Set(t)].sort((x, y) => y - x);
    const seeds = [...distinct.map((n) => ({ type: 'v', n })), ...distinct.map((n) => ({ type: 'e', n })), { type: 'i' }];
    const out = [];
    const seen = new Set();
    for (const seed of seeds) {
      if (iso && (seed.type === 'i' || seed.n === apex)) continue;
      const raw = arrangement(t, seed);
      if (raw.length < 3) continue;
      const faces = canonical(raw);
      const name = faces.join('.');
      if (seen.has(name) || !SOLIDS[name]) continue;
      seen.add(name);
      const [solid, kind] = SOLIDS[name];
      const regular = new Set(faces).size === 1;
      out.push({ id: `${k}:${seed.type}${seed.n || ''}`, triple: k, orders: [...t], seed, faces, name, solid, kind, regular, everyday: describe(faces) });
    }
    uniformCache.set(k, out);
    return out;
  }
  const UNIFORM = () => UNIFORM_TRIPLES.flatMap(uniformTilings);
  const uniformById = (id) => {
    const m = /^(\d+):([vei])(\d*)$/.exec(String(id));
    if (!m) return null;
    const t = UNIFORM_TRIPLES.find((x) => x.join('') === m[1]);
    return t ? uniformTilings(t).find((u) => u.id === id) || null : null;
  };
  // The group whose kaleidoscope a uniform polyhedron is drawn in.
  const uniformGroup = (u) => {
    const t = u.orders;
    if (t[1] === 2 && t[2] === 2 && t[0] !== 2) return group('*22n', t[0]);
    return group(`*${t.join('')}`);
  };

  // Every face of a uniform polyhedron, as a polygon of unit vectors going
  // anticlockwise seen from outside, with its number of sides, and the
  // polyhedron's corners (the seed's copies).
  const facesCache = new Map();
  function uniformFaces(u) {
    if (facesCache.has(u.id)) return facesCache.get(u.id);
    const K = kaleidoscope(u.orders);
    const P = seedPoint(K.tri, u.seed);
    const vertices = [];
    const vseen = new Set();
    for (const m of K.elements) { const p = apply(m, P); const k = vkey(p); if (!vseen.has(k)) { vseen.add(k); vertices.push(p); } }
    // The face round each corner of the starting triangle (the seed's copies
    // under the turns and mirrors at that corner), then its copies.
    const faces = [];
    const cseen = new Set();
    K.tri.corners.forEach((V, corner) => {
      const pts = [];
      const seen = new Set();
      for (const m of K.elements) {
        if (angle(apply(m, V), V) > 1e-7) continue;
        const p = apply(m, P);
        const k = vkey(p);
        if (!seen.has(k)) { seen.add(k); pts.push(p); }
      }
      if (pts.length < 3) return;
      const { e1, e2 } = frame(V);
      pts.sort((p, q) => Math.atan2(dot(p, e2), dot(p, e1)) - Math.atan2(dot(q, e2), dot(q, e1)));
      for (const m of K.elements) {
        const c = apply(m, V);
        const k = vkey(c);
        if (cseen.has(k)) continue;
        cseen.add(k);
        const corners = pts.map((p) => apply(m, p));
        faces.push({ centre: c, corners: det(m) > 0 ? corners : corners.reverse(), sides: pts.length, corner });
      }
    });
    const out = { faces, vertices, seed: P };
    facesCache.set(u.id, out);
    return out;
  }

  root.Sphere = {
    dot, cross, add, sub, scale, length, normalize, angle,
    I, mul, apply, transpose, det, rotation, reflection, turnOnto, orthonormal, key, vkey, closure, axisOf, normalOf, isReflection, trace,
    triangle, kaleidoscope, N_MIN, N_MAX, FAMILIES, POLYHEDRAL, KINDS, POLY_KINDS, FAMILY_KINDS, group, byId,
    axes, mirrors, rotoreflection, domain, home, frame, toSphere, fromSphere,
    clip, subdivide, orientation, tiles,
    seedPoint, arrangement, canonical, describe, SOLIDS, UNIFORM_TRIPLES, uniformTilings, UNIFORM, uniformById, uniformGroup, uniformFaces,
  };
  if (typeof module === 'object') module.exports = root.Sphere;
})(globalThis);
