(function () {
  'use strict';

  const Groups = globalThis.Groups;
  const { groups, byId, apply, compose, IDENTITY } = Groups;
  const Motifs = globalThis.Motifs;
  const Identify = globalThis.Identify;
  const Tiles = globalThis.Tiles;
  const Penrose = globalThis.Penrose;
  const Notation = globalThis.Notation;
  const Multigrid = globalThis.Multigrid;
  const Monotile = globalThis.Monotile;
  const Pentagon = globalThis.Pentagon;
  const Archimedean = globalThis.Archimedean;
  const Hyperbolic = globalThis.Hyperbolic;
  const Sphere = globalThis.Sphere;
  const Design = globalThis.Design;
  const Finishes = globalThis.Finishes;
  const Discover = globalThis.Discover;
  // The 17 groups, then the Penrose tiling, which is not one of them.
  // Then the 7 friezes, which repeat in one direction only.
  const friezes = Groups.friezes;
  const allGroups = [...groups, ...friezes, Penrose.group];
  // Then the rosettes, patterns about one point. There is a Cn and a Dn for
  // every n, so the menu has one entry for each kind (r-c and r-d), and n is
  // chosen apart; each rosette has its own id (r-c5, r-d12).
  const ROSETTE_SLOTS = ['r-c', 'r-d'];
  // Then the hyperbolic patterns: *pqr (mirrors) and pqr (turns only), with
  // the triangle p, q, r chosen apart, like a rosette's n.
  const HYP_SLOTS = ['h-star', 'h-rot'];
  // Then the patterns on a sphere: the seven polyhedral groups, each with an
  // entry of its own (s-*532), and the seven families, with n chosen apart
  // (s-22n; each has its own id, s-22n-5).
  const SPH_POLY_SLOTS = Sphere.POLY_KINDS.map((k) => `s-${k}`);
  const SPH_FAMILY_SLOTS = Sphere.FAMILY_KINDS.map((k) => `s-${k}`);
  // Every entry of the Group menu, in the order ‹ › step through them
  // (src/menus.js also sorts them into the Family menu's families).
  const Menus = globalThis.Menus;
  const slots = Menus.slots(Groups, Sphere);
  const slotOf = (g) => (g.rosette ? `r-${g.type}` : g.hyperbolic ? `h-${g.type}` : g.sphere && g.family ? `s-${g.kind}` : g.id);
  const find = (id) => (ROSETTE_SLOTS.includes(id) ? Groups.rosette(id[2], state.rosetteN)
    : HYP_SLOTS.includes(id) ? Hyperbolic.group(id.slice(2), state.hypTriple)
      : SPH_FAMILY_SLOTS.includes(id) ? Sphere.group(id.slice(2), state.sphN)
        : allGroups.find((g) => g.id === id) || Groups.byId[id] || Hyperbolic.byId[id] || Sphere.byId(id));
  // How a sphere family is written in the menus, with n as a letter: n×, 2*n.
  const sphKindText = (kind) => kind.replace('x', '×');
  // Friezes have ids of their own (f-p1, ...), since p1 and p2 are wallpaper groups too.
  const labelOf = (g) => g.label || g.id;
  const nameOf = (g) => (g.frieze ? `${g.label} frieze (${g.nickname})` : g.rosette ? `Rosette ${g.label}` : g.name || g.id);
  // (A hyperbolic group's name is "Hyperbolic *237".)
  // The group named in a sentence: "the frieze p2", "the rosette D5", "p4m".
  const theGroup = (g) => (g.frieze ? `the frieze ${g.label}` : g.rosette ? `the rosette ${g.label}` : g.hyperbolic ? `the hyperbolic group ${g.label}` : g.sphere ? `the sphere group ${g.label}` : labelOf(g));
  const TheGroup = (g) => { const t = theGroup(g); return t[0].toUpperCase() + t.slice(1); };
  const $ = (id) => document.getElementById(id);

  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(name).trim();
  const INK = {
    ground: color('--ground'), text: color('--text'), muted: color('--muted'), line: color('--line'),
    mirror: color('--mirror'), glide: color('--glide'), highlight: color('--highlight'),
    // Plain colours for each tile shape (the motif is shape 0): turned or slid
    // copies, then mirror images.
    shapes: [
      [{ fill: '#2b5590', edge: '#8db8f0', home: '#4f8ad8' }, { fill: '#8d4a22', edge: '#f2b17e', home: '#c46a34' }],
      [{ fill: '#236456', edge: '#8fe0c8', home: '#3b9a82' }, { fill: '#743463', edge: '#f0a6d8', home: '#a8528f' }],
      [{ fill: '#4d4389', edge: '#c3b8ff', home: '#7a6dcc' }, { fill: '#7a6a1c', edge: '#f0e08a', home: '#ad9a2e' }],
    ],
  };
  const TILES_NOTE = 'Tiles fill the plane with no gaps: each is the region nearest one copy of a seed point. Drag to reshape them; Interlock bends edges in matching pairs, but edges on mirrors stay straight.';
  const FRIEZE_NOTE = 'A frieze repeats along one direction only, like a border or a row of tiles. However it is decorated, it has one of just 7 kinds of symmetry.';
  const FRIEZE_TILES_NOTE = 'Border tiles: each is the part of the strip nearest one copy of a seed point, cut off at the strip\'s edges. Drag to reshape them; Interlock bends edges in matching pairs, but edges on mirrors stay straight.';
  const ROSETTE_NOTE = 'A rosette is a pattern about a single point, like a rose window, a hubcap or a flower. Cn has only turns; Dn adds mirrors. n, beside the Group menu, sets how many times it repeats round the centre.';
  const ROSETTE_TILES_NOTE = 'Rosette tiles: each is the part of the disc nearest one copy of a seed point. Drag to reshape them; n, beside the Group menu, sets how many times they repeat round the centre. Interlock bends edges in matching pairs, but edges on mirrors stay straight.';
  const HYP_NOTE = 'A hyperbolic pattern, drawn squeezed into a disc. In the hyperbolic plane every copy is the same size; here they shrink towards the rim, which is infinitely far away. Slide, next to Move and Draw, drags the whole disc.';
  const PENROSE_NOTE = 'A Penrose tiling never repeats, so no slide leaves it unchanged, yet it has a 5-fold centre, which no repeating pattern can. Its two tiles always occur in the golden ratio, 1.618… to 1.';
  // Colour schemes for New design, of the sort sold as wall tiles. Links give
  // a scheme by its place here, so new ones go at the end.
  const PALETTES = [
    { name: 'Delft blue', colours: ['#1f4e9c', '#f4f1ea', '#6f93cf'], grout: '#d9d4c7' },
    { name: 'Zellige', colours: ['#0f6e6e', '#e8dcc2', '#c4552d', '#1d3557'], grout: '#efe6d2' },
    { name: 'Terracotta', colours: ['#b5532f', '#d98c5f', '#f0d9b5', '#7a3b22'], grout: '#e9dfcf' },
    { name: 'Sage and cream', colours: ['#8fa98a', '#e9e4d4', '#5e7a5a'], grout: '#fbfaf5' },
    { name: 'Marble', colours: ['#f2f2f0', '#cfcfcc', '#2b2b2b', '#8a8a86'], grout: '#ffffff' },
    { name: 'Navy and brass', colours: ['#1b2a41', '#c9a227', '#e8e3d6'], grout: '#0d1520' },
    { name: 'Seaside', colours: ['#2a9d8f', '#e9f5f2', '#8ecae6', '#264653'], grout: '#ffffff' },
    { name: 'Blush', colours: ['#e8b4b8', '#f6e7e1', '#a26769', '#eed6d3'], grout: '#fff8f5' },
    { name: 'Charcoal and white', colours: ['#2f3136', '#f4f4f2'], grout: '#9a9a9a' },
    { name: 'Retro mustard', colours: ['#e0a526', '#2f5d50', '#f3ead3', '#c0582b'], grout: '#f3ead3' },
    { name: 'Emerald', colours: ['#0b5d3b', '#3a9b6f', '#e5efe8', '#c8a25a'], grout: '#f5f5ef' },
    { name: 'Ink on paper', colours: ['#f4efe4', '#e3d5b8', '#6b8f9c'], grout: '#222222' },
    { name: 'Pastels', colours: ['#f7b7c5', '#a9dcc3', '#a8cdf0', '#fbe39a', '#cdb8ea'], grout: '#ffffff' },
    { name: 'Primary colours', colours: ['#d62839', '#f7c815', '#1f55b5'], grout: '#ffffff' },
  ];
  const MODE_TEXT = { shape: 'a colour for each tile shape', mirror: 'mirror images in their own colour', copy: 'each copy around a centre in turn', checker: 'alternating cell by cell' };
  const ZOOM_CLOSEST = 1, ZOOM_FARTHEST = 12; // cells across the view
  const PENROSE_RADIUS = 24; // how far out the tiling is made
  const PENROSE_EDGE = 0.5; // roughly how long a tile's side is
  const DEMO_SECONDS = 2.2; // at a playback speed of 1
  const HOLD_SECONDS = 0.6; // the pattern rests in its new place before the demo ends

  // Everything the page shows, apart from the quiz.
  const state = {
    group: byId.p4m,
    motif: 'tiles', // a motif's id, 'tiles', 'arch' for an Archimedean tiling, 'escher' for an Escher-style tile, 'lay' for a real tile layout, or '' for none
    arch: '4.8.8', // which Archimedean tiling
    archFor: {}, // the one last shown in each group
    archMode: false, // the user chose Archimedean tilings: keep showing them in each group that has one
    archColour: 'shape', // or 'direction', 'kind' or 'checker'
    layout: 'hb', // which real tile layout (src/layouts.js), shown while motif is 'lay'
    layoutRatio: 2, // its tiles' proportion, 1:n (where it has a choice)
    layoutColour: 'shape', // or 'direction' or 'checker' (alternating)
    layoutGrout: 0.06, // the joints, as a share of a tile's short side
    layoutTurn: 0, // degrees the whole layout is turned
    escher: 'fish', // which ready-made Escher-style design (src/escher.js)
    escherShapes: null, // its edge bends as edited, or null for the design's own
    escherEdit: true, // show the dots that reshape the tile
    palette: null, // a design from New design, or null for the plain colours
    finish: 'plain', // how the tiles look: a material or a way of painting (src/finishes.js)
    variation: 0, // 0: every copy exactly alike; up to 1: each tile a little different
    tileShapes: 2, // how many different tiles, for the tiles
    rosetteN: 6, // the n of the rosettes Cn and Dn
    hypTriple: '237', // the corners of the hyperbolic triangle
    hypCentre: 7, // which corner is in the middle of the disc
    hypView: Hyperbolic.IDENTITY, // how far the disc has been slid (a map of the disc)
    hypUniform: null, // the uniform tiling shown as the tiles of *pqr, by id ('237:v2'), or null
    sphN: 5, // the n of the sphere families (nn, *nn, …)
    sphView: null, // how the ball is turned (a 3×3 matrix); set below
    sphUniform: null, // the uniform polyhedron shown as the tiles of its kaleidoscope, by id ('532:v3'), or null
    penroseKind: 'rhombs', // 'kites', 'p1' (pentagons), 'grid' for de Bruijn's, or 'hats' or 'spectres'
    penroseStart: 'sun', // or 'star'
    penroseColour: 'tile', // 'direction', 'corners', 'halves' or 'cluster'
    monoClusters: false, // outline the hats' or spectres' clusters
    monoLevel: 1,
    hatShape: 30, // 0 chevron, 30 hat, 60 turtle, 90 comet
    spectreCurves: false,
    penroseArcs: false,
    penroseAmmann: false,
    penroseBend: 0, // 0 to 1
    gridOrder: 5,
    gridShifts: { 5: [0.2, 0.2, 0.2, 0.2, 0.2], 7: Array(7).fill(0.2), 8: Array(4).fill(0.5), 12: Array(6).fill(0.5) },
    gridPenrose: true, // keep five shifts adding up to a whole number
    interlock: 0.5, // how far tile edges bend, 0 to 1
    angle: 20, // degrees
    size: 1,
    offset: [0, 0], // of the motif from its home in the fundamental domain
    strokes: [], // drawn by the user, in the plane
    tool: 'move',
    show: { lattice: true, domain: false, centres: false, mirrors: false, glides: false },
    colour: true,
    zoom: 4, // cells across the shorter side of the view
    turn: 0, // of the whole view, used by the quiz so orientation gives nothing away
  };
  let demo = null; // { option, t, playing, held }
  let quiz = null;
  // Scores are kept apart for the 17 and the friezes, whichever setting asked.
  const score = { wallpaper: { right: 0, tried: 0 }, frieze: { right: 0, tried: 0 }, rosette: { right: 0, tried: 0 } };
  let quizSet = 'wallpaper'; // what the quiz covers: 'wallpaper', 'frieze', 'both' or 'rosette'
  let dirty = true;
  let lastFrame = 0;

  const featureCache = new Map();
  const featuresOf = (g) => {
    const k = g.key || g.id;
    if (!featureCache.has(k)) featureCache.set(k, Groups.features(g));
    return featureCache.get(k);
  };

  // ---- The view: from the plane to the canvas -------------------------------

  const canvas = $('view');
  let ctx = canvas.getContext('2d');
  // While a picture is being saved, everything is drawn into a bigger canvas
  // of its own: ctx points at it and exportRatio replaces devicePixelRatio.
  let exportRatio = 0;
  // The same for the small pictures in the Discover menus: their width and
  // height, as if on screen, instead of the canvas's own.
  let pictureSize = 0;

  function makeView() {
    const left = 0, top = 0, w = pictureSize || canvas.clientWidth, h = pictureSize || canvas.clientHeight;
    // A frieze is a thin strip, so it is shown larger.
    // An Archimedean tiling is shown by its edges: 2.5 edges per step of Zoom.
    // A rosette (of radius 1) fills most of the view at the usual zoom.
    // A tile layout likewise, by its tiles' short sides.
    const archL = state.motif === 'arch' && !state.group.penrose && !state.group.frieze && !state.group.rosette && !state.group.hyperbolic && !state.group.sphere ? Archimedean.byId[state.arch].L : layoutOn() ? layoutCell().L : 0;
    let scale = Math.min(w, h) / (archL ? (state.zoom * 2.5) / archL : state.zoom * (state.group.frieze || state.group.rosette ? 0.6 : 1));
    let { x: cx, y: cy } = state.group.home || { x: 0, y: 0 };
    // A hyperbolic pattern's disc (radius 1) fills the view at the usual zoom.
    if (state.group.hyperbolic || state.group.sphere) scale = (Math.min(w, h) / 2.06) * (4 / state.zoom);
    // Dragging an Archimedean tiling moves the view, so the overlays move with it.
    if (archL) { cx -= state.offset[0]; cy -= state.offset[1]; }
    // An Escher-style tile: centred on the original tile, dragged like a tiling,
    // and drawn with y up (the designs were drawn that way), which is the
    // plane seen from the other side: the overlays use the same view.
    const escher = escherOn();
    if (escher) { [cx, cy] = escherNow().centre; cx -= state.offset[0]; cy -= state.offset[1]; }
    const flip = escher ? -1 : 1;
    if (state.group.frieze) cy = 0;
    if (state.group.rosette) { cx = 0; cy = 0; }
    // In the quiz a frieze is slid along by a random amount, so where the
    // motif sits says nothing.
    if (state.group.frieze && quiz) cx += quiz.shift;
    if (state.group.penrose) {
      // Dragging pans over the tiling, which only reaches so far.
      const far = Math.hypot(...state.offset), most = PENROSE_RADIUS / 2;
      if (far > most) state.offset = state.offset.map((v) => (v * most) / far);
      // Centred on the centre of symmetry, if there is one.
      const centre = penroseTiling().centre || [0, 0];
      cx = centre[0] - state.offset[0];
      cy = centre[1] - state.offset[1];
    }
    const turn = viewTurn();
    const c = Math.cos(turn) * scale, s = Math.sin(turn) * scale;
    const mx = left + w / 2, my = top + h / 2;
    // screen = R (p - centre) + middle of the panel, as an affine map like the groups use.
    const toScreen = { a: c, b: -s * flip, c: s, d: c * flip, e: mx - c * cx + s * flip * cy, f: my - s * cx - c * flip * cy };
    const toPlane = ([X, Y]) => {
      const dx = X - mx, dy = Y - my;
      return [cx + (c * dx + s * dy) / (scale * scale), cy + (flip * (-s * dx + c * dy)) / (scale * scale)];
    };
    const corners = [[left, top], [left + w, top], [left, top + h], [left + w, top + h]].map(toPlane);
    const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
    const box = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
    return { w, h, scale, toScreen, toPlane, box };
  }

  const setTransform = (m) => {
    const r = exportRatio || devicePixelRatio || 1;
    ctx.setTransform(r * m.a, r * m.c, r * m.b, r * m.d, r * m.e, r * m.f);
  };
  const translation = (x, y) => ({ ...IDENTITY, e: x, f: y });

  // ---- The pattern ----------------------------------------------------------

  let shapeKey = '';
  let shapes = null; // for each operation: its Path2D objects and how far it reaches

  // What gets copied, before copying: the motif (one shape) or the seed tiles
  // (one shape per seed), as [{ polygons, index }].
  function baseShapes() {
    const g = state.group;
    const where = { angle: state.angle * Math.PI / 180, size: state.size, offset: state.offset };
    if (state.motif === 'arch' || state.motif === 'escher' || state.motif === 'lay') return []; // drawn by drawArchimedean, drawEscher or drawLayout; only strokes are copied here
    if (state.motif === 'tiles') {
      const [seeds] = Motifs.place(g, { polygons: [Tiles.SEEDS[state.tileShapes]] }, where);
      return Tiles.tiles(g, seeds, { interlock: state.interlock }).map((polygon, index) => ({ polygons: [polygon], index }));
    }
    return [{ polygons: Motifs.place(g, Motifs.byId[state.motif], where), index: 0 }];
  }

  function pathOf(op, points, closed, path = new Path2D(), reach = () => {}) {
    points.forEach((p, k) => {
      const q = apply(op, p);
      reach(q);
      if (k) path.lineTo(q[0], q[1]); else path.moveTo(q[0], q[1]);
    });
    if (closed) path.closePath();
    else if (points.length === 1) {
      const q = apply(op, points[0]);
      path.lineTo(q[0] + 1e-4, q[1]);
    }
    return path;
  }

  // One set of paths per operation of the group, in the plane; the lattice
  // translations are added while drawing.
  function buildShapes() {
    const key = JSON.stringify([state.group.key || state.group.id, state.motif, state.angle, state.size, state.offset, state.tileShapes,
      state.interlock, state.strokes.length, state.strokes.at(-1)?.length, state.strokes.at(-1)?.at(-1), state.strokes[0]?.[0]]);
    if (key === shapeKey) return shapes;
    shapeKey = key;
    const g = state.group;
    const base = baseShapes();
    const tiles = state.motif === 'tiles';
    let spill = [Infinity, -Infinity, Infinity, -Infinity];
    const reach = (p) => {
      const [u, v] = g.toFrac(p);
      spill = [Math.min(spill[0], u), Math.max(spill[1], u), Math.min(spill[2], v), Math.max(spill[3], v)];
    };
    // Each base shape's middle, radius, long axis and outline, in its own
    // place, for the finishes; every copy carries them by its move.
    const looks = base.map((shape) => {
      const pts = shape.polygons.flat();
      return pts.length ? { ...Finishes.extent(pts), axis: Finishes.axisOf(pts), points: shape.polygons.length === 1 ? shape.polygons[0] : null } : null;
    });
    shapes = g.ops.map((op) => {
      const fills = base.map((shape, i) => {
        const path = new Path2D();
        for (const poly of shape.polygons) pathOf(op, poly, true, path, reach);
        return { path, index: shape.index, look: looks[i] };
      });
      const line = new Path2D();
      for (const stroke of state.strokes) pathOf(op, stroke, false, line, reach);
      // The move as the finishes (and the canvas) write it: the group's ops
      // are rows (x' = a x + b y + e), a canvas matrix columns.
      const frame = { a: op.a, b: op.c, c: op.b, d: op.d, e: op.e, f: op.f };
      return { fills, line, reflected: op.det < 0, op, frame };
    });
    if (!Number.isFinite(spill[0])) spill = [0, 1, 0, 1];
    shapes.spill = spill;
    shapes.tiles = tiles;
    return shapes;
  }

  // The colour of one tile in a design: by its shape, by whether it is a
  // mirror image, by which copy it is, or alternating from cell to cell.
  function designColour(pal, index, reflected, copy, cell) {
    const n = pal.colours.length;
    const pick = (k) => pal.colours[(k + pal.shift) % n];
    if (pal.mode === 'mirror') return pick(index * 2 + (reflected ? 1 : 0));
    if (pal.mode === 'copy') return pick(copy + index);
    if (pal.mode === 'checker') return pick(index + Math.abs(cell.i + cell.j) % 2);
    return pick(index);
  }

  // ---- Finishes (src/finishes.js) -------------------------------------------

  const finishOn = () => state.finish !== 'plain' && !!Finishes.byId[state.finish];
  // While dragging or acting out, the finish leaves out its slower touches.
  const quick = () => !!grip || !!(demo && demo.playing);
  // Device pixels per unit of the view's plane.
  const devicePx = (view) => view.scale * (exportRatio || devicePixelRatio || 1);
  // Fills a tile with the finish (or flat colour). o: kind (which tile, so
  // that with the colour it picks the look), id (which copy), frame (the
  // copy's move, from the tile's own place to the current coordinates),
  // centre, radius, axis, points (in the tile's own place), size (a typical
  // tile radius there, steady while dragging), px (device pixels per current unit).
  function fillTile(path, colour, o) {
    if (!finishOn()) { ctx.fillStyle = colour; ctx.fill(path); return; }
    Finishes.paint(ctx, path, {
      ...o, key: `${o.kind}|${colour}`, finish: state.finish, colour, variation: state.variation,
      grout: state.palette ? state.palette.grout : INK.ground, quick: quick(),
    });
  }
  // The line round a tile: grout, or what suits the finish (stitches for
  // cloth and quilt, paper for the painted finishes, nothing for cut paper).
  function edgeTile(path, grout, width, view, part = false) {
    if (!finishOn()) { ctx.strokeStyle = grout; ctx.lineWidth = width; ctx.stroke(path); return; }
    Finishes.strokeEdge(ctx, path, { finish: state.finish, grout, width, px: devicePx(view), part });
  }
  // A typical tile radius in a group's units: a cell's area shared among its tiles.
  function tileRadius(g, perCell) {
    let area;
    if (g.rosette) area = Math.PI * g.radius * g.radius;
    else if (g.frieze) area = Math.hypot(...g.toWorld([1, 0])) * 2 * g.strip;
    else { const a = g.toWorld([1, 0]), b = g.toWorld([0, 1]); area = Math.abs(a[0] * b[1] - a[1] * b[0]); }
    return Math.sqrt(area / Math.max(1, perCell) / Math.PI) * 1.15;
  }

  // Draws every copy that can reach the box, each through `extra` (used to move
  // the whole pattern while acting out a symmetry).
  function drawPattern(view, box, extra = IDENTITY, alpha = 1, mob) {
    if (state.group.penrose) { drawPenrose(view, extra, alpha); return; }
    if (state.group.hyperbolic) { drawHyperbolic(view, extra, alpha, mob); return; }
    if (state.group.sphere) { drawSphere(view, extra, alpha, mob); return; }
    const g = state.group;
    const all = buildShapes();
    let spill = all.spill;
    if (state.motif === 'arch' || escherOn() || layoutOn()) {
      const a = state.motif === 'arch' ? archCell().spill : layoutOn() ? layoutCell().spill : escherNow().spill;
      spill = [Math.min(spill[0], a[0]), Math.max(spill[1], a[1]), Math.min(spill[2], a[2]), Math.max(spill[3], a[3])];
    }
    const range = Groups.cellRange(g, box, spill);
    // A frieze has a single row of cells, inside its strip.
    if (g.frieze) { range.j0 = 0; range.j1 = 0; }
    // A rosette is drawn once: it does not repeat.
    if (g.rosette) { range.i0 = 0; range.i1 = 0; range.j0 = 0; range.j1 = 0; }
    const width = 2.5 / view.scale;
    const cells = [];
    for (let i = range.i0; i <= range.i1; i++) {
      for (let j = range.j0; j <= range.j1; j++) {
        const [tx, ty] = g.toWorld([i, j]);
        cells.push({ i, j, m: compose(view.toScreen, compose(extra, translation(tx, ty))) });
      }
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha;
    if (state.motif === 'arch') drawArchimedean(view, cells);
    if (layoutOn()) drawLayout(view, cells);
    if (escherOn()) drawEscher(view, cells);
    if (g.rosette) {
      // The rosette's disc, which moves with the pattern: grout for a design.
      setTransform(compose(view.toScreen, extra));
      ctx.beginPath();
      ctx.arc(0, 0, g.radius, 0, 2 * Math.PI);
      ctx.fillStyle = state.palette ? state.palette.grout : '#161b26';
      ctx.fill();
    }
    if (g.frieze) {
      // Everything is cut off at the strip's edges, which move with the pattern.
      ctx.save();
      setTransform(compose(view.toScreen, extra));
      const strip = stripRect(view);
      ctx.beginPath();
      ctx.rect(...strip);
      ctx.fillStyle = (finishOn() && Finishes.ground(state.finish)) || (state.palette ? state.palette.grout : '#161b26');
      ctx.fill();
      ctx.clip();
    }
    const finishing = finishOn();
    const tileSize = finishing ? tileRadius(g, g.ops.length * Math.max(1, all[0] ? all[0].fills.length : 1)) : 1;
    const look = (fill, shape, k, cell) => fill.look && {
      kind: fill.index, id: Finishes.hash(cell.i, cell.j, k, fill.index), frame: shape.frame,
      centre: fill.look.centre, radius: fill.look.radius, axis: fill.look.axis, points: fill.look.points, size: tileSize, px: devicePx(view),
    };
    for (const cell of cells) {
      setTransform(cell.m);
      all.forEach((shape, k) => {
        for (const fill of shape.fills) {
          if (state.palette) {
            const pal = state.palette;
            const colour = designColour(pal, fill.index, shape.reflected, k, cell);
            if (finishing && fill.look) fillTile(fill.path, colour, look(fill, shape, k, cell));
            else { ctx.fillStyle = colour; ctx.fill(fill.path); }
            edgeTile(fill.path, pal.grout, pal.groutWidth, view);
            continue;
          }
          const ink = INK.shapes[fill.index % INK.shapes.length][shape.reflected && state.colour ? 1 : 0];
          // With the fundamental domain shown, the original inside it is lit.
          const home = !quiz && state.show.domain && k === 0 && cell.i === 0 && cell.j === 0;
          if (finishing && fill.look) {
            fillTile(fill.path, home ? ink.home : ink.fill, look(fill, shape, k, cell));
            edgeTile(fill.path, ink.edge, width * (all.tiles ? 0.5 : 0.6), view);
            continue;
          }
          ctx.fillStyle = home ? ink.home : ink.fill;
          ctx.strokeStyle = ink.edge;
          ctx.lineWidth = width * (all.tiles ? 0.5 : 0.6);
          ctx.fill(fill.path);
          ctx.stroke(fill.path);
        }
        ctx.strokeStyle = INK.shapes[0][shape.reflected && state.colour ? 1 : 0].edge;
        ctx.lineWidth = width;
        ctx.stroke(shape.line);
      });
    }
    if (g.rosette && !all.tiles) {
      // The rim of the disc.
      setTransform(compose(view.toScreen, extra));
      ctx.beginPath();
      ctx.arc(0, 0, g.radius, 0, 2 * Math.PI);
      ctx.strokeStyle = state.palette ? state.palette.grout : '#96a0b255';
      ctx.lineWidth = 1.5 / view.scale;
      ctx.stroke();
    }
    if (g.frieze) {
      ctx.restore();
      // The strip's two edges.
      setTransform(compose(view.toScreen, extra));
      const [x, y, w, h] = stripRect(view);
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + w, y);
      ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h);
      ctx.strokeStyle = state.palette ? state.palette.grout : INK.muted;
      ctx.lineWidth = (state.palette ? 2 : 1.5) / view.scale;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // The strip of a frieze, long enough to cross the view however it is moved,
  // as x, y, width, height.
  function stripRect(view) {
    const { box } = view;
    const reach = Math.hypot(box.x1 - box.x0, box.y1 - box.y0) + 2;
    const mx = (box.x0 + box.x1) / 2;
    const h = state.group.strip;
    return [mx - reach, -h, 2 * reach, 2 * h];
  }

  // ---- The Archimedean tilings ----------------------------------------------

  // Plain colours by shape: blue triangles, orange squares, green hexagons,
  // purple octagons, gold dodecagons. Other ways of colouring take them in turn.
  const ARCH_INK = { 3: INK.shapes[0][0], 4: INK.shapes[0][1], 6: INK.shapes[1][0], 8: INK.shapes[2][0], 12: INK.shapes[2][1] };
  const ARCH_TURN = [INK.shapes[0][0], INK.shapes[0][1], INK.shapes[1][0], INK.shapes[2][0], INK.shapes[1][1], INK.shapes[2][1]];
  const ARCH_COLOUR_TEXT = { shape: 'a colour for each shape', direction: 'coloured by which way the tiles face', kind: 'coloured by position', checker: 'alternating colours' };

  // The current tiling's cell, with a path for each polygon and how far the
  // polygons reach outside the cell (in cells).
  function archCell() {
    const c = Archimedean.cell(state.arch);
    if (!c.paths) {
      c.paths = c.polygons.map((poly) => pathOf(IDENTITY, poly.points, true));
      const fr = c.polygons.flatMap((poly) => poly.points.map(c.group.toFrac));
      c.spill = [Math.min(...fr.map((q) => q[0])), Math.max(...fr.map((q) => q[0])), Math.min(...fr.map((q) => q[1])), Math.max(...fr.map((q) => q[1]))];
    }
    return c;
  }

  // The shape coloured by direction: the largest one that faces more than one way.
  function directionShape(c) {
    const ns = c.sides.filter((n) => c.facings[n].length > 1);
    return ns.length ? Math.max(...ns) : 0;
  }

  // The ways of colouring that make a difference for this tiling.
  function archColours(c) {
    const list = ['shape'];
    if (directionShape(c)) list.push('direction');
    if (c.kinds > c.sides.length) list.push('kind');
    if (c.sides.length === 1 && c.facings[c.sides[0]].length === 1) list.push('checker');
    return list;
  }

  // Which colour, counted from 0, a polygon gets.
  function archClass(c, poly, cell) {
    const mode = archColours(c).includes(state.archColour) ? state.archColour : 'shape';
    if (mode === 'direction') {
      const n = directionShape(c);
      if (c.sides.length === 1) return poly.facing;
      return poly.n === n ? 1 + poly.facing : 0;
    }
    if (mode === 'kind') return poly.kind;
    // Squares as a chequerboard; hexagons in three colours, no two alike side by side.
    if (mode === 'checker') { const m = c.sides[0] === 6 ? 3 : 2; return (((cell.i + cell.j) % m) + m) % m; }
    return c.sides.indexOf(poly.n);
  }

  function drawArchimedean(view, cells) {
    const c = archCell();
    const pal = state.palette;
    const mode = archColours(c).includes(state.archColour) ? state.archColour : 'shape';
    // Grout as a share of an edge; plain tiles get a fine line.
    const line = pal ? (pal.groutWidth * 2.5) / c.L : 1.2 / view.scale;
    const finishing = finishOn();
    if (finishing && !c.looks) c.looks = c.pieces.map((pts) => Finishes.extent(pts));
    for (const cell of cells) {
      setTransform(cell.m);
      c.polygons.forEach((poly, k) => {
        const cls = archClass(c, poly, cell);
        let fill, edge;
        if (pal) {
          fill = pal.colours[(cls + pal.shift) % pal.colours.length];
          edge = pal.grout;
        } else {
          const ink = mode === 'shape' ? ARCH_INK[poly.n] : ARCH_TURN[cls % ARCH_TURN.length];
          fill = ink.fill;
          edge = ink.edge;
        }
        if (finishing) {
          // Each polygon in the frame of the piece it was copied from.
          const piece = c.looks[poly.kind];
          fillTile(c.paths[k], fill, { kind: poly.kind, id: Finishes.hash(cell.i, cell.j, k), frame: { a: poly.op.a, b: poly.op.c, c: poly.op.b, d: poly.op.d, e: poly.op.e, f: poly.op.f }, centre: piece.centre, radius: piece.radius, axis: 0, points: c.pieces[poly.kind], size: c.edge * 0.9, px: devicePx(view) });
          edgeTile(c.paths[k], edge, line, view);
          return;
        }
        ctx.fillStyle = fill;
        ctx.strokeStyle = edge;
        ctx.lineWidth = line;
        ctx.fill(c.paths[k]);
        ctx.stroke(c.paths[k]);
      });
    }
  }

  // Keeps the group and the tiling in step: the tiling must be one of this
  // group's (or the motif goes back to tiles), and is drawn in its own
  // version of the group when its cell has other proportions.
  // While the user is browsing Archimedean tilings (state.archMode), a group
  // without one shows tiles, and the next group with one shows its tiling again.
  function syncArch() {
    if (syncEscher()) return;
    if (syncLayout()) return;
    const g = state.group;
    const list = archListOf(g);
    if (state.archMode && !quiz) state.motif = list.length ? 'arch' : 'tiles';
    if (state.motif !== 'arch' || !list.length) {
      if (state.motif === 'arch') state.motif = 'tiles';
      if (g.key) state.group = byId[g.id];
      return;
    }
    if (!list.some((t) => t.id === state.arch)) state.arch = (list.find((t) => t.id === state.archFor[g.id]) || list[0]).id;
    state.archFor[g.id] = state.arch;
    state.group = Archimedean.cell(state.arch).group;
  }

  // The Archimedean tilings of a group (none for friezes, rosettes and Penrose).
  const archListOf = (g) => (g.penrose || g.frieze || g.rosette || g.hyperbolic || g.sphere ? [] : Archimedean.forGroup(g.id));
  // Whether Archimedean browsing is on but this group has none, so it shows tiles.
  const archAway = () => state.archMode && !quiz && !state.group.penrose && state.motif !== 'arch';
  const archTitle = (g) => {
    const list = archListOf(g);
    return list.length ? `Archimedean tiling${list.length > 1 ? 's' : ''} in ${g.id}: ${list.map((t) => t.id).join(', ')}` : '';
  };

  // Shows an Archimedean tiling, in its group.
  function chooseArch(id) {
    if (quiz) stopQuiz(false);
    const t = Archimedean.byId[id];
    if (!t) return;
    state.group = byId[t.group];
    state.arch = id;
    state.motif = 'arch';
    state.archMode = true;
    state.offset = [0, 0];
    demo = null;
    refresh();
  }

  function archNote() {
    const t = Archimedean.byId[state.arch];
    return `${t.id}${t.short !== t.id ? ` (${t.short})` : ''}, the ${t.name}: every corner has ${t.corner}. ${t.look} Its symmetry is ${t.group}.`;
  }


  // ---- Real tile layouts ----------------------------------------------------
  //
  // The patterns tilers lay (src/layouts.js): each is shown in its own group,
  // on the lattice its tiles need, and the view is turned so the layout lies
  // the way a tiler would lay it (then by Turn). Drawn like the Archimedean
  // tilings: one cell of tiles, copied cell by cell.

  const LAYOUT_COLOUR_TEXT = { shape: 'a colour for each size of tile', direction: 'coloured by which way the tiles lie', checker: 'alternating colours, no two side by side alike' };
  const LAYOUT_INK = [INK.shapes[0][1], INK.shapes[0][0], INK.shapes[1][0], INK.shapes[2][0], INK.shapes[1][1], INK.shapes[2][1]];
  const LAYOUT_GROUT = '#d9d3c5'; // in the plain colours, a pale grout, as on a real wall
  // What each group's moves are, in a few words, for the note.
  const LAYOUT_WHY = {
    p1: 'it only repeats by sliding: no turns, mirrors or glides',
    p2: 'half turns, but no mirrors or glides',
    pm: 'mirrors one way, and nothing else',
    cm: 'mirrors one way, with glides between them',
    pmm: 'mirrors both ways, with half turns where they cross',
    pmg: 'mirrors one way, glides the other, and half turns off the mirrors',
    pgg: 'glides both ways and half turns, but no mirrors',
    cmm: 'mirrors both ways, half turns, and glides between the mirrors',
    p4: 'quarter turns, but no mirrors, so its mirror image is a different layout',
    p4m: 'quarter turns, and mirrors through them',
    p4g: 'quarter turns, and mirrors that miss the quarter-turn centres',
    p3m1: 'turns by a third, each centre on mirrors',
    p6m: 'sixfold turns, and mirrors through them',
  };
  function flatGroup(g) { return !g.penrose && !g.frieze && !g.rosette && !g.hyperbolic && !g.sphere; }
  function layoutOn() { return state.motif === 'lay' && flatGroup(state.group); }
  function layoutRatio() { return Layouts.ratioFor(Layouts.byId[state.layout], state.layoutRatio); }

  // The layout's cell, with a path for each tile and how far the tiles reach
  // outside the cell (in cells).
  function layoutCell() {
    const c = Layouts.cell(state.layout, layoutRatio());
    if (!c.paths) {
      c.paths = c.polygons.map((poly) => pathOf(IDENTITY, poly.points, true));
      const fr = c.polygons.flatMap((poly) => poly.points.map(c.group.toFrac));
      c.spill = [Math.min(...fr.map((q) => q[0])), Math.max(...fr.map((q) => q[0])), Math.min(...fr.map((q) => q[1])), Math.max(...fr.map((q) => q[1]))];
    }
    return c;
  }

  // The turn of the whole view: the quiz's, and for a layout the turn that
  // lays it as a tiler would, plus Turn.
  function viewTurn() {
    return state.turn + (layoutOn() ? layoutCell().theta + (state.layoutTurn * Math.PI) / 180 : 0);
  }

  function layoutMode() {
    const modes = Layouts.colourings(state.layout, layoutRatio());
    return modes.includes(state.layoutColour) ? state.layoutColour : 'shape';
  }
  // Which colour, counted from 0, a tile gets.
  function layoutClass(c, poly, cell) {
    const mode = layoutMode();
    if (mode === 'direction') return poly.lie;
    if (mode === 'checker') return Layouts.checkerOf(c, poly, cell.i, cell.j);
    return poly.kind;
  }

  function drawLayout(view, cells) {
    const c = layoutCell();
    const pal = state.palette;
    // The joints: at least a hairline, as real tiles always show one.
    const line = Math.max(state.layoutGrout * c.edge, 0.8 / view.scale);
    const grout = pal ? pal.grout : LAYOUT_GROUT;
    const finishing = finishOn();
    if (finishing && !c.looks) {
      c.looks = c.pieces.map((pts) => Finishes.extent(pts));
      // Planks (half as long again as they are wide, or more), long side along x.
      c.planks = c.pieces.map((pts) => {
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        return Math.max(...xs) - Math.min(...xs) >= 1.5 * (Math.max(...ys) - Math.min(...ys));
      });
    }
    // Wood: the finish gives each tile grain along or across, like parquet;
    // a plank's grain runs along it, as in real wood-look planks.
    const wood = finishing && Finishes.byId[state.finish] && Finishes.byId[state.finish].group === 'wood';
    for (const cell of cells) {
      setTransform(cell.m);
      c.polygons.forEach((poly, k) => {
        const cls = layoutClass(c, poly, cell);
        const fill = pal ? pal.colours[(cls + pal.shift) % pal.colours.length] : LAYOUT_INK[cls % LAYOUT_INK.length].fill;
        if (finishing) {
          // Each tile in the frame of its piece, so its texture turns with it.
          const piece = c.looks[poly.kind];
          const id = Finishes.hash(cell.i, cell.j, k);
          const axis = wood && c.planks[poly.kind] ? -Finishes.look(state.finish, `${poly.kind}|${fill}`, id, state.variation).grain : 0;
          fillTile(c.paths[k], fill, { kind: poly.kind, id, frame: { a: poly.op.a, b: poly.op.c, c: poly.op.b, d: poly.op.d, e: poly.op.e, f: poly.op.f }, centre: piece.centre, radius: piece.radius, axis, points: c.pieces[poly.kind], size: c.edge * 0.9, px: devicePx(view) });
          edgeTile(c.paths[k], grout, line, view);
          return;
        }
        ctx.fillStyle = fill;
        ctx.strokeStyle = grout;
        ctx.lineWidth = line;
        ctx.fill(c.paths[k]);
        ctx.stroke(c.paths[k]);
      });
    }
  }

  // Keeps the group and the layout in step: a layout shows in its own group
  // (on the cell shape it needs). Choosing another group shows a layout in
  // that one, or goes back to tiles where there is none.
  function syncLayout() {
    if (state.motif !== 'lay') return false;
    const g = state.group;
    const away = () => {
      state.motif = 'tiles';
      if (g.key) state.group = byId[g.id];
      return true;
    };
    if (!flatGroup(g) || quiz || !Layouts.byId[state.layout]) return away();
    if (g.id !== Layouts.groupName(state.layout, layoutRatio())) {
      const here = Layouts.inGroup(g.id);
      if (!here.length) return away();
      state.layout = here[0].id;
      state.layoutRatio = here[0].n;
      state.offset = [0, 0];
    }
    state.group = layoutCell().group;
    return true;
  }

  // Shows a layout, in its group, at its usual proportion unless one is given.
  function chooseLayout(id, n) {
    if (quiz) stopQuiz(false);
    const l = Layouts.byId[id];
    if (!l) return;
    state.layout = id;
    state.layoutRatio = Layouts.ratioFor(l, n === undefined ? l.ratio : n);
    state.motif = 'lay';
    state.archMode = false;
    state.hypUniform = null;
    state.sphUniform = null;
    state.offset = [0, 0];
    state.group = layoutCell().group;
    demo = null;
    refresh();
  }

  // A new proportion: the group can change with it (1:1 squares have more symmetry).
  function setLayoutRatio(n) {
    state.layoutRatio = n;
    state.group = layoutCell().group;
    demo = null;
    refresh();
  }

  const layoutProportion = (l, n) => (l.ratios.length ? ` (tiles 1:${n})` : '');
  const groutWord = (w) => (w > 0.1 ? 'wide' : w > 0.04 ? 'medium' : 'fine');

  function layoutNote() {
    const l = Layouts.byId[state.layout];
    const n = layoutRatio();
    const g = Layouts.groupName(state.layout, n);
    const mode = layoutMode();
    const cg = Layouts.groupName(state.layout, n, mode);
    let text = `${l.name}${layoutProportion(l, n)}: ${l.look} Its symmetry is ${g}: ${LAYOUT_WHY[g]}.`;
    if (cg !== g) text += ` Coloured ${mode === 'direction' ? 'by direction' : 'alternately'}, it keeps only ${cg} (${LAYOUT_WHY[cg]}): the other moves carry some tiles onto tiles of another colour.`;
    return text;
  }

  // The caption after New design.
  function layoutDesignNote(pal) {
    const l = Layouts.byId[state.layout];
    const n = layoutRatio();
    const mode = layoutMode();
    const g = Layouts.groupName(state.layout, n), cg = Layouts.groupName(state.layout, n, mode);
    return `${pal.name} · ${l.name}${l.ratios.length ? ` 1:${n}` : ''} · ${LAYOUT_COLOUR_TEXT[mode]} · ${groutWord(state.layoutGrout)} grout. ${cg !== g ? `The tiles have ${g}; these colours keep only ${cg}` : 'Same symmetry'}; N for another.`;
  }

  // The browser of all the layouts, with a picture of each, in families.
  const LAYOUT_FAMILIES = [
    ['Rows', ['stack', 'vstack', 'run', 'third']],
    ['Herringbone and chevron', ['hb', 'hb90', 'dhb', 'chev']],
    ['Woven', ['bw', 'bwdot']],
    ['Squares and mixed sizes', ['hop', 'wind', 'fr']],
    ['Other shapes', ['hex', 'lhex', 'fish', 'arab']],
  ];
  function buildLayoutPicker() {
    const ink = LAYOUT_INK.map((i) => i.fill);
    $('layoutCards').replaceChildren(...LAYOUT_FAMILIES.flatMap(([title, ids]) => {
      const h = document.createElement('h3');
      h.textContent = title;
      return [h, ...ids.map((id) => {
        const l = Layouts.byId[id];
        const group = Layouts.groupName(id, l.ratio);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'arch-card';
        button.dataset.layout = id;
        button.title = `${l.name}: ${l.look} Shown in ${group}`;
        button.innerHTML = Layouts.thumbnail(id, { size: 88, ink, edge: LAYOUT_GROUT });
        const text = document.createElement('span');
        const lines = [[l.name, 'arch-id'], [l.common, 'arch-common'], [l.ratios.length ? `tiles 1:${l.ratio}${l.ratios.length > 1 ? ` (or ${l.ratios.filter((r) => r !== l.ratio).map((r) => `1:${r}`).join(', ')})` : ''}` : 'one shape', 'arch-name'], [`in ${group}`, 'arch-group']];
        for (const [line, cls] of lines) {
          const span = document.createElement('span');
          span.className = cls;
          span.textContent = line;
          text.append(span);
        }
        button.append(text);
        button.addEventListener('click', () => {
          $('layoutPicker').hidePopover();
          chooseLayout(id);
        });
        return button;
      })];
    }));
  }

  // ---- Escher-style tiles -------------------------------------------------
  //
  // One tile, bent into a creature or shape, copied over the plane by its
  // group (src/isohedral.js has the tiling types, src/escher.js the designs).
  // The original tile shows dots on its edges: dragging one bends that edge,
  // and the matching edge, which the group carries onto it, follows.

  // Plain colours, used until New design picks a palette.
  const ESCHER_INK = ['#d8a35d', '#6f9bd1', '#c7756c', '#86b37c'];
  const ESCHER_MARK = '#1b1f2a';
  const escherOn = () => state.motif === 'escher' && !state.group.penrose && !state.group.frieze && !state.group.rosette && !state.group.hyperbolic && !state.group.sphere;
  let escherCache = null;

  // The design shown: a ready-made one or the plain one of a tiling type.
  const escherDesign = () => Escher.get(state.escher) || Escher.PRESETS[0];
  const escherProto = (d) => Isohedral.prototile(d.type, d.params, { place: d.place });
  // The design to show in a group: the one shown if it is in that group, else
  // the first ready-made one there, else the plain one of the first tiling
  // type there; null where there is none (p3m1).
  function escherFor(g) {
    const cur = Escher.get(state.escher);
    if (cur && Isohedral.byId[cur.type].group === g.id) return cur.id;
    const here = Escher.PRESETS.find((d) => Isohedral.byId[d.type].group === g.id);
    if (here) return here.id;
    const t = Isohedral.TYPES.find((x) => x.group === g.id);
    return t ? t.id : null;
  }

  function escherNow() {
    const d = escherDesign();
    const shapes = state.escherShapes || d.shapes;
    const pal = state.palette;
    const want = pal ? Math.min(d.colours, Math.max(2, pal.colours.length)) : d.colours;
    const key = JSON.stringify([d.id, shapes, want]);
    if (escherCache && escherCache.key === key) return escherCache;
    const proto = (escherCache && escherCache.d === d) ? escherCache.proto : escherProto(d);
    const { polygon } = Isohedral.outline(proto, shapes);
    const path = new Path2D();
    polygon.forEach((p, k) => (k ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
    const eyes = new Path2D(), lines = new Path2D();
    for (const m of d.marks) {
      const at = m.eye || m.dot;
      if (at) { eyes.moveTo(at[0] + m.r, at[1]); eyes.arc(at[0], at[1], m.r, 0, 2 * Math.PI); }
      if (m.line) m.line.forEach((p, k) => (k ? lines.lineTo(p[0], p[1]) : lines.moveTo(p[0], p[1])));
    }
    let spill = [Infinity, -Infinity, Infinity, -Infinity];
    for (const p of polygon) {
      const [u, v] = proto.group.toFrac(p);
      spill = [Math.min(spill[0], u), Math.max(spill[1], u), Math.min(spill[2], v), Math.max(spill[3], v)];
    }
    const xs = proto.vertices.map((v) => v[0]), ys = proto.vertices.map((v) => v[1]);
    const centre = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    const colouring = (escherCache && escherCache.d === d && escherCache.want === want) ? escherCache.colouring : Isohedral.colouring(proto, want);
    escherCache = { key, d, proto, shapes, polygon, path, eyes, lines, spill, centre, colouring, want };
    return escherCache;
  }

  // Keeps the group in step with the design: an Escher tile shows in its own
  // group (on the cell shape it needs). Choosing another group shows a design
  // in that one, or leaves Escher tiles where there is none.
  function syncEscher() {
    if (state.motif !== 'escher') return false;
    const g = state.group;
    if (!g.penrose && !g.frieze && !g.rosette && !g.hyperbolic && !g.sphere && !quiz && g.id !== escherNow().proto.group.id && escherFor(g)) {
      state.escher = escherFor(g);
      state.escherShapes = null;
      state.offset = [0, 0];
      state.zoom = escherDesign().zoom;
    }
    if (g.penrose || g.frieze || g.rosette || g.hyperbolic || g.sphere || g.id !== escherNow().proto.group.id || quiz) {
      state.motif = 'tiles';
      if (g.key) state.group = byId[g.id];
      return true;
    }
    state.group = escherNow().proto.group;
    return true;
  }

  function drawEscher(view, cells) {
    const e = escherNow();
    const g = state.group;
    const pal = state.palette;
    const colours = pal ? pal.colours : ESCHER_INK;
    const line = pal ? pal.groutWidth : 1.4 / view.scale;
    const finishing = finishOn();
    const tileSize = finishing ? tileRadius(g, e.proto.reps ? e.proto.reps.length : g.ops.length) : 1;
    if (finishing && !e.look) e.look = { ...Finishes.extent(e.polygon), axis: Finishes.axisOf(e.polygon) };
    for (const cell of cells) {
      // A tile with symmetry of its own is made by several operations: once each.
      e.proto.reps.forEach((k) => {
        const op = g.ops[k];
        setTransform(compose(cell.m, op));
        const cls = e.colouring ? e.colouring.of(k, cell.i, cell.j) : k;
        const colour = colours[(cls + (pal ? pal.shift : 0)) % colours.length];
        if (finishing) {
          fillTile(e.path, colour, { kind: cls, id: Finishes.hash(cell.i, cell.j, k), frame: IDENTITY, centre: e.look.centre, radius: e.look.radius, axis: e.look.axis, points: e.polygon, size: tileSize, px: devicePx(view) });
          edgeTile(e.path, pal ? pal.grout : ESCHER_MARK, line, view);
        } else {
          ctx.fillStyle = colour;
          ctx.fill(e.path);
          ctx.strokeStyle = pal ? pal.grout : ESCHER_MARK;
          ctx.lineWidth = line;
          ctx.stroke(e.path);
        }
        ctx.fillStyle = pal ? pal.grout : ESCHER_MARK;
        ctx.fill(e.eyes);
        ctx.strokeStyle = pal ? pal.grout : ESCHER_MARK; // a finish may have left its own
        ctx.lineWidth = Math.max(line * 0.7, 1 / view.scale);
        ctx.stroke(e.lines);
      });
    }
  }

  // The dots on the original tile's edges: every control point of every edge
  // that may bend (on every edge with that shape), and a spare one on an edge
  // with none, which adds a point when dragged. S-curves and mirror-curves
  // show the first half's (a mirror-curve's middle too).
  function escherHandles() {
    const e = escherNow();
    const out = [];
    for (const edge of e.proto.edges) {
      const master = e.proto.edges[edge.master];
      if (master.role === 'I') continue;
      const pts = (e.shapes[master.index] || []);
      const list = pts.map((q, k) => ({ q, k })).filter(({ q }) => (master.role === 'S' ? q[0] < 0.5 : master.role === 'U' ? q[0] <= 0.5 : true));
      const spare = !list.length;
      if (spare) list.push({ q: master.role === 'S' ? [0.25, 0] : [0.5, 0], k: -1 });
      for (const { q, k } of list) {
        const A = master.a, d = [master.b[0] - A[0], master.b[1] - A[1]];
        const p = [A[0] + q[0] * d[0] + q[1] * d[1], A[1] + q[0] * d[1] - q[1] * d[0]];
        out.push({ edge: master.index, k, spare, at: apply(edge.toThis, p), onto: edge.toThis });
      }
    }
    return out;
  }

  // The control point (t, n) of master edge `index` for a point p of the plane
  // that the move `onto` carried there.
  function escherLocal(index, onto, p) {
    const e = escherNow();
    const q = apply(Isohedral.inverse(onto), p);
    const m = e.proto.edges[index];
    const A = m.a, d = [m.b[0] - A[0], m.b[1] - A[1]], L2 = d[0] * d[0] + d[1] * d[1];
    const x = q[0] - A[0], y = q[1] - A[1];
    let t = (x * d[0] + y * d[1]) / L2, n = (x * d[1] - y * d[0]) / L2;
    // An S-curve's second half is the turned copy of its first; a
    // mirror-curve's, the mirror image.
    if (m.role === 'S' && t > 0.5) { t = 1 - t; n = -n; }
    if (m.role === 'U' && t > 0.5) t = 1 - t;
    t = Math.min(m.role === 'S' ? 0.47 : m.role === 'U' ? 0.5 : 0.97, Math.max(0.03, t));
    n = Math.max(-1.2, Math.min(1.2, n));
    return [Math.round(t * 1000) / 1000, Math.round(n * 1000) / 1000];
  }

  // Tries new bends; keeps them only if the tile does not cross itself.
  function escherTry(shapes) {
    const e = escherNow();
    if (!Isohedral.valid(e.proto, shapes)) return false;
    state.escherShapes = shapes;
    dirty = true;
    return true;
  }
  const escherCopy = () => Object.fromEntries(Object.entries(escherNow().shapes).map(([k, v]) => [k, v.map((q) => [...q])]));

  function drawEscherHandles(view) {
    if (!escherOn() || !state.escherEdit || exportRatio || quiz) return;
    const e = escherNow();
    setTransform(view.toScreen);
    ctx.lineWidth = 2 / view.scale;
    ctx.strokeStyle = '#ffffff';
    ctx.setLineDash([6 / view.scale, 4 / view.scale]);
    ctx.stroke(e.path);
    ctx.setLineDash([]);
    setTransform(IDENTITY);
    for (const h of escherHandles()) {
      const [x, y] = apply(view.toScreen, h.at);
      ctx.beginPath();
      ctx.arc(x, y, h.spare ? 4.5 : 5.5, 0, 2 * Math.PI);
      ctx.fillStyle = h.spare ? 'rgba(255,255,255,0.25)' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = ESCHER_MARK;
      ctx.stroke();
    }
  }

  // The edges reshaped from the design as made (for a link, which stays short
  // that way): { edge: points }, an empty list for an edge made straight.
  function escherChanges() {
    if (!state.escherShapes) return null;
    const own = escherDesign().shapes;
    const out = {};
    for (const k of new Set([...Object.keys(own), ...Object.keys(state.escherShapes)])) {
      const mine = state.escherShapes[k] || [];
      if (JSON.stringify(mine) !== JSON.stringify(own[k] || [])) out[k] = mine;
    }
    return Object.keys(out).length ? out : null;
  }

  // Shows a design (ready-made, or the plain one of a tiling type), in its group.
  // keep: keep the reshaping when it is the design already chosen.
  function chooseEscher(id, keep = false) {
    if (quiz) stopQuiz(false);
    const d = Escher.get(id);
    if (!d) return;
    if (!keep || id !== state.escher) state.escherShapes = null;
    state.escher = id;
    state.motif = 'escher';
    state.archMode = false;
    state.hypUniform = null;
    state.group = byId[Isohedral.byId[d.type].group];
    state.offset = [0, 0];
    if (d.zoom) state.zoom = d.zoom; // so the tile is big enough to reshape
    demo = null;
    refresh();
  }

  function escherNote() {
    const e = escherNow();
    const t = e.proto.type;
    const edited = state.escherShapes ? ' (reshaped)' : '';
    const kind = `tiling type IH ${t.ih} in Grünbaum and Shephard's numbering (${t.name.charAt(0).toLowerCase()}${t.name.slice(1)}).`;
    const head = e.d.plain ? `T${kind.slice(1)}${edited ? ' Reshaped.' : ''} One tile, copied by ${theGroup(state.group)}.`
      : `${e.d.name}${edited}: ${e.d.about} One tile, copied by ${theGroup(state.group)}; ${kind}`;
    return `${head}${state.escherEdit ? ' Drag the white dots to reshape it; the matching edge follows. Double-click an edge to add a dot, or a dot to remove it.' : ''}`;
  }

  // A small picture of a design, as SVG, for the browser.
  function escherThumb(d, size) {
    const proto = escherProto(d);
    const { polygon } = Isohedral.outline(proto, d.shapes, { per: 5 });
    const col = Isohedral.colouring(proto, d.colours);
    const xs = proto.vertices.map((v) => v[0]), ys = proto.vertices.map((v) => v[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const R = (d.view || 1.2) * 0.75;
    const box = { x0: cx - R, y0: cy - R, x1: cx + R, y1: cy + R };
    const k = size / (2 * R);
    const pt = (p) => `${((p[0] - box.x0) * k).toFixed(1)},${(size - (p[1] - box.y0) * k).toFixed(1)}`;
    let body = '';
    for (const c of Isohedral.copies(proto, box, 1)) {
      const poly = polygon.map((p) => apply(c.move, p));
      if (poly.every((p) => p[0] < box.x0) || poly.every((p) => p[0] > box.x1) || poly.every((p) => p[1] < box.y0) || poly.every((p) => p[1] > box.y1)) continue;
      body += `<polygon points="${poly.map(pt).join(' ')}" fill="${ESCHER_INK[col.of(c.op, c.i, c.j) % ESCHER_INK.length]}" stroke="${ESCHER_MARK}" stroke-width="0.8"/>`;
      for (const m of d.marks) {
        const at = m.eye || m.dot;
        if (at) { const [x, y] = pt(apply(c.move, at)).split(','); body += `<circle cx="${x}" cy="${y}" r="${(m.r * k).toFixed(1)}" fill="${ESCHER_MARK}"/>`; }
      }
    }
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">${body}</svg>`;
  }

  // One card of the Escher browser: a picture, the name and a few lines.
  function escherCard(d, lines, size) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'arch-card';
    button.dataset.escher = d.id;
    button.innerHTML = escherThumb(d, size);
    const text = document.createElement('span');
    for (const [line, cls] of lines) {
      const span = document.createElement('span');
      span.className = cls;
      span.textContent = line;
      text.append(span);
    }
    button.append(text);
    button.addEventListener('click', () => {
      $('escherPicker').hidePopover();
      chooseEscher(d.id);
    });
    return button;
  }

  // The browser: the ready-made designs, then every tiling type, by group
  // (those pictures are drawn when it is first opened, all at once, so the
  // list does not shift about as it fills).
  let escherTypesBuilt = false;
  function buildEscherPicker() {
    const cards = Escher.PRESETS.map((d) => {
      const t = Isohedral.byId[d.type];
      const b = escherCard(d, [[d.name, 'arch-id'], [d.about, 'arch-common'], [`IH ${t.ih} · ${t.name}`, 'arch-name'], [`in ${t.group}`, 'arch-group']], 88);
      b.title = `${d.name}: ${d.about} Shown in ${t.group}`;
      return b;
    });
    const head = document.createElement('h3');
    head.textContent = 'Ready-made designs';
    const more = document.createElement('h3');
    more.id = 'escherTypesHead';
    more.textContent = `All ${Isohedral.TYPES.length} tiling types, by group: each starts with gentle curves, ready to reshape`;
    $('escherCards').replaceChildren(head, ...cards, more);
  }
  function buildEscherTypes() {
    if (escherTypesBuilt) return;
    escherTypesBuilt = true;
    const out = [];
    for (const g of groups) {
      const types = Isohedral.TYPES.filter((t) => t.group === g.id);
      const head = document.createElement('h3');
      head.textContent = types.length
        ? `${g.id} (${types.length} ${types.length === 1 ? 'type' : 'types'})${types.every((t) => t.roles.split('').every((r) => r === 'I')) ? ': every edge lies on a mirror, so these tiles stay straight' : ''}`
        : `${g.id}: no tiling type of its own (a tile cut out by its mirrors has more symmetry, p6m)`;
      out.push(head);
      for (const t of types) {
        const d = Escher.get(t.id);
        const b = escherCard(d, [[`IH ${t.ih}`, 'arch-id'], [t.name, 'arch-common'], [`in ${t.group}`, 'arch-group']], 72);
        b.title = `Tiling type IH ${t.ih} in ${t.group}: ${t.name}`;
        out.push(b);
      }
    }
    $('escherCards').append(...out);
  }


  // ---- The Penrose tiling and its relatives ----------------------------------

  // Equal shifts that give each grid an exact centre (for five families, a
  // true Penrose tiling too, since five times 0.2 is a whole number).
  const GRID_SYMMETRIC = { 5: 0.2, 7: 0.2, 8: 0.5, 12: 0.5 };
  const GRID_NOTE = 'Every crossing of two lines becomes a rhomb. Slide the families of lines with the sliders: equal shifts give an exact centre of symmetry, almost any others none at all, yet near-symmetric patches still turn up everywhere.';
  // The 2023 monotiles: how many times their clusters are grown, and how much
  // they are scaled down, so they reach past PENROSE_RADIUS (the tests check
  // these numbers) at about the size of the Penrose tiles.
  const MONOTILE_NOTE = 'A single shape whose copies tile the plane, but only without ever repeating: found in 2023 by David Smith, Joseph Myers, Craig Kaplan and Chaim Goodman-Strauss.';
  const MONOTILES = {
    hats: {
      which: 'hat', levels: 4, scale: 0.8 * PENROSE_EDGE, directions: 6,
      names: ['hat', 'mirror-image hat'],
      labels: ['H', 'T', 'P', 'F'], clusterOffset: 0, // level 1 is the metatiles
      fills: ['#4f8ad8', '#ad9a2e', '#3b9a82', '#a8528f'],
      note: `${MONOTILE_NOTE} The hat needs some mirror-image copies (the second colour); the spectre needs none.`,
    },
    spectres: {
      which: 'spectre', levels: 5, scale: 0.54 * PENROSE_EDGE, directions: 12,
      names: ['spectre', 'mystic spectre'],
      // Level 1 is the first supertiles: the smallest clusters, single tiles, show nothing.
      labels: Monotile.LABELS, clusterOffset: 1,
      fills: Monotile.LABELS.map((_, k) => `hsl(${k * 40 + 210}, 42%, 52%)`),
      note: `${MONOTILE_NOTE} The spectre needs no mirror images: every tile is the same way round. The hat needs some.`,
    },
  };
  // Penrose's first tiling, P1: four shapes, the pentagons in three kinds.
  const P1 = {
    edge: 0.45, // a little shorter than the rhombs' edges, as its tiles are bigger
    names: ['pentagon', 'star', 'boat', 'diamond'],
    types: ['P', 'Q', 'R', 'G', 'B', 'D'],
    typeNames: ['Pentagon next to 5 pentagons', 'Pentagon next to 3', 'Pentagon next to 2', 'Star', 'Boat', 'Diamond'],
    fills: ['#2f69b3', '#4f8ad8', '#86b0ea', '#c46a34', '#ad9a2e', '#3b9a82'],
    starts: { sun: 'P', star: 'G' },
    note: 'Penrose\'s first tiling (1974): pentagons, stars, boats and thin diamonds, all with the same edge. It never repeats, yet it has a 5-fold centre. The pentagons come in three kinds, shown in three blues, by how many pentagons each one touches.',
  };
  const PENROSE_COLOUR_TEXT = { tile: 'a colour for each tile', direction: 'coloured by direction', corners: 'corner types marked', halves: 'halves in two shades', cluster: 'coloured by cluster' };
  const GREEK = { Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ' };
  const HAT_SHAPES = [[0, 'chevron'], [30, 'hat'], [45, 'equal edges'], [60, 'turtle'], [90, 'comet']];
  const hatShapeName = (theta) => {
    const exact = HAT_SHAPES.find(([t]) => t === theta);
    if (exact) return exact[1];
    const main = HAT_SHAPES.filter(([t]) => t % 30 === 0);
    const k = main.findIndex(([t]) => t > theta);
    return `${main[k - 1][1]}–${main[k][1]}`;
  };

  // The monotile patches as Monotile makes them, made once each; the reshaper
  // for hats and the cluster outlines are worked out when first needed.
  const monoCache = {};
  function monoRaw(mono) {
    if (!monoCache[mono.which]) {
      const tiles = Monotile.tiling(mono.which, mono.levels);
      let shaper = null;
      monoCache[mono.which] = { tiles, loops: [], shaper: () => (shaper = shaper || Monotile.hatShaper(tiles)) };
    }
    return monoCache[mono.which];
  }
  const CORNER_COLOURS = ['#ffd166', '#06d6a0', '#ef476f', '#4cc9f0', '#f78c6b', '#c77dff', '#ffffff', '#83c5be'];
  const ARC_COLOURS = ['#fff3b0', '#e85d75'];
  const PLAIN_FILLS = [INK.shapes[0][0].home, INK.shapes[0][1].home, INK.shapes[1][0].home];
  const HALF_FILLS = ['#4f8ad8', '#3a6db5', '#c46a34', '#9c4f25'];
  const pointKey = (p) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}`;

  // The shifts in use, kept to the Penrose rule when it is on.
  function gridShifts() {
    const shifts = state.gridShifts[state.gridOrder];
    return state.gridOrder === 5 && state.gridPenrose ? Multigrid.penroseShifts(shifts) : shifts;
  }

  // The name of each kind of rhomb a grid makes.
  function rhombNames(order) {
    if (order === 5) return ['thick rhomb', 'thin rhomb'];
    const m = Multigrid.ORDERS[order].families;
    const step = order % 2 ? 360 / m : 180 / m;
    return Array.from({ length: Math.floor(m / 2) }, (_, k) => {
      let a = (k + 1) * step;
      a = Math.min(a, 180 - a);
      return Math.round(a) === 90 ? 'square' : `${Math.round(a)}° rhomb`;
    });
  }

  // The tiles in one form for both ways of making them: kind, corners,
  // direction and a centre for culling; Penrose's own tiles also keep the
  // triangles they are made of, for outlines, halves and arcs, worked out only
  // when first drawn. Remade only when something they depend on changes.
  let tilingKey = '';
  let tilingCache = null;
  function penroseTiling() {
    const grid = state.penroseKind === 'grid';
    const mono = MONOTILES[state.penroseKind];
    const key = JSON.stringify(grid ? ['grid', state.gridOrder, gridShifts()] : mono ? [state.penroseKind, mono.which === 'hat' ? state.hatShape : 0] : [state.penroseKind, state.penroseStart]);
    if (key === tilingKey) return tilingCache;
    tilingKey = key;
    let T;
    if (grid) {
      const order = state.gridOrder;
      let shifts = gridShifts();
      let raw = null;
      while (!raw) {
        try {
          raw = Multigrid.tiling(order, shifts, PENROSE_RADIUS / PENROSE_EDGE);
        } catch (err) {
          // Three lines through one point: nudge the shifts a hair.
          shifts = shifts.map((v, j) => v + 1e-6 * (j + 1));
        }
      }
      const m = Multigrid.ORDERS[order].families;
      const pairs = new Map();
      const scale = (p) => [p[0] * PENROSE_EDGE, p[1] * PENROSE_EDGE];
      const tiles = raw.map((t) => {
        if (!pairs.has(t.direction)) pairs.set(t.direction, pairs.size);
        const corners = t.points.map(scale);
        return { kind: t.type - 1, corners, outline: corners, direction: pairs.get(t.direction), centre: scale(t.centre) };
      });
      const sym = Multigrid.symmetry(raw.filter((t) => Math.hypot(...t.centre) < 20), order, shifts);
      T = {
        grid: true, order, families: m, shifts, tiles,
        turns: sym.turns, centre: sym.centre ? scale(sym.centre) : null, mirrors: sym.mirrors,
        directions: (m * (m - 1)) / 2, names: rhombNames(order),
      };
    } else if (state.penroseKind === 'p1') {
      const start = P1.starts[state.penroseStart] || 'P';
      const raw = Pentagon.patch(start, PENROSE_RADIUS + 2, P1.edge);
      const tiles = raw.map((t) => ({
        kind: P1.names.indexOf(t.shape), type: P1.types.indexOf(t.type), corners: t.points, outline: t.points,
        // Pentagons and stars look the same after 72°, diamonds after 180°.
        direction: t.direction * (10 / Pentagon.PERIOD[t.shape]) % 10, centre: t.centre,
      }));
      T = {
        grid: false, p1: true, order: 0, tiles, kind: 'p1', start, levels: raw.levels,
        turns: 5, centre: [0, 0], mirrors: Pentagon.MIRROR_ANGLES,
        directions: 10, names: P1.names,
      };
    } else if (mono) {
      // Centred on the middle of the patch; only the tiles that can be seen
      // are kept. Hats are first reshaped if the Shape slider is off the hat.
      const cache = monoRaw(mono);
      const raw = cache.tiles;
      let move = (p) => p;
      if (mono.which === 'hat' && state.hatShape !== 30) {
        const { alpha, beta } = Monotile.hatScales(state.hatShape);
        const { at } = cache.shaper();
        move = (p) => at(p, alpha, beta);
      }
      const outlines = raw.map((t) => t.outline.map(move));
      const middles = outlines.map((o) => [o.reduce((s, p) => s + p[0], 0) / o.length, o.reduce((s, p) => s + p[1], 0) / o.length]);
      let cx = 0, cy = 0;
      for (const m of middles) { cx += m[0]; cy += m[1]; }
      cx /= raw.length; cy /= raw.length;
      const place = (p) => [(p[0] - cx) * mono.scale, (p[1] - cy) * mono.scale];
      const groupOf = new Array(raw.length);
      for (const c of raw.clusters[mono.clusterOffset]) for (const i of c.tiles) groupOf[i] = mono.labels.indexOf(c.label);
      const tiles = [];
      const kept = new Set();
      raw.forEach((t, i) => {
        const centre = place(middles[i]);
        if (Math.hypot(...centre) > PENROSE_RADIUS + 2) return;
        kept.add(i);
        const corners = outlines[i].map(place);
        const step = 360 / mono.directions;
        tiles.push({ kind: t.kind, corners, outline: corners, direction: Math.round(t.angle / step) % mono.directions, centre, group: groupOf[i] });
      });
      T = {
        grid: false, mono, cache, kept, move, place, loops: [], order: 0, tiles, kind: state.penroseKind, levels: mono.levels,
        turns: 1, centre: null, mirrors: [],
        directions: mono.directions, names: mono.names,
      };
    } else {
      const kind = state.penroseKind;
      const steps = Penrose.stepsFor(PENROSE_RADIUS, PENROSE_EDGE);
      // Each cut turns a sun of kites into a star of darts and back, so for
      // kites the choice names what ends up at the centre.
      let start = state.penroseStart;
      if (kind === 'kites' && steps % 2) start = start === 'sun' ? 'star' : 'sun';
      const tris = Penrose.tiling(PENROSE_RADIUS, steps, kind, start);
      const tiles = Penrose.tiles(tris).map((t) => ({
        kind: t.kind,
        raw: t,
        corners: t.partial ? null : [t.halves[0].b, t.halves[0].a, t.halves[0].c, t.halves[1].a],
        direction: Penrose.direction(t, kind),
        centre: t.halves[0].a,
      }));
      T = {
        grid: false, order: 5, tiles, kind,
        turns: 5, centre: [0, 0], mirrors: Penrose.MIRROR_ANGLES,
        directions: kind === 'kites' ? 10 : 5, names: Penrose.KINDS[kind].tiles,
      };
    }
    // The kinds of corner, by how many of each tile meet there, commonest first.
    const found = new Map();
    for (const t of T.tiles) {
      if (!t.corners) continue;
      for (const p of t.corners) {
        const k = pointKey(p);
        if (!found.has(k)) found.set(k, { p, counts: Array(T.names.length).fill(0) });
        found.get(k).counts[t.kind]++;
      }
    }
    const types = new Map();
    T.corners = [];
    for (const v of found.values()) {
      if (Math.hypot(...v.p) > PENROSE_RADIUS * 0.8) continue; // the ragged rim
      const sig = v.counts.join(',');
      if (!types.has(sig)) {
        const named = !T.grid && T.kind === 'kites' && Penrose.KITE_CORNERS[sig];
        const plain = v.counts.map((n, k) => (n ? `${n} ${T.names[k]}${n === 1 ? '' : 's'}` : '')).filter(Boolean).join(', ');
        types.set(sig, { sig, name: named ? `${named[0].toUpperCase()}${named.slice(1)}: ${plain}` : plain, count: 0 });
      }
      types.get(sig).count++;
      T.corners.push({ p: v.p, sig });
    }
    T.cornerTypes = [...types.values()].sort((a, b) => b.count - a.count);
    T.cornerTypes.forEach((type, k) => { type.colour = CORNER_COLOURS[k % CORNER_COLOURS.length]; });
    T.cornerColour = new Map(T.cornerTypes.map((type) => [type.sig, type.colour]));
    tilingCache = T;
    return T;
  }

  // A Penrose tile's outline, halves and arcs, for the current bend.
  function shapeOf(tile, kind) {
    if (!tile.raw) return tile;
    if (tile.bend !== state.penroseBend) {
      tile.bend = state.penroseBend;
      tile.outline = Penrose.outline(tile.raw, kind, state.penroseBend);
      tile.halves = tile.raw.halves.map((h) => Penrose.halfOutline(h, kind, state.penroseBend));
      if (!tile.arcs) tile.arcs = tile.raw.halves.flatMap((h) => Penrose.arcs(h, kind));
    }
    return tile;
  }

  // The outlines of the clusters at a level (1 is the smallest), each
  // { points, label, centre, radius }, for the clusters with a tile in view.
  // Worked out in Monotile's own coordinates once, then moved like the tiles.
  function clusterLoops(T, level) {
    if (T.loops[level]) return T.loops[level];
    const { cache, mono } = T;
    const k = Math.min(level - 1 + mono.clusterOffset, cache.tiles.clusters.length - 1);
    if (!cache.loops[k]) cache.loops[k] = [];
    const out = [];
    cache.tiles.clusters[k].forEach((c, j) => {
      if (!c.tiles.some((i) => T.kept.has(i))) return;
      if (!cache.loops[k][j]) cache.loops[k][j] = Monotile.boundary(c.tiles.map((i) => cache.tiles[i].outline));
      for (const loop of cache.loops[k][j]) {
        const points = loop.map((p) => T.place(T.move(p)));
        const centre = [points.reduce((s, p) => s + p[0], 0) / points.length, points.reduce((s, p) => s + p[1], 0) / points.length];
        const radius = Math.max(...points.map((p) => Math.hypot(p[0] - centre[0], p[1] - centre[1])));
        out.push({ points, label: c.label, centre, radius });
      }
    });
    T.loops[level] = out;
    return out;
  }

  function penroseFill(T, tile, half) {
    const pal = state.palette;
    const pick = (k) => pal.colours[(k + pal.shift) % pal.colours.length];
    if (state.penroseColour === 'cluster' && T.mono) return pal ? pick(tile.group) : T.mono.fills[tile.group];
    if (T.p1 && state.penroseColour !== 'direction') return pal ? pick(tile.type) : P1.fills[tile.type];
    if (state.penroseColour === 'direction') return pal ? pick(tile.direction) : `hsl(${Math.round((tile.direction * 360) / T.directions)}, 42%, 52%)`;
    if (state.penroseColour === 'halves' && half !== undefined) return pal ? pick(tile.kind * 2 + half) : HALF_FILLS[tile.kind * 2 + half];
    return pal ? pick(tile.kind) : PLAIN_FILLS[tile.kind % PLAIN_FILLS.length];
  }

  function drawPenrose(view, extra = IDENTITY, alpha = 1) {
    const T = penroseTiling();
    // Only the tiles that can reach the view: its farthest corner from the
    // centre, plus however far the pattern is being moved.
    const { box } = view;
    const far = Math.max(...[[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]].map(([x, y]) => Math.hypot(x, y)));
    const limit = far + Math.hypot(extra.e, extra.f) + 1;
    const fills = new Map();
    const fillPath = (colour) => {
      if (!fills.has(colour)) fills.set(colour, new Path2D());
      return fills.get(colour);
    };
    // Spectres with curved edges: every edge the same S-curve (Monotile.sCurve).
    const curved = T.mono && T.kind === 'spectres' && state.spectreCurves;
    const addPolygon = (path, points) => {
      if (curved) {
        path.moveTo(points[0][0], points[0][1]);
        points.forEach((a, k) => {
          const b = points[(k + 1) % points.length];
          const [c1, c2] = Monotile.sCurve(a, b);
          path.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], b[0], b[1]);
        });
      } else points.forEach((p, k) => (k ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
      path.closePath();
    };
    const edges = new Path2D();
    const arcs = [new Path2D(), new Path2D()];
    const bars = new Path2D();
    const showBars = state.penroseAmmann && (T.kind === 'rhombs' || T.kind === 'kites');
    const dots = new Map();
    const visible = [];
    for (const tile of T.tiles) {
      if (Math.hypot(tile.centre[0], tile.centre[1]) > limit) continue;
      const t = shapeOf(tile, T.kind);
      visible.push(t);
      if (state.penroseColour === 'halves' && t.halves) t.halves.forEach((h, i) => addPolygon(fillPath(penroseFill(T, t, i)), h));
      else addPolygon(fillPath(penroseFill(T, t)), t.outline);
      addPolygon(edges, t.outline);
      if (showBars && tile.raw) {
        if (!tile.bars) tile.bars = Penrose.ammann(tile.raw, T.kind);
        for (const b of tile.bars) { bars.moveTo(b.from[0], b.from[1]); bars.lineTo(b.to[0], b.to[1]); }
      }
      if (state.penroseArcs && t.arcs) {
        for (const arc of t.arcs) {
          let sweep = arc.to - arc.from;
          while (sweep > Math.PI) sweep -= 2 * Math.PI;
          while (sweep < -Math.PI) sweep += 2 * Math.PI;
          const path = arcs[arc.colour];
          path.moveTo(arc.centre[0] + arc.radius * Math.cos(arc.from), arc.centre[1] + arc.radius * Math.sin(arc.from));
          path.arc(arc.centre[0], arc.centre[1], arc.radius, arc.from, arc.from + sweep, sweep < 0);
        }
      }
    }
    setTransform(compose(view.toScreen, extra));
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // (Not under a finish done on one sheet, whose paper shows between tiles.)
    const onSheet = finishOn() && Finishes.ground(state.finish);
    for (const [colour, path] of onSheet ? [] : fills) {
      ctx.fillStyle = ctx.strokeStyle = colour;
      ctx.lineWidth = 1 / view.scale; // hides the seams between neighbours
      ctx.fill(path);
      ctx.stroke(path);
    }
    const pal = state.palette;
    if (finishOn()) {
      // Each tile in a frame turned to face away from the centre, so turns
      // about the centre carry every texture with them.
      const C = T.centre || [0, 0];
      if (!T.finishSize) T.finishSize = Finishes.extent(T.tiles[0].outline || T.tiles[0].raw?.points || [[0, 0], [1, 0], [0, 1]]).radius;
      let next = T.finishIds || 0;
      const toLocal = (f, pts) => pts.map(([x, y]) => { const dx = x - f.e, dy = y - f.f; return [f.a * dx + f.b * dy, f.c * dx + f.d * dy]; });
      for (const t of visible) {
        if (t.finishId === undefined) t.finishId = next++;
        const parts = state.penroseColour === 'halves' && t.halves ? t.halves.map((h, i) => [h, penroseFill(T, t, i), i]) : [[t.outline, penroseFill(T, t), 0]];
        const { centre, radius } = Finishes.extent(t.outline);
        const a = Math.atan2(centre[1] - C[1], centre[0] - C[0]);
        const frame = { a: Math.cos(a), b: Math.sin(a), c: -Math.sin(a), d: Math.cos(a), e: centre[0], f: centre[1] };
        for (const [pts, colour, i] of parts) {
          const path = new Path2D();
          addPolygon(path, pts);
          fillTile(path, colour, { kind: `${t.kind ?? t.type ?? 0}.${i}`, id: t.finishId, frame, centre: [0, 0], radius, axis: 0, points: curved ? null : toLocal(frame, pts), size: T.finishSize, px: devicePx(view) });
        }
      }
      T.finishIds = next;
    }
    edgeTile(edges, pal ? pal.grout : INK.ground, pal ? pal.groutWidth : 2 / view.scale, view);
    if (T.mono && state.monoClusters) {
      // A dark line under a light one, to show on any colours.
      const outlines = new Path2D();
      const labels = [];
      for (const loop of clusterLoops(T, state.monoLevel)) {
        if (Math.hypot(loop.centre[0], loop.centre[1]) > limit + loop.radius) continue;
        addPolygon(outlines, loop.points);
        if (loop.radius * view.scale > 28) labels.push(loop);
      }
      ctx.strokeStyle = '#0b0e14';
      ctx.lineWidth = 4.5 / view.scale;
      ctx.stroke(outlines);
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 2 / view.scale;
      ctx.stroke(outlines);
      if (labels.length) {
        const m = compose(view.toScreen, extra);
        setTransform(IDENTITY);
        ctx.font = '600 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#0b0e14';
        ctx.fillStyle = '#fff3b0';
        for (const loop of labels) {
          const [x, y] = apply(m, loop.centre);
          const text = GREEK[loop.label] || loop.label;
          ctx.strokeText(text, x, y);
          ctx.fillText(text, x, y);
        }
        setTransform(m);
      }
    }
    if (state.penroseArcs && !T.grid) {
      ctx.lineWidth = Math.max(2.5 / view.scale, PENROSE_EDGE * 0.07);
      arcs.forEach((path, k) => { ctx.strokeStyle = ARC_COLOURS[k]; ctx.stroke(path); });
    }
    if (showBars) {
      ctx.strokeStyle = '#ff4fa3';
      ctx.lineWidth = Math.max(2 / view.scale, PENROSE_EDGE * 0.05);
      ctx.stroke(bars);
    }
    if (state.penroseColour === 'corners') {
      const r = Math.max(3 / view.scale, PENROSE_EDGE * 0.06);
      for (const v of T.corners) {
        if (Math.hypot(v.p[0], v.p[1]) > limit) continue;
        const colour = T.cornerColour.get(v.sig);
        if (!dots.has(colour)) dots.set(colour, new Path2D());
        const path = dots.get(colour);
        path.moveTo(v.p[0] + r, v.p[1]);
        path.arc(v.p[0], v.p[1], r, 0, 2 * Math.PI);
      }
      ctx.lineWidth = 1 / view.scale;
      ctx.strokeStyle = INK.ground;
      for (const [colour, path] of dots) { ctx.fillStyle = colour; ctx.fill(path); ctx.stroke(path); }
    }
    ctx.globalAlpha = 1;
  }

  // A line through point c at angle phi, as the overlays and demos want it.
  const lineThrough = (c, phi) => {
    const u = [Math.cos(phi), Math.sin(phi)], n = [-Math.sin(phi), Math.cos(phi)];
    return { phi, u, n, offset: n[0] * c[0] + n[1] * c[1], glide: 0 };
  };

  function drawPenroseOverlays(view) {
    const T = penroseTiling();
    const { show } = state;
    setTransform(IDENTITY);
    if (!T.centre) return;
    const c = T.centre;
    if (show.domain) {
      // A wedge: between two neighbouring mirrors, or one turn wide.
      const first = T.mirrors.length ? T.mirrors[0] : 0;
      const width = (T.mirrors.length ? Math.PI : 2 * Math.PI) / T.turns;
      const R = 4 * PENROSE_RADIUS;
      drawPolygon(view, [c, [c[0] + R * Math.cos(first), c[1] + R * Math.sin(first)], [c[0] + R * Math.cos(first + width), c[1] + R * Math.sin(first + width)]], '#ffffff22', INK.text, 2);
    }
    if (show.mirrors) for (const phi of T.mirrors) strokeLine(view, lineThrough(c, phi), INK.mirror, 3);
    if (show.centres && T.turns > 1) {
      const [x, y] = apply(view.toScreen, c);
      const path = symbolPath(T.turns, x, y, 8);
      ctx.fillStyle = '#fff';
      ctx.fill(path);
      ctx.strokeStyle = INK.ground;
      ctx.lineWidth = 1.5;
      ctx.stroke(path);
    }
  }

  function penroseDemos() {
    const T = penroseTiling();
    const options = [{ id: 'slide', label: 'Slide', title: 'Slide the tiling: no slide brings it back onto itself', kind: 'slide', v: [1.6, 0.5] }];
    if (T.turns > 1) {
      const degrees = Math.round((3600 / T.turns)) / 10;
      options.push({ id: `turn${T.turns}`, label: `Turn ${degrees}°`, title: `Turn the tiling ${degrees}° about its ${T.turns}-fold centre`, kind: 'turn', centre: { x: T.centre[0], y: T.centre[1], order: T.turns } });
    }
    if (T.mirrors.length) options.push({ id: 'mirror', label: 'Reflect', title: 'Reflect the tiling in one of its mirrors', kind: 'reflect', line: lineThrough(T.centre, T.mirrors[0]) });
    return options;
  }

  // What the caption of a New design says about the tiling.
  function penroseDescription() {
    if (state.penroseKind === 'grid') return `${state.gridOrder}-fold grid tiling${penroseTiling().turns > 1 ? ', symmetric' : ''}`;
    if (state.penroseKind === 'p1') return `pentagons, stars, boats and diamonds, a ${state.penroseStart === 'star' ? 'star' : 'pentagon'} at the centre`;
    if (MONOTILES[state.penroseKind]) {
      const bits = [state.penroseKind];
      if (state.penroseKind === 'hats' && state.hatShape !== 30) bits[0] = `hats reshaped (${hatShapeName(state.hatShape)})`;
      if (state.penroseKind === 'spectres' && state.spectreCurves) bits.push('curved edges');
      if (state.monoClusters) bits.push(`level ${state.monoLevel} cluster outlines`);
      return bits.join(', ');
    }
    const bits = [Penrose.KINDS[state.penroseKind].name.toLowerCase(), state.penroseKind === 'kites' ? `${state.penroseStart} at the centre` : `from ${state.penroseStart === 'sun' ? 'ten thin' : 'five thick'} rhombs`];
    if (state.penroseBend) bits.push('bent edges');
    if (state.penroseArcs) bits.push('arcs');
    if (state.penroseAmmann && (state.penroseKind === 'rhombs' || state.penroseKind === 'kites')) bits.push('Ammann bars');
    return bits.join(', ');
  }

  // The panel's description of the tiling on show.
  function penroseInfo() {
    const T = penroseTiling();
    const n = T.turns;
    const grid = T.grid;
    const penroseGrid = grid && T.order === 5 && state.gridPenrose;
    const name = T.p1 ? 'Penrose tiling (P1, pentagons)' : T.mono ? (T.kind === 'hats' ? 'Hat tiling' : 'Spectre tiling') : !grid ? 'Penrose tiling' : T.order === 5 ? (penroseGrid ? 'Penrose tiling (pentagrid)' : 'Pentagrid tiling') : `${T.order}-fold tiling${T.order === 8 ? ' (Ammann–Beenker)' : ''}`;
    const orbifold = n > 1 ? (T.mirrors.length ? ['*', String(n), String(n)] : [String(n), String(n)]) : null;
    const orbifoldText = orbifold ? orbifold.join(n > 9 ? ' ' : '') : 'none';
    const degrees = Math.round(3600 / n) / 10;
    const count = (k) => T.tiles.filter((t) => t.kind === k && Math.hypot(...t.centre) < PENROSE_RADIUS * 0.6).length;
    let tilesText = T.names.join(', ');
    if (T.order === 5) {
      // The commoner tile first, and how much commoner: the golden ratio.
      const [many, few] = count(0) >= count(1) ? [0, 1] : [1, 0];
      const name = T.names[many];
      tilesText = `${name[0].toUpperCase()}${name.slice(1)}s and ${T.names[few]}s, about ${(count(many) / Math.max(1, count(few))).toFixed(2)} to 1 (the golden ratio is 1.618…)`;
    } else if (T.p1) {
      const n = P1.names.map((_, k) => count(k));
      tilesText = `Pentagons (in three kinds, by how many pentagons each one touches), stars, boats and diamonds, all with the same edge. Here about ${(n[0] / Math.max(1, n[1])).toFixed(1)} pentagons, ${(n[2] / Math.max(1, n[1])).toFixed(1)} boats and ${(n[3] / Math.max(1, n[1])).toFixed(1)} diamonds to each star`;
    } else if (T.mono) {
      const share = (count(0) + count(1)) / Math.max(1, count(1));
      tilesText = T.kind === 'hats'
        ? `One shape. About 1 hat in ${share.toFixed(1)} is a mirror image, in the second colour; no tiling with hats can do without them`
        : `One shape, never mirrored. About 1 in ${share.toFixed(1)} is a "mystic" spectre, in the second colour: an ordinary spectre that sits in a special pair with another`;
    }
    const facts = [
      ['Rotations', n > 1 ? `${n}-fold (a turn of ${degrees}°), about one centre only${T.mirrors.length ? ', on the mirrors' : ''}` : T.mono ? 'None' : 'None exactly; near-symmetric patches everywhere'],
      ['Mirrors', T.mirrors.length ? `${T.mirrors.length}, all through the centre` : 'None'],
      ['Glides', 'None'],
      ['Lattice', 'None: no slide leaves it unchanged'],
      ['Tiles', tilesText],
    ];
    if (T.p1) {
      facts.push(['Made by', `Replacing every tile by tiles φ² = 2.618… times smaller, ${T.levels} times over, starting from a ${T.start === 'G' ? 'star' : 'pentagon'} at the centre`]);
      facts.push(['Found', '1974, by Roger Penrose: his first set of tiles that can only tile without repeating']);
    } else if (T.mono) {
      facts.push(['Made by', T.kind === 'hats'
        ? `Grouping hats into four kinds of cluster, then those clusters into bigger clusters of the same four kinds, ${T.levels} times over`
        : `Grouping spectres into nine kinds of cluster, then those clusters into bigger clusters of the same nine kinds, ${T.levels} times over`]);
      facts.push(['Found', '2023, by David Smith, an amateur shape hunter, with Joseph Myers, Craig Kaplan and Chaim Goodman-Strauss']);
    } else if (grid) {
      facts.push(['Made by', `${T.families} families of parallel lines (de Bruijn's ${T.order === 5 ? 'pentagrid' : 'multigrid'}), shifted by ${T.shifts.map((v) => v.toFixed(2)).join(', ')}${T.order === 5 ? (penroseGrid ? ': they add up to a whole number, which makes it a true Penrose tiling' : ': they need not add up to a whole number, so corners Penrose\'s rules forbid can turn up') : ''}`]);
    } else {
      facts.push(['Made by', T.kind === 'kites'
        ? `Cutting golden triangles into smaller ones again and again, leaving a ${state.penroseStart} of five ${state.penroseStart === 'sun' ? 'kites' : 'darts'} at the centre`
        : `Cutting golden triangles into smaller ones again and again, from a wheel of ${state.penroseStart === 'sun' ? 'ten thin rhombs' : 'five thick rhombs'}`]);
    }
    const look = T.p1
      ? 'Penrose\'s first aperiodic tiling, from 1974, before his kites and darts. A big pentagon splits into six pentagons, one in the middle and one on each of its edges, with thin gaps between them; each gap, joined to the one across the edge, makes a diamond. Stars, boats and diamonds split up by rules of their own. Doing this again and again, each time with tiles 2.618… times smaller, gives a tiling that never repeats. Turn it 72° about the centre, or reflect it in one of the five mirrors, and it lands on itself; no slide does. Penrose\'s own matching rules (notches and bumps on the edges, not drawn here) force it never to repeat; here the three blues stand for his three kinds of pentagon.'
      : T.mono
      ? (T.kind === 'hats'
        ? 'The "hat": a single shape, eight kites of a hexagon grid joined together, whose copies cover the plane with no gaps but only in patterns that never repeat. For decades nobody knew whether one shape could do this alone (Penrose\'s tilings need two). The hat was the first, found in 2023. It needs some of its copies turned over, as mirror images. Nothing but "do nothing" carries the whole tiling onto itself: no slide, turn or mirror.' + (state.hatShape === 30 ? '' : ` Here the hat is reshaped (${hatShapeName(state.hatShape)}): its short and long edges have been given other lengths, and the tiles still fit in exactly the same arrangement.${state.hatShape % 90 === 0 ? ' At this end of the slider one kind of edge has shrunk to nothing; this shape can also tile in a repeating pattern, but the arrangement shown still never repeats.' : state.hatShape === 45 ? ' With both kinds of edge the same length this is the outline of the spectre, which can also tile with no mirror images at all.' : ''}`)
        : `The "spectre": a single shape that tiles the plane only without repeating, and never needs a mirror image. Found a few weeks after the hat in 2023, it answered the question the hat left open. All its edges are the same length. ${state.spectreCurves ? 'With straight edges, mirror images must be left out by rule (mixed with them it could repeat); curving every edge into the same S, as here, makes that automatic, since a mirror image would have its S the wrong way round.' : 'With straight edges, as here, mirror images must be left out by rule (mixed with them it could repeat); curving the edges into the same S shape (Curved edges, under ⋯) makes that automatic.'} Nothing but "do nothing" carries the whole tiling onto itself.`)
      : grid
      ? `Made the way de Bruijn found: ${T.families} families of evenly spaced parallel lines, each slid by its own shift, with a rhomb wherever two lines cross. Like Penrose's tiling it never repeats. Equal shifts give it an exact centre of symmetry; almost any others give none at all, yet near-symmetric patches still turn up everywhere: pseudo-symmetry.`
      : Penrose.group.look;
    const route = n === 1
      ? (T.mono ? 'The flowchart is for repeating patterns, and this tiling has no symmetry at all for it to go on.' : 'The flowchart is for repeating patterns, and this tiling has no exact symmetry at all for it to go on: only near-symmetry.')
      : [2, 3, 4, 6].includes(n)
        ? `It has a ${n}-fold centre, which repeating patterns can have too, but no lattice: it never repeats, so it has no wallpaper group.`
        : `The flowchart is for repeating patterns, and a turn of ${degrees}° is not among its answers: no lattice allows one (the crystallographic restriction). So a ${n}-fold centre on its own says the pattern cannot repeat.`;
    return { name, orbifold, orbifoldText, turns: n, facts, look, route, mono: !!T.mono };
  }

  // One slider per family of lines, for the grid.
  function showShiftSliders() {
    const box = $('gridShifts');
    const order = state.gridOrder;
    const shifts = state.gridShifts[order];
    const used = gridShifts();
    if (box.dataset.order !== String(order)) {
      box.dataset.order = String(order);
      box.replaceChildren(...shifts.map((_, j) => {
        const label = document.createElement('label');
        label.title = `How far family ${j + 1} of the lines is slid`;
        const input = document.createElement('input');
        input.type = 'range';
        input.min = '0';
        input.max = '1';
        input.step = '0.01';
        input.addEventListener('input', () => {
          state.gridShifts[state.gridOrder][j] = Number(input.value);
          stopDemo();
          refresh();
        });
        label.append(`γ${j + 1} `, input, document.createElement('output'));
        return label;
      }));
    }
    [...box.children].forEach((label, j) => {
      const input = label.querySelector('input');
      const locked = order === 5 && state.gridPenrose && j === 4;
      input.disabled = locked;
      if (Number(input.value) !== used[j]) input.value = String(used[j]);
      label.querySelector('output').textContent = used[j].toFixed(2);
      label.title = locked ? 'Set by the Penrose rule: the five shifts add up to a whole number' : `How far family ${j + 1} of the lines is slid`;
    });
  }

  // ---- Hyperbolic patterns ----------------------------------------------------
  // Drawn in Poincaré's disc (radius 1, at the origin of the plane). Each
  // triangle of the tiling has its own map from the starting triangle, so the
  // motif, the tiles and drawn strokes are copied by those maps; for pqr only
  // the orientation-keeping ones, which copy a kite of two triangles.
  // state.hypView is a map of the disc applied after them all: Slide changes
  // it.

  let hypGeom = { key: '' };
  // The triangle (with the chosen corner in the middle), the fundamental
  // domain and the circle the motif is placed in.
  function hypGeometry() {
    const g = state.group;
    const tri = Hyperbolic.triangleFor(g, state.hypCentre);
    const key = `${g.id}:${tri.orders.join()}`;
    if (hypGeom.key !== key) {
      const domain = Hyperbolic.domain(g, tri);
      hypGeom = { key, tri, domain, home: Hyperbolic.incircle(domain) };
    }
    return hypGeom;
  }

  let hypCache = { key: '' };
  let hypMoved = { key: '' }; // the copy being moved while acting out
  // The triangles big enough to see, as drawn, through `mob` (used to act
  // out a turn) after the view. Coarser while dragging or acting out, so it
  // keeps up.
  function hypTiling(view, mob = Hyperbolic.IDENTITY) {
    const { tri } = hypGeometry();
    const map = Hyperbolic.compose(mob, state.hypView);
    const quick = !!grip || !!(demo && demo.playing);
    // A saved picture keeps the screen's level of detail, in its own pixels.
    const minSize = (exportRatio ? (2 * (devicePixelRatio || 1)) / exportRatio : quick ? 5 : 2) / view.scale;
    // Close up, only as far out as the corners of the view.
    const corner = Math.hypot(pictureSize || canvas.clientWidth, pictureSize || canvas.clientHeight) / 2 / view.scale;
    const reach = corner < 1 ? corner : undefined;
    const key = JSON.stringify([tri.orders, map, minSize, reach]);
    const still = mob === Hyperbolic.IDENTITY;
    const cache = still ? hypCache : hypMoved;
    if (key === cache.key) return cache.list;
    const fresh = { key, list: Hyperbolic.tiling(tri, { view: map, minSize, max: 40000, reach }) };
    if (still) hypCache = fresh; else hypMoved = fresh;
    return fresh.list;
  }

  // Adds the hyperbolic line from the current point to z2: an arc, or a
  // straight segment when it is short or through the middle.
  function hypEdge(path, z1, z2, straight) {
    if (!straight) {
      const g = Hyperbolic.geodesic(z1, z2);
      if (!g.line && g.r < 1e3) {
        const a1 = Math.atan2(z1[1] - g.k[1], z1[0] - g.k[0]), a2 = Math.atan2(z2[1] - g.k[1], z2[0] - g.k[0]);
        let d = a2 - a1;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        path.arc(g.k[0], g.k[1], g.r, a1, a2, d < 0);
        return;
      }
    }
    path.lineTo(z2[0], z2[1]);
  }
  function hypPolygon(path, corners, straight) {
    path.moveTo(corners[0][0], corners[0][1]);
    corners.forEach((z, k) => hypEdge(path, z, corners[(k + 1) % corners.length], straight));
    path.closePath();
  }

  // The point where the tile pieces meet: the triangle's incentre, moved by
  // dragging, but kept inside the triangle.
  function hypJunction(tri) {
    const J = Hyperbolic.add(tri.incentre, state.offset);
    return Hyperbolic.insideTriangle(J, tri.A, tri.B, tri.C) && Hyperbolic.abs(J) < 0.999 ? J : tri.incentre;
  }

  // A darker shade of a colour, for the second half of each pqr copy.
  const shade = (hex, k = 0.62) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

  function drawHyperbolic(view, extra = IDENTITY, alpha = 1, mob = Hyperbolic.IDENTITY) {
    const g = state.group;
    const star = g.type === 'star';
    const { tri, home } = hypGeometry();
    const list = hypTiling(view, mob);
    const px = 1 / view.scale; // one pixel, in the disc's units
    const pal = state.palette;
    setTransform(compose(view.toScreen, extra));
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // The disc: grout for a design.
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.fillStyle = pal ? pal.grout : '#161b26';
    ctx.fill();
    ctx.save();
    ctx.clip();
    const fills = new Map(); // colour → Path2D
    const fillPath = (colour) => { if (!fills.has(colour)) fills.set(colour, new Path2D()); return fills.get(colour); };
    // Tile edges, sorted by how big their triangle looks, so the grout
    // shrinks towards the rim with the tiles.
    const edgeSets = new Map();
    const edgesFor = (size) => {
      const b = Math.max(0, Math.min(8, Math.floor(Math.log2(size / px / 5))));
      if (!edgeSets.has(b)) edgeSets.set(b, new Path2D());
      return edgeSets.get(b);
    };
    if (state.motif === 'tiles') {
      // A uniform tiling: a regular polygon round each corner, a colour for each size of polygon.
      const uniform = hypUniformNow();
      const { pieces, cuts } = uniform ? Hyperbolic.uniformPieces(tri, uniform.seed) : Hyperbolic.pieces(g, tri, state.tileShapes, hypJunction(tri));
      const sizes = uniform ? [...new Set(uniform.faces)].sort((a, b) => a - b) : null;
      // Small tiles get straight edges, which are quicker; more of them while
      // the disc is moving, when nobody can see the difference.
      const curveAbove = (grip || (demo && demo.playing) ? 30 : 10) * px;
      const finishing = finishOn();
      const finished = [];
      for (const t of list) {
        const straight = t.size < curveAbove;
        for (const piece of pieces) {
          if (uniform && piece.sides < 3) continue;
          const corners = piece.corners.map((z) => Hyperbolic.apply(t.full, z));
          // pqr: the two halves of each copy in two shades, so no mirror keeps the pattern.
          let colour;
          if (uniform) {
            const k = sizes.indexOf(piece.sides);
            colour = pal ? designColour({ ...pal, mode: 'shape' }, k, false, 0, { i: 0, j: 0 }) : INK.shapes[k % INK.shapes.length][0].fill;
          } else if (pal) colour = star ? designColour(pal, piece.index, t.anti, 0, { i: 0, j: 0 }) : designColour({ ...pal, mode: 'shape' }, piece.index * 2 + (t.anti ? 1 : 0), false, 0, { i: 0, j: 0 });
          else {
            const ink = INK.shapes[piece.index % INK.shapes.length];
            colour = star ? ink[t.anti && state.colour ? 1 : 0].fill : t.anti ? shade(ink[0].fill) : ink[0].fill;
          }
          hypPolygon(fillPath(colour), corners, straight);
          if (finishing && t.size > 10 * px) finished.push({ t, piece, corners, colour, straight });
        }
        if (t.size > 3 * px) {
          const path = edgesFor(t.size);
          for (const [u, v] of cuts) {
            const a = Hyperbolic.apply(t.full, u), b = Hyperbolic.apply(t.full, v);
            path.moveTo(a[0], a[1]);
            hypEdge(path, a, b, straight);
          }
        }
      }
      for (const [colour, path] of fills) { ctx.fillStyle = colour; ctx.fill(path); }
      // Each big piece with the finish, in the frame its copy's map gives
      // near its middle, so textures shrink towards the rim with the tiles.
      for (const { t, piece, corners, colour, straight } of finished) {
        const base = piece.corners;
        const { centre: c0, radius } = Finishes.extent(base);
        const c1 = Hyperbolic.apply(t.full, c0), e = 1e-4;
        const dx = Hyperbolic.apply(t.full, [c0[0] + e, c0[1]]), dy = Hyperbolic.apply(t.full, [c0[0], c0[1] + e]);
        const frame = { a: (dx[0] - c1[0]) / e, b: (dx[1] - c1[1]) / e, c: (dy[0] - c1[0]) / e, d: (dy[1] - c1[1]) / e, e: c1[0], f: c1[1] };
        const home = Hyperbolic.apply(t.map, tri.incentre);
        const path = new Path2D();
        hypPolygon(path, corners, straight);
        fillTile(path, colour, { kind: piece.index ?? piece.sides, id: Finishes.hash(Math.round(home[0] * 1e5), Math.round(home[1] * 1e5), piece.index ?? piece.sides), frame, centre: [0, 0], radius, axis: 0, points: base.map(([x, y]) => [x - c0[0], y - c0[1]]), size: radius, px: devicePx(view), part: true });
      }
      for (const [b, path] of edgeSets) {
        // A triangle about 5 × 2^b pixels across: grout in proportion, as on a wall.
        const across = 5 * 2 ** b;
        edgeTile(path, pal ? pal.grout : INK.shapes[0][0].edge, Math.max(0.35, pal ? pal.groutWidth * across * 0.6 : Math.min(1, across / 40)) * px, view, true);
      }
    } else if (state.colour && star && !pal) {
      // Mirror images on a faintly different ground, like the motif's colours.
      for (const t of list) hypPolygon(fillPath(t.anti ? '#2a2119' : '#18233a'), t.corners, t.size < 10 * px);
      for (const [colour, path] of fills) { ctx.fillStyle = colour; ctx.fill(path); }
    }
    // The motif and drawn strokes, in every triangle (pqr: every other one).
    const motif = Motifs.byId[state.motif];
    const where = { angle: state.angle * Math.PI / 180, size: state.size, offset: state.offset };
    const polygons = motif ? Motifs.place({ home }, motif, where) : [];
    const strokes = state.strokes;
    if (polygons.length || strokes.length) {
      const bodies = [new Path2D(), new Path2D()], outlines = [new Path2D(), new Path2D()], lines = [new Path2D(), new Path2D()];
      let homePath = null;
      const minSize = 3 * px;
      for (const t of list) {
        if (!star && t.anti) continue;
        if (t.size < minSize) continue;
        const side = t.anti && state.colour ? 1 : 0;
        const isHome = !quiz && state.show.domain && t === list[0] && !pal;
        // In a design, Colours says whether mirror images differ, as on flat patterns.
        const own = pal ? (t.anti ? 1 : 0) : side;
        const body = isHome ? (homePath = new Path2D()) : bodies[own];
        for (const poly of polygons) {
          const mapped = poly.map((z) => Hyperbolic.apply(t.full, z));
          body.moveTo(mapped[0][0], mapped[0][1]);
          for (let k = 1; k < mapped.length; k++) body.lineTo(mapped[k][0], mapped[k][1]);
          body.closePath();
          if (t.size > 25 * px && !isHome) {
            outlines[own].moveTo(mapped[0][0], mapped[0][1]);
            for (let k = 1; k < mapped.length; k++) outlines[own].lineTo(mapped[k][0], mapped[k][1]);
            outlines[own].closePath();
          }
        }
        for (const stroke of strokes) {
          stroke.forEach((z, k) => {
            const w = Hyperbolic.apply(t.full, z);
            if (k) lines[side].lineTo(w[0], w[1]); else lines[side].moveTo(w[0], w[1]);
          });
          if (stroke.length === 1) { const w = Hyperbolic.apply(t.full, stroke[0]); lines[side].lineTo(w[0] + px * 0.1, w[1]); }
        }
      }
      [0, 1].forEach((side) => {
        const ink = INK.shapes[0][side];
        ctx.fillStyle = pal ? pal.colours[(pal.shift + (pal.mode === 'mirror' ? side : 0)) % pal.colours.length] : ink.fill;
        ctx.fill(bodies[side]);
        ctx.strokeStyle = pal ? pal.grout : ink.edge;
        ctx.lineWidth = 0.8 * px;
        ctx.stroke(outlines[side]);
        ctx.strokeStyle = ink.edge;
        ctx.lineWidth = 1.6 * px;
        ctx.stroke(lines[side]);
      });
      if (homePath) {
        ctx.fillStyle = INK.shapes[0][0].home;
        ctx.fill(homePath);
        ctx.strokeStyle = INK.shapes[0][0].edge;
        ctx.lineWidth = 1 * px;
        ctx.stroke(homePath);
      }
    }
    ctx.restore();
    // The rim, which is infinitely far away in the hyperbolic plane.
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.strokeStyle = pal ? pal.grout : '#96a0b277';
    ctx.lineWidth = 1.5 * px;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawHyperbolicOverlays(view) {
    const g = state.group;
    const { show } = state;
    const { tri, domain } = hypGeometry();
    const list = hypTiling(view);
    const px = 1 / view.scale;
    setTransform(view.toScreen);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.clip();
    // The sides of the triangles, with lines thinner where the triangles
    // look smaller: full width for a triangle 60 pixels across or more.
    const strokeSides = (style, width, minPx) => {
      const sets = new Map();
      for (const t of list) {
        if (t.size < minPx * px) continue;
        const b = Math.min(6, Math.floor(Math.log2(t.size / px / minPx)));
        if (!sets.has(b)) sets.set(b, new Path2D());
        hypPolygon(sets.get(b), t.corners, t.size < 10 * px);
      }
      ctx.strokeStyle = style;
      for (const [b, path] of sets) {
        ctx.lineWidth = Math.max(0.4, Math.min(width, (width * minPx * 2 ** b) / 60)) * px;
        ctx.stroke(path);
      }
    };
    // There is no lattice: Lattice shows the grid of triangles instead.
    if (show.lattice) strokeSides('#96a0b266', 1, 4);
    if (show.domain) {
      const path = new Path2D();
      domain.forEach((z, k) => { const w = Hyperbolic.apply(state.hypView, z); if (k) path.lineTo(w[0], w[1]); else path.moveTo(w[0], w[1]); });
      path.closePath();
      ctx.fillStyle = '#ffffff22';
      ctx.fill(path);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2 * px;
      ctx.stroke(path);
    }
    // Every side of every triangle is a mirror of *pqr.
    if (show.mirrors && g.type === 'star') {
      strokeSides(INK.mirror, 2.5, 4);
    }
    // The shortest glides' axes, dashed: their pieces in one triangle,
    // copied into all the others.
    if (show.glides && g.type === 'star') {
      const segments = Hyperbolic.glideSegments(tri);
      const sets = new Map();
      for (const t of list) {
        if (t.size < 6 * px) continue;
        const b = Math.min(6, Math.floor(Math.log2(t.size / px / 6)));
        if (!sets.has(b)) sets.set(b, new Path2D());
        const path = sets.get(b);
        for (const [u, v] of segments) {
          const a = Hyperbolic.apply(t.full, u), c = Hyperbolic.apply(t.full, v);
          path.moveTo(a[0], a[1]);
          hypEdge(path, a, c, t.size < 10 * px);
        }
      }
      ctx.strokeStyle = INK.glide;
      for (const [b, path] of sets) {
        const width = Math.max(0.4, Math.min(2.5, (2.5 * 6 * 2 ** b) / 60));
        ctx.lineWidth = width * px;
        ctx.setLineDash([3.6 * width * px, 2.4 * width * px]);
        ctx.stroke(path);
      }
      ctx.setLineDash([]);
    }
    ctx.restore();
    if (show.centres) {
      // Each corner once, with a symbol that shrinks with its triangle.
      setTransform(IDENTITY);
      const seen = new Set();
      for (const t of list) {
        const size = Math.min(7, (t.size * view.scale) / 10);
        if (size < 2.2) continue;
        t.corners.forEach((z, k) => {
          const key = `${Math.round(z[0] * 1e5)},${Math.round(z[1] * 1e5)}`;
          if (seen.has(key)) return;
          seen.add(key);
          const [x, y] = apply(view.toScreen, z);
          const path = symbolPath(tri.orders[k], x, y, size);
          ctx.fillStyle = '#fff';
          ctx.fill(path);
          ctx.strokeStyle = INK.ground;
          ctx.lineWidth = size > 4 ? 1.5 : 0.75;
          ctx.stroke(path);
        });
      }
    }
  }

  // Turns about each kind of corner (the one in the middle first), for
  // *pqr a reflection in the mirror through the middle and the shortest
  // glide, and a slide: reflections in two mirrors that never meet.
  // For a glide or a slide the disc is first moved so that its line is the
  // diameter across the middle.
  function hyperbolicDemos() {
    const g = state.group;
    const { tri } = hypGeometry();
    const options = [];
    const seen = new Set();
    tri.corners.forEach((c, k) => {
      const n = tri.orders[k];
      if (seen.has(n)) return;
      seen.add(n);
      const degrees = Math.round(3600 / n) / 10;
      options.push({ id: `hturn${k}`, label: `Turn ${degrees}°`, title: `Turn the pattern ${degrees}° about ${k ? `a ${n}-fold centre at a corner of the triangle` : `the ${n}-fold centre in the middle`}`, kind: 'hturn', corner: k, order: n });
    });
    if (g.type === 'star') options.push({ id: 'mirror', label: 'Reflect', title: 'Reflect the pattern in the mirror through the middle (the disc is slid back to its starting place first)', kind: 'reflect', hyp: true, line: { u: [1, 0], n: [0, 1], offset: 0, glide: 0 } });
    // Where a move goes along a line: the view that puts the line across the
    // middle, and how far and which way the move goes along it.
    const along = (map, axis, mirrors) => {
      let view = Hyperbolic.straighten(axis);
      if (mirrors) {
        // The point halfway between where the two mirrors cross the line goes in the middle.
        const cross = mirrors.map((m) => {
          const [e1, e2] = Hyperbolic.ends(m).map((e) => Hyperbolic.apply(view, e));
          const g = Hyperbolic.lineBetween(e1, e2);
          return Math.atanh(g.line ? 0 : g.k[0] - Math.sign(g.k[0]) * g.r);
        });
        view = Hyperbolic.compose(Hyperbolic.translation([-Math.tanh((cross[0] + cross[1]) / 2), 0]), view);
      }
      const seen = Hyperbolic.compose(view, Hyperbolic.compose(map, Hyperbolic.inverse(view)));
      const x = Hyperbolic.apply(seen, [0, 0])[0];
      return { view, x };
    };
    if (g.type === 'star') {
      const glide = Hyperbolic.glides(tri).slice().sort((p, q) => Hyperbolic.abs(Hyperbolic.nearestPoint(p.axis)) - Hyperbolic.abs(Hyperbolic.nearestPoint(q.axis)))[0];
      if (glide) options.push({ id: 'hglide', label: 'Glide', title: 'Reflect the pattern in the dashed line, then slide it along the line: a glide (the disc is moved first so that the line goes across the middle)', kind: 'hglide', hyp: true, ...along(glide.map, glide.axis) });
    }
    const slide = Hyperbolic.slide(tri);
    if (slide) {
      const { view, x } = along(slide.map, slide.axis, slide.mirrors);
      options.push({ id: 'hslide', label: 'Slide', title: `Slide the pattern along the line across the middle${g.type === 'star' ? ': the same as reflecting it in the two dashed mirrors, which cross the line at right angles and never meet' : ''}. Near the rim, copies seem to shrink as they slide; in the hyperbolic plane they keep their size`, kind: 'hslide', hyp: true, view, x, mirrors: g.type === 'star' ? slide.mirrors : [] });
    }
    return options;
  }
  // The uniform tiling showing, if any: only as the tiles of its own *pqr.
  function hypUniformNow() {
    const g = state.group;
    if (!state.hypUniform || state.motif !== 'tiles' || !g.hyperbolic || g.type !== 'star') return null;
    const u = Hyperbolic.uniformById(state.hypUniform);
    return u && u.triple === g.orders.join('') ? u : null;
  }
  // Shows a uniform tiling, in its triangle group, with its biggest polygon in the middle.
  function chooseHypUniform(id) {
    if (quiz) stopQuiz(false);
    const u = Hyperbolic.uniformById(id);
    if (!u) return;
    state.hypTriple = u.triple;
    state.hypCentre = Hyperbolic.uniformCentre(u);
    state.motif = 'tiles';
    state.archMode = false;
    state.hypUniform = id;
    if (state.tool === 'draw') state.tool = 'move';
    chooseGroup(Hyperbolic.group('star', u.triple));
  }
  const SEED_TEXT = { v: 'at a corner of', e: 'on a side of', i: 'in the middle of' };
  // What a uniform tiling is called, beyond its corners: "regular, the dual of {3,7}".
  function uniformKind(u) {
    if (!u.regular) return u.kind;
    const other = Hyperbolic.uniformTilings(u.triple.split('').map(Number)).find((v) => v.regular && v.id !== u.id);
    return `regular tiling ${u.short}${other ? `, the dual of ${other.short}` : ', its own dual'}`;
  }

  // What the tiles are, for the note under the pattern.
  function hypTilesNote() {
    const { tri } = hypGeometry();
    const uniform = hypUniformNow();
    if (uniform) {
      return `Tiles: ${uniform.name} (${uniformKind(uniform)}), ${uniform.everyday}. Every polygon is regular, and in the hyperbolic plane each kind is all one size. It is made by putting a corner ${SEED_TEXT[uniform.seed.type]} each triangle and joining it to its mirror images. Drag to slide the disc; Tilings… shows the others.`;
    }
    const [a, b, c] = tri.orders;
    const rot = state.group.type === 'rot' ? ' Each copy is in two shades: without them the tiles would have mirrors, which pqr has not.' : '';
    if (state.tileShapes === 1) {
      const name = b === 2 ? `the regular tiling {${a},${c}}: regular ${a}-gons, ${c} round every corner` : `${2 * a}-gons round the ${a}-fold centres, with corners of two kinds (${b}- and ${c}-fold)`;
      return `Tiles: ${name}. In the hyperbolic plane they are all the same size. Middle chooses which corner sits in the middle of the disc, and so which tiles you see; drag to slide the disc.${rot}`;
    }
    return `Tiles cut from each triangle: a piece round ${state.tileShapes === 3 ? 'each corner' : 'the corner in the middle of the disc and one round the next corner'}, meeting at a point you can drag. Copies fit together round every corner, like tiles on a wall that only the hyperbolic plane could hold.${rot}`;
  }
  const hypCorner = (k) => Hyperbolic.apply(state.hypView, hypGeometry().tri.corners[k]);

  // ---- Patterns on a sphere ---------------------------------------------------
  // The ball is drawn as seen from far off: a point v of the sphere goes to
  // (x, −y) of R·v, where R (state.sphView) is how the ball has been spun,
  // and only the half facing the viewer (z ≥ 0) is drawn. Every copy is made
  // by one of the group's matrices (src/sphere.js). The motif, the seeds of
  // the tiles and drawn strokes live in the plane touching the sphere at the
  // group's home point, in radians, and are carried onto the ball keeping
  // their distances from that point.

  const SPH_VIEW0 = Sphere.mul(Sphere.rotation([1, 0, 0], -(Math.PI / 2 - 0.45)), Sphere.rotation([0, 0, 1], 0.3));
  state.sphView = SPH_VIEW0;
  const SPH_NOTE = 'A pattern on a ball. Spin, next to Move and Draw, turns it as you drag; dragging off the ball always does. Only the front half is drawn. However a ball is decorated, its symmetry is one of these 14 kinds, seven of them with a number n.';
  const SPH_TILES_NOTE = 'Tiles on a ball: each is the part of the sphere nearest one copy of a seed point. With Move, drag on the ball to move the seeds and reshape the tiles; with Spin, or off the ball, drag to turn it. Tilings… shows the regular and semiregular polyhedra as tilings of the sphere.';

  const sphProject = (u) => [u[0], -u[1]];
  // A direction seen from the viewer for a point of the plane (in the disc's
  // units): on the front of the ball, or on its rim when outside it.
  function sphFromPlane([x, y]) {
    const r2 = x * x + y * y;
    if (r2 >= 1) { const r = Math.sqrt(r2); return [x / r, -y / r, 0]; }
    return [x, -y, Math.sqrt(1 - r2)];
  }
  // The point of the sphere (before the view) under a point of the plane, or null off the ball.
  const sphPointAt = (p) => (Math.hypot(p[0], p[1]) >= 1 ? null : Sphere.apply(Sphere.transpose(state.sphView), sphFromPlane(p)));
  const sphHome = () => Sphere.home(state.group);
  const sphWhere = () => ({ angle: state.angle * Math.PI / 180, size: state.size, offset: state.offset });

  // A polygon on the sphere, through M and cut to the front half, added to a
  // path in the plane. dir: +1 if it goes anticlockwise seen from outside.
  // Returns whether any of it is in front.
  function sphPolygon(path, poly, M, dir) {
    const front = Sphere.clip(poly.map((v) => Sphere.apply(M, v)), [0, 0, 1], dir * Math.sign(Sphere.det(M)));
    if (front.length < 3) return false;
    front.forEach((u, k) => { const [x, y] = sphProject(u); if (k) path.lineTo(x, y); else path.moveTo(x, y); });
    path.closePath();
    return true;
  }
  // The front parts of a line on the sphere (a list of points), through M.
  function sphLine(path, pts, M) {
    let last = null, lastIn = false;
    const cross = (a, b) => sphProject(Sphere.normalize(Sphere.add(a, Sphere.scale(Sphere.sub(b, a), a[2] / (a[2] - b[2])))));
    for (const v of pts) {
      const u = Sphere.apply(M, v);
      const inside = u[2] >= 0;
      if (inside) {
        const [x, y] = sphProject(u);
        if (!last) path.moveTo(x, y);
        else if (lastIn) path.lineTo(x, y);
        else { const e = cross(last, u); path.moveTo(e[0], e[1]); path.lineTo(x, y); }
      } else if (last && lastIn) { const e = cross(last, u); path.lineTo(e[0], e[1]); }
      last = u;
      lastIn = inside;
    }
  }
  function sphGreatCircle(n) {
    const { e1, e2 } = Sphere.frame(n);
    const pts = [];
    for (let k = 0; k <= 144; k++) { const t = (k * 2 * Math.PI) / 144; pts.push(Sphere.add(Sphere.scale(e1, Math.cos(t)), Sphere.scale(e2, Math.sin(t)))); }
    return pts;
  }
  // For a finish: a tile's middle, the plane touching the sphere there, and
  // its corners in that plane.
  function sphLook(poly) {
    const centre = Sphere.normalize(poly.reduce((s, v) => Sphere.add(s, v), [0, 0, 0]));
    const h = { centre, ...Sphere.frame(centre) };
    const points = poly.map((v) => Sphere.fromSphere(h, v));
    return { ...h, points, radius: Math.max(...points.map((p) => Math.hypot(p[0], p[1]))) };
  }
  // The finish's frame for a copy through M: where that plane lands in the
  // picture, near the tile's middle (so textures shrink towards the rim).
  function sphFrame(M, look) {
    const a = sphProject(Sphere.apply(M, look.e1)), b = sphProject(Sphere.apply(M, look.e2)), o = sphProject(Sphere.apply(M, look.centre));
    const f = { a: a[0], b: a[1], c: b[0], d: b[1], e: o[0], f: o[1] };
    // Seen nearly edge-on (a tile at the rim, or one whose middle has gone
    // round the back while part of it still shows), that plane squashes to
    // nothing and the finish would be dropped as too small: give it a frame
    // of full size, turned the same way, instead.
    const det = f.a * f.d - f.b * f.c;
    if (Math.abs(det) < 0.35) {
      const [x, y] = Math.hypot(f.a, f.b) > Math.hypot(f.c, f.d) * 0.5 ? [f.a, f.b] : [f.d, -f.c];
      const l = Math.hypot(x, y) || 1, c = x / l, s = y / l, sg = det < 0 ? -1 : 1;
      return { a: c, b: s, c: -s * sg, d: c * sg, e: o[0], f: o[1], flat: true };
    }
    return f;
  }

  let sphTileCache = { key: '' };
  // One tile per seed: the part of the sphere nearest it (src/sphere.js).
  function sphTiles() {
    const g = state.group;
    const key = JSON.stringify([g.id, state.tileShapes, state.angle, state.size, state.offset]);
    if (sphTileCache.key === key) return sphTileCache.cells;
    const h = sphHome();
    const [flat] = Motifs.place({ home: { x: 0, y: 0, r: h.r } }, { polygons: [Tiles.SEEDS[state.tileShapes] || Tiles.SEEDS[2]] }, sphWhere());
    const { cells } = Sphere.tiles(g, flat.map((p) => Sphere.toSphere(h, p)));
    sphTileCache = { key, cells: cells.map((c) => ({ ...c, look: sphLook(c.polygon) })) };
    return sphTileCache.cells;
  }
  let sphMotifCache = { key: '' };
  // The motif on the sphere, each polygon with the way it goes round.
  function sphMotif(motif) {
    const key = JSON.stringify([state.group.id, motif.id, state.angle, state.size, state.offset]);
    if (sphMotifCache.key === key) return sphMotifCache.list;
    const h = sphHome();
    const list = Motifs.place({ home: { x: 0, y: 0, r: h.r } }, motif, sphWhere()).map((poly) => {
      let area = 0;
      poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; });
      return { polygon: Sphere.subdivide(poly.map((p) => Sphere.toSphere(h, p)), 0.05), dir: area >= 0 ? 1 : -1 };
    });
    sphMotifCache = { key, list };
    return list;
  }
  let sphStrokeCache = { key: '' };
  function sphStrokes() {
    const last = state.strokes.at(-1);
    const key = JSON.stringify([state.group.id, state.strokes.length, last && last.length, last && last.at(-1)]);
    if (sphStrokeCache.key === key && sphStrokeCache.from === state.strokes) return sphStrokeCache.list;
    const h = sphHome();
    const list = state.strokes.map((s) => Sphere.subdivide(s.map((p) => Sphere.toSphere(h, p)), 0.05, false));
    sphStrokeCache = { key, list, from: state.strokes };
    return list;
  }
  const sphFacesCache = new Map();
  // A uniform polyhedron's faces, as short-edged polygons with their looks.
  function sphFaces(u) {
    if (!sphFacesCache.has(u.id)) {
      const { faces } = Sphere.uniformFaces(u);
      sphFacesCache.set(u.id, faces.map((f) => { const polygon = Sphere.subdivide(f.corners, 0.08); return { ...f, polygon, look: sphLook(f.corners) }; }));
    }
    return sphFacesCache.get(u.id);
  }
  // The uniform polyhedron showing, if any: only as the tiles of its own kaleidoscope.
  function sphUniformNow() {
    const g = state.group;
    if (!state.sphUniform || state.motif !== 'tiles' || !g.sphere) return null;
    const u = Sphere.uniformById(state.sphUniform);
    return u && Sphere.uniformGroup(u).id === g.id ? u : null;
  }
  function chooseSphUniform(id) {
    if (quiz) stopQuiz(false);
    const u = Sphere.uniformById(id);
    if (!u) return;
    state.motif = 'tiles';
    state.archMode = false;
    state.sphUniform = id;
    if (state.tool === 'draw') state.tool = 'pan';
    chooseGroup(Sphere.uniformGroup(u));
  }
  function sphTilesNote() {
    const u = sphUniformNow();
    if (!u) return SPH_TILES_NOTE;
    return `Tiles: ${u.name}, the ${u.solid}: ${u.everyday}. Its faces are regular polygons, puffed out onto the ball, and every corner is alike. It is made by putting a corner ${SEED_TEXT[u.seed.type]} each triangle of ${u.orders[1] === 2 && u.orders[2] === 2 ? `*22${u.orders[0]}` : `*${u.triple}`} and joining it to its mirror images. Drag to spin it; Tilings… shows the others.`;
  }
  const sphKaleidoMirrors = new Map();
  // The kaleidoscope's mirrors, which cut the ball into its triangles.
  function sphLattice(g) {
    const k = g.triple.join();
    if (!sphKaleidoMirrors.has(k)) sphKaleidoMirrors.set(k, Sphere.mirrors({ elements: Sphere.kaleidoscope(g.triple).elements }));
    return sphKaleidoMirrors.get(k);
  }
  // The ball's shading: lit from the upper left, darker towards the rim.
  function sphShade(c) {
    const glow = c.createRadialGradient(-0.38, -0.42, 0.02, 0, 0, 1);
    glow.addColorStop(0, 'rgba(255,255,255,0.24)');
    glow.addColorStop(0.45, 'rgba(255,255,255,0)');
    glow.addColorStop(0.8, 'rgba(0,0,0,0.12)');
    glow.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.fillStyle = glow;
    c.fillRect(-1, -1, 2, 2);
  }

  function drawSphere(view, extra = IDENTITY, alpha = 1, mob = null) {
    const g = state.group;
    const R = mob ? Sphere.mul(state.sphView, mob) : state.sphView;
    const px = 1 / view.scale; // one pixel, in the disc's units
    const pal = state.palette;
    setTransform(compose(view.toScreen, extra));
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // The ball: grout for a design.
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.fillStyle = pal ? pal.grout : '#161b26';
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (state.motif === 'tiles') {
      const uniform = sphUniformNow();
      const finishing = finishOn();
      const fills = new Map(); // colour → Path2D
      const fillPath = (colour) => { if (!fills.has(colour)) fills.set(colour, new Path2D()); return fills.get(colour); };
      const edges = new Path2D();
      const finished = [];
      const tile = (poly, M, colour, look, id, kind) => {
        const path = new Path2D();
        if (!sphPolygon(path, poly, M, 1)) return;
        fillPath(colour).addPath(path);
        edges.addPath(path);
        if (finishing) finished.push({ path, colour, M, look, id, kind });
      };
      if (uniform) {
        // A regular polygon round each corner of the triangles, a colour for each size.
        const sizes = [...new Set(uniform.faces)].sort((a, b) => a - b);
        sphFaces(uniform).forEach((f, k) => {
          const i = sizes.indexOf(f.sides);
          const colour = pal ? designColour({ ...pal, mode: 'shape' }, i, false, 0, { i: 0, j: 0 }) : INK.shapes[i % INK.shapes.length][0].fill;
          tile(f.polygon, R, colour, f.look, k, i);
        });
      } else {
        const cells = sphTiles();
        g.elements.forEach((m, k) => {
          const M = Sphere.mul(R, m);
          const reflected = Sphere.det(m) < 0;
          for (const cell of cells) {
            const colour = pal ? designColour(pal, cell.index, reflected, 0, { i: 0, j: 0 }) : INK.shapes[cell.index % INK.shapes.length][reflected && state.colour ? 1 : 0].fill;
            tile(cell.polygon, M, colour, cell.look, k * 3 + cell.index, cell.index);
          }
        });
      }
      for (const [colour, path] of fills) { ctx.fillStyle = colour; ctx.fill(path); }
      // Each tile with the finish, in the frame of the plane touching the ball at its middle.
      for (const t of finished) {
        const frame = sphFrame(t.M, t.look);
        // The outline on the flat plane fits the tile as drawn only for a
        // small tile seen face on. With a stand-in frame, or a big tile (the
        // ball curves away under it), go by the drawn path instead, or a
        // painted or cut edge traced from the plane misses parts of the tile.
        const fits = !frame.flat && t.look.radius < 0.3;
        fillTile(t.path, t.colour, { kind: t.kind, id: Finishes.hash(t.id, 7, t.kind), frame, centre: [0, 0], radius: t.look.radius, axis: 0, points: fits ? t.look.points : null, size: t.look.radius, px: devicePx(view) });
      }
      edgeTile(edges, pal ? pal.grout : INK.shapes[0][0].edge, pal ? Math.max(0.8 * px, pal.groutWidth * 0.45) : 1.1 * px, view);
    }
    // The motif and drawn strokes, copied by every element of the group.
    const motif = Motifs.byId[state.motif];
    const shapesOn = motif ? sphMotif(motif) : null;
    const strokes = sphStrokes();
    if (shapesOn || strokes.length) {
      const bodies = [new Path2D(), new Path2D()], lines = [new Path2D(), new Path2D()];
      let homePath = null;
      g.elements.forEach((m, k) => {
        const M = Sphere.mul(R, m);
        const side = Sphere.det(m) < 0 && state.colour ? 1 : 0;
        const isHome = !quiz && state.show.domain && k === 0 && !pal;
        const body = isHome ? (homePath = new Path2D()) : bodies[pal ? (Sphere.det(m) < 0 ? 1 : 0) : side];
        if (shapesOn) for (const s of shapesOn) sphPolygon(body, s.polygon, M, s.dir);
        for (const s of strokes) {
          if (s.length > 1) { sphLine(lines[side], s, M); continue; }
          const u = Sphere.apply(M, s[0]);
          if (u[2] < 0) continue;
          const [x, y] = sphProject(u);
          lines[side].moveTo(x, y);
          lines[side].lineTo(x + px * 0.1, y);
        }
      });
      [0, 1].forEach((side) => {
        const ink = INK.shapes[0][side];
        ctx.fillStyle = pal ? pal.colours[(pal.shift + (pal.mode === 'mirror' ? side : 0)) % pal.colours.length] : ink.fill;
        ctx.fill(bodies[side]);
        ctx.strokeStyle = pal ? pal.grout : ink.edge;
        ctx.lineWidth = 0.8 * px;
        ctx.stroke(bodies[side]);
        ctx.strokeStyle = ink.edge;
        ctx.lineWidth = 1.6 * px;
        ctx.stroke(lines[side]);
      });
      if (homePath) {
        ctx.fillStyle = INK.shapes[0][0].home;
        ctx.fill(homePath);
        ctx.strokeStyle = INK.shapes[0][0].edge;
        ctx.lineWidth = 1 * px;
        ctx.stroke(homePath);
      }
    }
    sphShade(ctx);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.strokeStyle = pal ? pal.grout : '#96a0b277';
    ctx.lineWidth = 1.5 * px;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawSphereOverlays(view) {
    const g = state.group;
    const { show } = state;
    const R = state.sphView;
    const px = 1 / view.scale;
    setTransform(view.toScreen);
    const circles = (normals, style, width) => {
      const path = new Path2D();
      for (const n of normals) sphLine(path, sphGreatCircle(n), R);
      ctx.strokeStyle = style;
      ctx.lineWidth = width * px;
      ctx.stroke(path);
    };
    // There is no lattice: Lattice shows the kaleidoscope's grid of triangles instead.
    if (show.lattice) circles(sphLattice(g), '#96a0b266', 1);
    if (show.domain) {
      const { triangles, edges } = Sphere.domain(g);
      const K = Sphere.kaleidoscope(g.triple);
      const fill = new Path2D();
      for (const d of triangles) sphPolygon(fill, Sphere.subdivide(K.tri.corners.map((c) => Sphere.apply(d, c)), 0.05), R, Math.sign(Sphere.det(d)));
      ctx.fillStyle = '#ffffff22';
      ctx.fill(fill);
      const line = new Path2D();
      for (const [u, v] of edges) sphLine(line, Sphere.subdivide([u, v], 0.05, false), R);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2 * px;
      ctx.stroke(line);
    }
    if (show.mirrors) circles(Sphere.mirrors(g), INK.mirror, 2.5);
    if (show.centres) {
      // Each pole of each turn axis on the front, smaller towards the rim.
      setTransform(IDENTITY);
      for (const { pole, order } of Sphere.axes(g)) {
        const u = Sphere.apply(R, pole);
        if (u[2] < 0.03) continue;
        const [x, y] = apply(view.toScreen, sphProject(u));
        const size = 7 * Math.max(0.45, Math.sqrt(u[2]));
        const path = symbolPath(order, x, y, size);
        ctx.fillStyle = '#fff';
        ctx.fill(path);
        ctx.strokeStyle = INK.ground;
        ctx.lineWidth = 1.5;
        ctx.stroke(path);
      }
    }
  }

  // Act it out on the ball: a turn about each kind of axis (the pole nearest
  // the viewer), a reflection in a mirror, and for n× (and 2*n) the move
  // that turns and reflects at once.
  function sphereDemos() {
    const g = state.group;
    const R = state.sphView;
    const options = [];
    const orders = [...new Set(Sphere.axes(g).map((a) => a.order))].sort((a, b) => b - a);
    for (const order of orders) {
      const pole = Sphere.axes(g).filter((a) => a.order === order).reduce((best, a) => (Sphere.apply(R, a.pole)[2] > Sphere.apply(R, best.pole)[2] ? a : best)).pole;
      const degrees = Math.round(3600 / order) / 10;
      options.push({ id: `sturn${order}`, label: `Turn ${degrees}°`, title: `Turn the ball ${degrees}° about a ${order}-fold axis (the marked point is where it comes out)`, kind: 'sturn', sph: true, axis: pole, angle: (2 * Math.PI) / order, order });
    }
    // The view that sees a plane with normal n edge-on, n pointing along `towards` (seen from the viewer).
    const edgeOn = (n, towards) => {
      const u = Sphere.apply(R, n);
      const target = Sphere.dot(u, towards) >= 0 ? towards : Sphere.scale(towards, -1);
      return Sphere.orthonormal(Sphere.mul(Sphere.turnOnto(u, target), R));
    };
    const mirrors = Sphere.mirrors(g);
    if (mirrors.length) {
      const n = mirrors.reduce((best, m) => (Math.abs(Sphere.apply(R, m)[0]) > Math.abs(Sphere.apply(R, best)[0]) ? m : best));
      options.push({ id: 'sflip', label: 'Reflect', title: 'Reflect the ball in a mirror (it is turned first so the mirror is seen edge-on, running up the middle)', kind: 'sflip', sph: true, view: edgeOn(n, [1, 0, 0]) });
    }
    const rr = g.family ? Sphere.rotoreflection(g) : null;
    if (rr) {
      const view = edgeOn(rr.axis, [0, 1, 0]);
      const up = Sphere.apply(view, rr.axis)[1] > 0;
      options.push({ id: 'sroto', label: 'Turn and reflect', title: `Turn the ball ${Math.round(Math.abs(rr.angle) * 1800 / Math.PI) / 10}° about its axis, then reflect it in the equator: one move, though ${g.kind === 'nx' ? 'neither half of it is a symmetry on its own' : 'the turn alone is not a symmetry'}`, kind: 'sroto', sph: true, view, axis: up ? rr.axis : Sphere.scale(rr.axis, -1), angle: up ? rr.angle : -rr.angle });
    }
    return options;
  }
  function drawSphereDemoElement(view, option) {
    ctx.strokeStyle = INK.highlight;
    ctx.lineWidth = 3;
    const at = (p) => apply(view.toScreen, p);
    if (option.kind === 'sflip' || option.kind === 'sroto') {
      // The mirror, edge-on: up the middle, or across it for the equator.
      const [p, q] = option.kind === 'sflip' ? [at([0, -1]), at([0, 1])] : [at([-1, 0]), at([1, 0])];
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.stroke();
    }
    if (option.kind === 'sturn' || option.kind === 'sroto') {
      const u = Sphere.apply(state.sphView, option.axis);
      if (u[2] < -0.02) return;
      const [x, y] = at(sphProject(u));
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fill(symbolPath(option.kind === 'sturn' ? option.order : state.group.n, x, y));
    }
  }

  // A picture of a uniform polyhedron, drawn into a canvas.
  const SPH_THUMB_VIEW = Sphere.mul(Sphere.rotation([1, 0, 0], -0.55), Sphere.rotation([0, 1, 0], 0.4));
  function sphThumbnail(canvas, u, size) {
    const ratio = 2;
    canvas.width = canvas.height = size * ratio;
    const r = (size / 2) * ratio * 0.95;
    const c = canvas.getContext('2d');
    c.setTransform(r, 0, 0, r, canvas.width / 2, canvas.height / 2);
    c.beginPath();
    c.arc(0, 0, 1, 0, 2 * Math.PI);
    c.fillStyle = '#161b26';
    c.fill();
    c.save();
    c.clip();
    const sizes = [...new Set(u.faces)].sort((a, b) => a - b);
    const fills = sizes.map(() => new Path2D()), edges = new Path2D();
    for (const f of sphFaces(u)) {
      const path = new Path2D();
      if (!sphPolygon(path, f.polygon, SPH_THUMB_VIEW, 1)) continue;
      fills[sizes.indexOf(f.sides)].addPath(path);
      edges.addPath(path);
    }
    fills.forEach((path, k) => { c.fillStyle = INK.shapes[k % INK.shapes.length][0].fill; c.fill(path); });
    c.strokeStyle = INK.shapes[0][0].edge;
    c.lineWidth = 1.1 / r;
    c.stroke(edges);
    sphShade(c);
    c.restore();
    c.beginPath();
    c.arc(0, 0, 1, 0, 2 * Math.PI);
    c.strokeStyle = '#96a0b2aa';
    c.lineWidth = 1.5 / r;
    c.stroke();
  }
  // The browser of polyhedra as tilings of the sphere, by kaleidoscope. Built
  // when first opened; the cards come at once, the pictures one per frame.
  function buildSphPicker() {
    const parts = [], steps = [];
    const heads = { 332: '*332: the tetrahedron\'s mirrors', 432: '*432: the cube\'s and octahedron\'s mirrors', 532: '*532: the dodecahedron\'s and icosahedron\'s mirrors' };
    let prisms = false;
    for (const t of Sphere.UNIFORM_TRIPLES) {
      const list = Sphere.uniformTilings(t);
      if (!list.length) continue;
      const prism = t[1] === 2 && t[2] === 2;
      if (!prism || !prisms) {
        const heading = document.createElement('h3');
        heading.textContent = prism ? '*22n: prisms (the cube is the prism with n = 4)' : heads[t.join('')];
        parts.push(heading);
        prisms = prisms || prism;
      }
      for (const u of list) {
        const g = Sphere.uniformGroup(u);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'arch-card';
        button.dataset.suni = u.id;
        button.title = `${u.name}, the ${u.solid}: ${u.everyday}. Shown in ${g.label}`;
        const picture = document.createElement('canvas');
        picture.className = 'hyp-thumb';
        picture.setAttribute('aria-hidden', 'true');
        steps.push(() => sphThumbnail(picture, u, 72));
        const text = document.createElement('span');
        const everyday = u.everyday[0].toUpperCase() + u.everyday.slice(1);
        for (const [line, cls] of [[u.name, 'arch-id'], [everyday, 'arch-common'], [`${u.solid[0].toUpperCase()}${u.solid.slice(1)}${u.kind === 'prism' ? '' : ` (${u.kind})`}`, 'arch-name'], [`in ${g.label}`, 'arch-group']]) {
          const span = document.createElement('span');
          span.className = cls;
          span.textContent = line;
          text.append(span);
        }
        button.append(picture, text);
        button.addEventListener('click', () => {
          $('sphPicker').hidePopover();
          chooseSphUniform(u.id);
        });
        parts.push(button);
      }
    }
    $('sphCards').replaceChildren(...parts);
    markSphCards();
    const next = () => {
      const step = steps.shift();
      if (!step) return;
      step();
      requestAnimationFrame(next);
    };
    requestAnimationFrame(next);
  }
  const markSphCards = () => {
    for (const button of document.querySelectorAll('#sphCards [data-suni], #facts [data-suni]')) button.setAttribute('aria-pressed', String(!quiz && state.sphUniform === button.dataset.suni && !!sphUniformNow()));
  };
  // The ball's turn as the last three parts of a unit quaternion (the first
  // made not negative), to five places, for a link; and back.
  function sphQuat(M) {
    const [m00, m01, m02, m10, m11, m12, m20, m21, m22] = M;
    let w, x, y, z;
    const t = m00 + m11 + m22;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (m21 - m12) / s; y = (m02 - m20) / s; z = (m10 - m01) / s; }
    else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; w = (m21 - m12) / s; x = s / 4; y = (m01 + m10) / s; z = (m02 + m20) / s; }
    else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; w = (m02 - m20) / s; x = (m01 + m10) / s; y = s / 4; z = (m12 + m21) / s; }
    else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = s / 4; }
    const k = w < 0 ? -1 : 1;
    return [x, y, z].map((v) => Math.round(v * k * 1e5) / 1e5 + 0);
  }
  function sphFromQuat(q) {
    let [x, y, z] = q;
    let w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z));
    const n = Math.hypot(w, x, y, z) || 1;
    [w, x, y, z] = [w / n, x / n, y / n, z / n];
    return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
  }

  // What the card says about a sphere group.
  function sphereFacts(g) {
    const axes = Sphere.axes(g);
    const orders = [...new Set(axes.map((a) => a.order))].sort((a, b) => b - a);
    const turnText = orders.map((n) => {
      // Each axis comes out at two points (poles), both counted in axes().
      const count = axes.filter((a) => a.order === n).length / 2;
      const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
      return `${words[count] || count} ${n === 2 ? 'half-turn' : `${n}-fold (${Math.round(3600 / n) / 10}°)`} ${count === 1 ? 'axis' : 'axes'}`;
    }).join(', ').replace(/^./, (c) => c.toUpperCase());
    const m = Sphere.mirrors(g).length;
    const o = Notation.orbifold(g.orbifoldSymbols);
    const rr = g.family && g.kind === 'nx';
    return [
      ['Turns', orders.length ? turnText : 'None'],
      ['Mirrors', m ? `${m}, each a great circle round the ball` : rr ? 'None, though half the copies are mirror images (turn and reflect)' : g.chiral ? 'None: every copy is turned, none reflected' : 'None'],
      ['Copies', `${g.order}${g.mirrored ? `, ${g.mirrored} of them mirror images` : ', none mirror images'}`],
      ['Why a sphere', `Its orbifold costs add up to ${o.totalText}, less than 2: exactly 2 − 2/${g.order}, for ${g.order} copies (Conway's magic theorem). Flat patterns cost exactly 2, hyperbolic ones more.`],
      ['Schoenflies name', g.schoenflies],
      ['For example', g.example[0].toUpperCase() + g.example.slice(1)],
    ];
  }
  function sphereRoute(g) {
    if (!g.family) {
      return 'Find the points with the biggest turn: 5-fold means the dodecahedron\'s and icosahedron\'s groups (532, *532), 4-fold the cube\'s (432, *432), and only 3-fold the tetrahedron\'s (332, *332, 3*2). Then look for mirrors: through every turn centre makes a kaleidoscope, *pqr; none leaves the turns alone, pqr; and three mirrors at right angles with the 3-fold centres off them is 3*2.' + ` Here: ${g.label}.`;
    }
    return `Only one axis turns by more than a half turn (or none does), so it is one of the seven families, with n = ${g.n}, the turn about that axis. Then: mirrors through the axis and round the equator, *22n; through the axis only, *nn, or with half turns between them, 2*n; round the equator only, n*; none, but half turns across the axis, 22n; none and half the copies mirror images, n×; none at all, nn. Here: ${g.label}.`;
  }

  // ---- Overlays -------------------------------------------------------------

  let elementKey = '';
  let elements = null;
  function elementsIn(box) {
    const key = `${state.group.key || state.group.id}:${box.x0.toFixed(3)}:${box.y0.toFixed(3)}:${box.x1.toFixed(3)}:${box.y1.toFixed(3)}`;
    if (key !== elementKey) {
      elementKey = key;
      elements = Groups.symmetryElements(state.group, box);
    }
    return elements;
  }

  function lineEnds(view, line) {
    const { box } = view;
    const mx = (box.x0 + box.x1) / 2, my = (box.y0 + box.y1) / 2;
    const reach = Math.hypot(box.x1 - box.x0, box.y1 - box.y0);
    // The point of the line nearest the middle of the view.
    const across = mx * line.n[0] + my * line.n[1] - line.offset;
    const px = mx - across * line.n[0], py = my - across * line.n[1];
    return [
      apply(view.toScreen, [px - reach * line.u[0], py - reach * line.u[1]]),
      apply(view.toScreen, [px + reach * line.u[0], py + reach * line.u[1]]),
    ];
  }

  function strokeLine(view, line, style, width, dash = []) {
    const [p, q] = lineEnds(view, line);
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.setLineDash(dash);
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function symbolPath(order, x, y, size = 7) {
    const path = new Path2D();
    if (order === 2) path.ellipse(x, y, size * 1.15, size * 0.65, -viewTurn(), 0, 2 * Math.PI);
    else {
      const sides = order;
      const start = order === 4 ? Math.PI / 4 : -Math.PI / 2;
      const r = order === 4 ? size * 1.2 : size * 1.15;
      for (let k = 0; k < sides; k++) {
        const a = start + viewTurn() + (k * 2 * Math.PI) / sides;
        if (k) path.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); else path.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
      }
      path.closePath();
    }
    return path;
  }

  function drawPolygon(view, polygon, fill, edge, width, dash = []) {
    setTransform(IDENTITY);
    ctx.beginPath();
    polygon.forEach((p, k) => {
      const [x, y] = apply(view.toScreen, p);
      if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.setLineDash(dash);
    ctx.strokeStyle = edge;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawOverlays(view) {
    if (state.group.penrose) { drawPenroseOverlays(view); return; }
    if (state.group.hyperbolic) { drawHyperbolicOverlays(view); return; }
    if (state.group.sphere) { drawSphereOverlays(view); return; }
    const g = state.group;
    setTransform(IDENTITY);
    const { show } = state;
    if (g.frieze) {
      // Lines and centres only inside the strip (a little beyond, so they show at its edges).
      ctx.save();
      const [x, y, w, h] = stripRect(view);
      const pad = 6 / view.scale;
      const corners = [[x, y - pad], [x + w, y - pad], [x + w, y + h + pad], [x, y + h + pad]].map((p) => apply(view.toScreen, p));
      ctx.beginPath();
      corners.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.clip();
      drawFriezeOverlays(view);
      ctx.restore();
      return;
    }
    if (show.lattice && !g.rosette) {
      const range = Groups.cellRange(g, view.box, [0, 0, 0, 0]);
      ctx.beginPath();
      for (let i = range.i0; i <= range.i1; i++) {
        const p = apply(view.toScreen, g.toWorld([i, range.j0])), q = apply(view.toScreen, g.toWorld([i, range.j1]));
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      for (let j = range.j0; j <= range.j1; j++) {
        const p = apply(view.toScreen, g.toWorld([range.i0, j])), q = apply(view.toScreen, g.toWorld([range.i1, j]));
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      ctx.strokeStyle = '#96a0b266';
      ctx.lineWidth = 1;
      ctx.stroke();
      drawPolygon(view, [[0, 0], [1, 0], [1, 1], [0, 1]].map(g.toWorld), null, INK.muted, 2.5);
      // The extra lattice point of a centred cell.
      if (g.centrings.length) {
        const [x, y] = apply(view.toScreen, g.toWorld([0.5, 0.5]));
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, 2 * Math.PI);
        ctx.fillStyle = INK.muted;
        ctx.fill();
      }
    }
    if (show.domain && g.rosette) {
      // A wedge from the centre, reaching past the view: the domain of a
      // rosette has no outer edge. C1's is the whole plane, so nothing is drawn.
      if (g.wedge) {
        const R = 2 * Math.hypot(view.box.x1 - view.box.x0, view.box.y1 - view.box.y0);
        const [a0, a1] = g.wedge;
        const wedge = [[0, 0]];
        for (let k = 0; k <= 16; k++) { const t = a0 + ((a1 - a0) * k) / 16; wedge.push([R * Math.cos(t), R * Math.sin(t)]); }
        drawPolygon(view, wedge, '#ffffff22', INK.text, 2);
      }
    } else if (show.domain) drawPolygon(view, g.domainWorld, '#ffffff22', INK.text, 2);
    const wanted = show.mirrors || show.glides || show.centres;
    if (!wanted) return;
    const found = elementsIn(view.box);
    if (show.glides) for (const line of found.glides) strokeLine(view, line, INK.glide, 2.5, [9, 6]);
    if (show.mirrors) for (const line of found.mirrors) strokeLine(view, line, INK.mirror, 3);
    if (show.centres) {
      for (const c of found.centres) {
        const [x, y] = apply(view.toScreen, [c.x, c.y]);
        const path = symbolPath(c.order, x, y);
        ctx.fillStyle = '#fff';
        ctx.fill(path);
        ctx.strokeStyle = INK.ground;
        ctx.lineWidth = 1.5;
        ctx.stroke(path);
      }
    }
  }

  function drawFriezeOverlays(view) {
    const g = state.group;
    const { show } = state;
    const h = g.strip;
    if (show.lattice) {
      // One step of the strip, and the lines where the steps meet.
      const { box } = view;
      const reach = Math.hypot(box.x1 - box.x0, box.y1 - box.y0) + 2;
      const mx = (box.x0 + box.x1) / 2;
      ctx.beginPath();
      for (let i = Math.floor(mx - reach); i <= Math.ceil(mx + reach); i++) {
        const p = apply(view.toScreen, [i, -h]), q = apply(view.toScreen, [i, h]);
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      ctx.strokeStyle = '#96a0b266';
      ctx.lineWidth = 1;
      ctx.stroke();
      drawPolygon(view, [[0, -h], [1, -h], [1, h], [0, h]], null, INK.muted, 2.5);
    }
    if (show.domain) drawPolygon(view, g.domainWorld, '#ffffff22', INK.text, 2);
    if (!(show.mirrors || show.glides || show.centres)) return;
    const found = elementsIn(view.box);
    if (show.glides) for (const line of found.glides) strokeLine(view, line, INK.glide, 2.5, [9, 6]);
    if (show.mirrors) for (const line of found.mirrors) strokeLine(view, line, INK.mirror, 3);
    if (show.centres) {
      for (const c of found.centres) {
        const [x, y] = apply(view.toScreen, [c.x, c.y]);
        const path = symbolPath(c.order, x, y);
        ctx.fillStyle = '#fff';
        ctx.fill(path);
        ctx.strokeStyle = INK.ground;
        ctx.lineWidth = 1.5;
        ctx.stroke(path);
      }
    }
  }

  // ---- Acting out a symmetry ------------------------------------------------

  // One of each kind of symmetry the group has, the one nearest the motif.
  function demoOptions() {
    const g = state.group;
    if (g.penrose) return penroseDemos();
    if (g.hyperbolic) return hyperbolicDemos();
    if (g.sphere) return sphereDemos();
    const { x: hx, y: hy } = g.home;
    const found = Groups.symmetryElements(g, { x0: hx - 1.2, y0: hy - 1.2, x1: hx + 1.2, y1: hy + 1.2 });
    const dist = ([x, y]) => Math.hypot(x - hx, y - hy);
    const nearest = (list, where) => list.reduce((best, e) => (!best || where(e) < where(best) ? e : best), null);
    // A rosette has no slide: the one offered fails, as for the Penrose tiling.
    const options = [g.rosette
      ? { id: 'slide', label: 'Slide', title: 'Slide the rosette: no slide brings it back onto itself', kind: 'slide', v: [0.8, 0.25] }
      : { id: 'slide', label: 'Slide', title: g.frieze ? 'Slide the strip one step along' : 'Slide the pattern one lattice step', kind: 'slide', v: g.a }];
    for (const order of g.rosette ? (g.n > 1 ? [g.n] : []) : [6, 4, 3, 2]) {
      const c = nearest(found.centres.filter((e) => e.order === order), (e) => dist([e.x, e.y]));
      const degrees = Math.round(3600 / order) / 10;
      if (c) options.push({ id: `turn${order}`, label: `Turn ${degrees}°`, title: `Turn the pattern ${degrees}° about ${g.rosette ? 'its' : 'a'} ${order}-fold centre`, kind: 'turn', centre: c });
    }
    const lineDistance = (l) => Math.abs(hx * l.n[0] + hy * l.n[1] - l.offset);
    const mirror = nearest(found.mirrors, lineDistance);
    if (mirror) options.push({ id: 'mirror', label: 'Reflect', title: 'Reflect the pattern in a mirror line', kind: 'reflect', line: mirror });
    const glide = nearest(found.glides, lineDistance);
    if (glide) options.push({ id: 'glide', label: 'Glide', title: 'Reflect in a glide line, then slide along it', kind: 'reflect', line: glide });
    return options;
  }

  // The motion at time t, from 0 (no change) to 1 (the full symmetry). A
  // reflection is shown as a flip: the pattern folds over the line.
  function motion(option, t) {
    const ease = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
    if (option.kind === 'slide') return translation(option.v[0] * ease, option.v[1] * ease);
    // A turn about a corner of a hyperbolic triangle is a Möbius map of the disc.
    if (option.kind === 'hturn') return { ...IDENTITY, mob: Hyperbolic.turnAbout(hypCorner(option.corner), (2 * Math.PI / option.order) * ease) };
    // Along the diameter across the middle: a slide moves points a hyperbolic
    // distance along it, which is a Möbius map of the disc.
    const along = (x, s) => Hyperbolic.translation([Math.tanh(Math.atanh(x) * s), 0]);
    if (option.kind === 'hslide') return { ...IDENTITY, mob: along(option.x, ease) };
    // On the ball: a turn about an axis (a 3×3 matrix, applied before the
    // view); a reflection as a flip of the picture, the mirror having been
    // turned edge-on to run up the middle; and a turn then a reflection in
    // the equator, edge-on across the middle.
    if (option.kind === 'sturn') return { ...IDENTITY, mob: Sphere.rotation(option.axis, option.angle * ease) };
    if (option.kind === 'sflip') return { ...IDENTITY, a: Math.cos(Math.PI * ease) };
    if (option.kind === 'sroto') {
      const easeIn = (s) => (s < 0.5 ? 2 * s * s : 1 - 2 * (1 - s) ** 2);
      return { ...IDENTITY, d: Math.cos(Math.PI * easeIn(Math.max(0, 2 * t - 1))), mob: Sphere.rotation(option.axis, option.angle * easeIn(Math.min(1, 2 * t))) };
    }
    if (option.kind === 'hglide') {
      // Flip first, then slide, as for a flat glide.
      const easeIn = (s) => (s < 0.5 ? 2 * s * s : 1 - 2 * (1 - s) ** 2);
      const k = Math.cos(Math.PI * easeIn(Math.min(1, 2 * t)));
      return { ...IDENTITY, d: k, mob: along(option.x, easeIn(Math.max(0, 2 * t - 1))) };
    }
    if (option.kind === 'turn') {
      const { x, y, order } = option.centre;
      const angle = (2 * Math.PI / order) * ease;
      const c = Math.cos(angle), s = Math.sin(angle);
      return { a: c, b: -s, c: s, d: c, e: x - c * x + s * y, f: y - s * x - c * y };
    }
    const { u, n, offset, glide } = option.line;
    // A glide flips first, then slides: two steps, each eased on its own.
    const easeIn = (s) => (s < 0.5 ? 2 * s * s : 1 - 2 * (1 - s) ** 2);
    const flip = glide ? easeIn(Math.min(1, 2 * t)) : ease;
    const k = Math.cos(Math.PI * flip);
    const a = u[0] * u[0] + k * n[0] * n[0], b = u[0] * u[1] + k * n[0] * n[1];
    const c = u[1] * u[0] + k * n[1] * n[0], d = u[1] * u[1] + k * n[1] * n[1];
    const px = offset * n[0], py = offset * n[1];
    const slide = glide ? glide * easeIn(Math.max(0, 2 * t - 1)) : 0;
    return { a, b, c, d, e: px - a * px - b * py + slide * u[0], f: py - c * px - d * py + slide * u[1] };
  }

  function drawDemoElement(view, option) {
    setTransform(IDENTITY);
    if (option.sph) { drawSphereDemoElement(view, option); return; }
    if (option.kind === 'hturn' || option.hyp) {
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 3;
      if (option.hyp) {
        // The mirror, glide line or line of the slide: the diameter across the middle.
        const p = apply(view.toScreen, [-1, 0]), q = apply(view.toScreen, [1, 0]);
        if (option.kind === 'hglide') ctx.setLineDash([9, 6]);
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        if (option.kind === 'hslide') {
          // An arrow the way it slides, a little way out from the middle.
          const dir = Math.sign(option.x) || 1;
          const tip = apply(view.toScreen, [dir * 0.55, 0]), back = apply(view.toScreen, [dir * 0.55 - dir * 0.001, 0]);
          const angle = Math.atan2(tip[1] - back[1], tip[0] - back[0]);
          for (const side of [-1, 1]) {
            ctx.moveTo(tip[0], tip[1]);
            ctx.lineTo(tip[0] - 14 * Math.cos(angle + side * 0.45), tip[1] - 14 * Math.sin(angle + side * 0.45));
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
        if (option.mirrors && option.mirrors.length) {
          // The two mirrors whose reflections make the slide.
          setTransform(view.toScreen);
          const px = 1 / view.scale;
          const path = new Path2D();
          for (const m of option.mirrors) {
            const [e1, e2] = Hyperbolic.ends(m).map((e) => Hyperbolic.apply(option.view, e));
            path.moveTo(e1[0], e1[1]);
            hypEdge(path, e1, e2);
          }
          ctx.lineWidth = 2 * px;
          ctx.setLineDash([7 * px, 5 * px]);
          ctx.stroke(path);
          ctx.setLineDash([]);
          setTransform(IDENTITY);
        }
        return;
      }
      const [x, y] = apply(view.toScreen, hypCorner(option.corner));
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fill(symbolPath(option.order, x, y));
      return;
    }
    if (option.kind === 'turn') {
      const [x, y] = apply(view.toScreen, [option.centre.x, option.centre.y]);
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, 2 * Math.PI);
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 3;
      ctx.stroke();
      const path = symbolPath(option.centre.order, x, y);
      ctx.fillStyle = '#fff';
      ctx.fill(path);
    } else if (option.kind === 'reflect') {
      strokeLine(view, option.line, INK.highlight, 3, option.line.glide ? [9, 6] : []);
    } else {
      const g = state.group;
      const p = apply(view.toScreen, [g.home.x, g.home.y]);
      const q = apply(view.toScreen, [g.home.x + option.v[0], g.home.y + option.v[1]]);
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
      for (const side of [-1, 1]) {
        ctx.moveTo(q[0], q[1]);
        ctx.lineTo(q[0] - 12 * Math.cos(angle + side * 0.45), q[1] - 12 * Math.sin(angle + side * 0.45));
      }
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function startDemo(option) {
    // The mirror shown is the one through the middle, so slide the disc back.
    if (option.hyp) state.hypView = option.view || Hyperbolic.IDENTITY;
    // The ball is turned first so that the mirror is seen edge-on.
    if (option.sph && option.view) state.sphView = option.view;
    demo = { option, t: 0, held: 0, playing: true };
    dirty = true;
    showDemoButtons();
  }

  function setPlaying(on) {
    if (!demo) {
      if (!on) return;
      const first = demoOptions()[1] || demoOptions()[0];
      startDemo(first);
      return;
    }
    if (on && demo.t >= 1) { demo.t = 0; demo.held = 0; }
    demo.playing = on;
    showDemoButtons();
    dirty = true;
  }

  function stopDemo() {
    demo = null;
    showDemoButtons();
    dirty = true;
  }

  // ---- Drawing a frame ------------------------------------------------------

  function resize() {
    const r = devicePixelRatio || 1;
    const w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function draw() {
    resize();
    paint();
  }

  function paint() {
    const view = makeView();
    setTransform(IDENTITY);
    // A frieze's strip gets the grout; the wall around it stays dark.
    // The painted, drawn and printed finishes are on one sheet of paper or canvas.
    const round = state.group.frieze || state.group.rosette || state.group.hyperbolic || state.group.sphere;
    const sheet = finishOn() && !round && Finishes.ground(state.finish);
    ctx.fillStyle = sheet || (state.palette && !round ? state.palette.grout : INK.ground);
    ctx.fillRect(0, 0, view.w, view.h);
    if (demo) {
      const grow = 1.5;
      const box = { x0: view.box.x0 - grow, y0: view.box.y0 - grow, x1: view.box.x1 + grow, y1: view.box.y1 + grow };
      drawPattern(view, view.box, IDENTITY, 0.28);
      const moved = motion(demo.option, Math.min(1, demo.t));
      drawPattern(view, box, moved, 0.9, moved.mob);
      drawOverlays(view);
      drawDemoElement(view, demo.option);
    } else {
      drawPattern(view, view.box);
      drawOverlays(view);
      drawEscherHandles(view);
    }
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    if (demo && demo.playing) {
      if (demo.t < 1) demo.t = Math.min(1, demo.t + dt * Number($('speed').value) / DEMO_SECONDS);
      else {
        demo.held += dt;
        if (demo.held > HOLD_SECONDS) {
          demo.playing = false;
          showDemoButtons();
        }
      }
      dirty = true;
    }
    if (dirty) {
      dirty = false;
      draw();
    }
    requestAnimationFrame(frame);
  }

  // ---- The panel ------------------------------------------------------------

  const LATTICE_ORDER = ['oblique', 'rectangular', 'centred', 'square', 'hexagonal'];

  function buildPicker() {
    const parts = [];
    for (const key of LATTICE_ORDER) {
      const heading = document.createElement('h3');
      heading.textContent = Groups.LATTICES[key].name;
      heading.title = `${Groups.LATTICES[key].name} lattice`;
      const row = document.createElement('div');
      for (const g of groups.filter((x) => x.lattice === key)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = g.id;
        button.dataset.id = g.id;
        if (archListOf(g).length) {
          const mark = document.createElement('span');
          mark.className = 'archMark';
          mark.textContent = ' ◆';
          button.append(mark);
          button.title = archTitle(g);
        }
        button.addEventListener('click', () => {
          $('picker').hidePopover();
          if (quiz && !quiz.done) finishQuiz(g.id); else chooseGroup(g);
        });
        row.append(button);
      }
      const section = document.createElement('section');
      section.className = 'pickerWallpaper';
      section.append(heading, row);
      parts.push(section);
    }
    // The friezes, which repeat one way only.
    {
      const heading = document.createElement('h3');
      heading.textContent = 'Friezes (borders)';
      heading.title = 'Patterns that repeat along one direction only: there are 7 kinds';
      const row = document.createElement('div');
      for (const g of friezes) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = g.label;
        button.title = `${g.label} (${g.orbifold}), Conway's "${g.nickname}"`;
        button.dataset.id = g.id;
        button.addEventListener('click', () => {
          $('picker').hidePopover();
          if (quiz && !quiz.done) finishQuiz(g.id); else chooseGroup(g);
        });
        row.append(button);
      }
      const section = document.createElement('section');
      section.id = 'pickerFriezes';
      section.append(heading, row);
      parts.push(section);
    }
    // The rosettes: a row of Cn and a row of Dn.
    {
      const heading = document.createElement('h3');
      heading.textContent = 'Rosettes (about one point)';
      heading.title = 'Patterns about a single point: Cn has n turns only, Dn adds n mirrors. There is one of each for every n; here n goes up to 12';
      const rows = ['c', 'd'].map((type) => {
        const row = document.createElement('div');
        for (const g of Groups.rosettes.filter((r) => r.type === type)) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = g.label;
          button.title = `${g.label} (orbifold ${g.orbifold}): ${g.n === 1 ? (type === 'c' ? 'no symmetry at all' : 'one mirror') : type === 'c' ? `${g.n}-fold turns only` : `${g.n} mirrors and ${g.n}-fold turns`}`;
          button.dataset.id = g.id;
          button.addEventListener('click', () => {
            $('picker').hidePopover();
            if (quiz && !quiz.done) finishQuiz(g.id); else chooseGroup(g);
          });
          row.append(button);
        }
        return row;
      });
      const section = document.createElement('section');
      section.id = 'pickerRosettes';
      section.append(heading, ...rows);
      parts.push(section);
    }
    // The hyperbolic patterns: a row of *pqr and a row of pqr.
    {
      const heading = document.createElement('h3');
      heading.textContent = 'Hyperbolic (Circle Limit patterns)';
      heading.title = 'Patterns that only fit on the hyperbolic plane, drawn in a disc: the kaleidoscopes *pqr, whose mirrors meet at 180°/p, 180°/q and 180°/r, and their turns alone, pqr';
      const rows = ['star', 'rot'].map((type) => {
        const row = document.createElement('div');
        for (const g of Hyperbolic.groups.filter((h) => h.type === type)) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = g.label;
          button.title = `${g.name}: ${type === 'star' ? 'mirrors meeting' : 'turns of'} ${g.orders.map((n) => `${type === 'star' ? `${Math.round(1800 / n) / 10}°` : `${n}-fold`}`).join(', ')}`;
          button.dataset.id = g.id;
          button.addEventListener('click', () => {
            $('picker').hidePopover();
            chooseGroup(g);
          });
          row.append(button);
        }
        return row;
      });
      const tilings = document.createElement('div');
      const pictures = document.createElement('button');
      pictures.type = 'button';
      pictures.textContent = 'Tilings with pictures…';
      pictures.title = 'Regular and uniform tilings of the hyperbolic plane, from these triangles, with a picture of each (H)';
      pictures.addEventListener('click', () => {
        $('picker').hidePopover();
        $('hypPicker').showPopover();
      });
      tilings.append(pictures);
      const section = document.createElement('section');
      section.id = 'pickerHyperbolic';
      section.append(heading, ...rows, tilings);
      parts.push(section);
    }
    // Patterns on a sphere: a row of the seven polyhedral groups and a row
    // of the seven families (n is chosen beside the Group menu).
    {
      const heading = document.createElement('h3');
      heading.textContent = 'Sphere (patterns on a ball)';
      heading.title = 'Patterns on a ball: the turns and mirrors of the regular solids, and seven families with a number n, like a pyramid, prism or antiprism';
      const button = (text, title, id, slot, choose) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.title = title;
        if (id) b.dataset.id = id;
        if (slot) b.dataset.slot = slot;
        b.addEventListener('click', () => { $('picker').hidePopover(); choose(); });
        return b;
      };
      const poly = document.createElement('div');
      for (const kind of Sphere.POLY_KINDS) {
        const g = Sphere.group(kind);
        poly.append(button(g.label, `${g.label} (${g.schoenflies}): ${g.short}, ${g.order} copies`, g.id, null, () => chooseGroup(g)));
      }
      const fam = document.createElement('div');
      for (const kind of Sphere.FAMILY_KINDS) {
        const g = Sphere.group(kind, state.sphN);
        fam.append(button(sphKindText(kind), `${sphKindText(kind)}: ${g.short} (n, beside the Group menu, sets how many times round the axis)`, null, `s-${kind}`, () => chooseGroup(Sphere.group(kind, state.sphN))));
      }
      const tilings = document.createElement('div');
      tilings.append(button('Polyhedra with pictures…', 'The regular and semiregular polyhedra and some prisms, as tilings of the sphere, with a picture of each (H on a sphere pattern)', null, null, () => $('sphPicker').showPopover()));
      const section = document.createElement('section');
      section.id = 'pickerSphere';
      section.append(heading, poly, fam, tilings);
      parts.push(section);
    }
    // The Archimedean tilings, each shown in its group.
    {
      const heading = document.createElement('h3');
      heading.textContent = 'Archimedean tilings (groups marked ◆)';
      heading.title = 'The 11 tilings by regular polygons, edge to edge, with every corner alike';
      const row = document.createElement('div');
      const pictures = document.createElement('button');
      pictures.type = 'button';
      pictures.textContent = 'With pictures…';
      pictures.title = 'All 11 with a picture of each (H)';
      pictures.addEventListener('click', () => {
        $('picker').hidePopover();
        $('archPicker').showPopover();
      });
      row.append(pictures);
      for (const t of Archimedean.TILINGS) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = t.id;
        button.title = `${t.name}, in ${t.group}: every corner has ${t.corner}`;
        button.dataset.arch = t.id;
        button.addEventListener('click', () => {
          $('picker').hidePopover();
          chooseArch(t.id);
        });
        row.append(button);
      }
      const section = document.createElement('section');
      section.id = 'pickerArch';
      section.append(heading, row);
      parts.push(section);
    }
    // The real tile layouts, each shown in its group.
    {
      const heading = document.createElement('h3');
      heading.textContent = 'Tile layouts';
      heading.title = 'The patterns tilers lay with tiles you can buy';
      const row = document.createElement('div');
      const pictures = document.createElement('button');
      pictures.type = 'button';
      pictures.textContent = 'With pictures…';
      pictures.title = 'Every layout with a picture of each (Y)';
      pictures.addEventListener('click', () => {
        $('picker').hidePopover();
        $('layoutPicker').showPopover();
      });
      row.append(pictures);
      for (const [, ids] of LAYOUT_FAMILIES) for (const id of ids) {
        const l = Layouts.byId[id];
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = l.name;
        button.title = `${l.name} (${l.common}), in ${Layouts.groupName(id, l.ratio)}`;
        button.addEventListener('click', () => {
          $('picker').hidePopover();
          chooseLayout(id);
        });
        row.append(button);
      }
      const section = document.createElement('section');
      section.id = 'pickerLayouts';
      section.append(heading, row);
      parts.push(section);
    }
    // The tilings that never repeat, after the 17. In the quiz they are one
    // wrong answer, so they show there as a single button.
    const heading = document.createElement('h3');
    heading.textContent = 'Never repeating';
    heading.title = NEVER_TITLE;
    const row = document.createElement('div');
    const neverButton = (text, kind) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.title = kind ? `${text}: a tiling that never repeats` : NEVER_TITLE;
      button.dataset.id = Penrose.group.id;
      if (kind) button.dataset.kind = kind; else button.className = 'quizOnly';
      button.addEventListener('click', () => {
        $('picker').hidePopover();
        if (quiz && !quiz.done) finishQuiz(Penrose.group.id);
        else { if (kind) state.penroseKind = kind; chooseGroup(Penrose.group); }
      });
      return button;
    };
    row.append(neverButton('Penrose & others', null), ...Menus.NEVER_REPEATING.map((k) => neverButton(k.name, k.id)));
    const section = document.createElement('section');
    section.id = 'pickerBeyond';
    section.append(heading, row);
    parts.push(section);
    $('picker').replaceChildren(...parts);
    // The Family and Group menus: src/menus.js sorts the entries into families.
    menus = Menus.build(slots.map((slot) => {
      if (slot === 'r-c') return { slot, text: 'Cn  (n: turns only)', title: 'n turns about the centre, and nothing else' };
      if (slot === 'r-d') return { slot, text: 'Dn  (*n: turns and mirrors)', title: 'n turns about the centre, and n mirrors through it' };
      if (slot === 'h-star') return { slot, text: '*pqr  (mirrors)', title: 'Kaleidoscopes: three mirrors meeting at 180°/p, 180°/q and 180°/r' };
      if (slot === 'h-rot') return { slot, text: 'pqr  (turns only)', title: 'The turns of a kaleidoscope *pqr, without its mirrors' };
      if (SPH_FAMILY_SLOTS.includes(slot)) { const g = Sphere.group(slot.slice(2), state.sphN); return { slot, text: `${sphKindText(g.kind)}  (${g.short})`, title: `${sphKindText(g.kind)}: ${g.short} (n, beside this menu, sets how many times round the axis)` }; }
      if (SPH_POLY_SLOTS.includes(slot)) { const g = Sphere.byId(slot); return { slot, text: `${g.label}  (${g.short})`, title: `${g.label}: ${g.short}, ${g.order} copies` }; }
      const g = find(slot);
      if (g.penrose) return { slot, text: 'Penrose & others', title: NEVER_TITLE };
      if (g.frieze) return { slot, text: `${g.label}  (${g.orbifold}, ${g.nickname})`, title: `The frieze ${g.label} (${g.orbifold}), Conway's "${g.nickname}"` };
      const n = archListOf(g).length;
      return { slot, text: Menus.wallpaperText(g, n), title: n ? archTitle(g) : `${g.id} (orbifold ${g.orbifold})`, section: `${Groups.LATTICES[g.lattice].name} lattice` };
    }));
    const unknown = new Option('?', '');
    unknown.hidden = true;
    $('family').replaceChildren(unknown, ...menus.map((f) => { const o = new Option(f.name, f.id); o.title = f.title; return o; }));
    groupMenuFamily = undefined;
    // All 11 Archimedean tilings, each with its group: picking one goes there.
    $('archTiling').replaceChildren(...Archimedean.TILINGS.map((t) => new Option(`${t.id}  ${t.name.replace(/ tiling.*/, '')}, ${t.group}`, t.id)));
  }

  // The browser of all 11 Archimedean tilings, with a picture of each.
  function buildArchPicker() {
    $('archCards').replaceChildren(...Archimedean.TILINGS.map((t) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'arch-card';
      button.dataset.arch = t.id;
      button.title = `${t.name}: every corner has ${t.corner}. Shown in ${t.group}`;
      button.innerHTML = Archimedean.thumbnail(t.id, { size: 88, ink: ARCH_INK });
      const text = document.createElement('span');
      const lines = [[t.id, 'arch-id'], [t.common, 'arch-common'], [t.name, 'arch-name'], [`in ${t.group}`, 'arch-group']];
      for (const [line, cls] of lines) {
        const span = document.createElement('span');
        span.className = cls;
        span.textContent = line;
        text.append(span);
      }
      button.append(text);
      button.addEventListener('click', () => {
        $('archPicker').hidePopover();
        chooseArch(t.id);
      });
      return button;
    }));
  }

  // A picture of a uniform hyperbolic tiling, drawn into a canvas in two
  // steps, so no single frame takes long: first the triangles are found and
  // the paths built (straight edges for all but the biggest, triangles under
  // two pixels left out), then they are painted.
  function hypThumbnailSteps(canvas, u, size) {
    const ratio = 2;
    canvas.width = canvas.height = size * ratio;
    const r = (size / 2) * ratio * 0.97;
    let paths = null;
    const build = () => {
      const tri = Hyperbolic.triangleFor(Hyperbolic.group('star', u.triple), Hyperbolic.uniformCentre(u));
      const { pieces, cuts } = Hyperbolic.uniformPieces(tri, u.seed);
      const sizes = [...new Set(u.faces)].sort((a, b) => a - b);
      const list = Hyperbolic.tiling(tri, { minSize: 2 / r, max: 5000 });
      const fills = sizes.map(() => new Path2D()), edges = new Path2D();
      for (const t of list) {
        const straight = t.size < 24 / r;
        for (const piece of pieces) {
          if (piece.sides < 3) continue;
          hypPolygon(fills[sizes.indexOf(piece.sides)], piece.corners.map((z) => Hyperbolic.apply(t.full, z)), straight);
        }
        if (t.size > 4 / r) for (const [p, q] of cuts) {
          const a = Hyperbolic.apply(t.full, p), b = Hyperbolic.apply(t.full, q);
          edges.moveTo(a[0], a[1]);
          hypEdge(edges, a, b, straight);
        }
      }
      paths = { fills, edges };
    };
    const paint = () => {
      const c = canvas.getContext('2d');
      const half = canvas.width / 2;
      c.setTransform(r, 0, 0, r, half, half);
      c.beginPath();
      c.arc(0, 0, 1, 0, 2 * Math.PI);
      c.fillStyle = '#161b26';
      c.fill();
      paths.fills.forEach((path, k) => { c.fillStyle = INK.shapes[k % INK.shapes.length][0].fill; c.fill(path); });
      c.strokeStyle = INK.shapes[0][0].edge;
      c.lineWidth = 1.1 / r;
      c.stroke(paths.edges);
      c.beginPath();
      c.arc(0, 0, 1, 0, 2 * Math.PI);
      c.strokeStyle = '#96a0b2aa';
      c.lineWidth = 1.5 / r;
      c.stroke();
    };
    return [build, paint];
  }

  // The browser of hyperbolic tilings: for each triangle, its uniform
  // tilings, the regular pair first. Built once, when first opened, and
  // kept. The cards come up at once; the pictures are then drawn one step
  // per frame, each in a space of its own size, so nothing moves.
  function buildHypPicker() {
    const parts = [], steps = [];
    for (const t of Hyperbolic.TRIPLES) {
      const list = Hyperbolic.uniformTilings(t);
      if (!list.length) continue;
      const heading = document.createElement('h3');
      heading.textContent = `*${t.join('')}: corners of ${t.map((n) => `${Math.round(1800 / n) / 10}°`).join(', ')}`;
      parts.push(heading);
      for (const u of list) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'arch-card';
        button.dataset.huni = u.id;
        button.title = `${u.name}: ${u.everyday}. Shown in *${u.triple}`;
        const picture = document.createElement('canvas');
        picture.className = 'hyp-thumb';
        picture.setAttribute('aria-hidden', 'true');
        steps.push(...hypThumbnailSteps(picture, u, 72));
        const text = document.createElement('span');
        const everyday = u.everyday[0].toUpperCase() + u.everyday.slice(1);
        for (const [line, cls] of [[u.name, 'arch-id'], [everyday, 'arch-common'], [uniformKind(u), 'arch-name'], [`in *${u.triple}`, 'arch-group']]) {
          const span = document.createElement('span');
          span.className = cls;
          span.textContent = line;
          text.append(span);
        }
        button.append(picture, text);
        button.addEventListener('click', () => {
          $('hypPicker').hidePopover();
          chooseHypUniform(u.id);
        });
        parts.push(button);
      }
    }
    $('hypCards').replaceChildren(...parts);
    markHypCards();
    const next = () => {
      const step = steps.shift();
      if (!step) return;
      step();
      requestAnimationFrame(next);
    };
    requestAnimationFrame(next);
  }
  const markHypCards = () => {
    for (const button of document.querySelectorAll('#hypCards [data-huni], #facts [data-huni]')) button.setAttribute('aria-pressed', String(!quiz && state.hypUniform === button.dataset.huni && !!hypUniformNow()));
  };

  const ORDER_NAMES = { 2: 'half turn', 3: 'third turn', 4: 'quarter turn', 6: 'sixth turn' };

  function describeFacts(g) {
    if (g.sphere) return sphereFacts(g);
    if (g.hyperbolic) {
      const star = g.type === 'star';
      const t = g.orders;
      const deg = (n) => `${Math.round(1800 / n) / 10}°`;
      const turns = [...new Set(t)].sort((a, b) => b - a).map((n) => `${n}-fold (${Math.round(3600 / n) / 10}°)`).join(', ');
      const o = Notation.orbifold(g.orbifoldSymbols);
      return [
        ['Turns', `${turns}, at the corners of the triangles${star ? ', where mirrors cross' : ''}`],
        ['Mirrors', star ? 'Along every side of every triangle (in the disc they look like arcs)' : 'None'],
        ['Glides', star ? 'Yes, off the mirrors too: the shortest are drawn dashed' : 'None: nothing is reflected'],
        ['Corner angles', `${t.map(deg).join(' + ')} = ${g.angleSum}°, less than 180°`],
        ['Why hyperbolic', `Its orbifold costs add up to ${o.totalText}, more than 2, so it cannot fit on a flat surface (Conway's magic theorem). Put another way, a flat triangle's angles add up to 180°, and these add up to less.`],
        ['Lattice', 'None, though it has slides (act one out): here they carry copies towards or away from the rim'],
        ['Copies', `Infinitely many${star ? ', half of them mirror images' : ', none mirror images'}, all the same size in the hyperbolic plane`],
      ];
    }
    const f = featuresOf(g);
    if (g.rosette) {
      const n = f.maxRotation;
      const degrees = Math.round(3600 / n) / 10;
      const mirrors = f.mirrorDirections;
      return [
        ['Turns', n > 1 ? `${n}-fold (${degrees}°), about the centre only${mirrors ? ', on the mirrors' : ''}` : 'None'],
        ['Mirrors', mirrors ? `${mirrors}, all through the centre${mirrors % 2 || mirrors === 1 ? '' : `, in two kinds of ${mirrors / 2}`}` : 'None'],
        ['Glides', 'None'],
        ['Lattice', 'None: it does not repeat'],
        ['Copies', `${g.ops.length} round the centre${g.mirrored ? `, ${g.mirrored} of them mirror images` : ', none mirror images'}`],
        ['In wallpaper', g.crystal
          ? (g.inWallpaper ? `Can be the symmetry at a point of a repeating pattern, as in ${g.inWallpaper}` : 'Can be the symmetry at a point of a repeating pattern')
          : `Never: no repeating pattern has a ${n}-fold turn (the crystallographic restriction)${g.id === 'r-d5' ? ', though the Penrose tiling, which never repeats, has a D5 centre' : ''}`],
        ['Examples', g.examples],
      ];
    }
    if (g.frieze) {
      const reflected = g.mirrored;
      return [
        ['Nickname', `"${g.nickname}", Conway's name for it`],
        ['Half turns', f.maxRotation === 2 ? `Yes, on the middle line${!f.mirror ? '' : f.onMirror[2] ? ', where mirrors cross' : ', between the mirrors'}` : 'None'],
        ['Mirrors', [f.mirrorAcross && 'across the strip', f.mirrorAlong && 'along the middle'].filter(Boolean).join(' and ') || 'None'],
        ['Glides', f.glide ? 'Along the middle, half a step' : 'None off the mirrors'],
        ['Repeats', 'Along one direction only, one step at a time'],
        ['Copies', `${g.ops.length} per step${reflected ? `, ${reflected} of them mirror images` : ', none mirror images'}`],
      ];
    }
    const orders = Object.keys(f.centresPerCell).map(Number).sort((a, b) => b - a);
    const rotations = orders.length
      ? orders.map((n) => `${n}-fold (${ORDER_NAMES[n]})${f.onMirror[n] === true ? ', on mirrors' : f.onMirror[n] === false && f.mirror ? ', some off mirrors' : ''}`).join('; ')
      : 'None';
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    const copies = g.primitiveCopies;
    const reflected = g.mirrored / (1 + g.centrings.length);
    return [
      ['Rotations', rotations],
      ['Mirrors', f.mirrorDirections ? plural(f.mirrorDirections, 'direction') : 'None'],
      ['Glides', f.glideDirections ? `${plural(f.glideDirections, 'direction')}, off the mirrors` : 'None off the mirrors'],
      ['Lattice', `${g.latticeName} (${g.cellShape})`],
      ['Copies', `${copies} per primitive cell${reflected ? `, ${reflected} of them mirror images` : ', none mirror images'}`],
    ];
  }

  // The flowchart's questions for a group, with the right answers. Given the
  // answers someone chose, marks each as right or wrong up to where they part.
  function routeItems(features, chosen, chart) {
    let parted = false;
    return Identify.path(features, chart).steps.map(({ node, choice }, k) => {
      const li = document.createElement('li');
      const asked = document.createElement('span');
      asked.textContent = `${node.question} `;
      const answer = document.createElement('span');
      const mine = chosen && !parted ? chosen[k] : undefined;
      if (mine !== undefined && mine !== choice) parted = true;
      answer.className = mine === undefined ? 'answer' : mine === choice ? 'answer right' : 'answer wrong';
      answer.textContent = node.options[choice].label;
      li.append(asked, answer);
      return li;
    });
  }

  // Each symbol of the group's two names, with what it says.
  function namesOf(g) {
    const box = document.createElement('div');
    box.className = 'names';
    const row = (part, meaning, cost) => {
      const li = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = part;
      const text = document.createElement('span');
      text.textContent = meaning;
      li.append(code, text);
      if (cost) {
        const span = document.createElement('span');
        span.className = 'cost';
        span.textContent = `costs ${cost}`;
        li.append(span);
      }
      return li;
    };
    const heading = (text) => {
      const h = document.createElement('h4');
      h.textContent = text;
      return h;
    };
    const para = (text) => {
      const p = document.createElement('p');
      p.textContent = text;
      return p;
    };
    if (g.sphere) {
      const o = Notation.orbifold(g.orbifoldSymbols);
      box.append(heading(`Schoenflies: ${g.schoenflies}`), para('Crystallographers name the symmetry of a molecule or crystal about its centre this way: C for turns about one axis (cyclic), D for those with half turns across it too (dihedral), T, O and I for the tetrahedron, octahedron (and cube) and icosahedron (and dodecahedron); then v for mirrors through the main axis, h for a mirror across it, d for mirrors between the half-turn axes, and S for a turn and a reflection made at once.'));
      box.append(heading(`Orbifold: ${g.orbifold}`));
      const ul = document.createElement('ul');
      ul.append(...o.parts.map((p) => row(p.part, p.part === '×' ? 'a turn and a reflection made at once, crossing no mirror (on a flat surface it would be a glide)' : p.meaning, p.costText)));
      box.append(ul);
      box.append(para(`The costs add up to ${o.totalText}, less than 2: exactly 2 − 2/${g.order}, as there are ${g.order} copies. Every pattern on a sphere costs 2 − 2/(number of copies), which is how Conway's "magic theorem" finds all 14 kinds. Exactly 2 is a flat repeating pattern (the 17 wallpaper groups, the 7 friezes); more than 2 needs the hyperbolic plane. A flat rosette is counted the same way as a ball, its far-off rim as a second pole.`));
      return box;
    }
    const c = g.penrose || g.hyperbolic ? null : Notation.crystallographic(g);
    if (c && g.rosette) {
      box.append(heading(`Crystallographic: ${c.full}`));
      const ul = document.createElement('ul');
      ul.append(...c.parts.map((p) => row(p.part, p.meaning)));
      box.append(ul);
      box.append(para(`This is the name of its point group: no cell letter, as nothing repeats. The everyday name ${g.label} is Schoenflies's: C for cyclic (turns only), D for dihedral (turns and mirrors).`));
    } else if (c) {
      box.append(heading(`Crystallographic: ${c.full}${c.full !== c.short ? `, usually written ${c.short}` : ''}`));
      const ul = document.createElement('ul');
      ul.append(...c.parts.map((p) => row(p.part, p.meaning)));
      box.append(ul);
      if (c.full !== c.short) box.append(para(`The short name ${c.short} leaves out the 1s and whatever the rest already implies.`));
    } else {
      box.append(heading('Crystallographic: none'), para(g.hyperbolic
        ? 'These names are for flat repeating patterns: they start from the cell that repeats, and no cell fits the hyperbolic plane.'
        : 'These names are for repeating patterns: they start from the cell that repeats, and this tiling has none.'));
    }
    const info = g.penrose ? penroseInfo() : null;
    // Conway's "magic theorem": what the total cost says.
    const magic = 'By Conway\'s "magic theorem" the total says what kind of pattern it can be: under 2, a pattern about a single point, a rosette (there is one for every n, so infinitely many), or equally a pattern on a ball (Sphere, in the Group menu); exactly 2, a pattern that repeats across the plane (the 17 wallpaper groups, and the 7 friezes, counting their ∞s); over 2, more than the flat plane can hold: such patterns live on the hyperbolic plane, as in Escher\'s Circle Limit prints (Hyperbolic, in the Group menu).';
    if (g.rosette && !g.orbifoldSymbols.length) {
      box.append(heading('Orbifold: none'), para(`No move but "do nothing" carries it onto itself, so there is nothing to name, and the cost is 0, less than 2. ${magic}`));
      return box;
    }
    if (info && !info.orbifold) {
      box.append(heading('Orbifold: none'), para(`No move but "do nothing" carries this tiling onto itself, so there is nothing to name.${info.mono ? '' : ' Near-symmetric patches turn up everywhere, but none is exact.'}`));
      return box;
    }
    const o = Notation.orbifold(info ? info.orbifold : g.orbifoldSymbols || g.orbifold);
    box.append(heading(`Orbifold: ${g.rosette || g.hyperbolic ? g.orbifold : o.name}`));
    const ul = document.createElement('ul');
    ul.append(...o.parts.map((p) => row(p.part, p.meaning, p.costText)));
    box.append(ul);
    // On a ball, as the Penrose tiling is counted, a rosette's far-off rim is a second centre.
    const ball = g.rosette && g.n > 1 ? `${g.type === 'd' ? '*' : ''}${g.n}${g.n > 9 ? ' ' : ''}${g.n}` : '';
    box.append(para(g.hyperbolic
      ? `The costs add up to ${o.totalText}, more than 2. ${magic} ${g.type === 'star'
        ? 'For a kaleidoscope *pqr the total is 1 + (p−1)/2p + (q−1)/2q + (r−1)/2r, which is over 2 exactly when 1/p + 1/q + 1/r is under 1: just when the triangle\'s angles, 180°/p + 180°/q + 180°/r, add up to less than 180°.'
        : 'For turns alone, pqr, the total is (p−1)/p + (q−1)/q + (r−1)/r = 3 − (1/p + 1/q + 1/r), which is over 2 exactly when 1/p + 1/q + 1/r is under 1, as for the kaleidoscope *pqr.'}`
      : g.rosette
      ? `The costs add up to ${o.totalText}, less than 2. ${magic}${ball ? ` (Counted like a pattern on a ball, as the Penrose tiling's is here, the far-off rim of the plane is a second ${g.n}-fold centre and the name becomes ${ball}; the total is still under 2.)` : ''}`
      : g.frieze
      ? `The costs add up to exactly ${o.totalText}, counting each ∞ as 1 (or ½ after a *), as they do for every frieze. Only 7 combinations manage that, which is why there are 7 friezes.`
      : g.penrose
      ? `Why two ${info.turns}s: a pattern about one point is counted like a pattern on a ball, with its centre at one pole and the far-off rim of the plane at the other, and both poles are ${info.turns}-fold. The costs add up to ${o.totalText}, less than 2, as for any pattern about a single point; a repeating pattern's add up to exactly 2.`
      : `The costs add up to exactly ${o.totalText}, as they do for every wallpaper group (Conway's "magic theorem"). Only 17 combinations manage that, which is why there are 17 groups.`));
    return box;
  }


  function showCard() {
    const g = state.group;
    const info = g.penrose ? penroseInfo() : null;
    $('name').textContent = info ? info.name : nameOf(g);
    $('symbols').textContent = info
      ? `No crystallographic name · orbifold ${info.orbifoldText} · no lattice`
      : g.frieze ? `Frieze · full symbol ${g.full} · orbifold ${g.orbifold} · Conway's "${g.nickname}"`
        : g.rosette ? `Rosette · point group ${Notation.crystallographic(g).full} · orbifold ${g.orbifold} · no lattice`
        : g.hyperbolic ? `Hyperbolic plane · orbifold ${g.orbifold} · no crystallographic name · no lattice`
        : g.sphere ? `Sphere · orbifold ${g.orbifold} · Schoenflies ${g.schoenflies} · ${g.order} copies · no lattice`
        : `Full symbol ${g.full} · orbifold ${g.orbifold} · ${g.latticeName.toLowerCase()} lattice`;
    $('look').textContent = info ? info.look : g.look;
    $('notationBody').replaceChildren(namesOf(g));
    $('helpNamesTitle').textContent = `For ${info ? info.name : nameOf(g)}`;
    $('helpNames').replaceChildren(namesOf(g));
    const archFacts = !info && state.motif === 'arch' && !quiz
      ? [['Tiling', `${state.arch} (${Archimedean.byId[state.arch].short}), the ${Archimedean.byId[state.arch].name}`], ['Every corner', Archimedean.byId[state.arch].corner]]
      : !info && layoutOn() && !quiz ? [['Tile layout', `${Layouts.byId[state.layout].name}${layoutProportion(Layouts.byId[state.layout], layoutRatio())}: ${Layouts.byId[state.layout].common}`]]
      : [];
    // Links to the group's Archimedean tilings.
    const archList = quiz ? [] : archListOf(g);
    const archLinks = archList.length ? [[`Archimedean tiling${archList.length > 1 ? 's' : ''}`, archList.map((t) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'link';
      button.textContent = t.id;
      button.title = `Show the ${t.name} (${t.common})`;
      button.dataset.arch = t.id;
      button.addEventListener('click', () => chooseArch(t.id));
      return button;
    })]] : [];
    // The uniform tiling showing, and links to the triangle's others.
    const uniform = quiz ? null : hypUniformNow();
    const hypFacts = uniform ? [['Tiling', `${uniform.name} (${uniformKind(uniform)}): ${uniform.everyday}`]] : [];
    const hypList = !quiz && g.hyperbolic ? Hyperbolic.uniformTilings(g.orders) : [];
    // The polyhedron showing, and links to the kaleidoscope's others.
    const sphUni = quiz ? null : sphUniformNow();
    if (sphUni) hypFacts.push(['Tiling', `${sphUni.name}, the ${sphUni.solid}: ${sphUni.everyday}`]);
    const sphList = !quiz && g.sphere && !g.chiral && (g.kind === '*22n' || /^\*\d/.test(g.kind)) ? Sphere.uniformTilings(g.triple) : [];
    const sphLinks = sphList.length ? [['Polyhedra', sphList.map((u) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'link';
      button.textContent = u.name;
      button.title = `Show the ${u.solid}: ${u.everyday}`;
      button.dataset.suni = u.id;
      button.addEventListener('click', () => chooseSphUniform(u.id));
      return button;
    })]] : [];
    const hypLinks = hypList.length ? [[g.type === 'star' ? 'Uniform tilings' : 'Uniform tilings (in *' + g.label + ')', hypList.map((u) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'link';
      button.textContent = u.name;
      button.title = `Show ${u.name}: ${u.everyday}`;
      button.dataset.huni = u.id;
      button.addEventListener('click', () => chooseHypUniform(u.id));
      return button;
    })]] : [];
    $('facts').replaceChildren(...[...archFacts, ...hypFacts, ...(info ? info.facts : describeFacts(g)), ...archLinks, ...hypLinks, ...sphLinks].flatMap(([term, value]) => {
      const dt = document.createElement('dt');
      dt.textContent = term;
      const dd = document.createElement('dd');
      if (Array.isArray(value)) dd.append(...value); else dd.textContent = value;
      return [dt, dd];
    }));
    $('compare').replaceChildren(...g.compare.map(([id, text]) => {
      const li = document.createElement('li');
      if (!id) { li.textContent = text; return li; }
      const button = document.createElement('button');
      button.type = 'button';
      const other = find(id);
      button.textContent = other.penrose ? 'Penrose tiling' : other.hyperbolic || other.sphere ? other.name : labelOf(other);
      button.title = `Go to ${button.textContent}`;
      button.addEventListener('click', () => chooseGroup(find(id)));
      li.append(button, ` ${text}`);
      return li;
    }));
    if (g.penrose) {
      const li = document.createElement('li');
      li.textContent = info.route;
      $('route').replaceChildren(li);
    } else if (g.sphere) {
      const li = document.createElement('li');
      li.textContent = sphereRoute(g);
      $('route').replaceChildren(li);
    } else if (g.hyperbolic) {
      const li = document.createElement('li');
      li.textContent = g.type === 'star'
        ? `The flowcharts here are for flat patterns. In a kaleidoscope, find the points where mirrors cross and count the mirrors through each: here there are three kinds, where ${g.orders.slice(0, 2).join(', ')} and ${g.orders[2]} mirrors cross, so it is *${g.orders.join('')}.`
        : `The flowcharts here are for flat patterns. With no mirrors, find the turn centres and how far each turns: here there are three kinds, ${g.orders.slice(0, 2).map((n) => `${n}-fold`).join(', ')} and ${g.orders[2]}-fold, so it is ${g.orders.join('')}.`;
      $('route').replaceChildren(li);
    } else {
      const route = routeItems(featuresOf(g), null, Identify.chartOf(g));
      const end = document.createElement('li');
      end.innerHTML = `So it is <strong>${labelOf(g)}</strong>${g.frieze ? ` (${g.nickname})` : ''}.`;
      $('route').replaceChildren(...route, end);
    }
    for (const button of $('picker').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(!quiz && (button.dataset.id === g.id || (!!button.dataset.slot && button.dataset.slot === slotOf(g))) && (!button.dataset.kind || button.dataset.kind === state.penroseKind)));
      if (button.classList.contains('quizOnly')) button.hidden = !quiz;
      else if (button.dataset.kind) button.hidden = !!quiz;
    }
    showGroupMenus(g);
    markHypCards();
    markSphCards();
    for (const button of document.querySelectorAll('#picker [data-arch], #archCards [data-arch], #facts [data-arch]')) {
      button.setAttribute('aria-pressed', String(!quiz && state.motif === 'arch' && button.dataset.arch === state.arch));
    }
    // In the quiz the guesses are only of the round's kind: the 17 (and the
    // Penrose tiling, as a wrong answer) or the friezes. The Archimedean
    // tilings would narrow it down, so they are hidden in both.
    const chart = quiz ? quiz.chart : null;
    for (const el of $('picker').querySelectorAll('.pickerWallpaper, #pickerBeyond')) el.hidden = !!chart && chart !== 'wallpaper';
    if ($('pickerFriezes')) $('pickerFriezes').hidden = !!chart && chart !== 'frieze';
    if ($('pickerRosettes')) $('pickerRosettes').hidden = !!chart && chart !== 'rosette';
    if ($('pickerHyperbolic')) $('pickerHyperbolic').hidden = !!quiz;
    if ($('pickerSphere')) $('pickerSphere').hidden = !!quiz;
    if ($('pickerArch')) $('pickerArch').hidden = !!quiz;
    if ($('pickerLayouts')) $('pickerLayouts').hidden = !!quiz;
  }

  function showDemoButtons() {
    const options = demoOptions();
    $('demos').replaceChildren(...options.map((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.label;
      button.title = option.title;
      button.setAttribute('aria-pressed', String(!!demo && demo.option.id === option.id));
      button.addEventListener('click', () => startDemo(option));
      return button;
    }));
    $('play').textContent = demo && demo.playing ? 'Pause' : 'Play';
    showLegend();
  }

  function showLegend() {
    const items = [];
    const add = (svg, text) => {
      const li = document.createElement('li');
      li.innerHTML = `<svg viewBox="${svg[0]}">${svg[1]}</svg>`;
      li.append(text);
      items.push(li);
    };
    const { show } = state;
    const penrose = state.group.penrose;
    const hyp = state.group.hyperbolic;
    const sph = state.group.sphere;
    const T = penrose ? penroseTiling() : null;
    const f = penrose ? { mirror: T.mirrors.length > 0, glide: false }
      : sph ? { mirror: Sphere.mirrors(state.group).length > 0, glide: false, centresPerCell: Object.fromEntries(Sphere.axes(state.group).map((a) => [a.order, 1])) }
      : hyp ? { mirror: hyp && state.group.type === 'star', glide: state.group.type === 'star', centresPerCell: Object.fromEntries(state.group.orders.map((n) => [n, 1])) }
        : featuresOf(state.group);
    if (show.centres) {
      const orders = penrose ? (T.turns > 1 ? [T.turns] : []) : Object.keys(f.centresPerCell).map(Number).sort((a, b) => b - a);
      const shapes = {
        2: '<ellipse rx="8" ry="4.5" class="sym"/>',
        3: '<polygon points="0,-8 6.9,4 -6.9,4" class="sym"/>',
        4: '<rect x="-6" y="-6" width="12" height="12" class="sym"/>',
        5: '<polygon points="0,-7.5 7.1,-2.3 4.4,6.1 -4.4,6.1 -7.1,-2.3" class="sym"/>',
        6: '<polygon points="8,0 4,6.9 -4,6.9 -8,0 -4,-6.9 4,-6.9" class="sym"/>',
      };
      const polygon = (n) => `<polygon points="${Array.from({ length: n }, (_, k) => { const a = -Math.PI / 2 + (2 * Math.PI * k) / n; return `${(7.5 * Math.cos(a)).toFixed(1)},${(7.5 * Math.sin(a)).toFixed(1)}`; }).join(' ')}" class="sym"/>`;
      for (const n of orders) add(['-11 -8 22 16', shapes[n] || polygon(n)], `${n}-fold centre`);
      if (!orders.length) add(['-11 -8 22 16', ''], penrose ? (T.mono ? 'No turns' : 'No exact turn: only near-symmetry') : 'No rotation centres');
    }
    if (show.mirrors) add(['0 -8 22 16', '<line x1="0" y1="0" x2="22" y2="0" class="mirror"/>'], f.mirror ? 'Mirror' : 'No mirrors');
    if (show.glides) add(['0 -8 22 16', '<line x1="0" y1="0" x2="22" y2="0" class="glide"/>'], sph ? 'No glides on a ball' : hyp ? (f.mirror ? 'Glide (the shortest)' : 'No glides') : f.glide ? 'Glide' : 'No glides off mirrors');
    const rosette = state.group.rosette;
    if (show.domain) add(['0 -8 22 16', '<rect x="1" y="-6" width="20" height="12" class="domain"/>'], (penrose && T.turns === 1 && !T.mirrors.length) || (rosette && !state.group.wedge) ? 'Fundamental domain: the whole plane' : rosette ? 'Fundamental domain: a wedge' : 'Fundamental domain');
    if (show.lattice) add(['0 -8 22 16', penrose || rosette || hyp || sph ? '' : '<rect x="1" y="-6" width="20" height="12" class="cell"/>'], hyp || sph ? 'No lattice: the grid of triangles instead' : penrose ? 'No lattice: it never repeats' : rosette ? 'No lattice: it does not repeat' : state.group.frieze ? 'One step of the strip' : 'Cell');
    if (demo) add(['0 -8 22 16', '<line x1="0" y1="0" x2="22" y2="0" class="focus"/>'], 'Acting out');
    if (penrose && T.mono && state.penroseColour === 'cluster') {
      T.mono.labels.forEach((label, k) => add(['-8 -8 16 16', `<rect x="-6" y="-6" width="12" height="12" fill="${penroseFill(T, { group: k })}" stroke="#0b0e14"/>`], `${GREEK[label] || label} cluster`));
    }
    if (penrose && T.p1 && state.penroseColour === 'tile') {
      P1.typeNames.forEach((label, k) => add(['-8 -8 16 16', `<rect x="-6" y="-6" width="12" height="12" fill="${penroseFill(T, { type: k })}" stroke="#0b0e14"/>`], label));
    }
    if (penrose && T.mono && state.monoClusters) add(['0 -8 22 16', '<line x1="0" y1="0" x2="22" y2="0" stroke="#0b0e14" stroke-width="4.5"/><line x1="0" y1="0" x2="22" y2="0" stroke="#fff3b0" stroke-width="2"/>'], `Level ${state.monoLevel} clusters`);
    if (penrose && state.penroseColour === 'corners') {
      for (const type of T.cornerTypes.slice(0, CORNER_COLOURS.length)) add(['-8 -8 16 16', `<circle r="5" fill="${type.colour}" stroke="#0b0e14"/>`], type.name);
    }
    $('legend').replaceChildren(...items);
  }

  function showHint() {
    const sph = state.group.sphere;
    $('hint').textContent = sph && state.tool === 'draw' ? 'Draw on the ball: each stroke is copied by the symmetry (drag off the ball to spin it)'
      : sph && (state.tool === 'pan' || sphUniformNow() || !state.motif) ? 'Drag to spin the ball'
      : sph ? `Drag on the ball to move the ${state.motif === 'tiles' ? 'seeds and reshape the tiles' : 'motif'}; drag off it to spin it`
      : state.tool === 'draw' && !state.group.penrose
      ? (state.group.hyperbolic ? 'Draw in the disc: each stroke is copied into every triangle' : state.group.frieze ? 'Draw inside the strip: each stroke is copied by the symmetry' : state.group.rosette ? 'Draw on the rosette: each stroke is copied round the centre' : 'Draw on the pattern: each stroke is copied by the symmetry')
      : state.group.hyperbolic && (state.tool === 'pan' || (state.motif === 'tiles' && (state.tileShapes === 1 || hypUniformNow())) || (!state.motif && state.tool === 'move')) ? 'Drag to slide the whole disc: a slide of the hyperbolic plane'
      : state.group.hyperbolic && state.motif === 'tiles' ? 'Drag to move the point where the tile pieces meet'
      : escherOn() && state.escherEdit ? 'Drag a white dot to reshape the tile; drag anywhere else to move around'
      : state.group.penrose || state.motif === 'arch' || escherOn() || layoutOn() ? 'Drag to move around the tiling'
        : state.motif === 'tiles' ? 'Drag to move the seeds and reshape the tiles' : 'Drag to move the motif';
    canvas.classList.toggle('drawing', state.tool === 'draw' && !state.group.penrose);
    $('toolMove').setAttribute('aria-pressed', String(state.tool === 'move'));
    $('toolDraw').setAttribute('aria-pressed', String(state.tool === 'draw'));
    $('toolPan').setAttribute('aria-pressed', String(state.tool === 'pan'));
    $('clear').disabled = !state.strokes.length;
  }

  function showControls() {
    syncArch();
    $('angle').value = state.angle;
    $('angleOut').textContent = `${Math.round(state.angle)}°`;
    $('size').value = state.size;
    $('sizeOut').textContent = `${Number(state.size).toFixed(2)}×`;
    $('zoom').value = state.zoom;
    $('zoomOut').textContent = String(state.zoom);
    $('speedOut').textContent = `${Number($('speed').value)}×`;
    $('showLattice').checked = state.show.lattice;
    $('showDomain').checked = state.show.domain;
    $('showCentres').checked = state.show.centres;
    $('showMirrors').checked = state.show.mirrors;
    $('showGlides').checked = state.show.glides;
    $('colour').checked = state.colour;
    // Shapes is pressed while any ready-made shape is showing; its menu names which.
    const shape = !!Motifs.byId[state.motif];
    if (shape && !quiz) lastShape = state.motif; // the quiz's random shapes are not remembered
    for (const button of $('motifs').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.id === 'shapes' ? shape : button.dataset.id === state.motif));
    $('shapeChoice').value = shape ? state.motif : lastShape;
    $('shapeChoice').classList.toggle('idle', !shape);
    const penrose = !!state.group.penrose;
    // Archimedean tilings: only for the groups that have one, and not in the quiz.
    // Shown for every group, so the row keeps its place, but only usable where
    // there is one; hidden in the quiz, where it would narrow down the answer.
    const archList = archListOf(state.group);
    const archButton = $('motifs').querySelector('[data-id=arch]');
    // Archimedean, Layouts and Escher are for the 17 wallpaper groups only:
    // hidden for the other families (they are last in their line, so nothing
    // moves), greyed out with a reason in a wallpaper group without one.
    const flat = flatGroup(state.group);
    archButton.hidden = !!quiz || !flat;
    // A link or picture would give the quiz's answer away.
    $('saveButton').hidden = !!quiz;
    $('linkButton').hidden = !!quiz;
    $('favButton').hidden = !!quiz;
    $('discoverButton').hidden = $('favouritesButton').disabled = !!quiz;
    discovery.changed();
    archButton.disabled = !archList.length;
    archButton.title = archList.length
      ? `${archTitle(state.group)}. Regular polygons, edge to edge, every corner alike`
      : `${theGroup(state.group)} has no Archimedean tiling; they are in ${Archimedean.GROUPS.join(', ')} (Tilings…, above, shows all 11)`;
    const arch = state.motif === 'arch';
    $('archTiling').value = state.arch;
    if (arch) {
      const allowed = archColours(archCell());
      for (const option of $('archColour').options) option.hidden = option.disabled = !allowed.includes(option.value);
      $('archColour').querySelector('[value=checker]').textContent = archCell().sides[0] === 6 ? 'Three colours' : 'Chequerboard';
      $('archColour').value = allowed.includes(state.archColour) ? state.archColour : 'shape';
    }
    for (const el of document.querySelectorAll('.onlyTiles')) el.hidden = penrose || state.motif !== 'tiles';
    // n for the rosettes, but not in the quiz, where it would give the answer away.
    for (const el of document.querySelectorAll('.onlyRosette')) el.hidden = !state.group.rosette || !!quiz;
    $('rosetteN').value = String(state.rosetteN);
    // The triangle and which corner is in the middle, for the hyperbolic patterns.
    const hyp = !!state.group.hyperbolic;
    for (const el of document.querySelectorAll('.onlyHyperbolic')) el.hidden = !hyp || !!quiz;
    if (hyp) {
      const star = state.group.type === 'star';
      for (const option of $('hypTriple').options) option.textContent = `${star ? '*' : ''}${option.value}`;
      $('hypTriple').value = state.hypTriple;
      const orders = [...new Set(state.group.orders)].sort((a, b) => b - a);
      if (!orders.includes(state.hypCentre)) state.hypCentre = orders[0];
      const wanted = orders.join();
      if ($('hypCentre').dataset.orders !== wanted) {
        $('hypCentre').replaceChildren(...orders.map((n) => new Option(`${n}-fold`, String(n))));
        $('hypCentre').dataset.orders = wanted;
      }
      $('hypCentre').value = String(state.hypCentre);
    }
    // n, and the polyhedra, for the patterns on a sphere.
    const sph = !!state.group.sphere;
    for (const el of document.querySelectorAll('.onlySphere')) el.hidden = !sph || !!quiz;
    for (const el of document.querySelectorAll('.onlySphereN')) el.hidden = !sph || !state.group.family || !!quiz;
    $('sphN').value = String(state.sphN);
    // Slide for the disc, Spin for the ball.
    $('toolPan').hidden = !(hyp || sph) || !!quiz;
    $('toolPan').textContent = sph ? 'Spin' : 'Slide';
    $('toolPan').title = sph ? 'Drag to spin the ball (dragging off the ball always spins it)' : 'Drag to slide the whole disc: a slide of the hyperbolic plane, which carries copies from the rim to the middle';
    // Tile edges in the disc stay straight (hyperbolic lines), so no Interlock; nor on the ball.
    $('interlock').disabled = hyp || sph;
    $('interlock').parentElement.title = hyp ? 'Interlock is for the flat patterns: here the tile edges stay on hyperbolic lines' : sph ? 'Interlock is for the flat patterns: on the ball the tile edges stay on great circles' : 'Bend the tile edges in matching pairs, so the tiles lock together';
    for (const el of document.querySelectorAll('.notPenrose')) el.hidden = penrose;
    for (const el of document.querySelectorAll('.onlyPenrose')) el.hidden = !penrose;
    for (const el of document.querySelectorAll('.onlyArch')) el.hidden = penrose || !arch;
    const escher = escherOn();
    for (const el of document.querySelectorAll('.onlyEscher')) el.hidden = !escher;
    for (const el of document.querySelectorAll('.notArch')) if (arch || escher) el.hidden = true;
    // A tile layout: its menus, and Turn turns the whole layout.
    const lay = layoutOn();
    for (const el of document.querySelectorAll('.onlyLayout')) el.hidden = !lay;
    for (const el of document.querySelectorAll('.onlyLayoutRatio')) el.hidden = !lay || Layouts.byId[state.layout].ratios.length < 2;
    const layButton = $('motifs').querySelector('[data-id=lay]');
    const layHere = flat ? Layouts.inGroup(state.group.id) : [];
    layButton.hidden = !!quiz || !flat;
    layButton.disabled = !layHere.length;
    layButton.title = layHere.length
      ? `Tile layouts as tilers lay them: in ${state.group.id}, ${layHere.map((x) => Layouts.byId[x.id].name.toLowerCase()).join(', ')} (Y shows them all)`
      : `${theGroup(state.group)} has no tile layout here; they are in ${[...new Set(Layouts.LAYOUTS.map((l) => Layouts.groupName(l.id, l.ratio)))].sort().join(', ')} (Y shows them all)`;
    // Colour mirror images is for motifs and tiles; these have colourings of their own.
    const ownColours = penrose || arch || escherOn() || lay;
    $('colour').disabled = ownColours;
    $('colour').parentElement.title = ownColours ? 'Colour mirror images is for motifs and tiles: this pattern has colourings of its own (Colour by, or the scheme in Colours)' : 'Mirror images in a second colour (C)';
    if (lay) {
      for (const el of document.querySelectorAll('.notArch')) el.hidden = true;
      const l = Layouts.byId[state.layout];
      const ratio = layoutRatio();
      $('layoutChoice').value = state.layout;
      const wanted = l.ratios.join();
      if ($('layoutRatio').dataset.ratios !== wanted) {
        $('layoutRatio').replaceChildren(...l.ratios.map((n) => new Option(`1:${n}`, String(n))));
        $('layoutRatio').dataset.ratios = wanted;
      }
      $('layoutRatio').value = String(ratio);
      const modes = Layouts.colourings(state.layout, ratio);
      for (const option of $('layoutColour').options) option.hidden = option.disabled = !modes.includes(option.value);
      $('layoutColour').value = layoutMode();
      $('layoutGrout').value = state.layoutGrout;
      $('layoutGroutOut').textContent = state.layoutGrout.toFixed(2);
      $('angle').parentElement.hidden = false;
      $('angle').value = state.layoutTurn;
      $('angleOut').textContent = `${Math.round(state.layoutTurn)}°`;
    }
    const escherButton = $('motifs').querySelector('[data-id=escher]');
    escherButton.hidden = !!quiz || !flat;
    const escherHere = !state.group.penrose && !state.group.frieze && !state.group.rosette && !state.group.hyperbolic && !state.group.sphere && escherFor(state.group);
    escherButton.disabled = !escherHere;
    escherButton.title = escherHere
      ? 'Interlocking creatures and shapes in the style of Escher: one tile, bent and copied by the group. Drag the dots to reshape it'
      : state.group.id === 'p3m1' ? 'p3m1 has no Escher-style tile of its own: a tile cut out by its mirrors has more symmetry (p6m). E shows the others'
        : 'Escher-style tiles are for the 17 wallpaper groups (E shows them all)';
    // Tilings… opens the tilings of this family: hyperbolic, the polyhedra, or the flat ones.
    $('tilingsButton').setAttribute('popovertarget', state.group.hyperbolic ? 'hypPicker' : state.group.sphere ? 'sphPicker' : 'archPicker');
    $('tilingsButton').title = state.group.hyperbolic ? 'Regular and uniform hyperbolic tilings, with a picture of each: pick one to see it in its triangle group (H)'
      : state.group.sphere ? 'The regular and semiregular polyhedra, and some prisms, as tilings of the sphere, with a picture of each: pick one to see it in its kaleidoscope (H)'
        : 'Archimedean tilings, tile layouts and Escher-style tiles, with a picture of each: pick one to see it in its wallpaper group (H)';
    $('tilingsButton').disabled = !!quiz;
    if (escher) {
      $('escherDesign').value = state.escher;
      $('escherEdit').checked = state.escherEdit;
      $('escherReset').disabled = !state.escherShapes;
    }
    const grid = state.penroseKind === 'grid';
    const mono = !!MONOTILES[state.penroseKind];
    const p1 = state.penroseKind === 'p1';
    for (const el of document.querySelectorAll('.onlyDeflate')) el.hidden = !penrose || grid || mono;
    // P1 keeps Start, but has no arcs or bends here.
    for (const el of document.querySelectorAll('.notP1')) if (p1) el.hidden = true;
    for (const el of document.querySelectorAll('.onlyGrid')) el.hidden = !penrose || !grid;
    for (const el of document.querySelectorAll('.onlyGrid5')) el.hidden = !penrose || !grid || state.gridOrder !== 5;
    for (const el of document.querySelectorAll('.onlyMono')) el.hidden = !penrose || !mono;
    for (const el of document.querySelectorAll('.onlyHats')) el.hidden = !penrose || state.penroseKind !== 'hats';
    for (const el of document.querySelectorAll('.onlySpectres')) el.hidden = !penrose || state.penroseKind !== 'spectres';
    $('monoClusters').checked = state.monoClusters;
    $('monoLevel').value = String(state.monoLevel);
    $('hatShape').value = state.hatShape;
    $('hatShapeOut').textContent = hatShapeName(state.hatShape);
    $('spectreCurves').checked = state.spectreCurves;
    $('penroseStart').value = state.penroseStart;
    const [sunText, starText] = state.penroseKind === 'kites' ? ['Sun: 5 kites', 'Star: 5 darts'] : p1 ? ['Pentagon', 'Star'] : ['10 thin rhombs', '5 thick rhombs'];
    $('penroseStart').options[0].textContent = sunText;
    $('penroseStart').options[1].textContent = starText;
    $('penroseStart').parentElement.firstChild.textContent = state.penroseKind === 'kites' || p1 ? 'Centre ' : 'Start ';
    $('gridOrder').value = String(state.gridOrder);
    $('gridPenrose').checked = state.gridPenrose;
    $('penroseColour').querySelector('[value=halves]').disabled = grid || mono || p1;
    if ((grid || mono || p1) && state.penroseColour === 'halves') state.penroseColour = 'tile';
    $('penroseColour').querySelector('[value=cluster]').disabled = !mono;
    if (!mono && state.penroseColour === 'cluster') state.penroseColour = 'tile';
    $('penroseColour').value = state.penroseColour;
    $('penroseArcs').checked = state.penroseArcs;
    $('penroseAmmann').checked = state.penroseAmmann;
    $('penroseAmmann').parentElement.hidden = !penrose || (state.penroseKind !== 'rhombs' && state.penroseKind !== 'kites');
    $('penroseBend').value = state.penroseBend;
    $('penroseBendOut').textContent = state.penroseBend.toFixed(2);
    showShiftSliders();
    // A tiling from Tilings… has its own number of tile shapes (one for each
    // size of polygon), shown in a hidden choice of its own, so that picking
    // any number, even the same one, goes back to tiles cut from the triangle.
    const uniformShowing = hypUniformNow() || sphUniformNow();
    const uniformOption = $('tileShapes').options[0];
    if (uniformShowing) {
      const kinds = new Set(uniformShowing.faces).size;
      uniformOption.textContent = String(kinds);
      $('tileShapes').value = 'u';
      $('tileShapes').parentElement.title = `${uniformShowing.name} has ${kinds} shape${kinds > 1 ? 's' : ''} of tile, one for each size of polygon. Pick a number to go back to ${sph ? 'tiles round seed points' : 'tiles cut from the triangle'}, which you can reshape (T switches to tiles)`;
    } else {
      $('tileShapes').value = String(state.tileShapes);
      $('tileShapes').parentElement.title = 'How many different shapes of tile (T switches to tiles)';
    }
    $('interlock').value = state.interlock;
    $('interlockOut').textContent = state.interlock.toFixed(2);
    const pal = state.palette;
    let note = pal && !archAway()
      ? layoutOn() ? layoutDesignNote(pal) : escherOn() ? `${pal.name} · ${escherNow().d.name}${state.escherShapes ? ' (reshaped)' : ''} · ${pal.colours.length >= escherNow().colouring.colours ? `${escherNow().colouring.colours} colours, so tiles that touch always differ` : `this scheme has ${pal.colours.length} colours and the design needs ${escherNow().colouring.colours}, so some tiles that touch match`} · ${pal.groutWidth > 0.03 ? 'wide' : pal.groutWidth > 0.015 ? 'medium' : 'fine'} grout. Same symmetry; N for another.`
      : `${pal.name} · ${penrose ? penroseDescription() : arch ? `${state.arch} ${Archimedean.byId[state.arch].name}` : (hypUniformNow() || sphUniformNow()) ? `${(hypUniformNow() || sphUniformNow()).name}` : state.motif === 'tiles' ? `${state.tileShapes} tile shape${state.tileShapes > 1 ? 's' : ''}${state.interlock && !state.group.hyperbolic && !state.group.sphere ? ', interlocking' : ''}` : 'motif'} · ${penrose ? PENROSE_COLOUR_TEXT[state.penroseColour] : arch ? ARCH_COLOUR_TEXT[$('archColour').value] : state.group.hyperbolic && state.group.type === 'rot' && state.motif === 'tiles' ? 'a colour for each tile shape, in two shades, so no mirror keeps it' : MODE_TEXT[pal.mode]} · ${pal.groutWidth > 0.03 ? 'wide' : pal.groutWidth > 0.015 ? 'medium' : 'fine'} grout. ${arch && ['direction', 'checker'].includes($('archColour').value) ? 'The tiles have the full symmetry; these colours keep only part of it' : 'Same symmetry'}; N for another.`
      : penrose ? (state.penroseKind === 'grid' ? GRID_NOTE : p1 ? P1.note : mono ? MONOTILES[state.penroseKind].note : PENROSE_NOTE)
        : archAway() ? `Tiles: ${theGroup(state.group)} has no Archimedean tiling. ‹ › go on to the groups that have one (◆ in the menu); click Tiles or a motif to stop that.`
        : state.group.frieze ? (state.motif === 'tiles' ? FRIEZE_TILES_NOTE : FRIEZE_NOTE)
        : state.group.rosette ? (quiz ? '' : state.motif === 'tiles' ? ROSETTE_TILES_NOTE : ROSETTE_NOTE)
        : state.group.hyperbolic ? (state.motif === 'tiles' ? hypTilesNote() : HYP_NOTE)
        : state.group.sphere ? (state.motif === 'tiles' ? sphTilesNote() : SPH_NOTE)
        : arch ? archNote() : layoutOn() ? layoutNote() : escherOn() ? escherNote() : state.motif === 'tiles' ? TILES_NOTE : '';
    if (finishOn() && note) note = finishNote(note, pal);
    // A scheme made up in Discover has an entry of its own while it is showing.
    const ownScheme = $('paletteChoice').querySelector('[value="*"]');
    ownScheme.hidden = !(pal && pal.own);
    ownScheme.textContent = pal && pal.own ? pal.name : '';
    $('paletteChoice').value = !pal ? '' : pal.own ? '*' : pal.name;
    $('finish').value = state.finish;
    $('variation').value = state.variation;
    $('variationOut').textContent = state.variation.toFixed(1);
    $('variation').disabled = !finishOn();
    if ($('noteText').textContent !== note) $('noteText').textContent = note;
    document.body.classList.toggle('has-note', !!note);
    // The ⋯ button only when there is something for it to show.
    const extras = [...document.querySelectorAll('#motifRow .extra')].some((el) => !el.hidden);
    // ⋯ stays in its place: greyed out when there is nothing more for this pattern.
    $('moreButton').disabled = !extras;
    if (!extras && $('motifRow').classList.contains('showMore')) $('moreButton').click();
    $('moreButton').title = !extras ? 'More options: there are none for this pattern' : $('motifRow').classList.contains('showMore') ? 'Fewer options: hide the less used settings' : 'More options: show the less used settings';
    showHint();
    showLegend();
  }

  function refresh() {
    syncArch();
    if (state.group.rosette) state.rosetteN = state.group.n;
    if (state.group.hyperbolic) state.hypTriple = state.group.orders.join('');
    else if (state.tool === 'pan' && !state.group.sphere) state.tool = 'move';
    if (state.group.sphere && state.group.family) state.sphN = state.group.n;
    if (state.hypUniform && !hypUniformNow()) state.hypUniform = null;
    if (state.sphUniform && !sphUniformNow()) state.sphUniform = null;
    showCard();
    showControls();
    showDemoButtons();
    dirty = true;
  }

  function chooseGroup(g) {
    if (quiz) stopQuiz(false);
    // Arriving on a ball, dragging spins it (Move and Draw are next to Spin).
    if (g.sphere && !state.group.sphere && state.tool === 'move') state.tool = 'pan';
    state.group = g;
    state.offset = [0, 0];
    state.hypView = Hyperbolic.IDENTITY;
    demo = null;
    refresh();
  }

  function step(by) {
    const k = slots.indexOf(slotOf(state.group));
    chooseGroup(find(slots[(k + by + slots.length) % slots.length]));
  }

  let lastMotif = 'F'; // to go back to from the tiles
  let menus = null; // the Family and Group menus' entries (src/menus.js)
  let groupMenuFamily; // the family the Group menu lists now
  const lastInFamily = {}; // the Group menu value last shown in each family
  const NEVER_TITLE = 'Tilings that never repeat: Penrose\'s rhombs, kites and darts and pentagons, de Bruijn\'s 7-, 8- and 12-fold grids, and the hat and spectre';
  let lastShape = 'F'; // the ready-made shape that Shapes shows

  // A random design in the current group: new tiles (shapes, layout and
  // bends) and a new colour scheme and grout. The symmetry stays the same.
  // The caption with the finish: its name, and whether Variation keeps the
  // symmetry exact (at 0 every copy is alike; above it, each tile differs a little).
  function finishNote(note, pal) {
    const name = Finishes.caption(state.finish);
    // Materials (stone, wood, cloth, fur…) are each cut from their own piece,
    // so they always vary; the others only with Variation.
    const natural = Finishes.natural && Finishes.natural(state.finish);
    const varies = state.variation > 0 || natural;
    if (pal && / grout\. /.test(note)) {
      // Finishes with no grout (painted, drawn, cut, printed) leave it out of the caption.
      const kind = Finishes.edgeKind(state.finish);
      note = kind === 'grout' || kind === 'stitch' ? note.replace(/ grout\. /, ` grout · ${name} finish. `) : note.replace(/ [a-z]+ grout\. /, ` ${name} finish. `);
      if (varies) note = note.includes('Same symmetry') ? note.replace('Same symmetry', 'Each tile varies a little, so the symmetry is only nearly exact') : note.replace('; N for another.', '; each tile also varies a little; N for another.');
      return note;
    }
    if (natural) {
      const made = ['painted', 'drawn'].includes(Finishes.byId[state.finish]?.group) ? 'is made by hand, with its own strokes' : 'is cut from its own piece, as real ones would be';
      return `${note} Each tile of the ${name} finish ${made}, so the symmetry is only nearly exact.`;
    }
    return varies ? `${note} With Variation, each tile of the ${name} finish differs a little, so the symmetry is only nearly exact; Variation 0 keeps it exact.` : note;
  }

  // New tiles in the current group, at random: how many shapes, where the
  // seeds sit and how far the edges bend.
  function randomTiles() {
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const g = state.group;
    state.motif = 'tiles';
    state.archMode = false;
    // A rosette gets two or three shapes, which make rings, as in a rose window.
    state.tileShapes = g.rosette ? pick([2, 3, 3]) : pick([1, 2, 2, 3, 3]);
    if (g.hyperbolic) {
      // Tiles cut from the triangles, meeting at a random point inside.
      const { tri, home } = hypGeometry();
      for (let k = 0; k < 20; k++) {
        const r = home.r * 0.8 * Math.random(), t = Math.random() * 2 * Math.PI;
        state.offset = [r * Math.cos(t), r * Math.sin(t)];
        if (Hyperbolic.insideTriangle(Hyperbolic.add(tri.incentre, state.offset), tri.A, tri.B, tri.C)) break;
        state.offset = [0, 0];
      }
      return;
    }
    if (!g.sphere) state.interlock = pick([0, 0, 0.25, 0.5, 0.75, 1]);
    state.angle = Math.floor(Math.random() * 360);
    state.size = Number((0.6 + Math.random()).toFixed(2));
    const r = (g.sphere ? sphHome().r : g.home.r) * 0.6 * Math.random(), t = Math.random() * 2 * Math.PI;
    state.offset = [r * Math.cos(t), r * Math.sin(t)];
  }

  function newDesign() {
    if (quiz) return;
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const g = state.group;
    if (g.penrose) {
      // The kind of tiles stays as chosen, so the controls don't move about.
      state.penroseStart = pick(Object.keys(Penrose.STARTS));
      if (MONOTILES[state.penroseKind]) {
        state.penroseColour = pick(['tile', 'direction', 'cluster', 'cluster']);
        state.penroseArcs = false;
        state.penroseBend = 0;
      } else if (state.penroseKind === 'p1') {
        state.penroseColour = pick(['tile', 'tile', 'direction']);
        state.penroseArcs = false;
        state.penroseBend = 0;
      } else if (state.penroseKind === 'grid') {
        state.gridOrder = pick([5, 5, 7, 8, 12]);
        const m = Multigrid.ORDERS[state.gridOrder].families;
        state.gridShifts[state.gridOrder] = Math.random() < 0.5
          ? Array(m).fill(GRID_SYMMETRIC[state.gridOrder])
          : Array.from({ length: m }, () => Number(Math.random().toFixed(2)));
        state.penroseColour = pick(['tile', 'tile', 'direction']);
        state.penroseArcs = false;
        state.penroseBend = 0;
      } else {
        state.penroseColour = pick(['tile', 'tile', 'direction', 'halves']);
        state.penroseArcs = Math.random() < 0.35;
        state.penroseBend = pick([0, 0, 0.5, 1]);
      }
    }
    else if (g.hyperbolic && hypUniformNow()) {
      // A uniform tiling stays as chosen; its colours and grout change.
    } else if (g.hyperbolic) randomTiles(); else if (g.sphere && sphUniformNow()) {
      // A polyhedron stays as chosen; its colours and grout change.
    } else if (g.sphere) randomTiles();
    else if (escherOn()) {
      // The Escher design stays as it is; its colours and grout change.
    } else if (state.motif === 'arch') {
      // The tiling stays as chosen; colours, their layout and grout change.
      const modes = archColours(archCell());
      state.archColour = pick([...modes, ...modes.filter((m) => m !== 'shape')]);
    } else if (layoutOn()) {
      // The layout stays as chosen; colours, how they go, and grout change.
      const modes = Layouts.colourings(state.layout, layoutRatio());
      state.layoutColour = pick([...modes, ...modes.filter((m) => m !== 'shape')]);
      state.layoutGrout = pick([0.02, 0.04, 0.06, 0.1]);
    } else if (!g.rosette && !g.frieze && Math.random() < 0.2 && Layouts.inGroup(g.id).length) {
      // Sometimes a real tile layout in this group.
      const r = pick(Layouts.inGroup(g.id));
      state.layout = r.id;
      state.layoutRatio = r.n;
      state.motif = 'lay';
      state.archMode = false;
      state.offset = [0, 0];
      const modes = Layouts.colourings(r.id, r.n);
      state.layoutColour = pick([...modes, ...modes.filter((m) => m !== 'shape')]);
      state.layoutGrout = pick([0.02, 0.04, 0.06, 0.1]);
    } else randomTiles();
    // An Escher design needs enough colours for touching tiles to differ.
    const fewest = escherOn() ? Isohedral.colouring(escherNow().proto).colours : 0;
    const base = pick(PALETTES.filter((p) => p.colours.length >= fewest));
    // A rosette has no cells for a chequerboard, and colouring its copies in
    // turn would break its turns, so it is coloured by shape (and for Dn
    // sometimes by mirror image).
    const modes = g.penrose ? ['shape'] : g.sphere ? (g.chiral || sphUniformNow() ? ['shape'] : ['shape', 'shape', 'mirror']) : g.hyperbolic ? (g.type === 'star' && !hypUniformNow() ? ['shape', 'shape', 'mirror'] : ['shape']) : g.rosette ? (g.type === 'd' ? ['shape', 'shape', 'mirror'] : ['shape'])
      : state.tileShapes === 1 ? ['mirror', 'copy', 'checker'] : ['shape', 'shape', 'mirror', 'copy', 'checker'];
    state.palette = {
      ...base,
      mode: pick(modes),
      shift: Math.floor(Math.random() * base.colours.length),
      groutWidth: pick([0.01, 0.02, 0.035]),
    };
    Object.assign(state, (({ finish, variation }) => ({ finish, variation }))(Finishes.random()));
    state.show.lattice = false; // the cell outline spoils the look
    demo = null;
    refresh();
  }
  function toggleTiles() {
    state.archMode = false;
    state.hypUniform = null;
    state.sphUniform = null;
    if (state.motif === 'tiles') state.motif = lastMotif;
    else {
      lastMotif = state.motif;
      state.motif = 'tiles';
    }
    if (['arch', 'escher', 'lay'].includes(state.motif) || ['arch', 'escher', 'lay'].includes(lastMotif)) {
      if (state.motif === 'escher') { state.group = byId[Isohedral.byId[escherDesign().type].group]; }
      state.offset = [0, 0]; demo = null; refresh(); return;
    }
    showControls();
    dirty = true;
  }

  // Full screen: the browser's own where it allows it, otherwise the pattern
  // simply covers the page. Either way Escape comes back.
  let full = false;
  function setFullScreen(on) {
    if (on === full) return;
    full = on;
    document.body.classList.toggle('full-screen', on);
    $('exitFull').hidden = !on;
    if (on) {
      for (const id of ['picker', 'archPicker', 'layoutPicker', 'escherPicker', 'hypPicker', 'sphPicker', 'favourites', 'help']) if ($(id).matches(':popover-open')) $(id).hidePopover();
      const stage = $('stage');
      if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
      canvas.focus();
    } else {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      $('fullButton').focus();
    }
    dirty = true;
  }

  // ---- The quiz -------------------------------------------------------------

  let saved = null; // what to put back after the quiz

  function startQuiz() {
    if (!quiz) saved = { group: state.group, motif: state.motif, archMode: state.archMode, angle: state.angle, show: { ...state.show }, offset: state.offset, size: state.size, tileShapes: state.tileShapes, colour: state.colour, palette: state.palette };
    stopDemo();
    const previous = quiz ? quiz.group : null;
    // With both, a wallpaper round or a frieze round is equally likely, so
    // the 7 friezes are not swamped by the 17.
    const set = quizSet === 'both' ? (Math.random() < 0.5 ? 'wallpaper' : 'frieze') : quizSet;
    const choices = Identify.quizPool(set).filter((g) => g !== previous);
    const group = choices[Math.floor(Math.random() * choices.length)];
    const chart = Identify.chartOf(group);
    state.group = group;
    const motifs = [...Motifs.MOTIFS.map((m) => m.id), 'tiles'];
    state.motif = motifs[Math.floor(Math.random() * motifs.length)];
    state.tileShapes = 1 + Math.floor(Math.random() * 3);
    state.angle = Math.floor(Math.random() * 360);
    state.offset = [0, 0];
    state.size = 1;
    // A frieze stays level, but may be upside down (the motif is at a random
    // angle as well) and is slid along by up to one step.
    state.turn = chart === 'frieze' ? (Math.random() < 0.5 ? 0 : Math.PI) : Math.random() * 2 * Math.PI;
    state.show = { lattice: false, domain: false, centres: false, mirrors: false, glides: false };
    // Mirror images in their own colour would give away whether there are
    // mirrors or glides, so each round starts in the plain colours, all alike.
    state.colour = false;
    state.palette = null;
    quiz = { group, chart, node: 'start', answers: [], done: false, shift: Math.random() * Math.hypot(...group.a) };
    $('card').hidden = true;
    $('quiz').hidden = false;
    $('actGroup').hidden = true;
    for (const id of ['family', 'group', 'prev', 'next']) $(id).disabled = true;
    $('quizButton').textContent = 'Back to exploring';
    showQuiz();
    showControls();
    showCard();
    dirty = true;
  }

  function stopQuiz(keepGroup) {
    if (!quiz) return;
    const group = quiz.group;
    quiz = null;
    Object.assign(state, saved);
    state.show = { ...saved.show };
    state.turn = 0;
    if (keepGroup) { state.group = group; state.offset = [0, 0]; state.archMode = false; }
    if ((state.group.frieze || state.group.rosette || state.group.hyperbolic || state.group.sphere) && state.motif === 'arch') state.motif = 'tiles';
    $('card').hidden = false;
    $('quiz').hidden = true;
    $('actGroup').hidden = false;
    for (const id of ['family', 'group', 'prev', 'next']) $(id).disabled = false;
    $('quizButton').textContent = 'Identify a pattern';
    refresh();
  }

  function answerQuiz(choice) {
    quiz.answers.push(choice);
    const next = Identify.nextStep(quiz.chart, quiz.node, choice);
    if (Identify.isGroup(next, quiz.chart)) finishQuiz(next);
    else {
      quiz.node = next;
      showQuiz();
    }
  }

  function finishQuiz(guess) {
    quiz.done = true;
    quiz.guess = guess;
    score[quiz.chart].tried++;
    if (guess === quiz.group.id) score[quiz.chart].right++;
    state.show = { ...state.show, centres: true, mirrors: true, glides: true };
    showQuiz();
    showControls();
    dirty = true;
  }

  function showQuiz() {
    const nodes = Identify.CHARTS[quiz.chart];
    const node = nodes[quiz.node];
    $('quizTitle').textContent = quiz.chart === 'frieze' ? 'Which frieze is this?' : quiz.chart === 'rosette' ? 'Which rosette is this?' : 'Which group is this?';
    for (const button of $('quizSet').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.set === quizSet));
    const tally = [['wallpaper', 'Wallpaper groups'], ['frieze', 'Friezes'], ['rosette', 'Rosettes']]
      .filter(([k]) => score[k].tried).map(([k, name]) => `${name}: ${score[k].right} of ${score[k].tried} right`);
    $('quizScore').textContent = tally.length ? tally.join(' · ') : 'Answer the questions, or guess with All groups.';
    // The answers given so far, in the order asked.
    const asked = [];
    let id = 'start';
    for (const choice of quiz.answers) {
      const n = nodes[id];
      const li = document.createElement('li');
      li.innerHTML = `${n.question} <span class="answer">${n.options[choice].label}</span>`;
      asked.push(li);
      id = n.options[choice].next;
    }
    $('quizSteps').replaceChildren(...asked);
    $('quizAsk').hidden = quiz.done;
    $('quizResult').hidden = !quiz.done;
    if (!quiz.done) {
      $('quizQuestion').textContent = node.question;
      $('quizHelp').textContent = node.help;
      $('quizOptions').replaceChildren(...node.options.map((option, k) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = option.label;
        button.addEventListener('click', () => answerQuiz(k));
        return button;
      }));
      const names = { centres: 'rotation centres', mirrors: 'mirrors', glides: 'glides' };
      $('quizHint').textContent = state.show[node.show] ? `Hide the ${names[node.show]}` : `Hint: show the ${names[node.show]}`;
      $('quizHint').onclick = () => {
        state.show[node.show] = !state.show[node.show];
        showControls();
        showQuiz();
        dirty = true;
      };
      return;
    }
    const right = quiz.guess === quiz.group.id;
    const verdict = $('quizVerdict');
    verdict.className = `note ${right ? 'right' : 'wrong'}`;
    const name = (g) => (g.frieze ? `the frieze ${g.label} (${g.nickname})` : g.rosette ? `the rosette ${g.label}` : g.id);
    const guessed = find(quiz.guess);
    verdict.textContent = right ? `Right: it is ${name(quiz.group)}.` : `It is ${name(quiz.group)}, not ${guessed.penrose ? 'the Penrose tiling: this pattern repeats' : name(guessed)}.`;
    const answered = quiz.answers.length ? quiz.answers : null;
    const items = routeItems(featuresOf(quiz.group), answered, quiz.chart);
    if (!right && answered) {
      const first = items.findIndex((li) => li.querySelector('.wrong'));
      if (first >= 0) items[first].append(' ← the answers part here');
    }
    $('quizTruth').replaceChildren(...items);
    $('quizSteps').replaceChildren();
    $('quizNext').focus();
  }

  // ---- Input ----------------------------------------------------------------

  let grip = null;
  let downAt = [0, 0], moved = false; // where a press began, and whether it has become a drag
  // Drawn points are kept to ten-thousandths, as a link writes them, so a link
  // draws them exactly the same.
  const strokePoint = (p) => p.map((x) => Math.round(x * 10000) / 10000);
  canvas.addEventListener('pointerdown', (e) => {
    downAt = [e.offsetX, e.offsetY];
    moved = false;
    discovery.press();
    canvas.focus();
    canvas.setPointerCapture(e.pointerId);
    const view = makeView();
    const p = view.toPlane([e.offsetX, e.offsetY]);
    if (state.group.sphere) {
      // Spin turns the ball, as does dragging off it or with nothing to move;
      // otherwise the motif, seeds and strokes are kept in the plane touching
      // the ball at its home point.
      const onBall = Math.hypot(p[0], p[1]) < 1;
      if (state.tool === 'pan' || !onBall || (state.tool === 'move' && (sphUniformNow() || !state.motif))) {
        grip = { spin: true, last: sphFromPlane(p), view };
      } else {
        const q = Sphere.fromSphere(sphHome(), sphPointAt(p));
        if (state.tool === 'draw') {
          state.strokes.push([strokePoint(q)]);
          grip = { sphere: true, drawing: true, last: [e.offsetX, e.offsetY], view };
          showHint();
        } else grip = { sphere: true, start: q, offset: state.offset, view };
      }
      if (demo) stopDemo();
      dirty = true;
      return;
    }
    const hyp = state.group.hyperbolic;
    // Dragging slides the disc with Slide, and also when there is nothing else to move.
    if (hyp && (state.tool === 'pan' || (state.tool === 'move' && (!state.motif || hypUniformNow() || (state.motif === 'tiles' && state.tileShapes === 1))))) {
      grip = { pan: true, last: p, view };
      if (demo) stopDemo();
      return;
    }
    // In the disc, strokes and the motif are kept where they are before the disc was slid.
    const base = hyp ? Hyperbolic.apply(Hyperbolic.inverse(state.hypView), p) : p;
    if (hyp && Hyperbolic.abs(p) >= 1) return;
    if (escherOn() && state.escherEdit && state.tool !== 'draw') {
      const [sx, sy] = [e.offsetX, e.offsetY];
      let best = null, bestD = e.pointerType === 'touch' ? 22 : 12;
      for (const h of escherHandles()) {
        const [x, y] = apply(view.toScreen, h.at);
        const d = Math.hypot(x - sx, y - sy);
        if (d < bestD) { best = h; bestD = d; }
      }
      if (best) {
        grip = { handle: best, view };
        if (demo) stopDemo();
        return;
      }
    }
    if (state.tool === 'draw' && !state.group.penrose) {
      state.strokes.push([strokePoint(base)]);
      grip = { drawing: true, last: [e.offsetX, e.offsetY] };
      showHint();
    } else grip = { start: base, offset: state.offset };
    grip.view = view;
    if (demo) stopDemo();
    dirty = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!grip) return;
    if (Math.hypot(e.offsetX - downAt[0], e.offsetY - downAt[1]) > 6) moved = true;
    let p = grip.view.toPlane([e.offsetX, e.offsetY]);
    if (grip.spin) {
      // The turn carrying the point under the pointer to where it now is.
      const b = sphFromPlane(p);
      state.sphView = Sphere.orthonormal(Sphere.mul(Sphere.turnOnto(grip.last, b), state.sphView));
      grip.last = b;
      dirty = true;
      return;
    }
    if (grip.sphere) {
      const v = sphPointAt(p);
      if (!v) return;
      const q = Sphere.fromSphere(sphHome(), v);
      if (grip.drawing) {
        if (Math.hypot(e.offsetX - grip.last[0], e.offsetY - grip.last[1]) < 3) return;
        grip.last = [e.offsetX, e.offsetY];
        state.strokes.at(-1).push(strokePoint(q));
      } else state.offset = [grip.offset[0] + q[0] - grip.start[0], grip.offset[1] + q[1] - grip.start[1]];
      dirty = true;
      return;
    }
    if (grip.pan) {
      // A slide of the hyperbolic plane carrying the last point to this one;
      // then the starting triangle is swapped for the one nearest the
      // middle, which draws the same pattern.
      if (Hyperbolic.abs(p) > 0.985 || Hyperbolic.abs(grip.last) > 0.985) { grip.last = p; return; }
      state.hypView = Hyperbolic.compose(Hyperbolic.slideFromTo(grip.last, p), state.hypView);
      state.hypView = Hyperbolic.recentreOn(state.hypView, hypGeometry().tri);
      grip.last = p;
      dirty = true;
      return;
    }
    if (state.group.hyperbolic) {
      if (Hyperbolic.abs(p) >= 0.999) return;
      p = Hyperbolic.apply(Hyperbolic.inverse(state.hypView), p);
    }
    if (grip.handle) {
      const h = grip.handle;
      const shapes = escherCopy();
      const q = escherLocal(h.edge, h.onto, p);
      const list = shapes[h.edge] || (shapes[h.edge] = []);
      if (h.k < 0) { list.push(q); h.k = list.length - 1; h.spare = false; } else list[h.k] = q;
      escherTry(shapes);
      return;
    }
    if (grip.drawing) {
      if (Math.hypot(e.offsetX - grip.last[0], e.offsetY - grip.last[1]) < 3) return;
      grip.last = [e.offsetX, e.offsetY];
      state.strokes.at(-1).push(strokePoint(p));
    } else state.offset = [grip.offset[0] + p[0] - grip.start[0], grip.offset[1] + p[1] - grip.start[1]];
    dirty = true;
  });
  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, () => {
      if (grip && grip.handle) showControls();
      const dragged = !!grip;
      grip = null;
      if (dragged) discovery.dragged(moved);
      shapeKey = ''; // the last stroke may have changed without its length changing
      dirty = true;
    });
  }

  // Double-click on the Escher tile: on a dot removes it, on an edge adds one.
  canvas.addEventListener('dblclick', (e) => {
    if (!escherOn() || !state.escherEdit || quiz) return;
    const view = makeView();
    const at = [e.offsetX, e.offsetY];
    const near = (q) => { const [x, y] = apply(view.toScreen, q); return Math.hypot(x - at[0], y - at[1]); };
    const hit = escherHandles().find((h) => near(h.at) < 12);
    const shapes = escherCopy();
    if (hit) {
      if (hit.spare) return;
      shapes[hit.edge].splice(hit.k, 1);
      if (!shapes[hit.edge].length) delete shapes[hit.edge];
      escherTry(shapes);
      showControls();
      return;
    }
    const en = escherNow();
    const { curves } = Isohedral.outline(en.proto, en.shapes);
    let best = null, bestD = 10;
    en.proto.edges.forEach((edge, i) => {
      const master = en.proto.edges[edge.master];
      if (master.role === 'I') return;
      for (const q of curves[i]) { const d = near(q); if (d < bestD) { bestD = d; best = edge; } }
    });
    if (!best) return;
    const p = view.toPlane(at);
    const q = escherLocal(best.master, best.toThis, p);
    const list = shapes[best.master] || (shapes[best.master] = []);
    const k = list.findIndex((r) => r[0] > q[0]);
    list.splice(k < 0 ? list.length : k, 0, q);
    escherTry(shapes);
    showControls();
  });

  canvas.addEventListener('keydown', (e) => {
    if (discovery.on()) return;
    let nudge = (e.shiftKey ? 0.05 : 0.01) * state.zoom;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (move) {
      e.preventDefault();
      e.stopPropagation();
      // Arrow keys move the motif across the screen, whichever way the view is turned.
      const c = Math.cos(-viewTurn()), s = Math.sin(-viewTurn());
      if (state.group.hyperbolic) nudge *= 0.1;
      if (state.group.sphere) nudge *= 0.25;
      state.offset = [state.offset[0] + nudge * (c * move[0] - s * move[1]), state.offset[1] + nudge * (s * move[0] + c * move[1])];
      dirty = true;
    } else if (e.key === ',' || e.key === '<' || e.key === '.' || e.key === '>') {
      e.stopPropagation();
      const by = (e.key === ',' || e.key === '<') ? -5 : 5;
      if (layoutOn()) state.layoutTurn = (state.layoutTurn + by + 360) % 360;
      else state.angle = (state.angle + by + 360) % 360;
      showControls();
      dirty = true;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target;
    const typing = target.closest && target.closest('input[type=range], select, textarea');
    if (e.key === 'Escape' && full) { setFullScreen(false); return; }
    if (discovery.key(e)) return; // while discovering, most keys go through the choices
    if (e.key === 'Escape' && quiz) { stopQuiz(false); return; }
    if (e.key === 'Enter' && !(target.closest && target.closest('button, select, input, a, textarea'))) {
      e.preventDefault();
      setFullScreen(!full);
      return;
    }
    if (e.code === 'Space') {
      if (target.closest && target.closest('button, select, input')) return;
      e.preventDefault();
      if (!quiz) setPlaying(!(demo && demo.playing));
      return;
    }
    if (typing) return;
    const toggles = { l: 'lattice', f: 'domain', r: 'centres', m: 'mirrors', g: 'glides' };
    const key = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (quiz && !quiz.done) return;
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    } else if (toggles[key]) {
      state.show[toggles[key]] = !state.show[toggles[key]];
      showControls();
      if (quiz && !quiz.done) showQuiz();
      dirty = true;
    } else if (key === 'i') {
      setNoteShown(!$('showNote').checked);
    } else if (key === 'c') {
      state.colour = !state.colour;
      showControls();
      dirty = true;
    } else if (key === 'd') {
      state.tool = state.tool === 'draw' ? 'move' : 'draw';
      showHint();
    } else if (key === 't') {
      toggleTiles();
    } else if (key === 'n') {
      newDesign();
    } else if (key === 'p') {
      if (!quiz) discovery.start();
    } else if (key === 'v') {
      discovery.toggleFavourite();
    } else if (key === 'b') {
      if (!quiz) $('favourites').togglePopover();
    } else if (key === 'a') {
      $('picker').togglePopover();
    } else if (key === 'y') {
      if (!quiz) $('layoutPicker').togglePopover();
    } else if (key === 'h') {
      // The hyperbolic tilings while a hyperbolic pattern is showing.
      $(state.group.hyperbolic ? 'hypPicker' : state.group.sphere ? 'sphPicker' : 'archPicker').togglePopover();
    } else if (key === 'e') {
      if (!quiz) $('escherPicker').togglePopover();
    } else if ((e.key === '[' || e.key === ']') && state.group.rosette && !quiz) {
      setRosetteN(state.rosetteN + (e.key === '[' ? -1 : 1));
    } else if ((e.key === '[' || e.key === ']') && state.group.sphere && state.group.family && !quiz) {
      setSphN(state.sphN + (e.key === '[' ? -1 : 1));
    } else if ((e.key === '[' || e.key === ']') && state.group.hyperbolic && !quiz) {
      const all = Hyperbolic.TRIPLES.map((t) => t.join(''));
      setHypTriple(all[(all.indexOf(state.hypTriple) + (e.key === '[' ? -1 : 1) + all.length) % all.length]);
    } else if (key === 'q') {
      if (quiz) stopQuiz(false); else startQuiz();
    } else if (e.key === '-' || e.key === '_' || e.key === '=' || e.key === '+') {
      const out = e.key === '-' || e.key === '_';
      state.zoom = clamp(state.zoom + (out ? 0.5 : -0.5), ZOOM_CLOSEST, ZOOM_FARTHEST);
      showControls();
      dirty = true;
    } else if (e.key === 'Backspace' && state.strokes.length) {
      e.preventDefault();
      state.strokes.pop();
      showHint();
      dirty = true;
    } else if (e.key === '?' || e.key === '/') {
      $('help').togglePopover();
    }
  });

  // The Group menu lists one family at a time; choosing a family goes to the
  // group last shown in it (its first group the first time).
  function fillGroupMenu(family) {
    if (groupMenuFamily === family) return;
    groupMenuFamily = family;
    const unknown = new Option('?', '');
    unknown.hidden = true;
    const f = menus.find((x) => x.id === family);
    $('group').replaceChildren(unknown, ...(f ? f.sections : []).flatMap((s) => {
      const options = s.entries.map((e) => { const o = new Option(e.text, e.value); o.title = e.title; return o; });
      if (!s.label) return options;
      const og = document.createElement('optgroup');
      og.label = s.label;
      og.append(...options);
      return [og];
    }));
  }
  function showGroupMenus(g) {
    if (quiz) {
      // The family would narrow the answer down (a frieze or not), so both show ?.
      $('family').value = '';
      fillGroupMenu(null);
      $('group').value = '';
      return;
    }
    const value = Menus.valueOf(slotOf(g), state.penroseKind);
    const family = Menus.familyOf(value);
    lastInFamily[family] = value;
    fillGroupMenu(family);
    $('family').value = family;
    $('group').value = value;
  }
  function chooseMenuValue(value) {
    const { slot, kind } = Menus.parse(value);
    if (kind) state.penroseKind = kind;
    chooseGroup(find(slot));
  }
  $('group').addEventListener('change', () => chooseMenuValue($('group').value));
  $('family').addEventListener('change', () => {
    const family = $('family').value;
    chooseMenuValue(lastInFamily[family] || Menus.entriesOf(menus, family)[0].value);
  });
  // A new n keeps the kind of rosette (Cn or Dn).
  function setRosetteN(n) {
    state.rosetteN = Math.max(1, Math.min(Groups.ROSETTE_MAX, n));
    if (state.group.rosette && state.group.n !== state.rosetteN) chooseGroup(Groups.rosette(state.group.type, state.rosetteN));
    else showControls();
  }
  $('rosetteN').replaceChildren(...Groups.rosettes.filter((g) => g.type === 'c').map((g) => new Option(String(g.n), String(g.n))));
  $('rosetteN').addEventListener('change', () => setRosetteN(Number($('rosetteN').value)));
  // A new triangle keeps the kind (*pqr or pqr), and the corner in the middle if it can.
  function setHypTriple(digits) {
    state.hypTriple = digits;
    if (state.group.hyperbolic) {
      const g = Hyperbolic.group(state.group.type, digits);
      if (!g.orders.includes(state.hypCentre)) state.hypCentre = Math.max(...g.orders);
      chooseGroup(g);
    }
  }
  // A new n keeps the kind of sphere family.
  function setSphN(n) {
    state.sphN = Math.max(Sphere.N_MIN, Math.min(Sphere.N_MAX, n));
    if (state.group.sphere && state.group.family && state.group.n !== state.sphN) chooseGroup(Sphere.group(state.group.kind, state.sphN));
    else showControls();
  }
  $('sphN').replaceChildren(...Array.from({ length: Sphere.N_MAX - Sphere.N_MIN + 1 }, (_, k) => new Option(String(k + Sphere.N_MIN), String(k + Sphere.N_MIN))));
  $('sphN').addEventListener('change', () => setSphN(Number($('sphN').value)));
  $('hypTriple').replaceChildren(...Hyperbolic.TRIPLES.map((t) => new Option(t.join(''), t.join(''))));
  $('hypTriple').addEventListener('change', () => setHypTriple($('hypTriple').value));
  $('hypCentre').addEventListener('change', () => {
    state.hypCentre = Number($('hypCentre').value);
    state.offset = [0, 0];
    state.hypView = Hyperbolic.IDENTITY;
    stopDemo();
    refresh();
  });
  $('toolPan').addEventListener('click', () => { state.tool = 'pan'; showHint(); });
  $('penroseStart').addEventListener('change', () => { state.penroseStart = $('penroseStart').value; refresh(); });
  $('gridOrder').addEventListener('change', () => { state.gridOrder = Number($('gridOrder').value); stopDemo(); refresh(); });
  $('gridPenrose').addEventListener('input', () => { state.gridPenrose = $('gridPenrose').checked; refresh(); });
  $('gridSymmetric').addEventListener('click', () => {
    state.gridShifts[state.gridOrder] = state.gridShifts[state.gridOrder].map(() => GRID_SYMMETRIC[state.gridOrder]);
    stopDemo();
    refresh();
  });
  $('gridRandom').addEventListener('click', () => {
    state.gridShifts[state.gridOrder] = state.gridShifts[state.gridOrder].map(() => Number(Math.random().toFixed(2)));
    stopDemo();
    refresh();
  });
  $('penroseColour').addEventListener('change', () => { state.penroseColour = $('penroseColour').value; showControls(); dirty = true; });
  $('penroseArcs').addEventListener('input', () => { state.penroseArcs = $('penroseArcs').checked; dirty = true; });
  $('penroseAmmann').addEventListener('input', () => { state.penroseAmmann = $('penroseAmmann').checked; showControls(); dirty = true; });
  $('monoClusters').addEventListener('input', () => { state.monoClusters = $('monoClusters').checked; showControls(); dirty = true; });
  $('monoLevel').addEventListener('change', () => { state.monoLevel = Number($('monoLevel').value); showControls(); dirty = true; });
  $('hatShape').addEventListener('input', () => {
    // Snap to the four named shapes when close.
    let theta = Number($('hatShape').value);
    for (const [t] of HAT_SHAPES) if (Math.abs(theta - t) <= 2) theta = t;
    state.hatShape = theta;
    refresh();
  });
  $('spectreCurves').addEventListener('input', () => { state.spectreCurves = $('spectreCurves').checked; refresh(); });
  $('penroseBend').addEventListener('input', () => { state.penroseBend = Number($('penroseBend').value); showControls(); dirty = true; });
  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));
  $('quizButton').addEventListener('click', () => (quiz ? stopQuiz(false) : startQuiz()));
  $('quizNext').addEventListener('click', startQuiz);
  // Choosing what the quiz covers starts a new round straight away; a round
  // left unanswered is not scored.
  for (const button of $('quizSet').querySelectorAll('button')) {
    button.addEventListener('click', () => {
      quizSet = button.dataset.set;
      startQuiz();
    });
  }
  $('quizExplore').addEventListener('click', () => stopQuiz(true));

  // Choosing a motif: a ready-made shape's id, 'tiles', 'arch' or '' for none.
  function chooseMotif(id) {
    if (id === 'lay') {
      // A layout in this group (the button is greyed out where there is none).
      const here = Layouts.inGroup(state.group.id);
      if (here.length) chooseLayout(here[0].id, here[0].n);
      return;
    }
    if (id === 'escher') {
      if (state.motif !== 'escher') lastMotif = 'escher';
      // A design in this group (the button is greyed out where there is none).
      const here = escherFor(state.group);
      if (here) chooseEscher(here, true);
      return;
    }
    state.hypUniform = null;
    state.sphUniform = null;
    if (id !== 'tiles') lastMotif = id;
    if (id === 'arch' || state.motif === 'arch' || state.motif === 'escher' || state.motif === 'lay') state.offset = [0, 0];
    state.motif = id;
    state.archMode = id === 'arch';
    if (!id && !state.strokes.length) state.tool = 'draw';
    if (id === 'arch' || state.group.key) { demo = null; refresh(); return; }
    showControls();
    dirty = true;
  }
  // The four ready-made shapes share one button, Shapes, with a menu beside it
  // that is always there (so the buttons after it never move); picking from the
  // menu shows that shape.
  const shapeChoice = document.createElement('select');
  shapeChoice.id = 'shapeChoice';
  shapeChoice.setAttribute('aria-label', 'Which shape');
  shapeChoice.title = 'Which ready-made shape: none of them has any symmetry of its own';
  shapeChoice.replaceChildren(...Motifs.MOTIFS.map((m) => new Option(m.name, m.id)));
  shapeChoice.addEventListener('change', () => { lastShape = shapeChoice.value; chooseMotif(shapeChoice.value); });
  $('motifs').replaceChildren(...[{ id: 'shapes', name: 'Shapes' }, { id: 'tiles', name: 'Tiles' }, { id: '', name: 'None' }, { id: 'arch', name: 'Archimedean' }, { id: 'lay', name: 'Layout' }, { id: 'escher', name: 'Escher' }].flatMap((m) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = m.name;
    button.dataset.id = m.id;
    if (!m.id) button.title = 'No ready-made motif: draw your own';
    if (m.id === 'tiles') button.title = 'Tiles that cover the whole plane, in one to three shapes (T)';
    if (m.id === 'shapes') button.title = 'A ready-made shape, copied by the symmetry: pick which in the menu beside it';
    if (m.id === 'escher') button.title = 'Interlocking creatures and shapes in the style of Escher: one tile, bent and copied by the group. Drag the dots to reshape it';
    button.addEventListener('click', () => chooseMotif(m.id === 'shapes' ? lastShape : m.id));
    return m.id === 'shapes' ? [button, shapeChoice] : [button];
  }));
  $('toolMove').addEventListener('click', () => { state.tool = 'move'; showHint(); });
  $('toolDraw').addEventListener('click', () => { state.tool = 'draw'; showHint(); });
  $('clear').addEventListener('click', () => {
    state.strokes = [];
    showHint();
    dirty = true;
  });
  $('reset').addEventListener('click', () => {
    state.offset = [0, 0];
    state.hypView = Hyperbolic.IDENTITY;
    state.angle = 20;
    state.size = 1;
    showControls();
    dirty = true;
  });
  $('angle').addEventListener('input', () => {
    if (layoutOn()) state.layoutTurn = Number($('angle').value); else state.angle = Number($('angle').value);
    showControls();
    dirty = true;
  });
  $('layoutChoice').replaceChildren(...LAYOUT_FAMILIES.flatMap(([, ids]) => ids).map((id) => new Option(`${Layouts.byId[id].name}, ${Layouts.groupName(id, Layouts.byId[id].ratio)}`, id)));
  $('layoutChoice').addEventListener('change', () => chooseLayout($('layoutChoice').value));
  $('layoutRatio').addEventListener('change', () => setLayoutRatio(Number($('layoutRatio').value)));
  $('layoutColour').addEventListener('change', () => { state.layoutColour = $('layoutColour').value; showControls(); dirty = true; });
  $('layoutGrout').addEventListener('input', () => { state.layoutGrout = Number($('layoutGrout').value); showControls(); dirty = true; });
  $('size').addEventListener('input', () => { state.size = Number($('size').value); showControls(); dirty = true; });
  $('archTiling').addEventListener('change', () => chooseArch($('archTiling').value));
  $('archColour').addEventListener('change', () => { state.archColour = $('archColour').value; showControls(); dirty = true; });
  {
    const ready = document.createElement('optgroup');
    ready.label = 'Ready-made';
    ready.append(...Escher.PRESETS.map((d) => new Option(`${d.name}, ${Isohedral.byId[d.type].group}`, d.id)));
    const lists = groups.filter((g) => Isohedral.TYPES.some((t) => t.group === g.id)).map((g) => {
      const og = document.createElement('optgroup');
      og.label = `Tiling types in ${g.id}`;
      og.append(...Isohedral.TYPES.filter((t) => t.group === g.id).map((t) => new Option(`IH ${t.ih}, ${g.id}`, t.id)));
      return og;
    });
    $('escherDesign').replaceChildren(ready, ...lists);
  }
  $('escherPicker').addEventListener('beforetoggle', (e) => { if (e.newState === 'open') buildEscherTypes(); });
  $('escherDesign').addEventListener('change', () => chooseEscher($('escherDesign').value));
  $('escherEdit').addEventListener('input', () => { state.escherEdit = $('escherEdit').checked; showControls(); showHint(); dirty = true; });
  $('escherReset').addEventListener('click', () => { state.escherShapes = null; showControls(); dirty = true; });
  $('zoom').addEventListener('input', () => { state.zoom = Number($('zoom').value); showControls(); dirty = true; });
  $('speed').addEventListener('input', showControls);
  const boxes = { showLattice: 'lattice', showDomain: 'domain', showCentres: 'centres', showMirrors: 'mirrors', showGlides: 'glides' };
  for (const [id, key] of Object.entries(boxes)) {
    $(id).addEventListener('input', () => {
      state.show[key] = $(id).checked;
      showLegend();
      if (quiz && !quiz.done) showQuiz();
      dirty = true;
    });
  }
  $('colour').addEventListener('input', () => { state.colour = $('colour').checked; dirty = true; });
  $('play').addEventListener('click', () => setPlaying(!(demo && demo.playing)));
  addEventListener('resize', () => { dirty = true; });

  $('tileShapes').addEventListener('change', () => {
    // Leaves a tiling from Tilings… on purpose: back to tiles cut from the triangle.
    if (state.hypUniform) { state.hypUniform = null; state.offset = [0, 0]; }
    if (state.sphUniform) { state.sphUniform = null; state.offset = [0, 0]; }
    state.tileShapes = Number($('tileShapes').value);
    showControls();
    showCard();
    dirty = true;
  });
  $('interlock').addEventListener('input', () => { state.interlock = Number($('interlock').value); showControls(); dirty = true; });
  $('design').addEventListener('click', newDesign);
  $('paletteChoice').replaceChildren(new Option('Plain', ''), ...PALETTES.map((p) => new Option(p.name, p.name)), new Option('', '*'));
  $('paletteChoice').addEventListener('change', (e) => {
    const base = PALETTES.find((p) => p.name === e.target.value);
    const old = state.palette;
    state.palette = base ? {
      ...base,
      mode: old ? old.mode : 'shape',
      shift: old ? old.shift % base.colours.length : 0,
      groutWidth: old ? old.groutWidth : 0.02,
    } : null;
    if (base) state.show.lattice = false;
    showControls();
    dirty = true;
  });
  // The Finish menu: plain, then its groups (materials, wood, textiles, painted, drawn, printed and cut).
  {
    const group = (label, list) => { const g = document.createElement('optgroup'); g.label = label; g.append(...list.map((f) => new Option(f.name, f.id))); return g; };
    $('finish').replaceChildren(new Option('Plain', 'plain'), ...Finishes.GROUPS.map(([id, label]) => group(label, Finishes.LIST.filter((f) => f.group === id))));
  }
  $('finish').addEventListener('change', (e) => {
    state.finish = Finishes.byId[e.target.value] ? e.target.value : 'plain';
    showControls();
    dirty = true;
  });
  $('variation').addEventListener('input', (e) => {
    state.variation = Number(e.target.value);
    showControls();
    dirty = true;
  });
  $('moreButton').addEventListener('click', () => {
    const open = $('motifRow').classList.toggle('showMore');
    $('moreButton').setAttribute('aria-expanded', String(open));

    $('moreButton').title = open ? 'Fewer options: hide the less used settings' : 'More options: show the less used settings';
  });
  $('fullButton').addEventListener('click', () => setFullScreen(true));
  // The note on the pattern can be switched off, and stays off.
  function setNoteShown(show) {
    document.body.classList.toggle('note-hidden', !show);
    $('showNote').checked = show;
    try { localStorage.setItem('noteHidden', show ? '' : '1'); } catch {}
  }
  $('showNote').addEventListener('change', () => setNoteShown($('showNote').checked));
  try { if (localStorage.getItem('noteHidden')) setNoteShown(false); } catch {}
  $('exitFull').addEventListener('click', () => setFullScreen(false));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && full) setFullScreen(false);
    dirty = true;
  });

  // ---- Save image and Copy link -----------------------------------------------

  // Inside the claude.ai artifact frame, downloads are refused and the frame's
  // own address is not one to share, so the picture is shown to save by hand
  // and links point at the artifact's public page.
  const PUBLIC_URL = 'https://claude.ai/artifact/LY9BNFHVHtiVw38YSwNjL3';
  const framed = (() => { try { return window.top !== window.self; } catch { return true; } })();
  const IMAGE_LONG = 2400; // pixels on the picture's long side
  const LINK_MOST = 6000; // characters of code; longer drawings are thinned, then left out

  let toastTimer = 0;
  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.classList.add('shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('shown'), 1800 + 40 * text.length);
  }

  // The pattern as on screen, at IMAGE_LONG pixels on its long side: the
  // overlays that are switched on, but not the key, hint or note (they are
  // not drawn on the canvas), and never mid-way through acting out.
  function renderImage() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return null;
    const ratio = IMAGE_LONG / Math.max(w, h);
    const out = document.createElement('canvas');
    out.width = Math.round(w * ratio);
    out.height = Math.round(h * ratio);
    const keep = { ctx, demo };
    ctx = out.getContext('2d');
    exportRatio = ratio;
    demo = null;
    try { paint(); } finally {
      ctx = keep.ctx;
      exportRatio = 0;
      demo = keep.demo;
      dirty = true;
    }
    return out;
  }

  // A file name for the design: p4m-terracotta.png, hyperbolic-4.6.14.png.
  function imageName() {
    const g = state.group;
    const parts = [];
    if (g.penrose) {
      const k = state.penroseKind;
      parts.push(k === 'grid' ? `de-bruijn-grid-${state.gridOrder}` : k === 'hats' || k === 'spectres' ? k : `penrose-${k}`);
    } else if (g.hyperbolic) {
      const u = hypUniformNow();
      parts.push('hyperbolic', u ? u.name : g.label);
    } else if (g.sphere) {
      const u = sphUniformNow();
      parts.push('sphere', u ? u.solid.split(',')[0] : g.label.replace('×', 'x'));
    } else if (g.rosette) parts.push('rosette', g.label);
    else if (g.frieze) parts.push('frieze', g.label);
    else parts.push(g.id, state.motif === 'arch' ? state.arch : escherOn() ? state.escher : layoutOn() ? `${Layouts.byId[state.layout].name}${Layouts.byId[state.layout].ratios.length ? `-1-${layoutRatio()}` : ''}` : '');
    if (state.palette) parts.push(state.palette.name);
    const name = parts.filter(Boolean).join('-').toLowerCase().replace(/\*/g, 'star').replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '');
    return `${name || 'pattern'}.png`;
  }

  let imageUrl = '';
  let imageBlob = null;
  function saveImage() {
    if (quiz) return;
    const picture = renderImage();
    if (!picture) return;
    const name = imageName();
    toast('Making the picture…');
    picture.toBlob((blob) => {
      if (!blob) { toast('Could not make the picture'); return; }
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = URL.createObjectURL(blob);
      imageBlob = blob;
      if (framed) {
        // Downloads are blocked here: show the picture to save by hand.
        $('shareImg').src = imageUrl;
        $('shareImgName').textContent = name;
        $('copyImageDone').textContent = '';
        $('shareImage').hidden = false;
        $('shareLink').hidden = true;
        $('copyImage').hidden = false;
        $('toast').classList.remove('shown');
        $('shareBox').showPopover();
        return;
      }
      const a = document.createElement('a');
      a.href = imageUrl;
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      toast(`Saved ${name}`);
    }, 'image/png');
  }
  $('copyImage').addEventListener('click', async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': imageBlob })]);
      $('copyImageDone').textContent = 'Copied';
    } catch {
      $('copyImageDone').textContent = 'Copying pictures is blocked here';
    }
  });

  // The slide of the hyperbolic disc as three numbers: where its middle has
  // gone (w) and how far it is turned (theta), plus whether it is mirrored.
  // The map is the slide carrying 0 to w after the turn (after the mirror).
  function viewParts(m) {
    const core = { ...m, anti: false };
    const w = Hyperbolic.apply(core, [0, 0]);
    const turn = Hyperbolic.compose(Hyperbolic.inverse(Hyperbolic.translation(w)), core);
    const r = Hyperbolic.apply(turn, [0.5, 0]);
    return { w, theta: Math.atan2(r[1], r[0]), anti: !!m.anti };
  }
  const viewFrom = (v) => ({ ...Hyperbolic.compose(Hyperbolic.translation(v.w), Hyperbolic.rotation(v.theta)), anti: v.anti });

  // Rounds the design to what a link keeps, far below a pixel, so that the
  // link draws exactly what is on screen (drawn points are rounded as drawn).
  function snapDesign() {
    const S = Design.snap;
    state.interlock = S(state.interlock, 'interlock');
    state.angle = S(state.angle, 'angle');
    state.size = S(state.size, 'size');
    state.offset = state.offset.map((x) => S(x, 'offset'));
    state.zoom = S(state.zoom, 'zoom');
    state.turn = S(state.turn, 'turn');
    state.layoutGrout = Math.round(state.layoutGrout * 100) / 100;
    state.layoutTurn = Math.round(state.layoutTurn);
    state.hatShape = S(state.hatShape, 'hatShape');
    state.penroseBend = S(state.penroseBend, 'penroseBend');
    state.gridShifts[state.gridOrder] = state.gridShifts[state.gridOrder].map((x) => S(x, 'gridShifts'));
    if (state.group.hyperbolic) state.hypView = viewFrom(Design.snapView(viewParts(state.hypView)));
    if (state.group.sphere) state.sphView = sphFromQuat(sphQuat(state.sphView));
    shapeKey = '';
    dirty = true;
  }

  // Everything needed to draw the design again, for Design.encode.
  function designNow() {
    const g = state.group;
    const p = state.palette;
    const d = {
      group: g.id, motif: state.motif, arch: state.arch, archColour: state.archColour, archMode: state.archMode,
      escher: state.motif === 'escher' ? state.escher : undefined, escherBends: state.motif === 'escher' ? escherChanges() : null,
      layout: state.motif === 'lay' ? state.layout : undefined, layoutRatio: layoutRatio(), layoutColour: state.layoutColour, layoutGrout: state.layoutGrout, layoutTurn: state.layoutTurn,
      tileShapes: state.tileShapes, interlock: state.interlock, angle: state.angle, size: state.size,
      offset: state.offset, zoom: state.zoom, turn: state.turn,
      palette: p ? { ...(p.own ? { colours: p.colours, grout: p.grout } : {}), index: PALETTES.findIndex((q) => q.name === p.name), mode: p.mode, shift: p.shift, groutWidth: p.groutWidth } : null,
      finish: { id: state.finish, variation: Math.round(state.variation * 10) / 10 },
      show: state.show, colour: state.colour, strokes: state.strokes,
    };
    if (g.hyperbolic) Object.assign(d, { hypCentre: state.hypCentre, hypView: Design.snapView(viewParts(state.hypView)), hypUniform: hypUniformNow() ? state.hypUniform : null });
    if (g.sphere) Object.assign(d, { sphView: sphQuat(state.sphView), sphUniform: sphUniformNow() ? state.sphUniform : null });
    if (g.penrose) {
      Object.assign(d, {
        penroseKind: state.penroseKind, penroseStart: state.penroseStart, penroseColour: state.penroseColour,
        monoClusters: state.monoClusters, monoLevel: state.monoLevel, hatShape: state.hatShape, spectreCurves: state.spectreCurves,
        penroseArcs: state.penroseArcs, penroseAmmann: state.penroseAmmann, penroseBend: state.penroseBend,
        gridOrder: state.gridOrder, gridPenrose: state.gridPenrose,
        gridShifts: state.penroseKind === 'grid' ? state.gridShifts[state.gridOrder] : null,
      });
    }
    return d;
  }

  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const optionValues = (id) => [...$(id).options].map((o) => o.value);

  // Puts a design from Design.decode into the state, and nothing more. Values
  // that don't fit what exists are left as they are; an unknown group means
  // the whole design is ignored.
  function setDesign(d) {
    const g = d && typeof d.group === 'string' && !ROSETTE_SLOTS.includes(d.group) && !HYP_SLOTS.includes(d.group) && !SPH_FAMILY_SLOTS.includes(d.group) ? find(d.group) : null;
    if (!g) return false;
    state.group = g;
    if (d.motif === '' || d.motif === 'tiles' || d.motif === 'arch' || Motifs.byId[d.motif]) state.motif = d.motif;
    const ed = d.motif === 'escher' && Escher.get(d.escher);
    if (ed && Isohedral.byId[ed.type].group === g.id) {
      state.motif = 'escher';
      state.escher = ed.id;
      state.escherShapes = null;
      // The link holds only the reshaped edges; a link from the first version
      // numbered them differently.
      if (d.escherBends) state.escherShapes = Escher.fromLink(ed, d.escherBends);
      else if (d.escherShapes) state.escherShapes = Escher.fromLink(ed, d.escherShapes, true);
    }
    if (d.motif === 'lay' && Layouts.byId[d.layout]) {
      state.motif = 'lay';
      state.layout = d.layout;
      state.layoutRatio = Layouts.ratioFor(Layouts.byId[d.layout], d.layoutRatio);
    }
    if (LAYOUT_COLOUR_TEXT[d.layoutColour]) state.layoutColour = d.layoutColour;
    if (Number.isFinite(d.layoutGrout)) state.layoutGrout = clamp(d.layoutGrout, 0, 0.2);
    if (Number.isFinite(d.layoutTurn)) state.layoutTurn = ((Math.round(d.layoutTurn) % 360) + 360) % 360;
    if (Archimedean.byId[d.arch]) state.arch = d.arch;
    if (ARCH_COLOUR_TEXT[d.archColour]) state.archColour = d.archColour;
    state.archMode = !!d.archMode && state.motif === 'arch';
    state.tileShapes = d.tileShapes;
    state.interlock = d.interlock;
    state.angle = ((Math.round(d.angle * 100) / 100) % 360 + 360) % 360;
    state.size = clamp(d.size, 0.3, 2.5);
    state.offset = [...d.offset];
    state.zoom = clamp(d.zoom, ZOOM_CLOSEST, ZOOM_FARTHEST);
    state.turn = d.turn;
    const base = d.palette && (d.palette.colours ? { own: true, name: Discover.nameColours(d.palette.colours), colours: d.palette.colours, grout: d.palette.grout } : PALETTES[d.palette.index]);
    state.palette = base && MODE_TEXT[d.palette.mode]
      ? { ...base, mode: d.palette.mode, shift: d.palette.shift % base.colours.length, groutWidth: d.palette.groutWidth }
      : null;
    state.show = { ...d.show };
    state.colour = d.colour;
    state.finish = d.finish && Finishes.byId[d.finish.id] ? d.finish.id : 'plain';
    state.variation = state.finish === 'plain' ? 0 : clamp(d.finish.variation, 0, 1);
    state.hypView = Hyperbolic.IDENTITY;
    state.hypUniform = null;
    if (g.hyperbolic) {
      state.hypTriple = g.orders.join('');
      state.hypCentre = g.orders.includes(d.hypCentre) ? d.hypCentre : Math.max(...g.orders);
      // (decode has checked that the middle stays inside the disc.)
      state.hypView = viewFrom(d.hypView);
      try { if (d.hypUniform && Hyperbolic.uniformById(d.hypUniform)) state.hypUniform = d.hypUniform; } catch { /* not a tiling */ }
    }
    state.sphUniform = null;
    if (g.sphere) {
      if (g.family) state.sphN = g.n;
      state.sphView = d.sphView ? sphFromQuat(d.sphView) : SPH_VIEW0;
      if (d.sphUniform && Sphere.uniformById(d.sphUniform)) state.sphUniform = d.sphUniform;
    }
    if (g.penrose) {
      if (Menus.NEVER_REPEATING.some((k) => k.id === d.penroseKind)) state.penroseKind = d.penroseKind;
      if (Penrose.STARTS[d.penroseStart]) state.penroseStart = d.penroseStart;
      if (PENROSE_COLOUR_TEXT[d.penroseColour]) state.penroseColour = d.penroseColour;
      state.monoClusters = d.monoClusters;
      state.monoLevel = clamp(d.monoLevel, 1, 5);
      state.hatShape = d.hatShape;
      state.spectreCurves = d.spectreCurves;
      state.penroseArcs = d.penroseArcs;
      state.penroseAmmann = d.penroseAmmann;
      state.penroseBend = d.penroseBend;
      state.gridPenrose = d.gridPenrose;
      if (Multigrid.ORDERS[d.gridOrder]) {
        state.gridOrder = d.gridOrder;
        if (d.gridShifts && d.gridShifts.length === Multigrid.ORDERS[d.gridOrder].families) state.gridShifts[d.gridOrder] = [...d.gridShifts];
      }
    }
    state.strokes = g.penrose ? [] : d.strokes.map((s) => s.map((p) => [...p]));
    return true;
  }

  // Shows a design from Design.decode.
  function applyDesign(d) {
    if (quiz) stopQuiz(false);
    if (!setDesign(d)) return false;
    discovery.close();
    demo = null;
    if (Motifs.byId[state.motif]) { lastShape = lastMotif = state.motif; shapeChoice.value = state.motif; }
    if (state.tool === 'pan' && !state.group.hyperbolic && !state.group.sphere) state.tool = 'move';
    shapeKey = '';
    refresh();
    showHint();
    return true;
  }

  // Shows the design in a code or link, if it is one; anything else is ignored.
  function loadDesign(text) {
    const d = Design.decode(text);
    if (!d) return false;
    // Put everything back if something unexpected goes wrong half way.
    const before = { ...state, show: { ...state.show }, gridShifts: { ...state.gridShifts } };
    try { return applyDesign(d); } catch {
      Object.assign(state, before);
      refresh();
      return false;
    }
  }

  // The code for the design, kept short enough for a link: a long drawing is
  // thinned, and left out if it is still too long. claude.ai passes on only
  // about 128 characters, so inside the artifact there is room for a short
  // drawing at most.
  function designCode(most = framed ? Design.CLAUDE_MOST : LINK_MOST) {
    let d = designNow();
    // A reshaped Escher tile goes in the link only if it fits.
    let reshaped = false;
    if (d.escherBends) {
      const full = Design.encode(d);
      if (!full || full.length > most) { d = { ...d, escherBends: null }; reshaped = true; }
    }
    let code = Design.encode(d);
    let strokes = d.strokes;
    for (let k = 0; k < 2 && code && code.length > most && strokes.length; k++) {
      strokes = strokes.map((s) => s.filter((_, i) => i % 2 === 0 || i === s.length - 1));
      code = Design.encode({ ...d, strokes });
    }
    if (code && code.length <= most) return { code, dropped: false, thinned: strokes !== d.strokes, reshaped };
    const bare = Design.encode({ ...d, strokes: [] });
    return { code: bare, dropped: d.strokes.length > 0, long: !bare || bare.length > most, reshaped };
  }

  let ownHash = ''; // the hash Copy link has just put in the address: its hashchange is skipped
  async function copyLink() {
    if (quiz) return;
    snapDesign();
    const { code, dropped, thinned, long, reshaped } = designCode();
    if (!code) { toast('Could not make a link for this design'); return; }
    const note = long ? 'This link may be too long for claude.ai to open the design.'
      : dropped ? 'The drawing is too long for a link, so it is left out.'
        : thinned ? 'The drawing is simplified to fit in a link.'
          : reshaped ? 'Your reshaping is too long for a link, so it opens the design as it was made.' : '';
    const url = `${framed ? PUBLIC_URL : location.href.split('#')[0]}#${code}`;
    // The address shows the design too (on claude.ai, its own page's address follows).
    try {
      if (location.hash !== `#${code}`) {
        ownHash = `#${code}`;
        location.replace(ownHash);
      }
    } catch { ownHash = ''; }
    try {
      await navigator.clipboard.writeText(url);
      toast(note ? `Link copied. ${note}` : 'Link copied');
    } catch {
      $('shareUrl').value = url;
      $('shareLinkNote').textContent = note;
      $('shareImage').hidden = true;
      $('shareLink').hidden = false;
      $('copyImage').hidden = true;
      $('copyImageDone').textContent = '';
      $('shareBox').showPopover();
      $('shareUrl').focus();
      $('shareUrl').select();
    }
  }
  // ---- Discover a pattern, and favourites (src/discoverpage.js) -----------------

  // A copy of everything on show, to put back later. Settings are replaced
  // rather than changed in place, but for these few.
  const stateCopy = () => ({ ...state, show: { ...state.show }, archFor: { ...state.archFor }, gridShifts: { ...state.gridShifts }, strokes: [...state.strokes] });

  // Draws a small square picture of the pattern as it would be after change(),
  // and leaves everything as it was. zoom: cells across, as a share of the
  // usual. All are drawn on one canvas, which keeps the finishes' textures.
  const pictureCanvas = document.createElement('canvas');
  function drawPicture(target, px, change, zoom = 0.62) {
    const before = stateCopy(), keep = { ctx, demo };
    const size = 220; // drawn as if this wide on screen, then shrunk to fit
    // Both sides: a new canvas is 300 by 150, so its width alone can already be right.
    if (pictureCanvas.width !== px || pictureCanvas.height !== px) pictureCanvas.width = pictureCanvas.height = px;
    ctx = pictureCanvas.getContext('2d');
    pictureSize = size;
    exportRatio = px / size;
    demo = null;
    try {
      change();
      syncArch();
      state.show = { lattice: false, domain: false, centres: false, mirrors: false, glides: false };
      state.escherEdit = false;
      if (flatGroup(state.group) || state.group.penrose) state.zoom *= zoom;
      paint();
      if (target.width !== px || target.height !== px) target.width = target.height = px;
      const out = target.getContext('2d');
      out.clearRect(0, 0, px, px);
      out.drawImage(pictureCanvas, 0, 0);
    } finally {
      ctx = keep.ctx;
      demo = keep.demo;
      pictureSize = exportRatio = 0;
      for (const k of Object.keys(state)) if (!(k in before)) delete state[k];
      Object.assign(state, before);
    }
  }

  // How far the tile seeds are from home, as a share of the room there is, so
  // that the same tiles can be tried in another group.
  const homeRoom = () => (state.group.hyperbolic ? hypGeometry().home.r : state.group.sphere ? sphHome().r : state.group.home.r);
  // Whether the pattern is tiles round seed points, which can be varied.
  const seedTiles = () => state.motif === 'tiles' && !state.group.penrose && !hypUniformNow() && !sphUniformNow();
  function tilesNow() {
    const room = homeRoom();
    return { tileShapes: state.tileShapes, interlock: state.interlock, angle: state.angle, size: state.size, share: state.offset.map((x) => x / room) };
  }

  // What dragging does in Discover, in a few plain words; '' if nothing would change.
  function dragHint() {
    const g = state.group;
    if (g.sphere) return 'Drag the ball to spin it';
    if (g.hyperbolic) return 'Drag to slide the pattern';
    if (g.penrose || state.motif === 'arch' || escherOn() || layoutOn()) return 'Drag to move around the pattern';
    if (state.motif === 'tiles') return state.tileShapes > 1 ? 'Drag the pattern to reshape its tiles' : '';
    return state.motif ? 'Drag the pattern to move the shapes' : '';
  }

  // The zoom a pattern starts at in Discover: a little closer than in the full
  // controls, except for discs and balls, which would no longer fit.
  function startZoom() {
    const g = state.group;
    if (g.hyperbolic || g.sphere || g.rosette) return 4;
    return Math.round(((escherOn() && Escher.get(state.escher).zoom) || 4) * 75) / 100;
  }

  // Puts a choice of symmetry (src/discover.js) into the state, and nothing
  // more. tiles: the tiles to fill a group with, from tilesNow.
  function setSymmetry(set, tiles) {
    state.offset = [0, 0];
    state.hypView = Hyperbolic.IDENTITY;
    state.sphView = SPH_VIEW0;
    state.hypUniform = state.sphUniform = state.escherShapes = null;
    state.archMode = set.type === 'arch';
    state.strokes = [];
    // Colours go by shape, and lines are the usual width, until a version (src/versions.js) says otherwise.
    Object.assign(state, { archColour: 'shape', layoutColour: 'shape', penroseColour: 'tile', layoutGrout: 0.06, colour: true });
    if (state.palette) state.palette = { ...state.palette, groutWidth: 0.02 };
    state.motif = { arch: 'arch', lay: 'lay', escher: 'escher' }[set.type] || 'tiles';
    if (set.type === 'tiles') {
      state.group = find(set.group);
      if (state.group.hyperbolic) state.hypCentre = Math.max(...state.group.orders);
      const room = homeRoom();
      Object.assign(state, { tileShapes: tiles.tileShapes, interlock: tiles.interlock, angle: tiles.angle, size: tiles.size, offset: tiles.share.map((x) => x * room) });
    } else if (set.type === 'arch') {
      state.arch = set.arch;
      state.group = byId[Archimedean.byId[set.arch].group];
    } else if (set.type === 'lay') {
      state.layout = set.layout;
      state.layoutRatio = Layouts.ratioFor(Layouts.byId[set.layout], Layouts.byId[set.layout].ratio);
      state.layoutTurn = 0;
      state.group = layoutCell().group;
    } else if (set.type === 'escher') {
      const d = Escher.get(set.escher);
      state.escher = set.escher;
      state.group = byId[Isohedral.byId[d.type].group];
    } else if (set.type === 'huni') {
      const u = Hyperbolic.uniformById(set.id);
      state.hypUniform = set.id;
      state.hypCentre = Hyperbolic.uniformCentre(u);
      state.group = Hyperbolic.group('star', u.triple);
    } else if (set.type === 'suni') {
      state.sphUniform = set.id;
      state.group = Sphere.uniformGroup(Sphere.uniformById(set.id));
    } else {
      state.group = Penrose.group;
      state.penroseKind = set.kind;
      state.penroseStart = set.start || 'sun';
      state.penroseArcs = state.penroseAmmann = state.monoClusters = false;
      state.penroseBend = 0;
      if (set.hat !== undefined) state.hatShape = set.hat;
      if (set.curves !== undefined) state.spectreCurves = set.curves;
      if (set.order) {
        state.gridOrder = set.order;
        state.gridPenrose = true;
        state.gridShifts = { ...state.gridShifts, [set.order]: Array(Multigrid.ORDERS[set.order].families).fill(GRID_SYMMETRIC[set.order]) };
      }
    }
    state.zoom = startZoom();
    fitColours(tiles && tiles.way);
  }

  // The ways the colours can be shared out on this pattern, as [id, name];
  // none or one means there is nothing to choose.
  const WAY_NAMES = { shape: 'By shape', mirror: 'Mirror images apart', copy: 'Copy by copy', checker: 'Alternating', direction: 'By direction', kind: 'By position', tile: 'By shape', halves: 'By halves', cluster: 'By group', corners: 'Corners marked' };
  const hasMirrorImages = (g) => (g.hyperbolic ? g.type === 'star' : g.sphere ? !g.chiral : !g.penrose && g.ops.some((o) => o.det < 0));
  function colourWays() {
    const g = state.group, named = (ids) => ids.map((id) => [id, WAY_NAMES[id]]);
    if (g.penrose) return named(['tile', 'direction', 'corners', ...(['rhombs', 'kites'].includes(state.penroseKind) ? ['halves'] : []), ...(MONOTILES[state.penroseKind] ? ['cluster'] : [])]);
    if (state.motif === 'arch') { const t = Archimedean.byId[state.arch]; return named(archColours(Archimedean.cell(t.id))); }
    if (layoutOn()) return named(Layouts.colourings(state.layout, layoutRatio()));
    if (escherOn() || hypUniformNow() || sphUniformNow() || !state.palette) return [];
    // On a disc or a ball only these keep the symmetry (see newDesign).
    const mirrors = hasMirrorImages(g);
    const round = g.hyperbolic || g.sphere || g.rosette;
    return named([...(state.tileShapes > 1 ? ['shape'] : []), ...(mirrors ? ['mirror'] : []), ...(round ? [] : [...(g.ops.length > 1 ? ['copy'] : []), 'checker'])]);
  }
  const colourWay = () => {
    const ways = colourWays().map(([id]) => id);
    const now = state.group.penrose ? state.penroseColour : state.motif === 'arch' ? state.archColour : layoutOn() ? state.layoutColour : state.palette ? state.palette.mode : 'shape';
    return ways.includes(now) ? now : ways[0] || 'shape';
  };
  function setColourWay(id) {
    if (state.group.penrose) state.penroseColour = id;
    else if (state.motif === 'arch') state.archColour = id;
    else if (layoutOn()) state.layoutColour = id;
    else if (state.palette) state.palette = { ...state.palette, mode: id };
  }
  // Tiles of a single shape need their colours shared out some other way.
  // wanted: the way to use wherever this pattern allows it.
  function fitColours(wanted) {
    if (!state.palette || !seedTiles()) return;
    if (wanted) setColourWay(wanted);
    setColourWay(colourWay());
  }

  const versions = globalThis.Versions({
    state, randomTiles, ways: colourWays, way: colourWay, setWay: setColourWay,
    nudge() { const room = homeRoom() * 0.4 * Math.random(), t = Math.random() * 2 * Math.PI; state.offset = [room * Math.cos(t), room * Math.sin(t)]; },
    home: () => (state.group.hyperbolic ? hypGeometry().home : state.group.sphere ? { x: 0, y: 0, r: sphHome().r } : state.group.home),
    setN(n) { state.sphN = n; state.group = Sphere.group(state.group.kind, n); },
    layoutGroup: () => layoutCell().group,
    proto: () => escherNow().proto,
    uniform: () => !!(hypUniformNow() || sphUniformNow()),
    mirrors: () => hasMirrorImages(state.group),
  });

  const discovery = globalThis.DiscoverPage({
    versions, dragHint, startZoom, ZOOM_CLOSEST, ZOOM_FARTHEST,
    $, state, PALETTES, stateCopy, drawPicture, setSymmetry, tilesNow, seedTiles, randomTiles, colourWays, colourWay, setColourWay, fitColours,
    refresh() { demo = null; shapeKey = ''; refresh(); },
    redraw() { dirty = true; },
    busy: () => !!grip || !!quiz,
    quizzing: () => !!quiz,
    slotNow: () => slotOf(state.group),
    // The fewest colours that keep touching tiles apart on this pattern.
    fewestColours: () => (escherOn() ? Isohedral.colouring(escherNow().proto).colours : 0),
    setDesign, loadDesign, designNow, toast,
    // The code to keep a favourite by: there is room for longer drawings than in a link.
    keepCode() { const d = designCode(LINK_MOST); return d.long ? null : d.code; },
    designName() {
      const g = state.group;
      const u = hypUniformNow() || sphUniformNow();
      const what = g.penrose ? (Menus.NEVER_REPEATING.find((k) => k.id === state.penroseKind) || {}).name
        : u ? (u.solid ? u.solid.split(',')[0] : u.name) : state.motif === 'arch' ? state.arch : layoutOn() ? Layouts.byId[state.layout].name
          : escherOn() ? (escherDesign().plain ? `Tiling type IH ${Isohedral.byId[escherDesign().type].ih}` : escherDesign().name) : nameOf(g);
      return [what[0].toUpperCase() === what[0] || /^[pc]/.test(what) ? what : what[0].toUpperCase() + what.slice(1), state.palette ? state.palette.name : 'Plain', ...(finishOn() ? [Finishes.byId[state.finish].name] : [])].join(' · ');
    },
    linkFor: (code) => `${framed ? PUBLIC_URL : location.href.split('#')[0]}#${code}`,
    linkMost: framed ? Design.CLAUDE_MOST : Infinity,
  });
  $('saveButton').addEventListener('click', saveImage);
  $('linkButton').addEventListener('click', copyLink);
  $('shareUrl').addEventListener('focus', () => $('shareUrl').select());
  addEventListener('hashchange', () => {
    const mine = location.hash === ownHash;
    ownHash = '';
    if (location.hash === '#discover') discovery.start();
    else if (!mine) loadDesign(location.hash);
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || quiz || full) return;
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    const key = e.key.toLowerCase();
    if (key === 's') saveImage();
    else if (key === 'k') copyLink();
  });

  // The three panels of flat tilings (Archimedean, layouts, Escher-style) are
  // one place with three tabs: each has the same row of tabs at its top.
  const FLAT_TABS = [['archPicker', 'Archimedean tilings', 'H'], ['layoutPicker', 'Tile layouts', 'Y'], ['escherPicker', 'Escher-style tiles', 'E']];
  for (const [id] of FLAT_TABS) {
    const nav = $(id);
    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Kinds of flat tiling');
    tabs.append(...FLAT_TABS.map(([to, name, key]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.title = `${name}, with a picture of each (${key})`;
      b.setAttribute('aria-pressed', String(to === id));
      b.addEventListener('click', () => {
        if (to === id) return;
        nav.hidePopover();
        $(to).showPopover();
        $(to).querySelector('.tabs [aria-pressed=true]').focus();
      });
      return b;
    }));
    nav.prepend(tabs);
  }
  $('picker').addEventListener('toggle', (e) => {
    if (e.newState !== 'open') return;
    const here = [...$('picker').querySelectorAll('button[aria-pressed=true]')].find((b) => b.offsetParent);
    if (here) here.focus();
  });
  buildPicker();
  buildArchPicker();
  buildEscherPicker();
  $('layoutPicker').addEventListener('toggle', (e) => { if (e.newState === 'open' && !$('layoutCards').children.length) buildLayoutPicker(); });
  // The page opens in Discover, unless its link holds a design or asks for the full controls.
  if (location.hash !== '#full' && !loadDesign(location.hash)) discovery.start({ launch: true });
  $('hypPicker').addEventListener('toggle', (e) => { if (e.newState === 'open' && !$('hypCards').children.length) buildHypPicker(); });
  $('sphPicker').addEventListener('toggle', (e) => { if (e.newState === 'open' && !$('sphCards').children.length) buildSphPicker(); });
  // Each Tilings panel marks the cards that belong to the group showing
  // (on a sphere, to its kaleidoscope, the mirror group the polyhedra are made
  // in), and on opening scrolls to the one showing or else the first of these,
  // and focuses it unless one of the panel's tabs has focus (it was just used).
  const escherGroup = (id) => { const d = Escher.byId[id] || Escher.get(id); const t = d && Isohedral.byId[d.type]; return t ? t.group : null; };
  const CARDS_HERE = {
    archPicker: ['#archCards [data-arch]', (b, g) => Archimedean.TILINGS.some((t) => t.id === b.dataset.arch && t.group === g.id)],
    layoutPicker: ['#layoutCards [data-layout]', (b, g) => Layouts.inGroup(g.id).some((l) => l.id === b.dataset.layout)],
    escherPicker: ['#escherCards [data-escher]', (b, g) => escherGroup(b.dataset.escher) === g.id],
    hypPicker: ['#hypCards [data-huni]', (b, g) => !!g.hyperbolic && Hyperbolic.uniformById(b.dataset.huni)?.triple === g.orders.join('')],
    sphPicker: ['#sphCards [data-suni]', (b, g) => !!g.triple && Sphere.uniformById(b.dataset.suni)?.orders.join('') === g.triple.join('')],
  };
  for (const [panel, [selector, inGroup]] of Object.entries(CARDS_HERE)) {
    $(panel).addEventListener('toggle', (e) => {
      if (e.newState !== 'open') return;
      const g = state.group;
      let first = null;
      for (const b of $(panel).querySelectorAll(selector)) {
        const here = !quiz && inGroup(b, g);
        b.classList.toggle('here', here);
        if (here && !first) first = b;
      }
      const target = $(panel).querySelector(`${selector.split(' ')[0]} [aria-pressed=true]`) || first;
      if (!target) return;
      target.scrollIntoView({ block: 'nearest' });
      if (!(document.activeElement && document.activeElement.closest('.tabs'))) target.focus({ preventScroll: true });
    });
  }
  refresh();
  requestAnimationFrame((now) => {
    lastFrame = now;
    frame(now);
  });
})();
