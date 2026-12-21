// Rules from projects/cece_game/product_definition/t_rex_jungle_race.md.
import test from 'node:test';
import assert from 'node:assert/strict';

import { CONFIG, createRace, step, tapSpeed, jump, onGround, formatTime } from '../js/race_model.js';

const DT = 1 / 60;

function startedRace(config = CONFIG) {
  const race = createRace(config);
  for (let i = 0; i < 400 && race.phase === 'countdown'; i++) step(race, DT);
  return race;
}

test('a countdown starts the race and the timer only runs after it', () => {
  const race = createRace();
  assert.equal(race.phase, 'countdown');
  assert.equal(tapSpeed(race), false);
  const ticks = [];
  while (race.phase === 'countdown') ticks.push(...step(race, DT).map((e) => e.type));
  assert.ok(ticks.includes('go'));
  assert.equal(race.time, 0);
  step(race, DT);
  assert.ok(race.time > 0);
});

test('repeated taps on Speed accelerate the T-Rex, and it slows without them', () => {
  const race = startedRace();
  for (let i = 0; i < 4; i++) tapSpeed(race);
  const fast = race.speed;
  assert.ok(fast > 10);
  for (let i = 0; i < 60; i++) step(race, DT);
  assert.ok(race.speed < fast);
  for (let i = 0; i < 50; i++) tapSpeed(race);
  assert.equal(race.speed, CONFIG.maxSpeed);
});

test('Left and Right steer and stay on the path', () => {
  const race = startedRace();
  for (let i = 0; i < 30; i++) step(race, DT, { right: true });
  assert.ok(race.x > 0.5);
  for (let i = 0; i < 300; i++) step(race, DT, { left: true });
  assert.equal(race.x, -1);
});

test('a jump goes up, comes down, and only starts from the ground', () => {
  const race = startedRace();
  assert.ok(jump(race));
  assert.equal(jump(race), false);
  let peak = 0;
  for (let i = 0; i < 120; i++) {
    step(race, DT);
    peak = Math.max(peak, race.y);
  }
  assert.ok(peak > CONFIG.clearHeight);
  assert.ok(onGround(race));
});

function raceAt(obstacleType, jumpFirst) {
  const config = { ...CONFIG };
  const race = startedRace(config);
  race.course.obstacles = [{ z: 30, x: 0, width: 0.6, depth: obstacleType === 'puddle' ? 4 : 1.2, type: obstacleType, hit: false }];
  race.course.eggs = [];
  race.speed = 20;
  let hits = 0;
  for (let i = 0; i < 120; i++) {
    if (jumpFirst && race.z > 22 && onGround(race) && race.z < 30) jump(race);
    for (let k = 0; k < 3; k++) tapSpeed(race);
    hits += step(race, DT).filter((e) => e.type === 'hit').length;
  }
  return { race, hits };
}

test('a well-timed jump clears a fence and a puddle', () => {
  assert.equal(raceAt('fence', true).hits, 0);
  assert.equal(raceAt('puddle', true).hits, 0);
});

test('running into a fence or puddle slows the T-Rex but the race goes on', () => {
  for (const type of ['fence', 'puddle']) {
    const config = { ...CONFIG };
    const race = startedRace(config);
    race.course.obstacles = [{ z: 10, x: 0, width: 0.6, depth: 1.2, type, hit: false }];
    race.speed = 20;
    let events = [];
    for (let i = 0; i < 60 && !events.some((e) => e.type === 'hit'); i++) events = step(race, DT);
    assert.ok(events.some((e) => e.type === 'hit'));
    assert.ok(race.speed < 20 * CONFIG.hitSlowTo + 1);
    assert.equal(race.phase, 'racing');
  }
});

test('a glowing egg gives a super-speed boost above normal top speed', () => {
  const race = startedRace();
  race.course.obstacles = [];
  race.course.eggs = [{ z: 5, x: 0, taken: false }];
  race.speed = CONFIG.maxSpeed;
  let got = false;
  for (let i = 0; i < 30; i++) got = got || step(race, DT).some((e) => e.type === 'egg');
  assert.ok(got);
  assert.ok(race.boost > 0);
  for (let i = 0; i < 60; i++) step(race, DT);
  assert.ok(race.speed > CONFIG.maxSpeed);
});

test('crossing the finish line stops the timer and records the time', () => {
  const race = startedRace();
  race.course.obstacles = [];
  let finish = null;
  for (let i = 0; i < 60 * 300 && !finish; i++) {
    tapSpeed(race);
    finish = step(race, DT).find((e) => e.type === 'finish') || null;
  }
  assert.ok(finish);
  assert.equal(race.phase, 'finished');
  const t = race.finishTime;
  step(race, 1);
  assert.equal(race.time, t);
  assert.ok(t > CONFIG.courseLength / CONFIG.boostSpeed);
});

test('the course is long, the same every race, and starts and ends clear', () => {
  const a = createRace().course;
  const b = createRace().course;
  assert.deepEqual(a.obstacles, b.obstacles);
  assert.ok(a.length >= 1000);
  assert.ok(a.obstacles.length > 10);
  assert.ok(a.eggs.length > 5);
  assert.ok(a.obstacles[0].z >= 80);
  assert.ok(a.obstacles.at(-1).z < a.length - 60);
  assert.ok(a.obstacles.some((o) => o.type === 'puddle') && a.obstacles.some((o) => o.type === 'fence'));
});

test('the timer reads as minutes, seconds and tenths', () => {
  assert.equal(formatTime(0), '0:00.0');
  assert.equal(formatTime(72.46), '1:12.5');
});
