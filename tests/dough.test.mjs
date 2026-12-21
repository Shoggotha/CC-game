// Rules from projects/cece_game/product_definition/play_dough_studio.md,
// checked against the pure model. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';

import { mixRyb, rybToRgb, paletteRyb, sameRyb, PALETTE } from '../js/color.js';
import {
  createScene, createLump, addItem, mergeLumps, knead, kneadStep, mold, squish, setPose,
  partAngle, posableParts, finalRyb, isMarbled, mass, MAX_ITEMS, select, pressOntoGroup,
  groupMaterial, materialRyb, KNEAD_STEPS,
} from '../js/dough.js';
import { MOLDS, FAMILIES, MOLD_ORDER, moldGroups, isPosable } from '../js/molds.js';

const hue = ([r, g, b]) => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return null;
  let h;
  if (max === r) h = ((g - b) / (max - min)) % 6;
  else if (max === g) h = (b - r) / (max - min) + 2;
  else h = (r - g) / (max - min) + 4;
  return (h * 60 + 360) % 360;
};

test('every palette color is distinct on screen', () => {
  const seen = PALETTE.map((p) => rybToRgb(p.ryb).map((v) => v.toFixed(2)).join());
  assert.equal(new Set(seen).size, PALETTE.length);
});

test('yellow and blue dough mix to green', () => {
  const rgb = rybToRgb(mixRyb([{ ryb: paletteRyb('yellow'), mass: 1 }, { ryb: paletteRyb('blue'), mass: 1 }]));
  const h = hue(rgb);
  assert.ok(h > 90 && h < 170, `hue ${h} should be green`);
});

test('red and yellow mix to a strong orange, not a pale one', () => {
  const mixed = mixRyb([{ ryb: paletteRyb('red'), mass: 1 }, { ryb: paletteRyb('yellow'), mass: 1 }]);
  assert.ok(sameRyb(mixed, paletteRyb('orange')), `got ${mixed}`);
});

test('red and white mix to a light pink', () => {
  const rgb = rybToRgb(mixRyb([{ ryb: paletteRyb('red'), mass: 1 }, { ryb: paletteRyb('white'), mass: 1 }]));
  assert.ok(rgb[0] > 0.9 && rgb[1] > 0.45 && rgb[2] > 0.45, `got ${rgb}`);
});

test('black dough darkens a mix', () => {
  const rgb = rybToRgb(mixRyb([{ ryb: paletteRyb('white'), mass: 1 }, { ryb: paletteRyb('black'), mass: 1 }]));
  assert.ok(rgb.every((c) => c > 0.35 && c < 0.75), `got ${rgb}`);
});

function twoLumpScene(a, b) {
  const scene = createScene();
  const l1 = createLump(paletteRyb(a), 100, 100);
  const l2 = createLump(paletteRyb(b), 120, 100);
  addItem(scene, l1);
  addItem(scene, l2);
  return { scene, l1, l2 };
}

test('pressing two colors together makes one lump in big chunks', () => {
  const { scene, l1, l2 } = twoLumpScene('yellow', 'blue');
  const merged = mergeLumps(scene, l1.id, l2.id);
  assert.equal(scene.items.length, 1);
  assert.equal(merged, l2);
  assert.equal(mass(merged), 2);
  assert.ok(isMarbled(merged));
  assert.equal(kneadStep(merged.material), 0);
});

test('each knead moves to the next pattern until the colors blend', () => {
  const { scene, l1, l2 } = twoLumpScene('yellow', 'blue');
  const merged = mergeLumps(scene, l1.id, l2.id);
  const target = finalRyb(merged);
  const steps = [];
  while (isMarbled(merged)) {
    knead(merged);
    steps.push(kneadStep(merged.material));
  }
  assert.deepEqual(steps, [1, 2, 3, 4, 5, 6]);
  assert.equal(steps.length, KNEAD_STEPS);
  assert.equal(merged.material.portions.length, 1);
  assert.ok(sameRyb(finalRyb(merged), target));
});

test('same-color dough merges without marbling', () => {
  const { scene, l1, l2 } = twoLumpScene('red', 'red');
  const merged = mergeLumps(scene, l1.id, l2.id);
  assert.equal(merged.material.portions.length, 1);
  assert.ok(!isMarbled(merged));
});

test('squishing a one-color creation keeps its exact dough for the next mold', () => {
  const { scene, l1, l2 } = twoLumpScene('red', 'white');
  const lump = mergeLumps(scene, l1.id, l2.id);
  for (let i = 0; i < KNEAD_STEPS; i++) knead(lump);
  const color = finalRyb(lump);
  mold(lump, 'unicorn');
  assert.equal(lump.kind, 'molded');
  squish(lump);
  assert.equal(lump.kind, 'lump');
  assert.equal(mass(lump), 2);
  assert.ok(sameRyb(finalRyb(lump), color));
  assert.ok(!isMarbled(lump));
});

test('a striped lump keeps its pattern through mold and squish', () => {
  const { scene, l1, l2 } = twoLumpScene('red', 'blue');
  const lump = mergeLumps(scene, l1.id, l2.id);
  knead(lump);
  knead(lump);
  mold(lump, 'baby');
  squish(lump);
  assert.equal(kneadStep(lump.material), 2);
});

test('molds come in people, animals and objects families', () => {
  assert.deepEqual(FAMILIES.map((f) => f.id), ['people', 'animals', 'objects']);
  for (const id of ['person', 'baby', 'car', 'unicorn', 'beaker']) assert.ok(MOLD_ORDER.includes(id), id);
  assert.ok(MOLD_ORDER.length > 5);
  for (const id of MOLD_ORDER) assert.ok(MOLDS[id], id);
});

