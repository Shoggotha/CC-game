// Coloring Book rules that need no browser: the paint pot and section fill.

import { mixRyb, rybToRgb, sameRyb } from './color.js';

// ---------------------------------------------------------------- paint pot

/** An empty paint pot. Colors dragged in mix like play-dough colors. */
export function createPot() {
  return { portions: [] };
}

export function addToPot(pot, ryb) {
  const same = pot.portions.find((p) => sameRyb(p.ryb, ryb));
  if (same) same.mass += 1;
  else pot.portions.push({ ryb: ryb.slice(), mass: 1 });
  return pot;
}

export function emptyPot(pot) {
  pot.portions = [];
  return pot;
}

export function potIsEmpty(pot) {
  return pot.portions.length === 0;
}

/** The pot's mixed paint color as RGB (0..1), or null when empty. */
export function potRgb(pot) {
  return potIsEmpty(pot) ? null : rybToRgb(mixRyb(pot.portions));
}

// ---------------------------------------------------------------- section fill

/**
 * Flood-fill the open area around (sx, sy) in a w x h grid where `wall` marks
 * linework with 1. Returns a Uint8Array mask (1 = filled), or null when no
 * open pixel is near the start. A start on a line moves to the nearest open
 * pixel within a few pixels, so a finger resting on a line still fills.
 */
export function floodFill(wall, w, h, sx, sy) {
  sx = Math.round(sx);
  sy = Math.round(sy);
  const open = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !wall[y * w + x];
  if (!open(sx, sy)) {
    let found = null;
    for (let r = 1; r <= 8 && !found; r++) {
      for (let dy = -r; dy <= r && !found; dy++) {
        for (let dx = -r; dx <= r && !found; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) === r && open(sx + dx, sy + dy)) found = [sx + dx, sy + dy];
        }
      }
    }
    if (!found) return null;
    [sx, sy] = found;
  }
  const mask = new Uint8Array(w * h);
  const stack = [sx, sy];
  while (stack.length) {
    const y = stack.pop();
    let x = stack.pop();
    while (x > 0 && !wall[y * w + x - 1] && !mask[y * w + x - 1]) x--;
    let upOpen = false;
    let downOpen = false;
    for (; x < w && !wall[y * w + x] && !mask[y * w + x]; x++) {
      mask[y * w + x] = 1;
      if (y > 0) {
        const o = !wall[(y - 1) * w + x] && !mask[(y - 1) * w + x];
        if (o && !upOpen) stack.push(x, y - 1);
        upOpen = o;
      }
      if (y < h - 1) {
        const o = !wall[(y + 1) * w + x] && !mask[(y + 1) * w + x];
        if (o && !downOpen) stack.push(x, y + 1);
        downOpen = o;
      }
    }
  }
  return mask;
}

/** Grow a mask by r pixels, so a fill tucks under the linework's edges. */
export function dilate(mask, w, h, r) {
  let cur = mask;
  for (let k = 0; k < r; k++) {
    const next = cur.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (cur[i]) continue;
        if ((x > 0 && cur[i - 1]) || (x < w - 1 && cur[i + 1]) || (y > 0 && cur[i - w]) || (y < h - 1 && cur[i + w])) next[i] = 1;
      }
    }
    cur = next;
  }
  return cur;
}

export function maskArea(mask) {
  let n = 0;
  for (let i = 0; i < mask.length; i++) n += mask[i];
  return n;
}
