// Discover a pattern: the choices offered at each step, and colour schemes
// made up on the spot. Nothing here touches the page (src/discoverpage.js
// does), so the tests can use it directly.
//
// A choice of symmetry is { id, name, set }: what to call it, in everyday words,
// and what the app must set to show it. `set.type` says how: 'tiles' (a group, filled with tiles), 'arch', 'lay',
// 'escher', 'huni' (a uniform hyperbolic tiling), 'suni' (a polyhedron on the
// ball) or 'never' (a tiling that never repeats).
(function (root) {
  'use strict';

  // The families of src/menus.js, in the same order.
  // first: the choice each one starts with; styles: it has so many that its
  // sections are offered first, as a choice of style.
  const KINDS = [
    { id: 'wallpaper', name: 'Wallpaper', sub: 'Fills a whole wall', styles: true, first: 'g:p6m' },
    { id: 'frieze', name: 'Border', sub: 'Runs along a strip', first: 'g:f-p2mm' },
    { id: 'rosette', name: 'Medallion', sub: 'One round design', first: 'g:r-d8' },
    { id: 'hyperbolic', name: 'Shrinking circle', sub: 'Smaller and smaller to the edge', styles: true, first: 'g:h-*237' },
    { id: 'sphere', name: 'Ball', sub: 'Wraps all the way round', styles: true, first: 'g:s-*532' },
    { id: 'beyond', name: 'Never repeating', sub: 'Goes on for ever, always different', first: 'n:kites-sun' },
  ];

  // Everyday names for the choices. Discover is for people who don't want the
  // mathematics, so no notation or terms of symmetry (a test looks for them).
  const NAMES = {
    // The 17 wallpaper groups.
    p1: 'In step', p2: 'Head to tail', pm: 'Mirrored stripes', pg: 'Footprints', cm: 'Staggered twins',
    pmm: 'Window panes', pmg: 'Rolling waves', pgg: 'Woven zigzags', cmm: 'Diamonds',
    p4: 'Windmills', p4m: 'Four-point stars', p4g: 'Folded windmills',
    p3: 'Three-way swirls', p3m1: 'Triangle kaleidoscope', p31m: 'Clover leaves', p6: 'Whirlpools', p6m: 'Snowflakes',
    // The friezes.
    'f-p1': 'Marching along', 'f-p11g': 'Footprints', 'f-p1m1': 'Face to face', 'f-p2': 'Head to tail', 'f-p2mg': 'Rolling waves', 'f-p11m': 'Reflected in water', 'f-p2mm': 'Paper chain',
    // The Archimedean tilings whose own everyday names are not plain enough.
    '3.6.3.6': 'Basket stars', '3.12.12': 'Rounds and triangles', '4.6.12': 'Rounds, hexagons and squares',
    // The tile layouts that go by a tiler's term.
    stack: 'Simple grid', vstack: 'Upright grid', run: 'Brick', third: 'Stepped brick',
    // The hyperbolic triangles.
    237: 'Seven-point lace', 238: 'Eight-point lace', 245: 'Five-point lace', 246: 'Six-point lace', 255: 'Five-point bloom', 266: 'Six-point bloom', 334: 'Four-point web', 335: 'Five-point web', 344: 'Four-point bloom', 444: 'Coral',
    // The sphere's groups.
    's-332': 'Pyramid swirl', 's-*332': 'Pyramid kaleidoscope', 's-3*2': 'Volleyball', 's-432': 'Dice swirl', 's-*432': 'Dice kaleidoscope', 's-532': 'Football swirl', 's-*532': 'Football kaleidoscope',
    nn: 'Spinning top', '*nn': 'Beach ball', 'n*': 'Matching halves', nx: 'Twisted halves', '22n': 'Twirled lantern', '2*n': 'Zigzag lantern', '*22n': 'Paper lantern',
    // The solids, by the shapes round a corner.
    '3.3.3': 'Pyramid', '3.6.6': 'Clipped pyramid', '3.3.3.3': 'Diamond', '4.4.4': 'Dice', '3.4.3.4': 'Lantern', '3.8.8': 'Clipped dice', '4.6.6': 'Clipped diamond', '3.4.4.4': 'Rounded dice', '4.6.8': 'Faceted dice',
    '3.3.3.3.3': 'Twenty triangles', '5.5.5': 'Twelve pentagons', '3.5.3.5': 'Stars and triangles', '3.10.10': 'Rounds and triangles', '5.6.6': 'Football', '3.4.5.4': 'Disco ball', '4.6.10': 'Faceted football',
    '3.4.4': 'Three-sided drum', '4.4.5': 'Five-sided drum', '4.4.6': 'Six-sided drum', '4.4.8': 'Eight-sided drum',
  };
  // The same triangles without their mirrors.
  const whirling = (name) => name.replace('lace', 'whirl').replace('bloom', 'swirl').replace('web', 'spiral').replace('Coral', 'Eddies');

  const NEVER = [
    ['kites-sun', 'Kites, round a sun', { kind: 'kites', start: 'sun' }],
    ['kites-star', 'Kites, round a star', { kind: 'kites', start: 'star' }],
    ['rhombs-sun', 'Diamonds, in a ring', { kind: 'rhombs', start: 'sun' }],
    ['rhombs-star', 'Diamonds, in a star', { kind: 'rhombs', start: 'star' }],
    ['p1-sun', 'Pentagons', { kind: 'p1', start: 'sun' }],
    ['p1-star', 'Pentagons, round a star', { kind: 'p1', start: 'star' }],
    ['grid-5', 'Five-point stars', { kind: 'grid', order: 5 }],
    ['grid-7', 'Seven-point stars', { kind: 'grid', order: 7 }],
    ['grid-8', 'Eight-point stars', { kind: 'grid', order: 8 }],
    ['grid-12', 'Twelve-point stars', { kind: 'grid', order: 12 }],
    ['hats', 'Hats', { kind: 'hats', hat: 30 }],
    ['turtles', 'Turtles', { kind: 'hats', hat: 60 }],
    ['spectres', 'Ghosts', { kind: 'spectres', curves: false }],
    ['curvy', 'Wavy ghosts', { kind: 'spectres', curves: true }],
  ];

  const capital = (s) => s[0].toUpperCase() + s.slice(1);
  const NUMBERS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

  // Names for tilings by their shapes: "Squares and ten-sided tiles". One
  // shape alone says how many meet, and any names still alike are numbered.
  function shapeNames(list) {
    const words = { 3: 'triangles', 4: 'squares', 5: 'pentagons', 6: 'hexagons' };
    const seen = {};
    return list.map((faces) => {
      const kinds = [...new Set(faces)].sort((a, b) => a - b).map((n) => words[n] || `${NUMBERS[n] || n}-sided tiles`);
      const name = capital(kinds.length === 1 ? `${kinds[0]} in ${NUMBERS[faces.length]}s`.replace('sixs', 'sixes') : `${kinds.slice(0, -1).join(', ')} and ${kinds.at(-1)}`);
      seen[name] = (seen[name] || 0) + 1;
      return seen[name] > 1 ? `${name} ${seen[name]}` : name;
    });
  }

  // The choices of symmetry for a kind, as sections { id, name, sub, first,
  // items }. first: the one to show for the whole section, if not its first.
  // n: the number for the sphere families, such as 22n.
  function symmetries(kind, { n = 5 } = {}) {
    const { Groups, Archimedean, Layouts, Escher, Isohedral, Hyperbolic, Sphere, Menus } = root;
    const tiles = (id, name) => ({ id: `g:${id}`, name, set: { type: 'tiles', group: id } });
    if (kind === 'wallpaper') {
      const order = Menus.slots(Groups, Sphere).filter((s) => Menus.familyOf(s) === 'wallpaper');
      return [
        { id: 'groups', name: 'Classic', sub: 'Traditional repeating patterns', first: 'g:p4m', items: order.map((id) => tiles(id, NAMES[id])) },
        { id: 'arch', name: 'Geometric', sub: 'Triangles, squares, hexagons and more', first: 'a:3.4.6.4', items: Archimedean.TILINGS.map((t) => ({ id: `a:${t.id}`, name: NAMES[t.id] || capital(t.common), set: { type: 'arch', arch: t.id } })) },
        { id: 'lay', name: 'Floors and walls', sub: 'Herringbone, brick, basketweave', first: 'l:hb', items: Layouts.LAYOUTS.map((l) => ({ id: `l:${l.id}`, name: NAMES[l.id] || l.name, set: { type: 'lay', layout: l.id } })) },
        { id: 'escher', name: 'Creatures', sub: 'Interlocking, in the style of Escher', first: 'e:fish', items: Escher.PRESETS.map((d) => ({ id: `e:${d.id}`, name: d.name, set: { type: 'escher', escher: d.id } })) },
        { id: 'types', name: 'Curvy tiles', sub: 'One shape that locks into itself', items: Isohedral.TYPES.map((t, k) => ({ id: `e:${t.id}`, name: `Shape ${k + 1}`, set: { type: 'escher', escher: t.id } })) },
      ];
    }
    if (kind === 'frieze') return [{ id: 'friezes', name: 'Borders', items: Groups.friezes.map((g) => tiles(g.id, NAMES[g.id])) }];
    if (kind === 'rosette') {
      const of = (type, first, name) => Groups.rosettes.filter((g) => g.type === type).map((g) => tiles(g.id, first[g.n - 1] || `${capital(NUMBERS[g.n])} ${name}`));
      return [
        { id: 'd', name: 'Flowers', items: of('d', ['Butterfly', 'Bow tie'], 'petals') },
        { id: 'c', name: 'Swirls', items: of('c', ['One of a kind', 'Propeller'], 'arms') },
      ];
    }
    if (kind === 'hyperbolic') {
      const of = (type, name) => Hyperbolic.TRIPLES.map((t) => tiles(Hyperbolic.group(type, t.join('')).id, name(NAMES[t.join('')])));
      const uniform = Hyperbolic.TRIPLES.flatMap((t) => Hyperbolic.uniformTilings(t));
      const names = shapeNames(uniform.map((u) => u.faces));
      return [
        { id: 'star', name: 'Lace', sub: 'Mirrored, like a kaleidoscope', items: of('star', (s) => s) },
        { id: 'rot', name: 'Whirls', sub: 'Everything turns the same way', items: of('rot', whirling) },
        { id: 'uni', name: 'Geometric', sub: 'Triangles, squares, hexagons and more', first: 'u:237:v2', items: uniform.map((u, k) => ({ id: `u:${u.id}`, name: names[k], set: { type: 'huni', id: u.id } })) },
      ];
    }
    if (kind === 'sphere') {
      const solids = Sphere.UNIFORM_TRIPLES.flatMap((t) => Sphere.uniformTilings(t));
      return [
        { id: 'poly', name: 'Footballs and dice', sub: 'The same from many sides', first: 'g:s-*532', items: Sphere.POLY_KINDS.map((k) => tiles(`s-${k}`, NAMES[`s-${k}`])) },
        // Ids without n, so the choice stays put when n changes.
        { id: 'fam', name: 'Globes and lanterns', sub: 'Round and round, pole to pole', first: 'f:*nn', items: Sphere.FAMILY_KINDS.map((k) => ({ ...tiles(Sphere.group(k, n).id, NAMES[k]), id: `f:${k}` })) },
        { id: 'uni', name: 'Gems', sub: 'Flat-sided shapes, puffed out', first: 'u:532:e3', items: solids.map((u) => ({ id: `u:${u.id}`, name: NAMES[u.name], set: { type: 'suni', id: u.id } })) },
      ];
    }
    return [{ id: 'never', name: 'Never repeating', items: NEVER.map(([id, name, set]) => ({ id: `n:${id}`, name, set: { type: 'never', ...set } })) }];
  }

  // ---- Going through a list -------------------------------------------------

  // The item `by` places on from the one with this id, going round at the ends.
  function step(items, id, by) {
    if (!items.length) return null;
    const k = items.findIndex((x) => x.id === id);
    if (k < 0) return by < 0 ? items[items.length - 1] : items[0];
    return items[(((k + by) % items.length) + items.length) % items.length];
  }
  // Another item at random, never the same one again if there is a choice.
  // Each section is equally likely, so a long one doesn't swamp the others.
  function shuffle(sections, id, r = Math.random) {
    const rest = sections.map((s) => s.items.filter((x) => x.id !== id)).filter((l) => l.length);
    if (!rest.length) return null;
    const list = rest[Math.floor(r() * rest.length)];
    return list[Math.floor(r() * list.length)];
  }

  // ---- Colour schemes made up on the spot -------------------------------------
  //
  // Colours are picked in OKLCH (lightness, colourfulness, hue), where equal
  // steps look equal, so the lightnesses can be spread to keep tiles apart.

  function toLab(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function toHex(L, C, h) {
    // Less colourful until the screen can show it.
    for (let c = C; ; c -= 0.004) {
      const a = Math.max(0, c) * Math.cos((h * Math.PI) / 180), b = Math.max(0, c) * Math.sin((h * Math.PI) / 180);
      const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
      const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
      if (c > 0 && rgb.some((v) => v < -0.0005 || v > 1.0005)) continue;
      return `#${rgb.map((v) => { const x = Math.min(1, Math.max(0, v)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0'); }).join('')}`;
    }
  }
  const apart = (p, q) => { const a = toLab(p), b = toLab(q); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };

  // l: lightest and darkest; c: least and most colourful; hues: where the
  // hues may start, if not anywhere; grout: how light the lines may be.
  const MOODS = {
    soft: { name: 'Soft', l: [0.68, 0.94], c: [0.03, 0.09], grout: [0.97, 0.99] },
    bold: { name: 'Bold', l: [0.42, 0.88], c: [0.14, 0.24], grout: [0.97, 0.18] },
    earthy: { name: 'Earthy', l: [0.36, 0.88], c: [0.04, 0.11], hues: [30, 115], grout: [0.93, 0.25] },
    deep: { name: 'Deep', l: [0.24, 0.72], c: [0.05, 0.14], grout: [0.14, 0.85] },
    single: { name: 'One colour', l: [0.3, 0.94], c: [0.05, 0.14], one: true, grout: [0.98, 0.17] },
  };
  // How the hues are set round the colour wheel from the first.
  const HARMONIES = [[0, 30, 60, -30, 15], [0, 180, 25, 205, -25], [0, 150, 210, 30, 180], [0, 120, 240, 60, 300]];
  const LEAST_APART = 0.1; // between any two tile colours
  const LEAST_GROUT = 0.06; // between the grout and any tile

  // A new scheme { name, colours, grout }. count: how many colours (3 to 5 if
  // left out); mood: a key of MOODS, or anything else for any of them.
  function newColours({ mood, count, r = Math.random } = {}) {
    const pick = (list) => list[Math.floor(r() * list.length)];
    const between = ([a, b], t = r()) => a + (b - a) * t;
    const snap = root.Design.snapColour;
    let best = null, bestGap = -1;
    for (let tries = 0; tries < 60; tries++) {
      const m = MOODS[mood] || MOODS[pick(Object.keys(MOODS))];
      const n = count || pick([3, 4, 4, 5]);
      const first = m.hues ? between(m.hues) : r() * 360;
      const turns = m.one ? [0, 6, -6, 10, -10] : m.hues ? [0, 35, -20, 150, 60] : pick(HARMONIES);
      const colours = [];
      for (let k = 0; k < n; k++) {
        const L = between(m.l, n === 1 ? 0.5 : (k + (r() - 0.5) * 0.5) / (n - 1));
        colours.push(snap(toHex(Math.min(0.96, Math.max(0.15, L)), between(m.c), first + turns[k % turns.length] + (r() - 0.5) * 12)));
      }
      // Mixed up, so that the light and dark ones fall on different tiles each time.
      for (let k = n - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [colours[k], colours[j]] = [colours[j], colours[k]]; }
      const grout = snap(toHex(pick(m.grout), 0.012, first));
      let gap = Infinity;
      colours.forEach((c, k) => { for (const d of colours.slice(k + 1)) gap = Math.min(gap, apart(c, d) / LEAST_APART); gap = Math.min(gap, apart(c, grout) / LEAST_GROUT); });
      if (gap > bestGap) { bestGap = gap; best = { colours, grout }; }
      if (gap >= 1) break;
    }
    return { name: nameColours(best.colours), ...best };
  }

  // An everyday name for a colour.
  function colourName(hex) {
    const [L, a, b] = toLab(hex);
    const C = Math.hypot(a, b), h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
    if (C < 0.025) return L > 0.9 ? 'white' : L > 0.6 ? 'grey' : 'charcoal';
    if (L > 0.87 && C < 0.07 && h > 40 && h < 115) return 'cream';
    if (h < 12 || h >= 345) return L > 0.7 ? 'pink' : L < 0.45 ? 'burgundy' : 'rose';
    if (h < 42) return L > 0.72 ? 'coral' : L < 0.45 ? 'maroon' : 'red';
    if (h < 72) return L > 0.75 ? 'peach' : L < 0.6 ? 'brown' : 'orange';
    if (h < 105) return L > 0.75 ? 'gold' : L < 0.5 ? 'umber' : 'ochre';
    if (h < 130) return L > 0.75 ? 'lime' : 'olive';
    if (h < 165) return L > 0.8 ? 'mint' : L < 0.45 ? 'forest' : 'green';
    if (h < 210) return L > 0.8 ? 'aqua' : 'teal';
    if (h < 245) return L > 0.75 ? 'sky' : L < 0.4 ? 'petrol' : 'azure';
    if (h < 280) return L > 0.75 ? 'powder blue' : L < 0.4 ? 'navy' : 'blue';
    if (h < 312) return L > 0.75 ? 'lilac' : L < 0.4 ? 'indigo' : 'violet';
    return L > 0.75 ? 'orchid' : L < 0.45 ? 'plum' : 'magenta';
  }
  // A scheme's name comes from its colours alone, so a link needn't carry it:
  // the two most colourful with different names.
  function nameColours(colours) {
    const strength = (c) => { const [, a, b] = toLab(c); return Math.hypot(a, b); };
    const names = [...new Set([...colours].sort((p, q) => strength(q) - strength(p) || (p < q ? -1 : 1)).map(colourName))];
    return capital(names.slice(0, 2).join(' and '));
  }

  // ---- Favourites ---------------------------------------------------------------
  //
  // Kept as a list of { code, name, at }, newest first: the code is the one
  // Copy link writes (src/design.js), which holds the whole design.

  function readFavourites(text) {
    let list;
    try { list = JSON.parse(text || '[]'); } catch { return []; }
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    return list.filter((f) => f && typeof f.code === 'string' && !seen.has(f.code) && root.Design.decode(f.code) && seen.add(f.code))
      .map((f) => ({ code: f.code, name: String(f.name || 'Pattern').slice(0, 120), at: Number(f.at) || 0 }));
  }
  const addFavourite = (list, f) => [f, ...list.filter((x) => x.code !== f.code)];
  const dropFavourite = (list, code) => list.filter((x) => x.code !== code);

  root.Discover = { KINDS, NEVER, symmetries, step, shuffle, MOODS, LEAST_APART, LEAST_GROUT, newColours, colourName, nameColours, apart, readFavourites, addFavourite, dropFavourite };
  if (typeof module === 'object') module.exports = root.Discover;
})(globalThis);
