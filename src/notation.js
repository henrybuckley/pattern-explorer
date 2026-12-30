// How the two names of each group are put together.
//
// The crystallographic (Hermann–Mauguin) name reads left to right: the kind
// of cell, the largest turn, then what lies across each of the lattice's main
// directions (m a mirror, g a glide, 1 nothing). The short name drops the 1s
// and anything that follows from the rest: p4gm is written p4g.
//
// Conway's orbifold name lists each kind of feature once: o for a pattern with
// only slides, a digit n for an n-fold centre on no mirror, * for a set of
// mirrors with the digits after it for the corners where those mirrors cross,
// and × for a glide that crosses no mirror. Each symbol has a cost, and for
// every wallpaper group the costs add up to exactly 2 (Conway's "magic
// theorem"); a total under 2 means a pattern around a single point instead
// (a rosette: n costs (n-1)/n, *n costs 1 + (n-1)/2n), and a total over 2 a
// pattern that only fits on the hyperbolic plane.
(function (root) {
  'use strict';

  // The lattice's main directions, in the order the name refers to them.
  const DIRECTIONS = {
    oblique: [],
    rectangular: ['the first side of the cell', 'the second side of the cell'],
    centred: ['the first side of the cell', 'the second side of the cell'],
    square: ['the sides of the square', 'its diagonals'],
    hexagonal: ['the sides of the cell', 'the long diagonals of the cell'],
  };
  const TURNS = { 1: 'no turns at all', 2: 'half turns (2-fold)', 3: 'third turns (3-fold)', 4: 'quarter turns (4-fold)', 6: 'sixth turns (6-fold)' };

  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  const fraction = (p, q) => {
    const g = gcd(p, q);
    return q / g === 1 ? String(p / g) : `${p / g}/${q / g}`;
  };

  // The parts of the full crystallographic name, each with what it says.
  function crystallographic(group) {
    if (group.frieze) return friezeName(group);
    if (group.rosette) return rosetteName(group);
    const match = /^([pc])([1-6])([mg1]*)$/.exec(group.full);
    if (!match) return null;
    const [, cell, digit, rest] = match;
    const parts = [
      { part: cell, meaning: cell === 'p' ? 'primitive cell: lattice points only at its corners' : 'centred cell: an extra lattice point in the middle of the rectangle' },
      { part: digit, meaning: `the largest turn: ${TURNS[digit]}` },
    ];
    const directions = DIRECTIONS[group.lattice];
    [...rest].forEach((symbol, k) => {
      const where = directions[k];
      const meaning = symbol === 'm' ? `mirror lines crossing ${where} at right angles`
        : symbol === 'g' ? `glide lines crossing ${where} at right angles`
          : `nothing special across ${where}`;
      parts.push({ part: symbol, meaning });
    });
    return { full: group.full, short: group.id, parts };
  }

  // A frieze's name has four places: p, then 1 or 2 for the largest turn, then
  // what lies across the strip (m for mirrors at right angles to it, 1 for
  // none), then what lies along it (m a mirror along the middle, g a glide,
  // 1 nothing).
  function friezeName(group) {
    const match = /^p([12])([m1])([mg1])$/.exec(group.full);
    if (!match) return null;
    const [, digit, across, along] = match;
    return {
      full: group.full,
      short: group.usual || group.full,
      parts: [
        { part: 'p', meaning: 'a frieze: the pattern repeats along one direction only, in a strip' },
        { part: digit, meaning: `the largest turn: ${TURNS[digit]}` },
        { part: across, meaning: across === 'm' ? 'mirror lines across the strip, at right angles to it' : 'no mirrors across the strip' },
        { part: along, meaning: along === 'm' ? 'a mirror line along the middle of the strip' : along === 'g' ? 'a glide line along the middle of the strip' : 'nothing along the middle of the strip' },
      ],
    };
  }

  // A rosette's crystallographic name is its point group's: the largest turn n,
  // then m for mirrors through the centre. For an even n the mirrors come in
  // two kinds (through the corners of a regular n-gon, and through the
  // middles of its sides), so there is a second m: 4mm, 6mm. A lone mirror,
  // D1, is just m. The everyday names Cn and Dn (cyclic and dihedral) are
  // Schoenflies's.
  function rosetteName(group) {
    const { n, type } = group;
    const parts = [];
    if (type === 'd' && n === 1) parts.push({ part: 'm', meaning: 'one mirror line through the centre, and no turn' });
    else {
      parts.push({ part: String(n), meaning: n === 1 ? 'no turn at all: only "do nothing" brings it back' : `the turn: ${n}-fold, a turn of ${Math.round(3600 / n) / 10}° about the centre` });
      if (type === 'd') {
        parts.push({ part: 'm', meaning: n % 2 ? `mirror lines through the centre (${n} of them, all alike)` : `mirror lines through the centre (${n / 2} of them, all alike)` });
        if (n % 2 === 0) parts.push({ part: 'm', meaning: `a second kind of mirror line, halfway between the first (${n / 2} more): for an even n they are not alike` });
      }
    }
    const full = parts.map((p) => p.part).join('');
    return { full, short: full, parts, everyday: group.label };
  }

  // The parts of the orbifold name, each with what it says and its cost.
  // The name as a string, or as a list of symbols when a digit has more than
  // one figure (as for 12-fold patterns about a point).
  function orbifold(given) {
    const symbols = Array.isArray(given) ? given : [...given];
    const name = Array.isArray(given) ? given.join(given.some((s) => s.length > 1) ? ' ' : '') : given;
    const parts = [];
    let stars = 0;
    for (const symbol of symbols) {
      if (symbol === 'o') parts.push({ part: 'o', meaning: 'only slides: no turns, mirrors or glides', cost: [2, 1] });
      else if (symbol === '×') parts.push({ part: '×', meaning: 'a glide reflection that crosses no mirror', cost: [1, 1] });
      else if (symbol === '*') {
        stars++;
        parts.push({ part: '*', meaning: stars === 1 ? 'mirror lines' : 'a second set of mirror lines, separate from the first', cost: [1, 1] });
      } else if (symbol === '∞') {
        // A frieze, seen from far off, is a pattern whose turn centre has
        // gone off to the ends of the strip: an "∞-fold" centre, costing
        // (∞ - 1)/∞ = 1, or half that after a *.
        parts.push(stars
          ? { part: '∞', meaning: 'an end of the strip, far off, reached between mirrors: the pattern repeats along one direction only', cost: [1, 2] }
          : { part: '∞', meaning: 'an end of the strip, far off: the pattern repeats along one direction only, like an endless turn centre', cost: [1, 1] });
      } else {
        const n = Number(symbol);
        parts.push(stars
          ? { part: symbol, meaning: `a point where mirrors cross at ${180 / n}°, with ${n}-fold turns`, cost: [n - 1, 2 * n] }
          : { part: symbol, meaning: `a ${n}-fold rotation centre that lies on no mirror`, cost: [n - 1, n] });
      }
    }
    for (const p of parts) p.costText = fraction(...p.cost);
    // Add the costs as fractions over a common denominator.
    const q = parts.reduce((l, p) => (l * p.cost[1]) / gcd(l, p.cost[1]), 1);
    const sum = parts.reduce((s, p) => s + (p.cost[0] * q) / p.cost[1], 0);
    return { name, parts, total: sum / q, totalText: fraction(sum, q) };
  }

  // What a total cost says, by Conway's magic theorem.
  function verdict(total) {
    if (total < 2 - 1e-12) return 'point';
    if (total > 2 + 1e-12) return 'hyperbolic';
    return 'plane';
  }

  root.Notation = { crystallographic, orbifold, verdict, DIRECTIONS };
  if (typeof module === 'object') module.exports = root.Notation;
})(globalThis);
