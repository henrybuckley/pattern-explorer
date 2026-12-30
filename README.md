# 2D Pattern Explorer

**Open it at <https://henrybuckley.github.io/pattern-explorer/>**

An interactive explainer of the seventeen ways a flat pattern can repeat.
Pick a group and see a pattern with exactly that symmetry, built from a motif you
can swap, drag, turn or draw yourself. The motif changes, but the group does not,
because the group is the set of moves that carry the pattern onto itself.

Open `index.html` in a browser. There is nothing to install or build, and it
works straight from disk. (The Claude app's built-in preview pane does not load
the page's scripts from disk; any ordinary browser does.)

## Using it

- **Discover a pattern** (how the page opens; P or the button comes back to
  it): for finding a pattern you like without the controls or the
  mathematics. A link to a design opens that design with the full controls,
  and `#full` after the address opens the full controls alone. Discover hides
  everything but the pattern and asks one question at a time: what kind, which
  style (for the kinds with many choices), which one, which version, which colours
  and which finish. Every choice is a picture, and the pattern beside them always shows
  the one picked. ‹ ›, ← → and Random (R) go through the choices. The versions of a
  pattern are other tiles, a shape or a doodle in place of tiles, other
  proportions, edges and joints, or colours shared out another way: named ones
  change one thing, and **Make new versions** makes three, with everything changed at random.
  **Make new colours** invents colour schemes (N does either). Between them,
  every setting of the full controls that changes the pattern can come up,
  apart from the lines and marks under Show, which are always off here. The
  slider on the pattern zooms, a hint says what dragging the pattern does until
  it has been dragged or the hint closed, dragging changes only the version showing and **Reset** undoes it, and
  **Handmade look** is Variation. Back (Backspace) goes up a step. The last screen saves a
  picture, copies a link, starts again or opens the full controls with the
  pattern in them. × goes to the full controls: with what you have
  picked, if the page opened in Discover, or else with the pattern you had. Names here
  are everyday ones ("Snowflakes" for p6m), with no notation.
- **Favourites** (the heart on the pattern, or V, saves the one showing; B
  opens the gallery): kept in this browser only. Each opens the design, copies
  its link or is removed, and a removed one can be put back until the gallery
  closes.
- **Group**: two menus. **Family** picks wallpaper (the 17), friezes,
  rosettes, hyperbolic, sphere or never repeating; the **Group** menu then
  lists only that family's groups (the 17 in lattice sections, ◆ marking the
  ones with Archimedean tilings; the sphere's in regular solids and families
  with n). Choosing a family goes back to the group you last saw in it. A
  group's own numbers sit just after the menus: **n** for a rosette or a
  sphere family, **Triangle** and **Middle** for a hyperbolic pattern. The
  ‹ › buttons and ← → keys step through every group of every family in menu
  order. **All groups…** (A) shows every group as a button, family by family,
  puts focus on the current one, and closes once you pick. The
  side panel holds only the chosen group's description, so it is always in
  view. It says what to look for, gives the
  crystallographic and orbifold names, says how the group differs from the ones it
  is most easily mixed up with, and shows the flowchart route that identifies it.
- **Motif**: **Shapes**, four ready-made shapes (Letter F, Bird, Leaf and
  Flag, none with any symmetry of its own), picked in the menu beside the
  button; the menu is always there, so the buttons after it never move, and
  picking from it shows that shape. Or None.
  Drag the pattern to move the motif and every copy follows; with Fundamental
  domain on, the original inside it is drawn brighter.
  Switch to **Draw** and every stroke you draw is copied by the symmetry, like a
  kaleidoscope. Turn and Size change the motif; Reset puts it back in the
  fundamental domain, where its copies never overlap.
- **New design** (N): a random tiling in the current group, for inspiration, say
  for a tiled wall. It picks the number of tile shapes, where the seeds sit, how
  far the edges interlock, a colour scheme (Delft blue, zellige, terracotta,
  marble and others), how the colours are laid out (by tile shape, mirror images
  apart, copy by copy round a centre, or cell by cell) and the grout width. The
  caption names the choices. Every design keeps the group's symmetry, and it
  works for the Penrose tiling too. **Colours** picks a scheme by name; Plain is the blue and orange that show
  the symmetry best.
- **Finish**: what the tiles are made of, or how they are painted, drawn or
  printed, each tile keeping its shape. Materials: glazed ceramic, mosaic,
  marble and stained glass (rich panes in thick lead, light glowing through). Wood: oak, pine, mahogany, walnut and mixed wood (each tile
  shape its own wood), always in the woods' own
  colours (each tile shape gets its own board, grain along or across).
  Textiles: fine cloth, a broad weave, quilt, felt and fur. Painted: watercolour, oil
  paint, pointillism in Seurat's manner, and a Mondrian style (his red,
  yellow, blue, white and black, by how light each colour is, with thick
  black bars). Drawn: pencil hatching, soft pencil shading and charcoal. Printed and cut: random patterns (each tile shape spots,
  stripes, zigzags, wavy lines, checks or gingham), cut paper (coloured paper on paper, with a slight shadow),
  pop art (Ben-Day comic dots and black outlines) and woodcut (the colour as
  a deep ink with lines gouged out of it). The painted and drawn ones are done as on one
  sheet: no grout, the paper or canvas showing where the brush or pencil
  missed, and each tile spilling a little over its neighbours. Otherwise the
  line between tiles suits the finish: grout for the hard materials and
  patterns, a tight dark joint for the woods and the weave, a sewn seam for
  cloth and quilt, lead for stained glass. Glazed tiles round down into the
  grout, and mosaic chips each have a little relief, some glazed, some matt. **Variation** (0 to 1) makes each
  tile a little different, as real tiles are: lighter or darker, its texture
  turned and shifted. At 0 every copy is exactly alike, so the symmetry is
  exact; above 0 the caption says it is only nearly exact. New design
  sometimes picks a finish, and links and saved pictures keep it. It works
  for tiles, motifs, Archimedean, Escher-style, Penrose and hyperbolic
  patterns.
- **Tiles** (T, the default): instead of a motif with gaps, tiles that cover the whole plane.
  Each tile is the part of the plane nearer to one copy of a seed point than to
  any other (a Voronoi or Dirichlet cell), so the copies fit with no gaps or
  overlaps. **Tile shapes** gives one, two or three different tiles; drag to move
  the seeds and watch the shapes change. **Interlock** bends the edges in matching
  pairs, as Escher did, so the tiles lock together. Edges on mirrors stay
  straight, and an edge that a half turn or reflection maps onto itself only
  bends in a way that move keeps, so the symmetry is never lost.
