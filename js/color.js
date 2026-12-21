// Play-dough color model.
//
// Dough color is held as a pigment amount on three axes: red, yellow, blue
// (RYB), each 0..1, plus an optional fourth value for black pigment. (0,0,0)
// is white dough. Mixing averages pigment by dough mass, so yellow + blue
// makes green and red + white makes pink, the way real play-dough behaves.
// Display converts RYB to RGB by trilinear interpolation between eight corner
// colors, then darkens by the black amount.

/** Corner RGB colors of the RYB cube, 0..1 per channel. */
const CORNERS = {
  white: [1.0, 0.99, 0.96],
  red: [0.9, 0.13, 0.16],
  yellow: [1.0, 0.86, 0.16],
  blue: [0.13, 0.36, 0.86],
  orange: [1.0, 0.52, 0.08],
  purple: [0.52, 0.2, 0.66],
  green: [0.13, 0.66, 0.3],
  brown: [0.36, 0.22, 0.14],
};

const BLACK = [0.12, 0.11, 0.13];

/** Starting dough colors offered in the color pots (the art sheet's palette). */
export const PALETTE = [
  { id: 'red', ryb: [1, 0, 0, 0] },
  { id: 'orange', ryb: [1, 1, 0, 0] },
  { id: 'yellow', ryb: [0, 1, 0, 0] },
  { id: 'green', ryb: [0, 1, 1, 0] },
  { id: 'blue', ryb: [0, 0, 1, 0] },
  { id: 'purple', ryb: [1, 0, 1, 0] },
  { id: 'pink', ryb: [0.42, 0, 0.04, 0] },
  { id: 'white', ryb: [0, 0, 0, 0] },
  { id: 'brown', ryb: [1, 1, 1, 0] },
  { id: 'black', ryb: [0, 0, 0, 1] },
];

export function paletteRyb(id) {
  const entry = PALETTE.find((p) => p.id === id);
  if (!entry) throw new Error(`unknown color ${id}`);
  return entry.ryb.slice();
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** Convert an RYB pigment value [r, y, b, black?] to an RGB triple (0..1). */
export function rybToRgb([r, y, b, k = 0]) {
  r = clamp01(r);
  y = clamp01(y);
  b = clamp01(b);
  k = clamp01(k);
  const out = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    // Interpolate along blue first, then yellow, then red.
    const w = lerp(CORNERS.white[i], CORNERS.blue[i], b);
    const yl = lerp(CORNERS.yellow[i], CORNERS.green[i], b);
    const rd = lerp(CORNERS.red[i], CORNERS.purple[i], b);
    const og = lerp(CORNERS.orange[i], CORNERS.brown[i], b);
    const noRed = lerp(w, yl, y);
    const withRed = lerp(rd, og, y);
    out[i] = lerp(lerp(noRed, withRed, r), BLACK[i], k);
  }
  return out;
}

/**
 * Mix dough portions. Each portion is { ryb, mass }.
 * Pigment is averaged by mass, then rescaled so the strongest pigment keeps
 * the mass-weighted strength of the inputs. Without the rescale, red + yellow
 * would average to a pale orange; with it, red + yellow is a full orange while
 * red + white stays a pale pink. Black pigment is averaged by mass on its own.
 */
export function mixRyb(portions) {
  let total = 0;
  const sum = [0, 0, 0];
  let strength = 0;
  let black = 0;
  for (const { ryb, mass } of portions) {
    total += mass;
    for (let i = 0; i < 3; i++) sum[i] += ryb[i] * mass;
    strength += Math.max(ryb[0], ryb[1], ryb[2]) * mass;
    black += (ryb[3] || 0) * mass;
  }
  if (total <= 0) return [0, 0, 0, 0];
  const avg = sum.map((v) => v / total);
  strength /= total;
  black = clamp01(black / total);
  const peak = Math.max(...avg);
  if (peak <= 0) return [0, 0, 0, black];
  return [...avg.map((v) => clamp01((v * strength) / peak)), black];
}

export function sameRyb(a, b, eps = 1e-6) {
  for (let i = 0; i < 4; i++) if (Math.abs((a[i] || 0) - (b[i] || 0)) >= eps) return false;
  return true;
}

/** RGB triple (0..1) to a CSS color string, optionally shaded. */
export function cssRgb(rgb, shade = 0, alpha = 1) {
  const s = rgb.map((c) => {
    const v = shade >= 0 ? c + (1 - c) * shade : c * (1 + shade);
    return Math.round(clamp01(v) * 255);
  });
  return alpha >= 1 ? `rgb(${s[0]},${s[1]},${s[2]})` : `rgba(${s[0]},${s[1]},${s[2]},${alpha})`;
}

export function lerpRgb(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
