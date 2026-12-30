'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['groups', 'motifs', 'identify', 'tiles', 'penrose', 'pentagon', 'multigrid', 'monotile', 'archimedean', 'layouts', 'hyperbolic', 'sphere', 'isohedral', 'escher', 'menus', 'design', 'finishes']) require(`../src/${f}.js`);
const D = require('../src/discover.js');
const { Groups, Archimedean, Layouts, Escher, Isohedral, Hyperbolic, Sphere, Menus, Design } = globalThis;

// A repeatable random number generator.
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const itemsOf = (kind, o) => D.symmetries(kind, o).flatMap((s) => s.items);

test('the kinds are the Family menu\'s families, in its order, and each starts with one of its own choices', () => {
  assert.deepEqual(D.KINDS.map((k) => k.id), Menus.FAMILIES.map((f) => f.id));
  for (const k of D.KINDS) assert.ok(itemsOf(k.id).some((x) => x.id === k.first), k.first);
});

test('every choice has its own id and an everyday name, with no notation or mathematics', () => {
  for (const k of D.KINDS) {
    const items = itemsOf(k.id);
    assert.equal(new Set(items.map((x) => x.id)).size, items.length, k.id);
    for (const s of D.symmetries(k.id)) {
      assert.equal(new Set(s.items.map((x) => x.name)).size, s.items.length, `${k.id} ${s.id}: names repeat`);
      for (const text of [k.name, k.sub, s.name, s.sub || '', ...s.items.map((x) => x.name)]) {
        assert.ok(typeof text === 'string' && !/undefined|null/.test(text), `${k.id} ${s.id}: ${text}`);
        assert.doesNotMatch(text, /[*×∞{}]|\d\.\d|\bp\d|\bIH\b|symmetr|-fold|glide|rotat|rhomb|hedr|truncat|archimed|hyperbol|frieze|rosette|-gon/i);
      }
      assert.ok(s.items.every((x) => x.name));
    }
  }
});

test('everything the app can show in a kind is offered', () => {
  const count = Object.fromEntries(D.KINDS.map((k) => [k.id, itemsOf(k.id).length]));
  assert.equal(count.wallpaper, 17 + Archimedean.TILINGS.length + Layouts.LAYOUTS.length + Escher.PRESETS.length + Isohedral.TYPES.length);
  assert.equal(count.frieze, 7);
  assert.equal(count.rosette, Groups.rosettes.length);
  assert.equal(count.hyperbolic, 2 * Hyperbolic.TRIPLES.length + 38);
  assert.equal(count.sphere, 14 + 20);
  for (const k of Menus.NEVER_REPEATING) assert.ok(itemsOf('beyond').some((x) => x.set.kind === k.id), k.id);
});

test('every choice points at something that exists', () => {
  for (const { set, id } of D.KINDS.flatMap((k) => itemsOf(k.id, { n: 7 }))) {
    const there = { tiles: () => Groups.byId[set.group] || Groups.friezes.find((g) => g.id === set.group) || Groups.rosettes.find((g) => g.id === set.group) || Hyperbolic.byId[set.group] || Sphere.byId(set.group),
      arch: () => Archimedean.byId[set.arch], lay: () => Layouts.byId[set.layout], escher: () => Escher.get(set.escher),
      huni: () => Hyperbolic.uniformById(set.id), suni: () => Sphere.uniformById(set.id), never: () => set.kind }[set.type]();
    assert.ok(there, id);
  }
});

test('a sphere family keeps its id whatever n is', () => {
  assert.deepEqual(itemsOf('sphere', { n: 3 }).map((x) => x.id), itemsOf('sphere', { n: 9 }).map((x) => x.id));
  assert.notEqual(itemsOf('sphere', { n: 3 })[7].set.group, itemsOf('sphere', { n: 9 })[7].set.group);
});

