// Finishes: tiles that look like real materials (glazed ceramic, mosaic,
// marble, woods, cloth) or as if painted, drawn or printed, each tile keeping
// its shape and colour.
//
// A finish is a flat fill in the tile's colour with a texture laid over it,
// or (for the finishes made from the colour, such as the woods, pencils and
// dots) a texture made in the colour. The texture is a square bitmap that
// repeats seamlessly (all its noise is periodic), drawn in the tile's own
// frame: the move of the group that made the copy carries the texture with
// it, so with Variation 0 every copy is exactly alike and the symmetry is
// exact. Variation gives each copy its own slight colour shift, a turn of the
// texture and a shift along it, all from a hash of which copy it is, so a
// tile always looks the same from one frame to the next and nothing flickers
// when dragging.
//
// The painted and drawn finishes are done as if on one sheet: no grout, the
// paper or canvas showing where the brush or pencil missed, and each tile's
// paint spilling a little over its neighbours in places. The app paints the
// ground (see ground) and each tile then gets a slightly wobbly outline.
//
// The bitmaps depend only on the finish, their size in pixels and a little
// else (whether the colour is dark, the grout for mosaic, the colour for those
// made from it), so there are few of them and they are cached.
(function (root) {
  'use strict';

  // The menu's groups, in order.
  const GROUPS = [
    ['material', 'Materials'],
    ['wood', 'Wood'],
    ['textile', 'Textiles'],
    ['painted', 'Painted'],
    ['drawn', 'Drawn'],
    ['printed', 'Printed and cut'],
  ];
  // id, name in the menu, letter in a link (old links: w is oak, c the
  // weave, x pop art, t (the old pop print) pop art too, b (the old
  // pencil scribble) pencil hatching, l now random patterns), group, and the name in the caption when it is
  // not just the menu's name in lower case.
  const LIST = [
    { id: 'plain', name: 'Plain', letter: 'n' },
    { id: 'glazed', name: 'Glazed ceramic', letter: 'g', group: 'material' },
    { id: 'mosaic', name: 'Mosaic', letter: 'm', group: 'material' },
    { id: 'marble', name: 'Marble', letter: 's', group: 'material' },
    { id: 'glass', name: 'Stained glass', letter: 'r', group: 'material' },
    { id: 'metal', name: 'Metal panels', letter: 'mp', group: 'material', caption: 'metal panel' },
    { id: 'oak', name: 'Oak', letter: 'w', group: 'wood' },
    { id: 'pine', name: 'Pine', letter: 'i', group: 'wood' },
    { id: 'mahogany', name: 'Mahogany', letter: 'h', group: 'wood' },
    { id: 'walnut', name: 'Walnut', letter: 'u', group: 'wood' },
    { id: 'mixedwood', name: 'Mixed wood', letter: 'wm', group: 'wood' },
    { id: 'cloth', name: 'Cloth', letter: 'f', group: 'textile' },
    { id: 'weave', name: 'Weave', letter: 'c', group: 'textile' },
    { id: 'quilt', name: 'Quilt', letter: 'q', group: 'textile' },
    { id: 'felt', name: 'Felt', letter: 'fe', group: 'textile' },
    { id: 'fur', name: 'Fur', letter: 'fu', group: 'textile' },
    { id: 'watercolour', name: 'Watercolour', letter: 'a', group: 'painted' },
    { id: 'oil', name: 'Oil paint', letter: 'o', group: 'painted' },
    { id: 'pointillism', name: 'Pointillism (Seurat style)', letter: 'd', group: 'painted', caption: 'Seurat-style pointillist' },
    { id: 'mondrian', name: 'Mondrian style', letter: 'v', group: 'painted', caption: 'Mondrian-style' },
    { id: 'pencil', name: 'Pencil hatching', letter: 'p', group: 'drawn' },
    { id: 'graphite', name: 'Soft pencil shading', letter: 'e', group: 'drawn' },
    { id: 'charcoal', name: 'Charcoal', letter: 'j', group: 'drawn' },
    { id: 'patterns', name: 'Random patterns', letter: 'l', group: 'printed', caption: 'random pattern' },
    { id: 'cutpaper', name: 'Cut paper', letter: 'k', group: 'printed' },
    { id: 'comic', name: 'Pop art (comic dots)', letter: 'x', group: 'printed', caption: 'pop-art comic dot' },
    { id: 'woodcut', name: 'Woodcut', letter: 'y', group: 'printed' },
    { id: 'deco', name: 'Art deco', letter: 'ad', group: 'printed', caption: 'art deco' },
  ];
  const byId = Object.fromEntries(LIST.map((f) => [f.id, f]));
  // The finish's name in a caption ("… · oak finish").
  const caption = (id) => (byId[id] ? byId[id].caption || byId[id].name.toLowerCase() : '');

  // How much Variation 1 changes each finish: lightness (0–1), hue (degrees),
  // turn of the texture (radians, either way).
  const SPREAD = {
    glazed: { light: 0.06, hue: 5, turn: Math.PI },
    mosaic: { light: 0.06, hue: 6, turn: Math.PI },
    marble: { light: 0.07, hue: 4, turn: Math.PI },
    glass: { light: 0.08, hue: 8, turn: Math.PI },
    metal: { light: 0.05, hue: 3, turn: 0.8 },
    deco: { light: 0.03, hue: 0, turn: 0 },
    oak: { light: 0.1, hue: 3, turn: 0.4 },
    pine: { light: 0.1, hue: 3, turn: 0.4 },
    mahogany: { light: 0.1, hue: 3, turn: 0.4 },
    walnut: { light: 0.1, hue: 3, turn: 0.4 },
    mixedwood: { light: 0.1, hue: 3, turn: 0.4 },
    felt: { light: 0.06, hue: 5, turn: Math.PI },
    fur: { light: 0.06, hue: 4, turn: 0.5 },
    cloth: { light: 0.06, hue: 5, turn: 0.1 },
    weave: { light: 0.06, hue: 5, turn: 0.15 },
    quilt: { light: 0.07, hue: 6, turn: 0.3 },
    watercolour: { light: 0.09, hue: 10, turn: Math.PI },
    oil: { light: 0.07, hue: 6, turn: Math.PI },
    pointillism: { light: 0.07, hue: 0, turn: 0.4 },
    mondrian: { light: 0.03, hue: 0, turn: 0.1 },
    pencil: { light: 0.08, hue: 0, turn: 0.5 },
    graphite: { light: 0.08, hue: 0, turn: 0.5 },
    charcoal: { light: 0.08, hue: 0, turn: 0.5 },
    patterns: { light: 0.06, hue: 6, turn: Math.PI },
    cutpaper: { light: 0.06, hue: 5, turn: Math.PI },
    comic: { light: 0.04, hue: 0, turn: 0 },
    woodcut: { light: 0.04, hue: 0, turn: 0.6 },
  };
  // Finishes whose texture is made from the colour itself (not laid over it).
  // The woods are their own colour whatever the colour scheme.
  const WOOD = { oak: 1, pine: 1, mahogany: 1, walnut: 1 };
  const OWN_COLOUR = { pointillism: 1, pencil: 1, graphite: 1, charcoal: 1, comic: 1, woodcut: 1 };
  // Finishes whose texture is marks on the paper, with the paper between them
  // (so no flat colour under them).
  const MARKS = { pointillism: 1, pencil: 1, graphite: 1, charcoal: 1 };
  const DRAWN = { pencil: 1, graphite: 1, charcoal: 1 };
  const PAPER = '#f3efe4';
  // Cut paper's backing sheet: a kraft brown, so white and pale cut-outs
  // still show on it.
  const BACKING = '#c9b791';
  // The sheet under the finishes done as on one sheet: the app fills the
  // background with it instead of the grout.
  const GROUND = {
    watercolour: '#f7f4ec', oil: '#e8e1cf', pointillism: '#eee7d4',
    pencil: '#f6f3ec', graphite: '#f6f3ec', charcoal: '#efebe2',
    fur: '#6a5e54', glass: '#2a2927', cutpaper: BACKING, woodcut: '#f3ecdb', comic: '#fbf8f0', mondrian: '#161616',
  };
  const ground = (finish) => GROUND[finish] || null;

  // ---- Seeded randomness --------------------------------------------------

  // A 32-bit hash of any number of integers (or strings).
  function hash(...parts) {
    let h = 0x9e3779b9 ^ parts.length;
    for (const part of parts) {
      if (typeof part === 'string') {
        for (let k = 0; k < part.length; k++) h = mix(h, part.charCodeAt(k));
      } else h = mix(h, Math.round(part) | 0);
    }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return h >>> 0;
  }
  function mix(h, x) {
    x = Math.imul(x, 0xcc9e2d51); x = (x << 15) | (x >>> 17); x = Math.imul(x, 0x1b873593);
    h ^= x; h = (h << 13) | (h >>> 19);
    return (Math.imul(h, 5) + 0xe6546b64) | 0;
  }
  // Numbers in [0, 1) from a seed (mulberry32).
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- Periodic noise -----------------------------------------------------

  // Gradient noise on a px × py lattice that wraps round, so it repeats
  // exactly: noise(x + px, y) = noise(x, y + py) = noise(x, y). Roughly −1 to 1.
  function noise(seed, px, py = px) {
    const r = rng(seed);
    const gx = new Float32Array(px * py), gy = new Float32Array(px * py);
    for (let k = 0; k < px * py; k++) { const a = r() * 2 * Math.PI; gx[k] = Math.cos(a); gy[k] = Math.sin(a); }
    return (x, y) => {
      const x0 = Math.floor(x), y0 = Math.floor(y);
      const fx = x - x0, fy = y - y0;
      const i0 = ((x0 % px) + px) % px, j0 = ((y0 % py) + py) % py;
      const i1 = (i0 + 1) % px, j1 = (j0 + 1) % py;
      const a = gx[j0 * px + i0] * fx + gy[j0 * px + i0] * fy;
      const b = gx[j0 * px + i1] * (fx - 1) + gy[j0 * px + i1] * fy;
      const c = gx[j1 * px + i0] * fx + gy[j1 * px + i0] * (fy - 1);
      const d = gx[j1 * px + i1] * (fx - 1) + gy[j1 * px + i1] * (fy - 1);
      const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      return 1.5 * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
    };
  }

  // Several octaves of noise, as a function of (u, v) in the unit square,
  // repeating on it: px × py lattice cells at the coarsest octave.
  function fbm(seed, px, py, octaves) {
    const layers = [];
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      layers.push({ n: noise(hash(seed, o), px << o, py << o), sx: px << o, sy: py << o, amp: 0.5 ** o });
      norm += 0.5 ** o;
    }
    return (u, v) => {
      let s = 0;
      for (const l of layers) s += l.amp * l.n(u * l.sx, v * l.sy);
      return s / norm;
    };
  }

  const clamp = (x, lo = 0, hi = 1) => (x < lo ? lo : x > hi ? hi : x);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  // The shortest way round from a to b on a loop of length 1.
  const wrap = (d) => d - Math.round(d);
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // Calls fn(k, t, q) for each pixel k of an N × N bitmap (wrapping round)
  // under a stroke: middle (cx, cy), direction ang, length len, width wid,
  // bent sideways by bend (a share of half its length) in the middle. t runs
  // −1 to 1 along the stroke, q −1 to 1 across it.
  function stamp(N, cx, cy, ang, len, wid, fn, bend = 0) {
    const c = Math.cos(ang), s = Math.sin(ang), hl = len / 2, hw = wid / 2, b = bend * hl;
    const rx = Math.abs(c) * hl + Math.abs(s) * (hw + Math.abs(b)) + 1, ry = Math.abs(s) * hl + Math.abs(c) * (hw + Math.abs(b)) + 1;
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    for (let py = y0; py <= y1; py++) {
      const row = (((py % N) + N) % N) * N;
      for (let px = x0; px <= x1; px++) {
        const ex = px + 0.5 - cx, ey = py + 0.5 - cy;
        const t = (ex * c + ey * s) / hl;
        if (t <= -1 || t >= 1) continue;
        const q = (-ex * s + ey * c - b * (1 - t * t)) / hw;
        if (q <= -1 || q >= 1) continue;
        fn(row + (((px % N) + N) % N), t, q);
      }
    }
  }

  // ---- The textures --------------------------------------------------------

  // Each texture is an N × N RGBA bitmap that repeats, laid over the tile's
  // colour. Most are a tone from −1 (black over it) to 1 (white over it).
  const SEEDS = {
    glazed: 11, mosaic: 23, oak: 37, pine: 131, mahogany: 137, walnut: 139, marble: 41, weave: 53, cloth: 149, felt: 181, fur: 191,
    watercolour: 67, oil: 79, quilt: 83, pencil: 97, graphite: 151, charcoal: 163,
    metal: 193, deco: 197, patterns: 101, cutpaper: 107, comic: 113, woodcut: 167, glass: 179, mondrian: 173, pointillism: 127,
  };

  function toneTexture(N, toneAt, darkRgb = [0, 0, 0]) {
    const data = new Uint8ClampedArray(N * N * 4);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const t = clamp(toneAt((x + 0.5) / N, (y + 0.5) / N, x, y), -1, 1);
        const k = (y * N + x) * 4;
        if (t >= 0) { data[k] = 255; data[k + 1] = 252; data[k + 2] = 246; data[k + 3] = t * 255; } else { data[k] = darkRgb[0]; data[k + 1] = darkRgb[1]; data[k + 2] = darkRgb[2]; data[k + 3] = -t * 255; }
      }
    }
    return data;
  }

  // Marks in one colour, as much of them as `amount` (0–1 per pixel) says,
  // with the paper (transparent) between.
  function marksTexture(N, amount, rgb) {
    const data = new Uint8ClampedArray(N * N * 4);
    for (let k = 0; k < N * N; k++) {
      data[4 * k] = rgb[0]; data[4 * k + 1] = rgb[1]; data[4 * k + 2] = rgb[2];
      data[4 * k + 3] = clamp(amount[k]) * 255;
    }
    return data;
  }

  // A pencil (or crayon) for a colour: a darker, stronger version of it, and
  // how much of the paper it has to cover to give the colour from further off.
  const SHEET = [246, 243, 236];
  function pencilFor(colour, dark) {
    const lead = colour.map((c) => c * dark);
    let num = 0, den = 0;
    for (let ch = 0; ch < 3; ch++) { num += (SHEET[ch] - colour[ch]) * (SHEET[ch] - lead[ch]); den += (SHEET[ch] - lead[ch]) ** 2; }
    return { lead, cover: clamp(num / (den || 1), 0.05, 1) };
  }

  // Natural colours of the woods (earlywood, latewood) and how their grain looks.
  const WOODS = {
    // late: where in each ring the darker latewood starts, and over how much it darkens.
    pine: { warp: 1.2, early: [238, 212, 162], late: [200, 136, 72], rings: 24, late0: 0.7, soft: 0.06, pores: 0, rays: 0, stripe: 0, streak: 0, knots: 1 },
    oak: { warp: 0.8, early: [214, 176, 124], late: [166, 120, 72], rings: 36, late0: 0.55, soft: 0.25, pores: 1, rays: 1, stripe: 0, streak: 0, knots: 0 },
    mahogany: { warp: 1.6, early: [160, 80, 46], late: [126, 54, 33], rings: 44, late0: 0.45, soft: 0.4, pores: 0.5, rays: 0, stripe: 1, streak: 0, knots: 0 },
    walnut: { warp: 0.9, early: [126, 90, 62], late: [80, 53, 38], rings: 30, late0: 0.5, soft: 0.35, pores: 0.45, rays: 0, stripe: 0, streak: 1, knots: 0 },
  };

  // A board of wood, grain along x: growth rings across it, bent in long
  // sweeps where the saw cut through them at a slant, each ring a little
  // darker or paler than the next; thousands of fine fibres along the grain;
  // the colour drifting warmer and cooler, lighter and darker over the
  // board; and the wood's own pores, stripes, streaks or knots. In the wood's
  // own colours (the colour scheme does not count).
  function woodMaker(kind) {
    const W = WOODS[kind];
    return (N) => {
      const s = SEEDS[kind];
      // Everything in wood is drawn out along the grain: the noise has few
      // cells along it (u) and many across (v).
      const warp = fbm(s, 1, 2, 3), warp2 = fbm(s + 1, 1, 5, 3), spacing = fbm(s + 7, 1, 10, 2);
      const across = Math.max(32, Math.min(512, N >> 1));
      const fibre = fbm(s + 2, 3, across, 2), hair = fbm(s + 8, 8, Math.min(1024, N), 1);
      const pores = fbm(s + 3, 24, 220, 1), stripe = fbm(s + 4, 1, 3, 2), streaks = fbm(s + 5, 2, 10, 3), flecks = fbm(s + 6, 90, 30, 1);
      const drift = fbm(s + 9, 2, 3, 3), warmth = fbm(s + 10, 1, 4, 2);
      const r = rng(hash(s, 7));
      const phase = r() * 2 * Math.PI;
      const knots = [];
      for (let k = 0; k < W.knots; k++) knots.push({ x: r(), y: r(), size: 0.012 + 0.008 * r() });
      const data = new Uint8ClampedArray(N * N * 4);
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const u = (x + 0.5) / N, v = (y + 0.5) / N;
          let ring = (W.rings / 2) * v + W.warp * (0.45 * warp(u, v) + 0.07 * warp2(u, v) + 0.5 * spacing(u, v)) + 0.25 * Math.sin(2 * Math.PI * u + phase) * (0.5 + 0.5 * Math.sin(2 * Math.PI * v));
          let knot = 0;
          for (const kn of knots) {
            const dx = wrap(u - kn.x) * 0.5, dy = wrap(v - kn.y);
            const q = (dx * dx + dy * dy) / (kn.size * kn.size);
            ring += 1.6 * Math.exp(-q / 5) * Math.sign(dy || 1) * (1 - Math.exp(-q));
            knot = Math.max(knot, Math.exp(-q * 1.6));
          }
          const idx = Math.floor(ring), f = ring - idx;
          // Rings differ: some years grew darker latewood than others.
          const strength = 0.5 + 0.5 * ((hash(s, ((idx % 997) + 997) % 997) % 1000) / 1000);
          const late = strength * smooth(W.late0, W.late0 + W.soft, f) * (1 - smooth(0.975, 1, f));
          const rgb = lerp3(W.early, W.late, late);
          const fib = fibre(u, v), hr = hair(u, v);
          let tone = 1 + 0.09 * drift(u, v) + 0.14 * fib + 0.12 * hr;
          if (W.pores) tone -= W.pores * 0.3 * smooth(0.3, 0.6, pores(u, v)) * (1 - 0.6 * late);
          if (W.stripe) tone += W.stripe * 0.07 * Math.sin(2 * Math.PI * 5 * v + 2.5 * stripe(u, v));
          if (W.streak) tone -= W.streak * 0.18 * smooth(0.2, 0.6, streaks(u, v));
          if (W.rays) tone += 0.06 * smooth(0.5, 0.7, flecks(u, v));
          const w = warmth(u, v);
          rgb[0] *= 1 + 0.04 * w; rgb[2] *= 1 - 0.07 * w;
          const out = knot ? lerp3(rgb, [92, 52, 26], 0.85 * knot) : rgb;
          const k = (y * N + x) * 4;
          for (let ch = 0; ch < 3; ch++) data[k + ch] = out[ch] * tone;
          data[k + 3] = 255;
        }
      }
      return data;
    };
  }

  const MAKERS = {
    // Brushed metal: fine streaks all one way, a few longer scratches, and a
    // faint cloudiness from the rolling. Its sheen, bevel and rivets are
    // drawn per panel (see edges).
    metal(N) {
      const s = SEEDS.metal;
      const streak = fbm(s, 2, 90, 2), fine = fbm(s + 1, 6, 160, 1), cloud = fbm(s + 2, 3, 3, 3);
      const T = new Float32Array(N * N);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; T[y * N + x] = 0.13 * streak(u, v) + 0.07 * fine(u, v) + 0.05 * cloud(u, v); }
      const r = rng(hash(s, 3));
      for (let n = 0; n < Math.round(N / 6); n++) {
        const lift = r() < 0.5 ? 0.12 : -0.1;
        stamp(N, r() * N, r() * N, (r() - 0.5) * 0.08, N * (0.1 + 0.3 * r()), 0.9, (k) => { T[k] += lift; });
      }
      return toneTexture(N, (u, v, x, y) => T[y * N + x]);
    },

    // Art deco: smooth lacquer; the sunburst and gold lines are drawn per
    // tile (see edges).
    deco(N) {
      const fine = fbm(SEEDS.deco, 24, 24, 1);
      return toneTexture(N, (u, v) => 0.02 * fine(u, v));
    },

    // A faint cloudiness in the glaze and a few pinholes; the shine is drawn
    // per tile (see edges).
    glazed(N, { dark }) {
      const cloud = fbm(SEEDS.glazed, 3, 3, 4), fine = fbm(SEEDS.glazed + 1, 48, 48, 1);
      const s = dark ? 1 : -1;
      return toneTexture(N, (u, v) => s * 0.05 * cloud(u, v) + 0.025 * fine(u, v));
    },

    // Cathedral glass: its tint uneven, in clouds and faint streaks from the
    // way it was rolled, with seeds (small bubbles: a bright spot with a dark
    // rim) here and there.
    glass(N) {
      const s = SEEDS.glass;
      const cloud = fbm(s, 2, 2, 4), streak = fbm(s + 1, 2, 10, 3), fine = fbm(s + 2, 40, 40, 1);
      const r = rng(hash(s, 3));
      const seeds = [];
      for (let k = 0; k < 70; k++) seeds.push({ x: r(), y: r(), rad: 0.003 + 0.007 * r() * r() });
      return toneTexture(N, (u, v) => {
        let t = 0.16 * cloud(u, v) + 0.06 * streak(u, v) + 0.02 * fine(u, v);
        for (const b of seeds) {
          const d = Math.hypot(wrap(u - b.x), wrap(v - b.y)) / b.rad;
          if (d < 1.3) t += d < 0.55 ? 0.45 * (1 - d / 0.55) : d < 1 ? -0.25 : -0.25 * (1.3 - d) / 0.3;
        }
        return t;
      });
    },

    // Felt: no weave, just fibres matted every which way, short and fine,
    // with soft clouds where it is thicker or thinner.
    felt(N) {
      const s = SEEDS.felt;
      const r = rng(hash(s, 1));
      const T = new Float32Array(N * N);
      const cloud = fbm(s, 4, 4, 3), fuzz = fbm(s + 1, 64, 64, 2);
      const count = Math.round(N * N / 14);
      for (let n = 0; n < count; n++) {
        const tone = (r() - 0.5) * 0.34;
        stamp(N, r() * N, r() * N, r() * Math.PI, 3 + 6 * r(), 0.9 + 0.4 * r(), (k, t, q) => { T[k] += (tone - T[k]) * 0.5 * (1 - q * q); }, (r() - 0.5) * 0.8);
      }
      return toneTexture(N, (u, v, x, y) => 0.1 * cloud(u, v) + 0.08 * fuzz(u, v) + T[y * N + x]);
    },

    // Fur: long fine hairs lying mostly one way, in clumps that swirl a
    // little, each dark at the root and catching the light at its tip.
    fur(N) {
      const s = SEEDS.fur;
      const r = rng(hash(s, 1));
      const flow = fbm(s, 3, 3, 3), clump = fbm(s + 1, 10, 10, 2), under = fbm(s + 2, 48, 48, 2);
      // A dark underfur, never flat, where no hair lies on top.
      const T = new Float32Array(N * N);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) T[y * N + x] = -0.38 + 0.16 * under(x / N, y / N);
      // Dense enough that hairs cover nearly every pixel, several deep.
      const count = Math.round(N * N / 7);
      for (let n = 0; n < count; n++) {
        const x = r() * N, y = r() * N;
        const ang = 0.35 + 0.5 * flow(x / N, y / N) + (r() - 0.5) * 0.2;
        const len = N * (0.06 + 0.05 * r()), lift = 0.14 * clump(x / N, y / N) + (r() - 0.5) * 0.08;
        stamp(N, x, y, ang, len, 0.8 + 0.6 * r(), (k, t, q) => {
          const tt = (t + 1) / 2;
          // Rounded across the hair: its middle catches the light.
          T[k] = -0.3 + 0.62 * tt * tt * (1 - 0.5 * q * q) + lift;
        }, (r() - 0.5) * 0.3);
      }
      return toneTexture(N, (u, v, x, y) => T[y * N + x]);
    },

    // Small square chips set in rows, with grout between them, each a little
    // lighter or darker, warmer or cooler, and slightly domed.
    mosaic(N, { grout = [230, 225, 215] }) {
      const G = 10; // chips along the repeat
      const jit = [];
      for (let j = 0; j < G; j++) {
        for (let i = 0; i < G; i++) {
          const r = rng(hash(SEEDS.mosaic, i, j));
          jit.push({ x: i + 0.5 + (r() - 0.5) * 0.14, y: j + 0.5 + (r() - 0.5) * 0.14, tone: (r() - 0.5) * 0.34, warm: r() - 0.5, tilt: (r() - 0.5) * 0.12, gloss: r() < 0.5 });
        }
      }
      const grain = fbm(SEEDS.mosaic + 1, 40, 40, 2);
      const data = new Uint8ClampedArray(N * N * 4);
      const pix = G / N; // a pixel, in chips
      const gw = 0.08; // half the grout, in chips
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const u = ((x + 0.5) / N) * G, v = ((y + 0.5) / N) * G;
          const ci = Math.floor(u), cj = Math.floor(v);
          let d1 = 9, d2 = 9, best = null, bx = 0, by = 0;
          for (let dj = -1; dj <= 1; dj++) {
            for (let di = -1; di <= 1; di++) {
              const ii = ((ci + di) % G + G) % G, jj = ((cj + dj) % G + G) % G;
              const p = jit[jj * G + ii];
              const px = p.x + (ci + di - ii), py = p.y + (cj + dj - jj);
              // Turned square distance, so the chips come out square.
              const ex = u - px, ey = v - py;
              const c = Math.cos(p.tilt), s = Math.sin(p.tilt);
              const d = Math.max(Math.abs(c * ex + s * ey), Math.abs(-s * ex + c * ey));
              if (d < d1) { d2 = d1; d1 = d; best = p; bx = px; by = py; } else if (d < d2) d2 = d;
            }
          }
          const edge = (d2 - d1) / 2; // distance to the chip's edge, in chips
          // Each chip's edges round off: lit on the sides facing the light
          // (upper left), shadowed on the others. Some chips are glazed, with
          // a small sharp glint; the rest matt, with a little more grain.
          const wx = u - bx, wy = v - by;
          const c = Math.cos(best.tilt), s = Math.sin(best.tilt);
          const qx = c * wx + s * wy, qy = -s * wx + c * wy;
          const side = Math.abs(qx) > Math.abs(qy) ? -Math.sign(qx) * 0.6 : -Math.sign(qy) * 0.8;
          const rim = 1 - smooth(0, 0.16, edge);
          let t = best.tone + 0.42 * side * rim - 0.06 * rim + (best.gloss ? 0.02 : 0.07) * grain(u / G, v / G);
          if (best.gloss) t += 0.5 * smooth(0.13, 0.04, Math.hypot(qx + 0.17, qy + 0.17)) + 0.08 * smooth(0.5, 0, Math.hypot(qx + 0.1, qy + 0.1));
          const k = (y * N + x) * 4;
          let r, g, b, a;
          if (t >= 0) { r = 255; g = 250 - 30 * best.warm; b = 240 - 60 * best.warm; a = t; } else { r = 20 + 30 * best.warm; g = 15; b = 10 - 20 * best.warm; a = -t; }
          // Then grout over it, smoothed over a pixel.
          const ga = clamp((gw - edge) / pix + 0.5);
          const A = a * (1 - ga) + ga;
          data[k] = (r * a * (1 - ga) + grout[0] * ga) / (A || 1);
          data[k + 1] = (g * a * (1 - ga) + grout[1] * ga) / (A || 1);
          data[k + 2] = (b * a * (1 - ga) + grout[2] * ga) / (A || 1);
          data[k + 3] = A * 255;
        }
      }
      return data;
    },

    // Veins from turbulence, two sets, and a cloudy mottle.
    marble(N, { dark }) {
      const s = SEEDS.marble;
      const turb = fbm(s, 2, 2, 4), turb2 = fbm(s + 1, 3, 3, 4), mottle = fbm(s + 2, 3, 3, 4), cloud = fbm(s + 3, 2, 2, 3);
      const sign = dark ? 1 : -1;
      return toneTexture(N, (u, v) => {
        const w1 = Math.sin(2 * Math.PI * (u + v) + 3.5 * turb(u, v));
        const w2 = Math.sin(2 * Math.PI * (2 * u - v) + 4.5 * turb2(u, v));
        const a1 = 1 - Math.abs(w1), a2 = 1 - Math.abs(w2);
        const vein = 0.26 * a1 ** 3 + 0.22 * a1 ** 14, fine = 0.1 * a2 ** 5 + 0.12 * a2 ** 22;
        const m = mottle(u, v), c = cloud(u, v);
        return sign * (vein + fine + 0.12 * smooth(0, 0.6, c)) + 0.06 * m;
      }, [40, 42, 48]);
    },

    oak: woodMaker('oak'),
    pine: woodMaker('pine'),
    mahogany: woodMaker('mahogany'),
    walnut: woodMaker('walnut'),

    // Fine cloth: a plain weave of thin threads (about 2½ pixels each), the
    // weft a little paler than the warp, some threads thicker (slubs), a
    // little fuzz, and soft creases.
    cloth(N) {
      const s = SEEDS.cloth;
      const W = Math.max(8, Math.min(128, 2 * Math.round(N / 5)));
      const r = rng(hash(s, 1));
      const warpTone = [], weftTone = [];
      for (let k = 0; k < W; k++) { warpTone.push((r() - 0.5) * 0.1 + (r() < 0.08 ? 0.08 : 0)); weftTone.push((r() - 0.5) * 0.1 + (r() < 0.08 ? 0.08 : 0)); }
      const fuzz = fbm(s + 1, 96, 96, 1), along = fbm(s + 2, W, 6, 1), along2 = fbm(s + 3, 6, W, 1), fold = fbm(s + 4, 2, 2, 3);
      const e = 0.01;
      return toneTexture(N, (u, v) => {
        const a = u * W, b = v * W;
        const ci = Math.floor(a), cj = Math.floor(b);
        const fa = a - ci, fb = b - cj;
        const warpOnTop = (ci + cj) % 2 === 0;
        const across = warpOnTop ? fa : fb;
        let t = -0.24 + 0.36 * Math.sin(Math.PI * across) ** 0.6;
        t += warpOnTop ? warpTone[ci] + 0.06 * along(u, v) : 0.07 + weftTone[cj] + 0.06 * along2(u, v);
        t -= 0.08 * (1 - smooth(0, 0.14, Math.min(across, 1 - across)));
        t += 0.035 * fuzz(u, v);
        // Creases: lit from one side.
        t += 0.9 * (fold(u + e, v + e) - fold(u - e, v - e));
        return t;
      });
    },

    // A weave of broad strands, like cane: across and down, rounded, in a 2/2
    // twill, with a little unevenness along them.
    weave(N) {
      const W = 32; // strands along the repeat, each way (even, so it repeats)
      const s = SEEDS.weave;
      const fluffA = fbm(s, 8, W * 2, 2), fluffB = fbm(s + 1, W * 2, 8, 2);
      const slub = [];
      const r = rng(hash(s, 5));
      for (let k = 0; k < 2 * W; k++) slub.push((r() - 0.5) * 0.16);
      return toneTexture(N, (u, v) => {
        const a = u * W, b = v * W;
        const ci = Math.floor(a), cj = Math.floor(b);
        const fa = a - ci, fb = b - cj;
        const m = (((ci - cj) % 4) + 4) % 4;
        const downOnTop = m < 2;
        const across = downOnTop ? fa : fb, along = downOnTop ? fb : fa;
        const round = Math.sin(Math.PI * across);
        const runStart = downOnTop ? m === 1 : m === 2;
        const pos = (runStart ? along : 1 + along) / 2;
        let t = -0.28 + 0.4 * round ** 0.7 - 0.22 * (1 - Math.sin(Math.PI * pos)) ** 4;
        t += downOnTop ? slub[ci] + 0.08 * fluffA(u, v) : slub[W + cj] + 0.08 * fluffB(u, v);
        t -= 0.08 * (1 - smooth(0, 0.1, Math.min(across, 1 - across)));
        return t;
      });
    },

    // A cotton patch: gingham, polka dots or a tiny flower print (print 0, 1
    // or 2) in light and dark versions of the tile's colour, on a fine weave.
    quilt(N, { dark, print = 0 }) {
      const s = SEEDS.quilt;
      const weave = fbm(s, 64, 64, 1), soft = fbm(s + 1, 3, 3, 2);
      const sign = dark ? 1 : -1;
      const K = 8;
      return toneTexture(N, (u, v) => {
        let t = 0;
        if (print === 0) {
          const a = (u * K) % 1 < 0.5, b = (v * K) % 1 < 0.5;
          t = a && b ? -0.26 : a || b ? 0.05 : 0.42;
        } else if (print === 1) {
          const row = Math.floor(v * K);
          const x = (u * K + (row % 2) * 0.5) % 1 - 0.5, y = (v * K) % 1 - 0.5;
          t = 0.36 * smooth(0.24, 0.2, Math.hypot(x, y)) - 0.04;
        } else {
          const k = K * 1.5;
          const row = Math.floor(v * k);
          const x = (u * k + (row % 2) * 0.5) % 1 - 0.5, y = (v * k) % 1 - 0.5;
          const d = Math.hypot(x, y), a = Math.atan2(y, x);
          const petal = 0.2 + 0.12 * Math.cos(5 * a + row);
          t = d < 0.07 ? sign * 0.4 : 0.38 * smooth(petal + 0.03, petal - 0.02, d) - 0.05;
        }
        return t + 0.06 * weave(u, v) + 0.03 * soft(u, v);
      });
    },

    // A wash that settles unevenly: paler where it thinned, darker tide lines
    // where blooms dried, and pigment settled in the paper's hollows.
    watercolour(N) {
      const s = SEEDS.watercolour;
      const wash = fbm(s, 2, 2, 5), bloom = fbm(s + 1, 3, 3, 4), paper = fbm(s + 2, 40, 40, 2), tooth = fbm(s + 3, 110, 110, 1);
      return toneTexture(N, (u, v) => {
        const w = wash(u, v), b = bloom(u, v);
        let t = 0.06 + 0.32 * smooth(-0.25, 0.6, w);
        t -= 0.2 * Math.exp(-(((b - 0.18) / 0.04) ** 2));
        t -= 0.1 * smooth(0.2, 0.6, b);
        t -= 0.1 * smooth(0.05, 0.6, tooth(u, v));
        t += 0.04 * paper(u, v);
        return t;
      });
    },

    // Brush strokes, mostly one way with some across: each made of bristle
    // streaks, loaded at the start and breaking up where the brush ran dry,
    // with the paint ridged at its sides; the ridges lit from the upper left.
    oil(N) {
      const s = SEEDS.oil;
      const r = rng(hash(s, 3));
      const tone = new Float32Array(N * N), H = new Float32Array(N * N);
      const base = fbm(s, 3, 3, 3);
      const K = Math.max(8, Math.round(N / 5)); // canvas threads along the repeat
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) tone[y * N + x] = 0.07 * base((x + 0.5) / N, (y + 0.5) / N);
      const B = 26;
      const br = new Float32Array(B);
      for (let n = 0; n < 300; n++) {
        const cx = r() * N, cy = r() * N;
        const ang = (r() < 0.75 ? 0.35 : -1.0) + (r() - 0.5) * 0.5;
        const len = N * (0.14 + 0.18 * r()), wid = N * (0.05 + 0.05 * r());
        const paint = (r() - 0.5) * 0.36;
        const load = 0.5 + 0.45 * r();
        for (let k = 0; k < B; k++) br[k] = 0.3 + 0.7 * r();
        stamp(N, cx, cy, ang, len, wid, (k, t, q) => {
          const tt = (t + 1) / 2, aq = Math.abs(q);
          // Bristle by bristle, blended between neighbours.
          const bq = (q + 1) / 2 * (B - 1), bi = Math.min(B - 2, bq | 0), bf = bq - bi;
          const b = br[bi] + (br[bi + 1] - br[bi]) * bf;
          const dry = smooth(load, 1, tt);
          if (b < dry * 1.05) return;
          // Soft sides, a rounded start where the brush touched down.
          const start = smooth(0, 0.12, tt);
          const cov = smooth(1, 0.55, aq / Math.max(0.35, Math.sqrt(start))) * smooth(0, 0.04, tt);
          if (cov <= 0) return;
          const h = 0.45 * b + 0.6 * smooth(0.7, 0.98, aq) * (1 - dry) + 0.5 * smooth(0, 0.06, tt) * (1 - smooth(0.06, 0.2, tt));
          H[k] += (h - H[k]) * cov;
          tone[k] += (paint * (1 - 0.4 * tt) + 0.2 * (b - 0.65) - tone[k]) * cov;
        }, (r() - 0.5) * 0.25);
      }
      // Soften the heights a little, then light them.
      const at = (x, y) => H[(((y % N) + N) % N) * N + (((x % N) + N) % N)];
      return toneTexture(N, (u, v, x, y) => {
        const hx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)) / 8;
        const hy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)) / 8;
        const lit = (0.6 * hx + 0.8 * hy) * 1.7;
        const weave = Math.sin(2 * Math.PI * u * K) * Math.sin(2 * Math.PI * v * K);
        return tone[y * N + x] - lit + (lit < -0.12 ? 0.08 : 0) + 0.025 * weave;
      });
    },

    // Seurat's way: small dabs of a few strong colours side by side, which
    // the eye mixes from further off. Each colour is made of the two pure
    // colours either side of its hue, dabs of its own hue, a few of the
    // opposite hue, and cream for light colours or deep blue for dark ones,
    // with the canvas showing between. Made per colour.
    pointillism(N, { colour = [128, 128, 128] }) {
      const s = SEEDS.pointillism;
      const [h, sat, l] = toHsl(colour);
      const HUES = [0, 28, 52, 105, 165, 215, 260, 305, 360];
      let a = 0;
      while (a < HUES.length - 2 && HUES[a + 1] <= h) a++;
      const w1 = (h - HUES[a]) / (HUES[a + 1] - HUES[a]);
      const li = clamp(l, 0.3, 0.7);
      const pW = clamp((l - 0.5) * 1.6) * 0.7;
      const pD = clamp((0.42 - l) * 1.8) * 0.55;
      const pC = 0.05 + 0.14 * (1 - sat);
      const cream = [250, 243, 220];
      // About eight texture pixels a dab, so the dabs stay fine on screen.
      const G = Math.max(24, Math.round(N / 8));
      const cell = N / G;
      const data = new Uint8ClampedArray(N * N * 4);
      for (let layer = 0; layer < 3; layer++) {
        for (let j = 0; j < G; j++) {
          for (let i = 0; i < G; i++) {
            const r = rng(hash(s, layer, i, j));
            const cx = (i + 0.5 + (r() - 0.5) * 0.9) * cell, cy = (j + 0.5 + (r() - 0.5) * 0.9) * cell;
            const p = r();
            let c;
            if (p < pW) c = lerp3(cream, fromHsl([h, sat, 0.85]), 0.25 * r());
            else if (p < pW + pD) c = r() < 0.6 ? fromHsl([235 + (r() - 0.5) * 30, 0.55, 0.2 + 0.08 * r()]) : fromHsl([h, Math.max(sat, 0.4), 0.18]);
            else if (p < pW + pD + pC) c = fromHsl([h + 180 + (r() - 0.5) * 30, 0.7, li]);
            else if (r() < 0.35) c = fromHsl([h + (r() - 0.5) * 8, clamp(sat * 1.15 + 0.1), clamp(li + (r() - 0.5) * 0.16)]);
            else c = fromHsl([r() < w1 ? HUES[a + 1] : HUES[a], 0.8, clamp(li + (r() - 0.5) * 0.14)]);
            const rx = cell * (0.4 + 0.12 * r()), ry = rx * 0.68, ang = 0.6 + (r() - 0.5) * 0.7;
            const ca = Math.cos(ang), sa = Math.sin(ang);
            const reach = Math.ceil(rx) + 1;
            for (let dy = -reach; dy <= reach; dy++) {
              for (let dx = -reach; dx <= reach; dx++) {
                const px = Math.floor(cx) + dx, py = Math.floor(cy) + dy;
                const ex = px + 0.5 - cx, ey = py + 0.5 - cy;
                const e = Math.hypot((ex * ca + ey * sa) / rx, (-ex * sa + ey * ca) / ry);
                const cov = clamp((1 - e) * rx * 0.8 + 0.5);
                if (cov <= 0) continue;
                const k = ((((py % N) + N) % N) * N + (((px % N) + N) % N)) * 4;
                if (data[k + 3] === 0) { data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = cov * 255; continue; }
                for (let ch = 0; ch < 3; ch++) data[k + ch] += (c[ch] - data[k + ch]) * cov;
                data[k + 3] = Math.max(data[k + 3], cov * 255);
              }
            }
          }
        }
      }
      return data;
    },

    // Flat, matte paint with faint brush marks, for the Mondrian style.
    mondrian(N) {
      const s = SEEDS.mondrian;
      const brushA = fbm(s, 2, 24, 3), brushB = fbm(s + 1, 24, 2, 3), uneven = fbm(s + 2, 2, 2, 3), fibre = fbm(s + 3, 80, 80, 1);
      return toneTexture(N, (u, v) => 0.045 * (u < 0.5 ? brushA(u, v) : brushB(u, v)) + 0.03 * uneven(u, v) + 0.02 * fibre(u, v));
    },

    // Hatching by hand: lines a few pixels apart, each a run of strokes that
    // start firm and flick off, a little bent and not quite parallel, crossed
    // by a second and third set for darker colours. In the tile's colour.
    pencil(N, { colour = [128, 128, 128] }) {
      const s = SEEDS.pencil;
      const { lead, cover } = pencilFor(colour, 0.66);
      const tooth = fbm(s + 1, 128, 128, 1);
      const A = new Float32Array(N * N);
      const r = rng(hash(s, ...colour.map(Math.round)));
      const sets = cover > 0.72 ? 3 : cover > 0.38 ? 2 : 1;
      // Each set along a direction with whole-number steps, so that its lines
      // close up on the repeat.
      const dirs = [[1, 1], [1, -1], [3, 1]];
      const gap = 3.4 + 4.6 * (1 - cover) * (sets === 1 ? 1 : 1.25);
      const width = 1.2 + 0.5 * cover;
      for (let f = 0; f < sets; f++) {
        const [dx, dy] = dirs[f];
        const len = Math.hypot(dx, dy);
        const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
        const period = N / len;
        const lines = Math.max(1, Math.round(period / gap));
        const step = period / lines;
        for (let i = 0; i < lines; i++) {
          const o = i * step + (r() - 0.5) * step * 0.45;
          let t = r() * 30;
          const end = t + N * len;
          while (t < end) {
            const seg = 10 + 28 * r();
            const mid = t + seg / 2;
            const cx = nx * o + ux * mid, cy = ny * o + uy * mid;
            const pressure = (0.5 + 0.5 * r()) * (0.6 + 0.4 * cover);
            stamp(N, cx, cy, Math.atan2(uy, ux) + (r() - 0.5) * 0.09, seg, width + 1.4, (k, tt, q) => {
              const prof = smooth(-1, -0.8, tt) * (1 - 0.75 * smooth(0.3, 1, tt));
              const v = pressure * prof * smooth(1, 0.3, Math.abs(q));
              A[k] = 1 - (1 - A[k]) * (1 - v);
            }, (r() - 0.5) * 0.05);
            t += seg + (r() < 0.35 ? 1 + 5 * r() : -1.5);
          }
        }
      }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; A[k] *= 0.55 + 0.45 * clamp(0.5 + tooth((x + 0.5) / N, (y + 0.5) / N)); }
      return marksTexture(N, A, lead);
    },

    // Soft pencil shading: a smooth tone of graphite caught on the paper's
    // grain (the hollows stay paler), smudged unevenly, with faint broad
    // strokes in it. In the tile's colour.
    graphite(N, { colour = [128, 128, 128] }) {
      const s = SEEDS.graphite;
      const { lead, cover } = pencilFor(colour, 0.6);
      const tooth = fbm(s + 1, 128, 128, 1), smudge = fbm(s + 2, 3, 3, 3), broad = fbm(s + 3, 3, 36, 2);
      const A = new Float32Array(N * N);
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const u = (x + 0.5) / N, v = (y + 0.5) / N;
          let a = cover * (0.88 + 0.28 * smudge(u, v) + 0.2 * broad(u, v));
          a *= smooth(-0.6 - 0.6 * cover, 0.35, tooth(u, v));
          A[y * N + x] = a;
        }
      }
      return marksTexture(N, A, lead);
    },

    // Charcoal: broad, grainy strokes from the side of the stick, mostly one
    // way, crossed for dark colours, with smudges; how dark it goes follows
    // how dark the colour is (charcoal has no colour of its own).
    charcoal(N, { colour = [128, 128, 128] }) {
      const s = SEEDS.charcoal;
      const lum = (0.299 * colour[0] + 0.587 * colour[1] + 0.114 * colour[2]) / 255;
      const cover = clamp((0.95 - lum) / 0.85) ** 0.9;
      const tooth = fbm(s + 1, 110, 110, 1), smudge = fbm(s + 2, 3, 3, 3), rag = fbm(s + 3, 40, 40, 1);
      const A = new Float32Array(N * N);
      const r = rng(hash(s, Math.round(cover * 100)));
      const want = cover * N * N * 1.6;
      let done = 0;
      while (done < want) {
        const wid = 6 + 9 * r(), len = 22 + 50 * r();
        const ang = (cover > 0.55 && r() < 0.35 ? -0.85 : 0.75) + (r() - 0.5) * 0.4;
        const alpha = 0.18 + 0.22 * r();
        const cx = r() * N, cy = r() * N;
        stamp(N, cx, cy, ang, len, wid, (k, t, q) => {
          const x = k % N, y = (k - x) / N;
          const edge = Math.abs(q) + 0.35 * rag(x / N, y / N);
          const v = alpha * smooth(1.05, 0.55, edge) * smooth(-1, -0.6, t) * smooth(1, 0.7, t);
          A[k] = 1 - (1 - A[k]) * (1 - v);
        }, (r() - 0.5) * 0.15);
        done += wid * len * alpha;
      }
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const u = (x + 0.5) / N, v = (y + 0.5) / N, k = y * N + x;
          let a = A[k] * smooth(-0.45, 0.45, tooth(u, v) + 0.7 * A[k] - 0.25);
          a += 0.2 * cover * clamp(0.5 + smudge(u, v));
          A[k] = a;
        }
      }
      return marksTexture(N, A, [34, 31, 33]);
    },

    // Random patterns: each tile shape filled with one of spots, stripes,
    // zigzags, wavy lines, checks or a gingham grid (print 0 to 5), in a
    // lighter tint on dark colours and a darker one on light colours. Drawn
    // smooth by sampling each pixel four times.
    patterns(N, { print = 0, dark }) {
      const s = SEEDS.patterns;
      const K = [8, 10, 6, 8, 6, 8][print % 6] + 2 * (hash(s, print) % 2);
      const tint = dark ? 0.32 : -0.3;
      const fr = (x) => x - Math.floor(x);
      const at = (u, v) => {
        const x = u * K, y = v * K;
        switch (print % 6) {
          case 0: { // spots, offset rows
            const row = Math.floor(y), fx = fr(x + (row % 2) * 0.5) - 0.5, fy = fr(y) - 0.5;
            return Math.hypot(fx, fy) < 0.27 ? 1 : 0;
          }
          case 1: return fr(x) < 0.42 ? 1 : 0; // stripes
          case 2: { // zigzag
            const tri = Math.abs(fr(x) * 2 - 1);
            return fr(y + 0.6 * tri) < 0.34 ? 1 : 0;
          }
          case 3: return fr(y + 0.22 * Math.sin(2 * Math.PI * u * Math.max(2, K / 3))) < 0.36 ? 1 : 0; // wavy lines
          case 4: return (Math.floor(x) + Math.floor(y)) % 2 ? 1 : 0; // checks
          default: { // gingham: two sets of bands, darker where they cross
            const a = fr(x) < 0.38 ? 1 : 0, b = fr(y) < 0.38 ? 1 : 0;
            return 0.55 * (a + b);
          }
        }
      };
      const q = 0.25 / N;
      return toneTexture(N, (u, v) => tint * 0.25 * (at(u - q, v - q) + at(u + q, v - q) + at(u - q, v + q) + at(u + q, v + q)));
    },

    // Coloured paper: flat and matte, with its fibres just showing.
    cutpaper(N) {
      const s = SEEDS.cutpaper;
      const uneven = fbm(s + 1, 2, 2, 3), fibre = fbm(s + 2, 80, 80, 1), long = fbm(s + 3, 30, 120, 1);
      return toneTexture(N, (u, v) => 0.025 * uneven(u, v) + 0.03 * fibre(u, v) + 0.02 * long(u, v));
    },

    // Pop art, comic-book printing: light and middling colours as Ben-Day
    // dots of a strong ink on white, all the same size in a tile, in even
    // rows; dark colours printed solid. Made per colour.
    comic(N, { colour = [128, 128, 128], print = 0 }) {
      const [h, sat, l] = toHsl(colour);
      const paper = [252, 249, 240];
      const data = new Uint8ClampedArray(N * N * 4);
      // The darkest colours print solid; other dark colours either solid or
      // big dots of the colour itself on white (print 1 or 0, chosen per tile
      // shape, so the panels vary); light ones strong dots on white, never
      // too small to see.
      if (l < 0.24 || (l < 0.42 && print % 2 === 1)) {
        const ink = fromHsl([h, Math.max(0.65, sat), Math.max(0.12, l)]);
        for (let k = 0; k < N * N; k++) { data[4 * k] = ink[0]; data[4 * k + 1] = ink[1]; data[4 * k + 2] = ink[2]; data[4 * k + 3] = 255; }
        return data;
      }
      const darkish = l < 0.42;
      const ink = fromHsl([h, Math.max(0.6, sat), darkish ? l : 0.5]);
      const cover = darkish ? 1 : clamp((0.97 - l) / 0.47, 0.14, 1);
      const G = Math.max(4, 2 * Math.round(N / 48));
      const cell = N / G;
      // Never so big the dots run together: they always read as dots.
      const rad = Math.min(0.4, Math.sqrt(cover / Math.PI) * 1.05);
      for (let y = 0; y < N; y++) {
        const row = Math.floor((y + 0.5) / cell);
        const fy = (y + 0.5) / cell - row - 0.5;
        for (let x = 0; x < N; x++) {
          const fx = (((x + 0.5) / cell + (row % 2) * 0.5) % 1) - 0.5;
          const d = Math.hypot(fx, fy);
          const dot = smooth(rad + 0.6 / cell, rad - 0.6 / cell, d);
          const k = (y * N + x) * 4;
          for (let ch = 0; ch < 3; ch++) data[k + ch] = paper[ch] + (ink[ch] - paper[ch]) * dot;
          data[k + 3] = 255;
        }
      }
      return data;
    },

    // A woodcut print: the colour as a deep ink, with lines gouged out of the
    // block in white, wider for lighter colours (dark ones stay nearly solid),
    // swelling and thinning as a hand-cut line does, with ragged edges, odd
    // specks of ink left in the cuts, and the wood's grain showing in the ink.
    woodcut(N, { colour = [128, 128, 128] }) {
      const s = SEEDS.woodcut;
      const [h, sat, l] = toHsl(colour);
      const ink = fromHsl([h, Math.max(sat, 0.3), Math.min(0.3, 0.08 + l * 0.35)]);
      const paper = [243, 236, 219];
      const gouge = clamp((l - 0.1) / 0.85) * 0.85;
      const rows = Math.max(6, Math.round(N / 10));
      const rag = fbm(s, 48, 48, 2), wobble = fbm(s + 1, 2, 8, 2), grain = fbm(s + 2, 2, 140, 2), swell = fbm(s + 3, 5, rows, 1);
      const data = new Uint8ClampedArray(N * N * 4);
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const u = (x + 0.5) / N, v = (y + 0.5) / N;
          const yy = v * rows + 0.9 * wobble(u, v);
          const fy = yy - Math.floor(yy);
          const width = gouge * (0.7 + 0.6 * clamp(0.5 + swell(u, v)));
          const rg = rag(u, v);
          const cut = Math.abs(fy - 0.5) < width / 2 + 0.03 * rg;
          const speck = rg > 0.62;
          const k = (y * N + x) * 4;
          if (cut && !speck) { data[k] = paper[0]; data[k + 1] = paper[1]; data[k + 2] = paper[2]; } else {
            const g = 1 + 0.18 * Math.max(0, grain(u, v));
            for (let ch = 0; ch < 3; ch++) data[k + ch] = ink[ch] * g;
          }
          data[k + 3] = 255;
        }
      }
      return data;
    },
  };

  // The texture's pixels, made afresh (for the tests; the app goes through
  // the cache in paint).
  function pixels(finish, N, opts = {}) {
    const make = MAKERS[finish];
    return make ? make(N, opts) : null;
  }

  // ---- Each tile's own look ---------------------------------------------------

  // How copy `id` of tile `key` differs from the rest at this variation: a
  // shift of the texture (u, v, as shares of its repeat), a turn, and a change
  // of lightness and hue. With variation 0 only `key` counts, so every copy
  // of one tile is exactly alike.
  // Real materials: every tile is cut from its own piece (its own grain,
  // fibres and edge), whatever Variation says; Variation only adds colour.
  // Looking real matters more here than the symmetry being exact.
  // The same goes for things made by hand (paint, pencil, charcoal): every
  // tile gets its own strokes, hatching and edges. Mondrian stays exact.
  const natural = (finish) => { const f = byId[finish]; return !!f && (f.group === 'material' || f.group === 'wood' || f.group === 'textile' || f.group === 'drawn' || (f.group === 'painted' && f.id !== 'mondrian')); };

  function look(finish, key, id, variation) {
    const sp = SPREAD[finish] || { light: 0, hue: 0, turn: 0 };
    const r0 = rng(natural(finish) && id !== undefined ? hash('n', key, id) : hash('k', key));
    const out = { u: r0(), v: r0(), turn: 0, light: 0, hue: 0, print: Math.floor(r0() * 3), phase: r0() * 100 };
    // Each tile's own board of wood: grain along or across it (like
    // parquet), and a plank a little lighter or darker.
    out.grain = r0() < 0.5 ? 0 : Math.PI / 2;
    out.board = (r0() - 0.5) * 0.24;
    if (natural(finish) && id !== undefined) out.turn = sp.turn * (2 * r0() - 1);
    const v = clamp(Number(variation) || 0);
    if (v > 0) {
      const r1 = rng(hash('c', key, id));
      // A quilt patch or magazine cutting may get another print, and a cut edge its own wobble.
      if (r1() < v) out.print = Math.floor(r1() * 3); else r1();
      out.phase += v * r1() * 100;
      out.u = (out.u + v * r1()) % 1;
      out.v = (out.v + v * r1()) % 1;
      if (!natural(finish)) out.turn = v * sp.turn * (2 * r1() - 1); else r1();
      // Lightness as the sum of two, so most tiles are near the middle.
      out.light = v * sp.light * (r1() + r1() - 1) * 1.4;
      out.hue = v * sp.hue * (2 * r1() - 1);
    }
    return out;
  }

  // ---- Colours ------------------------------------------------------------------

  function parse(colour) {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(colour).trim());
    if (!m) return null;
    const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
    return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
  }
  const hex = (rgb) => `#${rgb.map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('')}`;

  function toHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function fromHsl([h, s, l]) {
    h = ((h % 360) + 360) % 360 / 360;
    if (!s) return [l * 255, l * 255, l * 255];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => {
      t = ((t % 1) + 1) % 1;
      return 255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p);
    };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
  }

  // The colour made lighter (light > 0) or darker by a share, with its hue
  // turned by some degrees. Colours that are not #rgb or #rrggbb are kept.
  function shade(colour, light, hue = 0) {
    const rgb = parse(colour);
    if (!rgb || (!light && !hue)) return colour;
    const [h, s, l] = toHsl(rgb);
    return hex(fromHsl([h + hue, s, clamp(l + light * (light > 0 ? 1 - l : l) * 2.2)]));
  }

  // Relative brightness, 0 to 1.
  function brightness(colour) {
    const rgb = parse(colour);
    return rgb ? (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255 : 0.5;
  }

  // The colour a style paints a tile, from its own: Mondrian's red, yellow,
  // blue, white, grey and black; stained glass's richer, deeper colours.
  // Others keep it.
  function recolour(finish, colour) {
    if (finish !== 'mondrian' && finish !== 'glass' && finish !== 'metal') return colour;
    const rgb = parse(colour);
    if (!rgb) return colour;
    const [h, s, l] = toHsl(rgb);
    // Anodised or painted sheet metal: the colour muted, never too dark or pale to shine.
    if (finish === 'metal') return hex(fromHsl([h, s * 0.55, clamp(l, 0.3, 0.8)]));
    if (finish === 'glass') return hex(fromHsl([h, Math.min(1, s * 1.25 + 0.08), clamp(l * 0.9, 0.2, 0.78)]));
    // By lightness, so colours that differ (most schemes' do) stay apart.
    if (l > 0.8) return '#f1eee4';
    if (l < 0.18) return '#1b1b1d';
    if (s < 0.1) return '#c9c6bc';
    if (l < 0.4) return '#1f3e94';
    if (l < 0.57) return '#c8261e';
    return '#f0c419';
  }

  // ---- Frames ----------------------------------------------------------------------

  // The direction of a polygon's long axis, in radians.
  function axisOf(points) {
    let cx = 0, cy = 0;
    for (const [x, y] of points) { cx += x; cy += y; }
    cx /= points.length; cy /= points.length;
    let xx = 0, yy = 0, xy = 0;
    for (const [x, y] of points) { xx += (x - cx) ** 2; yy += (y - cy) ** 2; xy += (x - cx) * (y - cy); }
    return 0.5 * Math.atan2(2 * xy, xx - yy);
  }

  // Middle and radius (the farthest corner from the middle) of a polygon.
  function extent(points) {
    let cx = 0, cy = 0;
    for (const [x, y] of points) { cx += x; cy += y; }
    cx /= points.length; cy /= points.length;
    let r = 0;
    for (const [x, y] of points) r = Math.max(r, Math.hypot(x - cx, y - cy));
    return { centre: [cx, cy], radius: r };
  }

  // A frame for a polygon that has no move of its own (Penrose and
  // hyperbolic tiles): its middle, turned towards its first corner, with
  // `size` units of the frame to its radius when size is given.
  function frameOf(points, size) {
    const { centre, radius } = extent(points);
    const a = Math.atan2(points[0][1] - centre[1], points[0][0] - centre[0]);
    const k = size ? radius / size : 1;
    return { a: k * Math.cos(a), b: k * Math.sin(a), c: -k * Math.sin(a), d: k * Math.cos(a), e: centre[0], f: centre[1] };
  }

  // ---- Drawing --------------------------------------------------------------------

  const REPEAT = 4; // the texture repeats every REPEAT × size, in the tile's frame
  const caches = new WeakMap();

  // A canvas pattern of the texture, from the cache.
  function patternFor(ctx, finish, N, opts) {
    let cache = caches.get(ctx);
    if (!cache) { cache = new Map(); caches.set(ctx, cache); }
    const key = `${finish}|${N}|${opts.dark ? 1 : 0}|${opts.grout || ''}|${opts.colour || ''}|${opts.print ?? ''}`;
    let p = cache.get(key);
    if (!p) {
      const data = pixels(finish, N, opts);
      const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(N, N) : Object.assign(document.createElement('canvas'), { width: N, height: N });
      canvas.getContext('2d').putImageData(new ImageData(data, N, N), 0, 0);
      p = ctx.createPattern(canvas, 'repeat');
      cache.set(key, p);
      if (cache.size > 60) cache.delete(cache.keys().next().value);
    }
    return p;
  }

  const compose = (m, n) => ({
    a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b,
    c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d,
    e: m.a * n.e + m.c * n.f + m.e, f: m.b * n.e + m.d * n.f + m.f,
  });
  const at = (m, [x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
  const IDENTITY = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

  // The texture size in pixels for a repeat this many device pixels across.
  function bitmapSize(across) {
    return Math.max(64, Math.min(1024, 2 ** Math.ceil(Math.log2(Math.max(1, across)))));
  }

  // How a cut or painted outline strays from the tile's own: moved in by
  // inset (a share of the tile's size, plus px pixels; negative spills over
  // the neighbours), a slow wobble of up to twice wob, and each straight
  // edge shifted and tilted by up to jit, as one scissor cut or brush stroke.
  const OUTLINE = {
    cutpaper: { inset: 0.025, px: 1.6, wob: 0.02, jit: 0.009 },
    watercolour: { inset: -0.025, px: 0, wob: 0.034, jit: 0.012 },
    // Fur always spills a little over its edge (the wobble never reaches
    // back inside), so no gaps open between neighbours.
    fur: { inset: -0.045, px: 0, wob: 0.02, jit: 0.006 },
    oil: { inset: -0.04, px: 0, wob: 0.028, jit: 0.01 },
    pointillism: { inset: -0.035, px: 0, wob: 0.022, jit: 0 },
    pencil: { inset: -0.03, px: 0, wob: 0.02, jit: 0.014 },
    graphite: { inset: -0.03, px: 0, wob: 0.02, jit: 0.014 },
    charcoal: { inset: -0.035, px: 0, wob: 0.024, jit: 0.016 },
  };

  // Whether the app should leave out the grout line round a tile with this finish.
  const ownEdges = (finish) => edgeKind(finish) === 'none';

  // Fills `path` (in the context's current coordinates) with the finish.
  // o: finish, colour, grout, variation, key (which tile and colour), id
  // (which copy), frame (the tile's own frame → current coordinates),
  // centre and radius of the tile in its frame, points (its outline in its
  // frame, for the cut and painted outlines), size (a typical tile radius in
  // the frame, which sets the texture's scale and does not change while
  // dragging), axis (the grain's direction in the frame), px (device pixels
  // per unit of the current coordinates), quick (dragging: leave out the
  // slower touches), part (the path is only part of a tile, as in the
  // hyperbolic patterns: no touches that follow a tile's outline).
  const MIXED = ['oak', 'walnut', 'pine', 'mahogany'];
  const mixedWood = (key) => MIXED[hash('mw', key) % MIXED.length];

  function paint(ctx, path, o) {
    const finish = byId[o.finish] && o.finish !== 'plain' ? o.finish : null;
    if (!finish) { ctx.fillStyle = o.colour; ctx.fill(path); return; }
    // Mixed wood: each tile shape (and colour) its own wood, so every copy of
    // one tile is the same wood and the symmetry holds.
    if (finish === 'mixedwood') return paint(ctx, path, { ...o, finish: mixedWood(o.id !== undefined ? `${o.key}|${o.id}` : o.key) });
    const L = look(finish, o.key, o.id, o.variation);
    const base = recolour(finish, o.colour);
    const own = OWN_COLOUR[finish] && parse(base);
    const colour = WOOD[finish] ? hex(lerp3(WOODS[finish].early, WOODS[finish].late, 0.35)) : own ? base : shade(base, L.light, L.hue);
    const frame = o.frame || IDENTITY;
    const centre = o.centre || [0, 0];
    const scale = Math.sqrt(Math.abs(frame.a * frame.d - frame.b * frame.c));
    // px is given per unit of the current coordinates; per unit of the tile's frame it is this.
    const size = o.size || 1, px = (o.px || 1) * scale;
    // Off the canvas altogether (the app draws whole cells, most of them
    // often outside the view): nothing to do. Its paint can spill a little
    // past its outline, hence the margin.
    if (ctx.getTransform && ctx.canvas) {
      const m = ctx.getTransform();
      const [x, y] = at(frame, centre);
      const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f;
      const R = (o.radius || size) * scale * Math.hypot(m.a, m.b) * 1.3 + 4;
      if (X < -R || Y < -R || X > ctx.canvas.width + R || Y > ctx.canvas.height + R) return;
    }
    // Too small to see: the flat colour will do.
    if (size * px < 2.5 || (finish === 'cutpaper' && !o.points && size * px < 6)) { ctx.fillStyle = colour; ctx.fill(path); return; }
    const whole = !o.part;
    let shape = path;
    const spec = whole && OUTLINE[finish];
    if (spec) shape = outline(path, o, L, frame, centre, px, finish, spec);
    if (finish === 'fur') {
      // Under the fur, a darker shade of its own colour, not the sheet's.
      ctx.fillStyle = shade(colour, -0.08);
      ctx.fill(path);
    }
    if (finish === 'cutpaper' && whole) {
      // Paper shows round the cut-out.
      ctx.fillStyle = BACKING;
      ctx.fill(path);
    }
    if (finish === 'cutpaper' && whole && !o.quick) {
      // The cut-out's shadow on the sheet it is glued to: a soft one and a
      // close, darker one, down and right, away from the light.
      const u1 = 1 / (o.px || 1);
      ctx.save();
      // Kept to the tile, so nothing strays into its neighbours' corners.
      ctx.clip(path);
      ctx.translate(1.6 * u1, 2.4 * u1);
      ctx.fillStyle = 'rgba(40,28,16,0.12)';
      ctx.fill(shape);
      ctx.translate(-0.8 * u1, -1.2 * u1);
      ctx.fillStyle = 'rgba(40,28,16,0.22)';
      ctx.fill(shape);
      ctx.restore();
    }
    ctx.save();
    if (finish === 'cutpaper' && whole) ctx.clip(path);
    // Watercolour is see-through: where washes overlap, both show.
    if (finish === 'watercolour' && whole) ctx.globalCompositeOperation = 'multiply';
    if (!MARKS[finish] || !whole) {
      ctx.fillStyle = colour;
      ctx.fill(shape);
    }
    ctx.globalCompositeOperation = 'source-over';
    const T = REPEAT * size;
    const N = bitmapSize(T * px);
    const dark = brightness(colour) < 0.3;
    const pattern = patternFor(ctx, finish, N, {
      dark,
      grout: finish === 'mosaic' ? parse(o.grout) || [230, 225, 215] : null,
      colour: own ? parse(base) : null,
      print: finish === 'quilt' ? L.print : finish === 'patterns' ? Math.floor(L.phase) % 6 : finish === 'comic' ? Math.floor(L.phase) % 2 : undefined,
    });
    const turn = (o.axis || 0) + L.turn + (WOOD[finish] ? L.grain : 0);
    const c = Math.cos(turn), s = Math.sin(turn), k = T / N;
    // Pattern pixels → the tile's frame: scaled, shifted along the repeat, turned, about the tile's middle.
    const local = { a: c * k, b: s * k, c: -s * k, d: c * k, e: 0, f: 0 };
    const ox = (L.u - 0.5) * T, oy = (L.v - 0.5) * T;
    local.e = centre[0] + c * ox - s * oy;
    local.f = centre[1] + s * ox + c * oy;
    if (pattern.setTransform) pattern.setTransform(compose(frame, local));
    ctx.fillStyle = pattern;
    if (finish === 'watercolour') ctx.globalAlpha *= 0.85;
    ctx.fill(shape);
    if (finish === 'watercolour') ctx.globalAlpha /= 0.85;
    if (finish === 'cutpaper' && whole && !o.quick) {
      // The paper's cut edge catching the light, all round.
      ctx.save();
      ctx.clip(shape);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2.2 / (o.px || 1);
      ctx.stroke(shape);
      ctx.restore();
    }
    if (finish === 'oil' && whole && !o.quick) {
      // No crisp boundary: broken strokes of the same paint dragged along
      // the edge, some over the neighbour, some short of it.
      const r = rng(hash(Math.round(L.phase * 1000), 5));
      const w = size * 0.1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const [width, dash] of [[w, [w * 1.8, w * 0.7, w * 2.6, w * 1.2, w * 1.1, w * 0.9]], [w * 0.55, [w * 0.9, w * 1.6, w * 1.4, w * 0.5]]]) {
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.lineDashOffset = r() * w * 8;
        ctx.globalAlpha *= 0.5;
        ctx.strokeStyle = colour;
        ctx.stroke(shape);
        ctx.globalAlpha /= 0.5;
        ctx.strokeStyle = pattern;
        ctx.stroke(shape);
      }
      ctx.setLineDash([]);
    }
    // A finish made from the colour gets its variation as a light wash over it.
    // A wood gets its own plank's lightness too.
    const wash = (own && !MARKS[finish]) || WOOD[finish] ? L.light + (WOOD[finish] ? L.board : 0) : 0;
    if (wash) {
      ctx.fillStyle = wash > 0 ? `rgba(255,248,236,${(wash * 1.6).toFixed(3)})` : `rgba(20,10,4,${(-wash * 1.6).toFixed(3)})`;
      ctx.fill(shape);
    }
    ctx.restore();
    if (!whole || (o.quick && finish !== 'glazed' && finish !== 'quilt')) return;
    // The light stays put however each tile's own piece is turned.
    if (EDGED[finish]) edges(ctx, path, shape, o, finish, colour, frame, centre, turn - L.turn, scale);
  }
  const EDGED = { metal: 1, deco: 1, oak: 1, pine: 1, mahogany: 1, walnut: 1, glass: 1, glazed: 1, quilt: 1, pencil: 1, graphite: 1, charcoal: 1 };

  // A cut or painted outline (see OUTLINE). While dragging, or with no
  // outline to go by, the tile's own path (shrunk a little for the cut ones).
  function outline(path, o, L, frame, centre, px, finish, spec) {
    const size = o.size || 1;
    const inset = spec.inset * size + spec.px / px;
    const pts = o.points;
    if (!pts || pts.length < 3 || o.quick) {
      if (inset <= 0) return path;
      const shape = new Path2D();
      const k = Math.max(0.8, 1 - inset / (o.radius || size));
      const [cx, cy] = at(frame, centre);
      shape.addPath(path, { a: k, b: 0, c: 0, d: k, e: cx * (1 - k), f: cy * (1 - k) });
      return shape;
    }
    // The outline in the tile's frame, cached per outline (with Variation 0
    // every copy shares one), then moved to this copy.
    const cacheKey = `${finish}|${Math.round(L.phase * 1000)}|${Math.round(inset * 1e5 / size)}`;
    let byPoints = cutCache.get(pts);
    if (!byPoints) { byPoints = new Map(); cutCache.set(pts, byPoints); }
    let local = byPoints.get(cacheKey);
    if (!local) {
      // Never more than about a third of the tile's own inner radius in all,
      // or a narrow tile (when `size` is a typical, larger tile's) turns
      // inside out and vanishes.
      let area = 0, perim = 0;
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; perim += Math.hypot(q[0] - p[0], q[1] - p[1]); }
      const inner = Math.abs(area) / (perim || 1);
      const reach = Math.abs(inset) + 2 * spec.wob * size + 2 * spec.jit * size;
      const k = Math.min(1, (0.35 * inner) / (reach || 1));
      local = cutLocal(pts, size * k, inset * k, spec.wob * size * k, spec.jit * size * k, L.phase);
      if (byPoints.size > 4000) byPoints.clear();
      byPoints.set(cacheKey, local);
    }
    const shape = new Path2D();
    shape.addPath(local, frame);
    return shape;
  }
  const cutCache = new WeakMap();

  function cutLocal(pts, size, inset, wob, jit, ph) {
    const shape = new Path2D();
    // Dense points round the outline, about 0.08 sizes apart, each knowing
    // its edge and how far along it is.
    const dense = [];
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      area += p[0] * q[1] - q[0] * p[1];
      const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (0.08 * size)));
      const r = rng(hash(Math.round(ph * 1000), i));
      const shift = (2 * r() - 1) * jit, tilt = (2 * r() - 1) * jit;
      for (let j = 0; j < n; j++) dense.push({ x: p[0] + ((q[0] - p[0]) * j) / n, y: p[1] + ((q[1] - p[1]) * j) / n, off: shift + tilt * ((2 * j) / n - 1) });
    }
    const sign = area > 0 ? 1 : -1;
    let along = 0;
    dense.forEach((p, i) => {
      const prev = dense[(i - 1 + dense.length) % dense.length], next = dense[(i + 1) % dense.length];
      if (i) along += Math.hypot(p.x - prev.x, p.y - prev.y) / size;
      let nx = -(next.y - prev.y) * sign, ny = (next.x - prev.x) * sign;
      const len = Math.hypot(nx, ny) || 1;
      nx /= len; ny /= len;
      const w = 0.5 * Math.sin(along * 3.1 + ph) + 0.28 * Math.sin(along * 7.3 + ph * 1.7) + 0.14 * Math.sin(along * 17 + ph * 2.3) + 0.08 * Math.sin(along * 37 + ph * 3.1);
      const d = inset + wob * (1 + w) + p.off;
      const q = [p.x + nx * d, p.y + ny * d];
      if (i) shape.lineTo(q[0], q[1]); else shape.moveTo(q[0], q[1]);
    });
    shape.closePath();
    return shape;
  }

  // A glazed tile's edge rounding down into the joint: along each side a
  // band, strongest at the very edge, lit where the side faces the light and
  // shadowed where it faces away (the light keeps to the tile's own frame, so
  // copies match); then a thin dark line where the glaze meets the grout.
  function bevel(ctx, path, o, frame, toward, cx, cy, size, onePx) {
    const pts = o.points;
    const [lx0, ly0] = toward(-2.3, 1);
    let lx = lx0 - cx, ly = ly0 - cy;
    const ll = Math.hypot(lx, ly) || 1;
    lx /= ll; ly /= ll;
    let D = size * 0.2;
    if (pts && pts.length >= 3) {
      const P = pts.map((p) => at(frame, p));
      const n = P.length;
      // Inward normals of each side, and the inner corners where the bands meet.
      let area = 0, perim = 0;
      for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; perim += Math.hypot(q[0] - p[0], q[1] - p[1]); }
      // No deeper than half the tile's inner radius, or on a long thin tile
      // the bands meet across it and wash the whole tile light or dark.
      D = Math.min(D, (0.5 * Math.abs(area)) / (perim || 1));
      const sg = area > 0 ? 1 : -1;
      const nrm = P.map((p, i) => {
        const q = P[(i + 1) % n];
        let nx = -(q[1] - p[1]) * sg, ny = (q[0] - p[0]) * sg;
        const l = Math.hypot(nx, ny) || 1;
        return [nx / l, ny / l];
      });
      const inner = P.map((p, i) => {
        const a = nrm[(i - 1 + n) % n], b = nrm[i];
        let mx = a[0] + b[0], my = a[1] + b[1];
        const ml = Math.hypot(mx, my) || 1;
        mx /= ml; my /= ml;
        const k = Math.min(3, 1 / Math.max(0.2, mx * b[0] + my * b[1]));
        return [p[0] + mx * D * k, p[1] + my * D * k];
      });
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        // Outward normal is minus the inward one.
        const face = -(nrm[i][0] * lx + nrm[i][1] * ly);
        const a = Math.abs(face);
        if (a < 0.05) continue;
        const col = face > 0 ? '255,255,255' : '0,0,0';
        const peak = face > 0 ? 0.62 * a : 0.5 * a;
        const mx = (P[i][0] + P[j][0]) / 2, my = (P[i][1] + P[j][1]) / 2;
        const g = ctx.createLinearGradient(mx, my, mx + nrm[i][0] * D, my + nrm[i][1] * D);
        g.addColorStop(0, `rgba(${col},${peak.toFixed(3)})`);
        g.addColorStop(0.3, `rgba(${col},${(peak * 0.55).toFixed(3)})`);
        g.addColorStop(1, `rgba(${col},0)`);
        const band = new Path2D();
        band.moveTo(P[i][0], P[i][1]); band.lineTo(P[j][0], P[j][1]);
        band.lineTo(inner[j][0], inner[j][1]); band.lineTo(inner[i][0], inner[i][1]);
        band.closePath();
        ctx.fillStyle = g;
        ctx.fill(band);
      }
    } else {
      const [ax, ay] = toward(-2.3, 1), [bx, by] = toward(Math.PI - 2.3, 1);
      const rim = ctx.createLinearGradient(ax, ay, bx, by);
      rim.addColorStop(0, 'rgba(255,255,255,0.7)');
      rim.addColorStop(0.45, 'rgba(255,255,255,0.1)');
      rim.addColorStop(1, 'rgba(0,0,0,0.5)');
      ctx.strokeStyle = rim;
      ctx.lineWidth = size * 0.2;
      ctx.stroke(path);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = Math.max(size * 0.025, 1.2 * onePx);
    ctx.stroke(path);
  }

  // What is drawn over a tile: the glaze's gloss and rounded rim;
  // watercolour's darker edge where the paint pooled; a quilt patch's puffy
  // shading; the pop print's black outline; a drawing's outline.
  function edges(ctx, path, shape, o, finish, colour, frame, centre, turn, scale) {
    const r = (o.radius || o.size || 1) * scale;
    const size = (o.size || 1) * scale;
    const onePx = 1 / (o.px || 1);
    const [cx, cy] = at(frame, centre);
    // A point at (x, y) radii from the middle, in the tile's turned frame.
    const toward = (ang, k) => {
      const d = [Math.cos(turn + ang) * k * r, Math.sin(turn + ang) * k * r];
      return [cx + (frame.a * d[0] + frame.c * d[1]) / scale, cy + (frame.b * d[0] + frame.d * d[1]) / scale];
    };
    ctx.save();
    ctx.lineJoin = 'round';
    if (finish === 'glazed') {
      ctx.clip(path);
      // Gloss: a bright, fairly sharp highlight towards the light, a broad
      // sheen round it, and the far side a little darker.
      // A little towards the light from the tile's middle: by a share of its
      // narrow size, not its long radius, so it falls inside even a long,
      // thin tile.
      const [lx, ly] = toward(-2.3, 1);
      const ll = Math.hypot(lx - cx, ly - cy) || 1;
      const hx = cx + ((lx - cx) / ll) * size * 0.22, hy = cy + ((ly - cy) / ll) * size * 0.22;
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 1.7);
      g.addColorStop(0, 'rgba(255,255,255,0.52)');
      g.addColorStop(0.07, 'rgba(255,255,255,0.3)');
      g.addColorStop(0.22, 'rgba(255,255,255,0.12)');
      g.addColorStop(0.55, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = g;
      ctx.fill(path);
      if (!o.quick) bevel(ctx, path, o, frame, toward, cx, cy, size, onePx);
    } else if (finish === 'metal') {
      ctx.clip(path);
      // Sheen across the brushed sheet: bright towards the light, darker away.
      const [ax, ay] = toward(-2.3, 1.1), [bx, by] = toward(Math.PI - 2.3, 1.1);
      const g = ctx.createLinearGradient(ax, ay, bx, by);
      g.addColorStop(0, 'rgba(255,255,255,0.22)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.06)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.04)');
      g.addColorStop(1, 'rgba(0,0,0,0.2)');
      ctx.fillStyle = g;
      ctx.fill(path);
      if (!o.quick) {
        bevel(ctx, path, { ...o, size: o.size * 0.6 }, frame, toward, cx, cy, size * 0.6, onePx);
        rivets(ctx, o, frame, size, onePx);
      }
    } else if (finish === 'deco') {
      ctx.clip(path);
      deco(ctx, path, o, frame, colour, cx, cy, size, onePx);
    } else if (WOOD[finish]) {
      // A varnished board: a soft band of sheen across it, towards the light.
      ctx.clip(path);
      const [ax, ay] = toward(-2.3, 1.1), [bx, by] = toward(Math.PI - 2.3, 1.1);
      const g = ctx.createLinearGradient(ax, ay, bx, by);
      g.addColorStop(0, 'rgba(255,250,235,0.02)');
      g.addColorStop(0.32, 'rgba(255,250,235,0.06)');
      g.addColorStop(0.5, 'rgba(255,250,235,0.03)');
      g.addColorStop(1, 'rgba(0,0,0,0.1)');
      ctx.fillStyle = g;
      ctx.fill(path);
    } else if (finish === 'glass') {
      // Light through the pane: brightest towards its middle, the glass
      // darker and richer near the lead.
      ctx.clip(path);
      const [hx, hy] = toward(-2.3, 0.25);
      const g = ctx.createRadialGradient(hx, hy, 0, cx, cy, r * 1.1);
      g.addColorStop(0, 'rgba(255,252,235,0.3)');
      g.addColorStop(0.45, 'rgba(255,252,235,0.06)');
      g.addColorStop(0.8, 'rgba(0,0,0,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = g;
      ctx.fill(path);
    } else if (finish === 'quilt') {
      ctx.clip(path);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.05);
      g.addColorStop(0, 'rgba(255,255,255,0.14)');
      g.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = g;
      ctx.fill(path);
      if (!o.quick) {
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = size * 0.12;
        ctx.stroke(path);
      }
    } else if (DRAWN[finish]) {
      // The outline drawn round the shading, in the same pencil (or charcoal).
      const rgb = parse(colour) || [80, 80, 80];
      const lead = finish === 'charcoal' ? [34, 31, 33] : rgb.map((ch) => ch * 0.55);
      const [w, a] = { pencil: [1.1, 0.6], graphite: [1.5, 0.5], charcoal: [2.6, 0.62] }[finish];
      ctx.strokeStyle = `rgba(${lead.map(Math.round).join(',')},${a})`;
      ctx.lineWidth = w * onePx;
      ctx.stroke(shape);
    }
    ctx.restore();
  }

  // Rivets set in from the panel's edge, evenly round it: a domed head
  // lit from the upper left, with a little shadow.
  function rivets(ctx, o, frame, size, onePx) {
    const pts = o.points;
    if (!pts || pts.length < 3) return;
    const P = pts.map((p) => at(frame, p));
    const n = P.length;
    let area = 0, perim = 0;
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; perim += Math.hypot(q[0] - p[0], q[1] - p[1]); }
    const innerR = Math.abs(area) / (perim || 1);
    const rad = Math.max(size * 0.03, 1 * onePx);
    const d = Math.min(size * 0.11, innerR * 0.55);
    if (d < rad * 1.8 || rad < 1 * onePx) return;
    const sg = area > 0 ? 1 : -1;
    const count = Math.max(3, Math.min(16, Math.round(perim / Math.max(size * 0.5, rad * 10))));
    const step = perim / count;
    let seg = 0, segStart = 0;
    for (let k = 0; k < count; k++) {
      const t = k * step;
      let p = P[seg], q = P[(seg + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      while (t > segStart + len && seg < n - 1) { segStart += len; seg++; p = P[seg]; q = P[(seg + 1) % n]; len = Math.hypot(q[0] - p[0], q[1] - p[1]); }
      const f = len ? (t - segStart) / len : 0;
      const nx = (-(q[1] - p[1]) * sg) / (len || 1), ny = ((q[0] - p[0]) * sg) / (len || 1);
      const x = p[0] + (q[0] - p[0]) * f + nx * d, y = p[1] + (q[1] - p[1]) * f + ny * d;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.arc(x + rad * 0.35, y + rad * 0.45, rad * 1.1, 0, 2 * Math.PI); ctx.fill();
      const g = ctx.createRadialGradient(x - rad * 0.35, y - rad * 0.4, 0, x, y, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.85)');
      g.addColorStop(0.35, 'rgba(225,225,228,0.55)');
      g.addColorStop(1, 'rgba(40,40,44,0.6)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, 2 * Math.PI); ctx.fill();
    }
  }

  // Art deco: a sunburst fanning out from one corner of the tile (the same
  // corner on every copy), its rays in alternate light and dark, with gold
  // arcs stepping out from the corner and a gold line set in from the edge.
  const GOLD = '#c9a548';
  function deco(ctx, path, o, frame, colour, cx, cy, size, onePx) {
    const pts = o.points;
    const P = pts && pts.length >= 3 ? pts.map((p) => at(frame, p)) : null;
    // The corner farthest from the middle: a fan has room to open from it.
    let ox = cx, oy = cy;
    if (P) {
      let best = -1;
      for (const p of P) { const dd = Math.hypot(p[0] - cx, p[1] - cy); if (dd > best + 1e-9) { best = dd; ox = p[0]; oy = p[1]; } }
    }
    const R = Math.max(size * 2.5, Math.hypot(ox - cx, oy - cy) * 2.2);
    const base = Math.atan2(cy - oy, cx - ox);
    const rays = 18, spread = Math.PI * 1.1;
    for (let i = 0; i < rays; i++) {
      const a0 = base - spread / 2 + (spread * i) / rays, a1 = a0 + spread / rays;
      ctx.fillStyle = i % 2 ? 'rgba(255,250,235,0.1)' : 'rgba(0,0,0,0.07)';
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, R, a0, a1); ctx.closePath(); ctx.fill();
    }
    const line = Math.max(size * 0.018, 0.9 * onePx);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = line;
    // Thin gold rays every third band, and stepped arcs from the corner.
    for (let i = 0; i <= rays; i += 3) {
      const a = base - spread / 2 + (spread * i) / rays;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a) * R, oy + Math.sin(a) * R); ctx.stroke();
    }
    for (const k of [0.35, 0.55, 0.62]) {
      ctx.beginPath(); ctx.arc(ox, oy, size * k * 1.6, base - spread / 2, base + spread / 2); ctx.stroke();
    }
    // A plain margin round the edge, then the gold inline inside it.
    const margin = size * 0.09;
    if (!o.quick) {
      // (Clipped to the tile, so only the inner half of each stroke shows.)
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2 * (margin + line * 1.4);
      ctx.stroke(path);
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2 * margin;
      ctx.stroke(path);
    }
  }

  // How the line between tiles looks with each finish: grout for the hard
  // materials and woods; a seam with stitches across it for the textiles;
  // nothing for the painted, drawn, cut and printed ones, which have their
  // own gaps or overlaps on the sheet; a black outline for the comic dots;
  // thick black bars for the Mondrian style.
  const EDGE = {
    plain: 'grout', glazed: 'grout', mosaic: 'grout', marble: 'grout', oak: 'joint', pine: 'joint', mahogany: 'joint', walnut: 'joint',
    cloth: 'stitch', weave: 'joint', quilt: 'stitch', felt: 'joint', fur: 'none', mixedwood: 'joint',
    watercolour: 'none', oil: 'none', pointillism: 'none', pencil: 'none', graphite: 'none', charcoal: 'none',
    patterns: 'grout', cutpaper: 'none', woodcut: 'ink', metal: 'joint', deco: 'deco', glass: 'lead', comic: 'ink', mondrian: 'bars',
  };
  const edgeKind = (finish) => EDGE[finish] || 'grout';

  // Strokes the line round (or between) tiles, `path` in the context's
  // current coordinates. o: finish, grout (colour), width (of the grout line,
  // in current units), px (device pixels per current unit), part (the tiles
  // are drawn in pieces, with no outlines of their own: a paper line instead
  // of none).
  function strokeEdge(ctx, path, o) {
    const kind = o.part && edgeKind(o.finish) === 'none' ? 'paper' : edgeKind(o.finish);
    if (kind === 'none') return;
    const px = o.px || 1;
    const onePx = 1 / px;
    if (kind === 'grout') {
      ctx.strokeStyle = o.grout;
      ctx.lineWidth = o.width;
      ctx.stroke(path);
      return;
    }
    if (kind === 'paper') {
      ctx.strokeStyle = GROUND[o.finish] || PAPER;
      ctx.lineWidth = Math.max(o.width, 1.2 * onePx);
      ctx.stroke(path);
      return;
    }
    if (kind === 'joint') {
      // Boards butted tight (or woven panels bound edge to edge): just a
      // thin dark line where they meet.
      ctx.save();
      ctx.lineJoin = 'round';
      const weave = o.finish === 'weave' || o.finish === 'felt';
      const metal = o.finish === 'metal';
      ctx.strokeStyle = weave ? 'rgba(35,28,22,0.55)' : metal ? 'rgba(18,18,20,0.85)' : 'rgba(30,18,10,0.78)';
      ctx.lineWidth = Math.max(o.width * (weave ? 0.7 : metal ? 0.55 : 0.4), (weave ? 1.6 : metal ? 1.4 : 1) * onePx);
      ctx.stroke(path);
      ctx.restore();
      return;
    }
    if (kind === 'lead') {
      // Lead came: a thick dark strip, a little rounded, so a paler line runs along its middle.
      ctx.save();
      ctx.lineJoin = 'round';
      const w = Math.max(o.width * 2.4, 3.5 * onePx);
      ctx.strokeStyle = '#2a2927';
      ctx.lineWidth = w;
      ctx.stroke(path);
      ctx.strokeStyle = 'rgba(150,148,140,0.35)';
      ctx.lineWidth = w * 0.3;
      ctx.stroke(path);
      ctx.restore();
      return;
    }
    if (kind === 'deco') {
      // Black, with a thin gold line along its middle.
      ctx.save();
      ctx.lineJoin = 'miter';
      const w = Math.max(o.width * 1.5, 3 * onePx);
      ctx.strokeStyle = '#161514';
      ctx.lineWidth = w;
      ctx.stroke(path);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = Math.max(w * 0.28, 0.8 * onePx);
      ctx.stroke(path);
      ctx.restore();
      return;
    }
    if (kind === 'ink' || kind === 'bars') {
      ctx.save();
      ctx.lineJoin = kind === 'ink' ? 'round' : 'miter';
      ctx.strokeStyle = kind === 'ink' ? '#151314' : '#141414';
      ctx.lineWidth = kind === 'ink' ? Math.max(o.width * 1.6, 2.4 * onePx) : Math.max(o.width * 2.4, 4 * onePx);
      ctx.stroke(path);
      ctx.restore();
      return;
    }
    // A sewn seam: the two pieces pulled tight together into a dark crease,
    // the cloth either side dipping into it, and close, even stitches
    // across it, like a satin stitch, so the join looks firm.
    const crease = Math.max(o.width * 0.35, 1 * onePx);
    const thread = Math.max(0.8 * onePx, crease * 0.55);
    const reach = Math.max(2.4 * onePx, crease * 2.2);
    const light = brightness(o.grout) > 0.5;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = crease + 2 * reach;
    ctx.stroke(path);
    ctx.strokeStyle = 'rgba(20,14,10,0.6)';
    ctx.lineWidth = crease;
    ctx.stroke(path);
    ctx.lineCap = 'butt';
    ctx.setLineDash([thread, thread * 1.3]);
    ctx.strokeStyle = light ? 'rgba(84,72,60,0.8)' : 'rgba(242,236,220,0.85)';
    ctx.lineWidth = crease + 1.4 * reach;
    ctx.stroke(path);
    ctx.restore();
  }

  // Picks a finish and variation for New design.
  function random(r = Math.random) {
    const f = r() < 0.25 ? 'plain' : LIST[1 + Math.floor(r() * (LIST.length - 1))].id;
    return { finish: f, variation: f === 'plain' ? 0 : [0, 0.3, 0.5, 0.8][Math.floor(r() * 4)] };
  }

  const api = { LIST, GROUPS, byId, natural, caption, SPREAD, REPEAT, PAPER, hash, rng, noise, fbm, pixels, look, shade, recolour, brightness, parse, axisOf, extent, frameOf, bitmapSize, ground, ownEdges, edgeKind, strokeEdge, paint, random };
  root.Finishes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
