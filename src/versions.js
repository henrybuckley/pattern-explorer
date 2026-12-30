// The versions of a pattern that Discover offers once one has been picked:
// the same arrangement with other tiles, shapes, proportions, edges, colours
// shared out another way, wider lines and so on. Named ones change one thing
// each; random() changes everything at once, so that between them, the cards
// before them and the ones after, every setting of the full controls that
// changes the pattern can come up (test/versions.test.js checks this).
//
// No page code: src/app.js calls Versions(env) with its state and the few
// things worked out from it.
//   state          the app's state, changed in place
//   home()         the middle of the fundamental domain and the room there,
//                  { x, y, r }; round the origin on a ball
//   randomTiles()  new tiles round seed points
//   nudge()        moves a shape a little from the middle, at random
//   ways()         how colours can be shared out here, as [id, name]
//   setWay(id), way()
//   setN(n)        the number of a sphere family
//   layoutGroup()  the group of the layout and proportion in the state
//   proto()        the prototile of the Escher design in the state
//   uniform()      whether a uniform tiling of a disc or ball shows
//   r              random numbers, if not Math.random
(function (root) {
  'use strict';

  const ROUND = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  // Everything a version sets. The lines and marks under Show in the full
  // controls are not here: Discover has them all off. Nor is how a disc or
  // ball has been turned: src/discoverpage.js keeps that with the version it
  // was done to.
  const KEYS = ['group', 'motif', 'arch', 'archMode', 'archColour', 'layout', 'layoutRatio', 'layoutColour', 'layoutGrout', 'layoutTurn', 'escher', 'escherShapes',
    'tileShapes', 'interlock', 'angle', 'size', 'offset', 'strokes', 'colour', 'hypTriple', 'hypCentre', 'hypUniform', 'sphN', 'sphUniform',
    'penroseKind', 'penroseStart', 'penroseColour', 'penroseArcs', 'penroseAmmann', 'penroseBend', 'monoClusters', 'monoLevel', 'hatShape', 'spectreCurves', 'gridOrder', 'gridShifts', 'gridPenrose'];

  root.Versions = function Versions(env) {
    const { state } = env;
    const { Layouts, Motifs, Multigrid, Sphere, Isohedral, Escher } = root;
    const r = env.r || Math.random;
    const pick = (list) => list[Math.floor(r() * list.length)];
    const chance = (p) => r() < p;
    const hundredths = (x) => Math.round(x * 100) / 100;

    // The version in the state, and putting one back. The colours themselves
    // are not part of it, only how they are laid out and the lines between.
    function now() {
      const p = state.palette;
      return { ...Object.fromEntries(KEYS.map((k) => [k, state[k]])), gridShifts: { ...state.gridShifts }, look: p ? { mode: p.mode, shift: p.shift, groutWidth: p.groutWidth } : null };
    }
    function set(v) {
      const { look, ...rest } = v;
      Object.assign(state, rest, { gridShifts: { ...v.gridShifts } });
      if (state.palette && look) state.palette = { ...state.palette, ...look, shift: look.shift % state.palette.colours.length };
    }

    const flat = () => { const g = state.group; return !g.penrose && !g.hyperbolic && !g.sphere; };
    // Tiles round seed points, a shape or a drawing: what can be swapped for one another.
    const free = () => !state.group.penrose && !['arch', 'lay', 'escher'].includes(state.motif) && !env.uniform();

    // A few flowing lines round the middle of the fundamental domain.
    function doodle() {
      const { x, y, r: room } = env.home();
      return Array.from({ length: pick([1, 2, 2, 3]) }, () => {
        const from = r() * 2 * Math.PI, turn = (0.6 + 1.1 * r()) * Math.PI * pick([1, -1]);
        const a = 0.15 + 0.75 * r(), b = 0.15 + 0.75 * r(), wave = 0.25 * r(), beats = pick([1, 2, 3]);
        return Array.from({ length: 13 }, (_, k) => {
          const t = k / 12, at = from + turn * t, d = room * Math.min(1, Math.max(0.05, a + (b - a) * t + wave * Math.sin(beats * 2 * Math.PI * t)));
          return [x + d * Math.cos(at), y + d * Math.sin(at)].map((v) => Math.round(v * 10000) / 10000);
        });
      });
    }
    // Another motif in place of the tiles: a ready-made shape, or '' for none, with something drawn.
    function fillWith(id) {
      state.motif = id;
      state.archMode = false;
      state.strokes = id ? [] : doodle();
      Object.assign(state, { size: 1.3, offset: [0, 0] });
      standOut();
    }
    // A shape lies on the colour of the grout, so its own colours must differ
    // from that: turns the scheme round to the ones that stand out most.
    function standOut() {
      const p = state.palette;
      if (!p || !Motifs.byId[state.motif]) return;
      const n = p.colours.length, gap = p.colours.map((c) => root.Discover.apart(c, p.grout));
      const least = (s) => (p.mode === 'mirror' || p.mode === 'checker' ? Math.min(gap[s], gap[(s + 1) % n]) : gap[s]);
      const best = p.colours.reduce((b, _, s) => (least(s) > least(b) ? s : b), 0);
      if (least(p.shift % n) < 0.25) state.palette = { ...p, shift: best };
    }

    // The bends of an Escher tile, changed: each(edge, its points) gives the
    // new points. Gentler until the tile does not cross itself.
    function bend(each) {
      const proto = env.proto(), own = Escher.get(state.escher).shapes;
      for (let tries = 0; tries < 12; tries++) {
        const calm = tries < 5 ? 1 : 1 - (tries - 4) / 8;
        const shapes = {};
        for (const e of proto.edges) {
          if (e.master !== e.index || e.role === 'I') continue;
          const points = each(e, own[e.index] || []).map(([t, n]) => [Math.round(t * 1000) / 1000, Math.round(Math.max(-1.2, Math.min(1.2, n * calm)) * 1000) / 1000]);
          if (points.length) shapes[e.index] = points;
        }
        if (Isohedral.valid(proto, shapes)) { state.escherShapes = shapes; return true; }
      }
      return false;
    }
    const scaled = (k) => () => bend((e, pts) => pts.map(([t, n]) => [t, n * k]));
    // Creatures keep their look: their edges are only nudged. Plain tiles get new ones.
    const nudged = () => bend((e, pts) => pts.map(([t, n]) => [t, n + (r() - 0.5) * 0.12]));
    const reshaped = () => bend((e) => {
      const n = () => (r() - 0.5) * 0.7;
      if (e.role === 'S') return [[0.12 + 0.26 * r(), n()]];
      if (e.role === 'U') return chance(0.5) ? [[0.5, n()]] : [[0.15 + 0.2 * r(), n()], [0.5, n()]];
      return chance(0.4) ? [[0.25 + 0.5 * r(), n()]] : [[0.15 + 0.25 * r(), n()], [0.6 + 0.25 * r(), n()]];
    });

    const LONG = { 1: 'Square tiles', 2: 'Twice as long', 3: 'Three times as long', 4: 'Four times as long' };
    const WIDE = { 2: 'Big tiles twice as wide', 3: 'Big tiles three times as wide', 4: 'Big tiles four times as wide' };
    const HATS = [[0, 'Arrowheads'], [30, 'Hats'], [45, 'Half hat, half turtle'], [60, 'Turtles'], [90, 'Comets']];

    // The named versions, as sections { name, items: [{ id, name, change }] }.
    // Each changes the pattern as picked, which must be in the state now.
    function named() {
      const g = state.group, out = [];
      const add = (name, items) => { if (items.length) out.push({ name, items: items.map(([id, label, change]) => ({ id: `${name}:${id}`, name: label, change })) }); };
      const put = (values) => () => Object.assign(state, values);
      if (free()) {
        add('Tiles', [
          ...[1, 2, 3].map((n) => [n, n === 1 ? 'One shape of tile' : `${ROUND[n]} shapes of tile`, () => { Object.assign(state, { motif: 'tiles', tileShapes: n, strokes: [] }); env.setWay(env.way()); }]),
          ...(flat() ? [['straight', 'Straight edges', put({ interlock: 0 })], ['curved', 'Very curved edges', put({ interlock: 1 })]] : []),
        ]);
        add('Something else in place of tiles', [
          ...Motifs.MOTIFS.map((m) => [m.id, { bird: 'Birds', leaf: 'Leaves', flag: 'Flags' }[m.id] || m.name, () => fillWith(m.id)]),
          ['doodle', 'A doodle', () => { fillWith(''); state.colour = false; }],
          ...(env.mirrors() ? [['doodle2', 'A two-colour doodle', () => { fillWith(''); state.colour = true; }]] : []),
        ]);
      }
      if (g.sphere && g.family && free()) {
        add('How many times round', Array.from({ length: Sphere.N_MAX - Sphere.N_MIN + 1 }, (_, k) => k + Sphere.N_MIN).map((n) => [n, ROUND[n] || String(n), () => env.setN(n)]));
      }
      if (g.hyperbolic) {
        const orders = [...new Set(g.orders)].sort((a, b) => b - a);
        if (orders.length > 1) add('In the middle', orders.map((n) => [n, `${ROUND[n] || n} round the middle`, () => { state.hypCentre = n; if (free()) state.offset = [0, 0]; }]));
      }
      if (state.motif === 'lay') {
        const l = Layouts.byId[state.layout];
        const names = ['hop', 'wind'].includes(l.id) ? WIDE : LONG;
        if (l.ratios.length > 1) add('Size of tile', l.ratios.map((n) => [n, names[n], () => { state.layoutRatio = n; state.group = env.layoutGroup(); env.setWay(env.way()); }]));
        add('Turned', [['slant', 'On a slant', put({ layoutTurn: 45 })], ['quarter', 'On its side', put({ layoutTurn: 90 })]]);
      }
      if (state.motif === 'escher') {
        add('Edges', [['straight', 'Straight edges', () => bend(() => [])], ['gentle', 'Gentler edges', scaled(0.5)], ['strong', 'Bolder edges', scaled(1.5)]]);
      }
      if (g.penrose) {
        const k = state.penroseKind, two = k === 'rhombs' || k === 'kites';
        if (two) {
          add('Added lines and edges', [
            ['arcs', 'With looping curves', put({ penroseArcs: true })], ['bars', 'With long straight lines', put({ penroseAmmann: true })],
            ['bend', 'Wavy edges', put({ penroseBend: 0.5 })], ['bend1', 'Very wavy edges', put({ penroseBend: 1 })],
          ]);
        }
        if (k === 'grid') add('Middle', [['off', 'No star in the middle', () => { const m = Multigrid.ORDERS[state.gridOrder].families; shift(Array.from({ length: m }, (_, j) => hundredths((0.13 + 0.37 * j) % 1))); }]]);
        if (k === 'hats') add('Shape of tile', HATS.filter(([a]) => a !== state.hatShape).map(([a, name]) => [a, name, put({ hatShape: a })]));
        if (k === 'hats' || k === 'spectres') add('Outlines', [[1, 'Small groups outlined'], [2, 'Bigger groups outlined'], [3, 'Biggest groups outlined']].map(([n, name]) => [n, name, put({ monoClusters: true, monoLevel: n })]));
      }
      const here = env.way();
      // A scheme has its own way of telling mirror images apart, except in drawings.
      const twoColours = free() && env.mirrors() && (!state.palette || state.strokes.length);
      add('How the colours go', [
        ...env.ways().filter(([id]) => id !== here).map(([id, name]) => [id, name, () => env.setWay(id)]),
        ...(state.palette ? [['moved', 'Colours swapped round', () => { state.palette = { ...state.palette, shift: (state.palette.shift + 1) % state.palette.colours.length }; }]] : []),
        ...(twoColours ? [['mirrors', state.colour ? 'Mirror images the same colour' : 'Mirror images in a second colour', put({ colour: !state.colour })]] : []),
      ]);
      if (state.motif === 'lay') add('Lines between tiles', [['thin', 'Thin lines', put({ layoutGrout: 0.02 })], ['thick', 'Thick lines', put({ layoutGrout: 0.15 })]]);
      else if (state.palette && (state.motif === 'tiles' || g.penrose || state.motif === 'arch' || state.motif === 'escher')) {
        add('Lines between tiles', [['thin', 'Thin lines', 0.008], ['thick', 'Thick lines', 0.05]].map(([id, name, w]) => [id, name, () => { state.palette = { ...state.palette, groutWidth: w }; }]));
      }
      return out;
    }
    function shift(values) { state.gridShifts = { ...state.gridShifts, [state.gridOrder]: values }; }

    // A new version at random of the pattern picked, which must be in the state now.
    function random() {
      const g = state.group;
      if (g.sphere && g.family && free()) env.setN(Sphere.N_MIN + Math.floor(r() * (Sphere.N_MAX - Sphere.N_MIN + 1)));
      if (g.hyperbolic) state.hypCentre = pick(g.orders);
      if (free()) {
        state.colour = chance(0.5);
        env.randomTiles();
        state.strokes = [];
        if (flat()) state.interlock = Math.round(r() * 20) / 20;
        if (chance(0.3)) {
          fillWith(chance(0.65) ? pick(Motifs.MOTIFS).id : '');
          state.size = hundredths(chance(0.8) ? 0.9 + 0.8 * r() : 0.3 + 2.2 * r());
          if (chance(0.5)) env.nudge();
          if (state.motif && chance(0.25)) state.strokes = doodle();
        } else if (chance(0.08)) state.strokes = doodle(); // lines drawn over the tiles
      } else if (state.motif === 'lay') {
        const l = Layouts.byId[state.layout];
        if (l.ratios.length) state.layoutRatio = pick(l.ratios);
        state.group = env.layoutGroup();
        state.layoutGrout = Math.round(r() * 20) / 100;
        state.layoutTurn = chance(0.5) ? 0 : chance(0.5) ? pick([45, 90, 135]) : Math.floor(r() * 360);
      } else if (state.motif === 'escher') {
        const d = Escher.get(state.escher);
        if (d.plain) reshaped(); else nudged();
      } else if (g.penrose) {
        const k = state.penroseKind;
        if (k === 'rhombs' || k === 'kites') Object.assign(state, { penroseArcs: chance(0.35), penroseAmmann: chance(0.25), penroseBend: chance(0.4) ? 0 : Math.round(r() * 20) / 20 });
        if (k === 'grid') {
          const m = Multigrid.ORDERS[state.gridOrder].families;
          state.gridPenrose = state.gridOrder !== 5 || chance(0.5);
          shift(chance(0.2) ? Array(m).fill(hundredths(r())) : Array.from({ length: m }, () => hundredths(r())));
        }
        if (k === 'hats') state.hatShape = Math.round(r() * 90);
        if (k === 'spectres') state.spectreCurves = chance(0.5);
        if (k === 'hats' || k === 'spectres') Object.assign(state, { monoClusters: chance(0.35), monoLevel: pick([1, 2, 3]) });
      }
      const ways = env.ways().map(([id]) => id);
      if (ways.length) env.setWay(pick(ways));
      if (state.palette) state.palette = { ...state.palette, shift: Math.floor(r() * state.palette.colours.length), groutWidth: pick([0.005, 0.01, 0.02, 0.02, 0.035, 0.05]) };
      standOut();
    }

    return { now, set, named, random, standOut };
  };
  root.Versions.KEYS = KEYS;
  if (typeof module === 'object') module.exports = root.Versions;
})(globalThis);
