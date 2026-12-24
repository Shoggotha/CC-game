// Marshmallow's Snowy Beach Adventure: drag Marshmallow the baby lion around a
// snowy beach, hold Dig on the black X marks to find seven seashells, and fill
// the red striped basket. Then a secret statue rises from the snow and ten lion
// friends jump out to shout "Surprise!". Everything is drawn in code.

import { CONFIG, FRIEND_SPOTS, SHELLS, STATUE, createAdventure, moveTo, setDigging, shellHere, step } from './snow_model.js';
import { unlock, sfx } from './audio.js';
import { ICONS } from './icons.js';

// Marshmallow's winter clothes: purple, blue and white, with a little red.
const OUTFIT = {
  hat: '#7b4fd6',
  hatBand: '#ffffff',
  pom: '#ffffff',
  coat: '#3f6fd8',
  trim: '#ffffff',
  shirt: '#b69cff',
  pants: '#5a3db0',
  boots: '#f3f5ff',
  scarf: '#ffffff',
  scarfStripe: '#e03131',
};
const LION = { mane: '#e8913a', maneDark: '#c4691c', fur: '#ffcf7a', furDark: '#d99a3d', muzzle: '#fff3dc', nose: '#6b3a1f' };
const FRIEND_MANES = ['#e8913a', '#a8642a', '#f2c14e', '#8d5a2b', '#f4a259', '#d9822b', '#c0702c', '#f7d08a', '#b5532a', '#e5a93c'];
const FRIEND_FUR = ['#ffd58a', '#f5c27a', '#ffe0a3', '#e8b36a', '#ffd28f', '#f7c985', '#ffcf7a', '#fff0c8', '#eab676', '#ffdc9a'];
const FRIEND_SCARVES = ['#ef476f', '#4dabf7', '#ffd43b', '#20c997', '#b197fc', '#ff922b', '#74c0fc', '#f783ac', '#69db7c', '#ffa8a8'];

const TAU = Math.PI * 2;
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const easeBack = (t) => {
  const x = Math.min(1, Math.max(0, t));
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
  return `rgb(${ch((n >> 16) & 255)}, ${ch((n >> 8) & 255)}, ${ch(n & 255)})`;
}

// ------------------------------------------------------------------ shells

/** One of the seven shells, centered at (x, y), about `size` tall. */
export function drawShell(g, id, color, x, y, size, alpha = 1) {
  const s = size / 2;
  const edge = shade(color, -0.38);
  const light = shade(color, 0.45);
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.lineWidth = Math.max(1, s * 0.09);
  g.strokeStyle = edge;
  g.fillStyle = color;
  switch (id) {
    case 'scallop': {
      // A fan with ribs and two little ears at the hinge.
      g.beginPath();
      g.moveTo(0, s * 0.8);
      g.bezierCurveTo(-s * 1.25, s * 0.1, -s * 0.95, -s * 0.95, 0, -s * 0.95);
      g.bezierCurveTo(s * 0.95, -s * 0.95, s * 1.25, s * 0.1, 0, s * 0.8);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-s * 0.45, s * 0.62);
      g.lineTo(-s * 0.32, s * 0.95);
      g.lineTo(s * 0.32, s * 0.95);
      g.lineTo(s * 0.45, s * 0.62);
      g.fill();
      g.stroke();
      g.strokeStyle = edge;
      g.lineWidth = Math.max(1, s * 0.06);
      for (let i = -3; i <= 3; i++) {
        g.beginPath();
        g.moveTo(0, s * 0.75);
        g.quadraticCurveTo(i * s * 0.18, -s * 0.1, i * s * 0.27, -s * 0.85);
        g.stroke();
      }
      break;
    }
    case 'conch': {
      // A pointed spiral with a wide flared lip.
      g.beginPath();
      g.moveTo(-s * 0.15, -s * 1);
      g.quadraticCurveTo(s * 0.9, -s * 0.4, s * 0.75, s * 0.35);
      g.quadraticCurveTo(s * 0.55, s * 0.95, -s * 0.1, s * 0.9);
      g.quadraticCurveTo(-s * 0.9, s * 0.6, -s * 0.7, -s * 0.1);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = light;
      g.beginPath();
      g.ellipse(s * 0.1, s * 0.35, s * 0.35, s * 0.45, -0.3, 0, TAU);
      g.fill();
      g.lineWidth = Math.max(1, s * 0.06);
      for (const k of [0.25, 0.5, 0.72]) {
        g.beginPath();
        g.moveTo(-s * 0.6 + k * s * 0.3, -s * (1 - k * 1.3));
        g.lineTo(s * (0.2 + k * 0.6), -s * (0.9 - k * 1.3));
        g.stroke();
      }
      break;
    }
    case 'cockle': {
      // A round heart-shaped shell with straight ribs.
      g.beginPath();
      g.moveTo(0, -s * 0.75);
      g.bezierCurveTo(s * 1.1, -s * 1.1, s * 1.1, s * 0.35, 0, s * 0.95);
      g.bezierCurveTo(-s * 1.1, s * 0.35, -s * 1.1, -s * 1.1, 0, -s * 0.75);
      g.fill();
      g.stroke();
      g.lineWidth = Math.max(1, s * 0.07);
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(i * s * 0.28, -s * 0.72 + Math.abs(i) * s * 0.1);
        g.lineTo(i * s * 0.12, s * 0.85);
        g.stroke();
      }
      break;
    }
    case 'mussel': {
      // A long teardrop with growth rings.
      g.save();
      g.rotate(-0.5);
      g.beginPath();
      g.moveTo(0, -s * 1.05);
      g.bezierCurveTo(s * 0.75, -s * 0.6, s * 0.6, s * 0.95, 0, s * 1);
      g.bezierCurveTo(-s * 0.6, s * 0.95, -s * 0.45, -s * 0.6, 0, -s * 1.05);
      g.fill();
      g.stroke();
      g.lineWidth = Math.max(1, s * 0.06);
      for (const k of [0.35, 0.65]) {
        g.beginPath();
        g.ellipse(0, s * (1 - k) * 0.6, s * 0.52 * k, s * 0.85 * k, 0, Math.PI * 0.15, Math.PI * 0.85);
        g.stroke();
      }
      g.restore();
      break;
    }
    case 'cowrie': {
      // A shiny dome with a toothy slit and spots.
      g.beginPath();
      g.ellipse(0, 0, s * 0.72, s * 0.98, 0, 0, TAU);
      g.fill();
      g.stroke();
      g.fillStyle = light;
      for (const [dx, dy, r] of [[-0.3, -0.5, 0.13], [0.32, -0.3, 0.1], [-0.38, 0.25, 0.1], [0.36, 0.45, 0.12], [0.05, -0.75, 0.08]]) {
        g.beginPath();
        g.arc(dx * s, dy * s, r * s, 0, TAU);
        g.fill();
      }
      g.strokeStyle = edge;
      g.lineWidth = Math.max(1, s * 0.1);
      g.beginPath();
      g.moveTo(0, -s * 0.7);
      g.quadraticCurveTo(s * 0.1, 0, 0, s * 0.7);
      g.stroke();
      g.lineWidth = Math.max(1, s * 0.05);
      for (let i = -3; i <= 3; i++) {
        g.beginPath();
        g.moveTo(-s * 0.1, i * s * 0.18);
        g.lineTo(s * 0.15, i * s * 0.18);
        g.stroke();
      }
      break;
    }
    case 'nautilus': {
      // A round spiral with chambers.
      g.beginPath();
      g.arc(0, 0, s * 0.95, 0, TAU);
      g.fill();
      g.stroke();
      g.lineWidth = Math.max(1, s * 0.07);
      g.beginPath();
      for (let t = 0; t < 3.6 * Math.PI; t += 0.15) {
        const r = s * 0.9 * Math.exp(-t * 0.18);
        const px = Math.cos(t) * r;
        const py = Math.sin(t) * r;
        if (t === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
      for (let k = 0; k < 7; k++) {
        const t = k * 0.75;
        const r = s * 0.9 * Math.exp(-t * 0.18);
        g.beginPath();
        g.moveTo(Math.cos(t) * r, Math.sin(t) * r);
        g.lineTo(Math.cos(t) * r * 0.55, Math.sin(t) * r * 0.55);
        g.stroke();
      }
      break;
    }
    default: {
      // Auger: a long thin spiral cone with bands.
      g.save();
      g.rotate(0.35);
      g.beginPath();
      g.moveTo(0, -s * 1.1);
      g.lineTo(s * 0.42, s * 0.75);
      g.quadraticCurveTo(0, s * 1.1, -s * 0.42, s * 0.75);
      g.closePath();
      g.fill();
      g.stroke();
      g.lineWidth = Math.max(1, s * 0.07);
      for (let k = 1; k <= 5; k++) {
        const yy = -s * 1.1 + k * s * 0.34;
        const ww = (k / 5.6) * s * 0.42;
        g.beginPath();
        g.moveTo(-ww, yy);
        g.lineTo(ww, yy + s * 0.12);
        g.stroke();
      }
      g.restore();
    }
  }
  // A little shine.
  g.fillStyle = 'rgba(255, 255, 255, 0.55)';
  g.beginPath();
  g.ellipse(-s * 0.3, -s * 0.35, s * 0.18, s * 0.09, -0.6, 0, TAU);
  g.fill();
  g.restore();
}

