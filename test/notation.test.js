'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/groups.js');
const N = require('../src/notation.js');
const P = require('../src/penrose.js');

test('every wallpaper group\'s orbifold costs add up to exactly 2', () => {
  for (const g of G.groups) {
    const o = N.orbifold(g.orbifold);
    assert.ok(Math.abs(o.total - 2) < 1e-12, `${g.id}: ${o.totalText}`);
    assert.equal(o.totalText, '2');
  }
});

test('the Penrose tiling\'s symmetry costs less than 2: a pattern about one point', () => {
  const o = N.orbifold(P.group.orbifold);
  assert.equal(o.totalText, '9/5');
});

test('every symbol of both names is explained, in order', () => {
  for (const g of G.groups) {
    const c = N.crystallographic(g);
    assert.equal(c.parts.map((p) => p.part).join(''), g.full, g.id);
    assert.equal(N.orbifold(g.orbifold).parts.map((p) => p.part).join(''), g.orbifold, g.id);
    for (const p of c.parts) assert.ok(p.meaning && !p.meaning.includes('undefined'), `${g.id} ${p.part}`);
  }
});

test('the names say where the mirrors are, matching the symmetry elements', () => {
  // An m in a direction's place means mirror lines at right angles to it.
  for (const g of G.groups) {
    const symbols = g.full.replace(/^[pc][1-6]/, '');
    const dirs = g.lattice === 'square' ? [g.a, [1, -1]] : g.lattice === 'hexagonal' ? [g.a, [1.5, -Math.sqrt(3) / 2]] : [g.a, g.b];
    const box = { x0: -1.5, y0: -1.5, x1: 1.5, y1: 1.5 };
    const { mirrors, glides } = G.symmetryElements(g, box);
    [...symbols].forEach((symbol, k) => {
      const [dx, dy] = dirs[k];
      const across = (line) => Math.abs(line.u[0] * dx + line.u[1] * dy) < 1e-6; // line at right angles to the direction
      if (symbol === 'm') assert.ok(mirrors.some(across), `${g.id}: no mirror for place ${k + 1}`);
      if (symbol === 'g') {
        assert.ok(glides.some(across), `${g.id}: no glide for place ${k + 1}`);
        assert.ok(!mirrors.some(across), `${g.id}: a mirror where the name says glide`);
      }
    });
  }
});

test('costs are shown as fractions', () => {
  assert.deepEqual(N.orbifold('*442').parts.map((p) => p.costText), ['1', '3/8', '3/8', '1/4']);
  assert.deepEqual(N.orbifold('4*2').parts.map((p) => p.costText), ['3/4', '1', '1/4']);
});
