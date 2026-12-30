'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../src/design.js');

const SHOW_OFF = { lattice: false, domain: false, centres: false, mirrors: false, glides: false };
const SHOW_ALL = { lattice: true, domain: true, centres: true, mirrors: true, glides: true };
// What decode gives for anything left out.
const DEFAULTS = D.decode(D.encode({ group: 'p4m' }));

// A design as the app writes it, with the given fields changed.
const design = (fields) => ({ ...DEFAULTS, ...fields });

// Encodes, checks the code is a plain #name, decodes, and compares.
function roundTrip(d) {
  const code = D.encode(d);
  assert.match(code, /^v2-[A-Za-z0-9-]*$/, 'only letters, digits and hyphens pass through claude.ai');
  const back = D.decode(code);
  assert.ok(back, 'decodes');
  for (const [field, value] of Object.entries(d)) {
    if (value === undefined) continue;
    if (typeof value === 'number') assert.ok(Math.abs(back[field] - value) < 1e-9, `${field}: ${back[field]} vs ${value}`);
    else assert.deepEqual(back[field], value, field);
  }
  return code;
}

test('defaults: a bare group gives the app\'s starting values', () => {
  assert.equal(DEFAULTS.group, 'p4m');
  assert.equal(DEFAULTS.motif, 'tiles');
  assert.equal(DEFAULTS.tileShapes, 2);
  assert.deepEqual(DEFAULTS.offset, [0, 0]);
  assert.deepEqual(DEFAULTS.show, { ...SHOW_OFF, lattice: true });
  assert.equal(DEFAULTS.palette, null);
  assert.deepEqual(DEFAULTS.strokes, []);
  assert.equal(D.encode({ group: 'p4m' }), 'v2-gEp4m');
});

test('the code is the field list one character for one, and back', () => {
  const text = 'g=h-*237;hu=246:i;k=1,-2/3,4;m=F;o=-.5,.25';
  const code = D.toCode(text);
  assert.equal(code.length, text.length + 1, 'one extra character, for the capital F');
  assert.match(code, /^[A-Za-z0-9-]+$/);
  assert.equal(D.fromCode(code), text);
  assert.equal(D.toCode('a b'), null, 'a space cannot be carried');
  assert.equal(D.fromCode('aQ'), null);
  assert.equal(D.fromCode('aZ'), null);
});

test('wallpaper: tiles with a New design palette', () => {
  roundTrip(design({
    group: 'p4m', motif: 'tiles', tileShapes: 3, interlock: 0.75, angle: 213, size: 1.37, offset: [0.1234, -0.0679],
    palette: { index: 2, mode: 'mirror', shift: 2, groutWidth: 0.035 }, show: SHOW_OFF, zoom: 5.5,
  }));
});

test('wallpaper: a shape with overlays, drawn strokes and Colour mirror images off', () => {
  roundTrip(design({
    group: 'p31m', motif: 'bird', angle: 45.5, size: 0.8, colour: false,
    show: { lattice: true, domain: true, centres: true, mirrors: false, glides: true },
    strokes: [[[0.1, 0.2], [0.15, 0.25], [-0.3, 1.234]], [[2, -1]]],
  }));
  roundTrip(design({ group: 'pgg', motif: 'F' }));
});

test('wallpaper: no motif', () => {
  roundTrip(design({ group: 'pg', motif: '', strokes: [[[0, 0], [0.5, 0.5]]] }));
});

test('Archimedean tilings, including the cmm variant', () => {
  roundTrip(design({ group: 'cmm', motif: 'arch', arch: '3.3.3.4.4', archMode: true, archColour: 'direction', offset: [1.5, -2.25] }));
  roundTrip(design({ group: 'p6', motif: 'arch', arch: '3.3.3.3.6', archMode: true, palette: { index: 0, mode: 'shape', shift: 0, groutWidth: 0.02 } }));
});

test('friezes and rosettes', () => {
  roundTrip(design({ group: 'f-p2mg', motif: 'tiles', tileShapes: 1, palette: { index: 3, mode: 'copy', shift: 1, groutWidth: 0.01 } }));
  roundTrip(design({ group: 'r-d12', motif: 'tiles', tileShapes: 3, offset: [0.4, 0.1] }));
  roundTrip(design({ group: 'r-c5', motif: 'leaf', angle: 0 }));
});