// ------------------------------------------------------------------ lions

/**
 * A lion standing with feet at (x, y), `h` tall. Marshmallow wears his winter
 * outfit; the friends wear only a scarf.
 */
export function drawLion(g, x, y, h, o = {}) {
  const s = h / 10;
  const outfit = o.outfit !== false;
  const mane = o.mane || LION.mane;
  const fur = o.fur || LION.fur;
  const furDark = shade(fur, -0.22);
  const walkOn = o.walking > 0;
  const walk = o.walk || 0;
  const dig = o.digging ? o.dig || 0 : null;
  g.save();
  g.translate(x, y);
  g.scale(o.facing || 1, 1);
  const bob = walkOn ? Math.abs(Math.sin(walk)) * 0.35 * s : o.hop || 0;
  g.translate(0, -bob);
  if (dig !== null) {
    // Lean in toward the snow while digging.
    g.translate(0, s * 0.25);
    g.scale(1.04, 0.95);
  }
  g.lineJoin = 'round';
  g.lineCap = 'round';

  // Tail, with a tuft.
  const wag = Math.sin((o.time || 0) * 3) * 0.4 * s;
  g.strokeStyle = furDark;
  g.lineWidth = 0.42 * s;
  g.beginPath();
  g.moveTo(-1.2 * s, -2.7 * s);
  g.quadraticCurveTo(-3.2 * s, -2.3 * s + wag, -2.9 * s, -4.2 * s + wag);
  g.stroke();
  g.fillStyle = mane;
  g.beginPath();
  g.arc(-2.9 * s, -4.4 * s + wag, 0.55 * s, 0, TAU);
  g.fill();

  // Legs, stepping in turn.
  for (const side of [-1, 1]) {
    const lift = walkOn ? Math.max(0, Math.sin(walk + (side > 0 ? Math.PI : 0))) * 0.55 * s : 0;
    if (outfit) {
      g.fillStyle = OUTFIT.pants;
      g.beginPath();
      g.roundRect(side * 0.95 * s - 0.68 * s, -2.7 * s - lift, 1.36 * s, 2.3 * s, 0.5 * s);
      g.fill();
      g.fillStyle = OUTFIT.boots;
      g.strokeStyle = '#b9c3dc';
      g.lineWidth = Math.max(1, 0.12 * s);
      g.beginPath();
      g.ellipse(side * 1.0 * s, -0.42 * s - lift, 0.95 * s, 0.52 * s, 0, 0, TAU);
      g.fill();
      g.stroke();
    } else {
      g.fillStyle = fur;
      g.beginPath();
      g.roundRect(side * 0.9 * s - 0.6 * s, -2.6 * s - lift, 1.2 * s, 2.4 * s, 0.55 * s);
      g.fill();
      g.fillStyle = furDark;
      g.beginPath();
      g.ellipse(side * 0.9 * s, -0.3 * s - lift, 0.75 * s, 0.38 * s, 0, 0, TAU);
      g.fill();
    }
  }

  // Body: Marshmallow's coat over his snow shirt, or a friend's furry tummy.
  if (outfit) {
    g.fillStyle = OUTFIT.coat;
    g.beginPath();
    g.moveTo(-1.55 * s, -5.5 * s);
    g.lineTo(1.55 * s, -5.5 * s);
    g.quadraticCurveTo(2.25 * s, -3.6 * s, 2.0 * s, -2.1 * s);
    g.lineTo(-2.0 * s, -2.1 * s);
    g.quadraticCurveTo(-2.25 * s, -3.6 * s, -1.55 * s, -5.5 * s);
    g.fill();
    g.fillStyle = OUTFIT.shirt;
    g.beginPath();
    g.moveTo(-0.45 * s, -5.4 * s);
    g.lineTo(0.45 * s, -5.4 * s);
    g.lineTo(0.35 * s, -2.3 * s);
    g.lineTo(-0.35 * s, -2.3 * s);
    g.fill();
    g.strokeStyle = shade(OUTFIT.coat, -0.35);
    g.lineWidth = Math.max(1, 0.1 * s);
    for (const yy of [-4.6, -3.7, -2.9]) {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(0.75 * s, yy * s, 0.17 * s, 0, TAU);
      g.fill();
    }
    // Fluffy white trim along the hem.
    g.fillStyle = OUTFIT.trim;
    for (let i = 0; i <= 6; i++) {
      g.beginPath();
      g.arc((-2.0 + i * 0.667) * s, -2.15 * s, 0.42 * s, 0, TAU);
      g.fill();
    }
  } else {
    g.fillStyle = fur;
    g.beginPath();
    g.ellipse(0, -3.8 * s, 1.95 * s, 1.95 * s, 0, 0, TAU);
    g.fill();
    g.fillStyle = shade(fur, 0.45);
    g.beginPath();
    g.ellipse(0, -3.5 * s, 1.2 * s, 1.4 * s, 0, 0, TAU);
    g.fill();
  }

  // Arms: hanging, waving, or scooping snow in turn while digging.
  for (const side of [-1, 1]) {
    let ang;
    let len = 2.2 * s;
    if (dig !== null) {
      ang = Math.PI * 0.5 + side * 0.15 + Math.sin(dig * 9 + (side > 0 ? Math.PI : 0)) * 0.45;
      len = 2.5 * s;
    } else if (o.armsUp) {
      ang = -Math.PI * 0.5 + side * (0.55 + Math.sin((o.time || 0) * 10 + side) * 0.25);
    } else {
      ang = Math.PI * 0.5 + side * 0.45 + (walkOn ? Math.sin(walk + (side > 0 ? 0 : Math.PI)) * 0.3 : 0);
    }
    const sx = side * 1.55 * s;
    const sy = -4.9 * s;
    const hx = sx + Math.cos(ang) * len;
    const hy = sy + Math.sin(ang) * len;
    g.strokeStyle = outfit ? OUTFIT.coat : fur;
    g.lineWidth = 0.95 * s;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(hx, hy);
    g.stroke();
    if (outfit) {
      g.fillStyle = OUTFIT.trim;
      g.beginPath();
      g.arc(sx + Math.cos(ang) * len * 0.8, sy + Math.sin(ang) * len * 0.8, 0.5 * s, 0, TAU);
      g.fill();
    }
    g.fillStyle = fur;
    g.beginPath();
    g.arc(hx, hy, 0.55 * s, 0, TAU);
    g.fill();
  }

  // Head: mane, ears, face.
  const hx = 0.3 * s;
  const hy = -7.15 * s;
  g.fillStyle = mane;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    g.beginPath();
    g.arc(hx + Math.cos(a) * 2.25 * s, hy + Math.sin(a) * 2.25 * s, 0.85 * s, 0, TAU);
    g.fill();
  }
  g.beginPath();
  g.arc(hx, hy, 2.35 * s, 0, TAU);
  g.fill();
  g.fillStyle = shade(mane, -0.15);
  g.beginPath();
  g.arc(hx, hy + 0.15 * s, 2.0 * s, 0, TAU);
  g.fill();
  for (const side of [-1, 1]) {
    const ex = hx + side * (outfit ? 2.15 : 1.55) * s;
    const ey = hy - (outfit ? 1.0 : 1.65) * s;
    g.fillStyle = fur;
    g.beginPath();
    g.arc(ex, ey, 0.62 * s, 0, TAU);
    g.fill();
    g.fillStyle = '#ffb3c6';
    g.beginPath();
    g.arc(ex, ey, 0.32 * s, 0, TAU);
    g.fill();
  }
  g.fillStyle = fur;
  g.beginPath();
  g.arc(hx, hy, 1.85 * s, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255, 120, 150, 0.35)';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.arc(hx + side * 1.15 * s, hy + 0.45 * s, 0.38 * s, 0, TAU);
    g.fill();
  }
  g.fillStyle = LION.muzzle;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(hx + side * 0.45 * s, hy + 0.7 * s, 0.62 * s, 0.48 * s, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = LION.nose;
  g.beginPath();
  g.moveTo(hx - 0.35 * s, hy + 0.2 * s);
  g.lineTo(hx + 0.35 * s, hy + 0.2 * s);
  g.quadraticCurveTo(hx, hy + 0.75 * s, hx - 0.35 * s, hy + 0.2 * s);
  g.fill();
  g.strokeStyle = LION.nose;
  g.lineWidth = Math.max(1, 0.12 * s);
  g.beginPath();
  if (o.shout) {
    g.fillStyle = '#8c2f39';
    g.ellipse(hx, hy + 1.25 * s, 0.45 * s, 0.4 * s, 0, 0, TAU);
    g.fill();
  } else {
    g.arc(hx - 0.3 * s, hy + 1.0 * s, 0.3 * s, 0.2, Math.PI - 0.2);
    g.moveTo(hx + 0.6 * s, hy + 1.0 * s);
    g.arc(hx + 0.3 * s, hy + 1.0 * s, 0.3 * s, 0.2, Math.PI - 0.2);
    g.stroke();
  }
  const blink = Math.sin((o.time || 0) * 0.9 + (o.seed || 0)) > 0.985 ? 0.15 : 1;
  for (const side of [-1, 1]) {
    g.fillStyle = '#2b1b10';
    g.beginPath();
    g.ellipse(hx + side * 0.72 * s, hy - 0.35 * s, 0.26 * s, 0.32 * s * blink, 0, 0, TAU);
    g.fill();
    if (blink === 1) {
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(hx + side * 0.72 * s + 0.08 * s, hy - 0.45 * s, 0.09 * s, 0, TAU);
      g.fill();
    }
  }

  if (outfit) {
    // Purple hat with a white band and pom-pom.
    g.fillStyle = OUTFIT.hat;
    g.beginPath();
    g.ellipse(hx, hy - 0.95 * s, 2.05 * s, 2.0 * s, 0, Math.PI, TAU);
    g.fill();
    g.fillStyle = shade(OUTFIT.hat, 0.2);
    g.beginPath();
    g.ellipse(hx - 0.6 * s, hy - 2.1 * s, 0.6 * s, 0.35 * s, -0.4, 0, TAU);
    g.fill();
    g.fillStyle = OUTFIT.hatBand;
    g.beginPath();
    g.roundRect(hx - 2.2 * s, hy - 1.35 * s, 4.4 * s, 0.75 * s, 0.35 * s);
    g.fill();
    g.fillStyle = OUTFIT.pom;
    g.beginPath();
    g.arc(hx + 0.2 * s, hy - 3.05 * s, 0.72 * s, 0, TAU);
    g.fill();
  }

  // Scarf: white with red stripes for Marshmallow, one color for a friend.
  const scarf = o.scarf || OUTFIT.scarf;
  const flutter = walkOn ? Math.sin(walk * 0.5) * 0.4 * s : Math.sin((o.time || 0) * 2) * 0.15 * s;
  g.fillStyle = scarf;
  g.beginPath();
  g.roundRect(-1.85 * s, -5.85 * s, 3.7 * s, 0.95 * s, 0.45 * s);
  g.fill();
  g.beginPath();
  g.moveTo(-1.2 * s, -5.2 * s);
  g.lineTo(-0.35 * s, -5.2 * s);
  g.lineTo(-0.55 * s - flutter, -3.3 * s);
  g.lineTo(-1.35 * s - flutter, -3.4 * s);
  g.fill();
  if (!o.scarf) {
    g.fillStyle = OUTFIT.scarfStripe;
    for (const xx of [-1.3, -0.3, 0.7]) {
      g.fillRect(xx * s, -5.85 * s, 0.35 * s, 0.95 * s);
    }
    g.fillRect(-1.25 * s - flutter * 0.6, -4.2 * s, 0.85 * s, 0.3 * s);
    g.fillRect(-1.32 * s - flutter * 0.9, -3.75 * s, 0.85 * s, 0.25 * s);
  }
  g.restore();
}

