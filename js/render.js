// Canvas drawing for the Play-Dough mini-game.
//
// A creation is drawn as one conformed piece of dough: every dough shape of
// every part is filled into a single silhouette, the silhouette is blurred and
// re-thresholded so joins melt into soft fillets, and the result is lit as one
// clay surface from a height field. The finished picture is cached per item
// and rebuilt only when its shape, pose, colors or size change, so dragging a
// creation around costs one drawImage. All coordinates are CSS pixels unless
// they say units (mold units).

import { rybToRgb, lerpRgb } from './color.js';
import { MOLDS, partGroup, isPosable } from './molds.js';
import { mass, groupMaterial, kneadStep, materialRyb, partAngle, KNEAD_STEPS } from './dough.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- animation

const anims = new Map();

/** Per-item animation state: squash springs, pop-in, wiggle. */
export function anim(item) {
  let a = anims.get(item.id);
  if (!a) {
    a = { sx: 1, sy: 1, vx: 0, vy: 0, pop: 0, wiggle: 0 };
    anims.set(item.id, a);
  }
  return a;
}

export function forgetAnim(id) {
  anims.delete(id);
}

/** Squash the item; springs bring it back. amount > 0 flattens. */
export function squash(item, amount = 0.35) {
  const a = anim(item);
  a.sx = 1 + amount;
  a.sy = 1 - amount;
  a.vx = 0;
  a.vy = 0;
}

export function popIn(item) {
  anim(item).pop = 1;
}

export function wiggle(item) {
  anim(item).wiggle = 1;
}

/** Advance all springs by dt seconds. Returns true while anything moves. */
export function stepAnims(items, dt) {
  let moving = false;
  const k = 260;
  const damp = 14;
  for (const item of items) {
    const a = anim(item);
    for (const [key, vkey] of [['sx', 'vx'], ['sy', 'vy']]) {
      const force = -k * (a[key] - 1) - damp * a[vkey];
      a[vkey] += force * dt;
      a[key] += a[vkey] * dt;
      if (Math.abs(a[key] - 1) > 0.002 || Math.abs(a[vkey]) > 0.01) moving = true;
      else {
        a[key] = 1;
        a[vkey] = 0;
      }
    }
    if (a.pop > 0) {
      a.pop = Math.max(0, a.pop - dt * 3.2);
      moving = true;
    }
    if (a.wiggle > 0) {
      a.wiggle = Math.max(0, a.wiggle - dt * 2.5);
      moving = true;
    }
  }
  return moving;
}

// ---------------------------------------------------------------- size

const LUMP_UNITS = 34;
const MOLD_BASE = 0.78;

/** Lump radius in mold units: the area grows with the amount of dough. */
function lumpRadiusUnits(item) {
  return LUMP_UNITS * Math.min(2.6, Math.sqrt(mass(item)));
}

export function lumpRadius(item, unit) {
  return lumpRadiusUnits(item) * unit;
}

/** CSS pixels per mold unit. A creation grows with the dough in it. */
export function itemScale(item, unit) {
  if (item.kind === 'lump') return unit;
  return MOLD_BASE * unit * Math.min(2.4, Math.sqrt(mass(item)));
}

// ---------------------------------------------------------------- paths

function roundedPoly(path, pts, round) {
  const n = pts.length;
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const start = mid(pts[n - 1], pts[0]);
  path.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    if (round) path.arcTo(p[0], p[1], m[0], m[1], round);
    else path.lineTo(p[0], p[1]);
  }
  path.closePath();
}

const pathCache = new Map();