test('Penrose and the others: rhombs, kites, P1, de Bruijn grid, hats, spectres', () => {
  const base = { group: 'penrose', motif: 'tiles' };
  roundTrip(design({ ...base, penroseKind: 'rhombs', penroseStart: 'star', penroseColour: 'halves', penroseArcs: true, penroseBend: 0.5, offset: [3.2, -1.1], zoom: 7 }));
  roundTrip(design({ ...base, penroseKind: 'kites', penroseAmmann: true, penroseBend: 1 }));
  roundTrip(design({ ...base, penroseKind: 'p1', penroseColour: 'direction' }));
  roundTrip(design({ ...base, penroseKind: 'grid', gridOrder: 7, gridShifts: [0.1, 0.22, 0.5, 0.73, 0.9, 0, 1], gridPenrose: false }));
  roundTrip(design({ ...base, penroseKind: 'hats', hatShape: 60, monoClusters: true, monoLevel: 3, penroseColour: 'cluster', palette: { index: 4, mode: 'shape', shift: 3, groutWidth: 0.02 } }));
  roundTrip(design({ ...base, penroseKind: 'spectres', spectreCurves: true, monoLevel: 2 }));
});

test('hyperbolic: triangle, middle, slide position and a uniform tiling', () => {
  const view = { w: [0.41234, -0.30001], theta: -2.71828, anti: false };
  roundTrip(design({ group: 'h-*237', motif: 'tiles', tileShapes: 1, hypCentre: 3, hypView: view, show: { ...SHOW_OFF, mirrors: true } }));
  roundTrip(design({ group: 'h-*246', motif: 'tiles', hypUniform: '246:i', hypCentre: 6, palette: { index: 10, mode: 'shape', shift: 1, groutWidth: 0.02 } }));
  roundTrip(design({ group: 'h-345', motif: 'F', hypCentre: 5, hypView: { ...view, anti: true }, strokes: [[[0.1, 0.1], [0.2, 0.15]]] }));
});

// The fullest design of each family that has no drawing: every setting away
// from its default, with the longest values the app can produce. claude.ai
// passes on only CLAUDE_MOST characters, so each must fit.
test('every family\'s fullest design without a drawing fits in a claude.ai link', () => {
  const common = {
    interlock: 0.125, angle: 359.75, size: 1.375, offset: [-12.3456, -12.3456], zoom: 11.5,
    palette: { index: 11, mode: 'checker', shift: 3, groutWidth: 0.035 }, show: { ...SHOW_ALL, lattice: false }, colour: false,
  };
  const fullest = {
    wallpaper: { group: 'p3m1', motif: 'bird', tileShapes: 3, ...common },
    archimedean: { group: 'cmm', motif: 'arch', arch: '3.3.3.4.4', archMode: true, archColour: 'direction', ...common },
    frieze: { group: 'f-p2mg', motif: 'leaf', tileShapes: 3, ...common },
    rosette: { group: 'r-d12', motif: 'flag', tileShapes: 3, ...common },
    penroseGrid: { group: 'penrose', ...common, penroseKind: 'grid', penroseStart: 'star', penroseColour: 'direction', gridOrder: 12, gridShifts: [0.125, 0.875, 0.375, 0.625, 0.999, 0.001], gridPenrose: false, penroseArcs: true, penroseAmmann: true, penroseBend: 0.55 },
    penroseRhombs: { group: 'penrose', ...common, penroseKind: 'kites', penroseStart: 'star', penroseColour: 'halves', penroseArcs: true, penroseAmmann: true, penroseBend: 0.55 },
    hats: { group: 'penrose', ...common, penroseKind: 'hats', penroseColour: 'cluster', monoClusters: true, monoLevel: 4, hatShape: 47.5 },
    spectres: { group: 'penrose', ...common, penroseKind: 'spectres', penroseColour: 'cluster', monoClusters: true, monoLevel: 5, spectreCurves: true },
    hyperbolic: { group: 'h-*237', motif: 'flag', tileShapes: 3, ...common, hypCentre: 3, hypView: { w: [-0.98765, -0.98765], theta: -3.14159, anti: true } },
    hypUniform: { group: 'h-*344', motif: 'tiles', ...common, hypCentre: 4, hypUniform: '344:e3', hypView: { w: [-0.98765, -0.98765], theta: -3.14159, anti: true } },
  };
  for (const [family, d] of Object.entries(fullest)) {
    const code = D.encode(d);
    assert.ok(code.length <= D.CLAUDE_MOST, `${family}: ${code.length} characters, ${code}`);
    assert.ok(D.decode(code), family);
  }
});

