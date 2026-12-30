'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/groups.js');
const I = require('../src/identify.js');

test('the flowchart identifies every group from its own symmetry elements', () => {
  for (const g of G.groups) assert.equal(I.classify(G.features(g)), g.id);
});

test('the flowchart ends at each group exactly once and uses every question', () => {
  const leaves = [];
  const used = new Set();
  (function walk(id) {
    if (I.isGroup(id)) return leaves.push(id);
    used.add(id);
    for (const option of I.NODES[id].options) walk(option.next);
  })('start');
  assert.deepEqual([...leaves].sort(), G.groups.map((g) => g.id).sort());
  assert.deepEqual([...used].sort(), Object.keys(I.NODES).sort());
});

test('no group needs more than four questions', () => {
  for (const g of G.groups) assert.ok(I.path(G.features(g)).steps.length <= 4, g.id);
});

test('every question names an overlay that helps answer it', () => {
  for (const node of Object.values(I.NODES)) assert.ok(['centres', 'mirrors', 'glides'].includes(node.show));
});

// The quiz walks the flowchart one answer at a time (Identify.nextStep), as the page does.
function quizRoute(g) {
  const chart = I.chartOf(g);
  const f = G.features(g);
  let id = 'start';
  let asked = 0;
  while (!I.isGroup(id, chart)) {
    id = I.nextStep(chart, id, I.CHARTS[chart][id].answer(f));
    asked++;
  }
  return { id, asked };
}

test('the quiz reaches every frieze from its own symmetry elements, in at most four questions', () => {
  for (const g of G.friezes) {
    const { id, asked } = quizRoute(g);
    assert.equal(id, g.id);
    assert.ok(asked >= 1 && asked <= 4, g.id);
  }
});

test('the quiz reaches every wallpaper group the same way', () => {
  for (const g of G.groups) assert.equal(quizRoute(g).id, g.id);
});

test('each quiz setting picks from exactly the right groups', () => {
  const ids = (set) => I.quizPool(set, G).map((g) => g.id).sort();
  const wallpaper = ['p1', 'p2', 'pm', 'pg', 'cm', 'pmm', 'pmg', 'pgg', 'cmm', 'p4', 'p4m', 'p4g', 'p3', 'p3m1', 'p31m', 'p6', 'p6m'].sort();
  const frieze = ['f-p1', 'f-p11g', 'f-p1m1', 'f-p2', 'f-p2mg', 'f-p11m', 'f-p2mm'].sort();
  assert.deepEqual(ids('wallpaper'), wallpaper);
  assert.deepEqual(ids('frieze'), frieze);
  assert.deepEqual(ids('both'), [...wallpaper, ...frieze].sort());
  assert.deepEqual(I.QUIZ_SETS, ['wallpaper', 'frieze', 'both', 'rosette']);
  for (const set of I.QUIZ_SETS) assert.equal(new Set(ids(set)).size, ids(set).length, set);
  for (const g of I.quizPool('frieze', G)) assert.equal(I.chartOf(g), 'frieze');
  for (const g of I.quizPool('wallpaper', G)) assert.equal(I.chartOf(g), 'wallpaper');
  assert.throws(() => I.quizPool('penrose', G));
});

test('every frieze question names an overlay that helps answer it', () => {
  for (const node of Object.values(I.FRIEZE_NODES)) assert.ok(['centres', 'mirrors', 'glides'].includes(node.show));
});
