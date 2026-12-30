// De Bruijn's multigrid: rhomb tilings that never repeat, Penrose's among them.
//
// Take several families of parallel lines, evenly spaced, at equal angles to
// one another: five families at 72° for Penrose. Shift each family by its own
// amount. Every point where two lines cross becomes one rhomb, with sides
// along the two families' directions, and the rhombs fit together into a
// tiling with no gaps (de Bruijn, 1981). With five families whose shifts add up
// to a whole number the result is exactly a Penrose rhomb tiling; other shifts
// give other tilings of the same two rhombs, and other numbers of families
// give 7-fold, 8-fold (Ammann–Beenker) and 12-fold tilings.
//
// Each tile's corners are found by counting, for every family, how many of its
// lines lie on the near side of the crossing.
(function (root) {
  'use strict';

  const ORDERS = {
    5: { name: '5-fold (Penrose)', families: 5 },
    7: { name: '7-fold', families: 7 },
    8: { name: '8-fold (Ammann–Beenker)', families: 4 },
    12: { name: '12-fold', families: 6 },
  };

  // The unit vectors of the families: n at 360°/n for odd n; for even n,
  // n/2 families at 360°/n, since a family also points the opposite way.
  function directions(order) {
    const m = ORDERS[order].families;
    const step = order % 2 ? (2 * Math.PI) / m : Math.PI / m;
    return Array.from({ length: m }, (_, j) => [Math.cos(j * step), Math.sin(j * step)]);
  }

  // The kind of rhomb two families make: 1 for the widest, up to the thinnest.
  function rhombType(order, r, s) {
    const m = ORDERS[order].families;
    const gap = s - r;
    return order % 2 ? Math.min(gap, m - gap) : Math.min(gap, m - gap);
  }

  // The rhombs within `radius` (in tile sides) of the centre, for the given
  // shifts, one per family. Throws if three lines meet at a point, where the
  // tiling is ambiguous; nudge a shift and try again.
  function tiling(order, shifts, radius) {
    const e = directions(order);
    const m = e.length;
    // Corners lie about m/2 times further out than their crossing points.
    const reach = (2 * radius) / m + 2;
    const out = [];
    for (let r = 0; r < m; r++) {
      for (let s = r + 1; s < m; s++) {
        const det = e[r][0] * e[s][1] - e[r][1] * e[s][0];
        const lo = Math.floor(-reach - 1), hi = Math.ceil(reach + 1);
        for (let kr = lo; kr <= hi; kr++) {
          for (let ks = lo; ks <= hi; ks++) {
            // The crossing of line kr of family r with line ks of family s.
            const br = kr - shifts[r], bs = ks - shifts[s];
            const z = [(br * e[s][1] - bs * e[r][1]) / det, (e[r][0] * bs - e[s][0] * br) / det];
            if (Math.hypot(z[0], z[1]) > reach) continue;
            const p = [0, 0];
            for (let j = 0; j < m; j++) {
              let k;
              if (j === r) k = kr;
              else if (j === s) k = ks;
              else {
                const t = z[0] * e[j][0] + z[1] * e[j][1] + shifts[j];
                if (Math.abs(t - Math.round(t)) < 1e-9) throw new Error('three lines meet at a point');
                k = Math.ceil(t);
              }
              p[0] += k * e[j][0];
              p[1] += k * e[j][1];
            }
            const points = [
              p,
              [p[0] + e[r][0], p[1] + e[r][1]],
              [p[0] + e[r][0] + e[s][0], p[1] + e[r][1] + e[s][1]],
              [p[0] + e[s][0], p[1] + e[s][1]],
            ];
            const centre = [p[0] + (e[r][0] + e[s][0]) / 2, p[1] + (e[r][1] + e[s][1]) / 2];
            if (Math.hypot(centre[0], centre[1]) > radius) continue;
            out.push({ points, centre, families: [r, s], type: rhombType(order, r, s), direction: r * m + s });
          }
        }
      }
    }
    return out;
  }

  // Shifts that make a true Penrose tiling: five whose sum is a whole number.
  // Changes the last one to make it so.
  function penroseShifts(shifts) {
    const sum = shifts.slice(0, 4).reduce((a, b) => a + b, 0);
    const last = ((Math.round(sum) - sum) % 1 + 1) % 1;
    return [...shifts.slice(0, 4), last];
  }

  // Whether the grid itself, and so the tiling, is carried onto itself by a
  // turn of 360°/k about some point c. A turn takes family j to family j' (or
  // to it reversed, sign ε), and a line x·e_j + γ_j = n to a line of family j'
  // exactly when c·(R e_j − e_j) ≡ γ_j − ε γ_j' (mod 1) for every j. Looking at
  // tiles near the middle would not do: every patch of such a tiling turns up
  // again nearby, symmetric patches included, so only the grid can tell a
  // truly symmetric tiling from one that only looks so.
  function gridTurn(order, shifts, k) {
    const e = directions(order);
    const m = e.length;
    const t = (2 * Math.PI) / k, cos = Math.cos(t), sin = Math.sin(t);
    const rows = [];
    for (let j = 0; j < m; j++) {
      const r = [cos * e[j][0] - sin * e[j][1], sin * e[j][0] + cos * e[j][1]];
      let image = -1, sign = 0;
      for (let i = 0; i < m; i++) {
        if (Math.hypot(r[0] - e[i][0], r[1] - e[i][1]) < 1e-9) { image = i; sign = 1; }
        if (Math.hypot(r[0] + e[i][0], r[1] + e[i][1]) < 1e-9) { image = i; sign = -1; }
      }
      if (image < 0) return null; // this turn does not even carry the directions onto each other
      rows.push({ d: [r[0] - e[j][0], r[1] - e[j][1]], rhs: shifts[j] - sign * shifts[image] });
    }
    const frac = (v) => Math.abs(v - Math.round(v));
    const [p, q] = [rows[0], rows.find((row) => Math.abs(rows[0].d[0] * row.d[1] - rows[0].d[1] * row.d[0]) > 1e-6)];
    if (!q) return null;
    const det = p.d[0] * q.d[1] - p.d[1] * q.d[0];
    let best = null;
    for (let n1 = -30; n1 <= 30; n1++) {
      for (let n2 = -30; n2 <= 30; n2++) {
        const b1 = p.rhs + n1, b2 = q.rhs + n2;
        const c = [(b1 * q.d[1] - b2 * p.d[1]) / det, (p.d[0] * b2 - q.d[0] * b1) / det];
        if (Math.hypot(...c) > 12) continue;
        if (rows.every((row) => frac(c[0] * row.d[0] + c[1] * row.d[1] - row.rhs) < 1e-7)) {
          if (!best || Math.hypot(...c) < Math.hypot(...best)) best = c;
        }
      }
    }
    return best;
  }

  // The exact symmetry of a tiling: the most equal turns that carry its grid
  // onto itself, the point of the tiling they turn about, and the mirror lines
  // through that point. The point is found among the tiles' corners and
  // middles near where the grid's centre lands, since the way corners are
  // counted moves it a little.
  function symmetry(tiles, order, shifts) {
    const m = ORDERS[order].families;
    // With an odd number of families the turns can also be by half as much.
    const most = order % 2 ? 2 * order : order;
    let turns = 1, gridCentre = null;
    for (let k = most; k >= 2; k--) {
      if (most % k) continue;
      const c = gridTurn(order, shifts, k);
      if (c) { turns = k; gridCentre = c; break; }
    }
    if (turns === 1) return { turns: 1, centre: null, mirrors: [] };
    const key = (p) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}`;
    const all = new Set(tiles.map((t) => key(t.centre)));
    const guess = [gridCentre[0] * m / 2, gridCentre[1] * m / 2];
    const keepsAbout = (o, a, b, c, d) => tiles.every((t) => {
      const dx = t.centre[0] - o[0], dy = t.centre[1] - o[1];
      if (Math.hypot(dx, dy) > 8) return true;
      return all.has(key([o[0] + a * dx + b * dy, o[1] + c * dx + d * dy]));
    });
    const turn = (2 * Math.PI) / turns, cos = Math.cos(turn), sin = Math.sin(turn);
    let centre = null;
    const candidates = [];
    for (const t of tiles) {
      if (Math.hypot(t.centre[0] - guess[0], t.centre[1] - guess[1]) > 6) continue;
      candidates.push(t.centre, ...t.points);
    }
    candidates.sort((u, v) => Math.hypot(u[0] - guess[0], u[1] - guess[1]) - Math.hypot(v[0] - guess[0], v[1] - guess[1]));
    for (const o of candidates) if (keepsAbout(o, cos, -sin, sin, cos)) { centre = o; break; }
    if (!centre) return { turns: 1, centre: null, mirrors: [] };
    const mirrors = [];
    for (let j = 0; j < 2 * most; j++) {
      const phi = (j * Math.PI) / (2 * most);
      const c = Math.cos(2 * phi), s = Math.sin(2 * phi);
      if (keepsAbout(centre, c, s, s, -c)) mirrors.push(phi);
    }
    return { turns, centre, mirrors };
  }

  root.Multigrid = { ORDERS, directions, rhombType, tiling, penroseShifts, symmetry, gridTurn };
  if (typeof module === 'object') module.exports = root.Multigrid;
})(globalThis);