// ------------------------------------------------------------------ statue

/**
 * The secret statue: a lion in pajamas and a nightcap eating a banana, on a
 * stone base. `rise` runs 0 (still under the snow) to 1 (standing up).
 */
function drawStatue(g, x, y, h, rise, time) {
  const s = h / 10;
  const gold = '#e2b33c';
  const goldDark = '#a87a1c';
  const goldLight = '#ffe08a';
  g.save();
  // Only what has risen above the snow shows.
  g.beginPath();
  g.rect(x - 6 * s, y - 12 * s, 12 * s, 12 * s);
  g.clip();
  g.translate(x, y + (1 - ease(rise)) * h * 1.05);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // Stone base with snow on top.
  g.fillStyle = '#aab4bf';
  g.beginPath();
  g.roundRect(-3.2 * s, -2.2 * s, 6.4 * s, 2.2 * s, 0.4 * s);
  g.fill();
  g.fillStyle = '#c9d1d9';
  g.fillRect(-3.2 * s, -2.2 * s, 6.4 * s, 0.6 * s);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(0, -2.2 * s, 3.4 * s, 0.45 * s, 0, 0, TAU);
  g.fill();
  // A banana peel on the base.
  g.fillStyle = '#ffe066';
  g.strokeStyle = '#a07a00';
  g.lineWidth = Math.max(1, 0.1 * s);
  g.beginPath();
  g.moveTo(1.9 * s, -2.4 * s);
  g.quadraticCurveTo(2.7 * s, -2.9 * s, 2.9 * s, -2.3 * s);
  g.quadraticCurveTo(2.3 * s, -2.5 * s, 1.9 * s, -2.4 * s);
  g.fill();
  g.stroke();

  const stroke = () => {
    g.strokeStyle = goldDark;
    g.lineWidth = Math.max(1, 0.12 * s);
    g.stroke();
  };
  // Sitting legs in pajama bottoms, feet forward.
  for (const side of [-1, 1]) {
    g.fillStyle = gold;
    g.beginPath();
    g.ellipse(side * 1.0 * s, -2.9 * s, 0.95 * s, 0.75 * s, 0, 0, TAU);
    g.fill();
    stroke();
    g.fillStyle = goldLight;
    g.beginPath();
    g.ellipse(side * 1.15 * s, -2.5 * s, 0.55 * s, 0.35 * s, 0, 0, TAU);
    g.fill();
  }
  // Pajama top with stripes and buttons.
  g.save();
  g.beginPath();
  g.moveTo(-1.6 * s, -6.4 * s);
  g.lineTo(1.6 * s, -6.4 * s);
  g.quadraticCurveTo(2.3 * s, -4.5 * s, 1.9 * s, -3.0 * s);
  g.lineTo(-1.9 * s, -3.0 * s);
  g.quadraticCurveTo(-2.3 * s, -4.5 * s, -1.6 * s, -6.4 * s);
  g.fillStyle = gold;
  g.fill();
  stroke();
  g.clip();
  g.fillStyle = goldLight;
  for (let i = -3; i <= 3; i++) g.fillRect((i * 0.7 - 0.15) * s, -6.6 * s, 0.32 * s, 3.8 * s);
  g.restore();
  g.fillStyle = goldDark;
  for (const yy of [-5.6, -4.8, -4.0]) {
    g.beginPath();
    g.arc(0, yy * s, 0.16 * s, 0, TAU);
    g.fill();
  }
  // Pajama collar.
  g.fillStyle = goldLight;
  g.beginPath();
  g.moveTo(-1.2 * s, -6.4 * s);
  g.lineTo(0, -5.7 * s);
  g.lineTo(1.2 * s, -6.4 * s);
  g.fill();
  // A bunch of bananas in the lap.
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(-0.9 * s + i * 0.35 * s, -3.4 * s);
    g.rotate(-0.5 + i * 0.3);
    g.fillStyle = '#ffe066';
    g.strokeStyle = '#a07a00';
    g.lineWidth = Math.max(1, 0.1 * s);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(0.9 * s, 0.6 * s, 1.7 * s, 0);
    g.quadraticCurveTo(0.9 * s, 0.25 * s, 0, 0);
    g.fill();
    g.stroke();
    g.restore();
  }
  // Head with a mane.
  const hy = -7.9 * s;
  g.fillStyle = goldDark;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    g.beginPath();
    g.arc(Math.cos(a) * 1.9 * s, hy + Math.sin(a) * 1.9 * s, 0.75 * s, 0, TAU);
    g.fill();
  }
  g.fillStyle = gold;
  g.beginPath();
  g.arc(0, hy, 1.7 * s, 0, TAU);
  g.fill();
  stroke();
  g.fillStyle = goldLight;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(side * 0.4 * s, hy + 0.65 * s, 0.55 * s, 0.42 * s, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = goldDark;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.arc(side * 0.65 * s, hy - 0.35 * s, 0.2 * s, 0, TAU);
    g.fill();
  }
  g.beginPath();
  g.arc(0, hy + 0.2 * s, 0.25 * s, 0, TAU);
  g.fill();
  // Nightcap, drooping to one side with a pom-pom.
  g.fillStyle = gold;
  g.beginPath();
  g.moveTo(-1.6 * s, hy - 1.0 * s);
  g.quadraticCurveTo(0, hy - 2.6 * s, 1.6 * s, hy - 1.0 * s);
  g.quadraticCurveTo(2.6 * s, hy - 2.2 * s, 2.9 * s, hy - 0.6 * s);
  g.quadraticCurveTo(1.6 * s, hy - 1.6 * s, 1.0 * s, hy - 0.9 * s);
  g.closePath();
  g.fill();
  stroke();
  g.fillStyle = goldLight;
  g.beginPath();
  g.arc(2.95 * s, hy - 0.45 * s, 0.45 * s, 0, TAU);
  g.fill();
  // An arm bringing a peeled banana to the mouth.
  g.strokeStyle = gold;
  g.lineWidth = 0.85 * s;
  g.beginPath();
  g.moveTo(1.5 * s, -5.8 * s);
  g.quadraticCurveTo(2.2 * s, -6.6 * s, 1.0 * s, -7.2 * s);
  g.stroke();
  g.save();
  g.translate(0.85 * s, -7.3 * s);
  g.rotate(-1.1);
  g.fillStyle = '#ffe066';
  g.strokeStyle = '#a07a00';
  g.lineWidth = Math.max(1, 0.1 * s);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(0.6 * s, -0.8 * s, 1.5 * s, -0.7 * s);
  g.quadraticCurveTo(0.8 * s, -0.35 * s, 0, 0);
  g.fill();
  g.stroke();
  g.fillStyle = '#fff6d0';
  g.beginPath();
  g.ellipse(1.5 * s, -0.75 * s, 0.25 * s, 0.18 * s, 0.3, 0, TAU);
  g.fill();
  g.restore();
  g.fillStyle = gold;
  g.beginPath();
  g.arc(1.0 * s, -7.2 * s, 0.5 * s, 0, TAU);
  g.fill();
  // Glints.
  g.fillStyle = 'rgba(255, 255, 255, 0.8)';
  for (let i = 0; i < 3; i++) {
    const a = time * 2 + i * 2.1;
    const gx = Math.cos(a) * 2.2 * s;
    const gy = -5 * s + Math.sin(a * 1.3) * 2.5 * s;
    const r = (0.25 + 0.15 * Math.sin(time * 6 + i)) * s;
    g.beginPath();
    g.moveTo(gx, gy - r);
    g.lineTo(gx + r * 0.3, gy);
    g.lineTo(gx, gy + r);
    g.lineTo(gx - r * 0.3, gy);
    g.fill();
  }
  g.restore();
}

