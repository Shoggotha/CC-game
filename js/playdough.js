// Play-Dough mini-game: choose and mix colors, knead patterns, mold creations
// from three families, pose them by dragging their parts, color single parts,
// arrange them in a scene, take pictures, and squish them back into dough.

import { PALETTE, paletteRyb } from './color.js';
import { FAMILIES, MOLDS, isPosable } from './molds.js';
import {
  createScene, createLump, addItem, select, selected, findItem, mergeLumps, knead,
  mold, squish, setPose, partAngle, turn, flip, isMarbled, finalRyb, pressOntoGroup, MAX_ITEMS,
} from './dough.js';
import {
  drawItem, drawMoldPreview, drawLumpAt, hitItem, itemExtent, lumpRadius,
  stepAnims, squash, popIn, wiggle, forgetAnim, fingerAngle, partHandle,
} from './render.js';
import { SCENES, drawScene } from './scenes.js';
import { unlock, sfx } from './audio.js';
import { ICONS } from './icons.js';

const DRAG_START_PX = 10;
const NEUTRAL_RYB = [0, 0, 0, 0];
const POSE_RES = 0.75;

export function createPlayDough(root, { onHome }) {
  const canvas = root.querySelector('.pd-canvas');
  const ctx = canvas.getContext('2d');
  const familyBar = root.querySelector('.pd-families');
  const moldBar = root.querySelector('.pd-molds');
  const toolBar = root.querySelector('.pd-tools');
  const colorBar = root.querySelector('.pd-colors');
  const flash = root.querySelector('.pd-flash');
  const gallery = root.querySelector('.pd-gallery');
  const scenePicker = root.querySelector('.pd-scenes');

  const scene = createScene();
  const photos = [];
  let sceneId = 'mat';
  let familyId = FAMILIES[0].id;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let res = 1;
  let unit = 1;
  let play = { left: 0, top: 0, right: 0, bottom: 0 };
  let backdrop = null;
  let running = false;
  let dirty = true;
  let lastT = 0;
  let time = 0;
  let pointer = null;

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
      onTap(e);
    });
    b.addEventListener('pointerleave', release);
    b.addEventListener('pointercancel', release);
    return b;
  }

  root.querySelector('.pd-home').append(
    button('home', ICONS.home, 'Back to the games menu', () => {
      sfx.click();
      onHome();
    }),
  );

  const familyButtons = {};
  for (const fam of FAMILIES) {
    const c = document.createElement('canvas');
    const b = button('family', '', fam.label, () => {
      sfx.click();
      familyId = fam.id;
      buildMoldButtons();
      refreshTools();
    });
    b.dataset.family = fam.id;
    b.append(c);
    familyBar.append(b);
    familyButtons[fam.id] = { button: b, canvas: c };
  }

  let moldButtons = {};
  function buildMoldButtons() {
    moldBar.innerHTML = '';
    moldButtons = {};
    const fam = FAMILIES.find((f) => f.id === familyId);
    for (const id of fam.molds) {
      const c = document.createElement('canvas');
      const b = button('mold', '', `Make a ${id}`, () => onMold(id));
      b.dataset.mold = id;
      b.append(c);
      moldBar.append(b);
      moldButtons[id] = { button: b, canvas: c };
    }
    for (const [id, f] of Object.entries(familyButtons)) f.button.classList.toggle('chosen', id === familyId);
    moldArtKey = '';
  }

  const tools = {
    squish: button('tool', ICONS.squish, 'Squish', onSquish),
    turn: button('tool', ICONS.turn, 'Turn', onTurn),
    flip: button('tool', ICONS.flip, 'Flip', onFlip),
    scene: button('tool scene', ICONS.scene, 'Pick a place', openScenes),
    camera: button('tool camera', ICONS.camera, 'Take a picture', onCamera),
    photos: button('tool photos', ICONS.photos, 'See pictures', openGallery),
  };
  const badge = document.createElement('span');
  badge.className = 'badge hidden';
  tools.photos.append(badge);
  toolBar.append(...Object.values(tools));

  const potCanvases = [];
  for (const { id } of PALETTE) {
    const c = document.createElement('canvas');
    const b = button('pot', '', `${id} play-dough`, () => onColor(id));
    b.dataset.color = id;
    b.append(c);
    colorBar.append(b);
    potCanvases.push({ id, canvas: c });
  }

  // ------------------------------------------------------------ drawing helpers

  function sizeCanvas(c) {
    const r = c.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.max(1, Math.round(r.width * d));
    c.height = Math.max(1, Math.round(r.height * d));
    const g = c.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    return { g, w: r.width, h: r.height, d };
  }

  function drawPots() {
    for (const { id, canvas: c } of potCanvases) {
      const { g, w, h, d } = sizeCanvas(c);
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#fffaf0';
      g.strokeStyle = '#d9b48f';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(w * 0.14, h * 0.42, w * 0.72, h * 0.46, 10);
      g.fill();
      g.stroke();
      drawLumpAt(g, paletteRyb(id), w / 2, h * 0.44, Math.min(w, h) * 0.3, id.length * 7, d);
    }
  }

  function drawFamilyArt() {
    for (const fam of FAMILIES) {
      const { g, w, h, d } = sizeCanvas(familyButtons[fam.id].canvas);
      g.clearRect(0, 0, w, h);
      drawMoldPreview(g, fam.icon, [0.1, 0.55, 0.9, 0], w, h, d);
    }
  }

  let moldArtKey = '';
  function drawMoldArt(force = false) {
    const sel = selected(scene);
    const ryb = sel ? finalRyb(sel) : NEUTRAL_RYB;
    const key = `${familyId}:${ryb.map((v) => v.toFixed(3)).join(',')}`;
    if (!force && key === moldArtKey) return;
    moldArtKey = key;
    for (const [id, { canvas: c }] of Object.entries(moldButtons)) {
      const { g, w, h, d } = sizeCanvas(c);
      g.clearRect(0, 0, w, h);
      drawMoldPreview(g, id, ryb, w, h, d);
    }
  }

  function refreshTools() {
    const sel = selected(scene);
    tools.squish.classList.toggle('off', !(sel && sel.kind === 'molded'));
    tools.turn.classList.toggle('off', !sel);
    tools.flip.classList.toggle('off', !sel);
    moldBar.classList.toggle('waiting', !sel);
    badge.textContent = String(photos.length);
    badge.classList.toggle('hidden', photos.length === 0);
    drawMoldArt();
    dirty = true;
  }

  // ------------------------------------------------------------ layout

  function measurePlayArea() {
    const cr = canvas.getBoundingClientRect();
    const rel = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left - cr.left, right: r.right - cr.left, top: r.top - cr.top, bottom: r.bottom - cr.top };
    };
    const left = rel(moldBar);
    const right = rel(toolBar);
    const bottom = rel(colorBar);
    play = { left: left.right + 8, right: right.left - 8, top: 8, bottom: bottom.top - 8 };
    if (play.right - play.left < 160) {
      play.left = 8;
      play.right = W - 8;
    }
    unit = Math.min(1.4, Math.max(0.65, Math.min(play.right - play.left, play.bottom - play.top) / 560));
  }

  function paintBackdrop() {
    backdrop = document.createElement('canvas');
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    const g = backdrop.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(g, sceneId, W, H);
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    res = Math.min(dpr, 1.5);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    paintBackdrop();
    measurePlayArea();
    for (const it of scene.items) clampItem(it);
    drawPots();
    drawFamilyArt();
    drawMoldArt(true);
    dirty = true;
  }

  function clampItem(item) {
    const e = itemExtent(item, unit);
    // Pieces stay on the table: at most a small edge may slip under a button bar.
    const minX = play.left + e.left * 0.9;
    const maxX = play.right - e.right * 0.9;
    const minY = play.top + e.top * 0.95;
    const maxY = play.bottom - e.bottom * 0.95;
    item.x = minX > maxX ? (play.left + play.right) / 2 : Math.min(maxX, Math.max(minX, item.x));
    item.y = minY > maxY ? (play.top + play.bottom) / 2 : Math.min(maxY, Math.max(minY, item.y));
  }

  /** A spot for new dough: near the middle, away from other pieces. */
  function spawnPoint() {
    const cx = (play.left + play.right) / 2;
    const cy = (play.top + play.bottom) / 2;
    const rx = (play.right - play.left) * 0.32;
    const ry = (play.bottom - play.top) * 0.3;
    let best = { x: cx, y: cy };
    let bestD = -1;
    for (let i = 0; i < 16; i++) {
      const x = cx + (Math.random() * 2 - 1) * rx;
      const y = cy + (Math.random() * 2 - 1) * ry;
      let d = Infinity;
      for (const it of scene.items) d = Math.min(d, Math.hypot(it.x - x, it.y - y));
      if (d > bestD) {
        bestD = d;
        best = { x, y };
      }
    }
    return best;
  }

  // ------------------------------------------------------------ actions

  function hintColors() {
    colorBar.classList.remove('nudge');
    void colorBar.offsetWidth;
    colorBar.classList.add('nudge');
  }

  function onColor(id) {
    if (scene.items.length >= MAX_ITEMS) {
      sfx.boop();
      return;
    }
    const p = spawnPoint();
    const lump = createLump(paletteRyb(id), p.x, p.y);
    addItem(scene, lump);
    clampItem(lump);
    popIn(lump);
    sfx.pop();
    refreshTools();
  }

  function onMold(id) {
    const sel = selected(scene);
    if (!sel) {
      sfx.boop();
      hintColors();
      return;
    }
    mold(sel, id);
    clampItem(sel);
    squash(sel, 0.4);
    sfx.mold();
    refreshTools();
  }

  function onSquish() {
    const sel = selected(scene);
    if (!sel || sel.kind !== 'molded') {
      sfx.boop();
      return;
    }
    squish(sel);
    clampItem(sel);
    squash(sel, 0.55);
    sfx.squish();
    refreshTools();
  }

  function onTurn() {
    const sel = selected(scene);
    if (!sel) return sfx.boop();
    turn(sel);
    clampItem(sel);
    sfx.swish();
    dirty = true;
  }

  function onFlip() {
    const sel = selected(scene);
    if (!sel) return sfx.boop();
    flip(sel);
    squash(sel, -0.15);
    sfx.swish();
    dirty = true;
  }

  // ------------------------------------------------------------ scenes

  function openScenes() {
    sfx.click();
    const grid = scenePicker.querySelector('.scene-grid');
    grid.innerHTML = '';
    for (const sc of SCENES) {
      const c = document.createElement('canvas');
      const b = button('scene-choice', '', sc.label, () => {
        sfx.pop();
        sceneId = sc.id;
        paintBackdrop();
        scenePicker.classList.add('hidden');
        dirty = true;
      });
      b.dataset.scene = sc.id;
      b.classList.toggle('chosen', sc.id === sceneId);
      b.append(c);
      grid.append(b);
    }
    scenePicker.classList.remove('hidden');
    for (const b of grid.children) {
      const c = b.querySelector('canvas');
      const { g, w, h } = sizeCanvas(c);
      g.save();
      g.scale(w / W, h / H);
      drawScene(g, b.dataset.scene, W, H);
      g.restore();
    }
  }

  scenePicker.querySelector('.scenes-close').append(
    button('close', ICONS.close, 'Close places', () => {
      sfx.click();
      scenePicker.classList.add('hidden');
    }),
  );

  // ------------------------------------------------------------ pictures

  function onCamera() {
    const w = Math.max(1, play.right - play.left);
    const h = Math.max(1, play.bottom - play.top);
    const scale = Math.min(2, 1600 / Math.max(w, h));
    const shot = document.createElement('canvas');
    shot.width = Math.round(w * scale);
    shot.height = Math.round(h * scale);
    const g = shot.getContext('2d');
    g.setTransform(scale, 0, 0, scale, -play.left * scale, -play.top * scale);
    g.drawImage(backdrop, 0, 0, W, H);
    for (const item of scene.items) drawItem(g, item, unit, { res });
    const url = shot.toDataURL('image/jpeg', 0.92);
    photos.push(url);
    sfx.shutter();
    flash.classList.remove('go');
    void flash.offsetWidth;
    flash.classList.add('go');
    flyToPhotos(url);
    refreshTools();
  }

  function flyToPhotos(url) {
    const img = document.createElement('img');
    img.className = 'flying-photo';
    img.src = url;
    const cr = canvas.getBoundingClientRect();
    const target = tools.photos.getBoundingClientRect();
    const w = play.right - play.left;
    const h = play.bottom - play.top;
    Object.assign(img.style, {
      left: `${cr.left + play.left}px`,
      top: `${cr.top + play.top}px`,
      width: `${w}px`,
      height: `${h}px`,
    });
    root.append(img);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const s = target.width / w;
        const dx = target.left + target.width / 2 - (cr.left + play.left + w / 2);
        const dy = target.top + target.height / 2 - (cr.top + play.top + h / 2);
        img.style.transform = `translate(${dx}px, ${dy}px) scale(${s}) rotate(10deg)`;
        img.style.opacity = '0.2';
      });
    });
    setTimeout(() => img.remove(), 900);
  }

  function openGallery() {
    sfx.click();
    const grid = gallery.querySelector('.gallery-grid');
    const viewer = gallery.querySelector('.gallery-viewer');
    grid.innerHTML = '';
    viewer.classList.add('hidden');
    gallery.classList.toggle('empty', photos.length === 0);
    photos
      .slice()
      .reverse()
      .forEach((url) => {
        const img = document.createElement('img');
        img.src = url;
        img.alt = 'A play-dough picture';
        img.addEventListener('click', () => {
          sfx.click();
          viewer.querySelector('img').src = url;
          viewer.classList.remove('hidden');
        });
        grid.append(img);
      });
    gallery.classList.remove('hidden');
  }

  gallery.querySelector('.gallery-close').append(
    button('close', ICONS.close, 'Close pictures', () => {
      sfx.click();
      gallery.classList.add('hidden');
    }),
  );
  gallery.querySelector('.viewer-back').append(
    button('close', ICONS.back, 'Back to all pictures', () => {
      sfx.click();
      gallery.querySelector('.gallery-viewer').classList.add('hidden');
    }),
  );
  gallery.querySelector('.gallery-empty').innerHTML = ICONS.camera;

  // ------------------------------------------------------------ touch on the table

  function localPoint(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function itemAt(x, y, skip = null) {
    for (let i = scene.items.length - 1; i >= 0; i--) {
      const item = scene.items[i];
      if (item === skip) continue;
      const hit = hitItem(item, unit, x, y);
      if (hit) return { item, ...hit };
    }
    return null;
  }

  /**
   * Where a dragged lump would go if let go now: into another lump, or onto a
   * part of a creation, which then takes the lump's dough.
   */
  function dropTargetFor(item) {
    if (item.kind !== 'lump') return null;
    const r = lumpRadius(item, unit);
    for (let i = scene.items.length - 1; i >= 0; i--) {
      const other = scene.items[i];
      if (other === item) continue;
      if (other.kind === 'lump') {
        if (Math.hypot(other.x - item.x, other.y - item.y) < (lumpRadius(other, unit) + r) * 0.62) {
          return { kind: 'merge', item: other };
        }
      } else {
        const hit = hitItem(other, unit, item.x, item.y, 4);
        if (hit) return { kind: 'press', item: other, group: hit.group };
      }
    }
    return null;
  }

  const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlock();
    // One finger at a time: a resting palm or second finger is ignored.
    if (pointer) return;
    const p = localPoint(e);
    const hit = itemAt(p.x, p.y);
    pointer = { id: e.pointerId, sx: p.x, sy: p.y, mode: 'none', dragging: false, item: null, target: null };
    if (hit) {
      const wasSelected = scene.selectedId === hit.item.id;
      select(scene, hit.item.id);
      pointer.item = hit.item;
      if (wasSelected && hit.part && isPosable(hit.part)) {
        // Grab a part of the selected creation and swing it round its joint.
        pointer.mode = 'pose';
        pointer.part = hit.part;
        pointer.lastFinger = fingerAngle(hit.item, unit, hit.part.key, p.x, p.y);
        pointer.turned = 0;
        pointer.startAngle = partAngle(hit.item, hit.part);
      } else {
        pointer.mode = 'move';
        pointer.ox = p.x - hit.item.x;
        pointer.oy = p.y - hit.item.y;
      }
    } else {
      scene.selectedId = null;
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Not every browser allows capture here; tracking still works.
    }
    refreshTools();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointer || e.pointerId !== pointer.id || !pointer.item) return;
    e.preventDefault();
    const p = localPoint(e);
    if (!pointer.dragging && Math.hypot(p.x - pointer.sx, p.y - pointer.sy) > DRAG_START_PX) pointer.dragging = true;
    if (!pointer.dragging) return;
    const item = pointer.item;
    if (pointer.mode === 'pose') {
      const now = fingerAngle(item, unit, pointer.part.key, p.x, p.y);
      pointer.turned += wrap180(now - pointer.lastFinger);
      pointer.lastFinger = now;
      setPose(item, pointer.part.key, pointer.startAngle + pointer.turned);
    } else {
      item.x = p.x - pointer.ox;
      item.y = p.y - pointer.oy;
      clampItem(item);
      pointer.target = dropTargetFor(item);
    }
    dirty = true;
  });

  function endPointer(e, cancelled) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const { item, dragging, target, mode } = pointer;
    pointer = null;
    if (!item || cancelled) {
      dirty = true;
      return;
    }
    if (mode === 'pose') {
      if (dragging) sfx.boing();
      else wiggle(item);
      clampItem(item);
    } else if (dragging) {
      // Wherever the finger lets go, the dough stays put.
      if (target && findItem(scene, target.item.id)) {
        if (target.kind === 'merge') {
          mergeLumps(scene, item.id, target.item.id);
        } else {
          pressOntoGroup(scene, item.id, target.item.id, target.group);
          clampItem(target.item);
        }
        forgetAnim(item.id);
        squash(target.item, 0.4);
        sfx.squelch();
      }
    } else if (item.kind === 'lump') {
      if (isMarbled(item)) knead(item);
      squash(item, 0.3);
      sfx.squelch();
    } else {
      wiggle(item);
      sfx.click();
    }
    refreshTools();
  }

  canvas.addEventListener('pointerup', (e) => endPointer(e, false));
  canvas.addEventListener('pointercancel', (e) => endPointer(e, true));

  // ------------------------------------------------------------ loop

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0.016);
    lastT = t;
    time += dt;
    const moving = stepAnims(scene.items, dt);
    const sel = selected(scene);
    const pulsing = sel && sel.kind === 'molded';
    if (moving || dirty || pulsing) {
      draw();
      dirty = false;
    }
    requestAnimationFrame(frame);
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(backdrop, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sel = selected(scene);
    const target = pointer && pointer.target && pointer.target.item;
    const posing = pointer && pointer.mode === 'pose' && pointer.dragging ? pointer.item : null;
    for (const item of scene.items) {
      drawItem(ctx, item, unit, {
        glow: item === sel,
        target: item === target,
        handles: item === sel && item.kind === 'molded' && !(pointer && pointer.mode === 'move' && pointer.dragging),
        time,
        res: item === posing ? POSE_RES : res,
      });
    }
  }

  window.addEventListener('resize', () => {
    if (running) resize();
  });

  buildMoldButtons();

  return {
    show() {
      running = true;
      lastT = 0;
      resize();
      refreshTools();
      requestAnimationFrame(frame);
    },
    hide() {
      running = false;
      gallery.classList.add('hidden');
      scenePicker.classList.add('hidden');
    },
    // Exposed for automated checks.
    _debug: {
      scene,
      photos,
      get unit() { return unit; },
      get play() { return play; },
      get sceneId() { return sceneId; },
      handle: (id, key) => partHandle(findItem(scene, id), unit, key),
      part: (moldId, key) => MOLDS[moldId].parts.find((p) => p.key === key),
    },
  };
}
