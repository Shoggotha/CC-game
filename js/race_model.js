// T-Rex Jungle Race rules. Pure: no drawing or browser APIs.
//
// Every number that play-testing may want to change sits in CONFIG.
// Distances are meters along the course; `x` is the T-Rex's side-to-side
// place on the path, from -1 (left edge) to 1 (right edge).

export const CONFIG = {
  courseLength: 1500, // meters from start line to finish line
  countdownSeconds: 3,

  tapBoost: 2.6, // speed added by each tap of the Speed button (m/s)
  maxSpeed: 26, // top running speed (m/s)
  slowDown: 3.2, // speed lost per second when not tapping (m/s per s)

  steerRate: 1.6, // path widths per second while Left or Right is held

  jumpSpeed: 7.2, // upward speed at take-off (m/s)
  gravity: 16, // pulls the T-Rex back down (m/s per s)
  clearHeight: 0.6, // height that clears a puddle or fence (m)

  hitSlowTo: 0.35, // a hit keeps this share of the current speed
  stumbleSeconds: 0.7, // how long a stumble lasts

  boostSeconds: 3, // super-speed time from one egg
  boostSpeed: 38, // top speed while boosted (m/s)
  boostPush: 30, // extra acceleration while boosted (m/s per s)

  hitWidth: 0.34, // half-width the T-Rex takes on the path (x units)
  eggReach: 0.3, // how close in x an egg must be to collect it
};

/** Small seeded random numbers, so the course is the same every race. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Lay out the course: puddles and fences to jump, and glowing eggs. The first
 * stretch is clear so the T-Rex can get going, and the last stretch is clear
 * for the run to the finish line.
 */
export function makeCourse(config = CONFIG, seed = 7) {
  const rand = rng(seed);
  const obstacles = [];
  const eggs = [];
  let z = 90;
  while (z < config.courseLength - 80) {
    const type = rand() < 0.5 ? 'puddle' : 'fence';
    const width = type === 'puddle' ? 0.55 + rand() * 0.35 : 0.5 + rand() * 0.3;
    const x = (rand() * 2 - 1) * (1 - width);
    obstacles.push({ z, x, width, depth: type === 'puddle' ? 4 : 1.2, type, hit: false });
    // An egg now and then, away from the obstacle just placed.
    if (rand() < 0.55) {
      const ez = z + 25 + rand() * 20;
      const ex = x > 0 ? -0.2 - rand() * 0.6 : 0.2 + rand() * 0.6;
      eggs.push({ z: ez, x: ex, taken: false });
    }
    z += 55 + rand() * 45;
  }
  return { length: config.courseLength, obstacles, eggs };
}

export function createRace(config = CONFIG, seed = 7) {
  return {
    config,
    course: makeCourse(config, seed),
    phase: 'countdown', // countdown | racing | finished
    countdown: config.countdownSeconds,
    time: 0,
    z: 0,
    x: 0,
    speed: 0,
    y: 0,
    vy: 0,
    boost: 0,
    stumble: 0,
    finishTime: null,
    events: [],
  };
}

export const onGround = (race) => race.y <= 0 && race.vy <= 0;

/** A tap on the Speed button. */
export function tapSpeed(race) {
  if (race.phase !== 'racing') return false;
  const top = race.boost > 0 ? race.config.boostSpeed : race.config.maxSpeed;
  race.speed = Math.min(top, race.speed + race.config.tapBoost * (race.stumble > 0 ? 0.5 : 1));
  return true;
}

/** A tap on the Jump button. Only works from the ground. */
export function jump(race) {
  if (race.phase !== 'racing' || !onGround(race)) return false;
  race.vy = race.config.jumpSpeed;
  race.y = 0.0001;
  race.events.push({ type: 'jump' });
  return true;
}

/**
 * Advance the race by dt seconds. `input` says which steering buttons are
 * held: { left, right }. Returns the events that happened (start, hit, egg,
 * finish), which the screen turns into sounds and effects.
 */
export function step(race, dt, input = {}) {
  const c = race.config;
  race.events = [];
  if (race.phase === 'countdown') {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    if (Math.ceil(race.countdown) !== before && race.countdown > 0) race.events.push({ type: 'tick', n: Math.ceil(race.countdown) });
    if (race.countdown <= 0) {
      race.phase = 'racing';
      race.events.push({ type: 'go' });
    }
    return race.events;
  }
  if (race.phase !== 'racing') return race.events;

  race.time += dt;

  // Steering.
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  race.x = Math.max(-1, Math.min(1, race.x + steer * c.steerRate * dt));

  // Speed: taps push it up, it eases off without them; an egg boost pushes hard.
  if (race.boost > 0) {
    race.boost = Math.max(0, race.boost - dt);
    race.speed = Math.min(c.boostSpeed, race.speed + c.boostPush * dt);
  } else {
    if (race.speed > c.maxSpeed) race.speed = Math.max(c.maxSpeed, race.speed - c.boostPush * dt);
    race.speed = Math.max(0, race.speed - c.slowDown * dt);
  }
  if (race.stumble > 0) race.stumble = Math.max(0, race.stumble - dt);

  // Jumping.
  if (race.y > 0 || race.vy > 0) {
    race.vy -= c.gravity * dt;
    race.y += race.vy * dt;
    if (race.y <= 0) {
      race.y = 0;
      race.vy = 0;
      race.events.push({ type: 'land' });
    }
  }

  const z0 = race.z;
  race.z += race.speed * dt;

  // Puddles and fences: a hit when the T-Rex runs through one on the ground.
  for (const o of race.course.obstacles) {
    if (o.hit || o.z + o.depth < z0 || o.z > race.z) continue;
    const overlap = Math.abs(race.x - o.x) < o.width / 2 + c.hitWidth;
    if (overlap && race.y < c.clearHeight) {
      o.hit = true;
      race.speed *= c.hitSlowTo;
      race.stumble = c.stumbleSeconds;
      race.events.push({ type: 'hit', obstacle: o.type });
    }
  }

  // Eggs: collected by running (or jumping low) over them.
  for (const e of race.course.eggs) {
    if (e.taken || e.z < z0 || e.z > race.z) continue;
    if (Math.abs(race.x - e.x) < c.eggReach && race.y < 1.6) {
      e.taken = true;
      race.boost = c.boostSeconds;
      race.events.push({ type: 'egg' });
    }
  }

  if (race.z >= race.course.length) {
    race.z = race.course.length;
    race.phase = 'finished';
    race.finishTime = race.time;
    race.events.push({ type: 'finish', time: race.time });
  }
  return race.events;
}

/** Race time as m:ss.t for the timer display. */
export function formatTime(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest < 10 ? '0' : ''}${rest.toFixed(1)}`;
}