test('snap rounds to what the code keeps, so a snapped value comes back exactly', () => {
  // Each number in a design where it is used, and in its range.
  const where = {
    interlock: { group: 'p4m', motif: 'tiles' }, angle: { group: 'p4m', motif: 'F' }, size: { group: 'p4m', motif: 'F' },
    offset: { group: 'p4m' }, zoom: { group: 'p4m' }, turn: { group: 'p4m' },
    hatShape: { group: 'penrose', penroseKind: 'hats' }, penroseBend: { group: 'penrose', penroseKind: 'rhombs' },
    gridShifts: { group: 'penrose', penroseKind: 'grid', gridOrder: 5 },
  };
  assert.deepEqual(Object.keys(where).sort(), Object.keys(D.PLACES).sort());
  for (const [field, base] of Object.entries(where)) {
    for (const x of [0.123456789, 0.777777777, 1 / 3, 0.99995]) {
      const s = D.snap(field === 'zoom' ? x + 3 : x, field);
      const value = field === 'offset' ? [s, -s] : field === 'gridShifts' ? [s, s, s, s, s] : s;
      const d = D.decode(D.encode({ ...base, [field]: value }));
      assert.deepEqual(d[field], value, `${field} ${x}`);
    }
  }
  const v = D.snapView({ w: [0.123456789, -0.5], theta: 2.000004999, anti: 1 });
  assert.deepEqual(D.decode(D.encode({ group: 'h-*237', hypView: v })).hypView, v);
});

test('long drawings: many points stay exact to a ten-thousandth', () => {
  const stroke = Array.from({ length: 300 }, (_, k) => [Math.cos(k / 20) * 0.8, Math.sin(k / 13) * 0.6]);
  const back = D.decode(D.encode(design({ strokes: [stroke] })));
  back.strokes[0].forEach((p, k) => {
    assert.ok(Math.abs(p[0] - stroke[k][0]) <= 0.00005 + 1e-12);
    assert.ok(Math.abs(p[1] - stroke[k][1]) <= 0.00005 + 1e-12);
  });
});

test('a code inside a full link decodes too', () => {
  const code = D.encode(design({ group: 'p6m', angle: 90 }));
  assert.equal(D.decode(`https://claude.ai/artifact/abc#${code}`).angle, 90);
  assert.equal(D.decode(`#${code}`).angle, 90);
});

test('bad input gives null, never an error', () => {
  const bad = [undefined, null, 42, {}, '', '#', '#v2-', 'v2-', 'v3-gEp4m', '#v1:g=p4m', '#costs-emea', 'v2-!!!!',
    'v2-mEtiles', // no group first
    'v2-gEp4mQ', 'v2-gEp4mZ', 'v2-gE p4m', 'v2-' + 'a'.repeat(20000), '#settings',
    'v1-8rXjzQ6F9Bu5FlXhidEMPD4DkAQyTMZJg5Ga1zzP7dor3oU80rupVQS4DkAQySEAnT0SfA0', // the first version's codes
  ];
  for (const input of bad) assert.equal(D.decode(input), null, String(input).slice(0, 40));
});

