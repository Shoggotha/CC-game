// Rules from projects/cece_game/product_definition/coloring_book.md.
import test from 'node:test';
import assert from 'node:assert/strict';

import { createPot, addToPot, emptyPot, potRgb, potIsEmpty, floodFill, dilate, maskArea } from '../js/coloring_model.js';
import { paletteRyb, rybToRgb, mixRyb } from '../js/color.js';

test('paint mixes in the pot the way play-dough does', () => {
  const pot = createPot();
  assert.ok(potIsEmpty(pot));
  assert.equal(potRgb(pot), null);
  addToPot(pot, paletteRyb('yellow'));
  addToPot(pot, paletteRyb('blue'));
  const dough = rybToRgb(mixRyb([{ ryb: paletteRyb('yellow'), mass: 1 }, { ryb: paletteRyb('blue'), mass: 1 }]));
  assert.deepEqual(potRgb(pot), dough);
  addToPot(pot, paletteRyb('blue'));
  assert.equal(pot.portions.find((p) => p.ryb[2] === 1).mass, 2);
  emptyPot(pot);
  assert.ok(potIsEmpty(pot));
});

function ringGrid(w, h) {
  // A square ring of linework from (5,5) to (14,14) in a 20x20 grid.
  const wall = new Uint8Array(w * h);
  for (let i = 5; i <= 14; i++) {
    wall[5 * w + i] = 1;
    wall[14 * w + i] = 1;
    wall[i * w + 5] = 1;
    wall[i * w + 14] = 1;
  }
  return wall;
}

test('holding inside a section fills only that section', () => {
  const w = 20;
  const h = 20;
  const wall = ringGrid(w, h);
  const inside = floodFill(wall, w, h, 9, 9);
  assert.equal(maskArea(inside), 8 * 8);
  const outside = floodFill(wall, w, h, 1, 1);
  assert.equal(maskArea(outside), w * h - 10 * 10);
  assert.equal(inside[9 * w + 9], 1);
  assert.equal(inside[1 * w + 1], 0);
});

test('a hold resting on a line still fills the nearest section', () => {
  const w = 20;
  const h = 20;
  const mask = floodFill(ringGrid(w, h), w, h, 5, 9);
  assert.ok(mask);
  assert.ok(maskArea(mask) > 0);
});

test('a blank page fills completely', () => {
  const mask = floodFill(new Uint8Array(30 * 20), 30, 20, 3, 3);
  assert.equal(maskArea(mask), 600);
});

test('a fill grows under the edge of the linework', () => {
  const w = 20;
  const h = 20;
  const inside = floodFill(ringGrid(w, h), w, h, 9, 9);
  const grown = dilate(inside, w, h, 1);
  assert.equal(grown[9 * w + 5], 1);
  assert.equal(grown[9 * w + 4], 0);
});
