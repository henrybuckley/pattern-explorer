# Notes for the hat and spectre tilings

Status (2026-12-22): done. `src/monotile.js` is in the app as Tiles → Hats
and Spectres under Penrose & others, with tests in `test/monotile.test.js`.
The app uses 4 levels of hats scaled by 0.4 and 5 levels of spectres scaled
by 0.27 (`MONOTILES` in app.js), centred on the mean of the tile centres and
cut to tiles within PENROSE_RADIUS + 2; a test checks those patches reach
past 24. Start, Arcs, Bend, Ammann bars, the shift sliders and Halves are
hidden or disabled for them; only the Slide demo appears.

Things found on the way:
- A hat's edges of length 1 meet two neighbours' half-length edges end to end
  (T-junctions), so the edge test splits them in half before matching.
- The spectre patch's middle drifts away from the origin as levels grow
  (at 4 levels the mean of the tile centres is near (74, −63)), and a 3-level spectre
  patch reaches only about 12 units with no gap, so tests use 4 levels.
- Corner types for these tilings include T-junctions (two tiles' corners on a
  third tile's edge), shown as e.g. "2 hats".
- The ⋯ More options button now shows their own options (see the end of
  these notes).

The rest of these notes record the construction it follows.

Matrices are affine `[a, b, tx, c, d, ty]`; `mul(A, B)` applies B first.

## Hat (Craig Kaplan's hatviz, BSD-3-Clause: github.com/isohedral/hatviz)

- `hexPt(x, y) = (x + y/2, (√3/2) y)`
- Hat outline: hexPt (0,0) (-1,-1) (0,-2) (2,-2) (2,-1) (4,-2) (5,-1) (4,0)
  (3,0) (2,2) (0,3) (0,2) (-1,2)
- `matchSeg(p, q) = [q.x-p.x, p.y-q.y, p.x, q.y-p.y, q.x-p.x, p.y]`;
  `matchTwo(p1, q1, p2, q2) = matchSeg(p2, q2) · inv(matchSeg(p1, q1))`
- Starting metatiles (hr3 = √3/2):
  - H: outline (0,0) (4,0) (4.5,hr3) (2.5,5hr3) (1.5,5hr3) (-0.5,hr3). Its
    children are three H hats, placed by matchTwo(hat[5],hat[7],H[5],H[0]),
    matchTwo(hat[9],hat[11],H[1],H[2]) and matchTwo(hat[5],hat[7],H[3],H[4]),
    plus one H1 (reflected) hat:
    mul(ttrans(2.5,hr3), mul([-0.5,-hr3,0,hr3,-0.5,0], [0.5,0,0,0,-0.5,0])).
  - T: outline (0,0) (3,0) (1.5,3hr3), with one hat at [0.5,0,0.5,0,0.5,hr3].
  - P: outline (0,0) (4,0) (3,2hr3) (-1,2hr3), with hats at
    [0.5,0,1.5,0,0.5,hr3] and
    mul(ttrans(0,2hr3), mul([0.5,hr3,0,-hr3,0.5,0], [0.5,0,0,0,0.5,0])).
  - F: outline (0,0) (3,0) (3.5,hr3) (3,2hr3) (-1,2hr3), with the same two
    hats as P.
- constructPatch(H,T,P,F) uses the rule list below. A rule `[i,e,X,k]` places
  X with P = child i's vertex e+1 and Q = child i's vertex e (both
  transformed), then matchTwo(X[k], X[k+1], P, Q). A rule `[i,e,j,f,X,k]`
  takes P = child j's vertex f and Q = child i's vertex e. The rules:
  ['H'],[0,0,'P',2],[1,0,'H',2],[2,0,'P',2],[3,0,'H',2],[4,4,'P',2],[0,4,'F',3],
  [2,4,'F',3],[4,1,3,2,'F',0],[8,3,'H',0],[9,2,'P',0],[10,2,'H',0],[11,4,'P',2],
  [12,0,'H',2],[13,0,'F',3],[14,2,'F',1],[15,3,'H',4],[8,2,'F',1],[17,3,'H',0],
  [18,2,'P',0],[19,2,'H',2],[20,4,'F',3],[20,0,'P',2],[22,0,'H',2],[23,4,'F',3],
  [23,0,'F',3],[16,0,'P',2],[9,4,0,2,'T',2],[4,0,'F',3]
- constructMetatiles(patch), where ev(n,i) is child n's vertex i transformed:
  - bps1 = ev(8,2); bps2 = ev(21,2); rbps = rotAbout(bps1, -2π/3) applied to
    bps2; p72 = ev(7,2); p252 = ev(25,2); llc = intersect(bps1, rbps, ev(6,2),
    p72); w = ev(6,2) - llc.
  - New H outline: [llc, bps1, bps1 + rot(-π/3)w, ev(14,2),
    ev(14,2) - rot(-2π/3)w, ev(6,2)], built step by step: w is rotated by
    -π/3 before each use, so the second use carries a total turn of -2π/3.
    Its children are [0,9,16,27,26,6,1,8,10,15].
  - New P: [p72, p72 + (bps1 - llc), bps1, llc], children [7,2,3,4,28].
  - New F: [bps2, ev(24,2), ev(25,0), p252, p252 + (llc - bps1)], children
    [21,20,22,23,24,25].
  - New T: AAA = newH[2]; BBB = newH[1] + (newH[4] - newH[5]);
    CCC = rotAbout(BBB, -π/3) applied to AAA; outline [BBB, CCC, AAA], with
    child 11.
  - Recentre each new metatile: move its outline centroid to the origin and
    left-multiply every child transform by the same translation.
- Each level: tiles = constructMetatiles(constructPatch(...tiles)). Draw the
  hats by recursing from the top H with the composed transforms.

## Spectre (Smith, Myers, Kaplan, Goodman-Strauss 2023)

The authors' spectreviz (cs.uwaterloo.ca/~csk/spectre/spectreviz.tar.gz) is
BSD 3-Clause, Copyright (c) 2023, Craig S. Kaplan. The values below were first
transcribed from shrx's spectre.py port, which states no licence. On
2026-12-22 all of them were checked against spectreviz's spectre.js: the
outline, Gamma2 at point 8 turned 30°, the quad, the seven rules, R, the
super-quad and the 9×8 table, plus the supertile logic. They match exactly,
so spectreviz is now the credited source (see LICENSES.md).

- s = √3/2. Outline: (0,0) (1,0) (1.5,-s) (1.5+s,0.5-s) (1.5+s,1.5-s)
  (2.5+s,1.5-s) (3+s,1.5) (3,2) (3-s,1.5) (2.5-s,1.5+s) (1.5-s,1.5+s)
  (0.5-s,1.5+s) (-s,1.5) (0,1)
- quad = points [3, 5, 7, 11]. The nine labels are Gamma, Delta, Theta,
  Lambda, Xi, Pi, Sigma, Phi and Psi. Every label but Gamma is one tile;
  Gamma is two tiles: Gamma1 at the identity and Gamma2 (the mystic) at
  mul(ttrans(pt8), trot(π/6)).
- To build supertiles, start from quad = system.Delta.quad and
  R = [-1,0,0,0,1,0]. The rules, as [angle°, from, to], are [60,3,1], [0,2,0],
  [60,3,1], [60,3,1], [0,2,0], [60,3,1], [-120,3,3].
  - Start from T = [I], with a running angle total and the rotation at I.
  - For each rule with a nonzero angle: add the angle to the total, set
    rotation = trot(total), and rotate the quad.
  - Then translate so that rotatedQuad[to] lands on (last T)·quad[from], and
    push mul(translation, rotation) onto T.
  - Finally replace every T by mul(R, T). That gives 8 transforms.
  - superQuad = [T6·q2, T5·q1, T3·q2, T0·q1].
- Children by transform index 0–7 (null means skip):
  - Gamma: Pi, Delta, null, Theta, Sigma, Xi, Phi, Gamma
  - Delta: Xi, Delta, Xi, Phi, Sigma, Pi, Phi, Gamma
  - Theta: Psi, Delta, Pi, Phi, Sigma, Pi, Phi, Gamma
  - Lambda: Psi, Delta, Xi, Phi, Sigma, Pi, Phi, Gamma
  - Xi: Psi, Delta, Pi, Phi, Sigma, Psi, Phi, Gamma
  - Pi: Psi, Delta, Xi, Phi, Sigma, Psi, Phi, Gamma
  - Sigma: Xi, Delta, Xi, Phi, Sigma, Pi, Lambda, Gamma
  - Phi: Psi, Delta, Psi, Phi, Sigma, Pi, Phi, Gamma
  - Psi: Psi, Delta, Psi, Phi, Sigma, Psi, Phi, Gamma
- Draw from Delta after a few levels.

## Tests

Written in `test/monotile.test.js` (same area, covered once by sampled
points, inside edges shared by two, H1 = reflected at about 1 in 7.8, one
handedness per spectre level, and reach of the patches the app draws).

## Kite and dart Ammann bars (done 2026-12-22)

`AMMANN.kites` in penrose.js, same frame as the rhombs (origin b, x along
b→c, y towards halves[0].a; offsets in long edges, Q = (φ−1)/4):
- kite: 0°: Q, 72°: Q, 108°: −Q (three segments, one per family);
- dart: 72°: −3Q, 108°: 3Q, and 0°: −(5−3φ)/4 marked 'notch'.

How it was found: the old fit's lines, kept only where many tiles agreed, gave
a clean global grid (5 families at odd multiples of 18°, gaps 1.809 and 1.118
long edges, ratio φ, families related by 72° turns). Reading that grid off
each half-triangle, with left- and right-handed halves kept apart, gave one
line set per class, except that about 62% of half-kites also had a short clip
of a 36° line at corner a, 0.036 from the corner. That clip is the dart's
notch line: it runs 0.036 behind the dart's notch, and the notch is always
filled by two kite corners that share an edge running back along the dart's
axis to the kites' tips (one long edge from the notch). So the dart clips
that line to [tips, a, c, a'] (itself plus the notch) and draws it straight
across, and the kites leave it out. Then every whole tile, kite or dart,
carries exactly three segments in three families. The old fit's ~3% failures
were all this clip.

Checked (test in penrose.test.js, plus a scratch check at 8 levels): from
both starts, every inner segment end meets exactly one other segment of its
family (no gaps, no overlaps), and each family's gaps come in two sizes in
the golden ratio. Things tried that failed: shifting the whole grid along its
normals (no shift gives one line set per class), its mirror image (much
worse), thinning it to the next-larger Fibonacci grid (worse), and
regrouping the kite tiling's triangles into rhombs to reuse the rhomb bars
(only about half the triangles pair up).

Not checked: Grünbaum & Shephard's figure (said to show 3 segments on a kite
and 2 on a dart). Here a dart has 3, counting the notch bar; the book was not
available to compare.

## Options under ⋯ (done 2026-12-22)

Cluster outlines, Colour by cluster, the hat Shape slider and spectre Curved
edges. 9 new tests in `test/monotile.test.js` (npm test 120/120).

- Clusters: `tiling()` now returns `tiles.clusters[k]`, the clusters k + 1 steps
  above the tiles, each `{ label, tiles }`. Metatiles carry labels (H/T/P/F,
  and the nine spectre labels). The hierarchy has uniform depth, so a tile's
  `path` of cluster ids gives its cluster at each level. For hats the app's
  level 1 = clusters[0] (metatiles, 1–4 hats); for spectres level 1 =
  clusters[1] (first supertiles, 8 tiles for Γ, 9 for the rest, since each
  holds a Γ pair), because clusters[0] are single tiles and their outlines
  would show nothing. Colour by cluster uses the same level 1.
- Outlines: drawn as the union boundary of the cluster's tiles
  (`Monotile.boundary`), not hatviz's idealised metatile polygons, which cut
  across hats. Edges whose midpoint is a corner of the group are cut there
  first (hat T-junctions); then edges used once are chained into loops. Tests:
  every cluster at levels 1–3 gives exactly one loop with area = n × tile area.
  Spectre outlines take ~0.3 s the first time (only clusters with a tile in
  view), then are cached.
- Shape slider: θ from 0 to 90°, Tile(a, b) with a = sin θ, b = cos θ
  (chevron 0°, hat 30°, equal edges 45°, turtle 60°, comet 90°), rescaled to
  the hat's area. `hatShaper` walks the edge graph of the whole patch (long
  hat edges of length 1 split into two short ones) and writes each corner as
  start + A + B (sums of short and long edge vectors); 0 disagreements found
  on the 4-level patch. Reshaped corner = start + αA + βB. This follows the
  paper's statement that every Tile(a, b) admits the combinatorially same
  tilings; I did not read hatviz's own code for this. Checked by sampled
  points at θ = 0, 10, 30, 45, 60, 75, 90 (3 levels, radius 7) and by eye at
  0, 60, 90 in the browser. First move of the slider costs ~0.5 s (the
  shaper), later moves ~30–130 ms.