function shapePath(shape) {
  let p = pathCache.get(shape);
  if (p) return p;
  p = new Path2D();
  switch (shape.t) {
    case 'circle':
      p.arc(shape.x, shape.y, shape.r, 0, TAU);
      break;
    case 'ellipse':
      p.ellipse(shape.x, shape.y, shape.rx, shape.ry, shape.rot || 0, 0, TAU);
      break;
    case 'capsule': {
      const ang = Math.atan2(shape.y2 - shape.y1, shape.x2 - shape.x1);
      const r = shape.w / 2;
      p.arc(shape.x1, shape.y1, r, ang + Math.PI / 2, ang - Math.PI / 2);
      p.arc(shape.x2, shape.y2, r, ang - Math.PI / 2, ang + Math.PI / 2);
      p.closePath();
      break;
    }
    case 'rrect':
      p.roundRect(shape.x, shape.y, shape.w, shape.h, shape.r);
      break;
    case 'poly':
      roundedPoly(p, shape.pts, shape.round || 0);
      break;
    case 'arc':
      p.arc(shape.x, shape.y, shape.r, shape.a0 * Math.PI, shape.a1 * Math.PI);
      break;
    default:
      throw new Error(`unknown shape ${shape.t}`);
  }
  pathCache.set(shape, p);
  return p;
}

/** Points (with a radius) that bound a shape in its part frame: [[x, y, r], ...]. */
function shapeSamples(s) {
  switch (s.t) {
    case 'circle':
      return [[s.x, s.y, s.r]];
    case 'ellipse':
      return [[s.x, s.y, Math.max(s.rx, s.ry)]];
    case 'capsule':
      return [[s.x1, s.y1, s.w / 2], [s.x2, s.y2, s.w / 2]];
    case 'rrect':
      return [[s.x, s.y, 0], [s.x + s.w, s.y, 0], [s.x, s.y + s.h, 0], [s.x + s.w, s.y + s.h, 0]];
    case 'poly':
      return s.pts.map(([x, y]) => [x, y, 0]);
    case 'arc':
      return [[s.x, s.y, s.r + s.w]];
    default:
      return [[0, 0, 1]];
  }
}

/** The half-thickness of a shape, in units: how round its relief can be. */
function minorRadius(sh) {
  switch (sh.t) {
    case 'circle':
      return sh.r;
    case 'ellipse':
      return Math.min(sh.rx, sh.ry);
    case 'capsule':
      return sh.w / 2;
    case 'rrect':
      return Math.min(sh.w, sh.h) / 2;
    case 'poly': {
      const xs = sh.pts.map((p) => p[0]);
      const ys = sh.pts.map((p) => p[1]);
      return Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.35;
    }
    default:
      return 6;
  }
}

/** A lumpy blob outline, stable per item seed, radius r units. */
function lumpPath(seed, r) {
  const p = new Path2D();
  const n = 64;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * TAU;
    const k = 1 + 0.06 * Math.sin(3 * t + seed) + 0.035 * Math.sin(5 * t + seed * 1.7) + 0.02 * Math.sin(7 * t + seed * 0.3);
    const x = Math.cos(t) * r * k;
    const y = Math.sin(t) * r * k * 0.86;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

// ---------------------------------------------------------------- shape list

/** Item frame (units → item-local units, before translation and size). */
function itemFrame(item) {
  return new DOMMatrix().rotate(item.angle).scale(item.flip ? -1 : 1, 1);
}

/**
 * Every shape of an item in drawing order, with its transform from part
 * units into item units, its color group and whether it is a detail mark.
 */
function shapeList(item) {
  const frame = itemFrame(item);
  if (item.kind === 'lump') {
    const r = lumpRadiusUnits(item);
    const seed = item.seed % 1000;
    return [{ path: lumpPath(seed, r), m: frame, group: null, samples: [[0, 0, r * 1.12]], shade: 0, detail: false }];
  }
  const out = [];
  for (const part of MOLDS[item.mold].parts) {
    const m = frame.translate(part.pivot[0], part.pivot[1]).rotate(partAngle(item, part));
    for (const shape of part.shapes) {
      out.push({
        shape,
        part,
        path: shapePath(shape),
        m,
        group: partGroup(part, shape),
        samples: shapeSamples(shape),
        shade: shape.shade || 0,
        detail: Boolean(shape.detail),
      });
    }
  }
  return out;
}

function boundsOf(list) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const s of list) {
    if (s.detail) continue;
    for (const [sx, sy, r] of s.samples) {
      const c = s.m.transformPoint(new DOMPoint(sx, sy));
      x0 = Math.min(x0, c.x - r);
      y0 = Math.min(y0, c.y - r);
      x1 = Math.max(x1, c.x + r);
      y1 = Math.max(y1, c.y + r);
    }
  }
  return { x0, y0, x1, y1 };
}

