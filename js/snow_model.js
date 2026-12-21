// Marshmallow's Snowy Beach Adventure rules. Pure: no drawing or browser APIs.
//
// Places on the beach are fractions of its width and depth: x runs 0 (left) to
// 1 (right), y runs 0 (the water's edge) to 1 (the front of the screen).
// Every number that play-testing may want to change sits in CONFIG.

export const CONFIG = {
  digSeconds: 1.4, // holding Dig at an X this long uncovers its shell
  reach: 0.08, // how close Marshmallow must stand to an X to dig it up
  stride: 0.032, // distance between paw prints
  printSeconds: 25, // falling snow fills a paw print after this long
  maxPrints: 180,
  holeSeconds: 14, // falling snow fills a hole dug away from the X marks
  scoopSeconds: 0.35, // time between scoops of snow while digging
  revealSeconds: 2.6, // the statue rising out of the snow
  friendGap: 0.16, // seconds between lion friends popping out
  shoutDelay: 0.35, // pause after the last friend before "Surprise!"
  doneDelay: 1.6, // time after "Surprise!" before Play Again shows
  walkSpeed: 0.45, // how fast Marshmallow walks to the statue on his own
};

/** Exactly ten lion friends jump out for the surprise. */
export const FRIENDS = 10;

/** The seven seashells, each a different shape and color, and where each is buried. */
export const SHELLS = [
  { id: 'scallop', color: '#ff8fb8', x: 0.13, y: 0.2 },
  { id: 'conch', color: '#ffa94d', x: 0.4, y: 0.12 },
  { id: 'cockle', color: '#ffd43b', x: 0.72, y: 0.18 },
  { id: 'mussel', color: '#20c997', x: 0.9, y: 0.48 },
  { id: 'cowrie', color: '#b197fc', x: 0.74, y: 0.82 },
  { id: 'nautilus', color: '#4dabf7', x: 0.44, y: 0.72 },
  { id: 'auger', color: '#ff6b6b', x: 0.16, y: 0.55 },
];

/** Where the secret statue is hidden. */
export const STATUE = { x: 0.52, y: 0.4 };

/** Where Marshmallow walks to see the statue, in front of it. */
export const MEET = { x: 0.52, y: 0.8 };

/** Where the ten friends pop out: five on each side of the statue. */
export const FRIEND_SPOTS = [
  { x: 0.1, y: 0.3 },
  { x: 0.24, y: 0.2 },
  { x: 0.36, y: 0.32 },
  { x: 0.16, y: 0.52 },
  { x: 0.3, y: 0.56 },
  { x: 0.94, y: 0.3 },
  { x: 0.8, y: 0.2 },
  { x: 0.68, y: 0.32 },
  { x: 0.88, y: 0.52 },
  { x: 0.74, y: 0.56 },
];

const START = { x: 0.24, y: 0.86 };