- Curved edges: cubic Bézier with controls at 1/3 and 2/3 along the edge,
  pushed ±0.17 × edge length to each side. The curve is symmetric under a half
  turn about the edge's midpoint, so it is the same drawn from either end and
  neighbours match exactly. Tested: every shared edge of a 3-level patch
  samples to the same points from both tiles; the curved spectre keeps its
  area (within 0.01) and its outline does not cross itself. Not checked: that
  it is the paper's exact curve (it is "an S", not their drawing).

## Penrose P1: pentagons, stars, boats, diamonds (done 2026-12-22)

`src/pentagon.js`, in the app as Tiles → Pentagons and stars (`penroseKind`
'p1'), tests in `test/pentagon.test.js` (20 tests; npm test 140/140).

Source: Andrew Stacey's TikZ `tilings` package (CTAN
graphics/pgf/contrib/tilings, `tilings_code.dtx`, LPPL 1.3c), which has
the pentagon tiles and an L-system for them. Reimplemented, with credit in
the file header. Its rules (P, Q, R = pentagons next to 5, 3, 2 pentagons;
G star; B boat; D diamond):

- P: `[s>P][sF+Q][+sF+Q][*sF+Q][-sF+Q][_sF+Q]`
- Q: `[s>P][+sFR][*sF*R][-sF+Q][_sF+Q][sF+Q][->fsD]`
- R: `[s>P][-sF+Q][+sF*R][*sFR][_sF*R][sFR][_>fsD][>fsD]`
- G: `[s>G]` plus `[Xse[>d+R][eB]]` for X in '', +, -, *, _
- B: as G, X in '', +, -
- D: `[s>d+R][s>eG][seB]`

