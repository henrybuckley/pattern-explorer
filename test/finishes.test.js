'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../src/finishes.js');

// (Mixed wood draws with the other woods' textures, so has none of its own.)
const TEXTURED = F.LIST.filter((f) => f.id !== 'plain' && f.id !== 'mixedwood').map((f) => f.id);

test('the finishes have plain names and one-letter link codes, all different', () => {
  assert.equal(F.LIST[0].id, 'plain');
  const letters = F.LIST.map((f) => f.letter);
  assert.equal(new Set(letters).size, letters.length);
  for (const f of F.LIST) {
    assert.match(f.letter, /^[a-z]{1,2}$/);
    assert.match(f.name, /^[A-Z][A-Za-z ()-]+$/);
    if (f.id !== 'plain') assert.ok(F.GROUPS.some(([g]) => g === f.group), `${f.id} is in a menu group`);
  }
});

test('the hash and random numbers are seeded: same seed, same numbers', () => {
  assert.equal(F.hash(1, 2, 3), F.hash(1, 2, 3));
  assert.notEqual(F.hash(1, 2, 3), F.hash(1, 2, 4));
  assert.notEqual(F.hash(1, 2), F.hash(2, 1));
  const a = F.rng(42), b = F.rng(42);
  for (let k = 0; k < 20; k++) {
    const x = a();
    assert.equal(x, b());
    assert.ok(x >= 0 && x < 1);
  }
});

test('noise repeats exactly over its lattice, so textures have no seams', () => {
  const n = F.noise(7, 5, 3);
  for (const [x, y] of [[0.3, 0.7], [1.9, 2.2], [4.4, 0.1]]) {
    assert.ok(Math.abs(n(x, y) - n(x + 5, y)) < 1e-9);
    assert.ok(Math.abs(n(x, y) - n(x, y + 3)) < 1e-9);
  }
  const f = F.fbm(3, 2, 2, 4);
  assert.ok(Math.abs(f(0.001, 0.4) - f(1.001, 0.4)) < 1e-9);
  assert.ok(Math.abs(f(0.25, 0.999) - f(0.25, -0.001)) < 1e-9);
});

test('every texture is the same each time it is made, and differs from the others', () => {
  const made = {};
  for (const id of TEXTURED) {
    // (Comic dots print a dark colour solid, so they get a lighter one.)
    const opts = { dark: false, grout: [240, 240, 240], colour: id === 'comic' ? [120, 170, 230] : [31, 78, 156] };
    const a = F.pixels(id, 64, opts);
    const b = F.pixels(id, 64, opts);
    assert.equal(a.length, 64 * 64 * 4);
    assert.deepEqual(a, b, `${id} is seeded`);
    // Not blank: the pixels vary (in how much they cover the colour, or in
    // colour, for the finishes made from the colour itself).
    const values = new Set();
    for (let k = 0; k < a.length; k += 4) values.add(a[k] * 65536 * 4 + a[k + 2] * 256 + a[k + 3]);
    // (A regular dot screen, or a crisp pattern, gives only a few values.)
    assert.ok(values.size > (id === 'comic' || id === 'patterns' ? 2 : 10), `${id} has texture`);
    made[id] = a;
  }
  for (let i = 0; i < TEXTURED.length; i++) {
    for (let j = i + 1; j < TEXTURED.length; j++) assert.notDeepEqual(made[TEXTURED[i]], made[TEXTURED[j]]);
  }
});

test('textures wrap round: the left and right edges match as well as the middle does', () => {
  // The difference between the last and first columns is no bigger than
  // between neighbouring columns inside, so the repeat shows no seam.
  for (const id of ['marble', 'watercolour', 'glazed', 'mosaic']) {
    const N = 128;
    const p = F.pixels(id, N, {});
    const tone = (x, y) => { const k = (y * N + x) * 4; return (p[k] > 127 ? 1 : -1) * p[k + 3]; };
    let seam = 0, inside = 0;
    for (let y = 0; y < N; y++) {
      seam += Math.abs(tone(N - 1, y) - tone(0, y));
      inside += Math.abs(tone(N / 2, y) - tone(N / 2 - 1, y));
    }
    assert.ok(seam < inside * 2 + N * 4, `${id}: seam ${seam}, inside ${inside}`);
  }
});