- **Tilings…** (H), at the right of the top row, opens the tilings of the
  current family with a picture of each: on a flat pattern a panel with three
  tabs, Archimedean tilings, Tile layouts and Escher-style tiles; on a
  hyperbolic pattern the hyperbolic tilings; on a sphere the polyhedra.
- **Archimedean tilings** (H, the first tab of Tilings…): all 11 tilings
  by regular polygons, edge to edge, with every corner alike, each with a
  small picture, its corner name, an everyday name and its group. Pick one
  and the page goes to its group with that tiling showing. The groups that
  have one (cmm, p4m, p4g, p6, p6m) are marked ◆ in the Group menu
  and in All groups, and their panel lists their tilings as links. The **Archimedean** motif button shows one in the current group.
  Once you have picked one, the **Tiling** menu lists all 11, each with its
  group, so you can go straight from any to any; ‹ › keep showing
  Archimedean tilings in each group that has one, show tiles in the groups
  between (the caption says why) and pick the tilings up again after them.
  Clicking Tiles, T, a motif or New design in a group without one stops
  that. The **Archimedean** motif button is there in every group, greyed
  out (with a tooltip saying where they are) where there is none, and hidden
  in the quiz. The tilings are named by
  the polygons round a corner: 3.3.3.3.3.3 (triangles), 4.4.4.4 (squares),
  6.6.6 (hexagons), 3.6.3.6, 3.4.6.4, 3.12.12, 4.6.12 and 4.8.8 (the
  octagon-and-dot floor), 3.3.3.4.4 (elongated triangular, cmm), 3.3.4.3.4
  (snub square, p4g) and 3.3.3.3.6 (snub hexagonal, p6, which comes in left-
  and right-handed versions). **Tiling** picks one of the group's; each is
  shown in its own group, so the overlays and Act it out show exactly the
  symmetry that tiling has. The caption and the panel name it and the
  corner. **Colour by** colours the tiles by shape, by which way they face (for
  example the snub square's squares, turned two ways), by position (the snub
  hexagonal's two kinds of triangle) or, for squares and hexagons alone, as a
  chequerboard or in three colours. They are also listed, by name, under
  "Archimedean tilings" in All groups. New design keeps the tiling and changes the colour
  scheme, how it is laid out and the grout; colouring by direction or
  chequerboard keeps only part of the symmetry, and the caption says so.
  Drag moves around the tiling.
- **Tile layouts** (Y, the second tab of Tilings…, the **Layout** motif
  button for a layout in the current group, or "Tile layouts" in All groups): the patterns tilers lay
  with tiles you can buy. Stack bond, vertical stack, running bond (subway)
  and third offset; herringbone at 45° and straight, double herringbone,
  chevron; basketweave and basketweave with a small square; hopscotch,
  windmill, Versailles (French pattern, four sizes); hexagon, long hexagon,
  fish scale and arabesque. Picking one moves to its wallpaper group (stack
  bond 1:1 is p4m, running bond cmm, herringbone pgg, chevron pmg,
  basketweave p4g, hopscotch and windmill p4, third offset p2, Versailles
  p1, hexagons p6m, fish scale cm, arabesque cmm) and lays it so the
  group's mirrors, glides and centres fall on the layout. Proportion picks
  1:1 to 1:4 tiles where the layout has a choice (it can change the group:
  stack bond 1:2 is pmm). Colour: by size, by direction, or alternating;
  when colours keep less symmetry than the tiles, the note says which
  group the coloured version keeps. Under ⋯ are Grout and Turn. Finishes
  work per tile, and wood grain runs along each plank. New design keeps the
  layout and changes colour and grout, and in a group that has layouts
  sometimes picks one.
- **Escher-style tiles** (E, the third tab of Tilings…, or the
  **Escher** motif button): one tile, bent into a creature or a shape, copied
  over the plane by its group, as in Escher's interlocking tilings. Eleven new
  designs (not copies of Escher's own): a fish and a fox head (p1), a bird in
  flight and a leaf (pg), a puzzle piece (p4), a turtle (p3), a pinwheel
  flower (p6), a moth (cm), kissing fish (pmg), a three-pointed star (p31m)
  and a curled cross (p4g). Below them the browser shows all 81 isohedral
  tiling types in Craig S. Kaplan's tactile library, grouped by wallpaper
  group, each with gentle curves ready to reshape. Every group but p3m1 has
  some (a tile cut out by p3m1's mirrors always has more symmetry, p6m). In
  pmm, p4m and p6m every edge lies on a mirror, so those tiles stay straight.
  Picking a design or type goes to its group; picking Escher in a group shows
  a design or type of that group. The **Design** menu switches between them. Tiles that touch always
  get different colours (two to four). New design keeps the design and changes
  the colours and grout. With **Reshape** on, the original tile is outlined
  with white dots: drag one to bend that edge, and the matching edge (the one
  the group carries onto it) follows on every copy. Double-click an edge to add
  a dot, or a dot to remove it. A change that would make the tile cross itself
  is refused. **Undo reshaping** puts the design back. A link keeps the design
  and, if it fits, the reshaped edges.
- **Full screen** (the ⛶ icon at the top right of the pattern, or Enter): the pattern alone on the whole screen; Escape or the
  button in the corner comes back.
- **Save image** (the ↓ icon beside it, or S): the pattern as a PNG, 2400
  pixels on its long side, framed as on screen and named after the design
  (`p4m-terracotta.png`, `rosette-d8-blush.png`, `hyperbolic-4.6.14.png`).
  Any overlays that are switched on are included, so it can be a diagram;
  the key, hint and note never are. Opened as a file or from a server, the
  picture downloads. Inside the claude.ai artifact, which blocks downloads,
  it opens in a small window instead: right-click or long-press it to save
  it, or try Copy picture.
- **Copy link** (the link icon, or K): copies a link that opens exactly this
  design: group, motif or tiles and their settings, seed position, turn,
  size, colours and grout, zoom, overlays, the Penrose, Archimedean and
  hyperbolic settings (triangle, middle, slide), and the drawing if it fits
  (the message says when it is simplified or left out). The design goes in
  the address after `#`, as `#v2-` and letters, digits and hyphens only,
  since claude.ai passes only a plain `#name` through to the page, and only
  about 128 characters of it (tested: 127 got through, 129 did not). Every
  design without a drawing fits in that (typically about 60 characters);
  inside the artifact a drawing fits only if it is very short. Inside the
  artifact the link points at its public page,
  https://claude.ai/artifact/LY9BNFHVHtiVw38YSwNjL3; opened from a file or
  a server, at that address, with room for long drawings. Copying rounds the
  design to what the link keeps (far below a pixel), so the link reopens it
  exactly. If copying is blocked, the link is shown to copy by hand. A code
  that isn't a design, such as the `#v1-` codes of the first version (live
  for about an hour), is ignored and the page opens as usual.
  Both icons are hidden in full screen and in the quiz.
- **Show**: the lattice and its cell, the fundamental domain, rotation centres
  (with the standard symbols: lens for 2-fold, triangle, square and hexagon for
  3-, 4- and 6-fold), mirrors (solid) and glide lines (dashed). Colour mirror
  images paints reflected copies orange and the rest blue. Note (I) shows or
  hides the note at the foot of the pattern; it stays off once switched off.
- **Act it out**: carries the whole pattern through one of the group's
  symmetries (a slide, a turn about a centre, a reflection or a glide) so you can
  see it land back on itself. It starts paused; Space plays and pauses.
- **Identify a pattern** (Q): a random group with a random motif or tiles, at a
  random angle. Four buttons at the top of the quiz choose what it covers:
  **Wallpaper groups** (the 17, the default), **Friezes** (the 7), **Both**
  (each round is a wallpaper group or a frieze, half and half) or
  **Rosettes** (Cn or Dn, n from 1 to 12, with their own two questions); choosing one
  starts a new round, and a round left unanswered is not scored. Answer up to
  four questions, the flowchart for that kind of pattern, or guess with All
  groups, which then lists only that kind (the 17 and Penrose, or the 7
  friezes; never the Archimedean tilings). A frieze round keeps the strip
  level but may show it upside down, and slides it along by a random amount,
  so where the motif sits gives nothing away. Each round starts with Colour
  mirror images and any New design colours off (they would show whether there
  are mirrors), and puts them back afterwards. Hints switch on the overlay
  that answers the question. A wrong answer shows where your route left the
  right one. The score is kept separately for wallpaper groups and friezes.
- **Friezes (borders)**: after the 17, in the menu and in their own section of
  All groups: the 7 patterns that repeat along one direction only, in a strip,
  as in a border or a row of tiles. Each shows its crystallographic name (four
  places: p, the largest turn, then m or 1 across the strip, then m, g or 1
  along its middle), its orbifold name and Conway's nickname: p1 (∞∞, hop),
  p11g (∞×, step), p1m1 (*∞∞, sidle), p2 (22∞, spinning hop), p2mg (2*∞,
  spinning sidle), p11m (∞*, jump) and p2mm (*22∞, spinning jump). Motifs,
  Draw, overlays, Act it out and New design work as for the 17, inside the
  strip. Tiles become border tiles: the strip's Voronoi cells, cut off at its
  edges. The panel's "Recognising it" uses a frieze flowchart of up to four
  yes-or-no questions: a mirror across the strip? A mirror along its middle?
  A glide? A half turn? The quiz uses the same flowchart when set to Friezes
  or Both.
- **Rosettes (about one point)**: after the friezes: patterns about a single
  point, with no slides at all, as in a rose window, a hubcap or a flower.
  There are two kinds for every n: **Cn**, only the n turns about the centre
  (orbifold n), and **Dn**, which adds n mirrors through it (orbifold *n);
  C1 has no symmetry and D1 one mirror. Since there are infinitely many, the
  Rosettes family has two entries, Cn and Dn, and **n** (1 to 12)
  is a menu beside the Group menu ([ and ] change it too); All
  groups has a row of C1 to C12 and a row of D1 to D12. The rosette is drawn
  once, filling the view, in a disc. Motifs, Draw, overlays (the centre with
  its order, the mirrors, the fundamental domain as a wedge from the centre)
  and Act it out (turn by 360°/n, reflect, and a slide that fails) work as
  for the 17. Tiles are the disc's Voronoi cells, cut off at its rim; New
  design makes rose windows (two or three tile shapes, coloured by shape,
  or for Dn sometimes by mirror image; colouring copy by copy would break
  the turns, so it is not used). The panel gives the facts, how Cn and Dn
  differ, the wallpaper group in which the rosette appears as the symmetry
  at a point (only n = 1, 2, 3, 4 and 6 can: the crystallographic
  restriction; the Penrose tiling's centre is D5) and everyday examples.
  What the names mean gives the point-group name (n, or nm, or nmm for an
  even n, as in 4mm) and the orbifold costs: n costs (n−1)/n and *n costs
  1 + (n−1)/2n, always under 2, with Conway's "magic theorem" in three cases
  (under 2 a pattern about a point, exactly 2 a repeating pattern, over 2
  the hyperbolic plane). The quiz has a fourth setting, **Rosettes**: a
  random Cn or Dn (n up to 12) and two questions: any mirrors? How many
  times does it repeat round the centre? The n menu is hidden in the quiz.
- **Hyperbolic (Circle Limit patterns)**: after the rosettes, in the menu
  as Hyperbolic *pqr (mirrors) and Hyperbolic pqr (turns only), and in their
  own section of All groups. A kaleidoscope of three mirrors meeting at
  180°/p, 180°/q and 180°/r makes a triangle; when those angles add up to
  less than 180°, its reflections tile only the hyperbolic plane, drawn here
  in Poincaré's disc (true angles, copies shrinking towards the rim). The
  groups offered are *237, *238, *245, *246, *255, *266, *334, *335, *344 and
  *444, and the same ten as pqr, the turns alone (each copy fills two
  triangles, none is reflected). **Triangle** picks p, q and r ([ and ] step
  through them) and **Middle** which corner sits in the middle of the disc.
  Shapes and Draw copy the motif or strokes into every triangle (pqr: every
  other one). **Tiles** cuts each triangle into pieces round its corners: one
  shape gives the polygons round the middle corner, so the regular tilings
  {7,3}, {3,7}, {8,3}, {5,4}, {4,5}, {6,4}, {5,5}, {6,6} and so on; two or
  three shapes give star patterns, meeting at a point you can drag. For pqr
  the two halves of each copy are in two shades, so no mirror keeps the
  tiles. Interlock is greyed out here. New design picks shapes, the meeting
  point, colours and grout (grout and lines shrink with the tiles). **Slide**,
  next to Move and Draw, drags the whole disc: a slide of the hyperbolic
  plane (dragging also slides the disc when there is nothing else to move).
  Overlays: Lattice shows the grid of triangles (there is no lattice), the
  fundamental domain (the triangle, or for pqr a kite of two), rotation
  centres with their symbols (an n-gon for 7 and 8), shrinking with their
  triangles, the mirrors (every side) and, for *pqr, the shortest glides,
  dashed (in *237 they run through the half-turn centres). Act it out turns
  about each kind of corner (a Möbius map of the disc) and, for *pqr,
  reflects in the mirror through the middle and glides along the shortest
  glide line, flipping first and then sliding; for both kinds, **Slide**
  moves the disc along a line, by the reflections in two mirrors that cross
  it at right angles and never meet (drawn dashed for *pqr). For a glide or
  slide the disc is first moved so that its line goes across the middle.
  The panel gives the corner angles and why it is hyperbolic: the orbifold
  costs add up to more than 2, and links to the triangle's uniform tilings.
  They are not in the quiz.
- **Hyperbolic tilings**: **Tilings…** (at the right of the top row), "Tilings with
  pictures…" under Hyperbolic in All groups, or H while a hyperbolic pattern
  is showing, opens a browser like the Archimedean one: 38 tilings of the
  hyperbolic plane by regular polygons with every corner alike, each with a
  picture, grouped by triangle. They are Wythoff's: a corner at a corner of
  the triangle, on a side (where the bisector of the opposite corner meets
  it) or at the incentre, joined to its mirror images. Each triangle with a
  right angle gives seven: the regular pair, which are duals ({7,3} and
  {3,7}, {8,3} and {3,8}, {5,4} and {4,5}, {6,4} and {4,6}), rectified
  (3.7.3.7), truncated both ways (3.14.14 and 6.6.7), cantellated (3.4.7.4)
  and omnitruncated (4.6.14). *255 and *266 give {5,5} and {6,6} and their
  truncations; *334, *335 and *344 give two each; triangles with two equal
  corners leave out the tilings with more symmetry (they belong to a smaller
  triangle), and *444 gives none of its own. Each card gives the corners
  (3.7.3.7), an everyday description and which kind it is. Picking one shows
  it as the tiles of its *pqr, the biggest polygon in the middle, a colour
  for each size of polygon. Drag slides the disc; New design keeps the
  tiling and changes the colours and grout; choosing another motif, tile
  shapes or triangle leaves it. The pictures are drawn one at a time after
  the cards appear.
- **Sphere (the finite groups of the sphere)**: after the hyperbolic
  groups, under Sphere in the Family menu (332 … *532, then nn … *22n
  with n beside the Group menu), and under Sphere in All groups. These complete the orbifold story:
  costs add up to exactly 2 for the plane, more than 2 for the hyperbolic
  plane, and less than 2 on a ball, exactly 2 − 2/N for N copies (*532, 120
  copies, costs 119/60). There are seven polyhedral groups (332, *332, 3*2,
  432, *432, 532, *532: the tetrahedron, cube and dodecahedron, with and
  without mirrors) and seven families for a chosen n from 2 to 12 (nn, *nn,
  n*, n×, 22n, 2*n, *22n), picked with the **n** menu that appears next to
  the motif buttons, or [ and ]. The pattern is drawn on a shaded ball seen
  from far away, with the back half hidden. **Spin** (in place of Slide)
  turns the ball by dragging; with Move, dragging on the ball moves the
  motif or the tile seeds, and dragging off it spins. Motifs, Draw, tiles
  (1–3 shapes), New design, Colours, Finish, Save image and Copy link all
  work; the link keeps the way the ball is turned. Overlays show the turn
  axes where they come out of the ball (marked by order), mirrors as great
  circles, the grid of triangles of the biggest kaleidoscope the group sits
  in, and the fundamental domain. Act it out turns about an axis, reflects
  in a mirror, or (n× and 2*n) turns and reflects at once. They are not in
  the quiz.
- **Polyhedra as tilings of the sphere**: **Tilings…** (at the right of
  the top row, on a sphere pattern), "Polyhedra with pictures…" under Sphere in
  All groups, or H, opens a browser of the regular and semiregular
  polyhedra puffed out onto the ball: the 5 regular solids, the 11
  Archimedean solids that have mirrors, and the prisms (3, 5, 6 and 8
  sides), made by Wythoff's construction in *332, *432, *532 and *22n, each
  card with its corners (5.6.6), a plain description ("three pentagons at
  every corner") and its name. The snub cube and snub dodecahedron (no
  mirrors) and the antiprisms are not included.
- **Never repeating** (Penrose & others): the last family in the Family menu, whose Group
  menu lists each kind (Penrose rhombs, kites and darts, pentagons and stars,
  de Bruijn grid, hats, spectres; ‹ › stop here once), and "Never repeating" in
  All groups: tilings that never repeat, so they have no wallpaper group, but
  can have turns no repeating pattern can. Drag to move around; Act it out
  offers whatever turn and mirror the tiling really has, and a slide that fails.
  - **Rhombs** (Penrose's P3) or **kites and darts** (P2), made by cutting golden
    triangles again and again. **Start** picks the other symmetric version: for
    kites, a sun of five kites or a star of five darts at the centre; for
    rhombs, growing from ten thin rhombs or five thick ones.
  - **Pentagons and stars** (Penrose's first tiling, P1, from 1974): regular
    pentagons, five-pointed stars, boats (a star less two points) and thin
    diamonds (36° rhombs), all with the same edge. The pentagons come in
    three kinds, told apart by Penrose's matching rules; here they are shown
    in three blues, by how many pentagons each one touches (5, 3 or 2), and
    By tile has a key. **Centre** (under ⋯) puts a pentagon or a star at the
    exact 5-fold centre. Arcs, Bend and Ammann bars are for the other kinds
    and are hidden here.
  - **Ammann bars**: short segments on each tile that join into five families
    of unbroken straight lines, spaced long and short in the golden ratio. A
    rhomb carries one segment in each of the five directions; a kite or dart
    carries three. A dart's bar behind its notch runs straight across the
    notch, over the corners of the two kites that fill it.
  - **Arcs** draws Penrose's matching arcs, which join across the edges into
    curves and closed loops. **Bend** bends the edges in matching pairs, so the
    tiles fit only as Penrose's rules allow, as with his "chickens".
  - **De Bruijn grid**: rhombs placed where lines of 5, 7, 8 or 12 directions
    cross (de Bruijn's pentagrid and multigrid), with one slider per family of
    lines. With five directions and **Penrose rule** on (the shifts add up to a
    whole number) it is a true Penrose tiling; 8 directions give the
    Ammann–Beenker tiling. Under ⋯, **Equal shifts** sets equal shifts, giving an exact
    centre; **Random shifts** almost always gives no exact symmetry at all,
    only near-symmetry everywhere. The panel says which, and why.
  - **Hats** and **spectres**: the 2023 aperiodic monotiles of David Smith,
    Joseph Myers, Craig Kaplan and Chaim Goodman-Strauss, single shapes whose
    copies tile the plane only without repeating. The hat needs some
    mirror-image copies (about 1 in 8, in the second colour); the spectre needs
    none, and its "mystic" spectres are coloured instead. Neither tiling has
    any symmetry, so Act it out offers only the slide that fails. Their options (Level, Shape and Curved edges under ⋯):
    - **Cluster outlines** and **Level**: the outlines of the clusters each
      tiling is built from. For hats, level 1 is the metatiles H, T, P and F
      (4, 1, 2 and 2 hats); each level up groups them into bigger clusters of
      the same four kinds. For spectres, level 1 is the clusters of 8 or 9
      tiles in nine kinds (Γ, Δ, Θ, Λ, Ξ, Π, Σ, Φ, Ψ), grouped the same way.
      Outlines follow the tiles' own edges, and big enough clusters show
      their letter. **Colour by → Cluster** colours each tile by its level 1
      cluster's kind (it works with the Colours schemes).
    - **Shape** (hats): the hat is Tile(a, b) of the paper, with short edges a
      and long edges b, a : b = 1 : √3. The slider runs from the chevron
      (a = 0) through the hat, equal edges (the spectre's outline) and the
      turtle (√3 : 1) to the comet (b = 0), redrawing the same tiling with the
      new lengths at the same area. It snaps to the named shapes.
    - **Curved edges** (spectres): every edge becomes the same S-shaped
      curve. Neighbours still meet exactly, and a mirror-image spectre no
      longer could.
  - **Colour by** tile, direction, corner type (with Conway's names sun,
    star, ace, deuce, jack, queen and king for kites and darts) or, for
    Penrose's own tiles, by halves.
- **More options** (the ⋯ button next to the Motif heading) shows the less
  used settings: Turn, Size and Reset position for motifs; Grout for a
  layout; Start, Bend, the shift sliders, Penrose rule, Equal shifts and
  Random shifts, cluster Level, hat Shape and spectre Curved edges for the
  never-repeating tilings. It is always in the same place, shown pressed while
  open, and greyed out when a pattern has none. New design keeps the kind of
  tiles you chose.
- **How the controls are laid out.** The Motif group has three lines that
  keep their places: what fills the pattern (Shapes, Tiles, None, then
  Archimedean, Layout and Escher, which only the 17 wallpaper groups have);
  how it looks (New design, Colours, Finish, Variation); then Move, Draw (and
  Slide or Spin), Clear drawing, followed by the settings of whatever is
  showing. A control that belongs to the current family but doesn't apply
  just now is greyed out with its hover text saying why (Interlock on a disc
  or ball, Colour mirror images where the pattern has colourings of its own);
  a control of another family is hidden, and such controls always come last
  in their line. On/off settings are checkboxes, one-of-a-few choices are
  rows of buttons, picture panels open from buttons ending in "…", and
  hover text ends with the key in brackets.
- **What the names mean**, under each group's names in the panel, takes both
  names apart symbol by symbol: the crystallographic name (p or c, the largest
  turn, then m, g or 1 for each main direction) and Conway's orbifold name
  (o, ×, * and the digits), with each orbifold symbol's cost. The costs add up to
  exactly 2 for every wallpaper group, and to 9/5 for the Penrose tiling. For a
  frieze each ∞ (an end of the strip) costs 1, or ½ after a *, and the costs
  add up to 2 again. For a rosette or a pattern on a sphere they add up to
  less than 2, and for a hyperbolic pattern more than 2.
- **?** lists every control, explains the symbols and how both kinds of name
  are put together, and takes apart the names of the group on show.

On a phone the pattern comes first, then the controls, then the description.

## How it works

- `src/groups.js` defines each group the way the International Tables for
  Crystallography do: a lattice and, in cell coordinates, one operation per
  position of the motif in the cell (`-x+1/2,y+1/2` and so on). Rotation centres,
  mirrors and glide lines are not typed in: they are worked out from those
  operations, so the overlays cannot disagree with the pattern. It also holds a
  fundamental domain for each group and the text shown in the panel.
- The friezes are in `src/groups.js` too, built the same way, on a "lattice"
  whose second vector is 1000 long, so the other copies of the strip lie far
  outside any view. Their operations keep the strip |y| ≤ 0.4, and their
  mirrors, glides and half-turn centres are worked out just as for the 17.
  Their ids are `f-p1` and so on, since p1 and p2 are wallpaper groups too.
- The rosettes are in `src/groups.js` as well (`Groups.rosettes`, ids
  `r-c1` … `r-d12`, and `Groups.rosette(type, n)`). They have no
  lattice, so their operations (the n turns, and for Dn the n mirrors, the
  first straight up the page) are written in the plane, not in cell
  coordinates; a 72° turn has no cell coordinates. Their centre and mirrors
  are still worked out from those operations. The fundamental domain is a
  wedge to the rim of the disc (radius 1). Their text (look, comparisons,
  examples, which wallpaper group shows each crystallographic one) is built
  per n in the same file.
- `src/motifs.js` holds the motifs and places one in a group's fundamental
  domain, in the largest circle that fits.
- `src/tiles.js` makes the tiles: Voronoi cells of the seeds' copies, with
  each edge paired with the edge the group carries it onto, so bends match.
- `src/penrose.js` makes Penrose tilings by cutting a wheel of golden
  triangles into smaller ones again and again, and holds their symmetry.
- `src/pentagon.js` makes Penrose's first tiling, P1, by substitution: each
  tile is replaced by tiles φ² times smaller, again and again. The rules
  reimplement the pentagon Lindenmayer system in Andrew Stacey's TikZ
  `tilings` package (CTAN, LaTeX Project Public License 1.3c; see
  LICENSES.md). A diamond's
  children stick out past it, but neighbouring tiles' children then make the
  same tile, so copies are merged. Branches that cannot reach the view are
  skipped.
- `src/multigrid.js` makes de Bruijn's grid tilings, and finds their exact
  symmetry from the grid itself: a turn is a symmetry only if it carries every
  family of lines onto a family of lines, which no look at the tiles could
  settle, since every patch, symmetric ones included, turns up again nearby.
- `src/monotile.js` makes the hat and spectre tilings by substitution:
  clusters of tiles grouped into bigger clusters of the same kinds, again and
  again (following Craig Kaplan's hatviz for the hat and his spectreviz for
  the spectre, both BSD 3-Clause: see LICENSES.md). It also lists each level's clusters, works
  out their outlines, reshapes hat tilings to any Tile(a, b), and gives the
  S-curve for the spectre's edges.
- `src/menus.js` sorts every entry of the old single Group menu into the
  Family menu's six families (and the 17 into lattice sections), in one order
  that the menus, All groups and the ‹ › stepping all share. The
  never-repeating entry is split into its kinds there (menu values such as
  `penrose:hats`); group ids and links are unchanged.
- `src/layouts.js` holds the tile layouts as plain data in tile units (a
  tile's short side is 1): the tiles of one repeat and the two steps that
  repeat them. No symmetry is typed in. Every move that carries a tile onto
  a tile of the same shape is tried on a patch of the layout; the ones that
  fit give its wallpaper group, and those that also keep colours give each
  colouring's group. Then a frame is searched for that lines the app's own
  group (a `Groups.variant` for the layout's lattice) up with the layout, so
  overlays land on its mirrors and centres; `cell` gives the tiles in one
  cell of that group for drawing. The groups found are written in `KNOWN`
  so the page need not search for all of them; a test checks the search
  still finds exactly those.
- `src/archimedean.js` makes the 11 Archimedean tilings from their groups:
  one polygon of each kind the group cannot carry onto another (one to three
  per tiling), copied by the group's own operations. The polygons are written
  with edges 1 and the lattice L edges long, then scaled to the group's cell.
  The elongated triangular tiling needs a centred rectangular cell 2 + √3
  times as tall as it is wide, so `Groups.variant` builds cmm on that
  lattice for it (same id, its own `key`). It also lists the groups that
  have one (`GROUPS`), gives each tiling an everyday name, and draws the
  browser's pictures as SVG straight from the same polygons (`thumbnail`).
- `src/isohedral.js` holds the isohedral tiling types: one tile copied over
  the plane by a wallpaper group with every copy alike. Its tables come from
  Craig S. Kaplan's tactile-js (BSD licence, see `LICENSES.md`): 81 of the 93
  types of Grünbaum and Shephard, labelled with their IH numbers (tactile
  leaves out 12 whose tiles always have extra symmetry). Tactile gives each
  type's corners, copies and translations as linear functions of a few
  parameters; this module works out the group those copies form and places
  the tile in the app's own frame for that group (a turn, scale and shift), so
  the group's operations put down the copies and the overlays line up. A
  tile with symmetry of its own (between mirrors, say) is copied once per
  distinct position. For each edge, the module finds the move of the group
  that carries some edge onto it. That gives the edge's role (J, paired with
  another edge; S, a half-turn about its middle, so an S-curve; U, a mirror
  across its middle, so a symmetric curve; I, on a mirror, so straight) and,
  when the tile has no symmetry of its own, Heesch's letters for the type
  (T slide, G glide, C half-turn, C3/C4/C6 turns about a corner). Bends are
  points (t along, n across) on the first edge of each set of matching
  edges, joined by a smooth curve and carried to the others by the moves. It
  also finds a colouring in which touching tiles differ (a search over a 1 to
  4 cell repeat) and checks that a bent tile does not cross itself.
- `src/escher.js` holds the ready-made designs as data: type, parameters,
  where the tile sits (`place`), bends, colours, zoom, and marks (eyes,
  lines) drawn on every copy. It also makes a plain design for every other
  type. The first seven designs were made before the port with a hand-built
  module that numbered edges differently; `legacy` maps the old numbers so
  links made then still open with their reshaped edges.
- `src/design.js` writes a design as a link code and reads it back:
  `key=value` fields after `v2-`, only those that differ from the defaults
  and that the kind of pattern uses, with menu choices as one letter,
  palettes by number and numbers without a leading zero; the hyperbolic
  slide is three numbers (where the middle went, and the turn). The text is
  written one character for one: letters, digits and `-` as they are,
  punctuation as capitals (`=` E, `;` S, `.` P, `,` C, `*` X, `:` K, `/` L)
  and a capital as Q and the letter. Reading checks every field (type,
  range, allowed characters) and drops any that fail; anything that isn't a
  v2 code gives null. The app
  then checks the values against what exists. A saved picture is drawn by
  the same code as the screen, into a bigger canvas: `ctx` points at it for
  the moment and `exportRatio` stands in for the device pixel ratio.
  A colour scheme made in Discover has no number, so its colours go in the
  code, three characters each.
- `src/discover.js` holds what Discover offers, with no page code: the
  choices and their everyday names, the maker of colour schemes (it works in
  OKLCH and keeps the colours and the grout apart), names for those schemes,
  and the favourites list.
- `src/versions.js` makes the versions of a pattern, named and random. A new
  setting that changes the pattern belongs there too, so that Discover can
  reach it.
- `src/discoverpage.js` is the page part: the screens, their pictures (drawn
  only as they come into view, by the same code as the pattern) and the
  gallery.
- `src/finishes.js` draws the finishes. Each is a flat fill in the tile's
  colour with a texture over it (or a texture made in the colour, for the
  woods, pencils, charcoal and dots): a square bitmap made from seeded, periodic
  noise (so it repeats with no seam and is the same every time), drawn
  through a canvas pattern in the tile's own frame, so the move that made a
  copy carries its texture too. That is why Variation 0 keeps the symmetry
  exact. Variation gives each copy its own shift, turn and shade from a hash
  of which copy it is, so nothing flickers while dragging. Bitmaps depend
  only on the finish, their size (64 to 1024 pixels, by zoom), whether the
  colour is dark, and for mosaic the grout, for quilt the print and for
  the colour-made ones the colour itself, so there are few, and they are
  cached. The finishes done as on one sheet tell the app their ground
  (`ground`), which it paints instead of the grout, and each tile gets a
  wobbly outline that strays over or short of its own (`OUTLINE`), as do cut
  paper. The glaze's gloss and rounded edge (`bevel`), watercolour's pooled
  edge, the quilt's padding, oil's broken strokes along the edge, the cut-outs'
  shadows and a drawing's outline are drawn per tile; tiles wholly off the canvas are
  skipped; `strokeEdge` draws the line between tiles to
  suit the finish. Archimedean polygons keep the move from their piece
  (`op`), Penrose tiles use a frame turned away from the centre (so turns
  about it are kept exactly, mirrors only nearly), and hyperbolic pieces the
  local frame of their copy's map, so textures shrink towards the rim.
- `src/hyperbolic.js` does the hyperbolic patterns: complex numbers, Möbius
  maps of the disc (with and without a reflection), the triangle with angles
  π/p, π/q, π/r from the hyperbolic law of cosines, the tiling (breadth first
  by reflecting in the sides, stopping at triangles too small to see), the
  groups and their text, the fundamental domain, and the tile pieces. A slid
  disc is recentred by folding the point in the middle back into the
  starting triangle by reflections (`recentreOn`), which draws the same
  pattern however far it has gone. `classify` says whether a map is a
  turn, slide, reflection or glide, with a slide's or glide's length and
  axis (from its two fixed points on the rim); `glides` finds the shortest
  glides of *pqr whose axes are not mirrors, `glideSegments` their pieces in
  one triangle (copied into every triangle to draw them all), and `slide`
  the shortest slide made by reflecting in two mirrors that never meet.
  `uniformTilings` lists the Wythoff tilings of a triangle, with names
  (`canonical`, `describe`), `seedPoint` places the corner, and
  `uniformPieces` cuts the triangle into a piece of each polygon.
- `src/sphere.js` does the patterns on a sphere: 3×3 matrices (turns,
  reflections, the turn carrying one point onto another), closing a set of
  generators into a group, the spherical triangle with angles π/p, π/q,
  π/r and its kaleidoscope (4 / (1/p + 1/q + 1/r − 1) triangles), the 14
  kinds of group and their text, turn axes and mirrors, the fundamental
  domain (a few triangles of the kaleidoscope, one per copy), tiles as the
  parts of the sphere nearest each copy of the seeds (polygons clipped by
  great circles), and the Wythoff polyhedra (`uniformTilings`,
  `uniformFaces`). The page draws it by turning each point with the view
  matrix and keeping the front half; the view is saved in links as a
  quaternion (field `sv`, and `su` for a chosen polyhedron).
- `src/notation.js` takes the crystallographic and orbifold names apart and
  adds up the orbifold costs.
- `src/identify.js` is the flowchart (and separate ones for friezes and rosettes): each question, its choices, and how to
  read the right answer from a group's symmetry elements.
- `src/app.js` is the page: drawing, overlays, animation, quiz and input.

All but the last load in node as well as in the page, so the tests use them
directly.

## Tests

```
npm test
```

runs `node --test` (Node 18 or later). For all 17 groups the tests check that:

- the operations are isometries and form a group, up to whole-cell translations;
- the generated pattern is unchanged by every operation of its group;
- it is changed by every operation of the other groups on the same lattice that
  is not in its own group, so the pattern has exactly the symmetry claimed;
- every rotation centre, mirror and glide found really is a symmetry, no centre
  has a higher order than shown, no glide line is secretly a mirror, and each
  glide slides half the shortest translation along its line;
- the number of rotation centres of each order per cell and the directions of
  mirrors and glides match the standard tables, as do the distinctions between
  p4m and p4g, p3m1 and p31m, pmm and cmm;
- each fundamental domain has the right area and no two of its copies overlap,
  so its copies tile the plane;
- the flowchart reaches every group from that group's own symmetry elements, in
  at most four questions;
- no motif has a symmetry of its own, and each fits inside every fundamental
  domain;
- tiles, straight or bent, with one, two or three shapes, cover every point of
  the plane exactly once in every group, and edges on mirrors stay straight.

For the 7 friezes they check that the operations keep the strip and form a
group; that each frieze is unchanged by every operation of its group and
changed by every operation of the other friezes that is not in its own; that
every half-turn centre, mirror and glide shown is a real symmetry, glides are
not secretly mirrors and slide half a step, and the numbers of each per step
match the standard table; that each fundamental domain has the right area and
its copies cover the strip once; that the frieze flowchart reaches every
frieze in at most four questions and uses every question; that the names'
symbols are all explained, match the mirrors and glides, and the orbifold
costs add up to 2; and that border tiles, straight or bent, with one to three
shapes, cover the strip exactly once. For the quiz they check that, answering
one question at a time as the page does, every frieze (and every wallpaper
group) is reached from its own symmetry elements in at most four questions,
and that the Wallpaper groups, Friezes and Both settings pick from exactly
the 17, the 7 and all 24 (and Rosettes from the 24 rosettes).

For the 24 rosettes (C1 to C12, D1 to D12) they check that the operations
are isometries fixing the centre and form a group; that each rosette is
unchanged by every operation of its group; that each Cn rosette is changed
by every mirror of Dn, and every rosette by a turn of half its step, a
mirror halfway between its own and a slide; that the centre shown has the
right order and is a real symmetry, that there are exactly n mirrors for Dn
(none for Cn), each a real symmetry through the centre, and no glides; that
the wedge has the right area and its copies cover the disc once, with the
motif inside it; that rosette tiles, straight or bent, with one to three
shapes, cover the disc exactly once without passing the rim; that the
rosette flowchart reaches each in two questions; that n costs (n−1)/n and
*n costs 1 + (n−1)/2n, always under 2 (and *632 gives exactly 2, *237 more);
that the point-group names (1, 4, m, 3m, 4mm, 12mm) explain every symbol;
and that only n = 1, 2, 3, 4 and 6 are said to fit a repeating pattern, each
with a wallpaper group that really has a point with exactly that symmetry.

For the Penrose tilings, rhombs and kites and darts alike, they check that the
triangles fill the starting wheel exactly, every one is a golden triangle, the
halves of every tile meet along their shared edge, the tiling has its 5-fold
turns and five mirrors and no other turn or slide, and the two tiles occur in
the golden ratio; that the matching arcs meet across every edge in the same
colour, at its golden point; that bent tiles never cross themselves and
neighbours bend a shared edge alike; that the Ammann bars, from both starts,
join end to end into unbroken lines whose gaps come in two sizes in the golden
ratio; and that kites and darts meet only in
Conway's seven kinds of corner. For P1, from a pentagon and from a star, they check that sampled points in
the middle are covered exactly once; that only the four shapes appear, every
edge has length 1, pentagons are regular, diamonds have a 36° corner and a
boat is a star less two points and the notch between them; that no corner
lies inside another tile's edge and every inside edge is shared by two
tiles; that turns of 72° and the five mirrors carry the tiling onto itself,
while a 36° turn, a half turn, another mirror and a slide do not; that each
pentagon touches 5, 3 or 2 pentagons as its kind says; and that the patches
the app draws cover their whole disc. For the hat and spectre they check that every
tile has the same area, the tiles cover the middle of the patch exactly once,
every inside edge is shared by exactly two tiles, the mirror-image hats are
exactly the H1 hats and about 1 in 7 or 8, all spectres in a patch are the
same way round, and the patches the app draws reach past the edge of the view;
that at every level the clusters hold every tile exactly once, each inside one
cluster of the level above, with one closed outline of the right area; that
hat clusters hold 4, 1, 2 and 2 hats and spectre ones 8 or 9 tiles; that
hat tilings reshaped from chevron to comet still cover the middle exactly once
at the hat's area; and that a curved spectre edge is the same curve from both
sides and the curved spectre does not cross itself.
For the hyperbolic patterns they check that maps compose and invert
correctly and keep hyperbolic distances; that reflections are involutions
that fix their own line; that every triangle (each triple, each corner in
the middle) has angles π/p, π/q and π/r, with its mirrors along its sides
and its incentre equally far from all three; that every generated triangle
has those angles, appears once, and shares two whole corners with its
neighbour across each side, which is its mirror image; that the triangles
cover the middle of the disc exactly once; that turning about each corner
by twice its angle keeps the tiling and by its angle does not; that
recentring a slid disc draws the same tiling; that every group's orbifold
costs add up to more than 2 (and *632, *442, *333 to exactly 2) and its
angles to less than 180°; that the motif's circle lies inside the
fundamental domain; and that the tile pieces fill the triangle exactly.
They also check that each shortest glide of *pqr is a glide that keeps its
axis, moves points along it by its length and keeps the tiling, though the
reflection in its axis does not; that the slide is made of reflections in
two mirrors of the tiling, crosses both at right angles, moves by its
length and keeps the tiling; that all 38 uniform tilings, with each corner
in the middle, have equal edges and every corner alike, with angles those
of the regular polygons the name gives; that the regular tilings come in
dual pairs; and that recentring works however far the disc has been slid.
For the sphere (`test/sphere.test.js`) they check the number of elements
of every group (*532 has 120, *22n 4n, for every n from 2 to 12), that each
is closed and made of turns and reflections, which are chiral, that every
element lies in the group's kaleidoscope and maps its triangles onto
themselves, the triangle's angles, that the orbifold costs come to
2 − 2/N, the numbers of axes and mirrors (532: 6 five-fold, 10 three-fold,
15 half-turn axes), that the fundamental domain has one triangle per copy,
that tiles cover the sphere exactly once, and that the 5 regular and 11
Archimedean polyhedra have equal edges, every corner alike with the
polygons their name gives, and V − E + F = 2; and that a full sphere link
stays under 128 characters and comes back the same.
For the tile layouts they check, at every proportion, that the tiles of
one repeat have the repeat's area; that sampled points are covered exactly
once; that searching finds the groups listed, for every way of colouring;
that every operation of the group shown carries each tile onto a tile of the
same shape, corner for corner; that the cell drawn has the group cell's
area; and that a layout link comes back the same and stays under 128
characters, while links without a layout are unchanged.
For the 11 Archimedean tilings they check that
every polygon is regular with edges 1 and the polygons fill the cell's area
exactly; that sampled points are covered exactly once; that the tiling is
edge to edge (every edge shared end to end by exactly two tiles, and no
corner part way along an edge); that every corner has the stated polygons in
the stated cyclic order (up to reflection) and its angles make a full turn;
that the tiling is kept by every operation of its group and both lattice
slides; and that it has no other symmetry: every isometry carrying one
polygon onto a polygon of the same kind is tried, and each that keeps the
tiling must be one of the group's operations followed by a whole-cell
slide, one per operation. So 3.3.4.3.4 is not p4m (also checked directly:
no p4m mirror through its quarter-turn centres keeps it) and 3.3.3.3.6 has
no mirrors or glides. For finding them, they check that every tiling's group
is one of the 17 and is the group it is drawn in, that the groups with one
are exactly cmm, p4m, p4g, p6 and p6m (1, 2, 1, 1 and 6 tilings) and no
other group has any, that each has its own everyday name, and that every
thumbnail builds in Node with only finite numbers, shows every one of its
shapes in the right colour, and leaves no gap at 81 sample points.
For the grid tilings (5, 7, 8 and 12
directions, symmetric and not) they check that every inside edge is shared by
exactly two rhombs and the rhombs cover the plane once, that equal shifts give
the full symmetry and uneven ones none, and that five shifts adding up to a
whole number give only the corners of a true Penrose tiling. For the names, they check that every symbol is explained, that
each m or g in a name matches a mirror or glide the group really has, and that
the orbifold costs add up to exactly 2 for every group.

For links (`src/design.js`) they check that a design round-trips for every
family (wallpaper tiles and shapes with overlays and drawings, no motif,
Archimedean tilings including the cmm variant, friezes, rosettes, all six
Penrose-and-others kinds, and hyperbolic with a slid disc, a reflected
slide and a uniform tiling), that the code has only letters, digits and
hyphens and maps back one for one, that the fullest design of every
family without a drawing fits in the 127 characters claude.ai passes on,
that a snapped number comes back exactly, that long
drawings keep every point to a ten-thousandth, that a code inside a full
link is found, that bad input (wrong or old version, bad characters, no
group first, far too long) gives null without an error,
and that bad fields are dropped one by one, taking their defaults.

For Discover (test/discover.test.js) they check that everything the app can
show in a kind is offered, that every name is there, differs from the others
in its section and has no notation or mathematical terms, that made-up colours
stay apart and survive a link, and that a damaged favourites list is read
safely.

For the versions (test/versions.test.js) they check that every value of each
setting comes up, that no reshaped tile crosses itself, that a version can be
put back exactly in other colours, that names are plain, and that shapes stand
out from what they lie on.

For the isohedral types and Escher-style designs they check that all 81 types
are there with their IH numbers; that each builds in some group, with one tile
per distinct copy per cell, and that every group but p3m1 has a type; that the
moves found for the edges are in the group and spell the type's Heesch name;
that mirror edges turn up only where the group has mirrors; that straight and
randomly bent tiles cover sampled points of a cell exactly once, keep their
area, and match their paired edges exactly once moved; that S edges turn onto
themselves, U edges mirror onto themselves and mirror edges stay straight; that
a bent tile has only the symmetry its type allows, so the tiling has exactly
its group; that a tile put in the wrong
group is caught; that touching tiles get different colours; that a tile that
crosses itself is refused; and that each ready-made design fits, gets its
colours, keeps its eyes inside it and has a short plain name and description;
that every type gets a plain design that fits; and that links made before the
port still open with the same reshaped tiles.
The link tests check that an Escher design keeps its choice and its reshaped
edges, in 127 characters or fewer.
For the finishes (test/finishes.test.js) they check that the noise repeats
exactly and the textures have no seam; that every texture is the same each
time it is made and differs from the others; that with Variation 0 every copy
of a tile looks exactly the same, and above 0 copies differ, more as it grows,
while one copy always looks the same; that colours shade and turn as meant;
that a link keeps the finish and variation, codes from before it read as
plain tiles and bad values are dropped; that the woods ignore the colour
scheme; that the Mondrian style recolours as meant; that links to the dropped pop
print open as pop art; that the finishes
done on one sheet have a ground and no grout; and that each Archimedean polygon's
move carries its piece onto it.

For the Family and Group menus (test/menus.test.js) they check that every
group of the old single menu has exactly one entry, 43 in all; that the
families and their entries come in the order ‹ › step through; that no
family lists more than 17; that the 17 are in their five lattice sections and
the sphere's in two; that each never-repeating kind has a menu value that
round-trips and survives a link; and that ◆ marks exactly the groups with
Archimedean tilings.
