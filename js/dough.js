// Play-dough scene model. Pure data and rules; no drawing or browser APIs.
//
// An item is one piece of dough on the table. Its dough is a material: a list
// of colored portions plus a kneading amount. 0 means freshly pressed
// together (big chunks of each color); each knead folds the colors into more
// and thinner stripes; 1 means kneaded into one color.
//
// A mold only changes the item's shape. Pressing a lump onto a part of a
// creation gives that part's color group the lump's dough, and the creation
// grows by that much dough. Squishing removes the shape and keeps every bit of
// dough: a one-color creation stays exactly as it was, and a many-colored one
// becomes a marbled lump of all its colors.

import { mixRyb, sameRyb } from './color.js';
import { MOLDS, partGroup, isPosable, restAngle } from './molds.js';

export const MAX_ITEMS = 40;
export const KNEAD_STEPS = 6;

let nextId = 1;

export function createScene() {
  return { items: [], selectedId: null };
}

function cloneMaterial(m) {
  return { portions: m.portions.map((p) => ({ ryb: p.ryb.slice(), mass: p.mass })), mix: m.mix };
}

export function createLump(ryb, x, y) {
  return {
    id: nextId++,
    kind: 'lump',
    mold: null,
    material: { portions: [{ ryb: ryb.slice(), mass: 1 }], mix: 1 },
    groups: {},
    hidden: [],
    x,
    y,
    angle: 0,
    flip: false,
    pose: {},
    seed: Math.floor(Math.random() * 1e6),
  };
}

const materialMass = (m) => m.portions.reduce((s, p) => s + p.mass, 0);

/** Total dough in the item, in blobs. */
export function mass(item) {
  let total = materialMass(item.material);
  for (const m of Object.values(item.groups)) total += materialMass(m);
  for (const p of item.hidden) total += p.mass;
  return total;
}

export function materialRyb(material) {
  return mixRyb(material.portions);
}

/** The color the item's own dough becomes once fully kneaded. */
export function finalRyb(item) {
  return materialRyb(item.material);
}

export function isMarbledMaterial(m) {
  return m.portions.length > 1 && m.mix < 1;
}

export function isMarbled(item) {
  return isMarbledMaterial(item.material);
}

/** Kneading step 0..KNEAD_STEPS; it picks the marbling pattern. */
export function kneadStep(material) {
  if (material.portions.length < 2) return KNEAD_STEPS;
  return Math.min(KNEAD_STEPS, Math.round(material.mix * KNEAD_STEPS));
}

/** The material a color group of a creation is drawn with. */
export function groupMaterial(item, group) {
  return item.groups[group] || item.material;
}

export function findItem(scene, id) {
  return scene.items.find((it) => it.id === id) || null;
}

export function selected(scene) {
  return scene.selectedId == null ? null : findItem(scene, scene.selectedId);
}

export function addItem(scene, item) {
  if (scene.items.length >= MAX_ITEMS) return false;
  scene.items.push(item);
  scene.selectedId = item.id;
  return true;
}

/** Select an item and draw it on top of the others. */
export function select(scene, id) {
  const idx = scene.items.findIndex((it) => it.id === id);
  if (idx < 0) {
    scene.selectedId = null;
    return;
  }
  const [it] = scene.items.splice(idx, 1);
  scene.items.push(it);
  scene.selectedId = id;
}

function mergePortions(list) {
  const out = [];
  for (const p of list) {
    const same = out.find((q) => sameRyb(q.ryb, p.ryb));
    if (same) same.mass += p.mass;
    else out.push({ ryb: p.ryb.slice(), mass: p.mass });
  }
  return out;
}

function removeItem(scene, id) {
  scene.items = scene.items.filter((it) => it.id !== id);
}

/**
 * Press lump `dropped` into lump `target`. The combined lump stays where the
 * target was. Different colors start out in big chunks and need kneading.
 */
export function mergeLumps(scene, droppedId, targetId) {
  const a = findItem(scene, droppedId);
  const b = findItem(scene, targetId);
  if (!a || !b || a === b || a.kind !== 'lump' || b.kind !== 'lump') return null;
  const portions = mergePortions([...b.material.portions, ...a.material.portions]);
  b.material = { portions, mix: portions.length > 1 ? 0 : 1 };
  removeItem(scene, a.id);
  select(scene, b.id);
  return b;
}

/** Knead a lump one step: more, thinner stripes; the last step blends it. */
export function knead(item) {
  const m = item.material;
  if (item.kind !== 'lump' || m.portions.length < 2) return false;
  m.mix = Math.min(1, (kneadStep(m) + 1) / KNEAD_STEPS);
  if (m.mix >= 1) {
    item.material = { portions: [{ ryb: materialRyb(m), mass: materialMass(m) }], mix: 1 };
  }
  return true;
}

/** Shape the dough with a mold. The dough, its pattern and position stay. */
export function mold(item, moldId) {
  if (!MOLDS[moldId]) throw new Error(`unknown mold ${moldId}`);
  if (item.kind === 'molded') squish(item);
  item.kind = 'molded';
  item.mold = moldId;
  item.pose = {};
  item.angle = 0;
  return item;
}

/** Squish a molded creation back into a lump made of all of its dough. */
export function squish(item) {
  if (item.kind !== 'molded') return false;
  const extra = [...Object.values(item.groups).flatMap((m) => m.portions), ...item.hidden];
  if (extra.length) {
    const portions = mergePortions([...item.material.portions, ...extra]);
    item.material = { portions, mix: portions.length > 1 ? 0 : 1 };
  }
  item.groups = {};
  item.hidden = [];
  item.kind = 'lump';
  item.mold = null;
  item.pose = {};
  item.angle = 0;
  item.flip = false;
  return true;
}

/**
 * Press lump `lumpId` onto color group `group` of creation `itemId`. The group
 * takes the lump's dough (pattern included) and the creation grows by it.
 */
export function pressOntoGroup(scene, lumpId, itemId, group) {
  const lump = findItem(scene, lumpId);
  const item = findItem(scene, itemId);
  if (!lump || !item || lump.kind !== 'lump' || item.kind !== 'molded') return null;
  if (!moldGroupsOf(item).includes(group)) return null;
  const previous = item.groups[group];
  if (previous) item.hidden.push(...previous.portions);
  item.groups[group] = cloneMaterial(lump.material);
  removeItem(scene, lump.id);
  select(scene, item.id);
  return item;
}

function moldGroupsOf(item) {
  const out = new Set();
  for (const part of MOLDS[item.mold].parts) {
    for (const shape of part.shapes) if (!shape.detail) out.add(partGroup(part, shape));
  }
  return [...out];
}

export function posableParts(item) {
  if (item.kind !== 'molded') return [];
  return MOLDS[item.mold].parts.filter(isPosable);
}

export function partAngle(item, part) {
  const a = item.pose[part.key];
  return a == null ? restAngle(part) : a;
}

/** Set a posable part's angle (degrees), kept inside its range. */
export function setPose(item, partKey, angle) {
  const part = posableParts(item).find((p) => p.key === partKey);
  if (!part) return null;
  let a = angle;
  if (part.spin) a = ((a % 360) + 360) % 360;
  else a = Math.min(part.range[1], Math.max(part.range[0], a));
  item.pose[partKey] = a;
  return a;
}

export const TURN_STEP_DEG = 30;

export function turn(item) {
  item.angle = (item.angle + TURN_STEP_DEG) % 360;
}

export function flip(item) {
  item.flip = !item.flip;
}
