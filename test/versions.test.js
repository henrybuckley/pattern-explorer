// The versions of a pattern in Discover (src/versions.js): between the named
// ones and the random ones, every setting of the full controls can come up.
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['groups', 'motifs', 'multigrid', 'archimedean', 'layouts', 'hyperbolic', 'sphere', 'isohedral', 'escher', 'menus', 'design', 'versions', 'discover']) require(`../src/${f}.js`);

// Random numbers that are the same every time.
const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const PALETTE = { name: 'Test', colours: ['#204060', '#a0c0e0', '#f0f0f0', '#50a090'], grout: '#ffffff', mode: 'shape', shift: 0, groutWidth: 0.02 };

// A state such as the app has once a pattern is picked, and what it lends to Versions.
function setUp(over, { ways = ['shape'], uniform = false } = {}) {
  const r = seeded(7);
  const state = {
    group: Groups.byId.p4m, motif: 'tiles', arch: '4.8.8', layout: 'hb', layoutRatio: 2, layoutColour: 'shape', layoutGrout: 0.06, layoutTurn: 0, escher: 'fish', escherShapes: null,
    tileShapes: 2, interlock: 0.5, angle: 20, size: 1, offset: [0, 0], strokes: [], colour: true, hypCentre: 7, sphN: 5,
    penroseKind: 'rhombs', penroseStart: 'sun', penroseArcs: false, penroseAmmann: false, penroseBend: 0, monoClusters: false, monoLevel: 1, hatShape: 30, spectreCurves: false,
    gridOrder: 5, gridShifts: { 5: Array(5).fill(0.2), 7: Array(7).fill(0.2), 8: Array(4).fill(0.5), 12: Array(6).fill(0.5) }, gridPenrose: true, palette: { ...PALETTE }, ...over,
  };
  const env = {
    state, r, home: () => ({ x: 0.2, y: 0.1, r: 0.1 }), nudge() { state.offset = [0.01, 0.02]; }, randomTiles() { Object.assign(state, { motif: 'tiles', tileShapes: 1 + Math.floor(r() * 3), angle: Math.floor(r() * 360) }); },
    ways: () => ways.map((id) => [id, id]), way: () => (state.palette ? state.palette.mode : 'shape'), setWay(id) { state.palette = { ...state.palette, mode: id }; },
    setN(n) { state.sphN = n; state.group = Sphere.group(state.group.kind, n); }, uniform: () => uniform, mirrors: () => true,
    layoutGroup: () => Groups.byId[Layouts.groupName(state.layout, state.layoutRatio)],
    proto: () => { const d = Escher.get(state.escher); return Isohedral.prototile(d.type, d.params, { place: d.place }); },
  };
  return { state, v: Versions(env) };
}
// Every value each setting takes in many random versions and all the named ones.
function reached(over, opts, times = 400) {
  const { state, v } = setUp(over, opts), base = v.now(), seen = {};
  const note = () => { for (const [k, x] of Object.entries({ ...state, ...state.palette })) (seen[k] ||= new Set()).add(typeof x === 'object' ? JSON.stringify(x) : x); };
  for (let k = 0; k < times; k++) { v.set(base); v.random(); note(); }
  for (const s of v.set(base) || v.named()) for (const x of s.items) { v.set(base); x.change(); note(); }
  return seen;
}
const has = (set, values) => { for (const x of values) assert.ok(set.has(x), `${x} is not among ${[...set].slice(0, 20)}`); };
const spans = (set, lo, hi, slack) => { const v = [...set]; assert.ok(Math.min(...v) <= lo + slack && Math.max(...v) >= hi - slack && Math.min(...v) >= lo && Math.max(...v) <= hi, `${Math.min(...v)} to ${Math.max(...v)}`); };

test('tiles: every number of shapes, ready-made shape, drawing, edge, turn, size and colouring comes up', () => {
  const s = reached({}, { ways: ['shape', 'mirror', 'copy', 'checker'] }, 1500);
  has(s.motif, ['tiles', '', ...Motifs.MOTIFS.map((m) => m.id)]);
  has(s.tileShapes, [1, 2, 3]);
  has(s.interlock, Array.from({ length: 21 }, (_, k) => k / 20));
  has(s.mode, ['shape', 'mirror', 'copy', 'checker']);
  has(s.colour, [true, false]);
  has(s.shift, [0, 1, 2, 3]);
  spans(s.angle, 0, 360, 5);
  spans(s.size, 0.3, 2.5, 0.1);
});

test('mirror images can be told apart or not, and the lines and marks under Show are left alone', () => {
  const show = { lattice: false, domain: false, centres: false, mirrors: false, glides: false };
  for (const start of [{}, { motif: 'bird' }, { group: Sphere.group('*nn', 5) }, { group: Hyperbolic.group('star', '245') }]) {
    const s = reached({ ...start, show });
    has(s.colour, [true, false]);
    assert.deepEqual([...s.show], [JSON.stringify(show)]);
  }
  const named = (over) => setUp(over).v.named().flatMap((x) => x.items).map((x) => x.name);
  assert.ok(named({ palette: null, colour: true }).includes('Mirror images the same colour'));
  assert.ok(named({ palette: null, colour: false }).includes('Mirror images in a second colour'));
  assert.ok(!named({}).some((x) => /^Mirror images (the|in)/.test(x)), 'offered where it would change nothing');
});