test('Variation 0 gives every copy of a tile exactly the same look (painted, drawn and printed finishes)', () => {
  for (const id of TEXTURED.filter((f) => !F.natural(f))) {
    const first = F.look(id, 'p4|0|#1f4e9c', 0, 0);
    for (const copy of [1, 2, 99, -5, 123456]) assert.deepEqual(F.look(id, 'p4|0|#1f4e9c', copy, 0), first);
    // ...but different tiles (other shapes or colours) need not match.
    assert.notDeepEqual(F.look(id, 'p4|1|#1f4e9c', 0, 0), first);
  }
});

test('Materials, woods and textiles: each copy is its own piece even at Variation 0, with no colour change', () => {
  for (const id of TEXTURED.filter((f) => F.natural(f))) {
    const a = F.look(id, 'k', 1, 0), b = F.look(id, 'k', 2, 0);
    assert.notDeepEqual(a, b, id);
    assert.deepEqual(F.look(id, 'k', 1, 0), a);
    assert.equal(a.light, 0);
    assert.equal(a.hue, 0);
  }
  assert.ok(F.natural('fur') && F.natural('oak') && F.natural('glazed'));
  assert.ok(F.natural('watercolour') && F.natural('charcoal'));
  assert.ok(!F.natural('mondrian') && !F.natural('comic') && !F.natural('plain'));
});

test('Variation above 0 makes copies differ, more so as it grows, and the same copy always looks the same', () => {
  for (const id of TEXTURED) {
    const a = F.look(id, 'k', 1, 0.6), b = F.look(id, 'k', 2, 0.6);
    assert.notDeepEqual(a, b);
    assert.deepEqual(F.look(id, 'k', 1, 0.6), a);
    // The spread of lightness over many copies grows with variation.
    const spread = (v) => {
      let s = 0;
      for (let c = 0; c < 400; c++) s += Math.abs(F.look(id, 'k', c, v).light);
      return s / 400;
    };
    assert.ok(spread(0.2) < spread(1), id);
    assert.ok(spread(1) <= F.SPREAD[id].light * 1.4);
  }
});

