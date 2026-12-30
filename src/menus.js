// The Family and Group menus: which groups there are, in what order, and how
// they are sorted into families (and, within a family, into sections).
//
// The order of the slots is also the order ‹ › and ← → step through, so the
// menus and the stepping always agree. A slot is one entry of the old single
// Group menu: a group's id (p4m, f-p2mg, s-*532), or a kind whose number is
// chosen apart (r-c and r-d for the rosettes, h-star and h-rot for the
// hyperbolic patterns, s-22n and the other sphere families). The Penrose slot
// is one stop when stepping, but in the Group menu it is split into the kinds
// of never-repeating tiling, whose menu values are penrose:rhombs and so on.
(function (root) {
  'use strict';

  const FAMILIES = [
    { id: 'wallpaper', name: 'Wallpaper (17)', title: 'Patterns that repeat in two directions: the 17 wallpaper groups' },
    { id: 'frieze', name: 'Friezes (7)', title: 'Patterns in a strip that repeat in one direction: the 7 friezes' },
    { id: 'rosette', name: 'Rosettes', title: 'Patterns about a single point: Cn and Dn' },
    { id: 'hyperbolic', name: 'Hyperbolic', title: 'Patterns that only fit on the hyperbolic plane, drawn in a disc' },
    { id: 'sphere', name: 'Sphere', title: 'Patterns on a ball: the 14 kinds of symmetry of a sphere' },
    { id: 'beyond', name: 'Never repeating', title: 'Tilings that never repeat: Penrose\'s, 7-, 8- and 12-fold ones, and the hat and spectre' },
  ];

  const LATTICE_ORDER = ['oblique', 'rectangular', 'centred', 'square', 'hexagonal'];

  // The kinds of never-repeating tiling, in the Group menu under Never repeating.
  const NEVER_REPEATING = [
    { id: 'rhombs', name: 'Penrose rhombs' },
    { id: 'kites', name: 'Penrose kites and darts' },
    { id: 'p1', name: 'Penrose pentagons and stars' },
    { id: 'grid', name: 'De Bruijn grid' },
    { id: 'hats', name: 'Hats' },
    { id: 'spectres', name: 'Spectres' },
  ];

  const PENROSE = 'penrose';

  // Every slot, in stepping order (the menus' order). G is Groups, S is Sphere.
  // The wallpaper groups go lattice by lattice, as in the Group menu's
  // sections, in their usual order within each lattice.
  function slots(G, S) {
    const rank = (g) => LATTICE_ORDER.indexOf(g.lattice);
    return [
      ...G.groups.map((g, k) => ({ g, k })).sort((a, b) => rank(a.g) - rank(b.g) || a.k - b.k).map(({ g }) => g.id),
      ...G.friezes.map((g) => g.id),
      'r-c', 'r-d',
      'h-star', 'h-rot',
      ...S.POLY_KINDS.map((k) => `s-${k}`),
      ...S.FAMILY_KINDS.map((k) => `s-${k}`),
      PENROSE,
    ];
  }

  function familyOf(slot) {
    if (slot === PENROSE || slot.startsWith(`${PENROSE}:`)) return 'beyond';
    if (slot.startsWith('f-')) return 'frieze';
    if (slot.startsWith('r-')) return 'rosette';
    if (slot.startsWith('h-')) return 'hyperbolic';
    if (slot.startsWith('s-')) return 'sphere';
    return 'wallpaper';
  }

  // A Group menu value, and back: the slot, plus the kind for the Penrose slot.
  const valueOf = (slot, kind) => (slot === PENROSE ? `${PENROSE}:${kind || NEVER_REPEATING[0].id}` : slot);
  function parse(value) {
    if (value.startsWith(`${PENROSE}:`)) return { slot: PENROSE, kind: value.slice(PENROSE.length + 1) };
    return { slot: value, kind: null };
  }

  // How a wallpaper group is written in the Group menu: ◆ marks the groups
  // with Archimedean tilings.
  const wallpaperText = (g, archCount) => `${g.id}  (${g.orbifold})${archCount ? '  ◆' : ''}`;

  // The menus. items: one for each slot, in stepping order, as
  // { slot, text, title, section } (section, the lattice's name, for the
  // wallpaper groups only; they must come lattice by lattice, as slots() gives them).
  // Returns the families in order, each with its sections (label null for a
  // family that has none), each with its entries { value, slot, text, title }.
  function build(items) {
    const out = FAMILIES.map((f) => ({ ...f, sections: [] }));
    const byId = Object.fromEntries(out.map((f) => [f.id, f]));
    const sectionOf = (family, label) => {
      let s = family.sections.find((x) => x.label === label);
      if (!s) family.sections.push((s = { label, entries: [] }));
      return s;
    };
    for (const item of items) {
      const family = byId[familyOf(item.slot)];
      if (item.slot === PENROSE) {
        const s = sectionOf(family, null);
        for (const k of NEVER_REPEATING) s.entries.push({ value: valueOf(PENROSE, k.id), slot: PENROSE, kind: k.id, text: k.name, title: item.title });
        continue;
      }
      const label = family.id === 'wallpaper' ? item.section
        : family.id === 'sphere' ? (/n/.test(item.slot.slice(2)) ? 'Families, with n' : 'Regular solids')
          : null;
      sectionOf(family, label).entries.push({ value: item.slot, slot: item.slot, text: item.text, title: item.title });
    }
    return out;
  }

  // The entries of a family in menu order.
  const entriesOf = (menus, family) => menus.find((f) => f.id === family).sections.flatMap((s) => s.entries);

  root.Menus = { FAMILIES, NEVER_REPEATING, LATTICE_ORDER, PENROSE, slots, familyOf, valueOf, parse, wallpaperText, build, entriesOf };
  if (typeof module === 'object') module.exports = root.Menus;
})(globalThis);
