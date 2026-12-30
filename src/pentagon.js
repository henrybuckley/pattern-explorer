// Penrose's first aperiodic tiling, P1 (1974): regular pentagons, five-pointed
// stars, "boats" (three points of a star) and thin "diamonds" (36° rhombs),
// all with edges of the same length. The pentagons come in three kinds, told
// apart by Penrose's matching rules: here by how many pentagons each one
// meets edge to edge (5, 3 or 2), so there are 6 kinds of tile in 4 shapes.
//
// Built by substitution: every tile is replaced by tiles φ² (2.618…) times
// smaller. The rules are a reimplementation of the pentagon Lindenmayer system
// in Andrew Stacey's TikZ "tilings" package (CTAN graphics/pgf/contrib/tilings,
// LaTeX Project Public License 1.3c). A child may stick out of its parent (a
// diamond's children do), but the children of neighbouring tiles then make the
// very same tile, so copies are merged. The tests check that the result
// covers the plane exactly once, edge to edge.
(function (root) {
  'use strict';

  const PHI = (1 + Math.sqrt(5)) / 2;
  const D = Math.PI / 180;
  const sind = (x) => Math.sin(x * D), cosd = (x) => Math.cos(x * D), tand = (x) => Math.tan(x * D);

  // Affine maps [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f.
  const mul = (A, B) => [
    A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5],
  ];
  const apply = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
  const rot = (deg) => [cosd(deg), sind(deg), -sind(deg), cosd(deg), 0, 0];
  const shift = (x, y) => [1, 0, 0, 1, x, y];
  const scale = (s) => [s, 0, 0, s, 0, 0];

  // The tiles, edge 1, in the package's own coordinates.
  const PENTAGON = [[0, 0], [cosd(108), sind(108)], [1 + cosd(72) + cosd(144), sind(72) + sind(144)], [1 + cosd(72), sind(72)], [1, 0]];
  const STAR = [[1, 0], [1 - cosd(36), -sind(36)], [1 - cosd(36) - cosd(108), -sind(36) - sind(108)], [cosd(108), -sind(108)],
    [-1 + 3 * cosd(108) + cosd(36), -sind(36) - sind(108)], [-1 + 2 * cosd(108) + cosd(36), -sind(36)], [-1 + 2 * cosd(108), 0],
    [2 * cosd(108), 0], [cosd(108), sind(108)], [0, 0]];
  const BOAT = [[-1 + 2 * cosd(108), 0], [2 * cosd(108), 0], [cosd(108), sind(108)], [0, 0], [1, 0], [1 - cosd(36), -sind(36)],
    [-1 + 2 * cosd(108) + cosd(36), -sind(36)]];
  const DIAMOND = [[0, 0], [cosd(18), sind(18)], [2 * cosd(18), 0], [cosd(18), -sind(18)]];

  // P, Q, R: pentagons next to 5, 3 and 2 pentagons; G star; B boat; D diamond.
  const TYPES = {
    P: { shape: 'pentagon', name: 'pentagon (5)', points: PENTAGON, place: (s) => mul(shift(-s / 2, -s * tand(54) / 2), scale(s)) },
    Q: { shape: 'pentagon', name: 'pentagon (3)', points: PENTAGON, place: (s) => mul(shift(-s / 2, -s * tand(54) / 2), scale(s)) },
    R: { shape: 'pentagon', name: 'pentagon (2)', points: PENTAGON, place: (s) => mul(shift(-s / 2, -s * tand(54) / 2), scale(s)) },
    G: { shape: 'star', name: 'star', points: STAR, place: (s) => mul(shift(s * cosd(72), s * tand(54) * cosd(72)), scale(s)) },
    B: { shape: 'boat', name: 'boat', points: BOAT, place: (s) => mul(shift(s * cosd(72), s * tand(54) * cosd(72)), scale(s)) },
    D: { shape: 'diamond', name: 'diamond', points: DIAMOND, place: (s) => mul(rot(90), mul(shift(-s * cosd(18), 0), scale(s))) },
  };
  const SHAPES = ['pentagon', 'star', 'boat', 'diamond'];

  // The substitution rules. [ ] save and restore the position; + * - _ >
  // turn by 72°, 144°, 288°, 216° and 180°; s shrinks the step by φ²; f, F, d
  // and e move up by set multiples of the step; a letter is a smaller tile.
  // (The package's "1", which only flips a colouring parity, is dropped.)
  const RULES = {
    P: '[s>P][sF+Q][+sF+Q][*sF+Q][-sF+Q][_sF+Q]',
    Q: '[s>P][+sFR][*sF*R][-sF+Q][_sF+Q][sF+Q][->fsD]',
    R: '[s>P][-sF+Q][+sF*R][*sFR][_sF*R][sFR][_>fsD][>fsD]',
    G: '[s>G][se[>d+R][eB]][+se[>d+R][eB]][-se[>d+R][eB]][*se[>d+R][eB]][_se[>d+R][eB]]',
    B: '[s>G][se[>d+R][eB]][+se[>d+R][eB]][-se[>d+R][eB]]',
    D: '[s>d+R][s>eG][seB]',
  };
  const TURN = { '+': 72, '*': 144, '-': 288, _: 216, '>': 180 };
  const UP = { f: tand(54) / 2, F: tand(54), d: tand(54) / 2 - tand(72) / 2 + sind(36), e: tand(54) * cosd(36) };

  // How often each shape looks the same as it turns, in steps of 36°.
  const PERIOD = { pentagon: 2, star: 2, boat: 10, diamond: 5 };

  // Every tile after `levels` substitutions of the starting tile `start`
  // (tiles of edge `size`, the first tile centred on the origin), as { type,
  // shape, points, centre, direction }, direction counting turns of 36° (up
  // to the shape's own symmetry). `keep(centre, reach)` may prune a whole
  // branch: everything it makes lies within `reach` of `centre`.
  function tiling(start = 'P', levels = 3, size = 1, keep = null) {
    const out = new Map();
    function grow(type, M, step, level) {
      // A tile's descendants stay within 2.5 of its edges of its centre (its
      // own tips reach 1.5; the overhang of all later children adds less).
      if (keep && !keep(apply(M, [0, 0]), 2.5 * step)) return;
      if (level === 0) {
        const T = mul(M, TYPES[type].place(step));
        const points = TYPES[type].points.map((p) => apply(T, p));
        const centre = points.reduce((s, p) => [s[0] + p[0] / points.length, s[1] + p[1] / points.length], [0, 0]);
        const k = `${type}|${Math.round(centre[0] * 1e5)},${Math.round(centre[1] * 1e5)}`;
        const shape = TYPES[type].shape;
        const turn = Math.round(Math.atan2(T[1], T[0]) / (Math.PI / 5));
        const direction = ((turn % PERIOD[shape]) + PERIOD[shape]) % PERIOD[shape];
        if (!out.has(k)) out.set(k, { type, shape, points, centre, direction });
        return;
      }
      const stack = [];
      let m = M, s = step;
      for (const ch of RULES[type]) {
        if (ch === '[') stack.push([m, s]);
        else if (ch === ']') [m, s] = stack.pop();
        else if (ch === 's') s /= PHI * PHI;
        else if (TURN[ch] !== undefined) m = mul(m, rot(TURN[ch]));
        else if (UP[ch] !== undefined) m = mul(m, shift(0, UP[ch] * s));
        else grow(ch, m, s, level - 1);
      }
    }
    grow(start, [1, 0, 0, 1, 0, 0], size * PHI ** (2 * levels), levels);
    return [...out.values()];
  }

  // The tiles that cover a disc of this radius about the centre: enough
  // levels that the disc is covered, and only tiles that reach it. How far
  // out the cover is whole, in edges of the first tile: a star's children
  // fill it out to its notches, but a pentagon's leave a gap (half a
  // diamond, whose other half would come from a neighbour) on each edge,
  // reaching in to a corner of the middle pentagon, φ² times smaller.
  const COVERED = { P: 1 / (2 * sind(36) * PHI * PHI), G: 1 / (2 * sind(36) * PHI) };
  function patch(start, radius, size) {
    let levels = 0;
    while (COVERED[start] * size * PHI ** (2 * levels) < radius) levels++;
    const tiles = tiling(start, levels, size, (c, reach) => Math.hypot(c[0], c[1]) - reach < radius);
    tiles.levels = levels;
    return tiles;
  }

  // The tiling from a pentagon or a star is carried onto itself by turns of
  // 72° about the centre and by the five mirrors at 18° + 36° k through it.
  const MIRROR_ANGLES = [0, 1, 2, 3, 4].map((k) => (Math.PI / 10) * (1 + 2 * k));
  const STARTS = { P: 'pentagon', G: 'star' };

  root.Pentagon = { PHI, TYPES, SHAPES, RULES, PERIOD, STARTS, MIRROR_ANGLES, COVERED, tiling, patch };
  if (typeof module === 'object') module.exports = root.Pentagon;
})(globalThis);