// ------------------------------------------------------------------ game

export function createSnowGame(root, { onHome }) {
  const canvas = root.querySelector('.sn-canvas');
  const ctx = canvas.getContext('2d');
  const againEl = root.querySelector('.sn-again');
  const controls = root.querySelector('.sn-controls');

  let a = createAdventure(CONFIG);
  let W = 0;
  let H = 0;
  let dpr = 1;
  let running = false;
  let lastT = 0;
  let time = 0;
  let bg = null; // the beach that does not move, drawn once per size
  let drag = null;
  let hinted = false;
  let flakes = [];
  let chunks = [];
  let flying = [];
  let landed = [];
  let foundAt = {};
  let friendPop = [];
  let shoutT = -1;
  let confetti = [];
  let lastPrintCount = 0;

  // ------------------------------------------------------------ buttons

  function button(cls, html, label, onTap) {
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

  root.querySelector('.sn-home').append(
    button('home', ICONS.home, 'Back to the games menu', () => {
      sfx.click();
      onHome();
    }),
  );

  // Dig: hold to keep digging, let go to stop. Each finger is tracked, so a
  // second finger can keep dragging Marshmallow.
  const digBtn = document.createElement('button');
  digBtn.className = 'btn sn-dig';
  digBtn.innerHTML = ICONS.shovel;
  digBtn.setAttribute('aria-label', 'Dig');
  const digFingers = new Set();
  digBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlock();
    digFingers.add(e.pointerId);
    try {
      digBtn.setPointerCapture(e.pointerId);
    } catch {
      // Capture is a nicety.
    }
    digBtn.classList.add('pressed');
    setDigging(a, true);
  });
  const digLift = (e) => {
    if (!digFingers.delete(e.pointerId)) return;
    if (digFingers.size === 0) {
      digBtn.classList.remove('pressed');
      setDigging(a, false);
    }
  };
  digBtn.addEventListener('pointerup', digLift);
  digBtn.addEventListener('pointercancel', digLift);
  digBtn.addEventListener('lostpointercapture', digLift);
  // Without pointer capture, a finger sliding off the button also lets go.
  digBtn.addEventListener('pointerleave', digLift);
  controls.append(digBtn);

  // Leaving the app or tab lets go of Dig and of Marshmallow.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    drag = null;
    digFingers.clear();
    digBtn.classList.remove('pressed');
    setDigging(a, false);
  });

  againEl.append(
    button('sn-again-btn', `${ICONS.restart}<span>Play Again</span>`, 'Play again', () => {
      sfx.pop();
      restart();
    }),
  );

  // Keyboard, for grown-ups testing on a computer.
  window.addEventListener('keydown', (e) => {
    if (!running || e.repeat) return;
    if (e.key === ' ') setDigging(a, true);
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') setDigging(a, false);
  });

  function restart() {
    a = createAdventure(CONFIG);
    flying = [];
    landed = [];
    foundAt = {};
    chunks = [];
    friendPop = [];
    confetti = [];
    shoutT = -1;
    lastPrintCount = 0;
    drag = null;
    digFingers.clear();
    digBtn.classList.remove('pressed');
    againEl.classList.add('hidden');
  }

  // ------------------------------------------------------------ layout

  /** Where the beach sits on screen. */
  function beach() {
    const shore = H * 0.36;
    return { L: W * 0.06, R: W * 0.8, T: shore + H * 0.07, B: H * 0.93, shore };
  }
  const toScreen = (x, y) => {
    const b = beach();
    return { x: b.L + x * (b.R - b.L), y: b.T + y * (b.B - b.T) };
  };
  const toBeach = (sx, sy) => {
    const b = beach();
    return { x: (sx - b.L) / (b.R - b.L), y: (sy - b.T) / (b.B - b.T) };
  };
  /** Things nearer the front of the screen draw a little bigger. */
  const depth = (y) => 0.8 + 0.3 * y;
  const lionH = (y) => Math.min(W, H) * 0.2 * depth(y);

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    bg = drawBackground();
    flakes = [];
    const n = Math.round((W * H) / 6500);
    for (let i = 0; i < n; i++) flakes.push(newFlake(true));
  }

  function newFlake(anywhere) {
    const r = 1.2 + Math.random() * 3.2;
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10, r, vy: 18 + r * 12, sway: Math.random() * TAU };
  }

  // ------------------------------------------------------------ drawing

  /** The sky, sea, shore and snowy beach, drawn once to an offscreen canvas. */
  function drawBackground() {
    const c = document.createElement('canvas');
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const b = beach();
    const seaTop = H * 0.2;
    const sky = g.createLinearGradient(0, 0, 0, seaTop);
    sky.addColorStop(0, '#b9d8ef');
    sky.addColorStop(1, '#eaf4fb');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, seaTop + 1);
    // Soft snow clouds.
    g.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const [cx, cy, r] of [[0.12, 0.07, 0.05], [0.18, 0.06, 0.04], [0.45, 0.1, 0.045], [0.52, 0.08, 0.035], [0.66, 0.05, 0.04]]) {
      g.beginPath();
      g.arc(W * cx, H * cy, Math.min(W, H) * r, 0, TAU);
      g.arc(W * cx + Math.min(W, H) * r, H * cy + Math.min(W, H) * r * 0.3, Math.min(W, H) * r * 0.8, 0, TAU);
      g.fill();
    }
    const sea = g.createLinearGradient(0, seaTop, 0, b.shore);
    sea.addColorStop(0, '#2f7fbf');
    sea.addColorStop(1, '#5fb8e3');
    g.fillStyle = sea;
    g.fillRect(0, seaTop, W, b.shore - seaTop + 2);
    // Wet sand at the water's edge.
    g.fillStyle = '#cdb99a';
    g.fillRect(0, b.shore, W, H * 0.03);
    // Snow over the beach, with a scalloped edge.
    const snow = g.createLinearGradient(0, b.shore, 0, H);
    snow.addColorStop(0, '#f4f8fc');
    snow.addColorStop(1, '#ffffff');
    g.fillStyle = snow;
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(0, b.shore + H * 0.03);
    for (let x = 0; x <= W + 30; x += 30) g.quadraticCurveTo(x + 15, b.shore + H * 0.012, x + 30, b.shore + H * 0.03);
    g.lineTo(W, H);
    g.fill();
    // Gentle drifts.
    for (const [dx, dy, rx, ry] of [[0.2, 0.5, 0.16, 0.03], [0.7, 0.62, 0.2, 0.035], [0.35, 0.85, 0.22, 0.03], [0.9, 0.86, 0.14, 0.025], [0.55, 0.45, 0.12, 0.02]]) {
      g.fillStyle = 'rgba(160, 190, 225, 0.18)';
      g.beginPath();
      g.ellipse(W * dx, H * dy + H * 0.012, W * rx, H * ry, 0, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.9)';
      g.beginPath();
      g.ellipse(W * dx, H * dy, W * rx * 0.95, H * ry * 0.8, 0, 0, TAU);
      g.fill();
    }
    // Snow-capped rocks and beach grass poking up near the water.
    for (const [rx, ry, rr] of [[0.03, 0.42, 0.035], [0.86, 0.4, 0.03], [0.95, 0.72, 0.04]]) {
      const x = W * rx;
      const y = H * ry;
      const r = Math.min(W, H) * rr;
      g.fillStyle = '#8f9aa6';
      g.beginPath();
      g.ellipse(x, y, r * 1.3, r, 0, Math.PI, TAU);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(x - r * 0.1, y - r * 0.75, r * 0.95, r * 0.35, 0, 0, TAU);
      g.fill();
    }
    g.strokeStyle = '#9bb36b';
    g.lineWidth = 2;
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const x = W * (0.08 + i * 0.1) + (i % 3) * 9;
      const y = b.shore + H * 0.055;
      for (let k = -1; k <= 1; k++) {
        g.beginPath();
        g.moveTo(x + k * 4, y);
        g.quadraticCurveTo(x + k * 7, y - 12, x + k * 11, y - 20 + Math.abs(k) * 5);
        g.stroke();
      }
    }
    return c;
  }

  function drawWaves() {
    const b = beach();
    const seaTop = H * 0.2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row++) {
      const y = seaTop + (b.shore - seaTop) * (0.2 + row * 0.2);
      ctx.beginPath();
      for (let x = -40; x <= W + 40; x += 40) {
        const xx = x + ((time * (12 + row * 4)) % 40);
        ctx.moveTo(xx, y);
        ctx.quadraticCurveTo(xx + 10, y - 4, xx + 20, y);
      }
      ctx.stroke();
    }
    // Foam washing up and back.
    const foamY = b.shore - 2 + Math.sin(time * 1.2) * 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, foamY + 6);
    for (let x = 0; x <= W + 24; x += 24) ctx.quadraticCurveTo(x + 12, foamY - 5 + Math.sin(time * 2 + x * 0.05) * 2, x + 24, foamY + 2);
    ctx.lineTo(W, foamY + 8);
    ctx.lineTo(0, foamY + 8);
    ctx.fill();
  }

  function drawPrint(p) {
    const q = toScreen(p.x, p.y);
    const k = depth(p.y) * Math.min(W, H) * 0.0105;
    const fade = Math.min(1, (CONFIG.printSeconds - p.age) / 6);
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.rotate(p.ang + Math.PI / 2);
    ctx.globalAlpha = 0.55 * fade;
    ctx.fillStyle = '#8ea6c4';
    ctx.beginPath();
    ctx.ellipse(0, k * 0.4, k * 1.0, k * 0.85, 0, 0, TAU);
    ctx.fill();
    for (const [dx, dy] of [[-0.95, -0.7], [-0.32, -1.25], [0.32, -1.25], [0.95, -0.7]]) {
      ctx.beginPath();
      ctx.arc(dx * k, dy * k, k * 0.36, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHole(x, y, size, alpha = 1) {
    const q = toScreen(x, y);
    const k = depth(y) * Math.min(W, H) * 0.06 * size;
    if (k < 0.5) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Snow thrown up around the hole.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(q.x, q.y - k * 0.1, k * 1.45, k * 0.62, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(150, 175, 210, 0.35)';
    ctx.beginPath();
    ctx.ellipse(q.x, q.y + k * 0.12, k * 1.45, k * 0.5, 0, 0, Math.PI);
    ctx.fill();
    const hole = ctx.createRadialGradient(q.x, q.y + k * 0.15, k * 0.1, q.x, q.y, k);
    hole.addColorStop(0, '#6f86a8');
    hole.addColorStop(1, '#b8c8df');
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.ellipse(q.x, q.y, k, k * 0.42, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawX(s, here) {
    const q = toScreen(s.x, s.y);
    const k = depth(s.y) * Math.min(W, H) * 0.03;
    if (here) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      ctx.fillStyle = `rgba(255, 212, 59, ${0.25 + pulse * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, k * 2.2, k * 1.1, 0, 0, TAU);
      ctx.fill();
    }
    ctx.save();
    ctx.globalAlpha = 1 - s.progress * 0.5;
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineCap = 'round';
    ctx.lineWidth = k * 0.42;
    ctx.beginPath();
    ctx.moveTo(q.x - k, q.y - k * 0.5);
    ctx.lineTo(q.x + k, q.y + k * 0.5);
    ctx.moveTo(q.x + k, q.y - k * 0.5);
    ctx.lineTo(q.x - k, q.y + k * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  const friendSpot = (i) => FRIEND_SPOTS[i];

  function basketLayout() {
    const size = Math.min(W, H) * 0.22;
    const pad = Math.max(12, Math.min(W, H) * 0.02);
    const cx = W - pad - size * 0.62;
    const top = pad + size * 0.12;
    const slot = Math.min(size * 0.26, (W * 0.4) / 7);
    const rowLeft = Math.min(cx - (slot * 7) / 2, W - pad - slot * 7);
    return { cx, top, size, slot, rowY: top + size * 0.95, rowX: rowLeft + slot / 2 };
  }

  function drawBasket() {
    const { cx, top, size, slot, rowY, rowX } = basketLayout();
    const w = size;
    const hgt = size * 0.55;
    const y = top + size * 0.25;
    // Handle.
    ctx.strokeStyle = '#b02525';
    ctx.lineWidth = size * 0.07;
    ctx.beginPath();
    ctx.ellipse(cx, y, w * 0.4, size * 0.32, 0, Math.PI, TAU);
    ctx.stroke();
    // Shells inside peek over the rim.
    landed.forEach((id, i) => {
      const sh = SHELLS.find((s) => s.id === id);
      const ix = cx + ((i % 4) - 1.5) * w * 0.2 + (i >= 4 ? w * 0.1 : 0);
      const iy = y - size * 0.02 - (i >= 4 ? size * 0.1 : 0);
      drawShell(ctx, id, sh.color, ix, iy, size * 0.22);
    });
    // Red and white striped body.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.5, y);
    ctx.lineTo(cx + w * 0.5, y);
    ctx.lineTo(cx + w * 0.38, y + hgt);
    ctx.quadraticCurveTo(cx, y + hgt * 1.12, cx - w * 0.38, y + hgt);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#e03131';
    for (let i = -6; i <= 6; i += 2) {
      ctx.beginPath();
      ctx.moveTo(cx + i * w * 0.08, y);
      ctx.lineTo(cx + (i + 1) * w * 0.08, y);
      ctx.lineTo(cx + (i + 1) * w * 0.065, y + hgt * 1.2);
      ctx.lineTo(cx + i * w * 0.065, y + hgt * 1.2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#c92a2a';
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.53, y - size * 0.04, w * 1.06, size * 0.09, size * 0.04);
    ctx.fill();
    // One spot for each shell, filling in as they are found.
    for (let i = 0; i < SHELLS.length; i++) {
      const sh = SHELLS[i];
      const x = rowX + i * slot;
      const got = landed.includes(sh.id);
      ctx.fillStyle = got ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(x, rowY, slot * 0.46, 0, TAU);
      ctx.fill();
      if (got) {
        drawShell(ctx, sh.id, sh.color, x, rowY, slot * 0.7);
      } else {
        ctx.save();
        ctx.globalAlpha = 0.28;
        drawShell(ctx, sh.id, '#9aa8b8', x, rowY, slot * 0.62);
        ctx.restore();
        ctx.strokeStyle = 'rgba(120, 140, 170, 0.6)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, rowY, slot * 0.44, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  function slotPos(id) {
    const { slot, rowY, rowX } = basketLayout();
    const i = SHELLS.findIndex((s) => s.id === id);
    return { x: rowX + i * slot, y: rowY };
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(bg, 0, 0, W, H);
    drawWaves();
    for (const p of a.prints) drawPrint(p);
    for (const hole of a.holes) drawHole(hole.x, hole.y, hole.size, Math.min(1, (CONFIG.holeSeconds - hole.age) / 4));
    const here = a.phase === 'play' ? shellHere(a) : null;
    for (const s of a.shells) {
      if (s.found) {
        const since = time - (foundAt[s.id] ?? time);
        if (since < 4) drawHole(s.x, s.y, 1, 1 - since / 4);
        continue;
      }
      if (s.progress > 0) {
        drawHole(s.x, s.y, 0.4 + s.progress * 0.6);
        if (s.progress > 0.45) {
          const q = toScreen(s.x, s.y);
          drawShell(ctx, s.id, s.color, q.x, q.y - 4, Math.min(W, H) * 0.05 * depth(s.y), (s.progress - 0.45) / 0.55);
        }
      }
      drawX(s, s === here);
    }

    // The statue's hiding place glitters while it rises.
    const things = [];
    const st = toScreen(STATUE.x, STATUE.y);
    const statueH = Math.min(W, H) * 0.32 * depth(STATUE.y);
    if (a.phase !== 'play') {
      const rise = a.phase === 'reveal' ? Math.max(0, (a.phaseT - 0.6) / (CONFIG.revealSeconds - 0.6)) : 1;
      if (a.phase === 'reveal') {
        const shake = a.phaseT < 0.9 ? Math.sin(time * 50) * 3 : 0;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(st.x + shake, st.y, statueH * 0.45, statueH * 0.12, 0, 0, TAU);
        ctx.fill();
        for (let i = 0; i < 10; i++) {
          const ang = time * 3 + i * 0.63;
          const r = statueH * (0.2 + 0.25 * ((time * 1.7 + i * 0.37) % 1));
          sparkle(st.x + Math.cos(ang) * r, st.y - statueH * 0.3 + Math.sin(ang) * r * 0.6, statueH * 0.04);
        }
      }
      things.push({ y: STATUE.y, draw: () => drawStatue(ctx, st.x, st.y, statueH, rise, time) });
    }
    const m = toScreen(a.x, a.y);
    const mh = lionH(a.y);
    things.push({
      y: a.y,
      draw: () => {
        ctx.fillStyle = 'rgba(110, 140, 180, 0.25)';
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, mh * 0.24, mh * 0.06, 0, 0, TAU);
        ctx.fill();
        drawLion(ctx, m.x, m.y, mh, {
          facing: a.facing,
          walking: a.walking,
          walk: a.walkDist * 70,
          digging: a.digging,
          dig: time,
          time,
          armsUp: a.phase === 'done' || shoutT >= 0,
          shout: shoutT >= 0 && time - shoutT < 1.2,
        });
      },
    });
    for (let i = 0; i < a.friendsOut; i++) {
      const spot = friendSpot(i);
      const q = toScreen(spot.x, spot.y);
      const fh = lionH(spot.y) * (0.82 + (i % 3) * 0.08);
      const popT = time - (friendPop[i] ?? time);
      const k = easeBack(popT / 0.4);
      const hop = shoutT >= 0 ? Math.abs(Math.sin((time - shoutT) * 7 + i)) * fh * 0.08 : 0;
      things.push({
        y: spot.y,
        draw: () => {
          if (popT < 0.5) {
            ctx.fillStyle = `rgba(255, 255, 255, ${1 - popT * 2})`;
            ctx.beginPath();
            ctx.arc(q.x, q.y - fh * 0.2, fh * 0.5 * (0.5 + popT * 1.5), 0, TAU);
            ctx.fill();
          }
          ctx.save();
          ctx.translate(q.x, q.y);
          ctx.scale(k, k);
          drawLion(ctx, 0, 0, fh, {
            outfit: false,
            mane: FRIEND_MANES[i],
            fur: FRIEND_FUR[i],
            scarf: FRIEND_SCARVES[i],
            facing: spot.x < STATUE.x ? 1 : -1, // face the statue
            armsUp: true,
            shout: shoutT >= 0 && time - shoutT < 1.2,
            hop,
            time: time + i,
            seed: i,
          });
          ctx.restore();
        },
      });
    }
    things.sort((p, q) => p.y - q.y);
    for (const t of things) t.draw();

    // Snow flying out of the hole.
    for (const c of chunks) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, c.life * 2)})`;
      ctx.strokeStyle = 'rgba(150, 175, 210, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // A ring shows where to drag, until Marshmallow has been moved once.
    if (!hinted && a.phase === 'play') {
      const pulse = (time * 0.8) % 1;
      ctx.strokeStyle = `rgba(255, 212, 59, ${1 - pulse})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(m.x, m.y - mh * 0.5, mh * (0.45 + pulse * 0.25), 0, TAU);
      ctx.stroke();
    }

    drawBasket();
    // Shells flying up into the basket.
    for (const f of flying) {
      const t = ease(f.t / 0.9);
      const to = slotPos(f.id);
      const x = f.x0 + (to.x - f.x0) * t;
      const y = f.y0 + (to.y - f.y0) * t - Math.sin(t * Math.PI) * H * 0.18;
      sparkle(x - 14, y + 10, 6);
      drawShell(ctx, f.id, f.color, x, y, Math.min(W, H) * (0.08 - 0.03 * t));
    }

    // Falling snow over everything.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    for (const f of flakes) {
      ctx.moveTo(f.x + f.r, f.y);
      ctx.arc(f.x, f.y, f.r, 0, TAU);
    }
    ctx.fill();

    if (shoutT >= 0) drawSurprise();
  }

  function sparkle(x, y, r) {
    ctx.fillStyle = '#fff7c2';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.28, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.28, y);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x, y + r * 0.28);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y - r * 0.28);
    ctx.fill();
  }

  function drawSurprise() {
    for (const c of confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    const t = time - shoutT;
    const k = easeBack(t / 0.5) * (1 + Math.sin(t * 5) * 0.03);
    const size = Math.min(W * 0.13, H * 0.16);
    const text = 'Surprise!';
    const colors = ['#ef476f', '#ff922b', '#ffd43b', '#51cf66', '#4dabf7', '#845ef7', '#ef476f', '#ff922b', '#ffd43b'];
    ctx.save();
    // In portrait the basket fills the top right, so the shout sits lower.
    ctx.translate(W < H ? W * 0.5 : W * 0.43, W < H ? H * 0.3 : H * 0.16);
    ctx.scale(k, k);
    ctx.font = `900 ${size}px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const total = ctx.measureText(text).width;
    let x = -total / 2;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const cw = ctx.measureText(ch).width;
      const y = Math.sin(t * 6 + i * 0.7) * size * 0.06;
      ctx.lineWidth = size * 0.14;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(ch, x, y);
      ctx.fillStyle = colors[i];
      ctx.fillText(ch, x, y);
      x += cw;
    }
    ctx.restore();
  }

  // ------------------------------------------------------------ dragging

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlock();
    // Marshmallow is dragged only while there are shells to find.
    if (drag || a.phase !== 'play') return;
    const r = canvas.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const m = toScreen(a.x, a.y);
    const mh = lionH(a.y);
    // A generous touch area around Marshmallow, for small fingers.
    if (Math.hypot(px - m.x, py - (m.y - mh * 0.5)) > mh * 0.75 + 24) return;
    drag = { id: e.pointerId, dx: m.x - px, dy: m.y - py };
    hinted = true;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Capture is a nicety.
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const r = canvas.getBoundingClientRect();
    const p = toBeach(e.clientX - r.left + drag.dx, e.clientY - r.top + drag.dy);
    moveTo(a, p.x, p.y);
  });
  const endDrag = (e) => {
    if (drag && e.pointerId === drag.id) drag = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);

  // ------------------------------------------------------------ loop

  function onEvents(events) {
    for (const ev of events) {
      if (ev.type === 'scoop') sfx.scoop();
      else if (ev.type === 'found') {
        const s = a.shells.find((o) => o.id === ev.shell);
        const q = toScreen(s.x, s.y);
        foundAt[s.id] = time;
        flying.push({ id: s.id, color: s.color, x0: q.x, y0: q.y - 10, t: 0 });
        sfx.chime();
      } else if (ev.type === 'allFound') {
        setTimeout(() => {
          if (running) sfx.rumble();
        }, 900);
        digFingers.clear();
        digBtn.classList.remove('pressed');
      } else if (ev.type === 'statue') sfx.fanfare();
      else if (ev.type === 'friend') {
        friendPop[ev.n - 1] = time;
        sfx.pop();
      } else if (ev.type === 'surprise') {
        shoutT = time;
        sfx.cheer();
        const colors = ['#ef476f', '#ffd43b', '#4dabf7', '#51cf66', '#845ef7', '#ff922b'];
        for (let i = 0; i < 140; i++) {
          confetti.push({
            x: Math.random() * W,
            y: -Math.random() * H * 0.5,
            vy: 80 + Math.random() * 120,
            vx: (Math.random() - 0.5) * 60,
            rot: Math.random() * TAU,
            vr: (Math.random() - 0.5) * 8,
            w: 6 + Math.random() * 6,
            h: 10 + Math.random() * 8,
            color: colors[i % colors.length],
          });
        }
      } else if (ev.type === 'done') againEl.classList.remove('hidden');
    }
  }

  function update(dt) {
    // Footsteps crunch in the snow.
    // Footsteps crunch in the snow, one crunch for each pair of prints.
    if (Math.floor(a.printCount / 2) > Math.floor(lastPrintCount / 2)) sfx.crunch();
    lastPrintCount = a.printCount;
    for (const f of flakes) {
      f.y += f.vy * dt;
      f.sway += dt;
      f.x += Math.sin(f.sway) * 12 * dt;
      if (f.y > H + 6) Object.assign(f, newFlake(false));
    }
    if (a.digging) {
      const m = toScreen(a.x, a.y);
      const mh = lionH(a.y);
      for (let i = 0; i < 2; i++) {
        chunks.push({
          x: m.x + (Math.random() - 0.5) * mh * 0.3,
          y: m.y - mh * 0.05,
          vx: -a.facing * (60 + Math.random() * 160) + (Math.random() - 0.5) * 80,
          vy: -(160 + Math.random() * 200),
          r: 2 + Math.random() * 4,
          life: 0.8,
        });
      }
    }
    for (const c of chunks) {
      c.vy += 600 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.life -= dt;
    }
    chunks = chunks.filter((c) => c.life > 0);
    for (const f of flying) f.t += dt;
    for (const f of flying.filter((o) => o.t >= 0.9)) {
      landed.push(f.id);
      sfx.pop();
    }
    flying = flying.filter((o) => o.t < 0.9);
    for (const c of confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
    }
    confetti = confetti.filter((c) => c.y < H + 20);
    digBtn.classList.toggle('ready', a.phase === 'play' && !!shellHere(a) && !a.digging);
    digBtn.classList.toggle('off', a.phase !== 'play');
  }

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0.016);
    lastT = t;
    time += dt;
    onEvents(step(a, dt));
    update(dt);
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
      drag = null;
      digFingers.clear();
      setDigging(a, false);
    },
    _debug: {
      get adventure() {
        return a;
      },
      get landed() {
        return landed;
      },
      get friendsDrawn() {
        return a.friendsOut;
      },
      toScreen: (x, y) => {
        const q = toScreen(x, y);
        const r = canvas.getBoundingClientRect();
        return { x: q.x + r.left, y: q.y + r.top, h: lionH(y) };
      },
      config: CONFIG,
    },
  };
}