test('bad fields are dropped one by one and take their defaults', () => {
  const text = 'g=p4m;n=9;i=7;a=abc;o=1,2,3;p=x,m,1,2;h=99;hv=1,2;k=zz;pk=q;m=bird;go=1e9;gs=1,x;s=9e9;t=-;ac=z;hu=a b';
  const d = D.decode('v2-' + D.toCode(text.replace(' ', '')));
  assert.ok(d);
  assert.equal(d.group, 'p4m');
  assert.equal(d.motif, 'bird', 'a good field is kept');
  assert.equal(d.tileShapes, 2);
  assert.equal(d.interlock, 0.5);
  assert.equal(d.angle, 20);
  assert.deepEqual(d.offset, [0, 0]);
  assert.equal(d.palette, null);
  assert.deepEqual(d.show, DEFAULTS.show);
  assert.deepEqual(d.hypView, DEFAULTS.hypView);
  assert.deepEqual(d.strokes, []);
  assert.equal(d.penroseKind, 'rhombs');
  assert.equal(d.archColour, 'shape');
  assert.equal(d.gridOrder, 5);
  assert.equal(d.gridShifts, null);
  assert.equal(d.size, 1);
  assert.equal(d.turn, 0);
  // A slide that would put the middle of the disc on its rim is refused.
  assert.deepEqual(D.decode('v2-' + D.toCode('g=h-*237;hv=.9,.9,0')).hypView, DEFAULTS.hypView);
});

test('decoded objects are fresh copies, so changing one never changes the defaults', () => {
  const a = D.decode(D.encode({ group: 'p1' }));
  a.offset[0] = 5;
  a.show.lattice = false;
  const b = D.decode(D.encode({ group: 'p1' }));
  assert.deepEqual(b.offset, [0, 0]);
  assert.equal(b.show.lattice, true);
});

test('an Escher design keeps its choice and its reshaped edges in a short code', () => {
  const E = require('../src/escher.js');
  for (const d of E.PRESETS) {
    const I = require('../src/isohedral.js');
    const group = I.byId[d.type].group;
    // One edge reshaped, the way the app writes it: only the changed edges.
    const [edge] = Object.keys(d.shapes);
    const changed = { [edge]: d.shapes[edge].map(([t, n]) => [t, Math.round((n + 0.05) * 1000) / 1000]) };
    const design = { group, motif: 'escher', escher: d.id, escherBends: changed, offset: [0, 0], zoom: d.zoom, turn: 0, show: {}, colour: true, strokes: [], palette: null };
    const code = D.encode(design);
    const back = D.decode(code);
    assert.equal(back.motif, 'escher');
    assert.equal(back.escher, d.id);
    assert.deepEqual(back.escherBends, changed);
    assert.ok(code.length <= 127, `${d.id}: ${code.length} characters`);
  }
  // An edge made straight is kept as an empty list.
  const back = D.decode(D.encode({ group: 'p1', motif: 'escher', escher: 'fox', escherBends: { 0: [] }, offset: [0, 0], zoom: 3, turn: 0, show: {}, colour: true, strokes: [] }));
  assert.deepEqual(back.escherBends, { 0: [] });
  // Other motifs leave the Escher fields out.
  assert.ok(!D.encode({ group: 'p1', motif: 'tiles', escher: 'fox', escherBends: { 0: [] }, offset: [0, 0], zoom: 3, turn: 0, show: {}, colour: true, strokes: [] }).includes('escher'));
});

test('a tiling type can be the Escher design, and an old link keeps its old edge numbers apart', () => {
  const code = D.encode({ group: 'p4g', motif: 'escher', escher: 'IH73', escherBends: { 0: [[0.3, 0.1]] }, offset: [0, 0], zoom: 2, turn: 0, show: {}, colour: true, strokes: [] });
  const back = D.decode(code);
  assert.equal(back.escher, 'IH73');
  assert.deepEqual(back.escherBends, { 0: [[0.3, 0.1]] });
  assert.ok(code.length <= 127);
  // The first version wrote 'eb', numbered as its own types were: read apart, so the app can map it.
  const old = D.decode('v2-gEp1SmEescherSebE0C6yC1oCciC-3cCg6C-82Ch8C-1eCkuC28CmsCuSzE3P5');
  assert.equal(old.escher, 'fish');
  assert.ok(old.escherShapes && !old.escherBends);
});
