// The 17 wallpaper groups, the 7 frieze groups and the rosette groups (patterns
// about a single point): their operations, where their symmetry elements lie,
// and a fundamental domain for each.
//
// Every group is written the way the International Tables for Crystallography
// write it: a lattice (two basis vectors) and, in fractional coordinates of the
// conventional cell, one operation for each way a copy of the motif can sit in
// that cell. "-x+1/2,y+1/2" sends the point (x, y) to (-x + 1/2, y + 1/2). The
// whole group is those operations followed by any whole-cell translation; for
// the two centred groups the half-cell centring is listed as operations too.
//
// The page draws with Cartesian coordinates, in units of the first lattice vector,
// so everything is converted to that once. The rotation centres, mirrors and glide
// lines are not typed in by hand: they are worked out from the operations, so they
// cannot disagree with the pattern.
(function (root) {
  'use strict';

  const S3 = Math.sqrt(3);
  const TAU = 2 * Math.PI;
  const NEAR = 1e-7; // two numbers this close count as equal

  const LATTICES = {
    oblique: { name: 'Oblique', cell: 'parallelogram', a: [1, 0], b: [0.3, 0.85] },
    rectangular: { name: 'Rectangular', cell: 'rectangle', a: [1, 0], b: [0, 0.7] },
    centred: { name: 'Centred rectangular', cell: 'rectangle with an extra lattice point in the middle', a: [1, 0], b: [0, 0.8] },
    square: { name: 'Square', cell: 'square', a: [1, 0], b: [0, 1] },
    hexagonal: { name: 'Hexagonal', cell: 'rhombus of two equilateral triangles', a: [1, 0], b: [-0.5, S3 / 2] },
  };

  const P4 = ['x,y', '-x,-y', '-y,x', 'y,-x'];
  const P3 = ['x,y', '-y,x-y', '-x+y,-x'];
  const P6 = [...P3, '-x,-y', 'y,-x+y', 'x-y,x'];
  const M3A = ['-y,-x', '-x+y,y', 'x,x-y']; // the mirrors of p3m1
  const M3B = ['y,x', 'x-y,-y', '-x,-x+y']; // the mirrors of p31m

  // Text is kept short: one line of what to look for, how the group differs from
  // its neighbours, and an everyday example where there is a well known one.
  const GROUPS = [
    {
      id: 'p1', full: 'p1', orbifold: 'o', lattice: 'oblique',
      ops: ['x,y'],
      domain: [[0, 0], [1, 0], [1, 1], [0, 1]],
      look: 'Only translations. Every copy of the motif faces the same way, and there are no turns, mirrors or glides.',
      compare: [['p2', 'adds half turns, so copies alternate between upright and upside down.'],
        ['pg', 'adds glides, so half the copies are mirror images.']],
    },
    {
      id: 'p2', full: 'p2', orbifold: '2222', lattice: 'oblique',
      ops: ['x,y', '-x,-y'],
      domain: [[0, 0], [0.5, 0], [0.5, 1], [0, 1]],
      look: 'Half-turn (2-fold) centres, four different kinds: at the cell corners, the middle of each side and the middle of the cell. Copies are upright or upside down; none is a mirror image.',
      compare: [['p1', 'has no half turns: every copy faces the same way.'],
        ['pgg', 'keeps the half turns and adds glides in two directions.'],
        ['pmm', 'adds mirrors through every half-turn centre.']],
    },
    {
      id: 'pm', full: 'p1m1', orbifold: '**', lattice: 'rectangular',
      ops: ['x,y', '-x,y'],
      domain: [[0, 0], [0.5, 0], [0.5, 1], [0, 1]],
      look: 'Parallel mirror lines, all one way, and nothing else. Each copy has its mirror image beside it, and the pairs stack in straight rows.',
      compare: [['cm', 'also has mirrors one way, but its rows are staggered, which puts glide lines halfway between the mirrors.'],
        ['pg', 'has glide lines where pm has mirrors: the reflected copy is shifted half a step along the line.']],
    },
    {
      id: 'pg', full: 'p1g1', orbifold: '××', lattice: 'rectangular',
      ops: ['x,y', '-x,y+1/2'],
      domain: [[0, 0], [0.5, 0], [0.5, 1], [0, 1]],
      look: 'Parallel glide lines and nothing else: reflect across the line, then slide half a step along it, like a trail of footprints. No mirrors and no turns.',
      compare: [['pm', 'has true mirrors: the reflected copy is directly opposite, not shifted along.'],
        ['pgg', 'has glides in two directions, which brings in half turns.']],
    },
    {
      id: 'cm', full: 'c1m1', orbifold: '*×', lattice: 'centred',
      ops: ['x,y', '-x,y', 'x+1/2,y+1/2', '-x+1/2,y+1/2'],
      domain: [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]],
      look: 'Parallel mirrors with glide lines halfway between them. The rows of mirror pairs are staggered by half a step, so the lattice is centred.',
      compare: [['pm', 'also has mirrors one way, but no glides between them: its rows line up.'],
        ['cmm', 'adds a second set of mirrors at right angles, and half turns.']],
    },
    {
      id: 'pmm', full: 'p2mm', orbifold: '*2222', lattice: 'rectangular',
      ops: ['x,y', '-x,-y', '-x,y', 'x,-y'],
      domain: [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]],
      look: 'Mirrors in two directions at right angles, cutting the plane into rectangles. Every half-turn centre is where two mirrors cross.',
      compare: [['cmm', 'also has mirrors both ways, but has further half-turn centres in the middle of the mirror rectangles, off every mirror.'],
        ['pmg', 'has mirrors in one direction only, with glides the other way.']],
    },
    {
      id: 'pmg', full: 'p2mg', orbifold: '22*', lattice: 'rectangular',
      ops: ['x,y', '-x,-y', '-x+1/2,y', 'x+1/2,-y'],
      domain: [[0.25, 0], [0.75, 0], [0.75, 0.5], [0.25, 0.5]],
      look: 'Mirrors in one direction and glide lines at right angles to them. The half-turn centres sit on the glide lines, halfway between mirrors.',
      compare: [['pmm', 'has mirrors both ways and half-turn centres on them.'],
        ['pgg', 'has glides both ways and no mirrors at all.']],
    },
    {
      id: 'pgg', full: 'p2gg', orbifold: '22×', lattice: 'rectangular',
      ops: ['x,y', '-x,-y', '-x+1/2,y+1/2', 'x+1/2,-y+1/2'],
      domain: [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]],
      look: 'Glide lines in two directions at right angles, and half-turn centres that lie off every glide line. No mirrors. Herringbone brickwork has this symmetry.',
      compare: [['pmg', 'turns one set of glides into mirrors.'],
        ['p2', 'has the half turns without any glides.']],
    },
    {
      id: 'cmm', full: 'c2mm', orbifold: '2*22', lattice: 'centred',
      ops: ['x,y', '-x,-y', '-x,y', 'x,-y', '-x+1/2,-y+1/2', 'x+1/2,y+1/2', '-x+1/2,y+1/2', 'x+1/2,-y+1/2'],
      domain: [[0, 0], [0.5, 0], [0, 0.5]],
      look: 'Mirrors in two directions at right angles, with half-turn centres where they cross and more in the middle of each mirror rectangle, plus glides between the mirrors. Ordinary brick walls have this symmetry.',
      compare: [['pmm', 'has every half-turn centre on the mirrors, and no glides.'],
        ['cm', 'has the mirrors in one direction only.']],
    },
    {
      id: 'p4', full: 'p4', orbifold: '442', lattice: 'square',
      ops: P4,
      domain: [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]],
      look: 'Quarter-turn (4-fold) centres, with half-turn centres between them, and no mirrors. The motif appears in four orientations, all turned, none reflected: a pinwheel look.',
      compare: [['p4m', 'adds mirrors through every quarter-turn centre.'],
        ['p4g', 'adds mirrors that miss the quarter-turn centres.']],
    },
    {
      id: 'p4m', full: 'p4mm', orbifold: '*442', lattice: 'square',
      ops: [...P4, '-x,y', 'x,-y', 'y,x', '-y,-x'],
      domain: [[0, 0], [0.5, 0], [0.5, 0.5]],
      look: 'Quarter-turn centres with mirrors through them in four directions: along both sides of the square and both diagonals. Every rotation centre lies on mirrors. A chessboard has this symmetry.',
      compare: [['p4g', 'also has quarter turns and mirrors, but its mirrors miss the quarter-turn centres and run only two ways.'],
        ['p4', 'has the turns without any mirrors.']],
    },
    {
      id: 'p4g', full: 'p4gm', orbifold: '4*2', lattice: 'square',
      ops: [...P4, '-x+1/2,y+1/2', 'x+1/2,-y+1/2', 'y+1/2,x+1/2', '-y+1/2,-x+1/2'],
      domain: [[0, 0], [0.5, 0], [0, 0.5]],
      look: 'Quarter-turn centres that lie off the mirrors. The mirrors run two ways and make squares with a quarter-turn centre in the middle and half-turn centres at the corners. Basket-weave tiling has this symmetry.',
      compare: [['p4m', 'has mirrors passing through every quarter-turn centre, in four directions.'],
        ['p4', 'has no mirrors.']],
    },
    {
      id: 'p3', full: 'p3', orbifold: '333', lattice: 'hexagonal',
      ops: P3,
      domain: [[0, 0], [2 / 3, 1 / 3], [1, 1], [1 / 3, 2 / 3]],
      look: 'Three different kinds of third-turn (3-fold) centres and nothing else: no mirrors and no half turns. The motif appears in three orientations.',
      compare: [['p6', 'adds half turns, which make some 3-fold centres 6-fold.'],
        ['p3m1', 'and p31m add mirrors.']],
    },
    {
      id: 'p3m1', full: 'p3m1', orbifold: '*333', lattice: 'hexagonal',
      ops: [...P3, ...M3A],
      domain: [[0, 0], [2 / 3, 1 / 3], [1 / 3, 2 / 3]],
      look: 'Third-turn centres and mirrors in three directions, with every 3-fold centre on mirrors. The mirrors cut the plane into equilateral triangles with a 3-fold centre at each corner.',
      compare: [['p31m', 'also has 3-fold centres and mirrors three ways, but some of its 3-fold centres sit in the middle of mirror triangles, off every mirror.'],
        ['p6m', 'adds half turns.']],
    },
    {
      id: 'p31m', full: 'p31m', orbifold: '3*3', lattice: 'hexagonal',
      ops: [...P3, ...M3B],
      domain: [[0, 0], [1, 0], [2 / 3, 1 / 3]],
      look: 'Mirrors in three directions meeting at some of the 3-fold centres; the other 3-fold centres sit in the middle of mirror triangles, on no mirror at all.',
      compare: [['p3m1', 'has every 3-fold centre on mirrors.'],
        ['p6m', 'adds half turns.']],
    },
    {
      id: 'p6', full: 'p6', orbifold: '632', lattice: 'hexagonal',
      ops: P6,
      domain: [[0, 0], [0.5, 0], [2 / 3, 1 / 3], [0.5, 0.5]],
      look: 'Sixth-turn (6-fold) centres, with 3-fold and 2-fold centres between them, and no mirrors. The motif appears in six orientations, all turned.',
      compare: [['p6m', 'adds mirrors through every rotation centre.'],
        ['p3', 'has only the third turns.']],
    },
    {
      id: 'p6m', full: 'p6mm', orbifold: '*632', lattice: 'hexagonal',
      ops: [...P6, ...M3A, ...M3B],
      domain: [[0, 0], [0.5, 0], [2 / 3, 1 / 3]],
      look: 'The most symmetric group: 6-, 3- and 2-fold centres, all on mirrors, which run in six directions. Twelve copies of the motif meet around each 6-fold centre. A honeycomb has this symmetry.',
      compare: [['p6', 'has the turns without mirrors.'],
        ['p3m1', 'and p31m have mirrors three ways but no half turns.']],
    },
  ];

  // The 7 frieze groups: patterns that repeat along one direction only, as in
  // a border. Each is a strip |y| <= STRIP around the x axis, repeating every
  // step of 1 along x. They are built with the same machinery as the wallpaper
  // groups, on a "lattice" whose second vector is so long that its other copies
  // of the strip lie far outside any view: so x is a fraction of a step, and y
  // is a fraction of FAR. The operations below keep the strip, and
  // their y parts are written in plain units (y, -y), which is the same thing.
  // Fundamental domains are given in the plane, in plain units.
  const STRIP = 0.4; // half the height of the strip
  const FAR = 1000;
  LATTICES.frieze = { name: 'Frieze', cell: 'a slice of the strip one step long', a: [1, 0], b: [0, FAR] };
  const H = STRIP;
  const FRIEZES = [
    {
      id: 'f-p1', label: 'p1', full: 'p111', usual: 'p1', orbifold: '∞∞', nickname: 'hop',
      ops: ['x,y'],
      domain: [[0, -H], [1, -H], [1, H], [0, H]],
      look: 'Only slides along the strip. Every copy faces the same way: no mirrors, no glides and no half turns.',
      compare: [['f-p11g', 'adds a glide: copies alternate above and below the middle line, flipped, like footprints.'],
        ['f-p2', 'adds half turns: copies alternate upright and upside down.']],
    },
    {
      id: 'f-p11g', label: 'p11g', full: 'p11g', usual: 'p11g', orbifold: '∞×', nickname: 'step',
      ops: ['x,y', 'x+1/2,-y'],
      domain: [[0, -H], [0.5, -H], [0.5, H], [0, H]],
      look: 'A glide along the middle line: flip top to bottom and slide half a step, like a trail of footprints. No mirrors and no turns.',
      compare: [['f-p11m', 'has a true mirror along the middle: the flipped copy is straight below, not shifted along.'],
        ['f-p2mg', 'adds mirrors across the strip, and half turns between them.']],
    },
    {
      id: 'f-p1m1', label: 'p1m1', full: 'p1m1', usual: 'p1m1', orbifold: '*∞∞', nickname: 'sidle',
      ops: ['x,y', '-x,y'],
      domain: [[0, -H], [0.5, -H], [0.5, H], [0, H]],
      look: 'Mirrors across the strip, and nothing else. Each copy stands beside its mirror image, side by side.',
      compare: [['f-p2mm', 'adds a mirror along the middle of the strip.'],
        ['f-p2mg', 'keeps the mirrors across and adds a glide along the middle, with half turns.']],
    },
    {
      id: 'f-p2', label: 'p2', full: 'p211', usual: 'p2', orbifold: '22∞', nickname: 'spinning hop',
      ops: ['x,y', '-x,-y'],
      domain: [[0, -H], [0.5, -H], [0.5, H], [0, H]],
      look: 'Half-turn centres on the middle line, two kinds: copies alternate upright and upside down. No mirrors and no glides.',
      compare: [['f-p1', 'has no half turns: every copy faces the same way.'],
        ['f-p2mg', 'keeps the half turns and adds mirrors across the strip, with a glide along it.']],
    },
    {
      id: 'f-p2mg', label: 'p2mg', full: 'p2mg', usual: 'p2mg', orbifold: '2*∞', nickname: 'spinning sidle',
      ops: ['x,y', '-x,-y', '-x+1/2,y', 'x+1/2,-y'],
      domain: [[0.25, 0], [0.75, 0], [0.75, H], [0.25, H]],
      look: 'Mirrors across the strip and a glide along its middle, with half-turn centres halfway between the mirrors. Copies go up, down, up, down, mirrored each time.',
      compare: [['f-p2mm', 'has a true mirror along the middle where this has a glide, and its half turns sit on the mirrors.'],
        ['f-p1m1', 'has the mirrors across but no glide and no half turns.']],
    },
    {
      id: 'f-p11m', label: 'p11m', full: 'p11m', usual: 'p11m', orbifold: '∞*', nickname: 'jump',
      ops: ['x,y', 'x,-y'],
      domain: [[0, 0], [1, 0], [1, H], [0, H]],
      look: 'A mirror along the middle of the strip: the bottom half is the top half reflected. No mirrors across and no turns.',
      compare: [['f-p11g', 'has a glide where this has the mirror: the reflected copy is shifted half a step.'],
        ['f-p2mm', 'adds mirrors across the strip as well.']],
    },
    {
      id: 'f-p2mm', label: 'p2mm', full: 'p2mm', usual: 'p2mm', orbifold: '*22∞', nickname: 'spinning jump',
      ops: ['x,y', '-x,-y', '-x,y', 'x,-y'],
      domain: [[0, 0], [0.5, 0], [0.5, H], [0, H]],
      look: 'The most symmetric frieze: a mirror along the middle and mirrors across the strip. Every half-turn centre is where two mirrors cross.',
      compare: [['f-p2mg', 'turns the middle mirror into a glide, which moves the half turns off the mirrors.'],
        ['f-p11m', 'has only the mirror along the middle.']],
    },
  ].map((spec) => ({ ...spec, lattice: 'frieze', frieze: true }));

  // "-x+1/2" -> [-1, 0, 0.5]: the multiples of x and y, and the constant.
  function parseComponent(text) {
    const out = [0, 0, 0];
    const term = /([+-]?)(\d+\/\d+|\d+|x|y)/gy;
    const source = text.replace(/\s+/g, '');
    let used = 0;
    let match;
    while ((match = term.exec(source))) {
      const sign = match[1] === '-' ? -1 : 1;
      const what = match[2];
      if (what === 'x') out[0] += sign;
      else if (what === 'y') out[1] += sign;
      else {
        const [p, q] = what.split('/');
        out[2] += sign * Number(p) / (q ? Number(q) : 1);
      }
      used = term.lastIndex;
    }
    if (used !== source.length || !source) throw new Error(`Cannot read "${text}"`);
    return out;
  }

  function parseOperation(text) {
    const parts = text.split(',');
    if (parts.length !== 2) throw new Error(`Cannot read "${text}"`);
    const [x, y] = parts.map(parseComponent);
    return { m: [x[0], x[1], y[0], y[1]], t: [x[2], y[2]] };
  }

  // An isometry x -> R x + t, stored as R = [[a, b], [c, d]] and t = [e, f].
  const apply = (op, [x, y]) => [op.a * x + op.b * y + op.e, op.c * x + op.d * y + op.f];
  const compose = (p, q) => ({ // p after q
    a: p.a * q.a + p.b * q.c, b: p.a * q.b + p.b * q.d,
    c: p.c * q.a + p.d * q.c, d: p.c * q.b + p.d * q.d,
    e: p.a * q.e + p.b * q.f + p.e, f: p.c * q.e + p.d * q.f + p.f,
  });
  const IDENTITY = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

  function toCartesian(lattice, { m, t }) {
    const [ax, ay] = lattice.a;
    const [bx, by] = lattice.b;
    const det = ax * by - bx * ay;
    // B M B^-1, where B has the basis vectors as columns.
    const [m11, m12, m21, m22] = m;
    const p11 = ax * m11 + bx * m21, p12 = ax * m12 + bx * m22;
    const p21 = ay * m11 + by * m21, p22 = ay * m12 + by * m22;
    const i11 = by / det, i12 = -bx / det, i21 = -ay / det, i22 = ax / det;
    return {
      a: p11 * i11 + p12 * i21, b: p11 * i12 + p12 * i22,
      c: p21 * i11 + p22 * i21, d: p21 * i12 + p22 * i22,
      e: ax * t[0] + bx * t[1], f: ay * t[0] + by * t[1],
    };
  }

  function build(spec) {
    const lattice = spec.latticeShape || LATTICES[spec.lattice];
    const [ax, ay] = lattice.a;
    const [bx, by] = lattice.b;
    const fracOps = spec.ops.map(parseOperation);
    const ops = fracOps.map((op) => {
      const cart = toCartesian(lattice, op);
      cart.det = cart.a * cart.d - cart.b * cart.c;
      return cart;
    });
    const toWorld = ([u, v]) => [u * ax + v * bx, u * ay + v * by];
    const det = ax * by - bx * ay;
    const toFrac = ([x, y]) => [(x * by - bx * y) / det, (ax * y - x * ay) / det];
    // Translations in the group: whole cells, and the centring if there is one.
    const centrings = ops.filter((op) => op.det > 0 && Math.abs(op.a - 1) < NEAR && Math.abs(op.b) < NEAR
      && (Math.abs(op.e) > NEAR || Math.abs(op.f) > NEAR)).map((op) => [op.e, op.f]);
    const group = {
      ...spec,
      latticeName: lattice.name,
      cellShape: lattice.cell,
      a: lattice.a,
      b: lattice.b,
      cellArea: Math.abs(det),
      fracOps,
      ops,
      centrings,
      toWorld,
      toFrac,
      domainWorld: spec.frieze ? spec.domain.map((p) => [...p]) : spec.domain.map(toWorld),
      strip: spec.frieze ? STRIP : undefined,
      mirrored: ops.filter((op) => op.det < 0).length,
    };
    group.primitiveCopies = ops.length / (1 + centrings.length);
    const periods = new Map();
    group.periodAlong = (phi) => {
      const key = Math.round(phi * 1e6);
      if (!periods.has(key)) periods.set(key, shortestAlong(group, Math.cos(phi), Math.sin(phi)));
      return periods.get(key);
    };
    return group;
  }

  // The shortest translation of the group that points along (ux, uy).
  function shortestAlong(group, ux, uy) {
    let best = Infinity;
    for (const [cx, cy] of [[0, 0], ...group.centrings]) {
      for (let i = -6; i <= 6; i++) {
        for (let j = -6; j <= 6; j++) {
          const x = i * group.a[0] + j * group.b[0] + cx;
          const y = i * group.a[1] + j * group.b[1] + cy;
          const length = Math.hypot(x, y);
          if (length > NEAR && Math.abs(x * uy - y * ux) < 1e-6) best = Math.min(best, length);
        }
      }
    }
    return best;
  }

  // The operation op followed by the translation i a + j b.
  function shifted(group, op, i, j) {
    return {
      ...op,
      e: op.e + i * group.a[0] + j * group.b[0],
      f: op.f + i * group.a[1] + j * group.b[1],
    };
  }

  // The range of whole-cell steps (i, j) whose cells can reach a box in the
  // plane, given how far beyond the cell the drawing can stretch (in cells).
  function cellRange(group, { x0, y0, x1, y1 }, spill = [0, 1, 0, 1]) {
    const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(group.toFrac);
    const us = corners.map((c) => c[0]);
    const vs = corners.map((c) => c[1]);
    return {
      i0: Math.floor(Math.min(...us) - spill[1]), i1: Math.ceil(Math.max(...us) - spill[0]),
      j0: Math.floor(Math.min(...vs) - spill[3]), j1: Math.ceil(Math.max(...vs) - spill[2]),
    };
  }

  // What one operation is: a translation, a rotation about a point, or a
  // reflection in a line followed by a slide along it (a glide when the slide is
  // not a translation of the pattern, otherwise a plain mirror).
  function classify(group, op) {
    if (op.det > 0) {
      if (Math.abs(op.a - 1) < NEAR && Math.abs(op.c) < NEAR) return { kind: 'translation', v: [op.e, op.f] };
      // The fixed point solves (I - R) p = t.
      const m11 = 1 - op.a, m12 = -op.b, m21 = -op.c, m22 = 1 - op.d;
      const det = m11 * m22 - m12 * m21;
      const x = (op.e * m22 - m12 * op.f) / det;
      const y = (m11 * op.f - m21 * op.e) / det;
      const angle = Math.atan2(op.c, op.a);
      return { kind: 'rotation', x, y, angle, order: Math.round(TAU / Math.abs(angle)) };
    }
    // R reflects in the line at angle phi; [ux, uy] runs along it, [nx, ny] across.
    let phi = Math.atan2(op.c, op.a) / 2;
    if (phi < -NEAR) phi += Math.PI;
    if (phi > Math.PI - NEAR) phi -= Math.PI;
    const ux = Math.cos(phi), uy = Math.sin(phi);
    const nx = -uy, ny = ux;
    const along = op.e * ux + op.f * uy;
    const offset = (op.e * nx + op.f * ny) / 2; // the line is n . p = offset
    const period = group.periodAlong(phi);
    const slide = Number.isFinite(period) ? along - period * Math.round(along / period) : along;
    const glide = Math.abs(slide) < 1e-6 ? 0 : Math.abs(slide);
    return { kind: glide ? 'glide' : 'mirror', phi, offset, along, glide, u: [ux, uy], n: [nx, ny] };
  }

  // Every rotation centre, mirror and glide line that meets the box. A point
  // fixed by several rotations is given the largest order, as is usual.
  function symmetryElements(group, box) {
    // Shifting an operation by a translation t moves its element: a turn's
    // centre c needs t = (I - R)(c - c0), a mirror or glide line needs
    // t·n = 2 (offset - offset0). So each operation is tried with the shifts
    // in the box's image under its own map (2I for reflections), plus a cell
    // spare. A rosette does not repeat: its operations are all there is.
    const corners0 = [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]];
    const rangeFor = (op) => {
      if (group.rosette) return { i0: 0, i1: 0, j0: 0, j1: 0 };
      const L = op.det < 0 ? [2, 0, 0, 2] : [1 - op.a, -op.b, -op.c, 1 - op.d];
      const t = corners0.map(([x, y]) => [L[0] * x + L[1] * y, L[2] * x + L[3] * y]);
      const xs = t.map((p) => p[0]), ys = t.map((p) => p[1]);
      return cellRange(group, { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }, [-1, 2, -1, 2]);
    };
    const pad = 1e-6;
    const centres = new Map();
    const mirrors = new Map();
    const glides = new Map();
    const corners = [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]];
    for (const base of group.ops) {
      if (base.det > 0 && Math.abs(base.a - 1) < NEAR && Math.abs(base.c) < NEAR) continue; // a translation
      const range = rangeFor(base);
      for (let i = range.i0; i <= range.i1; i++) {
        for (let j = range.j0; j <= range.j1; j++) {
          const element = classify(group, shifted(group, base, i, j));
          if (element.kind === 'translation') continue;
          if (element.kind === 'rotation') {
            const { x, y, order } = element;
            if (x < box.x0 - pad || x > box.x1 + pad || y < box.y0 - pad || y > box.y1 + pad) continue;
            const key = `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`;
            const old = centres.get(key);
            if (!old || old.order < order) centres.set(key, { x, y, order });
            continue;
          }
          const { phi, offset, n, u, glide } = element;
          const across = corners.map(([x, y]) => x * n[0] + y * n[1]);
          if (offset < Math.min(...across) - pad || offset > Math.max(...across) + pad) continue;
          const key = `${Math.round(phi * 1e5)}:${Math.round(offset * 1e5)}`;
          const line = { phi, offset, u, n, glide };
          if (glide) {
            const old = glides.get(key);
            if (!old || old.glide > glide) glides.set(key, line);
          } else mirrors.set(key, line);
        }
      }
    }
    for (const key of mirrors.keys()) glides.delete(key);
    return { centres: [...centres.values()], mirrors: [...mirrors.values()], glides: [...glides.values()] };
  }

  const onLine = (p, line) => Math.abs(p[0] * line.n[0] + p[1] * line.n[1] - line.offset) < 1e-6;

  // The facts the identification flowchart asks about, read from the elements
  // around one cell.
  function features(group) {
    const [cx, cy] = group.frieze ? [0.5, 0] : group.rosette ? [0, 0] : group.toWorld([0.5, 0.5]);
    const reach = 1.6;
    const elements = symmetryElements(group, { x0: cx - reach, y0: cy - reach, x1: cx + reach, y1: cy + reach });
    const inner = elements.centres.filter((c) => Math.abs(c.x - cx) < 1 && Math.abs(c.y - cy) < 1);
    const maxRotation = Math.max(1, ...elements.centres.map((c) => c.order));
    const directions = new Set(elements.mirrors.map((m) => Math.round(m.phi * 1e4)));
    const onMirror = {};
    for (const order of new Set(inner.map((c) => c.order))) {
      const these = inner.filter((c) => c.order === order);
      if (these.length) onMirror[order] = these.every((c) => elements.mirrors.some((m) => onLine([c.x, c.y], m)));
    }
    const counts = {};
    for (const c of elements.centres) {
      const [u, v] = group.toFrac([c.x, c.y]);
      if (u > -NEAR && u < 1 - NEAR && v > -NEAR && v < 1 - NEAR) counts[c.order] = (counts[c.order] || 0) + 1;
    }
    return {
      maxRotation,
      mirror: elements.mirrors.length > 0,
      glide: elements.glides.length > 0,
      mirrorDirections: directions.size,
      glideDirections: new Set(elements.glides.map((g) => Math.round(g.phi * 1e4))).size,
      onMirror,
      centresPerCell: counts,
      // For friezes: a mirror across the strip, and one along it.
      mirrorAcross: elements.mirrors.some((m) => Math.abs(m.u[0]) < 1e-6),
      mirrorAlong: elements.mirrors.some((m) => Math.abs(m.u[1]) < 1e-6),
    };
  }

  // The middle of the largest circle inside a convex polygon, and its radius.
  function incircle(polygon) {
    const n = polygon.length;
    const edges = polygon.map((p, k) => {
      const q = polygon[(k + 1) % n];
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return { p, nx: (p[1] - q[1]) / length, ny: (q[0] - p[0]) / length };
    });
    // Orient the normals inwards.
    const mid = polygon.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
    for (const e of edges) {
      if ((mid[0] - e.p[0]) * e.nx + (mid[1] - e.p[1]) * e.ny < 0) { e.nx = -e.nx; e.ny = -e.ny; }
    }
    const clearance = (x, y) => Math.min(...edges.map((e) => (x - e.p[0]) * e.nx + (y - e.p[1]) * e.ny));
    let xs = polygon.map((p) => p[0]), ys = polygon.map((p) => p[1]);
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let best = { x: mid[0], y: mid[1], r: clearance(mid[0], mid[1]) };
    for (let round = 0; round < 8; round++) {
      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        for (let j = 0; j <= steps; j++) {
          const x = x0 + (x1 - x0) * i / steps;
          const y = y0 + (y1 - y0) * j / steps;
          const r = clearance(x, y);
          if (r > best.r + 1e-12) best = { x, y, r };
        }
      }
      const w = (x1 - x0) / 6, h = (y1 - y0) / 6;
      x0 = best.x - w; x1 = best.x + w; y0 = best.y - h; y1 = best.y + h;
    }
    return best;
  }

  const groups = GROUPS.map(build);
  const friezes = FRIEZES.map(build);
  const byId = Object.fromEntries([...groups, ...friezes].map((g) => [g.id, g]));
  for (const g of [...groups, ...friezes]) g.home = incircle(g.domainWorld);

  // The rosette groups: symmetry about a single point, as in a rose window, a
  // hubcap or a flower. There is one of each kind for every n: Cn has only the
  // n turns about the centre (orbifold n), Dn adds n mirrors through it
  // (orbifold *n). There are infinitely many, so the page offers n = 1 to 12.
  // They have no translations at all, so their operations are written straight
  // in the plane (a turn of 72° has no place in any lattice's coordinates). The
  // pattern is a single rosette of radius ROSETTE_R about the origin; one
  // mirror runs straight up the page, and the fundamental domain is a wedge
  // from it, one turn wide for Cn and half that for Dn.
  const ROSETTE_R = 1;
  const ROSETTE_MAX = 12;
  const ROSETTE_MIRROR = Math.PI / 2; // the direction of the first mirror
  const turnOp = (t) => ({ a: Math.cos(t), b: -Math.sin(t), c: Math.sin(t), d: Math.cos(t), e: 0, f: 0, det: 1 });
  const mirrorOp = (phi) => ({ a: Math.cos(2 * phi), b: Math.sin(2 * phi), c: Math.sin(2 * phi), d: -Math.cos(2 * phi), e: 0, f: 0, det: -1 });

  function buildRosette(type, n) {
    const dihedral = type === 'd';
    const ops = [];
    for (let k = 0; k < n; k++) ops.push(turnOp((TAU * k) / n));
    if (dihedral) for (let k = 0; k < n; k++) ops.push(mirrorOp(ROSETTE_MIRROR + (Math.PI * k) / n));
    // The wedge, to the rim of the rosette. For C1 it is the whole disc.
    const width = (dihedral ? Math.PI : TAU) / n;
    const whole = width > TAU - NEAR;
    const steps = Math.max(8, Math.ceil((96 * width) / TAU));
    const domain = whole ? [] : [[0, 0]];
    for (let k = 0; k <= (whole ? steps - 1 : steps); k++) {
      const t = ROSETTE_MIRROR + (width * k) / steps;
      domain.push([ROSETTE_R * Math.cos(t), ROSETTE_R * Math.sin(t)]);
    }
    const label = `${type.toUpperCase()}${n}`;
    // A 1-fold "corner" is not written, so D1 is just *, and C1 has no name.
    const orbifoldSymbols = n > 1 ? (dihedral ? ['*', String(n)] : [String(n)]) : (dihedral ? ['*'] : []);
    const g = {
      id: `r-${type}${n}`, label, rosette: true, type, n, lattice: 'point',
      full: label, orbifold: orbifoldSymbols.join('') || 'none', orbifoldSymbols,
      latticeName: 'No', cellShape: 'none: the pattern does not repeat',
      a: [1, 0], b: [0, 1], toWorld: ([u, v]) => [u, v], toFrac: ([x, y]) => [x, y],
      cellArea: Infinity, fracOps: [], ops, centrings: [],
      domain, domainWorld: domain.map((p) => [...p]), radius: ROSETTE_R, wedge: whole ? null : [ROSETTE_MIRROR, ROSETTE_MIRROR + width],
      mirrored: dihedral ? n : 0, primitiveCopies: ops.length,
      periodAlong: () => Infinity, // no slide of any length
      ...rosetteText(type, n),
    };
    g.home = incircle(g.domainWorld);
    return g;
  }

  // Only these turns fit a lattice (the crystallographic restriction), so only
  // these rosettes can be the symmetry at a point of a repeating pattern.
  const CRYSTAL_TURNS = [1, 2, 3, 4, 6];
  // Where each of those sits in a wallpaper group, and what to say about it.
  const IN_WALLPAPER = {
    c1: ['p1', 'repeats a pattern with no symmetry across the plane by slides alone: every point of it is a C1 point.'],
    c2: ['p2', 'repeats across the plane, and each of its half-turn centres is a C2 point.'],
    c3: ['p3', 'repeats across the plane, and each of its 3-fold centres is a C3 point.'],
    c4: ['p4', 'repeats across the plane, and each of its 4-fold centres is a C4 point.'],
    c6: ['p6', 'repeats across the plane, and each of its 6-fold centres is a C6 point.'],
    d1: ['pm', 'repeats across the plane in rows of mirror pairs: each point on one of its mirrors is a D1 point.'],
    d2: ['pmm', 'repeats across the plane: each point where two of its mirrors cross is a D2 point.'],
    d3: ['p3m1', 'repeats across the plane: each of its 3-fold centres, where three mirrors cross, is a D3 point.'],
    d4: ['p4m', 'repeats across the plane: each of its 4-fold centres, where four mirrors cross, is a D4 point.'],
    d6: ['p6m', 'repeats across the plane: each of its 6-fold centres, where six mirrors cross, is a D6 point.'],
  };
  const EXAMPLES = {
    c1: 'A hand, a comma, the letter F, most leaves',
    c2: 'The letters S, N and Z, the yin-yang symbol, a court card (a king reads the same upside down)',
    c3: 'The three-legged triskelion on the flag of the Isle of Man, a three-bladed propeller',
    c4: 'A paper windmill (pinwheel), a four-bladed fan',
    c5: 'A five-bladed fan, a hubcap with five curved spokes',
    c6: 'A six-bladed ship\'s propeller, a camera\'s iris',
    d1: 'A butterfly, a heart, a face, the letters A, M and T',
    d2: 'The letters H, I and X, a rectangle, an oval, a bow tie',
    d3: 'An equilateral triangle, a three-pointed star, a trefoil window',
    d4: 'A square, a plus sign, a four-pointed compass rose',
    d5: 'A starfish, a five-pointed star, an apple or wild-rose blossom, the centre of the Penrose tiling',
    d6: 'A snowflake, a hexagon, a hex nut, a cell of a honeycomb',
    d7: 'The outline of the British 20p and 50p coins',
    d8: 'An octagonal stop sign, an eight-pointed compass rose',
    d12: 'The twelve marks of a clock face, many rose windows',
  };
  const TURN_NAMES = { 2: 'a half turn', 3: 'a third of a turn', 4: 'a quarter turn', 6: 'a sixth of a turn' };

  // The panel's text for a rosette: what to look for, how it differs from its
  // neighbours, and everyday examples.
  function rosetteText(type, n) {
    const degrees = Math.round(3600 / n) / 10;
    const turn = `${degrees}°${TURN_NAMES[n] ? ` (${TURN_NAMES[n]})` : ''}`;
    const key = `${type}${n}`;
    const restriction = [null, `A ${n}-fold turn can never be a symmetry of a repeating pattern: only 1-, 2-, 3-, 4- and 6-fold turns can (the crystallographic restriction). So a rosette like this can sit in wallpaper, but never with its symmetry kept.`];
    const compare = [];
    let look;
    if (type === 'c') {
      look = n === 1
        ? 'No symmetry at all: only "do nothing" brings the pattern back onto itself. Any shape with no symmetry of its own has it.'
        : `${n} copies of the motif round one centre, all turned the same way and none reflected, like the blades of a fan. A turn of ${turn} brings it back onto itself. There are no mirrors.`;
      compare.push([`r-d${n}`, n === 1 ? 'adds a mirror line, so one half is the other half reflected.' : `adds ${n} mirror lines through the centre: half the copies become mirror images, a flower rather than a pinwheel.`]);
    } else {
      look = n === 1
        ? 'One mirror line and nothing else: one half is the other half reflected. No turn brings it back.'
        : `${n} mirror lines through one centre, and ${n}-fold turns about it: ${2 * n} copies of the motif, half of them mirror images, like the petals of a flower. A turn of ${turn} brings it back onto itself. ${n % 2
          ? 'A turn carries any mirror onto any other, so they are all alike.'
          : `The mirrors come in two kinds, ${n / 2} of each, taking turns round the centre: no turn carries one kind onto the other.`}`;
      compare.push([`r-c${n}`, n === 1 ? 'has no mirror, and so no symmetry at all.' : `keeps the ${n}-fold turns but has no mirrors: a pinwheel rather than a flower.`]);
    }
    if (IN_WALLPAPER[key]) compare.push(IN_WALLPAPER[key]);
    if (key === 'd5') compare.push(['penrose', 'never repeats, yet its centre is D5: five mirrors through a 5-fold centre, which no repeating pattern can have.']);
    if (!CRYSTAL_TURNS.includes(n)) compare.push(restriction);
    const examples = EXAMPLES[key] || (type === 'c'
      ? `Fan and turbine blades, wheels with ${n} curved spokes`
      : `Flowers with ${n} petals, wheels with ${n} straight spokes, rose windows`);
    return {
      look, compare, examples,
      crystal: CRYSTAL_TURNS.includes(n),
      inWallpaper: IN_WALLPAPER[key] ? IN_WALLPAPER[key][0] : null,
    };
  }

  const rosettes = [];
  for (const type of ['c', 'd']) for (let n = 1; n <= ROSETTE_MAX; n++) rosettes.push(buildRosette(type, n));
  for (const g of rosettes) byId[g.id] = g;
  // The rosette group of a type ('c' or 'd') and an n from 1 to ROSETTE_MAX.
  const rosette = (type, n) => byId[`r-${type}${Math.max(1, Math.min(ROSETTE_MAX, Math.round(n)))}`];

  // The same group on a lattice of another shape (a stays [1, 0]; b is given),
  // for a pattern whose cell has fixed proportions, such as an Archimedean
  // tiling. Its key tells it apart from the usual one, which has the same id.
  function variant(id, b) {
    const spec = GROUPS.find((s) => s.id === id);
    const base = LATTICES[spec.lattice];
    const g = build({ ...spec, latticeShape: { ...base, b } });
    g.key = `${id}@${b.map((v) => v.toFixed(6)).join(',')}`;
    g.home = incircle(g.domainWorld);
    return g;
  }

  root.Groups = {
    LATTICES, groups, friezes, rosettes, rosette, ROSETTE_R, ROSETTE_MAX, ROSETTE_MIRROR, STRIP, byId, parseOperation, apply, compose, IDENTITY, toCartesian,
    classify, shifted, cellRange, symmetryElements, features, incircle, onLine, variant,
  };
  if (typeof module === 'object') module.exports = root.Groups;
})(globalThis);