test('a creation made of more blobs of dough holds more dough', () => {
  const scene = createScene();
  const lumps = ['red', 'red', 'red'].map((c) => createLump(paletteRyb(c), 0, 0));
  lumps.forEach((l) => addItem(scene, l));
  mergeLumps(scene, lumps[0].id, lumps[2].id);
  mergeLumps(scene, lumps[1].id, lumps[2].id);
  mold(lumps[2], 'puppy');
  assert.equal(mass(lumps[2]), 3);
});

test('dragging a part poses it within its joint range', () => {
  const lump = createLump(paletteRyb('green'), 0, 0);
  mold(lump, 'person');
  const arm = MOLDS.person.parts.find((p) => p.key === 'armL');
  assert.equal(setPose(lump, 'armL', 90), 90);
  assert.equal(partAngle(lump, arm), 90);
  assert.equal(setPose(lump, 'armL', 999), arm.range[1]);
  assert.equal(setPose(lump, 'armL', -999), arm.range[0]);
  assert.equal(setPose(lump, 'body', 30), null);
});

test('people and animals have posable parts; wheels spin all the way round', () => {
  for (const id of ['person', 'baby', 'unicorn', 'puppy', 'dinosaur']) {
    const lump = createLump(paletteRyb('green'), 0, 0);
    mold(lump, id);
    assert.ok(posableParts(lump).length >= 3, `${id} should have posable parts`);
  }
  const car = createLump(paletteRyb('red'), 0, 0);
  mold(car, 'car');
  assert.equal(setPose(car, 'wheelF', 400), 40);
});

test('pressing a lump onto a part colors that whole part and grows the creation', () => {
  const scene = createScene();
  const body = createLump(paletteRyb('pink'), 0, 0);
  const blue = createLump(paletteRyb('blue'), 0, 0);
  addItem(scene, body);
  addItem(scene, blue);
  mold(body, 'person');
  assert.ok(moldGroups('person').includes('legs'));
  assert.ok(moldGroups('person').includes('hair'));
  pressOntoGroup(scene, blue.id, body.id, 'legs');
  assert.equal(scene.items.length, 1);
  assert.equal(mass(body), 2);
  assert.ok(sameRyb(materialRyb(groupMaterial(body, 'legs')), paletteRyb('blue')));
  assert.ok(sameRyb(materialRyb(groupMaterial(body, 'arms')), paletteRyb('pink')));
});

test('pressing new dough onto a colored part keeps the old dough inside', () => {
  const scene = createScene();
  const car = createLump(paletteRyb('red'), 0, 0);
  addItem(scene, car);
  mold(car, 'car');
  for (const c of ['black', 'yellow']) {
    const l = createLump(paletteRyb(c), 0, 0);
    addItem(scene, l);
    pressOntoGroup(scene, l.id, car.id, 'wheels');
  }
  assert.equal(mass(car), 3);
  assert.ok(sameRyb(materialRyb(groupMaterial(car, 'wheels')), paletteRyb('yellow')));
});

test('squishing a many-colored creation makes a marbled lump of all its dough', () => {
  const scene = createScene();
  const person = createLump(paletteRyb('pink'), 0, 0);
  const hair = createLump(paletteRyb('brown'), 0, 0);
  addItem(scene, person);
  addItem(scene, hair);
  mold(person, 'person');
  pressOntoGroup(scene, hair.id, person.id, 'hair');
  squish(person);
  assert.equal(person.kind, 'lump');
  assert.equal(mass(person), 2);
  assert.equal(person.material.portions.length, 2);
  assert.ok(isMarbled(person));
});

test('every posable part has a usable range', () => {
  for (const id of MOLD_ORDER) {
    for (const part of MOLDS[id].parts) {
      if (part.range) assert.ok(part.range[0] < part.range[1], `${id}.${part.key}`);
      if (isPosable(part)) assert.ok(part.shapes.some((s) => !s.detail), `${id}.${part.key}`);
    }
  }
});

test('the table holds a limited number of pieces', () => {
  const scene = createScene();
  for (let i = 0; i < MAX_ITEMS; i++) assert.ok(addItem(scene, createLump(paletteRyb('red'), i, i)));
  assert.equal(addItem(scene, createLump(paletteRyb('red'), 0, 0)), false);
});

test('selecting brings a piece to the top', () => {
  const { scene, l1 } = twoLumpScene('red', 'blue');
  select(scene, l1.id);
  assert.equal(scene.items.at(-1), l1);
});

test('each color gets as many stripes as it has blobs, with no base color', async () => {
  const { stripeSequence } = await import('../js/render.js');
  const count = (seq, i) => seq.filter((x) => x === i).length;
  const even = stripeSequence([{ mass: 1 }, { mass: 1 }]);
  assert.deepEqual([count(even, 0), count(even, 1)], [1, 1]);
  const lopsided = stripeSequence([{ mass: 3 }, { mass: 1 }, { mass: 2 }]);
  assert.deepEqual([count(lopsided, 0), count(lopsided, 1), count(lopsided, 2)], [3, 1, 2]);
  // Stripes of one color are spread out: the three 0-stripes are not all together.
  assert.notDeepEqual(lopsided.slice(0, 3), [0, 0, 0]);
  assert.deepEqual(stripeSequence([{ mass: 3 }, { mass: 1 }], { grouped: true }), [0, 0, 0, 1]);
  const big = stripeSequence([{ mass: 30 }, { mass: 1 }]);
  assert.ok(big.length <= 13 && count(big, 1) === 1);
});
