// The page part of Discover a pattern and of the favourites gallery. The
// choices and the made-up colours come from src/discover.js; src/app.js calls
// DiscoverPage(app) with the few things it needs to draw and set patterns.
//
// Discover is for people who would be put off by all the controls, so it hides
// them, and each screen asks one question with pictures for answers: kind,
// style, symmetry, version, colour, finish. The pattern itself is always the current
// choice, drawn in full, and every card is drawn by the same code, so the
// colour cards show the chosen symmetry and the finish cards both. The last
// screen offers the full controls. Keep it plain: a new setting belongs there,
// and in src/versions.js, so that Discover can come upon it too.
(function (root) {
  'use strict';

  root.DiscoverPage = function DiscoverPage(app) {
    const { $, state, versions } = app;
    const D = root.Discover, Finishes = root.Finishes, Design = root.Design;
    const MADE_MOST = 24; // made-up schemes kept in the menu
    const FAVOURITES_KEY = 'wallpaperFavourites';
    const HINT_KEY = 'dragHintSeen';

    let open = false;
    let before = null; // what to put back if the user leaves without keeping
    let screen = 'kind';
    let kind = 'wallpaper';
    let picked = {}; // the choice of symmetry in each kind
    let tiles = null; // the tiles that fill a group, the same in every card, and how their colours go (way)
    let base = null; // the pattern as picked, before a version of it (see src/versions.js)
    let version = 'base'; // the version showing
    let fresh = []; // versions made up for this pattern, newest first, as { id, name, look }
    let count = 0; // how many have been
    let plainZoom = 4; // the zoom the pattern starts at, before the person changes it
    // Dragging changes only the version showing. By a version's id: how it lies
    // now it has been dragged; and, for Reset, how it lay before, with the
    // named version it was, if dragging made it a new one.
    let moved = {};
    let undos = {};
    let view = {}; // how a ball or disc lies to begin with
    let pressed = null; // how the pattern lay when it was last pressed
    let made = []; // schemes made up so far, newest first

    const make = (tag, props = {}, ...children) => {
      const el = Object.assign(document.createElement(tag), props);
      el.append(...children);
      return el;
    };

    // ---- Pictures, drawn one or two a frame as they come into view ------------

    const waiting = new Set();
    let drawing = false;
    function pump() {
      drawing = false;
      const start = performance.now();
      for (const card of waiting) {
        if (app.busy()) break;
        waiting.delete(card);
        if (!card.isConnected) continue;
        const canvas = card.querySelector('canvas');
        const px = Math.round((canvas.clientWidth || 110) * Math.min(2, devicePixelRatio || 1));
        try { app.drawPicture(canvas, px, card.draw, card.zoomShare); } catch (e) { console.error('Could not draw a picture', e); }
        if (performance.now() - start > 14) break;
      }
      schedule();
    }
    function schedule() {
      if (!waiting.size || drawing) return;
      drawing = true;
      requestAnimationFrame(pump);
    }
    const want = (card) => { waiting.add(card); schedule(); };
    const seen = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        target.inView = isIntersecting;
        if (isIntersecting && target.stale) { target.stale = false; want(target); } else if (!isIntersecting && waiting.delete(target)) target.stale = true;
      }
    }, { rootMargin: '120px' });
    function watch(card) { card.stale = true; seen.observe(card); }
    function redrawCards() {
      for (const card of $('discCards').querySelectorAll('.disc-card')) {
        if (card.inView) want(card); else card.stale = true;
      }
    }

    // ---- The screens ------------------------------------------------------------
    //
    // One question each. A kind with a great many patterns asks for a style
    // first, so that no menu is too long to take in.

    const kindOf = (id) => D.KINDS.find((k) => k.id === id);
    const screens = () => ['kind', ...(kindOf(kind).styles ? ['style'] : []), 'symmetry', 'version', 'colour', 'finish', 'done'];
    const ASK = { kind: 'What kind of pattern?', style: 'Which style?', symmetry: 'Which one do you like?', version: 'Which version?', colour: 'Which colours?', finish: 'Which finish?', done: 'Your pattern' };

    const symmetryOf = (k) => D.symmetries(k, { n: state.sphN });
    const itemIn = (sections, id) => sections.flatMap((s) => s.items).find((x) => x.id === id);
    const choiceIn = (k) => itemIn(symmetryOf(k), picked[k]) || itemIn(symmetryOf(k), kindOf(k).first);
    const styleNow = () => symmetryOf(kind).find((s) => s.items.some((x) => x.id === picked[kind]));

    const zoomTo = (z) => Math.min(app.ZOOM_FARTHEST, Math.max(app.ZOOM_CLOSEST, Math.round(z * 100) / 100));
    const schemeId = (p) => (!p ? 'plain' : p.own ? `m:${p.colours.join()}${p.grout}` : `p:${p.name}`);
    // The same arrangement of colours and width of grout, in another scheme.
    function setScheme(base) {
      const old = state.palette;
      state.palette = base ? { ...base, mode: old ? old.mode : 'shape', shift: old ? old.shift % base.colours.length : 0, groutWidth: old ? old.groutWidth : 0.02 } : null;
      if (base && app.seedTiles()) app.fitColours(old ? null : tiles.way);
      versions.standOut();
    }
    const schemeItem = (p) => ({ id: schemeId(p), name: p.name, colours: p.colours, apply: () => setScheme(p) });
    const show = (x) => app.setSymmetry(x.set, tiles);

    // Versions of the pattern picked. Each card puts the pattern as picked
    // back first, so a named one always changes just the one thing.
    const FRESH_AT_ONCE = 3, FRESH_MOST = 24;
    // Works something out with the pattern as picked in the state, and leaves the state alone.
    function aside(work) {
      const keep = versions.now();
      try { versions.set(base); return work(); } finally { versions.set(keep); }
    }
    // How the pattern lies: what dragging changes.
    const pose = () => ({ offset: [...state.offset], hypView: state.hypView, sphView: state.sphView });
    // Shows a version: work makes it, and then it lies as it was dragged, if it was.
    function lay(id, work) { work(); Object.assign(state, view, moved[id]); }
    let namedNow = []; // worked out once for each pattern
    function takeBase() {
      base = versions.now();
      version = 'base';
      fresh = [];
      count = 0;
      namedNow = null;
      moved = {};
      undos = {};
      view = { hypView: state.hypView, sphView: state.sphView };
    }
    function freshVersion() {
      const look = aside(() => { versions.random(); return versions.now(); });
      count += 1;
      fresh = [{ id: `f:${count}`, name: `New ${count}`, look }, ...fresh].slice(0, FRESH_MOST);
    }
    function versionSections() {
      if (!namedNow) namedNow = aside(() => versions.named());
      return [
        { name: '', items: [{ id: 'base', name: 'Original', apply: () => lay('base', () => versions.set(base)) }, ...fresh.map((f) => ({ id: f.id, name: f.name, apply: () => lay(f.id, () => versions.set(f.look)) }))] },
        ...namedNow.map((s) => ({ name: s.name, items: s.items.map((x) => ({ id: x.id, name: x.name, named: true, apply: () => lay(x.id, () => { versions.set(base); x.change(); }) })) })),
      ];
    }

    // The choices on the screen showing, as sections { name, items }, each item
    // { id, name, sub, apply }.
    function sectionsNow() {
      if (screen === 'kind') return [{ items: D.KINDS.map((k) => ({ ...k, apply: () => show(choiceIn(k.id)) })) }];
      if (screen === 'style') {
        return [{ items: symmetryOf(kind).map((s) => {
          const here = () => s.items.find((x) => x.id === picked[kind]) || s.items.find((x) => x.id === s.first) || s.items[0];
          return { id: s.id, name: s.name, sub: s.sub, apply: () => show(here()), first: () => here().id };
        }) }];
      }
      if (screen === 'symmetry') {
        const all = symmetryOf(kind);
        return (kindOf(kind).styles ? [{ ...styleNow(), name: '' }] : all).map((s) => ({ name: all.length > 1 ? s.name : '', items: s.items.map((x) => ({ ...x, apply: () => show(x) })) }));
      }
      if (screen === 'version') return versionSections();
      if (screen === 'colour') {
        return [
          { name: 'Made for you', items: made.map(schemeItem) },
          { name: made.length ? 'Ready-made' : '', items: [...app.PALETTES.map(schemeItem), { id: 'plain', name: 'Plain', apply: () => setScheme(null) }] },
        ];
      }
      if (screen === 'finish') {
        const finish = (f) => ({ id: f.id, name: f.name.replace(/ \(.*/, ''), apply: () => { state.finish = f.id; if (f.id === 'plain') state.variation = 0; } });
        return Finishes.GROUPS.map(([id, name], k) => ({ name, items: [...(k ? [] : [finish(Finishes.byId.plain)]), ...Finishes.LIST.filter((f) => f.group === id).map(finish)] }));
      }
      return [];
    }
    const currentId = () => ({ kind, style: (styleNow() || {}).id, symmetry: picked[kind], version, colour: schemeId(state.palette), finish: state.finish }[screen]);

    // ---- Choosing -------------------------------------------------------------

    const picksPattern = () => ['kind', 'style', 'symmetry'].includes(screen);
    function choose(item, scroll = false) {
      if (!item) return;
      const last = picked[kind];
      if (screen === 'kind') { kind = item.id; picked[kind] = choiceIn(kind).id; }
      if (screen === 'style') picked[kind] = item.first();
      if (screen === 'symmetry') picked[kind] = item.id;
      if (screen === 'version') version = item.id;
      const closer = state.zoom / plainZoom;
      item.apply();
      if (picksPattern()) {
        // As close as the person had the last one.
        plainZoom = state.zoom;
        state.zoom = zoomTo(plainZoom * closer);
        // The same one again stays as it was dragged.
        const was = moved.base, lay = picked[kind] === last ? was : null;
        takeBase();
        if (was && !lay) redrawCards(); // the one left is as it was before it was dragged
        if (lay) { undos.base = { pose: pose() }; moved.base = lay; Object.assign(state, lay); }
      }
      settleTool();
      app.refresh();
      showNow();
      markCards(scroll);
    }
    const go = (by) => choose(D.step(sectionsNow().flatMap((s) => s.items), currentId(), by), true);
    const random = () => choose(D.shuffle(sectionsNow().filter((s) => s.items.length), currentId()), true);

    // A new scheme for this pattern, shown at once and kept at the top of the menu.
    function makeColours() {
      const p = { own: true, ...D.newColours({ count: app.fewestColours() > 3 ? app.fewestColours() : undefined }) };
      made = [p, ...made].slice(0, MADE_MOST);
      setScheme(p);
      app.refresh();
      build();
    }
    // New versions of this pattern, at the top of the menu, with the first one shown at once.
    function newVersions() {
      for (let k = 0; k < FRESH_AT_ONCE; k++) freshVersion();
      version = fresh[0].id;
      lay(version, () => versions.set(fresh[0].look));
      settleTool();
      app.refresh();
      build();
    }

    // Dragging spins a ball and slides a disc; elsewhere it moves the seeds or the view.
    function settleTool() { state.tool = state.group.sphere || state.group.hyperbolic ? 'pan' : 'move'; }

    // ---- The panel ----------------------------------------------------------------

    // The pattern in everyday words, for the last screen and for favourites saved here.
    const versionName = () => { const x = (namedNow || []).flatMap((s) => s.items).find((v) => v.id === version); return x ? `, ${x.name.toLowerCase()}` : ''; };
    const plainName = () => [choiceIn(kind).name + versionName(), state.palette ? state.palette.name : 'Plain', ...(state.finish !== 'plain' && Finishes.byId[state.finish] ? [Finishes.byId[state.finish].name.replace(/ \(.*/, '')] : [])].join(' · ');

    // The choice showing, in words, and the one extra a screen may have.
    function showNow() {
      const item = itemIn(sectionsNow(), currentId());
      $('discName').textContent = screen === 'done' ? plainName() : item ? item.name : screen === 'colour' && state.palette ? state.palette.name : '';
      const wood = screen === 'colour' && (Finishes.byId[state.finish] || {}).group === 'wood';
      $('discLook').textContent = wood ? 'Wood keeps its own colours: choose another finish to see these' : (item && item.sub) || '';
      const extra = $('discExtra');
      extra.hidden = screen !== 'colour' && screen !== 'version';
      extra.textContent = screen === 'colour' ? 'Make new colours' : 'Make new versions';
      extra.title = screen === 'colour' ? 'Colours that go together, made up on the spot (N)' : 'The same pattern done other ways, made up on the spot (N)';
      $('discVary').hidden = screen !== 'finish' || state.finish === 'plain';
      $('discVaryRange').value = state.variation;
    }

    function cardFor(item) {
      const card = make('button', { type: 'button', className: 'disc-card' }, make('canvas', { width: 1, height: 1 }));
      card.firstChild.setAttribute('aria-hidden', 'true');
      if (item.colours) card.append(make('span', { className: 'disc-swatch' }, ...item.colours.map((c) => { const i = make('i'); i.style.background = c; return i; })));
      card.append(make('span', { className: 'disc-title', textContent: item.name }));
      if (item.sub) card.append(make('span', { className: 'disc-sub', textContent: item.sub }));
      card.dataset.choice = item.id;
      // The pictures keep to the usual zoom, however close the pattern itself is.
      card.draw = () => { state.zoom = plainZoom; item.apply(); if (picksPattern() && item.id === currentId()) Object.assign(state, moved.base); };
      card.zoomShare = screen === 'finish' ? 0.56 : screen === 'colour' ? 0.67 : 0.83;
      card.addEventListener('click', () => choose(item));
      card.addEventListener('dblclick', () => move(1));
      return card;
    }
    function markCards(scroll) {
      const id = currentId();
      for (const card of $('discCards').querySelectorAll('.disc-card')) {
        const here = card.dataset.choice === id;
        card.setAttribute('aria-pressed', String(here));
        if (here && scroll) reveal(card);
      }
    }
    // Brings a card into view inside its list, without moving the page.
    function reveal(card) {
      const box = $('discCards'), a = card.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (getComputedStyle(box).overflowY === 'visible') {
        // On a phone the page itself scrolls, between the pattern and the buttons.
        const top = $('discBack').parentElement.getBoundingClientRect().bottom, bottom = $('discBar').getBoundingClientRect().top;
        if (a.top < top || a.bottom > bottom) scrollBy(0, a.top - top - 30);
        return;
      }
      if (a.top < b.top + 30) box.scrollTop += a.top - b.top - 30;
      else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 8;
    }

    function build() {
      const all = screens(), k = all.indexOf(screen), done = screen === 'done', at = scrollY;
      waiting.clear();
      seen.disconnect();
      $('discTitle').textContent = ASK[screen];
      $('discStep').textContent = done ? '' : `Step ${k + 1} of ${all.length - 1}`;
      const parts = [];
      for (const s of sectionsNow()) {
        if (!s.items.length) continue;
        if (s.name) parts.push(make('h3', { textContent: s.name }));
        for (const item of s.items) { const card = cardFor(item); watch(card); parts.push(card); }
      }
      $('discCards').replaceChildren(...parts);
      $('discCards').scrollTop = 0;
      $('discCards').hidden = $('discBrowse').hidden = $('discNext').hidden = done;
      $('discDone').hidden = !done;
      $('discBack').hidden = k === 0;
      $('discNext').textContent = screen === 'finish' ? 'Done' : 'Next';
      showNow();
      updateHeart();
      // On a phone the page stays where it is, so a button just pressed doesn't move away.
      const phone = getComputedStyle($('discCards')).overflowY === 'visible';
      markCards(!phone);
      if (phone) scrollTo(0, at);
    }

    function goTo(to) {
      screen = to;
      if (to === 'version') namedNow = null; // which there are depends on the colours too
      if (to === 'version' && !fresh.length) for (let k = 0; k < FRESH_AT_ONCE; k++) freshVersion();
      build();
      if (matchMedia('(max-width: 760px)').matches) scrollTo(0, 0);
      $('discTitle').focus({ preventScroll: true });
    }
    function move(by) {
      const all = screens(), to = all[all.indexOf(screen) + by];
      if (to) goTo(to);
    }

    // ---- Starting and leaving -------------------------------------------------------

    // The choice that matches the pattern on show, to start from.
    function choiceNow() {
      const g = state.group;
      if (g.penrose) {
        const k = state.penroseKind;
        return `n:${k === 'grid' ? `grid-${state.gridOrder}` : k === 'hats' ? (state.hatShape > 45 ? 'turtles' : 'hats') : k === 'spectres' ? (state.spectreCurves ? 'curvy' : 'spectres') : `${k}-${state.penroseStart}`}`;
      }
      if (g.hyperbolic && state.hypUniform) return `u:${state.hypUniform}`;
      if (g.sphere && state.sphUniform) return `u:${state.sphUniform}`;
      if (g.sphere && g.family) return `f:${g.kind}`;
      if (state.motif === 'arch') return `a:${state.arch}`;
      if (state.motif === 'lay') return `l:${state.layout}`;
      if (state.motif === 'escher') return `e:${state.escher}`;
      return `g:${g.id}`;
    }
    // Takes the pattern on show as the choices made so far.
    function adopt() {
      kind = root.Menus.familyOf(app.slotNow());
      picked = { ...picked, [kind]: choiceNow() };
      picked[kind] = choiceIn(kind).id;
      tiles = app.seedTiles() ? app.tilesNow() : { tileShapes: 2, interlock: 0.5, angle: 20, size: 1, share: [0, 0] };
      // Mirror images apart uses the most colours; elsewhere it falls back to one for each shape.
      tiles.way = state.palette ? state.palette.mode : 'mirror';
      const p = state.palette;
      if (p && p.own && !made.some((q) => schemeId(q) === schemeId(p))) made = [{ own: true, name: p.name, colours: p.colours, grout: p.grout }, ...made].slice(0, MADE_MOST);
      // The lines and marks under Show in the full controls are off here.
      state.show = { lattice: false, domain: false, centres: false, mirrors: false, glides: false };
      state.escherEdit = false;
      state.turn = 0;
      plainZoom = app.startZoom();
      settleTool();
      takeBase();
    }

    // launch: the page has just opened, so there is no pattern of the person's own to go back to.
    function start({ launch = false } = {}) {
      if (open || app.quizzing()) return;
      before = app.stateCopy();
      open = true;
      picked = {};
      adopt();
      if (!state.palette) setScheme(app.PALETTES.find((p) => p.name === 'Seaside') || app.PALETTES[0]);
      // A pattern of the person's own is kept as it is, as the one to make versions of.
      if (launch) { show(choiceIn(kind)); plainZoom = state.zoom; }
      settleTool();
      takeBase();
      for (const el of document.querySelectorAll('[popover]:popover-open')) el.hidePopover();
      showPanel(true);
      app.refresh();
      goTo('kind');
      launched = launch && app.keepCode();
    }
    // The hint that the pattern can be dragged, until it has been, or × is pressed; then not again.
    let hintDone = false;
    try { hintDone = !!localStorage.getItem(HINT_KEY); } catch {}
    function showHint() {
      const text = open && !hintDone ? app.dragHint() : '';
      if (text) $('discDragText').textContent = text;
      $('discDrag').classList.toggle('shown', !!text);
      $('discReset').hidden = !open || !undos[version];
    }
    function dropHint() {
      hintDone = true;
      try { localStorage.setItem(HINT_KEY, '1'); } catch {}
      showHint();
    }
    $('discDragClose').addEventListener('click', () => { dropHint(); $('view').focus({ preventScroll: true }); });
    // After a launch, the code of the pattern it opened with: closing keeps anything picked since.
    let launched = null;
    function showPanel(on) {
      document.body.classList.toggle('discovering', on);
      $('discoverPane').hidden = $('discZoom').hidden = !on;
      showHint();
      app.redraw();
    }
    // Closes the guide; without keep, everything goes back to how it was.
    function leave(keep) {
      if (!open) return;
      close();
      if (!keep) Object.assign(state, before);
      before = null;
      app.refresh();
      $('discoverButton').focus({ preventScroll: true });
    }
    function close() {
      if (!open) return;
      open = false;
      waiting.clear();
      seen.disconnect();
      $('discCards').replaceChildren();
      showPanel(false);
      state.escherEdit = before.escherEdit;
    }

    // Keys while discovering; true if the key is dealt with (or not wanted).
    function key(e) {
      if (!open) return false;
      const k = e.key.toLowerCase();
      if (document.querySelector('[popover]:popover-open')) return k !== 'b';
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); if (screen !== 'done') go(e.key === 'ArrowRight' ? 1 : -1); return true; }
      if (k === 'r') { if (screen !== 'done') random(); return true; }
      if (k === 'n') { if (!$('discExtra').hidden) $('discExtra').click(); return true; }
      if (k === 'backspace' || k === 'escape') { e.preventDefault(); move(-1); return true; }
      return !['enter', '-', '_', '=', '+', 'v', 'b'].includes(k);
    }

    // The pattern has been pressed, and may be about to be dragged.
    function press() { pressed = open ? pose() : null; }
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // Puts the version showing back as it lay before any dragging; colours and zoom stay.
    function undoDrag() {
      const undo = undos[version];
      if (!undo) return;
      Object.assign(state, undo.pose);
      delete undos[version];
      delete moved[version];
      if (undo.from) {
        // A named version that became a new one by being dragged is itself again.
        fresh = fresh.filter((f) => f.id !== version);
        version = undo.from;
      }
      app.refresh();
      if (screen === 'version') build(); else { showNow(); updateHeart(); redrawCards(); }
      $('view').focus({ preventScroll: true });
    }
    $('discReset').addEventListener('click', undoDrag);
    // After dragging on the pattern: the cards follow the new tiles, or the ball's turn.
    function dragged(moved) {
      if (open && moved) dropHint();
      if (open) takeDrag();
      updateHeart();
    }
    function takeDrag() {
      const lay = pressed;
      pressed = null;
      if (!lay || same(lay, pose())) return;
      let from;
      if (version !== 'base' && !fresh.some((f) => f.id === version) && !same(lay.offset, state.offset)) {
        // A named version becomes a new one, as its name may no longer fit.
        from = version;
        count += 1;
        version = `f:${count}`;
        fresh = [{ id: version, name: `New ${count}`, look: { ...versions.now(), offset: lay.offset } }, ...fresh].slice(0, FRESH_MOST);
      }
      moved[version] = pose();
      if (!undos[version]) undos[version] = { pose: lay, from };
      if (from && screen === 'version') build(); else redrawCards();
    }

    $('discoverButton').addEventListener('click', () => start());
    $('discClose').addEventListener('click', () => leave(screen === 'done' || (launched && app.keepCode() !== launched)));
    $('discPrev').addEventListener('click', () => go(-1));
    $('discForward').addEventListener('click', () => go(1));
    $('discRandom').addEventListener('click', random);
    $('discExtra').addEventListener('click', () => (screen === 'colour' ? makeColours() : newVersions()));
    $('discBack').addEventListener('click', () => move(-1));
    $('discNext').addEventListener('click', () => move(1));
    $('discAgain').addEventListener('click', () => goTo('kind'));
    $('discFull').addEventListener('click', () => leave(true));
    $('discImage').addEventListener('click', () => $('saveButton').click());
    $('discLink').addEventListener('click', () => $('linkButton').click());

    // Zoom, always there: to the right is closer. The full controls count cells across instead.
    // The slider counts doublings, so each step looks as big as the last.
    $('discZoomRange').max = Math.log2(app.ZOOM_FARTHEST / app.ZOOM_CLOSEST);
    $('discZoomRange').addEventListener('input', () => { state.zoom = zoomTo(app.ZOOM_FARTHEST / 2 ** Number($('discZoomRange').value)); app.refresh(); });
    $('discVaryRange').addEventListener('input', () => { state.variation = Number($('discVaryRange').value); app.refresh(); redrawCards(); });

    // ---- Favourites -----------------------------------------------------------------

    let favourites = [];
    let stored = true; // whether this browser lets the page keep them
    const load = () => { try { favourites = D.readFavourites(localStorage.getItem(FAVOURITES_KEY)); } catch { stored = false; } };
    // Read again before each change, in case another tab has saved some.
    function change(edit) {
      if (stored) load();
      favourites = edit(favourites);
      try { localStorage.setItem(FAVOURITES_KEY, JSON.stringify(favourites)); stored = true; } catch { stored = false; }
      updateHeart();
    }
    load();
    addEventListener('storage', (e) => { if (e.key === FAVOURITES_KEY) { load(); updateHeart(); if ($('favourites').matches(':popover-open')) buildFavourites(); } });

    function updateHeart() {
      showHint();
      $('discZoomRange').value = Math.log2(app.ZOOM_FARTHEST / state.zoom);
      if (app.quizzing()) return;
      const code = app.keepCode();
      const has = !!code && favourites.some((f) => f.code === code);
      $('favButton').setAttribute('aria-pressed', String(has));
      $('favButton').title = has ? 'Remove from favourites (V)' : 'Save to favourites (V)';
      $('discSave').setAttribute('aria-pressed', String(has));
      $('discSave').lastElementChild.textContent = has ? 'Saved' : screen === 'done' ? 'Save to favourites' : 'Save';
      $('favouritesButton').textContent = favourites.length ? `Favourites (${favourites.length})…` : 'Favourites…';
    }
    function toggleFavourite() {
      if (app.quizzing()) return;
      const code = app.keepCode();
      if (!code) { app.toast('This drawing is too long to save'); return; }
      const has = favourites.some((f) => f.code === code);
      const name = open ? plainName() : app.designName();
      change((list) => (has ? D.dropFavourite(list, code) : D.addFavourite(list, { code, name, at: Date.now() })));
      app.toast(has ? 'Removed from favourites' : stored ? 'Saved to favourites' : 'Saved until you close this page: this browser is not letting it keep favourites');
    }

    function favouriteCard(f) {
      const picture = make('button', { type: 'button', className: 'disc-card', title: `Open ${f.name}` }, make('canvas', { width: 1, height: 1 }), make('span', { className: 'disc-title', textContent: f.name }));
      picture.firstChild.setAttribute('aria-hidden', 'true');
      const d = Design.decode(f.code);
      picture.draw = () => { app.setDesign(d); };
      picture.addEventListener('click', () => {
        $('favourites').hidePopover();
        // Opened from Discover, it stays there, on the last screen.
        if (open && app.setDesign(d)) { adopt(); app.refresh(); goTo('done'); return; }
        if (!app.loadDesign(f.code)) app.toast('Could not open this favourite');
      });
      const link = make('button', { type: 'button', textContent: 'Copy link', title: 'Copy a link that opens this design' });
      link.addEventListener('click', async () => {
        const url = app.linkFor(f.code);
        if (f.code.length > app.linkMost) { link.textContent = 'Too long for a link'; return; }
        try { await navigator.clipboard.writeText(url); link.textContent = 'Copied'; } catch { link.textContent = 'Copying is blocked here'; }
      });
      const box = make('div', { className: 'fav-card' }, picture);
      const remove = make('button', { type: 'button', textContent: 'Remove' });
      remove.setAttribute('aria-label', `Remove ${f.name}`);
      let gone = false, at = 0;
      remove.addEventListener('click', () => {
        gone = !gone;
        change((list) => {
          if (gone) { at = list.findIndex((x) => x.code === f.code); return D.dropFavourite(list, f.code); }
          const back = D.dropFavourite(list, f.code);
          back.splice(Math.max(0, at), 0, f);
          return back;
        });
        box.classList.toggle('gone', gone);
        picture.disabled = link.disabled = gone;
        remove.textContent = gone ? 'Put back' : 'Remove';
      });
      box.append(make('div', { className: 'fav-row' }, link, remove));
      return { box, picture };
    }
    function buildFavourites() {
      const cards = favourites.map(favouriteCard);
      $('favCards').replaceChildren(...cards.map((c) => c.box));
      for (const c of cards) watch(c.picture);
      $('favNote').textContent = !favourites.length ? 'Nothing here yet. The heart on the pattern saves the one showing.'
        : stored ? 'Kept in this browser only. Copy link keeps a design anywhere else.' : 'This browser is not letting the page keep favourites, so these go when you close it.';
    }
    $('favourites').addEventListener('toggle', (e) => {
      if (e.newState === 'open') buildFavourites();
      else { for (const c of $('favCards').querySelectorAll('.disc-card')) { seen.unobserve(c); waiting.delete(c); } $('favCards').replaceChildren(); }
    });
    $('favButton').addEventListener('click', toggleFavourite);
    $('discSave').addEventListener('click', toggleFavourite);

    return { on: () => open, start, close, key, press, dragged, changed: updateHeart, toggleFavourite };
  };
})(globalThis);