test('balls and discs: every number round, and every corner in the middle', () => {
  has(reached({ group: Sphere.group('*nn', 5) }).sphN, Array.from({ length: Sphere.N_MAX - Sphere.N_MIN + 1 }, (_, k) => k + Sphere.N_MIN));
  has(reached({ group: Hyperbolic.group('star', '245') }).hypCentre, [2, 4, 5]);
});

test('layouts: every proportion, joint and turn', () => {
  for (const l of Layouts.LAYOUTS) {
    const s = reached({ motif: 'lay', layout: l.id, layoutRatio: l.ratio }, {}, 120);
    if (l.ratios.length) has(s.layoutRatio, l.ratios);
  }
  const s = reached({ motif: 'lay' }, {}, 1500);
  has(s.layoutGrout, Array.from({ length: 21 }, (_, k) => k / 100));
  spans(s.layoutTurn, 0, 359, 10);
});

test('never repeating: every line, edge, shape, cluster and shift', () => {
  const group = { penrose: true };
  for (const penroseKind of ['rhombs', 'kites']) {
    const s = reached({ group, penroseKind });
    has(s.penroseArcs, [true, false]); has(s.penroseAmmann, [true, false]);
    has(s.penroseBend, Array.from({ length: 21 }, (_, k) => k / 20));
  }
  const hats = reached({ group, penroseKind: 'hats' }, {}, 1500);
  has(hats.hatShape, Array.from({ length: 91 }, (_, k) => k));
  has(hats.monoClusters, [true, false]); has(hats.monoLevel, [1, 2, 3]);
  has(reached({ group, penroseKind: 'spectres' }).spectreCurves, [true, false]);
  const grid = reached({ group, penroseKind: 'grid' });
  has(grid.gridPenrose, [true, false]);
  assert.ok(grid.gridShifts.size > 300);
});

test('Escher tiles: every bend that may change does, and no tile crosses itself', () => {
  for (const id of [...Escher.PRESETS.map((d) => d.id), ...Isohedral.TYPES.filter((_, k) => k % 4 === 0).map((t) => t.id)]) {
    const { state, v } = setUp({ motif: 'escher', escher: id }), base = v.now();
    const d = Escher.get(id), proto = Isohedral.prototile(d.type, d.params, { place: d.place });
    const bends = proto.edges.some((e) => e.role !== 'I');
    const made = new Set();
    for (let k = 0; k < 6; k++) { v.set(base); v.random(); if (state.escherShapes) assert.ok(Isohedral.valid(proto, state.escherShapes), id); made.add(JSON.stringify(state.escherShapes)); }
    if (bends) assert.ok(made.size > 3, `${id}: ${made.size}`);
  }
});

test('a version put back is the same, whatever the colours have become, and named ones change the pattern as picked', () => {
  const { state, v } = setUp({}, { ways: ['shape', 'mirror'] });
  const base = v.now();
  v.random();
  const one = v.now();
  v.set(base);
  assert.deepEqual(v.now(), base);
  state.palette = { ...state.palette, name: 'Other', colours: ['#000000', '#ffffff', '#ff0000'] };
  v.set(one);
  assert.equal(state.palette.name, 'Other');
  assert.ok(state.palette.shift < 3);
  const { look: _, ...rest } = v.now(), { look: __, ...wanted } = one;
  assert.deepEqual(rest, wanted);
});

test('versions have plain names, each once in its section', () => {
  const kinds = [[{}, { ways: ['mirror'] }], [{ group: Sphere.group('*nn', 5) }], [{ group: Hyperbolic.group('star', '237') }], [{ motif: 'escher' }],
    ...Layouts.LAYOUTS.map((l) => [{ motif: 'lay', layout: l.id, layoutRatio: l.ratio }]), ...['rhombs', 'kites', 'p1', 'grid', 'hats', 'spectres'].map((penroseKind) => [{ group: { penrose: true }, penroseKind }])];
  for (const [over, opts] of kinds) {
    const sections = setUp(over, opts).v.named();
    const ids = sections.flatMap((s) => s.items.map((x) => x.id));
    assert.equal(new Set(ids).size, ids.length);
    for (const s of sections) {
      assert.equal(new Set(s.items.map((x) => x.name)).size, s.items.length, s.name);
      for (const text of [s.name, ...s.items.map((x) => x.name)]) {
        assert.ok(text && !/undefined|null/.test(text), text);
        assert.doesNotMatch(text, /[*×∞{}]|symmetr|-fold|glide|rotat|rhomb|penrose|ammann|spectre|lattice|orbifold|hyperbol/i);
      }
    }
  }
});

test('shapes stand out from what they lie on', () => {
  const { state, v } = setUp({ palette: { ...PALETTE, colours: ['#fdfdfd', '#fafafa', '#204060'], mode: 'shape' } }), base = v.now();
  for (let k = 0; k < 200; k++) {
    v.set(base); v.random();
    if (Motifs.byId[state.motif]) assert.ok(Discover.apart(state.palette.colours[state.palette.shift], state.palette.grout) > 0.25);
  }
});
