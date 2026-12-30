'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.Groups = require('../src/groups.js');
const Sphere = require('../src/sphere.js');
const Archimedean = require('../src/archimedean.js');
const Menus = require('../src/menus.js');
const Design = require('../src/design.js');

const slots = Menus.slots(Groups, Sphere);
// The items the app passes in, with plain text.
const items = slots.map((slot) => {
  const g = Groups.groups.find((x) => x.id === slot);
  return { slot, text: slot, title: '', section: g ? `${Groups.LATTICES[g.lattice].name} lattice` : undefined };
});
const menus = Menus.build(items);

test('every group of the old single menu has one slot, 43 in all', () => {
  assert.equal(slots.length, 17 + 7 + 2 + 2 + 7 + 7 + 1);
  assert.equal(new Set(slots).size, slots.length);
  for (const g of [...Groups.groups, ...Groups.friezes]) assert.ok(slots.includes(g.id), g.id);
  for (const k of [...Sphere.POLY_KINDS, ...Sphere.FAMILY_KINDS]) assert.ok(slots.includes(`s-${k}`), k);
  for (const s of ['r-c', 'r-d', 'h-star', 'h-rot', 'penrose']) assert.ok(slots.includes(s), s);
});

test('the families come in stepping order, and their entries too', () => {
  assert.deepEqual(menus.map((f) => f.id), ['wallpaper', 'frieze', 'rosette', 'hyperbolic', 'sphere', 'beyond']);
  const stepped = menus.flatMap((f) => Menus.entriesOf(menus, f.id).map((e) => e.slot)).filter((s, k, a) => a[k - 1] !== s);
  assert.deepEqual(stepped, slots);
  // Each slot's family is the one it is listed under.
  for (const f of menus) for (const e of Menus.entriesOf(menus, f.id)) assert.equal(Menus.familyOf(e.slot), f.id);
});

test('no family list is longer than 17, and each family has entries', () => {
  for (const f of menus) {
    const n = Menus.entriesOf(menus, f.id).length;
    assert.ok(n > 0 && n <= 17, `${f.id}: ${n}`);
  }
  assert.equal(Menus.entriesOf(menus, 'wallpaper').length, 17);
  assert.equal(Menus.entriesOf(menus, 'frieze').length, 7);
  assert.equal(Menus.entriesOf(menus, 'sphere').length, 14);
});

test('the wallpaper groups are in lattice sections, in lattice order', () => {
  const wall = menus.find((f) => f.id === 'wallpaper');
  assert.deepEqual(wall.sections.map((s) => s.label), ['Oblique lattice', 'Rectangular lattice', 'Centred rectangular lattice', 'Square lattice', 'Hexagonal lattice']);
  assert.deepEqual(wall.sections.map((s) => s.entries.length), [2, 5, 2, 3, 5]);
  for (const s of wall.sections) {
    for (const e of s.entries) assert.equal(`${Groups.LATTICES[Groups.byId[e.slot].lattice].name} lattice`, s.label);
  }
  const sph = menus.find((f) => f.id === 'sphere');
  assert.deepEqual(sph.sections.map((s) => s.entries.length), [7, 7]);
});

test('Never repeating lists each kind of tiling, with values the links know', () => {
  const kinds = Menus.entriesOf(menus, 'beyond');
  assert.deepEqual(kinds.map((e) => e.kind), ['rhombs', 'kites', 'p1', 'grid', 'hats', 'spectres']);
  for (const e of kinds) {
    assert.deepEqual(Menus.parse(e.value), { slot: 'penrose', kind: e.kind });
    assert.equal(Menus.valueOf('penrose', e.kind), e.value);
    // Every kind round-trips through a design link.
    const defaults = Object.fromEntries(Design.FIELDS.map(([, field, , fallback]) => [field, fallback]));
    const d = Design.decode(Design.encode({ ...defaults, group: 'penrose', penroseKind: e.kind }));
    assert.equal(d.penroseKind, e.kind);
  }
  assert.equal(Menus.valueOf('penrose'), 'penrose:rhombs');
  for (const s of slots.filter((x) => x !== 'penrose')) assert.deepEqual(Menus.parse(Menus.valueOf(s)), { slot: s, kind: null });
});

test('◆ marks exactly the groups with Archimedean tilings', () => {
  for (const g of Groups.groups) {
    const n = Archimedean.TILINGS.filter((t) => t.group === g.id).length;
    const text = Menus.wallpaperText(g, n);
    assert.equal(text.includes('◆'), Archimedean.GROUPS.includes(g.id), g.id);
    assert.ok(text.startsWith(`${g.id}  (${g.orbifold})`));
  }
});