test('stepping visits every choice once and comes back; random never repeats the one showing', () => {
  const items = itemsOf('wallpaper');
  let at = items[0];
  const seen = new Set();
  do { seen.add(at.id); at = D.step(items, at.id, 1); } while (at !== items[0]);
  assert.equal(seen.size, items.length);
  assert.equal(D.step(items, items[0].id, -1), items.at(-1));
  const r = rng(3), sections = D.symmetries('wallpaper'), hit = new Set();
  let id = items[0].id;
  for (let k = 0; k < 4000; k++) { const x = D.shuffle(sections, id, r); assert.notEqual(x.id, id); id = x.id; hit.add(id); }
  assert.equal(hit.size, items.length);
  assert.equal(D.shuffle([{ items: [items[0]] }], items[0].id), null);
});

test('made-up colours: the right number, told apart from each other and from the grout, and a link keeps them exactly', () => {
  const r = rng(11);
  for (const mood of [...Object.keys(D.MOODS), 'any']) {
    for (let k = 0; k < 150; k++) {
      const count = [undefined, 3, 4, 5][k % 4];
      const p = D.newColours({ mood, count, r });
      if (count) assert.equal(p.colours.length, count); else assert.ok(p.colours.length >= 3 && p.colours.length <= 5);
      const least = Math.min(...p.colours.flatMap((c, i) => [...p.colours.slice(i + 1).map((d) => D.apart(c, d) / D.LEAST_APART), D.apart(c, p.grout) / D.LEAST_GROUT]));
      assert.ok(least > 0.6, `${mood}: ${p.colours} on ${p.grout}: ${least}`);
      const palette = { colours: p.colours, grout: p.grout, mode: 'mirror', shift: 1, groutWidth: 0.02 };
      const back = Design.decode(Design.encode({ group: 'p4m', palette })).palette;
      assert.deepEqual(back, palette);
      assert.equal(D.nameColours(back.colours), p.name);
    }
  }
});

test('made-up colours differ from one to the next', () => {
  const r = rng(5);
  assert.ok(new Set(Array.from({ length: 200 }, () => D.newColours({ r }).colours.join())).size > 195);
});

test('a bad scheme in a link is dropped, and the listed ones still read as before', () => {
  const of = (p) => Design.decode(`v2-gEp4mSpE${Design.toCode(p)}`).palette;
  for (const bad of ['x,s,0,20', 'x,s,0,20,abc', 'x,s,0,20,zzzzzzzzzzzz', 'x,s,0,20,abcdefghij', 'x,q,0,20,abcabcabcabc']) assert.equal(of(bad), null, bad);
  assert.deepEqual(of('3,m,1,20'), { index: 3, mode: 'mirror', shift: 1, groutWidth: 0.02 });
});

test('colours get sensible names', () => {
  for (const [hex, name] of [['#ffffff', 'white'], ['#222222', 'charcoal'], ['#1f4e9c', 'blue'], ['#0f6e6e', 'teal'], ['#f4e9d0', 'cream'], ['#c0281e', 'red'], ['#2f7d32', 'green']]) assert.equal(D.colourName(hex), name, hex);
});

test('favourites: newest first, no doubles, and anything unreadable is ignored', () => {
  const a = { code: Design.encode({ group: 'p4m' }), name: 'A', at: 1 }, b = { code: Design.encode({ group: 'p6' }), name: 'B', at: 2 };
  let list = D.addFavourite(D.addFavourite([], a), b);
  assert.deepEqual(list.map((f) => f.name), ['B', 'A']);
  list = D.addFavourite(list, a);
  assert.deepEqual(list.map((f) => f.name), ['A', 'B']);
  assert.deepEqual(D.readFavourites(JSON.stringify(list)), list);
  assert.deepEqual(D.dropFavourite(list, a.code), [b]);
  for (const bad of [null, '', '{', '{}', '[1,null,{"code":"nonsense"}]']) assert.deepEqual(D.readFavourites(bad), []);
  assert.equal(D.readFavourites(JSON.stringify([a, a, { code: b.code }]))[1].name, 'Pattern');
});

test('a section shown by one of its choices names one it has, and no menu is endless', () => {
  for (const k of D.KINDS) {
    const sections = D.symmetries(k.id);
    for (const s of sections) if (s.first) assert.ok(s.items.some((x) => x.id === s.first), s.first);
    if (!k.styles) assert.ok(itemsOf(k.id).length <= 24, k.id);
  }
});