/** The menu tile: Marshmallow on the snowy beach beside an X and a shell. */
export function drawSnowTile(canvas) {
  const r = canvas.getBoundingClientRect();
  if (r.width < 2) return;
  const d = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(r.width * d);
  canvas.height = Math.round(r.height * d);
  const g = canvas.getContext('2d');
  g.setTransform(d, 0, 0, d, 0, 0);
  const w = r.width;
  const h = r.height;
  const sky = g.createLinearGradient(0, 0, 0, h * 0.25);
  sky.addColorStop(0, '#b9d8ef');
  sky.addColorStop(1, '#eaf4fb');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h * 0.25);
  g.fillStyle = '#3f8fcb';
  g.fillRect(0, h * 0.22, w, h * 0.14);
  g.fillStyle = '#f6f9fc';
  g.fillRect(0, h * 0.36, w, h * 0.64);
  g.strokeStyle = '#1b1b1b';
  g.lineCap = 'round';
  g.lineWidth = h * 0.035;
  const xx = w * 0.72;
  const xy = h * 0.72;
  g.beginPath();
  g.moveTo(xx - h * 0.06, xy - h * 0.03);
  g.lineTo(xx + h * 0.06, xy + h * 0.03);
  g.moveTo(xx + h * 0.06, xy - h * 0.03);
  g.lineTo(xx - h * 0.06, xy + h * 0.03);
  g.stroke();
  drawShell(g, 'scallop', '#ff8fb8', w * 0.86, h * 0.52, h * 0.16);
  drawLion(g, w * 0.36, h * 0.93, h * 0.72, { facing: 1, time: 0 });
  g.fillStyle = 'rgba(255, 255, 255, 0.95)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 97) % 100) / 100;
    const y = ((i * 53) % 100) / 100;
    g.beginPath();
    g.arc(w * x, h * y, 1.5 + (i % 3), 0, TAU);
    g.fill();
  }
}
