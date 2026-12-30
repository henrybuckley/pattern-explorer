// Ready-made designs for the tile designer: original creatures and shapes in
// the manner of Escher's interlocking tilings, each built on one of the
// isohedral types in src/isohedral.js. None copies a design of Escher's.
//
// A design is data: the type (IH number), its parameters (tactile's), where
// the tile sits in its group's frame (place, a map from tactile's frame; left
// out, the one isohedral.js finds is used), the bends on the edges that carry
// them ({edge: [[t, n], ...]}, see isohedral.js), how many colours to
// prefer, the zoom to show it at, and a few marks drawn on every copy (eye: a dot inside the tile;
// dot: a dot that may sit on a corner; line: a polyline; all in
// the plane of the original tile) so the creature reads at tile size.
// legacy: for the first seven designs, which edge each edge number meant in
// the first version of this file (before the types came from tactile), so
// links made then still open with their reshaping.
(function (root) {
  'use strict';

  const PRESETS = [
    {
      id: 'fish', zoom: 3.5, name: 'Fish', type: 'IH41', params: [0.416445623342, 0.637931034483], colours: 3, view: 1.1,
      about: 'Shoals swimming the same way: each nose fits the fork of the tail ahead.',
      place: [0.5, 0.2, -0.2, 0.5, 0, 0], legacy: [0, 1, 2, 3],
      shapes: {
        0: [[0.25, 0.06], [0.45, -0.12], [0.55, -0.16], [0.62, -0.05], [0.75, 0.08], [0.82, 0.03]],
        1: [[0.15, 0.08], [0.35, 0.3], [0.5, 0.42], [0.56, 0.3], [0.63, 0.34], [0.85, 0.12]],
      },
      marks: [{ eye: [1.2, 0.3], r: 0.022 }, { line: [[0.98, 0.1], [1.02, 0.25], [1.0, 0.4]] }],
    },
    {
      id: 'bird', zoom: 3, name: 'Bird in flight', type: 'IH43', params: [0.064102564103, 0.5], colours: 2, view: 1.1,
      about: 'Rows of birds flying opposite ways; each raised wing fills the gap under a bird of the next row.',
      place: [0, -1, 1, 0, 0.5, 0.35], legacy: [3, 0, 1, 2],
      shapes: {
        0: [[0.2, 0.1], [0.45, 0.4], [0.55, 0.55], [0.62, 0.35], [0.82, 0.15]],
        1: [[0.15, -0.06], [0.28, -0.08], [0.42, 0.05], [0.55, 0.2], [0.64, 0.32], [0.7, 0.14], [0.76, 0.03]],
      },
      marks: [{ eye: [0.48, 0.58], r: 0.018 }],
    },
    {
      id: 'puzzle', zoom: 2, name: 'Puzzle piece', type: 'IH55', params: [], colours: 2, view: 0.8,
      about: 'Jigsaw pieces whose knobs turn by quarters round every other corner.',
      place: [0.5, 0, 0, 0.5, 0, 0], legacy: [3, 0, 1, 2],
      shapes: {
        0: [[0.38, 0], [0.42, -0.07], [0.35, -0.18], [0.5, -0.28], [0.65, -0.18], [0.58, -0.07], [0.62, 0]],
        2: [[0.38, 0], [0.42, -0.07], [0.35, -0.18], [0.5, -0.28], [0.65, -0.18], [0.58, -0.07], [0.62, 0]],
      },
      marks: [],
    },
    {
      id: 'flower', zoom: 2.5, name: 'Pinwheel flower', type: 'IH31', params: [], colours: 3, view: 0.9,
      about: 'Six curved petals swirl round each centre, like a spinning flower; three flowers meet at the petal tips.',
      place: [0.5, -0.288675134595, 0.288675134595, 0.5, 0, 0], legacy: [2, 3, 0, 1],
      shapes: {
        0: [[0.5, -0.25]],
        1: [[0.3, -0.05], [0.65, -0.18]],
      },
      marks: [{ dot: [0, 0], r: 0.03 }],
    },
    {
      id: 'turtle', zoom: 2, name: 'Turtle', type: 'IH07', params: [0.59702999703, 0.194174428336], colours: 3, view: 0.8,
      about: 'Turtles turning in threes: heads, flippers and tails meet at the turning points.',
      place: [0.005000000001, -0.580237020536, 0.580237020536, 0.005000000001, 0.33, 0], legacy: [5, 0, 1, 2, 3, 4],
      shapes: {
        0: [[0.3, 0.05], [0.33, 0.25], [0.4, 0.45], [0.5, 0.52], [0.6, 0.45], [0.67, 0.25], [0.7, 0.05]],
        2: [[0.2, 0.05], [0.23, 0.3], [0.31, 0.38], [0.39, 0.3], [0.42, 0.05], [0.68, -0.05], [0.76, -0.35], [0.84, -0.05]],
        4: [[0.23, -0.05], [0.26, -0.3], [0.34, -0.38], [0.42, -0.3], [0.45, -0.05], [0.6, 0.05], [0.63, 0.28], [0.7, 0.36], [0.77, 0.28], [0.8, 0.05]],
      },
      marks: [{ eye: [0.52, 0.09], r: 0.012 }, { line: [[0.3, 0.29], [0.296, 0.324], [0.283, 0.355], [0.262, 0.382], [0.235, 0.403], [0.204, 0.416], [0.17, 0.42], [0.136, 0.416], [0.105, 0.403], [0.078, 0.382], [0.057, 0.355], [0.044, 0.324], [0.04, 0.29], [0.044, 0.256], [0.057, 0.225], [0.078, 0.198], [0.105, 0.177], [0.136, 0.164], [0.17, 0.16], [0.204, 0.164], [0.235, 0.177], [0.262, 0.198], [0.283, 0.225], [0.296, 0.256], [0.3, 0.29]] }],
    },
    {
      id: 'fox', zoom: 3, name: 'Fox head', type: 'IH01', params: [0.12239750492, 0.5, 0.143395479017, 0.625], colours: 3, view: 1.1,
      about: 'Rows of fox heads: each snout tucks in behind the head in front, and the ears fill the chin of the fox above.',
      place: [0.866025403784, 0.5, -0.5, 0.866025403784, 0, 0], legacy: [0, 1, 2, 3, 4, 5],
      shapes: {
        0: [[0.5, -0.15]],
        1: [[0.3, 0.2], [0.55, -0.1], [0.68, -0.55], [0.8, -0.2]],
        2: [[0.1, 0.1], [0.2, 0.35], [0.35, 0.6], [0.45, 0.55], [0.6, 0.2], [0.8, 0.05]],
      },
      marks: [{ eye: [0.78, 0.38], r: 0.03 }, { eye: [1.3, 0.225], r: 0.025 }, { line: [[1.22, 0.13], [1.05, 0.15]] }],
    },
    {
      id: 'leaf', zoom: 3.5, name: 'Leaf', type: 'IH02', params: [0.021978021978, 0.485714285714, 0.2, 0.183673469388], colours: 3, view: 1.4,
      about: 'Heart-shaped leaves in columns, each tip in the notch of the leaf above; neighbouring columns are mirror images.',
      place: [1.4, 0, 0, 1.4, 0.14, 0.4], legacy: [0, 1, 2, 3, 4, 5],
      shapes: {
        0: [[0.5, 0.08]],
        2: [[0.4, 0.25], [0.5, 0.55], [0.6, 0.25]],
        3: [[0.5, 0.08]],
      },
      marks: [{ line: [[0.27, 0.56], [0.27, 1.8]] }],
    },
    // Designs on types whose groups have mirrors.
    {
      id: 'moth', zoom: 3, name: 'Moth', type: 'IH12', params: [], colours: 3, view: 0.75,
      about: 'Moths in staggered rows, each its own mirror image; every head tucks under the moth above, between its lower wings.',
      shapes: {
        0: [[0.38, -0.04], [0.5, -0.17]],
        1: [[0.2, 0.28], [0.42, 0.3], [0.62, 0.06], [0.8, -0.14]],
      },
      marks: [{ line: [[0, 0.06], [0, 0.6]] }, { eye: [0.13, 0.48], r: 0.028 }, { eye: [-0.13, 0.48], r: 0.028 }, { eye: [0.16, 0.13], r: 0.024 }, { eye: [-0.16, 0.13], r: 0.024 }],
    },
    {
      id: 'kissing', zoom: 2, name: 'Kissing fish', type: 'IH50', params: [0.28, 0.5], colours: 2, view: 0.45,
      about: 'Each fish meets its mirror image nose to nose; tails lock with fish turned upside down.',
      shapes: {
        0: [[0.25, -0.08], [0.45, -0.28], [0.6, -0.05], [0.8, 0.15]],
        3: [[0.15, 0.3], [0.35, 0.1]],
      },
      marks: [{ eye: [0.205, 0.135], r: 0.01 }],
    },
    {
      id: 'star', zoom: 2, name: 'Three-pointed star', type: 'IH18', params: [], colours: 3, view: 1.4,
      about: 'Stars with three points and three notches; each point fits a notch of the next star, and mirrors run through every star.',
      shapes: {
        0: [[0.3, 0.04], [0.44, 0.3], [0.5, 0.42]],
      },
      marks: [{ eye: [0, 0], r: 0.06 }],
    },
    {
      id: 'cross', zoom: 2.5, name: 'Curled cross', type: 'IH73', params: [], colours: 2, view: 1.1,
      about: 'Crosses with curled arms, woven together: each arm tucks in beside an arm of the next cross, turned a quarter turn.',
      shapes: {
        0: [[0.25, 0.05], [0.5, 0.3]],
      },
      marks: [],
    },
  ];

  const byId = Object.fromEntries(PRESETS.map((d) => [d.id, d]));

  // A plain design for any tiling type (its id, such as IH41): each edge that
  // may bend gets a gentle curve of its kind (a wave for a paired edge, an
  // S for an S-curve, a bump for a mirror-curve), so the type's character
  // shows, ready to reshape. Made when first asked for.
  const plain = new Map();
  function plainDesign(id) {
    if (plain.has(id)) return plain.get(id);
    const I = root.Isohedral || require('./isohedral.js');
    const t = I.byId[id];
    if (!t) return null;
    const proto = I.prototile(id);
    let shapes = {};
    for (const k of [1, 0.7, 0.5, 0.35, 0.2, 0]) {
      shapes = {};
      for (const e of proto.edges) {
        if (e.master !== e.index || e.role === 'I' || !k) continue;
        shapes[e.index] = e.role === 'J' ? [[0.3, 0.12 * k], [0.7, -0.08 * k]]
          : e.role === 'S' ? [[0.25, 0.12 * k]] : [[0.5, 0.12 * k]];
      }
      if (I.valid(proto, shapes)) break;
    }
    const d = {
      id, plain: true, name: `${t.id.replace('IH', 'IH ')}`, type: id, params: t.params.slice(),
      colours: I.colouring(proto).colours,
      // Zoom counts cells across the view: it grows with the tile, so tiles show at a similar size.
      zoom: Math.min(5, Math.max(2, Math.round(11 * Math.sqrt(proto.area)) / 2)), view: 1.25 * Math.sqrt(proto.area) + 0.35,
      about: `${t.name}.`, shapes, marks: [],
    };
    plain.set(id, d);
    return d;
  }

  // A ready-made design or a plain one, by id.
  const get = (id) => byId[id] || plainDesign(id);

  // The tile's bends from a link, which holds only the edges reshaped from the
  // design as made ({ edge: points }, an empty list for an edge made straight).
  // old: the edges are numbered as in the first version (see legacy). Null if
  // the link's edges do not fit the design or the tile would cross itself.
  function fromLink(d, changed, old = false) {
    const I = root.Isohedral || require('./isohedral.js');
    const p = I.prototile(d.type, d.params, { place: d.place });
    if (old) {
      if (!d.legacy) return null;
      const mapped = {};
      for (const [k, pts] of Object.entries(changed)) {
        const at = d.legacy[+k];
        if (at === undefined) return null;
        const m = I.onMaster(p, at, pts);
        mapped[m.master] = m.points;
      }
      changed = mapped;
    }
    if (!Object.keys(changed).every((k) => p.edges[+k] && p.edges[+k].master === +k && p.edges[+k].role !== 'I')) return null;
    const shapes = { ...d.shapes, ...changed };
    for (const k of Object.keys(shapes)) if (!shapes[k].length) delete shapes[k];
    return I.valid(p, shapes) ? shapes : null;
  }

  root.Escher = { PRESETS, byId, get, fromLink };
  if (typeof module === 'object') module.exports = root.Escher;
})(globalThis);