test('shade lightens, darkens and turns a colour, and keeps colours it cannot read', () => {
  assert.equal(F.shade('#808080', 0), '#808080');
  assert.ok(F.brightness(F.shade('#808080', 0.1)) > F.brightness('#808080'));
  assert.ok(F.brightness(F.shade('#808080', -0.1)) < F.brightness('#808080'));
  assert.equal(F.shade('#fff', -0.0), '#fff');
  assert.equal(F.shade('rgba(1,2,3,0.5)', 0.2), 'rgba(1,2,3,0.5)');
  assert.match(F.shade('#1f4e9c', 0.05, 8), /^#[0-9a-f]{6}$/);
});

test('frames and axes follow the polygon', () => {
  // A long thin rectangle along y.
  const rect = [[0, 0], [1, 0], [1, 4], [0, 4]];
  assert.ok(Math.abs(Math.abs(F.axisOf(rect)) - Math.PI / 2) < 1e-9);
  const { centre, radius } = F.extent(rect);
  assert.deepEqual(centre, [0.5, 2]);
  assert.ok(Math.abs(radius - Math.hypot(0.5, 2)) < 1e-12);
  // The frame of a turned copy is the turned frame.
  const turn = (p) => [-p[1], p[0]];
  const f1 = F.frameOf(rect, 1), f2 = F.frameOf(rect.map(turn), 1);
  assert.ok(Math.abs(f2.a - -f1.b) < 1e-9 && Math.abs(f2.b - f1.a) < 1e-9);
});

test('texture bitmaps come in a few sizes, from 64 to 1024 pixels', () => {
  assert.equal(F.bitmapSize(10), 64);
  assert.equal(F.bitmapSize(130), 256);
  assert.equal(F.bitmapSize(256), 256);
  assert.equal(F.bitmapSize(5000), 1024);
});

test('a random finish for New design is one of the list, with a variation from 0 to 1', () => {
  const r = F.rng(5);
  const seen = new Set();
  for (let k = 0; k < 800; k++) {
    const { finish, variation } = F.random(r);
    assert.ok(F.byId[finish]);
    assert.ok(variation >= 0 && variation <= 1);
    if (finish === 'plain') assert.equal(variation, 0);
    seen.add(finish);
  }
  assert.equal(seen.size, F.LIST.length);
});

test('a link keeps the finish and variation, and an old link without them means plain tiles', () => {
  const D = require('../src/design.js');
  // The link's letters are the finishes' own.
  assert.deepEqual(D.FINISH_LETTERS, Object.fromEntries(F.LIST.map((f) => [f.id, f.letter])));
  for (const f of F.LIST) {
    for (const variation of [0, 0.3, 1]) {
      const code = D.encode({ group: 'p4g', motif: 'tiles', finish: { id: f.id, variation } });
      assert.match(code, /^v2-[A-Za-z0-9-]*$/);
      assert.deepEqual(D.decode(code).finish, { id: f.id, variation });
    }
  }
  // Plain at 0 is the default, so it adds nothing to the code.
  assert.equal(D.encode({ group: 'p4g', finish: { id: 'plain', variation: 0 } }), D.encode({ group: 'p4g' }));
  // Codes from before the finish, and bad values, read as plain.
  assert.deepEqual(D.decode('v2-gEp4gSnE3').finish, { id: 'plain', variation: 0 });
  assert.deepEqual(D.decode('v2-gEp4gSfEz5').finish, { id: 'plain', variation: 0 });
  assert.deepEqual(D.decode('v2-gEp4gSfEw11').finish, { id: 'plain', variation: 0 });
  // The pop print was dropped: its links open as pop art.
  assert.deepEqual(D.decode('v2-gEp4gSfEt3').finish, { id: 'comic', variation: 0.3 });
  // So was the pencil scribble: its links open as pencil hatching.
  assert.deepEqual(D.decode('v2-gEp4gSfEb5').finish, { id: 'pencil', variation: 0.5 });
  // The finish costs five characters at most.
  const without = D.encode({ group: 'p4g' }), withIt = D.encode({ group: 'p4g', finish: { id: 'pointillism', variation: 1 } });
  assert.ok(withIt.length - without.length <= 6);
});

test('each Archimedean polygon keeps the move that carries its piece onto it, for its texture', () => {
  global.Groups = require('../src/groups.js');
  const A = require('../src/archimedean.js');
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9;
  for (const t of A.TILINGS || A.list || []) {
    const c = A.cell(t.id);
    for (const poly of c.polygons) {
      const moved = c.pieces[poly.kind].map((p) => global.Groups.apply(poly.op, p));
      for (const p of poly.points) assert.ok(moved.some((q) => near(p, q)), `${t.id}: a corner is matched`);
    }
  }
});

test('the woods keep their own colours whatever the colour scheme', () => {
  for (const id of ['oak', 'pine', 'mahogany', 'walnut']) {
    assert.deepEqual(F.pixels(id, 64, { colour: [31, 78, 156] }), F.pixels(id, 64, { colour: [220, 40, 40] }), id);
  }
});

test('Mondrian style recolours to its few colours; others keep the colour', () => {
  const MONDRIAN = ['#f1eee4', '#1b1b1d', '#c9c6bc', '#c8261e', '#f0c419', '#1f3e94'];
  for (const c of ['#1f4e9c', '#e8d5b0', '#2b2b2b', '#7a9a5a', '#c04060', '#888888']) {
    assert.ok(MONDRIAN.includes(F.recolour('mondrian', c)), c);
    assert.equal(F.recolour('glazed', c), c);
  }
});

test('the finishes done on one sheet have a ground and no grout; the hard materials keep grout', () => {
  for (const id of ['watercolour', 'oil', 'pointillism', 'pencil', 'graphite', 'charcoal']) {
    assert.ok(F.ground(id), id);
    assert.equal(F.edgeKind(id), 'none');
  }
  for (const id of ['glazed', 'mosaic', 'marble', 'patterns']) { assert.equal(F.ground(id), null); assert.equal(F.edgeKind(id), 'grout'); }
  // Wood is butted tight, cloth sewn, glass leaded.
  assert.equal(F.edgeKind('oak'), 'joint');
  assert.equal(F.edgeKind('weave'), 'joint');
  assert.equal(F.edgeKind('quilt'), 'stitch');
  assert.equal(F.edgeKind('glass'), 'lead');
  assert.equal(F.edgeKind('mondrian'), 'bars');
  assert.equal(F.edgeKind('comic'), 'ink');
  assert.equal(F.edgeKind('woodcut'), 'ink');
  assert.equal(F.edgeKind('cutpaper'), 'none');
  assert.equal(F.caption('mondrian'), 'Mondrian-style');
  assert.equal(F.caption('oak'), 'oak');
});