/** Half-size of the item's footprint in CSS px, for clamping and shadows. */
export function itemExtent(item, unit) {
  const b = boundsOf(shapeList(item));
  const s = itemScale(item, unit);
  return { left: -b.x0 * s, right: b.x1 * s, top: -b.y0 * s, bottom: b.y1 * s };
}

// ---------------------------------------------------------------- patterns

function rgbOf(ryb, shade) {
  const c = rybToRgb(ryb);
  if (!shade) return c;
  return c.map((v) => (shade >= 0 ? v + (1 - v) * shade : v * (1 + shade)));
}

const css = (c) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;

/** Hash of two integers to 0..1, for the clay grain. */
function hash2(a, b) {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Seeded pseudo-random 0..1. */
function rand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Repeats of the stripe sequence across the dough, per knead step. */
const PERIODS = [1, 2, 4, 7, 12, 20];
const MAX_STRIPES = 12;

/**
 * The stripe sequence of a material. Each color gets as many stripes as it
 * has blobs of dough (scaled down to at most MAX_STRIPES), all the same
 * width, spread out so stripes of one color are kept apart where possible.
 * No color is a base under the others.
 */
export function stripeSequence(portions, { grouped = false } = {}) {
  const total = portions.reduce((s, p) => s + p.mass, 0);
  const factor = total > MAX_STRIPES ? MAX_STRIPES / total : 1;
  const marks = [];
  portions.forEach((p, i) => {
    const n = Math.max(1, Math.round(p.mass * factor));
    for (let k = 0; k < n; k++) marks.push({ at: (k + 0.5) / n + i * 1e-3, i });
  });
  // Freshly pressed dough keeps each color together in one chunk.
  if (!grouped) marks.sort((x, y) => x.at - y.at);
  return marks.map((m) => m.i);
}

/**
 * How to color a material pixel by pixel. Step 0 is big chunks of each color;
 * each knead step repeats the stripe sequence more often, so the stripes get
 * more and thinner; the last steps start to blend; fully kneaded is one color.
 */
function materialPainter(material, seed, size) {
  const final = rybToRgb(materialRyb(material));
  const step = kneadStep(material);
  if (step >= KNEAD_STEPS) return { solid: final };
  const fade = step <= 2 ? 0 : ((step - 2) / (KNEAD_STEPS - 2)) * 0.6;
  const cols = material.portions.map((p) => lerpRgb(rybToRgb(p.ryb), final, fade));
  const seq = stripeSequence(material.portions, { grouped: step === 0 }).map((i) => cols[i]);
  const tilt = rand(seed) * Math.PI;
  const period = (size * 2.4) / PERIODS[step];
  return {
    solid: null,
    seq,
    ct: Math.cos(tilt),
    st: Math.sin(tilt),
    period,
    amp: step === 0 ? period * 0.35 : period * (0.5 - step * 0.04),
    freq: (TAU / size) * (step === 0 ? 0.9 : 0.55 + step * 0.3),
    phase: rand(seed + 1) * TAU,
    edge: step === 0 ? 0.04 : 0.11,
    bend: period * (step === 0 ? 0.6 : 0.9),
  };
}

/**
 * The marbled color at item-frame point (u, v) where the dough surface is at
 * height h (0 at the rim, 1 deep inside). Bands bend with the surface and
 * blend softly into their neighbours, so they read as worked into the dough.
 */
function paintAt(P, u, v, h) {
  if (P.solid) return P.solid;
  const x = u * P.ct + v * P.st;
  const y = -u * P.st + v * P.ct;
  const t =
    y +
    Math.sin(x * P.freq + P.phase) * P.amp +
    Math.sin(x * P.freq * 0.43 + y * P.freq * 0.61 + P.phase * 2.3) * P.amp * 0.55 +
    (1 - h) * P.bend;
  const n = P.seq.length;
  let f = (t / P.period) * n;
  f -= Math.floor(f / n) * n;
  const i = Math.floor(f);
  const frac = f - i;
  const c = P.seq[i];
  if (frac > 1 - P.edge) {
    const w = 0.5 * (1 - (1 - frac) / P.edge);
    return lerpRgb(c, P.seq[(i + 1) % n], w);
  }
  if (frac < P.edge) {
    const w = 0.5 * (1 - frac / P.edge);
    return lerpRgb(c, P.seq[(i + n - 1) % n], w);
  }
  return c;
}

// ---------------------------------------------------------------- blur

/** Separable box blur of a Float32Array field, run twice (close to a Gaussian). */
function blur(src, w, h, r) {
  r = Math.max(1, Math.round(r));
  const a = Float32Array.from(src);
  const b = new Float32Array(w * h);
  const div = 2 * r + 1;
  for (let pass = 0; pass < 2; pass++) {
    // Horizontal, a → b.
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let x = -r; x <= r; x++) sum += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        b[row + x] = sum / div;
        sum += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    // Vertical, b → a.
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += b[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = sum / div;
        sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

// ---------------------------------------------------------------- bitmap

const LIGHT = (() => {
  const v = [-0.45, -0.65, 0.62];
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
})();
const HALF = (() => {
  const v = [LIGHT[0], LIGHT[1], LIGHT[2] + 1];
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
})();

function newCanvas(w, h) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Render an item to a bitmap at `scale` CSS px per unit and `res` device
 * pixels per CSS px. Returns { canvas, x, y, w, h } where x, y, w, h place
 * the bitmap in CSS px relative to the item's position.
 */
export function renderBitmap(item, scale, res) {
  const list = shapeList(item);
  const dough = list.filter((s) => !s.detail);
  const b = boundsOf(list);
  const size = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2;
  // Seam melting: just enough to close the gaps where pieces of a mold join.
  const gooU = item.kind === 'lump' ? size * 0.06 : 1.5;
  const pad = gooU * 4 + 6;
  const pxPerUnit = scale * res;
  const ox = b.x0 - pad;
  const oy = b.y0 - pad;
  const W = Math.max(4, Math.min(1400, Math.ceil((b.x1 - b.x0 + pad * 2) * pxPerUnit)));
  const H = Math.max(4, Math.min(1400, Math.ceil((b.y1 - b.y0 + pad * 2) * pxPerUnit)));
  const base = new DOMMatrix().scale(pxPerUnit).translate(-ox, -oy);
  const frame = base.multiply(itemFrame(item));
  const matOf = (g) => (g == null ? item.material : groupMaterial(item, g));
  const ownShade = (s) => (s.group != null && item.groups[s.group] ? 0 : s.shade);

  // Silhouette mask.
  const maskC = newCanvas(W, H);
  const mg = maskC.getContext('2d', { willReadFrequently: true });
  mg.fillStyle = '#fff';
  for (const s of dough) {
    mg.setTransform(base.multiply(s.m));
    mg.fill(s.path);
  }

  // Materials in this creation: its own dough plus any dough pressed onto parts.
  const materials = [item.material];
  for (const sh of dough) {
    const m = matOf(sh.group);
    if (!materials.includes(m)) materials.push(m);
    sh.mat = materials.indexOf(m);
  }
  const painters = materials.map((m, k) => materialPainter(m, (item.seed % 997) + k * 131, size));

  // Close the seams of the silhouette so the creation is one piece of dough.
  const n = W * H;
  const maskData = mg.getImageData(0, 0, W, H).data;
  const alpha = new Float32Array(n);
  for (let i = 0; i < n; i++) alpha[i] = maskData[i * 4 + 3] / 255;
  const goo = blur(alpha, W, H, gooU * pxPerUnit);
  const solid = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = (goo[i] - 0.4) / 0.2;
    solid[i] = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  }

  // Relief as one sculpted piece: each part of the mold is rounded by its own
  // thickness, and where parts overlap the higher surface wins. A part lying
  // against another merges into it instead of sitting on top, so no overlap
  // edges show, while parts that stick out (arms, legs, heads, tails) keep
  // their own rounded form. The surface's owner at each pixel also decides
  // its dough and tone, so a recolored part never shows through as an outline.
  const height = new Float32Array(n);
  const owner = new Int16Array(n).fill(-1);
  const ownerTone = new Float32Array(n);
  const partsInOrder = new Map();
  for (const sh of dough) {
    // A feature (horn, ear, spike, fin) is rounded on its own so it stays crisp.
    const key = sh.part ? (sh.shape.feature ? `${sh.part.key}:${dough.indexOf(sh)}` : sh.part.key) : 'lump';
    if (!partsInOrder.has(key)) partsInOrder.set(key, []);
    partsInOrder.get(key).push(sh);
  }
  const partC = newCanvas(W, H);
  const pg = partC.getContext('2d', { willReadFrequently: true });
  let reliefTotal = 0;
  for (const shapes of partsInOrder.values()) {
    const reliefU = item.kind === 'lump' ? size * 0.45 : Math.min(16, Math.max(shapes[0].shape && shapes[0].shape.feature ? 2 : 4, Math.max(...shapes.map((sh) => minorRadius(sh.shape))) * 0.9));
    const rpx = Math.max(1.5, reliefU * pxPerUnit);
    reliefTotal += rpx;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const sh of shapes) {
      const t = base.multiply(sh.m);
      for (const [sx, sy, sr] of sh.samples) {
        const p = t.transformPoint(new DOMPoint(sx, sy));
        const r = sr * pxPerUnit;
        x0 = Math.min(x0, p.x - r);
        y0 = Math.min(y0, p.y - r);
        x1 = Math.max(x1, p.x + r);
        y1 = Math.max(y1, p.y + r);
      }
    }
    const padPx = rpx * 2 + 3;
    x0 = Math.max(0, Math.floor(x0 - padPx));
    y0 = Math.max(0, Math.floor(y0 - padPx));
    x1 = Math.min(W, Math.ceil(x1 + padPx));
    y1 = Math.min(H, Math.ceil(y1 + padPx));
    const cw = x1 - x0;
    const ch = y1 - y0;
    if (cw <= 0 || ch <= 0) continue;
    // Within a part, shapes keep painter's order: red carries the material
    // index and green the tone (lighter shoes, horn, mane).
    pg.setTransform(1, 0, 0, 1, 0, 0);
    pg.clearRect(x0, y0, cw, ch);
    for (const sh of shapes) {
      pg.setTransform(base.multiply(sh.m));
      pg.fillStyle = `rgb(${sh.mat * 40},${Math.round(128 + ownShade(sh) * 127)},0)`;
      pg.fill(sh.path);
    }
    const d = pg.getImageData(x0, y0, cw, ch).data;
    const cov = new Float32Array(cw * ch);
    for (let i = 0; i < cov.length; i++) cov[i] = d[i * 4 + 3] / 255;
    const soft = blur(cov, cw, ch, rpx * 0.75);
    // A feature (hair, horn, snout, spike) rides on the dough beneath it, like
    // a piece pressed on top; other parts merge where they overlap.
    const rides = Boolean(shapes[0].shape && shapes[0].shape.feature);
    for (let yy = 0; yy < ch; yy++) {
      for (let xx = 0; xx < cw; xx++) {
        const i = yy * cw + xx;
        if (soft[i] <= 0.02) continue;
        const g = (y0 + yy) * W + x0 + xx;
        const m = cov[i];
        // Just outside the part (the melted seams) it still claims the
        // surface's dough when nothing else has, with no height of its own.
        const h = m > 0.02 ? rpx * Math.sqrt(Math.max(0, Math.min(1, (soft[i] - 0.12) / 0.88))) * m : soft[i] * 1e-3;
        if (rides && m > 0.02) {
          height[g] += h;
          if (m > 0.5) {
            const a4 = i * 4;
            const al = d[a4 + 3] / 255 || 1;
            owner[g] = Math.min(materials.length - 1, Math.max(0, Math.round(d[a4] / al / 40)));
            ownerTone[g] = (d[a4 + 1] / al - 128) / 127;
          }
          continue;
        }
        if (h > height[g] || owner[g] < 0) {
          if (h > height[g]) height[g] = h;
          if (m > 0.5 || owner[g] < 0) {
            const a4 = i * 4;
            const al = d[a4 + 3] / 255 || 1;
            owner[g] = Math.min(materials.length - 1, Math.max(0, Math.round(d[a4] / al / 40)));
            ownerTone[g] = (d[a4 + 1] / al - 128) / 127;
          }
        }
      }
    }
  }
  // Soft fillets where parts meet.
  const relief = blur(height, W, H, Math.max(1, 0.9 * pxPerUnit));
  const typical = reliefTotal / Math.max(1, partsInOrder.size);
  const around = blur(relief, W, H, typical * 1.2);
  let hMax = 0;
  for (let i = 0; i < n; i++) if (relief[i] > hMax) hMax = relief[i];
  const inv = frame.inverse();

  const colC = newCanvas(W, H);
  const cg = colC.getContext('2d', { willReadFrequently: true });
  const out = cg.createImageData(W, H);
  const px = out.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const a = solid[i];
      if (a <= 0) continue;
      const j = i * 4;
      const best = owner[i] < 0 ? 0 : owner[i];
      const u = inv.a * x + inv.c * y + inv.e;
      const v = inv.b * x + inv.d * y + inv.f;
      const c = paintAt(painters[best], u, v, hMax > 0 ? relief[i] / hMax : 1);
      const tone = owner[i] < 0 ? 0 : ownerTone[i];
      const hx = relief[y * W + Math.min(W - 1, x + 1)] - relief[y * W + Math.max(0, x - 1)];
      const hy = relief[Math.min(H - 1, y + 1) * W + x] - relief[Math.max(0, y - 1) * W + x];
      let nx = -hx * 0.6;
      let ny = -hy * 0.6;
      const nl = Math.hypot(nx, ny, 1);
      nx /= nl;
      ny /= nl;
      const nz = 1 / nl;
      const diffuse = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      // Creases where one part meets another sit in soft shadow.
      const crease = Math.min(1, Math.max(0, (around[i] - relief[i]) / (typical * 0.45)));
      const light = Math.max(0.5, (0.42 + 0.72 * diffuse) * (1 - 0.22 * crease));
      // Matte clay: a soft, broad sheen rather than a plastic highlight.
      const spec = Math.pow(Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]), 14) * 22;
      // Fine grain, fixed to the dough so it does not swim as the piece moves.
      const grain = (hash2(Math.floor(u * 1.6), Math.floor(v * 1.6)) - 0.5) * 0.03;
      for (let ch = 0; ch < 3; ch++) {
        let cv = c[ch];
        cv = tone >= 0 ? cv + (1 - cv) * tone : cv * (1 + tone);
        // Shadows deepen the dough's own color instead of graying it.
        const shaded = light >= 1 ? cv * light : cv * light - (cv - cv * cv) * (1 - light) * 0.5;
        px[j + ch] = Math.min(255, Math.max(0, (shaded + grain) * 255 + spec));
      }
      px[j + 3] = a * 255;
    }
  }
  cg.putImageData(out, 0, 0);

  // Detail marks (eyes, windows) pressed into the dough.
  for (const s of list) {
    if (!s.detail) continue;
    cg.setTransform(base.multiply(s.m));
    const groupRyb = materialRyb(matOf(s.group));
    const c = css(rgbOf(groupRyb, s.shade));
    if (s.shape.t === 'arc') {
      cg.strokeStyle = c;
      cg.lineWidth = s.shape.w;
      cg.lineCap = 'round';
      cg.stroke(s.path);
    } else {
      cg.fillStyle = c;
      cg.fill(s.path);
    }
  }

  return {
    canvas: colC, x: ox * scale, y: oy * scale, w: W / res, h: H / res,
    left: b.x0 * scale, right: b.x1 * scale, bottom: b.y1 * scale,
  };
}

