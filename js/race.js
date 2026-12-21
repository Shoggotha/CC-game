// T-Rex Jungle Race: a time trial down a winding jungle path, seen from just
// behind the T-Rex. Speed is a big button to tap again and again; Left and
// Right sit below it, and Jump sits higher, as Cece asked.

import { CONFIG, createRace, step, tapSpeed, jump, formatTime } from './race_model.js';
import { unlock, sfx } from './audio.js';
import { ICONS } from './icons.js';
import { TREX_SPRITES } from './trex_sprites.js';

// The supplied T-Rex art: from behind for running straight, the diagonal
// view for steering right, mirrored for steering left.
const SHEETS = {};
for (const key of ['rear', 'diagonal']) {
  const img = new Image();
  img.src = TREX_SPRITES[key].src;
  SHEETS[key] = img;
}
const sheetReady = (key) => SHEETS[key].complete && SHEETS[key].naturalWidth > 0;

// How the course looks. These change only the picture, never the race.
const VIEW = {
  roadHalf: 4.2, // meters from the path's middle to its edge
  camBehind: 7, // meters the camera sits behind the T-Rex
  camHeight: 3, // camera height (m)
  drawDistance: 230, // meters ahead that are drawn
  segment: 3, // meters per drawn strip of path
};

const BEST_KEY = 'cece-race-best';

