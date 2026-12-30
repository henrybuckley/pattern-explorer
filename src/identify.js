// A flowchart that tells the 17 groups apart with at most four questions,
// and shorter ones for the friezes and the rosettes.
//
// Each question says which overlay helps to answer it, and has an answer()
// that reads the right choice from Groups.features(), so the page can say
// where a guess went wrong and the tests can check every group reaches itself.
(function (root) {
  'use strict';

  const yesNo = (yes, no) => [{ label: 'Yes', next: yes }, { label: 'No', next: no }];

  const NODES = {
    start: {
      question: 'What is the smallest turn that brings the pattern back onto itself?',
      help: 'Look for a point you could put a pin through and spin the pattern around until it matches itself again.',
      show: 'centres',
      options: [
        { label: '60°', next: 'six' },
        { label: '90°', next: 'four' },
        { label: '120°', next: 'three' },
        { label: '180°', next: 'two' },
        { label: 'No turn works', next: 'one' },
      ],
      answer: (f) => [6, 4, 3, 2, 1].indexOf(f.maxRotation),
    },
    six: {
      question: 'Are there any mirror lines?',
      help: 'A mirror line has each copy directly opposite its reflection, with no slide along the line.',
      show: 'mirrors',
      options: yesNo('p6m', 'p6'),
      answer: (f) => (f.mirror ? 0 : 1),
    },
    four: {
      question: 'Are there any mirror lines?',
      help: 'A mirror line has each copy directly opposite its reflection, with no slide along the line.',
      show: 'mirrors',
      options: yesNo('fourMirror', 'p4'),
      answer: (f) => (f.mirror ? 0 : 1),
    },
    fourMirror: {
      question: 'Do mirror lines pass through the 90° turn centres?',
      help: 'Find the points with four-way turns, then check whether any mirror goes through them.',
      show: 'mirrors',
      options: yesNo('p4m', 'p4g'),
      answer: (f) => (f.onMirror[4] ? 0 : 1),
    },
    three: {
      question: 'Are there any mirror lines?',
      help: 'A mirror line has each copy directly opposite its reflection, with no slide along the line.',
      show: 'mirrors',
      options: yesNo('threeMirror', 'p3'),
      answer: (f) => (f.mirror ? 0 : 1),
    },
    threeMirror: {
      question: 'Does every 120° turn centre lie on a mirror line?',
      help: 'Check the centres in the middle of the triangles the mirrors make, not just where mirrors cross.',
      show: 'centres',
      options: yesNo('p3m1', 'p31m'),
      answer: (f) => (f.onMirror[3] ? 0 : 1),
    },
    two: {
      question: 'Are there any mirror lines?',
      help: 'A mirror line has each copy directly opposite its reflection, with no slide along the line.',
      show: 'mirrors',
      options: yesNo('twoMirror', 'twoPlain'),
      answer: (f) => (f.mirror ? 0 : 1),
    },
    twoMirror: {
      question: 'Do mirrors run in two directions, crossing at right angles?',
      help: 'Look for a second set of mirrors across the first.',
      show: 'mirrors',
      options: yesNo('twoCross', 'pmg'),
      answer: (f) => (f.mirrorDirections >= 2 ? 0 : 1),
    },
    twoCross: {
      question: 'Does every 180° turn centre lie on a mirror line?',
      help: 'Check the middle of each rectangle the mirrors make: is there a turn centre there too?',
      show: 'centres',
      options: yesNo('pmm', 'cmm'),
      answer: (f) => (f.onMirror[2] ? 0 : 1),
    },
    twoPlain: {
      question: 'Is there a glide reflection?',
      help: 'Reflect across a line and slide half a step along it: does the pattern land on itself?',
      show: 'glides',
      options: yesNo('pgg', 'p2'),
      answer: (f) => (f.glide ? 0 : 1),
    },
    one: {
      question: 'Are there any mirror lines?',
      help: 'A mirror line has each copy directly opposite its reflection, with no slide along the line.',
      show: 'mirrors',
      options: yesNo('oneMirror', 'onePlain'),
      answer: (f) => (f.mirror ? 0 : 1),
    },
    oneMirror: {
      question: 'Is there a glide line that is not a mirror?',
      help: 'Look halfway between two neighbouring mirrors.',
      show: 'glides',
      options: yesNo('cm', 'pm'),
      answer: (f) => (f.glide ? 0 : 1),
    },
    onePlain: {
      question: 'Is there a glide reflection?',
      help: 'Reflect across a line and slide half a step along it: does the pattern land on itself?',
      show: 'glides',
      options: yesNo('pg', 'p1'),
      answer: (f) => (f.glide ? 0 : 1),
    },
  };

  // The friezes have a flowchart of their own, of at most four yes-or-no questions.
  const FRIEZE_NODES = {
    start: {
      question: 'Is there a mirror line across the strip?',
      help: 'A mirror at right angles to the strip: the pattern to its left is the pattern to its right, reflected.',
      show: 'mirrors',
      options: yesNo('across', 'notAcross'),
      answer: (f) => (f.mirrorAcross ? 0 : 1),
    },
    across: {
      question: 'Is there a mirror line along the middle of the strip?',
      help: 'Is the bottom half the top half reflected, with nothing shifted along?',
      show: 'mirrors',
      options: yesNo('f-p2mm', 'acrossGlide'),
      answer: (f) => (f.mirrorAlong ? 0 : 1),
    },
    acrossGlide: {
      question: 'Is there a glide along the middle of the strip?',
      help: 'Flip top to bottom, then slide half a step: does the pattern land on itself?',
      show: 'glides',
      options: yesNo('f-p2mg', 'f-p1m1'),
      answer: (f) => (f.glide ? 0 : 1),
    },
    notAcross: {
      question: 'Is there a mirror line along the middle of the strip?',
      help: 'Is the bottom half the top half reflected, with nothing shifted along?',
      show: 'mirrors',
      options: yesNo('f-p11m', 'glide'),
      answer: (f) => (f.mirrorAlong ? 0 : 1),
    },
    glide: {
      question: 'Is there a glide along the middle of the strip?',
      help: 'Flip top to bottom, then slide half a step: does the pattern land on itself, like footprints?',
      show: 'glides',
      options: yesNo('f-p11g', 'halfTurn'),
      answer: (f) => (f.glide ? 0 : 1),
    },
    halfTurn: {
      question: 'Does a half turn bring the pattern back onto itself?',
      help: 'Turn the strip upside down about a point on its middle line: does it match?',
      show: 'centres',
      options: yesNo('f-p2', 'f-p1'),
      answer: (f) => (f.maxRotation === 2 ? 0 : 1),
    },
  };

  // The rosettes, patterns about one point, need only two questions: are
  // there mirrors, and how many times does the pattern repeat round the centre?
  const ROSETTE_MAX = 12;
  const counts = (type) => Array.from({ length: ROSETTE_MAX }, (_, k) => ({ label: k ? String(k + 1) : '1 (no turn)', next: `r-${type}${k + 1}` }));
  const ROSETTE_NODES = {
    start: {
      question: 'Are there any mirror lines?',
      help: 'A mirror line runs through the centre, with each copy directly opposite its reflection.',
      show: 'mirrors',
      options: yesNo('countD', 'countC'),
      answer: (f) => (f.mirror ? 0 : 1),
    },
    countD: {
      question: 'How many times does the pattern repeat round the centre?',
      help: 'Count the mirror lines through the centre: n mirrors come with an n-fold turn. Or count how many times one feature turns up, then halve it, as half the copies are mirror images.',
      show: 'mirrors',
      options: counts('d'),
      answer: (f) => f.maxRotation - 1,
    },
    countC: {
      question: 'How many times does the pattern repeat round the centre?',
      help: 'Count how many times one feature turns up as you go once round: n copies means a turn of 360°/n brings the pattern back. If no turn does, answer 1.',
      show: 'centres',
      options: counts('c'),
      answer: (f) => f.maxRotation - 1,
    },
  };

  const CHARTS = { wallpaper: NODES, frieze: FRIEZE_NODES, rosette: ROSETTE_NODES };
  const isGroup = (next, chart = 'wallpaper') => !(next in CHARTS[chart]);

  // The questions and right answers for a pattern with these features, in the
  // wallpaper flowchart or, with chart 'frieze', the frieze one.
  function path(features, chart = 'wallpaper') {
    const nodes = CHARTS[chart];
    const steps = [];
    let id = 'start';
    while (!isGroup(id, chart)) {
      const node = nodes[id];
      const choice = node.answer(features);
      steps.push({ id, node, choice });
      id = node.options[choice].next;
    }
    return { steps, group: id };
  }

  const classify = (features, chart) => path(features, chart).group;

  // The quiz. It covers the 17, the 7 friezes, both, or the rosettes (n up to
  // 12); each round uses the flowchart for its own kind of pattern.
  const QUIZ_SETS = ['wallpaper', 'frieze', 'both', 'rosette'];
  const chartOf = (g) => (g.frieze ? 'frieze' : g.rosette ? 'rosette' : 'wallpaper');
  // The groups a round can pick from, for one setting.
  function quizPool(set, G = root.Groups) {
    if (set === 'wallpaper') return [...G.groups];
    if (set === 'frieze') return [...G.friezes];
    if (set === 'both') return [...G.groups, ...G.friezes];
    if (set === 'rosette') return [...G.rosettes];
    throw new Error(`No quiz set ${set}`);
  }
  // Where a quiz answer leads: the next question's id, or a group's id.
  const nextStep = (chart, id, choice) => CHARTS[chart][id].options[choice].next;

  root.Identify = { NODES, FRIEZE_NODES, ROSETTE_NODES, CHARTS, path, classify, isGroup, QUIZ_SETS, chartOf, quizPool, nextStep };
  if (typeof module === 'object') module.exports = root.Identify;
})(globalThis);
