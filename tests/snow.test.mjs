// Rules from projects/cece_game/product_definition/marshmallow_snowy_beach_adventure.md.
import test from 'node:test';
import assert from 'node:assert/strict';

import { CONFIG, FRIENDS, FRIEND_SPOTS, MEET, SHELLS, STATUE, createAdventure, moveTo, setDigging, shellHere, step } from '../js/snow_model.js';

const DT = 1 / 60;

function run(a, seconds) {
  const events = [];
  for (let t = 0; t < seconds; t += DT) events.push(...step(a, DT));
  return events;
}

/** Walk Marshmallow to a spot in small finger-sized steps. */
function walkTo(a, x, y) {
  const n = 40;
  const x0 = a.x;
  const y0 = a.y;
  for (let i = 1; i <= n; i++) moveTo(a, x0 + ((x - x0) * i) / n, y0 + ((y - y0) * i) / n);
}

function digUp(a, shell) {
  walkTo(a, shell.x, shell.y);
  setDigging(a, true);
  const events = run(a, CONFIG.digSeconds + 0.1);
  setDigging(a, false);
  return events;
}

test('there are exactly seven shells, each a different shape and color', () => {
  assert.equal(SHELLS.length, 7);
  assert.equal(new Set(SHELLS.map((s) => s.id)).size, 7);
  assert.equal(new Set(SHELLS.map((s) => s.color)).size, 7);
  for (const s of SHELLS) {
    assert.ok(s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1);
    assert.ok(Math.hypot(s.x - STATUE.x, s.y - STATUE.y) > CONFIG.reach * 2, `${s.id} is clear of the statue`);
  }
});

test('dragging moves Marshmallow and leaves alternating paw prints', () => {
  const a = createAdventure();
  walkTo(a, 0.6, 0.5);
  assert.ok(Math.abs(a.x - 0.6) < 1e-9 && Math.abs(a.y - 0.5) < 1e-9);
  assert.ok(a.prints.length >= 8);
  assert.equal(a.printCount, a.prints.length);
  const sides = new Set(a.prints.map((p) => p.side));
  assert.deepEqual([...sides].sort(), [-1, 1]);
  assert.equal(a.facing, 1);
  walkTo(a, 0.2, 0.5);
  assert.equal(a.facing, -1);
  // He stays on the beach.
  moveTo(a, 2, -1);
  assert.equal(a.x, 1);
  assert.equal(a.y, 0);
});

test('falling snow fills paw prints in after a while', () => {
  const a = createAdventure();
  walkTo(a, 0.6, 0.6);
  assert.ok(a.prints.length > 0);
  const laid = a.printCount;
  run(a, CONFIG.printSeconds + 0.5);
  assert.equal(a.prints.length, 0);
  assert.equal(a.printCount, laid, 'filled-in prints still count as laid');
});

test('a long drag keeps laying prints past the print limit', () => {
  const a = createAdventure();
  for (let i = 0; i < 40; i++) walkTo(a, i % 2 ? 0.95 : 0.05, i % 2 ? 0.1 : 0.9);
  assert.equal(a.prints.length, CONFIG.maxPrints);
  assert.ok(a.printCount > CONFIG.maxPrints);
});

test('holding Dig keeps digging and letting go stops it', () => {
  const a = createAdventure();
  const s = a.shells[0];
  walkTo(a, s.x, s.y);
  assert.equal(shellHere(a), s);
  setDigging(a, true);
  run(a, CONFIG.digSeconds / 2);
  const half = s.progress;
  assert.ok(half > 0.4 && half < 0.6);
  setDigging(a, false);
  run(a, 1);
  assert.equal(s.progress, half);
  assert.equal(s.found, false);
  setDigging(a, true);
  const events = run(a, CONFIG.digSeconds / 2 + 0.1);
  assert.equal(s.found, true);
  assert.ok(events.some((e) => e.type === 'found' && e.shell === s.id));
  assert.ok(events.some((e) => e.type === 'scoop'));
});

test('digging away from an X finds nothing and makes a hole the snow fills', () => {
  const a = createAdventure();
  walkTo(a, 0.3, 0.95);
  assert.equal(shellHere(a), null);
  setDigging(a, true);
  const events = run(a, 3);
  setDigging(a, false);
  assert.ok(!events.some((e) => e.type === 'found'));
  assert.equal(a.basket.length, 0);
  assert.equal(a.holes.length, 1);
  run(a, CONFIG.holeSeconds + 0.5);
  assert.equal(a.holes.length, 0);
});

test('each shell goes into the basket once, and its X is gone', () => {
  const a = createAdventure();
  const s = a.shells[2];
  digUp(a, s);
  assert.deepEqual(a.basket, [s.id]);
  assert.equal(shellHere(a), null);
  setDigging(a, true);
  const events = run(a, CONFIG.digSeconds * 2);
  setDigging(a, false);
  assert.ok(!events.some((e) => e.type === 'found'));
  assert.deepEqual(a.basket, [s.id]);
});

test('all seven shells, and only seven, uncover the statue, then ten friends shout Surprise', () => {
  const a = createAdventure();
  for (const s of a.shells.slice(0, 6)) digUp(a, s);
  assert.equal(a.basket.length, 6);
  assert.equal(a.phase, 'play');
  run(a, 10);
  assert.equal(a.phase, 'play');
  const last = digUp(a, a.shells[6]);
  assert.ok(last.some((e) => e.type === 'allFound'));
  assert.equal(a.basket.length, 7);
  assert.equal(a.phase, 'reveal');
  setDigging(a, true);
  assert.equal(a.digging, false);
  const events = run(a, CONFIG.revealSeconds + FRIENDS * CONFIG.friendGap + CONFIG.shoutDelay + CONFIG.doneDelay + 1);
  const types = events.map((e) => e.type);
  assert.equal(types.filter((t) => t === 'statue').length, 1);
  assert.equal(types.filter((t) => t === 'friend').length, FRIENDS);
  assert.equal(FRIENDS, 10);
  assert.equal(a.friendsOut, 10);
  assert.equal(types.filter((t) => t === 'surprise').length, 1);
  assert.ok(types.indexOf('statue') < types.indexOf('friend'));
  assert.ok(types.lastIndexOf('friend') < types.indexOf('surprise'));
  assert.equal(a.phase, 'done');
  assert.equal(FRIEND_SPOTS.length, FRIENDS);
  assert.ok(Math.hypot(a.x - MEET.x, a.y - MEET.y) < 0.01, 'Marshmallow walked to the statue');
});

test('there is no timer, score or way to lose', () => {
  const a = createAdventure();
  run(a, 300);
  assert.equal(a.phase, 'play');
  assert.equal(a.basket.length, 0);
  assert.equal('score' in a, false);
  assert.equal('timeLimit' in CONFIG, false);
});