Turns: + 72°, * 144°, - 288°, _ 216°, > 180°. s: step /= φ² (it is
1/(2 + 2 cos 72°)). Moves up (y) by step × f tan54/2, F tan54,
d tan54/2 − tan72/2 + sin36, e tan54·cos36. Transforms apply in the
current frame (post-multiplied). Tiles are drawn at the current frame,
scaled by step: pentagons shifted by (−1/2, −tan54/2); star and boat by
(cos72, tan54·cos72); diamond rotated 90° then shifted (−cos18, 0). The
package's "1" only flips a parity used for colouring, so it is dropped.
Shapes are the package's coordinates, copied into pentagon.js.

Things found:
- A diamond's children stick out of it, so the substitution is not a
  partition of each tile; but the overhangs from neighbours make the same
  tiles exactly, so tiles are merged by type and centre. After merging:
  no overlaps, no gaps, no T-junctions (all checked).
- From a single pentagon the cover is only whole out to 0.325 of its edge
  (1/(2 sin36 φ²), a corner of the middle child pentagon): each edge of the
  first pentagon keeps a half-diamond hole whose other half would come from
  a neighbour. From a star it is whole out to its notches (0.526). `patch()`
  uses these (`COVERED`) to pick levels: 6 for a pentagon, 5 for a star at
  radius 26 with edge 0.45, about 7400 tiles, ~45 ms in node.
- Pruning: a branch is skipped when its centre is more than 2.5 of its own
  edges beyond the disc; a test checks the pruned patch equals the full one
  inside the disc.
- Symmetry: from P or G, turns of 72° and mirrors at 18° + 36°k (the same
  angles as Penrose.MIRROR_ANGLES), checked at 3 and 4 levels; a 36° turn,
  half turn, the 0° mirror and a slide fail.
- The type letters match their names: tested that every inner P, Q, R
  pentagon has 5, 3, 2 pentagon neighbours across edges.

Not checked: Penrose's own edge markings (bumps and notches) for the three
pentagon kinds are not drawn, and the six types were not compared with
Grünbaum & Shephard's figure. The pentagon kinds come from the package's
naming, which the neighbour-count test confirms. Corner types are by the
4 shapes only.
