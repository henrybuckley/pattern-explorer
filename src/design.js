// A design written as a short code for a link: #v2-gEp4mSnE3...
//
// claude.ai passes only a plain #name (ASCII letters, digits and hyphens)
// between an artifact's address and the page, and only about 128 characters
// of it (127 got through, 129 did not, in December 2026). So the code is
// short and uses nothing else. Inside, it is a list of fields,
// key=value;key=value, with only the values that differ from the defaults,
// menu choices as one letter and numbers without a leading zero. That text
// is written one character for one: lower-case letters, digits and '-' as
// they are, the punctuation as capitals (= E, ; S, . P, , C, * X, : K, / L)
// and a capital as Q and the letter.
//
// decode() checks every field and drops any it does not trust; it returns
// null for anything that is not a v2 code at all (including the v1 codes of
// the first version, which was live for about an hour). The app then checks
// the values against what exists (groups, tilings, palettes).
(function (root) {
  'use strict';

  const PREFIX = 'v2-';
  const MAX_CODE = 12000; // characters; anything longer is not ours
  const CLAUDE_MOST = 127; // characters of code that claude.ai passes to the page

  const TO_CAPITAL = { '=': 'E', ';': 'S', '.': 'P', ',': 'C', '*': 'X', ':': 'K', '/': 'L' };
  const FROM_CAPITAL = Object.fromEntries(Object.entries(TO_CAPITAL).map(([k, v]) => [v, k]));

  function toCode(text) {
    let out = '';
    for (const ch of text) {
      if (/[a-z0-9-]/.test(ch)) out += ch;
      else if (TO_CAPITAL[ch]) out += TO_CAPITAL[ch];
      else if (/[A-Z]/.test(ch)) out += `Q${ch.toLowerCase()}`;
      else return null;
    }
    return out;
  }

  function fromCode(code) {
    let text = '';
    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      if (/[a-z0-9-]/.test(ch)) text += ch;
      else if (FROM_CAPITAL[ch]) text += FROM_CAPITAL[ch];
      else if (ch === 'Q' && /[a-z]/.test(code[i + 1] || '')) text += code[++i].toUpperCase();
      else return null;
    }
    return text;
  }

  // ---- Values -----------------------------------------------------------------

  // A number to d decimals, without a leading zero: 0.25 → .25, -0.5 → -.5.
  const round = (x, d) => { const f = 10 ** d; return String(Math.round(x * f) / f).replace(/^(-?)0\./, '$1.'); };
  const finite = (x, lo, hi) => (Number.isFinite(x) && x >= lo && x <= hi ? x : undefined);
  const parseNum = (s, lo, hi) => (/^-?(\d+\.?\d*|\.\d+)$/.test(s) ? finite(Number(s), lo, hi) : undefined);
  const NAME = /^[A-Za-z0-9.:*-]{0,24}$/;

  // Each kind: write(value) → text, read(text) → value or undefined.
  const numbers = (count, lo, hi, d) => ({
    write: (v) => v.map((x) => round(x, d)).join(','),
    read: (s) => {
      const v = s.split(',').map((t) => parseNum(t, lo, hi));
      return (count ? v.length === count : v.length >= 1 && v.length <= 12) && v.every((x) => x !== undefined) ? v : undefined;
    },
  });
  // A menu choice written as one letter.
  const choice = (names) => {
    const short = Object.fromEntries(Object.entries(names).map(([k, v]) => [v, k]));
    return { write: (v) => names[v] ?? '?', read: (s) => short[s] };
  };
  const MODES = { shape: 's', mirror: 'm', copy: 'c', checker: 'k' };
  // The finishes' letters, as in src/finishes.js (a test checks they agree).
  // Old links: w is now oak, c the weave, x pop art's comic dots, and t (the
  // pop print, since dropped) pop art too; b (the pencil scribble, dropped)
  // pencil hatching; l, once the magazine collage, is now random patterns.
  const OLD_FINISH = { t: 'comic', b: 'pencil' };
  const FINISH_LETTERS = { plain: 'n', glazed: 'g', mosaic: 'm', marble: 's', oak: 'w', pine: 'i', mahogany: 'h', walnut: 'u', cloth: 'f', weave: 'c', quilt: 'q', watercolour: 'a', oil: 'o', pointillism: 'd', mondrian: 'v', pencil: 'p', graphite: 'e', charcoal: 'j', patterns: 'l', cutpaper: 'k', comic: 'x', woodcut: 'y', glass: 'r', mixedwood: 'wm', felt: 'fe', fur: 'fu', metal: 'mp', deco: 'ad' };
  // Colours made up on the spot are kept to 32 steps each of red, green and
  // blue, so a link can write each one exactly in three characters.
  const packColour = (hex) => [1, 3, 5].reduce((n, i) => n * 32 + Math.round((parseInt(hex.slice(i, i + 2), 16) * 31) / 255), 0);
  const unpackColour = (n) => `#${[n >> 10, (n >> 5) & 31, n & 31].map((v) => Math.round((v * 255) / 31).toString(16).padStart(2, '0')).join('')}`;
  const snapColour = (hex) => unpackColour(packColour(hex));
  const kinds = {
    name: { write: String, read: (s) => (NAME.test(s) ? s : undefined) },
    bool: { write: (v) => (v ? '1' : '0'), read: (s) => (s === '1' ? true : s === '0' ? false : undefined) },
    int: (lo, hi) => ({ write: String, read: (s) => (/^-?\d+$/.test(s) ? finite(Number(s), lo, hi) : undefined) }),
    num: (lo, hi, d) => ({ write: (v) => round(v, d), read: (s) => parseNum(s, lo, hi) }),
    vec: (d) => numbers(2, -1e4, 1e4, d),
    list: (lo, hi, d) => numbers(0, lo, hi, d),
    choice,
    // A New design's colours: which palette (its place in the app's list),
    // colour layout, shift, grout width in thousandths. A scheme made up on the
    // spot has x for its place, and then its colours, the grout's last.
    palette: {
      write: (p) => [p.colours ? 'x' : p.index, MODES[p.mode] || '?', p.shift, Math.round(p.groutWidth * 1000),
        ...(p.colours ? [[...p.colours, p.grout].map((c) => packColour(c).toString(36).padStart(3, '0')).join('')] : [])].join(','),
      read: (s) => {
        const [index, mode, shift, grout, own] = s.split(',');
        const modeName = Object.keys(MODES).find((m) => MODES[m] === mode);
        const mine = index === 'x' && /^([0-9a-z]{3}){3,9}$/.test(own || '') ? own.match(/.{3}/g).map((t) => parseInt(t, 36)) : null;
        if (index === 'x' && (!mine || mine.some((n) => n > 32767))) return undefined;
        const ok = (mine || /^\d{1,2}$/.test(index || '')) && modeName && /^\d{1,2}$/.test(shift || '') && /^\d{1,3}$/.test(grout || '');
        if (!ok) return undefined;
        const look = { mode: modeName, shift: Number(shift), groutWidth: Math.min(200, Number(grout)) / 1000 };
        if (!mine) return { index: Number(index), ...look };
        const colours = mine.map(unpackColour);
        return { colours: colours.slice(0, -1), grout: colours.at(-1), ...look };
      },
    },
    // How the tiles look (src/finishes.js) and how much they vary: a letter
    // (two for the later finishes) and the variation in tenths, as w5 for
    // oak at 0.5. Added after v2
    // first went out; a code without it means plain tiles, as before.
    finish: {
      write: (f) => `${FINISH_LETTERS[f.id] || 'n'}${Math.round(Math.min(1, Math.max(0, f.variation || 0)) * 10)}`,
      read: (s) => {
        const m = /^([a-z]{1,2})(10|\d)$/.exec(s);
        const id = m && (Object.keys(FINISH_LETTERS).find((k) => FINISH_LETTERS[k] === m[1]) || OLD_FINISH[m[1]]);
        return id ? { id, variation: Number(m[2]) / 10 } : undefined;
      },
    },
    // How far the hyperbolic disc has been slid: where its middle has gone
    // (w), how far it is turned (theta), and whether it is mirrored.
    view: {
      write: (v) => [...v.w, v.theta].map((x) => round(x, 5)).join(',') + (v.anti ? ',r' : ''),
      read: (s) => {
        const parts = s.split(',');
        const anti = parts[3] === 'r';
        if (parts.length !== (anti ? 4 : 3)) return undefined;
        const v = parts.slice(0, 3).map((t) => parseNum(t, -10, 10));
        if (v.some((x) => x === undefined) || Math.hypot(v[0], v[1]) >= 0.999) return undefined;
        return { w: [v[0], v[1]], theta: v[2], anti };
      },
    },
    // Drawn strokes: ten-thousandths, the first point of each stroke in full
    // and the rest as steps from the one before, in base 36; strokes split by '/'.
    strokes: {
      write: (strokes) => strokes.map((stroke) => {
        let last = [0, 0];
        return stroke.map((p) => {
          const q = p.map((x) => Math.round(x * 10000));
          const out = `${(q[0] - last[0]).toString(36)},${(q[1] - last[1]).toString(36)}`;
          last = q;
          return out;
        }).join(',');
      }).join('/'),
      read: (s) => {
        const strokes = [];
        for (const part of s.split('/')) {
          const v = part.split(',');
          if (v.length < 2 || v.length % 2 || !v.every((t) => /^-?[0-9a-z]{1,7}$/.test(t))) return undefined;
          const stroke = [];
          let x = 0, y = 0;
          for (let k = 0; k < v.length; k += 2) {
            x += parseInt(v[k], 36); y += parseInt(v[k + 1], 36);
            if (Math.abs(x) > 1e8 || Math.abs(y) > 1e8) return undefined;
            stroke.push([x / 10000, y / 10000]);
          }
          strokes.push(stroke);
        }
        return strokes.length <= 200 ? strokes : undefined;
      },
    },
    // An Escher tile's edge bends, { edge: [[t, n], ...] }: per edge, its
    // number and then the points in thousandths, base 36; edges split by '/'.
    // An edge with no points (made straight) is its number alone.
    bends: {
      write: (bends) => Object.entries(bends)
        .map(([edge, pts]) => [edge, ...pts.flatMap((p) => p.map((x) => Math.round(x * 1000).toString(36)))].join(',')).join('/'),
      read: (s) => {
        const out = {};
        for (const part of s.split('/')) {
          const v = part.split(',');
          if (v.length % 2 === 0 || !/^[0-9]$/.test(v[0]) || !v.slice(1).every((t) => /^-?[0-9a-z]{1,4}$/.test(t))) return undefined;
          const pts = [];
          for (let k = 1; k < v.length; k += 2) {
            const t = parseInt(v[k], 36) / 1000, n = parseInt(v[k + 1], 36) / 1000;
            if (!(t > 0 && t < 1) || Math.abs(n) > 2) return undefined;
            pts.push([t, n]);
          }
          if (pts.length > 24 || out[v[0]]) return undefined;
          out[v[0]] = pts;
        }
        return out;
      },
    },
  };

  // How many decimals each number keeps. The app snaps the design to these
  // before writing a link (see snap), so the link draws it exactly the same.
  const PLACES = { interlock: 3, angle: 2, size: 3, offset: 4, zoom: 2, turn: 4, hatShape: 2, penroseBend: 3, gridShifts: 3 };

  // key in the code, field of the design, kind, default (left out when equal).
  // The group comes first, always.
  const FIELDS = [
    ['g', 'group', kinds.name, undefined],
    ['m', 'motif', kinds.name, 'tiles'],
    ['ar', 'arch', kinds.name, '4.8.8'],
    ['ac', 'archColour', kinds.choice({ shape: 's', direction: 'd', kind: 'k', checker: 'c' }), 'shape'],
    ['am', 'archMode', kinds.bool, false],
    ['e', 'escher', kinds.name, 'fish'],
    // A real tile layout (src/layouts.js): which, its tiles' proportion 1:n,
    // its colouring, grout (a share of a tile's short side) and turn in degrees.
    ['l', 'layout', kinds.name, null],
    ['lr', 'layoutRatio', kinds.int(1, 4), 2],
    ['lc', 'layoutColour', kinds.choice({ shape: 's', direction: 'd', checker: 'c' }), 'shape'],
    ['lg', 'layoutGrout', kinds.num(0, 0.3, 2), 0.06],
    ['lt', 'layoutTurn', kinds.int(-360, 360), 0],
    // Reshaped edges, numbered as in src/isohedral.js. 'eb' is the first
    // version's numbering (before the types came from tactile), only read:
    // the app maps it with the design's legacy table.
    ['ec', 'escherBends', kinds.bends, null],
    ['eb', 'escherShapes', kinds.bends, null],
    ['n', 'tileShapes', kinds.int(1, 3), 2],
    ['i', 'interlock', kinds.num(0, 1, PLACES.interlock), 0.5],
    ['a', 'angle', kinds.num(-720, 720, PLACES.angle), 20],
    ['s', 'size', kinds.num(0.05, 10, PLACES.size), 1],
    ['o', 'offset', kinds.vec(PLACES.offset), [0, 0]],
    ['z', 'zoom', kinds.num(1, 24, PLACES.zoom), 4],
    ['t', 'turn', kinds.num(-10, 10, PLACES.turn), 0],
    ['p', 'palette', kinds.palette, null],
    ['f', 'finish', kinds.finish, { id: 'plain', variation: 0 }],
    ['h', 'show', kinds.int(0, 31), 1],
    ['c', 'colour', kinds.bool, true],
    ['hc', 'hypCentre', kinds.int(2, 99), 7],
    ['hv', 'hypView', kinds.view, { w: [0, 0], theta: 0, anti: false }],
    ['hu', 'hypUniform', kinds.name, null],
    // How the ball of a sphere pattern is turned: the turn as a unit
    // quaternion's last three parts (the first, not negative, follows).
    ['sv', 'sphView', numbers(3, -1, 1, 5), null],
    ['su', 'sphUniform', kinds.name, null],
    ['pk', 'penroseKind', kinds.choice({ rhombs: 'r', kites: 'k', p1: 'p', grid: 'g', hats: 'h', spectres: 's' }), 'rhombs'],
    ['ps', 'penroseStart', kinds.choice({ sun: 's', star: 't' }), 'sun'],
    ['pc', 'penroseColour', kinds.choice({ tile: 't', direction: 'd', corners: 'c', halves: 'h', cluster: 'k' }), 'tile'],
    ['mc', 'monoClusters', kinds.bool, false],
    ['ml', 'monoLevel', kinds.int(0, 9), 1],
    ['hs', 'hatShape', kinds.num(0, 90, PLACES.hatShape), 30],
    ['sc', 'spectreCurves', kinds.bool, false],
    ['pa', 'penroseArcs', kinds.bool, false],
    ['pm', 'penroseAmmann', kinds.bool, false],
    ['pb', 'penroseBend', kinds.num(0, 1, PLACES.penroseBend), 0],
    ['go', 'gridOrder', kinds.int(3, 24), 5],
    ['gs', 'gridShifts', kinds.list(-10, 10, PLACES.gridShifts), null],
    ['gp', 'gridPenrose', kinds.bool, true],
    ['k', 'strokes', kinds.strokes, []],
  ];
  const SHOW = ['lattice', 'domain', 'centres', 'mirrors', 'glides'];
  const showBits = (show) => SHOW.reduce((n, key, k) => n | (show && show[key] ? 1 << k : 0), 0);
  const showOf = (n) => Object.fromEntries(SHOW.map((key, k) => [key, !!(n & (1 << k))]));

  // The fields as text, before the capitals. Values equal to the default are left out.
  function fieldsText(design) {
    const parts = [];
    for (const [key, field, kind, fallback] of FIELDS) {
      let value = design[field];
      if (field === 'show' && value) value = showBits(value);
      if (value === undefined || value === null) continue;
      if (Array.isArray(value) && !value.length) continue;
      const text = kind.write(value);
      if (fallback !== undefined && fallback !== null && text === kind.write(fallback)) continue;
      if (/[;=]/.test(text)) continue; // would break the list (never happens with checked names)
      parts.push(`${key}=${text}`);
    }
    return parts.join(';');
  }

  const LAYOUT_FIELDS = ['layout', 'layoutRatio', 'layoutColour', 'layoutGrout', 'layoutTurn'];
  const PENROSE_FIELDS = ['penroseKind', 'penroseStart', 'penroseColour', 'monoClusters', 'monoLevel', 'hatShape', 'spectreCurves', 'penroseArcs', 'penroseAmmann', 'penroseBend', 'gridOrder', 'gridShifts', 'gridPenrose'];
  // The design without the settings its kind of pattern doesn't use, so the
  // code stays short: Penrose tilings have no motif, turn or size; an
  // Archimedean tiling has no tile shapes; only the de Bruijn grid has shifts.
  function relevant(d) {
    const g = String(d.group);
    const out = { ...d };
    const drop = (...fields) => { for (const f of fields) out[f] = undefined; };
    const penrose = g === 'penrose', hyp = g.startsWith('h-'), sph = g.startsWith('s-');
    const arch = d.motif === 'arch' && !penrose && !hyp && !sph && !g.startsWith('r-') && !g.startsWith('f-');
    if (!hyp) drop('hypCentre', 'hypView', 'hypUniform');
    if (!sph) drop('sphView', 'sphUniform');
    if (!penrose) drop(...PENROSE_FIELDS);
    else {
      drop('motif', 'arch', 'archColour', 'archMode', 'escher', 'escherShapes', 'escherBends', 'tileShapes', 'interlock', 'angle', 'size', 'strokes');
      const k = d.penroseKind;
      if (k !== 'rhombs' && k !== 'kites') drop('penroseArcs', 'penroseAmmann', 'penroseBend');
      if (k !== 'grid') drop('gridOrder', 'gridShifts', 'gridPenrose');
      if (k !== 'hats' && k !== 'spectres') drop('monoClusters', 'monoLevel');
      if (k !== 'hats') drop('hatShape');
      if (k !== 'spectres') drop('spectreCurves');
    }
    const escher = d.motif === 'escher' && !penrose && !hyp && !sph && !g.startsWith('r-') && !g.startsWith('f-');
    if (!escher) drop('escher', 'escherShapes', 'escherBends');
    else drop('arch', 'archColour', 'archMode', 'tileShapes', 'interlock', 'angle', 'size');
    if (!arch) drop('arch', 'archColour');
    else drop('tileShapes', 'interlock', 'angle', 'size');
    // A tile layout has its own settings and none of the tiles'.
    const lay = d.motif === 'lay' && !penrose && !hyp && !sph && !g.startsWith('r-') && !g.startsWith('f-');
    if (!lay) drop(...LAYOUT_FIELDS);
    else drop('arch', 'archColour', 'archMode', 'escher', 'escherShapes', 'escherBends', 'tileShapes', 'interlock', 'angle', 'size', 'colour');
    if (d.motif !== 'tiles' || hyp || sph) drop('interlock'); // hyperbolic and sphere tiles don't interlock
    if (d.motif !== 'tiles') drop('tileShapes');
    if (d.motif === '') drop('angle', 'size');
    return out;
  }

  // The code, or null if some value has a character a code can't carry.
  function encode(design) {
    const code = toCode(fieldsText(relevant(design)));
    return code === null ? null : PREFIX + code;
  }

  // The design in a code or a link (anything up to and including '#' is
  // ignored), or null. Fields that fail their checks are left out; fields
  // left out take their defaults.
  function decode(input) {
    if (typeof input !== 'string') return null;
    let code = input.trim();
    const hash = code.lastIndexOf('#');
    if (hash >= 0) code = code.slice(hash + 1);
    if (!code.startsWith(PREFIX) || code.length > MAX_CODE) return null;
    const text = fromCode(code.slice(PREFIX.length));
    if (!text || !text.startsWith('g=')) return null;
    const given = {};
    for (const part of text.split(';')) {
      const eq = part.indexOf('=');
      if (eq > 0) given[part.slice(0, eq)] = part.slice(eq + 1);
    }
    const design = {};
    for (const [key, field, kind, fallback] of FIELDS) {
      const value = key in given ? kind.read(given[key]) : undefined;
      const v = value === undefined ? fallback : value;
      design[field] = field === 'show' ? showOf(v) : (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
    }
    if (!design.group) return null;
    return design;
  }

  // A number as a link keeps it.
  const snap = (x, field) => Math.round(x * 10 ** PLACES[field]) / 10 ** PLACES[field];
  const snapView = (v) => ({ w: v.w.map((x) => Math.round(x * 1e5) / 1e5), theta: Math.round(v.theta * 1e5) / 1e5, anti: !!v.anti });

  root.Design = { encode, decode, fieldsText, toCode, fromCode, snap, snapView, snapColour, PLACES, PREFIX, CLAUDE_MOST, FIELDS, FINISH_LETTERS };
  if (typeof module === 'object') module.exports = root.Design;
})(globalThis);