function bitmapKey(item, scale, res) {
  return JSON.stringify([item.kind, item.mold, item.angle, item.flip, item.pose, item.material, item.groups, scale.toFixed(4), res, item.seed]);
}

/** The item's cached bitmap, rebuilt when anything it shows changes. */
export function itemBitmap(item, unit, res) {
  const scale = itemScale(item, unit);
  const key = bitmapKey(item, scale, res);
  if (!item._bmp || item._bmp.key !== key) {
    Object.defineProperty(item, '_bmp', { value: { key, ...renderBitmap(item, scale, res) }, writable: true, enumerable: false, configurable: true });
  }
  return item._bmp;
}

// ---------------------------------------------------------------- items

function drawShadow(ctx, item, bmp) {
  const w = (bmp.right - bmp.left) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(70, 45, 25, 0.18)';
  ctx.beginPath();
  ctx.ellipse(item.x + (bmp.left + bmp.right) / 2, item.y + bmp.bottom - w * 0.06, w * 0.82, Math.max(5, w * 0.13), 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Draw one item. opts: { glow, target, handles, time, res } */
export function drawItem(ctx, item, unit, opts = {}) {
  const bmp = itemBitmap(item, unit, opts.res || 1);
  drawShadow(ctx, item, bmp);
  const a = anim(item);
  const pop = 1 - a.pop * a.pop * 0.6;
  const wig = Math.sin(a.wiggle * 18) * a.wiggle * 0.12;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(wig);
  ctx.scale(a.sx * pop, a.sy * pop);
  if (opts.glow || opts.target) {
    ctx.shadowColor = opts.target ? 'rgba(80, 200, 255, 0.95)' : 'rgba(255, 214, 74, 0.95)';
    ctx.shadowBlur = 24;
  }
  ctx.drawImage(bmp.canvas, bmp.x, bmp.y, bmp.w, bmp.h);
  ctx.restore();
  if (opts.handles) drawHandles(ctx, item, unit, opts.time || 0);
}

// ---------------------------------------------------------------- posing

/** Item-local units → CSS px, without animation. */
function placeMatrix(item, unit) {
  const s = itemScale(item, unit);
  return new DOMMatrix().translate(item.x, item.y).scale(s).multiply(itemFrame(item));
}

/** A posable part's grab point in its own frame: the far end of the part. */
function tipPoint(part) {
  const s = part.shapes.find((sh) => !sh.detail && sh.t !== 'arc');
  if (part.spin) return [0, -(s.r || 10) * 0.7];
  if (s.t === 'capsule') return [s.x2, s.y2];
  const pts = shapeSamples(s);
  const n = pts.length;
  return [pts.reduce((a, p) => a + p[0], 0) / n, pts.reduce((a, p) => a + p[1], 0) / n];
}

/** Screen position of a posable part's pivot and tip. */
export function partHandle(item, unit, partKey) {
  const part = MOLDS[item.mold].parts.find((p) => p.key === partKey);
  const m = placeMatrix(item, unit).translate(part.pivot[0], part.pivot[1]);
  const pivot = m.transformPoint(new DOMPoint(0, 0));
  const [tx, ty] = tipPoint(part);
  const tip = m.rotate(partAngle(item, part)).transformPoint(new DOMPoint(tx, ty));
  return { pivot: { x: pivot.x, y: pivot.y }, tip: { x: tip.x, y: tip.y } };
}

/**
 * The angle (degrees) of the finger around a part's pivot, measured in the
 * item's own frame so turning or flipping the creation does not confuse it.
 */
export function fingerAngle(item, unit, partKey, px, py) {
  const part = MOLDS[item.mold].parts.find((p) => p.key === partKey);
  const local = placeMatrix(item, unit).inverse().transformPoint(new DOMPoint(px, py));
  return (Math.atan2(local.y - part.pivot[1], local.x - part.pivot[0]) * 180) / Math.PI;
}

function drawHandles(ctx, item, unit, time) {
  const pulse = 1 + Math.sin(time * 4) * 0.12;
  for (const part of MOLDS[item.mold].parts) {
    if (!isPosable(part)) continue;
    const { tip } = partHandle(item, unit, part.key);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.strokeStyle = 'rgba(255, 160, 0, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 7 * pulse, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ---------------------------------------------------------------- hit tests

let hitCtx = null;
function hitContext() {
  if (!hitCtx) hitCtx = newCanvas(4, 4).getContext('2d');
  return hitCtx;
}

/**
 * Test a point against an item. Returns null, or { part, group } for the
 * topmost dough shape under the point (part is null for a lump). `slop`
 * widens the target in CSS px for small fingers.
 */
export function hitItem(item, unit, px, py, slop = 14) {
  if (item.kind === 'lump') {
    const r = lumpRadius(item, unit);
    return Math.hypot(px - item.x, py - item.y) <= r + slop ? { part: null, group: null } : null;
  }
  const ctx = hitContext();
  const place = placeMatrix(item, unit);
  const scale = itemScale(item, unit);
  const list = shapeList(item).filter((s) => !s.detail);
  // Exact hits first, topmost shape first; then the widened slop pass.
  for (const widen of [false, true]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i];
      ctx.setTransform(place.multiply(s.m));
      ctx.lineWidth = (slop * 2) / scale;
      if (ctx.isPointInPath(s.path, px, py) || (widen && ctx.isPointInStroke(s.path, px, py))) {
        return { part: s.part, group: s.group };
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------- previews

/** Draw a mold preview fitted into a w x h box in the given dough color. */
export function drawMoldPreview(ctx, moldId, ryb, w, h, res = 1) {
  const item = {
    id: -1, kind: 'molded', mold: moldId, material: { portions: [{ ryb, mass: 1 }], mix: 1 }, groups: {}, hidden: [],
    x: 0, y: 0, angle: 0, flip: false, pose: {}, seed: 7,
  };
  const b = boundsOf(shapeList(item));
  const scale = Math.min(w / (b.x1 - b.x0), h / (b.y1 - b.y0)) * 0.94;
  const bmp = renderBitmap(item, scale, res);
  const cx = ((b.x0 + b.x1) / 2) * scale;
  const cy = ((b.y0 + b.y1) / 2) * scale;
  ctx.drawImage(bmp.canvas, w / 2 - cx + bmp.x, h / 2 - cy + bmp.y, bmp.w, bmp.h);
}

/** Draw a free-standing lump of the given color centred at (x, y). */
export function drawLumpAt(ctx, ryb, x, y, r, seed = 3, res = 1) {
  const item = {
    id: -2, kind: 'lump', material: { portions: [{ ryb, mass: 1 }], mix: 1 }, groups: {}, hidden: [],
    x, y, angle: 0, flip: false, pose: {}, seed,
  };
  const bmp = renderBitmap(item, r / LUMP_UNITS, res);
  ctx.drawImage(bmp.canvas, x + bmp.x, y + bmp.y, bmp.w, bmp.h);
}