function curve(z) {
  return 26 * Math.sin(z / 170) + 9 * Math.sin(z / 61 + 1.3);
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Jungle plants along both sides of the path, the same every race. */
function makeScenery(length) {
  const rand = rng(11);
  const items = [];
  for (let z = -20; z < length + 120; z += 7) {
    for (const side of [-1, 1]) {
      if (rand() < 0.25) continue;
      const kinds = ['palm', 'fern', 'tree', 'flowers', 'rock', 'palm', 'fern'];
      items.push({ z: z + rand() * 6, side, off: 1.25 + rand() * 2.4, kind: kinds[Math.floor(rand() * kinds.length)], seed: rand() });
    }
  }
  return items;
}

function readBest() {
  try {
    const v = Number(localStorage.getItem(BEST_KEY));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

function writeBest(v) {
  try {
    localStorage.setItem(BEST_KEY, String(v));
  } catch {
    // Without storage the best time lasts until the page closes.
  }
}

export function createRaceGame(root, { onHome }) {
  const canvas = root.querySelector('.rc-canvas');
  const ctx = canvas.getContext('2d');
  const timerEl = root.querySelector('.rc-timer');
  const bestEl = root.querySelector('.rc-best');
  const countEl = root.querySelector('.rc-count');
  const finishEl = root.querySelector('.rc-finish');
  const controls = root.querySelector('.rc-controls');

  let race = createRace(CONFIG);
  let scenery = makeScenery(race.course.length);
  let best = readBest();
  const held = { left: false, right: false };
  let W = 0;
  let H = 0;
  let dpr = 1;
  let running = false;
  let lastT = 0;
  let animT = 0;
  let flashHit = 0;

  // ------------------------------------------------------------ buttons

  function smallButton(cls, html, label, onTap) {
    const b = document.createElement('button');
    b.className = `btn ${cls}`;
    b.innerHTML = html;
    b.setAttribute('aria-label', label);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlock();
      b.classList.add('pressed');
    });
    const release = () => b.classList.remove('pressed');
    b.addEventListener('pointerup', (e) => {
      e.preventDefault();
      release();
      onTap();
    });
    b.addEventListener('pointerleave', release);
    b.addEventListener('pointercancel', release);
    return b;
  }

  root.querySelector('.rc-home').append(
    smallButton('home', ICONS.home, 'Back to the games menu', () => {
      sfx.click();
      onHome();
    }),
    smallButton('tool', ICONS.restart, 'Start again', () => {
      sfx.click();
      restart();
    }),
  );

  /**
   * A race control: acts the moment a finger touches it. Each button tracks
   * its own touches, so Speed can be tapped while Left or Right is held.
   */
  function control(cls, html, label, onDown, onUp = null) {
    const b = document.createElement('button');
    b.className = `btn rc-btn ${cls}`;
    b.innerHTML = html;
    b.setAttribute('aria-label', label);
    const fingers = new Set();
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlock();
      fingers.add(e.pointerId);
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
        // Capture is a nicety.
      }
      b.classList.add('pressed');
      onDown();
    });
    const lift = (e) => {
      if (!fingers.delete(e.pointerId)) return;
      if (fingers.size === 0) {
        b.classList.remove('pressed');
        if (onUp) onUp();
      }
    };
    b.addEventListener('pointerup', lift);
    b.addEventListener('pointercancel', lift);
    b.addEventListener('lostpointercapture', lift);
    return b;
  }

  const jumpBtn = control('rc-jump', ICONS.jump, 'Jump', () => {
    if (jump(race)) sfx.boing();
  });
  const speedBtn = control('rc-speed', ICONS.speed, 'Speed', () => {
    if (tapSpeed(race)) sfx.thump();
  });
  const leftBtn = control('rc-left', ICONS.back, 'Left', () => (held.left = true), () => (held.left = false));
  const rightBtn = control('rc-right flip-x', ICONS.back, 'Right', () => (held.right = true), () => (held.right = false));
  const steerRow = document.createElement('div');
  steerRow.className = 'rc-steer';
  steerRow.append(leftBtn, rightBtn);
  controls.append(jumpBtn, speedBtn, steerRow);

  // Keyboard, for grown-ups testing on a computer.
  window.addEventListener('keydown', (e) => {
    if (!running || e.repeat) return;
    if (e.key === 'ArrowUp' || e.key === 'w') tapSpeed(race);
    else if (e.key === ' ') jump(race);
    else if (e.key === 'ArrowLeft') held.left = true;
    else if (e.key === 'ArrowRight') held.right = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft') held.left = false;
    else if (e.key === 'ArrowRight') held.right = false;
  });

  finishEl.querySelector('.rc-again').append(
    smallButton('rc-again-btn', `${ICONS.restart}<span>Race Again</span>`, 'Race again', () => {
      sfx.pop();
      restart();
    }),
  );

  function restart() {
    race = createRace(CONFIG);
    held.left = false;
    held.right = false;
    finishEl.classList.add('hidden');
    updateHud();
  }

  // ------------------------------------------------------------ layout

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }

  /** The middle of the picture, left of the control cluster. */
  function viewCenter() {
    const c = controls.getBoundingClientRect();
    const right = c.width ? c.left - canvas.getBoundingClientRect().left : W;
    return Math.max(W * 0.3, right * 0.5 + 10);
  }

  // ------------------------------------------------------------ drawing

  function project(z, worldX, cam) {
    const d = z - cam.z;
    const scale = cam.focal / d;
    return { x: cam.cx + (worldX - cam.x) * scale, y: cam.horizon + VIEW.camHeight * scale, s: scale, d };
  }

  function drawSky(cam) {
    const g = ctx.createLinearGradient(0, 0, 0, cam.horizon);
    g.addColorStop(0, '#7fd0ff');
    g.addColorStop(1, '#e3f7ff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, cam.horizon + 2);
    // A smoking volcano far away, drifting with the path's bends.
    const shift = -(curve(cam.z + 400) - cam.x) * 0.15;
    const vx = cam.cx + W * 0.18 + shift;
    const base = cam.horizon + 2;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(vx + i * 14 + Math.sin(animT + i) * 4, base - H * 0.2 - i * 22, 16 + i * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a6a9c';
    ctx.beginPath();
    ctx.moveTo(vx - H * 0.22, base);
    ctx.lineTo(vx - H * 0.03, base - H * 0.18);
    ctx.lineTo(vx + H * 0.03, base - H * 0.18);
    ctx.lineTo(vx + H * 0.22, base);
    ctx.fill();
    ctx.fillStyle = '#ff7b3a';
    ctx.beginPath();
    ctx.moveTo(vx - H * 0.03, base - H * 0.18);
    ctx.lineTo(vx + H * 0.03, base - H * 0.18);
    ctx.lineTo(vx + H * 0.012, base - H * 0.14);
    ctx.lineTo(vx - H * 0.02, base - H * 0.12);
    ctx.fill();
    // Rolling jungle hills.
    ctx.fillStyle = '#5bbf6a';
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, base - 18 - 14 * Math.sin((x + shift * 3) / 70) - 8 * Math.sin((x + shift * 5) / 23));
    ctx.lineTo(W, base);
    ctx.fill();
    // A cliff with a waterfall on the left.
    const wx = W * 0.17 + shift * 0.6;
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.moveTo(wx - W * 0.2, base);
    ctx.lineTo(wx - W * 0.17, base - H * 0.16);
    ctx.lineTo(wx + W * 0.1, base - H * 0.17);
    ctx.lineTo(wx + W * 0.14, base);
    ctx.fill();
    ctx.fillStyle = '#3f9e4d';
    ctx.fillRect(wx - W * 0.18, base - H * 0.18, W * 0.29, H * 0.025);
    ctx.fillStyle = '#bfe9ff';
    ctx.fillRect(wx - W * 0.03, base - H * 0.165, W * 0.04, H * 0.165);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const fx = wx - W * 0.025 + i * W * 0.01;
      const off = ((animT * 90 + i * 17) % (H * 0.16));
      ctx.beginPath();
      ctx.moveTo(fx, base - H * 0.165 + off);
      ctx.lineTo(fx, base - H * 0.165 + off + H * 0.03);
      ctx.stroke();
    }
    // Pterosaurs gliding over the jungle.
    ctx.fillStyle = '#9c5b3a';
    for (let i = 0; i < 3; i++) {
      const px = ((animT * (18 + i * 6) + i * W * 0.37) % (W * 1.2)) - W * 0.1;
      const py = cam.horizon * (0.35 + i * 0.12) + Math.sin(animT + i) * 6;
      const flap = Math.sin(animT * 6 + i * 2) * 6;
      const sz = 10 + i * 3;
      ctx.beginPath();
      ctx.moveTo(px - sz * 1.6, py - flap);
      ctx.quadraticCurveTo(px - sz * 0.6, py - sz * 0.4, px, py);
      ctx.quadraticCurveTo(px + sz * 0.6, py - sz * 0.4, px + sz * 1.6, py - flap);
      ctx.quadraticCurveTo(px + sz * 0.5, py + sz * 0.15, px, py + sz * 0.25);
      ctx.quadraticCurveTo(px - sz * 0.5, py + sz * 0.15, px - sz * 1.6, py - flap);
      ctx.fill();
    }
  }

  /** Jungle leaves and a hibiscus framing the picture. */
  function drawFoliage() {
    const leaf = (x, y, len, ang, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(len / 2, 0, len / 2, len * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    const m = Math.min(W, H);
    const sway = Math.sin(animT * 1.2) * 0.04;
    for (let i = 0; i < 6; i++) leaf(-10, H + 10, m * (0.28 + (i % 3) * 0.06), -0.35 - i * 0.22 + sway, i % 2 ? '#2f9e44' : '#37b24d');
    for (let i = 0; i < 5; i++) leaf(W * 0.72 + i * 40, -10, m * (0.14 + (i % 2) * 0.05), 1.2 + i * 0.25 + sway, i % 2 ? '#2b8a3e' : '#40c057');
    // Hibiscus.
    const fx = m * 0.13;
    const fy = H - m * 0.12;
    ctx.fillStyle = '#e03131';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * m * 0.028, fy + Math.sin(a) * m * 0.028, m * 0.03, m * 0.02, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(fx, fy, m * 0.009, 0, Math.PI * 2);
    ctx.fill();
  }

  function quad(x1, y1, w1, x2, y2, w2, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1 - w1, y1);
    ctx.lineTo(x1 + w1, y1);
    ctx.lineTo(x2 + w2, y2);
    ctx.lineTo(x2 - w2, y2);
    ctx.fill();
  }

  /** A fixed pseudo-random number in [0, 1) for each n, so details stay put. */
  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /** A strip of the path at side offset `off` (m) and half-width `half` (m). */
  function strip(a, b, za, zb, off, half, color) {
    quad(a.x + off * a.s, a.y, half * a.s, b.x + off * b.s, b.y, half * b.s, color);
  }

  function drawGround(cam) {
    const grass = ctx.createLinearGradient(0, cam.horizon, 0, H);
    grass.addColorStop(0, '#9ccf72');
    grass.addColorStop(0.2, '#67b64b');
    grass.addColorStop(1, '#3f9437');
    ctx.fillStyle = grass;
    ctx.fillRect(0, cam.horizon, W, H - cam.horizon);
    const seg = VIEW.segment;
    const startZ = Math.floor(cam.z / seg) * seg;
    for (let z = startZ + VIEW.drawDistance; z > cam.z + 0.6; z -= seg) {
      const near = Math.max(z - seg, cam.z + 0.6);
      const a = project(z, curve(z), cam);
      const b = project(near, curve(near), cam);
      const band = Math.floor(z / (seg * 2)) % 2;
      // Soft mowing bands in the grass.
      quad(a.x, a.y, W * 4, b.x, b.y, W * 4, band ? 'rgba(255,255,255,0.05)' : 'rgba(0,40,0,0.04)');
      // Darker trodden earth at the edges, then the warm dirt path.
      strip(a, b, z, near, 0, VIEW.roadHalf + 0.45, band ? '#9c6436' : '#a46b3b');
      strip(a, b, z, near, 0, VIEW.roadHalf, band ? '#c88a52' : '#cc8f57');
      // Two faint ruts and a lighter crown down the middle.
      strip(a, b, z, near, -1.5, 0.35, 'rgba(110, 60, 25, 0.16)');
      strip(a, b, z, near, 1.5, 0.35, 'rgba(110, 60, 25, 0.16)');
      strip(a, b, z, near, 0, 0.6, 'rgba(255, 220, 160, 0.12)');
      for (const lineZ of [0, race.course.length]) {
        if (lineZ <= z && lineZ > near) drawChecker(cam, lineZ);
      }
    }
    drawGroundDetail(cam);
    // Haze where the ground meets the sky.
    const haze = ctx.createLinearGradient(0, cam.horizon, 0, cam.horizon + H * 0.09);
    haze.addColorStop(0, 'rgba(225, 242, 255, 0.55)');
    haze.addColorStop(1, 'rgba(225, 242, 255, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, cam.horizon, W, H * 0.09);
  }

  /** Pebbles on the path and grass tufts along its edges, near the camera only. */
  function drawGroundDetail(cam) {
    const step = 1.5;
    const first = Math.ceil((cam.z + 1.5) / step);
    const last = Math.floor((cam.z + 70) / step);
    for (let i = last; i >= first; i--) {
      const z = i * step;
      // A pebble or two on the path.
      if (hash(i) < 0.7) {
        const x = (hash(i * 3.1) * 2 - 1) * VIEW.roadHalf * 0.9;
        const p = project(z, curve(z) + x, cam);
        const r = (0.07 + hash(i * 5.7) * 0.08) * p.s;
        if (r > 0.7) {
          ctx.fillStyle = '#8f5f38';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, r, r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 235, 200, 0.45)';
          ctx.beginPath();
          ctx.ellipse(p.x - r * 0.25, p.y - r * 0.2, r * 0.45, r * 0.22, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Grass tufts poking over both edges.
      for (const side of [-1, 1]) {
        const x = side * (VIEW.roadHalf + 0.25 + hash(i * 1.9 + side) * 0.9);
        const p = project(z + hash(i * 2.3 + side) * step, curve(z) + x, cam);
        const h = (0.3 + hash(i * 4.1 + side) * 0.3) * p.s;
        if (h < 2) continue;
        ctx.strokeStyle = hash(i + side) > 0.5 ? '#3c8f33' : '#58b247';
        ctx.lineWidth = Math.max(1, 0.05 * p.s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = -2; k <= 2; k++) {
          ctx.moveTo(p.x + k * 0.05 * p.s, p.y);
          ctx.quadraticCurveTo(p.x + k * 0.1 * p.s, p.y - h * 0.6, p.x + k * 0.18 * p.s, p.y - h * (1 - Math.abs(k) * 0.15));
        }
        ctx.stroke();
      }
    }
  }

  function drawChecker(cam, z) {
    const n = 8;
    for (let row = 0; row < 2; row++) {
      const z1 = z + row * 1.2;
      const z2 = z1 + 1.2;
      for (let i = 0; i < n; i++) {
        const x1 = -VIEW.roadHalf + (i * 2 * VIEW.roadHalf) / n;
        const x2 = x1 + (2 * VIEW.roadHalf) / n;
        const p1 = project(z1, curve(z1) + x1, cam);
        const p2 = project(z1, curve(z1) + x2, cam);
        const p3 = project(z2, curve(z2) + x2, cam);
        const p4 = project(z2, curve(z2) + x1, cam);
        if (p1.d < 0.6) continue;
        ctx.fillStyle = (i + row) % 2 ? '#222' : '#fff';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.lineTo(p4.x, p4.y);
        ctx.fill();
      }
    }
  }

  /** A wooden post with a rounded top and a lit side. */
  function post(x, yBottom, w, h) {
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yBottom);
    ctx.lineTo(x - w / 2, yBottom - h + w * 0.4);
    ctx.quadraticCurveTo(x, yBottom - h - w * 0.2, x + w / 2, yBottom - h + w * 0.4);
    ctx.lineTo(x + w / 2, yBottom);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 150, 0.35)';
    ctx.fillRect(x - w / 2, yBottom - h + w * 0.4, w * 0.35, h - w * 0.4);
  }

  function drawBanner(cam, z, text, color) {
    const l = project(z, curve(z) - VIEW.roadHalf - 0.4, cam);
    const r = project(z, curve(z) + VIEW.roadHalf + 0.4, cam);
    if (l.d < 1) return;
    const h = 4.2 * l.s;
    post(l.x, l.y, 0.32 * l.s, h);
    post(r.x, r.y, 0.32 * r.s, h);
    // A checkered banner with the word on a colored band.
    const top = l.y - h + 0.15 * l.s;
    const bh = 1.2 * l.s;
    const cells = 16;
    const cw = (r.x - l.x) / cells;
    for (let i = 0; i < cells; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#222' : '#fff';
        ctx.fillRect(l.x + i * cw, top + (j * bh) / 2, cw + 0.5, bh / 2 + 0.5);
      }
    }
    const tw = Math.min(r.x - l.x, 4.2 * l.s);
    ctx.fillStyle = color;
    ctx.fillRect((l.x + r.x) / 2 - tw / 2, top + bh * 0.12, tw, bh * 0.76);
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(8, 0.75 * l.s)}px ui-rounded, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, (l.x + r.x) / 2, top + bh / 2);
  }

  /** A leaf shape from the origin along +x, `len` long. */
  function leafPath(len, wide) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -wide, len, 0);
    ctx.quadraticCurveTo(len * 0.45, wide, 0, 0);
  }

  function drawPlant(p, item) {
    const s = p.s;
    if (s < 0.4) return;
    const sway = Math.sin(animT * 1.5 + item.seed * 6) * 0.06;
    const fine = s > 9;
    ctx.save();
    ctx.translate(p.x, p.y);
    // Soft shadow on the grass.
    ctx.fillStyle = 'rgba(20, 60, 10, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 0, (item.kind === 'tree' ? 1.6 : 1) * s, 0.3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    switch (item.kind) {
      case 'palm': {
        const tx = 0.5 * s;
        const ty = -5 * s;
        ctx.strokeStyle = '#8a5a3b';
        ctx.lineWidth = 0.38 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(0.6 * s, -2.5 * s, tx, ty);
        ctx.stroke();
        if (fine) {
          // Rings on the trunk.
          ctx.strokeStyle = '#6b4226';
          ctx.lineWidth = Math.max(1, 0.06 * s);
          for (let k = 1; k < 8; k++) {
            const t = k / 8;
            const x = 2 * (1 - t) * t * 0.6 * s + t * t * tx;
            const y = 2 * (1 - t) * t * -2.5 * s + t * t * ty;
            ctx.beginPath();
            ctx.moveTo(x - 0.17 * s, y + 0.04 * s);
            ctx.lineTo(x + 0.17 * s, y - 0.04 * s);
            ctx.stroke();
          }
        }
        for (let i = 0; i < 7; i++) {
          const ang = -Math.PI / 2 + (i - 3) * 0.5 + sway;
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(ang + (Math.abs(i - 3) > 1 ? Math.sign(i - 3) * 0.35 : 0));
          ctx.fillStyle = i % 2 ? '#2f9e44' : '#3fb34f';
          leafPath(2.6 * s, 0.55 * s);
          ctx.fill();
          if (fine) {
            ctx.strokeStyle = 'rgba(20, 80, 30, 0.6)';
            ctx.lineWidth = Math.max(1, 0.05 * s);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(2.5 * s, 0);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.fillStyle = '#7a4f2c';
        for (const [dx, dy] of [[-0.2, 0.25], [0.2, 0.3], [0, 0.15]]) {
          ctx.beginPath();
          ctx.arc(tx + dx * s, ty + dy * s, 0.2 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'tree': {
        ctx.fillStyle = '#6b4226';
        ctx.beginPath();
        ctx.moveTo(-0.35 * s, 0);
        ctx.lineTo(-0.22 * s, -2.8 * s);
        ctx.lineTo(0.22 * s, -2.8 * s);
        ctx.lineTo(0.35 * s, 0);
        ctx.fill();
        const blobs = [[0, -4.1, 1.8], [-1.3, -3.3, 1.3], [1.3, -3.3, 1.3], [0, -5.3, 1.2], [-0.8, -4.9, 1], [0.9, -4.8, 1]];
        ctx.fillStyle = '#23733a';
        for (const [dx, dy, r] of blobs) {
          ctx.beginPath();
          ctx.arc((dx + sway * 3) * s, dy * s, r * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#2f9e44';
        for (const [dx, dy, r] of blobs) {
          ctx.beginPath();
          ctx.arc((dx + sway * 3 - 0.2) * s, (dy - 0.25) * s, r * 0.78 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        if (fine) {
          ctx.fillStyle = 'rgba(190, 240, 120, 0.45)';
          for (const [dx, dy, r] of blobs.slice(0, 4)) {
            ctx.beginPath();
            ctx.arc((dx + sway * 3 - 0.45) * s, (dy - 0.5) * s, r * 0.35 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }
      case 'fern': {
        for (let i = 0; i < 6; i++) {
          const ang = -Math.PI / 2 + (i - 2.5) * 0.42 + sway;
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = i % 2 ? '#37a047' : '#4cbb55';
          if (fine) {
            // A frond: a curved rib with leaflets on both sides.
            ctx.strokeStyle = '#2b7a35';
            ctx.lineWidth = Math.max(1, 0.05 * s);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(1 * s, 0.15 * s, 2 * s, 0.4 * s);
            ctx.stroke();
            for (let k = 1; k <= 8; k++) {
              const t = k / 9;
              const x = t * 2 * s;
              const y = t * t * 0.4 * s;
              const len = (0.55 - t * 0.38) * s;
              for (const side of [-1, 1]) {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(side * 0.95 + 0.15);
                leafPath(len, len * 0.42);
                ctx.fill();
                ctx.restore();
              }
            }
          } else {
            leafPath(1.8 * s, 0.35 * s);
            ctx.fill();
          }
          ctx.restore();
        }
        break;
      }
      case 'flowers': {
        ctx.fillStyle = '#2f9e44';
        ctx.beginPath();
        ctx.ellipse(0, -0.5 * s, 1.2 * s, 0.7 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#40c057';
        ctx.beginPath();
        ctx.ellipse(-0.25 * s, -0.7 * s, 0.8 * s, 0.45 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        const colors = ['#e03131', '#ff6b9d', '#ffd43b', '#ff922b'];
        for (let i = 0; i < 3; i++) {
          const fx = (i - 1) * 0.6 * s;
          const fy = -0.75 * s - (i % 2) * 0.3 * s;
          const r = 0.24 * s;
          ctx.fillStyle = colors[(i + Math.floor(item.seed * 4)) % 4];
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(fx + Math.cos(a) * r * 0.6, fy + Math.sin(a) * r * 0.6, r * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(fx, fy, r * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      default: {
        const g = ctx.createLinearGradient(0, -1.2 * s, 0, 0);
        g.addColorStop(0, '#b8bfc4');
        g.addColorStop(1, '#6f7a80');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-1 * s, 0);
        ctx.quadraticCurveTo(-1.05 * s, -0.8 * s, -0.4 * s, -1.05 * s);
        ctx.quadraticCurveTo(0.3 * s, -1.25 * s, 0.85 * s, -0.7 * s);
        ctx.quadraticCurveTo(1.1 * s, -0.3 * s, 1 * s, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(110, 170, 70, 0.75)';
        ctx.beginPath();
        ctx.ellipse(-0.2 * s, -1.0 * s, 0.55 * s, 0.16 * s, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.ellipse(-0.45 * s, -0.75 * s, 0.25 * s, 0.12 * s, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawObstacle(cam, o) {
    const w = o.width * VIEW.roadHalf;
    const cx = curve(o.z) + o.x * VIEW.roadHalf;
    const near = project(o.z, cx, cam);
    if (near.d < 0.6) return;
    if (o.type === 'puddle') {
      const far = project(o.z + o.depth, cx, cam);
      const x = (near.x + far.x) / 2;
      const y = (near.y + far.y) / 2;
      const rx = w * near.s * 0.95;
      const ry = Math.max(2, (near.y - far.y) / 2);
      // Lumpy mud rim.
      ctx.fillStyle = '#6e4526';
      ctx.beginPath();
      ctx.ellipse(x, y, rx * 1.05, ry * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2 + o.z;
        ctx.fillStyle = k % 2 ? '#7d5130' : '#5f3b1f';
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * rx * 1.02, y + Math.sin(a) * ry * 1.05, rx * 0.1, ry * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Water that shows the sky.
      const water = ctx.createLinearGradient(0, y - ry, 0, y + ry);
      water.addColorStop(0, '#b9e4f7');
      water.addColorStop(0.55, '#7aa9bd');
      water.addColorStop(1, '#5b4a36');
      ctx.fillStyle = water;
      ctx.beginPath();
      ctx.ellipse(x, y, rx * 0.86, ry * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = Math.max(1, 0.05 * near.s);
      const ripple = (animT * 0.6 + o.z) % 1;
      ctx.beginPath();
      ctx.ellipse(x + rx * 0.15, y + ry * 0.1, rx * (0.15 + ripple * 0.35), ry * (0.12 + ripple * 0.3), 0, 0, Math.PI * 2);
      ctx.globalAlpha = 1 - ripple;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(x - rx * 0.35, y - ry * 0.3, rx * 0.25, ry * 0.12, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const s = near.s;
      const left = near.x - w * s;
      const right = near.x + w * s;
      const h = 0.85 * s;
      // Shadow on the path.
      ctx.fillStyle = 'rgba(80, 40, 10, 0.25)';
      ctx.beginPath();
      ctx.ellipse(near.x, near.y + 0.05 * s, (right - left) / 2 + 0.2 * s, 0.18 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      const posts = Math.max(2, Math.round(o.width * 3)) ;
      const rail = (yy, tilt) => {
        const y0 = near.y - h * yy;
        const g = ctx.createLinearGradient(0, y0 - 0.09 * s, 0, y0 + 0.09 * s);
        g.addColorStop(0, '#c98a52');
        g.addColorStop(1, '#8a5530');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(left - 0.15 * s, y0 - 0.09 * s + tilt);
        ctx.lineTo(right + 0.15 * s, y0 - 0.09 * s - tilt);
        ctx.lineTo(right + 0.15 * s, y0 + 0.09 * s - tilt);
        ctx.lineTo(left - 0.15 * s, y0 + 0.09 * s + tilt);
        ctx.fill();
        ctx.strokeStyle = '#5c3317';
        ctx.lineWidth = Math.max(1, 0.035 * s);
        ctx.stroke();
      };
      rail(0.4, 0.02 * s);
      for (let i = 0; i <= posts; i++) {
        const x = left + ((right - left) * i) / posts;
        post(x, near.y, 0.2 * s, h + 0.15 * s);
      }
      rail(0.78, -0.02 * s);
      // Nail heads where the top rail meets each post.
      ctx.fillStyle = '#3d2410';
      for (let i = 0; i <= posts; i++) {
        const x = left + ((right - left) * i) / posts;
        ctx.beginPath();
        ctx.arc(x, near.y - h * 0.78, Math.max(0.8, 0.03 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawEgg(cam, e) {
    const p = project(e.z, curve(e.z) + e.x * VIEW.roadHalf, cam);
    if (p.d < 0.6) return;
    const s = p.s;
    const bob = Math.sin(animT * 4 + e.z) * 0.12 * s;
    const y = p.y - 0.7 * s + bob;
    ctx.fillStyle = 'rgba(80, 50, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 0.35 * s, 0.08 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    const glow = ctx.createRadialGradient(p.x, y, 0.1 * s, p.x, y, 1.2 * s);
    glow.addColorStop(0, 'rgba(255, 240, 150, 0.9)');
    glow.addColorStop(1, 'rgba(255, 210, 70, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, y, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
    const shell = ctx.createRadialGradient(p.x - 0.12 * s, y - 0.18 * s, 0.05 * s, p.x, y, 0.55 * s);
    shell.addColorStop(0, '#ffffff');
    shell.addColorStop(1, '#a9d8f2');
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.moveTo(p.x, y - 0.5 * s);
    ctx.bezierCurveTo(p.x + 0.36 * s, y - 0.5 * s, p.x + 0.42 * s, y + 0.42 * s, p.x, y + 0.44 * s);
    ctx.bezierCurveTo(p.x - 0.42 * s, y + 0.42 * s, p.x - 0.36 * s, y - 0.5 * s, p.x, y - 0.5 * s);
    ctx.fill();
    ctx.fillStyle = '#3d8fd1';
    for (const [dx, dy, r] of [[-0.14, -0.2, 0.07], [0.13, -0.05, 0.08], [-0.06, 0.18, 0.06], [0.16, 0.24, 0.05], [-0.2, 0.05, 0.05], [0.02, -0.34, 0.04]]) {
      ctx.beginPath();
      ctx.arc(p.x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Twinkles around it.
    ctx.fillStyle = '#fff7c2';
    for (let k = 0; k < 3; k++) {
      const a = animT * 2 + k * 2.1 + e.z;
      const r = (0.12 + 0.06 * Math.sin(animT * 6 + k)) * s;
      const tx = p.x + Math.cos(a) * 0.7 * s;
      const ty = y + Math.sin(a) * 0.45 * s;
      ctx.beginPath();
      ctx.moveTo(tx, ty - r);
      ctx.lineTo(tx + r * 0.25, ty);
      ctx.lineTo(tx, ty + r);
      ctx.lineTo(tx - r * 0.25, ty);
      ctx.fill();
    }
  }

  /** The T-Rex from the supplied sprite sheets. Returns false if not loaded yet. */
  function drawTRexSprite(x, groundY, s) {
    const steer = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    const key = steer !== 0 ? 'diagonal' : 'rear';
    if (!sheetReady(key)) return false;
    const meta = TREX_SPRITES[key];
    const running = race.phase === 'racing' && race.speed > 0.5;
    const phase = animT * (5 + race.speed * 0.5);
    let anim = 'idle';
    let frame = Math.floor(animT * 4) % 4;
    if (race.stumble > 0) {
      anim = 'stumble';
      frame = Math.min(3, Math.floor((1 - race.stumble / CONFIG.stumbleSeconds) * 4));
    } else if (race.y > 0 || race.vy > 0) {
      anim = 'jump';
      frame = Math.max(0, Math.min(7, Math.floor(((CONFIG.jumpSpeed - race.vy) / (2 * CONFIG.jumpSpeed)) * 8)));
    } else if (race.boost > 0) {
      anim = 'boost';
      frame = Math.floor(phase) % 8;
    } else if (running) {
      anim = 'run';
      frame = Math.floor(phase) % 8;
    }
    const a = meta.anims[anim];
    const lift = race.y * s * 0.9;
    const drawH = 3.1 * s;
    const drawW = (drawH * meta.cellW) / meta.cellH;
    // Shadow on the ground, smaller while in the air.
    ctx.fillStyle = `rgba(60, 40, 20, ${0.3 - Math.min(0.18, race.y * 0.08)})`;
    ctx.beginPath();
    ctx.ellipse(x, groundY, (0.85 - Math.min(0.4, race.y * 0.2)) * s * (key === 'diagonal' ? 1.4 : 1), 0.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, groundY - lift);
    if (race.boost > 0) {
      const g = ctx.createRadialGradient(0, -1.4 * s, 0.2 * s, 0, -1.4 * s, 2.3 * s);
      g.addColorStop(0, 'rgba(255, 240, 140, 0.55)');
      g.addColorStop(1, 'rgba(255, 200, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -1.4 * s, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    if (steer < 0) ctx.scale(-1, 1);
    ctx.drawImage(SHEETS[key], frame * meta.cellW, a.row * meta.cellH, meta.cellW, meta.cellH, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
    drawSpeedTrail(x, groundY, s, key === 'diagonal' ? 1.5 : 0.95);
    return true;
  }

  /**
   * How fast the T-Rex is going, shown the same on both sides: dust from the
   * feet once it is running, wind streaks that grow with speed, and blue and
   * gold streaks during an egg boost.
   */
  function drawSpeedTrail(x, groundY, s, halfW) {
    if (race.phase !== 'racing') return;
    const f = race.speed / CONFIG.maxSpeed;
    const boosted = race.boost > 0;
    const lift = race.y * s * 0.9;
    if (race.y <= 0 && f > 0.25) {
      const n = Math.round(2 + Math.min(1.5, f) * 4);
      for (const side of [-1, 1]) {
        for (let i = 0; i < n; i++) {
          const t = (animT * (1.4 + f) + i / n + (side > 0 ? 0.5 / n : 0)) % 1;
          const r = (0.1 + t * 0.32) * s * Math.min(1, f + 0.2);
          ctx.fillStyle = `rgba(226, 194, 146, ${(1 - t) * 0.55})`;
          ctx.beginPath();
          ctx.arc(x + side * (0.3 + t * (0.8 + f * 0.5)) * s, groundY - 0.08 * s + t * 0.3 * s, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const strength = boosted ? 1.3 : Math.max(0, (f - 0.5) / 0.5);
    if (strength <= 0) return;
    const n = boosted ? 7 : Math.round(2 + strength * 4);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const t = (animT * 2.2 + i / n + (side > 0 ? 0.37 : 0)) % 1;
        const y0 = groundY - lift - (0.6 + ((i * 0.37) % 1) * 1.9) * s + t * 0.8 * s;
        const x0 = x + side * (halfW + t * 1.2) * s;
        const len = (0.45 + strength * 0.7) * s;
        const fade = 1 - t;
        ctx.strokeStyle = boosted
          ? i % 2 ? `rgba(120, 210, 255, ${fade})` : `rgba(255, 222, 90, ${fade})`
          : `rgba(255, 255, 255, ${fade * 0.75 * Math.min(1, strength)})`;
        ctx.lineWidth = Math.max(1.5, 0.09 * s * (1 - t * 0.5));
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + side * len, y0 + len * 0.45);
        ctx.stroke();
      }
    }
  }

  /** The T-Rex from just behind, looking along the path. */
  function drawTRex(x, groundY, s) {
    if (drawTRexSprite(x, groundY, s)) return;
    const running = race.phase === 'racing' && race.speed > 0.5;
    const phase = animT * (4 + race.speed * 0.45);
    const lift = race.y * s * 0.9;
    const bob = running && race.y <= 0 ? Math.abs(Math.sin(phase)) * 0.12 * s : 0;
    const y = groundY - lift - bob;
    const tilt = race.stumble > 0 ? Math.sin(race.stumble * 30) * 0.12 : (held.right - held.left) * 0.08;
    const green = '#3fb06a';
    const dark = '#23794a';
    const belly = '#a8e6a3';
    // Shadow on the ground.
    ctx.fillStyle = `rgba(60, 40, 20, ${0.28 - Math.min(0.18, race.y * 0.08)})`;
    ctx.beginPath();
    ctx.ellipse(x, groundY, (0.9 - Math.min(0.4, race.y * 0.2)) * s, 0.22 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    if (race.boost > 0) {
      const g = ctx.createRadialGradient(0, -1.2 * s, 0.2 * s, 0, -1.2 * s, 2.2 * s);
      g.addColorStop(0, 'rgba(255, 240, 120, 0.85)');
      g.addColorStop(1, 'rgba(255, 200, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -1.2 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = Math.max(2, 0.06 * s);
    ctx.strokeStyle = dark;
    // Legs, stepping in turn.
    for (const side of [-1, 1]) {
      const stepUp = running && race.y <= 0 ? Math.max(0, Math.sin(phase + (side > 0 ? Math.PI : 0))) * 0.25 * s : 0;
      ctx.fillStyle = green;
      ctx.beginPath();
      ctx.ellipse(side * 0.42 * s, -0.45 * s - stepUp, 0.26 * s, 0.45 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(side * 0.45 * s, -0.06 * s - stepUp, 0.26 * s, 0.13 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tail, swinging toward the camera.
    const sway = Math.sin(phase * 0.5) * 0.25 * s;
    ctx.fillStyle = green;
    ctx.beginPath();
    ctx.moveTo(-0.38 * s, -0.75 * s);
    ctx.quadraticCurveTo(-0.2 * s + sway, 0.1 * s, sway * 1.4, 0.55 * s);
    ctx.quadraticCurveTo(0.2 * s + sway, 0.1 * s, 0.38 * s, -0.75 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Body.
    ctx.fillStyle = green;
    ctx.beginPath();
    ctx.ellipse(0, -1.25 * s, 0.72 * s, 0.85 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little arms.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 0.66 * s, -1.45 * s);
      ctx.rotate(side * (0.5 + Math.sin(phase) * 0.2));
      ctx.fillStyle = green;
      ctx.beginPath();
      ctx.ellipse(side * 0.14 * s, 0.05 * s, 0.18 * s, 0.09 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Spikes down the back.
    ctx.fillStyle = '#ffd43b';
    for (let i = 0; i < 4; i++) {
      const sy = -1.95 * s + i * 0.33 * s;
      ctx.beginPath();
      ctx.moveTo(-0.11 * s, sy + 0.12 * s);
      ctx.lineTo(0, sy - 0.1 * s);
      ctx.lineTo(0.11 * s, sy + 0.12 * s);
      ctx.fill();
    }
    // Head, turned a little so one happy eye shows.
    ctx.fillStyle = green;
    ctx.beginPath();
    ctx.ellipse(0.12 * s, -2.25 * s, 0.55 * s, 0.45 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0.55 * s, -2.15 * s, 0.32 * s, 0.24 * s, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(0.62 * s, -2.03 * s, 0.2 * s, 0.09 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0.36 * s, -2.38 * s, 0.13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(0.39 * s, -2.38 * s, 0.07 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpeedLines() {
    const f = race.speed / CONFIG.maxSpeed;
    if (race.boost <= 0 && f < 0.6) return;
    ctx.strokeStyle = race.boost > 0 ? 'rgba(255, 230, 120, 0.8)' : `rgba(255, 255, 255, ${Math.min(0.5, (f - 0.6) * 1.4)})`;
    ctx.lineWidth = 3;
    const n = race.boost > 0 ? 18 : Math.round(4 + (f - 0.6) * 15);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + animT * 0.7;
      const r0 = Math.min(W, H) * (0.45 + ((animT * 3 + i * 0.37) % 1) * 0.2);
      const cx = W / 2;
      const cy = H * 0.55;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.7);
      ctx.lineTo(cx + Math.cos(a) * (r0 + 40), cy + Math.sin(a) * (r0 + 40) * 0.7);
      ctx.stroke();
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = viewCenter();
    const camZ = race.z - VIEW.camBehind;
    const playerX = curve(race.z) + race.x * VIEW.roadHalf * 0.85;
    const cam = {
      z: camZ,
      x: curve(camZ) * 0.4 + playerX * 0.6,
      cx,
      horizon: H * 0.38,
      focal: H * 0.95,
    };
    drawSky(cam);
    drawGround(cam);
    // Everything standing on the course, farthest first.
    const things = [];
    for (const it of scenery) {
      const d = it.z - cam.z;
      if (d > 0.8 && d < VIEW.drawDistance) things.push({ d, draw: () => drawPlant(project(it.z, curve(it.z) + it.side * VIEW.roadHalf * (1 + it.off), cam), it) });
    }
    for (const o of race.course.obstacles) {
      const d = o.z - cam.z;
      if (d > 0.6 && d < VIEW.drawDistance) things.push({ d, draw: () => drawObstacle(cam, o) });
    }
    for (const e of race.course.eggs) {
      const d = e.z - cam.z;
      if (!e.taken && d > 0.6 && d < VIEW.drawDistance) things.push({ d, draw: () => drawEgg(cam, e) });
    }
    for (const [z, text, color] of [[race.course.length, 'FINISH', '#ef476f'], [0, 'START', '#3a86ff']]) {
      const d = z - cam.z;
      if (d > 1 && d < VIEW.drawDistance) things.push({ d, draw: () => drawBanner(cam, z, text, color) });
    }
    const dino = project(race.z, playerX, cam);
    things.push({ d: dino.d, draw: () => drawTRex(dino.x, dino.y, dino.s * 0.72) });
    things.sort((a, b) => b.d - a.d);
    for (const t of things) t.draw();
    drawFoliage();
    drawSpeedLines();
    if (flashHit > 0) {
      ctx.fillStyle = `rgba(255, 120, 80, ${flashHit * 0.35})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ------------------------------------------------------------ loop

  function updateHud() {
    timerEl.textContent = formatTime(race.phase === 'finished' ? race.finishTime : race.time);
    bestEl.textContent = best ? `Best ${formatTime(best)}` : '';
    if (race.phase === 'countdown') {
      countEl.textContent = String(Math.max(1, Math.ceil(race.countdown)));
      countEl.classList.remove('hidden');
    } else if (race.time < 0.8 && race.phase === 'racing') {
      countEl.textContent = 'GO!';
      countEl.classList.remove('hidden');
    } else {
      countEl.classList.add('hidden');
    }
    const progress = Math.min(1, race.z / race.course.length);
    root.querySelector('.rc-progress-dino').style.left = `${progress * 100}%`;
  }

  function onEvents(events) {
    for (const ev of events) {
      if (ev.type === 'tick') sfx.click();
      else if (ev.type === 'go') sfx.pop();
      else if (ev.type === 'egg') sfx.chime();
      else if (ev.type === 'hit') {
        flashHit = 1;
        if (ev.obstacle === 'puddle') sfx.squelch();
        else sfx.boop();
      } else if (ev.type === 'finish') {
        sfx.fanfare();
        const isBest = !best || ev.time < best;
        if (isBest) {
          best = ev.time;
          writeBest(best);
        }
        finishEl.querySelector('.rc-final').textContent = formatTime(ev.time);
        finishEl.querySelector('.rc-final-best').textContent = isBest ? 'New best time!' : `Best ${formatTime(best)}`;
        finishEl.classList.remove('hidden');
      }
    }
  }

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0.016);
    lastT = t;
    animT += dt;
    flashHit = Math.max(0, flashHit - dt * 3);
    onEvents(step(race, dt, held));
    updateHud();
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', () => {
    if (running) resize();
  });

  return {
    show() {
      running = true;
      lastT = 0;
      resize();
      restart();
      requestAnimationFrame(frame);
    },
    hide() {
      running = false;
      held.left = false;
      held.right = false;
    },
    _debug: {
      get race() { return race; },
      get held() { return held; },
      config: CONFIG,
    },
  };
}

/** The menu tile: a jungle path to a volcano, with a T-Rex running along it. */
export function drawRaceTile(canvas) {
  const r = canvas.getBoundingClientRect();
  if (r.width < 2) return;
  const d = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(r.width * d);
  canvas.height = Math.round(r.height * d);
  const g = canvas.getContext('2d');
  g.setTransform(d, 0, 0, d, 0, 0);
  const w = r.width;
  const h = r.height;
  const hz = h * 0.42;
  const sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, '#7fd0ff');
  sky.addColorStop(1, '#e3f7ff');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, hz);
  g.fillStyle = '#8a6a9c';
  g.beginPath();
  g.moveTo(w * 0.55, hz);
  g.lineTo(w * 0.7, hz - h * 0.2);
  g.lineTo(w * 0.76, hz - h * 0.2);
  g.lineTo(w * 0.92, hz);
  g.fill();
  g.fillStyle = '#4caf50';
  g.fillRect(0, hz, w, h - hz);
  g.fillStyle = '#c9925a';
  g.beginPath();
  g.moveTo(w * 0.47, hz);
  g.lineTo(w * 0.53, hz);
  g.lineTo(w * 0.85, h);
  g.lineTo(w * 0.15, h);
  g.fill();
  for (const [x, y, s] of [[0.12, 0.62, 1], [0.88, 0.66, 1.1], [0.3, 0.5, 0.5], [0.72, 0.52, 0.55]]) {
    g.fillStyle = '#2b8a3e';
    g.beginPath();
    g.arc(w * x, h * y, h * 0.09 * s, 0, Math.PI * 2);
    g.arc(w * x - h * 0.07 * s, h * y + h * 0.05 * s, h * 0.07 * s, 0, Math.PI * 2);
    g.arc(w * x + h * 0.07 * s, h * y + h * 0.05 * s, h * 0.07 * s, 0, Math.PI * 2);
    g.fill();
  }
  // A glowing egg ahead.
  g.fillStyle = 'rgba(255, 235, 120, 0.7)';
  g.beginPath();
  g.arc(w * 0.56, h * 0.55, h * 0.05, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff8e6';
  g.beginPath();
  g.ellipse(w * 0.56, h * 0.55, h * 0.022, h * 0.03, 0, 0, Math.PI * 2);
  g.fill();
  // A side-on T-Rex mid-stride.
  const x = w * 0.42;
  const y = h * 0.86;
  const s = h * 0.075;
  g.fillStyle = '#3fb06a';
  g.strokeStyle = '#23794a';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x - 3.2 * s, y - 2.2 * s);
  g.quadraticCurveTo(x - 1.5 * s, y - 2.9 * s, x, y - 2.6 * s);
  g.lineTo(x, y - 1.6 * s);
  g.quadraticCurveTo(x - 1.5 * s, y - 1.7 * s, x - 3.2 * s, y - 2.2 * s);
  g.fill();
  g.stroke();
  g.beginPath();
  g.ellipse(x + 0.2 * s, y - 2.1 * s, 1.2 * s, 0.85 * s, -0.2, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  for (const [lx, a] of [[-0.3, 0.4], [0.5, -0.4]]) {
    g.save();
    g.translate(x + lx * s, y - 1.5 * s);
    g.rotate(a);
    g.beginPath();
    g.ellipse(0, 0.7 * s, 0.32 * s, 0.75 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  }
  g.beginPath();
  g.ellipse(x + 1.5 * s, y - 3.2 * s, 0.85 * s, 0.6 * s, 0.1, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(x + 1.7 * s, y - 3.4 * s, 0.2 * s, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#222';
  g.beginPath();
  g.arc(x + 1.75 * s, y - 3.4 * s, 0.1 * s, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#23794a';
  g.beginPath();
  g.arc(x + 1.9 * s, y - 3.05 * s, 0.35 * s, 0.2, 1.4);
  g.stroke();
  g.fillStyle = '#ffd43b';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(x - 1.6 * s + i * 0.6 * s, y - 2.65 * s + i * 0.05 * s);
    g.lineTo(x - 1.4 * s + i * 0.6 * s, y - 3.05 * s + i * 0.05 * s);
    g.lineTo(x - 1.2 * s + i * 0.6 * s, y - 2.65 * s + i * 0.05 * s);
    g.fill();
  }
}