export function createAdventure(config = CONFIG) {
  return {
    config,
    phase: 'play', // play | reveal | surprise | done
    phaseT: 0,
    time: 0,
    x: START.x,
    y: START.y,
    facing: 1,
    walking: 0, // seconds of walking animation left
    walkDist: 0,
    digging: false,
    digT: 0,
    shells: SHELLS.map((s) => ({ ...s, progress: 0, found: false })),
    basket: [],
    prints: [],
    printSide: 1,
    printCount: 0, // paw prints laid so far, including ones filled in
    sincePrint: 0,
    holes: [],
    friendsOut: 0,
    shouted: false,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Drag Marshmallow to a spot on the beach. Paw prints follow him. */
export function moveTo(a, x, y) {
  const c = a.config;
  const nx = clamp(x, 0, 1);
  const ny = clamp(y, 0, 1);
  const dx = nx - a.x;
  const dy = ny - a.y;
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return;
  if (Math.abs(dx) > 0.002) a.facing = dx > 0 ? 1 : -1;
  const ang = Math.atan2(dy, dx);
  // Lay prints evenly along the way, alternating left and right paws.
  let left = d;
  let px = a.x;
  let py = a.y;
  while (a.sincePrint + left >= c.stride) {
    const take = c.stride - a.sincePrint;
    px += (dx / d) * take;
    py += (dy / d) * take;
    left -= take;
    a.sincePrint = 0;
    const off = 0.011 * a.printSide;
    a.prints.push({ x: px - Math.sin(ang) * off, y: py + Math.cos(ang) * off, ang, side: a.printSide, age: 0 });
    a.printSide = -a.printSide;
    a.printCount += 1;
  }
  a.sincePrint += left;
  if (a.prints.length > c.maxPrints) a.prints.splice(0, a.prints.length - c.maxPrints);
  a.x = nx;
  a.y = ny;
  a.walking = 0.25;
  a.walkDist += d;
}

/** Hold the Dig button: true while a finger is on it. */
export function setDigging(a, on) {
  a.digging = Boolean(on) && a.phase === 'play';
}

/** The unfound shell whose X Marshmallow is standing on, if any. */
export function shellHere(a) {
  let best = null;
  let bestD = a.config.reach;
  for (const s of a.shells) {
    if (s.found) continue;
    const d = Math.hypot(s.x - a.x, s.y - a.y);
    if (d <= bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

/**
 * Advance the beach by dt seconds. Returns what happened, for sounds and
 * effects: scoop, found, allFound, statue, friend, surprise, done.
 */
export function step(a, dt) {
  const c = a.config;
  const events = [];
  a.time += dt;
  a.walking = Math.max(0, a.walking - dt);
  for (const p of a.prints) p.age += dt;
  a.prints = a.prints.filter((p) => p.age < c.printSeconds);
  for (const h of a.holes) h.age += dt;
  a.holes = a.holes.filter((h) => h.age < c.holeSeconds);

  if (a.phase === 'play') {
    if (a.digging) {
      const before = Math.floor(a.digT / c.scoopSeconds);
      a.digT += dt;
      if (Math.floor(a.digT / c.scoopSeconds) !== before) events.push({ type: 'scoop' });
      const s = shellHere(a);
      if (s) {
        s.progress = Math.min(1, s.progress + dt / c.digSeconds);
        if (s.progress >= 1) {
          s.found = true;
          a.basket.push(s.id);
          events.push({ type: 'found', shell: s.id, count: a.basket.length });
          if (a.basket.length === a.shells.length) {
            a.phase = 'reveal';
            a.phaseT = 0;
            a.digging = false;
            events.push({ type: 'allFound' });
          }
        }
      } else {
        // Digging anywhere else makes a little hole that the snow fills back in.
        let h = a.holes.find((o) => Math.hypot(o.x - a.x, o.y - a.y) < c.reach * 0.6);
        if (!h) {
          h = { x: a.x, y: a.y, size: 0, age: 0 };
          a.holes.push(h);
        }
        h.size = Math.min(1, h.size + dt / c.digSeconds);
        h.age = 0;
      }
    } else {
      a.digT = 0;
    }
    return events;
  }

  a.phaseT += dt;
  // While the statue rises, Marshmallow trots over to stand in front of it.
  const toMeet = Math.hypot(MEET.x - a.x, MEET.y - a.y);
  if (a.phase === 'reveal' && toMeet > 0.005) {
    const stepLen = Math.min(toMeet, c.walkSpeed * dt);
    moveTo(a, a.x + ((MEET.x - a.x) / toMeet) * stepLen, a.y + ((MEET.y - a.y) / toMeet) * stepLen);
  }
  if (a.phase === 'reveal' && a.phaseT >= c.revealSeconds) {
    a.phase = 'surprise';
    a.phaseT = 0;
    events.push({ type: 'statue' });
  } else if (a.phase === 'surprise') {
    const due = Math.min(FRIENDS, Math.floor(a.phaseT / c.friendGap) + 1);
    while (a.friendsOut < due) {
      a.friendsOut += 1;
      events.push({ type: 'friend', n: a.friendsOut });
    }
    const shoutAt = (FRIENDS - 1) * c.friendGap + c.shoutDelay;
    if (!a.shouted && a.friendsOut === FRIENDS && a.phaseT >= shoutAt) {
      a.shouted = true;
      events.push({ type: 'surprise' });
    }
    if (a.shouted && a.phaseT >= shoutAt + c.doneDelay) {
      a.phase = 'done';
      events.push({ type: 'done' });
    }
  }
  return events;
}
