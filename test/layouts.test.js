'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.Groups = require('../src/groups.js');
const Lay = require('../src/layouts.js');
const D = require('../src/design.js');

// Every layout at every proportion it offers.
const ALL = Lay.LAYOUTS.flatMap((l) => (l.ratios.length ? l.ratios : [1]).map((n) => ({ id: l.id, n })));
const name = ({ id, n }) => `${id} 1:${n}`;

const inside = (p, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

test('every layout is listed in the table of groups, in each of its proportions', () => {
  for (const c of ALL) assert.ok(Lay.KNOWN[c.id] && Lay.KNOWN[c.id][c.n], name(c));
  assert.equal(new Set(Lay.LAYOUTS.map((l) => l.id)).size, Lay.LAYOUTS.length, 'ids are different');
});

test('the tiles of one repeat have the area of the repeat', () => {
  for (const c of ALL) {
    const L = Lay.layout(c.id, c.n);
    const tiles = L.base.reduce((s, b) => s + Math.abs(Lay.area(b.pts)), 0);
    assert.ok(Math.abs(tiles - L.cellArea) < 1e-6 * L.cellArea, `${name(c)}: tiles ${tiles} cell ${L.cellArea}`);
  }
});

test('no gaps and no overlaps: every sample point lies in exactly one tile', () => {
  for (const c of ALL) {
    const tiles = Lay.patch(c.id, c.n, 16);
    let bad = 0;
    // An off-grid lattice of points over a 10 by 10 square, so no point lands on an edge by design.
    for (let x = -5.0137; x < 5; x += 0.1931) for (let y = -5.0071; y < 5; y += 0.1877) {
      const hits = tiles.filter((t) => inside([x, y], t.points)).length;
      if (hits !== 1) bad++;
    }
    assert.equal(bad, 0, `${name(c)}: ${bad} points in no tile or in two`);
  }
});

test('the groups found by searching are the ones in the table, for every way of colouring', () => {
  for (const c of ALL) {
    const found = Lay.colourings(c.id, c.n).map((m) => Lay.groupOf(c.id, c.n, m).id).join(' ');
    assert.equal(found, Lay.KNOWN[c.id][c.n], name(c));
  }
});

test('the moves of the group shown carry the layout onto itself', () => {
  // Independent of the search: each move of the app's group, taken into the
  // layout's plane through the frame, must carry each tile near the middle
  // exactly onto a tile of the same shape (all its corners on that tile's corners).
  const key = (p) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)}`;
  const sig = (pts) => pts.map(key).sort().join(';');
  for (const c of ALL) {
    const F = Lay.frameOf(c.id, c.n);
    const big = Lay.patch(c.id, c.n, 14);
    const have = new Map(big.map((t) => [sig(t.points), t.kind]));
    const near = big.filter((t) => Math.hypot(...t.centre) < 3);
    for (const op of F.group.ops) {
      const m = Lay.compose(F.T, Lay.compose(op, F.Ti));
      for (const t of near) {
        const to = sig(t.points.map((p) => Lay.apply(m, p)));
        assert.equal(have.get(to), t.kind, `${name(c)}: a move of ${F.group.id} misses a tile`);
      }
    }
  }
});

test('the group shown is the group in the table', () => {
  for (const c of ALL) {
    const shown = Lay.cell(c.id, c.n).group;
    assert.equal(shown.id, Lay.groupName(c.id, c.n), name(c));
  }
});

test('the cell drawn covers one repeat of the group: its tiles have the cell\'s area', () => {
  for (const c of ALL) {
    const cell = Lay.cell(c.id, c.n);
    const { a, b } = cell.group;
    const cellArea = Math.abs(a[0] * b[1] - a[1] * b[0]);
    const tiles = cell.polygons.reduce((s, p) => s + Math.abs(Lay.area(p.points)), 0);
    assert.ok(Math.abs(tiles - cellArea) < 1e-6, `${name(c)}: ${tiles} vs ${cellArea}`);
  }
});

test('layouts in a group are listed under that group', () => {
  assert.deepEqual(Lay.inGroup('pgg').map((x) => x.id).sort(), ['dhb', 'hb', 'hb90']);
  assert.ok(Lay.inGroup('p4m').some((x) => x.id === 'stack' && x.n === 1));
  assert.deepEqual(Lay.inGroup('p3'), []);
});

test('thumbnails are SVG with tiles in them', () => {
  for (const l of Lay.LAYOUTS) {
    const s = Lay.thumbnail(l.id);
    assert.match(s, /^<svg[^>]*>.*<polygon .*<\/svg>$/s, l.id);
  }
});

test('a layout design survives its link, which stays short', () => {
  const base = D.decode(D.encode({ group: 'p4m' }));
  for (const c of ALL) {
    const g = Lay.groupName(c.id, c.n);
    const d = {
      ...base, group: g, motif: 'lay', layout: c.id, layoutRatio: c.n, layoutColour: 'direction',
      layoutGrout: 0.13, layoutTurn: -135, palette: { index: 2, mode: 'copy', shift: 1, groutWidth: 0.01 }, finish: { id: 'oak', variation: 0.7 },
      offset: [0.25, -0.5], show: { lattice: true, domain: true, centres: true, mirrors: true, glides: true },
    };
    const code = D.encode(d);
    assert.ok(code.length < 128, `${name(c)}: ${code.length} characters`);
    const back = D.decode(code);
    for (const f of ['group', 'motif', 'layout', 'layoutRatio', 'layoutColour', 'layoutTurn', 'finish', 'palette', 'offset', 'show']) assert.deepEqual(back[f], d[f], `${name(c)} ${f}`);
    assert.ok(Math.abs(back.layoutGrout - 0.13) < 1e-9);
  }
});

test('links without a layout are unchanged: layout fields only appear for tile layouts', () => {
  assert.equal(D.encode({ group: 'p4m' }), 'v2-gEp4m');
  const plain = D.decode('v2-gEp4m');
  assert.equal(plain.motif, 'tiles');
  assert.equal(plain.layout, null);
  // Layout settings are left out of a link that does not show a layout.
  const d = { ...plain, group: 'pgg', layout: 'hb', layoutRatio: 3, layoutTurn: 30 };
  assert.doesNotMatch(D.encode(d), /Sl/);
});
