// Coloring Book mini-game: draw freehand with crayon, colored pencil, marker or
// paint; mix paint in a pot and add sparkles; erase; hold still to fill a
// section; choose a blank canvas or a coloring-book page whose linework always
// stays on top; and keep finished pages in a scrapbook to flip through.

import { PALETTE, paletteRyb, rybToRgb } from './color.js';
import { drawLumpAt } from './render.js';
import { TOOLS, TOOL_ORDER, styleStroke, strokeSegment, drawSparkles, sparklePointsAlong } from './brushes.js';
import { PAGES, drawPage } from './pages.js';
import { createPot, addToPot, emptyPot, potRgb, potIsEmpty, floodFill, dilate, maskArea } from './coloring_model.js';
import { savePage, listPages } from './scrapbook.js';
import { unlock, sfx } from './audio.js';
import { ICONS } from './icons.js';

const HOLD_MS = 1000;
const HOLD_SLOP_PX = 10;
const DRAG_START_PX = 12;
const PAGE_ASPECT = 4 / 3;

const css = (rgb, a = 1) => `rgba(${Math.round(rgb[0] * 255)},${Math.round(rgb[1] * 255)},${Math.round(rgb[2] * 255)},${a})`;

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

export function createColoring(root, { onHome }) {
  const canvas = root.querySelector('.cb-canvas');
  const ctx = canvas.getContext('2d');
  const toolBar = root.querySelector('.cb-tools');
  const rightBar = root.querySelector('.cb-right');
  const colorBar = root.querySelector('.cb-colors');
  const pagePicker = root.querySelector('.cb-pages');
  const book = root.querySelector('.cb-book');
  const flash = root.querySelector('.cb-flash');

  let tool = 'crayon';
  let colorId = 'red';
  let usePot = false;
  let sparkles = false;
  let pageId = 'blank';
  const pot = createPot();

  let W = 0;
  let H = 0;
  let dpr = 1;
  let res = 1;
  let page = { x: 0, y: 0, w: 1, h: 1 };
  let PW = 1;
  let PH = 1;
  let colorC = null;
  let strokeC = null;
  let workC = null;
  let previewC = null;
  let lineC = null;
  let wall = null;
  let wallW = 0;
  let wallH = 0;
  let running = false;
  let dirty = true;
  let pointer = null;
  let savedCount = 0;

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

  root.querySelector('.cb-home').append(
    button('home', ICONS.home, 'Back to the games menu', () => {
      sfx.click();
      onHome();
    }),
  );

  const toolButtons = {};
  for (const t of TOOL_ORDER) {
    const b = button('tool cb-tool', ICONS[t], t, () => chooseTool(t));
    b.dataset.tool = t;
    toolBar.append(b);
    toolButtons[t] = b;
  }

  const potCanvas = document.createElement('canvas');
  const potButton = button('cb-pot', '', 'Paint pot', () => {
    if (potIsEmpty(pot)) {
      sfx.boop();
      hintSwatches();
      return;
    }
    sfx.click();
    usePot = true;
    chooseTool('paint', true);
  });
  potButton.append(potCanvas);
  const rinseButton = button('tool', ICONS.rinse, 'Empty the paint pot', () => {
    if (potIsEmpty(pot)) return sfx.boop();
    emptyPot(pot);
    usePot = false;
    sfx.squelch();
    refresh();
  });
  const sparkleButton = button('tool cb-sparkle', ICONS.sparkles, 'Sparkles', () => {
    sparkles = !sparkles;
    sfx.click();
    refresh();
  });
  const pageButton = button('tool', ICONS.newPage, 'Choose a page', openPages);
  const saveButton = button('tool', ICONS.saveBook, 'Save to the scrapbook', onSave);
  const bookButton = button('tool', ICONS.book, 'Open the scrapbook', openBook);
  const badge = document.createElement('span');
  badge.className = 'badge hidden';
  bookButton.append(badge);
  rightBar.append(potButton, rinseButton, sparkleButton, pageButton, saveButton, bookButton);

  // Color swatches: tap to choose, or drag one into the paint pot.
  const swatches = {};
  for (const { id } of PALETTE) {
    const c = document.createElement('canvas');
    const b = document.createElement('button');
    b.className = 'btn pot cb-swatch';
    b.dataset.color = id;
    b.setAttribute('aria-label', `${id}`);
    b.append(c);
    colorBar.append(b);
    swatches[id] = { button: b, canvas: c };
    let drag = null;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlock();
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ghost: null };
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
        // Capture is a nicety; the drag still works without it.
      }
      b.classList.add('pressed');
    });
    b.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.ghost && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > DRAG_START_PX) {
        drag.ghost = document.createElement('div');
        drag.ghost.className = 'cb-ghost';
        drag.ghost.style.background = css(rybToRgb(paletteRyb(id)));
        root.append(drag.ghost);
      }
      if (drag.ghost) {
        drag.ghost.style.left = `${e.clientX}px`;
        drag.ghost.style.top = `${e.clientY}px`;
        potButton.classList.toggle('target', overPot(e));
      }
    });
    const end = (e, cancelled) => {
      if (!drag || e.pointerId !== drag.id) return;
      b.classList.remove('pressed');
      potButton.classList.remove('target');
      const wasDrag = Boolean(drag.ghost);
      if (drag.ghost) drag.ghost.remove();
      drag = null;
      if (cancelled) return;
      if (wasDrag) {
        if (overPot(e)) {
          addToPot(pot, paletteRyb(id));
          usePot = true;
          sfx.squelch();
          chooseTool('paint', true);
        }
        return;
      }
      colorId = id;
      usePot = false;
      sfx.click();
      if (tool === 'eraser') chooseTool('crayon', true);
      refresh();
    };
    b.addEventListener('pointerup', (e) => end(e, false));
    b.addEventListener('pointercancel', (e) => end(e, true));
  }

  function overPot(e) {
    const r = potButton.getBoundingClientRect();
    return e.clientX >= r.left - 10 && e.clientX <= r.right + 10 && e.clientY >= r.top - 10 && e.clientY <= r.bottom + 10;
  }

  function hintSwatches() {
    colorBar.classList.remove('nudge');
    void colorBar.offsetWidth;
    colorBar.classList.add('nudge');
  }

  function chooseTool(t, quiet = false) {
    tool = t;
    if (!quiet) sfx.click();
    refresh();
  }

  function currentRgb() {
    if (tool === 'paint' && usePot && !potIsEmpty(pot)) return potRgb(pot);
    return rybToRgb(paletteRyb(colorId));
  }

  // ------------------------------------------------------------ drawing the UI

  function sizeCanvas(c) {
    const r = c.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.max(1, Math.round(r.width * d));
    c.height = Math.max(1, Math.round(r.height * d));
    const g = c.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    return { g, w: r.width, h: r.height, d };
  }

  function drawSwatches() {
    for (const { id } of PALETTE) {
      const { g, w, h, d } = sizeCanvas(swatches[id].canvas);
      g.clearRect(0, 0, w, h);
      drawLumpAt(g, paletteRyb(id), w / 2, h / 2, Math.min(w, h) * 0.36, id.length * 5 + 3, d);
    }
  }

  function drawPot() {
    const { g, w, h } = sizeCanvas(potCanvas);
    g.clearRect(0, 0, w, h);
    const rgb = potRgb(pot);
    // Jar.
    g.fillStyle = 'rgba(220, 240, 255, 0.9)';
    g.strokeStyle = '#7a4b2a';
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(w * 0.16, h * 0.2, w * 0.68, h * 0.7, 12);
    g.fill();
    if (rgb) {
      g.save();
      g.clip();
      g.fillStyle = css(rgb);
      g.fillRect(0, h * 0.42, w, h);
      g.strokeStyle = css(rgb.map((v) => v * 0.75 + 0.25), 0.8);
      g.lineWidth = 3;
      g.beginPath();
      g.arc(w * 0.5, h * 0.66, w * 0.14, 0.4, Math.PI * 1.7);
      g.stroke();
      g.restore();
    }
    g.beginPath();
    g.roundRect(w * 0.16, h * 0.2, w * 0.68, h * 0.7, 12);
    g.stroke();
    g.fillStyle = '#c8956b';
    g.beginPath();
    g.roundRect(w * 0.1, h * 0.1, w * 0.8, h * 0.14, 6);
    g.fill();
    g.stroke();
  }

  async function refreshBadge() {
    savedCount = (await listPages()).length;
    badge.textContent = String(savedCount);
    badge.classList.toggle('hidden', savedCount === 0);
  }

  function refresh() {
    for (const [t, b] of Object.entries(toolButtons)) b.classList.toggle('chosen', t === tool);
    const tint = css(currentRgb());
    for (const t of ['crayon', 'pencil', 'marker', 'paint']) toolButtons[t].style.color = tint;
    for (const [id, s] of Object.entries(swatches)) s.button.classList.toggle('chosen', !(usePot && tool === 'paint') && id === colorId && tool !== 'eraser');
    potButton.classList.toggle('chosen', usePot && tool === 'paint');
    sparkleButton.classList.toggle('chosen', sparkles);
    rinseButton.classList.toggle('off', potIsEmpty(pot));
    drawPot();
    dirty = true;
  }

  // ------------------------------------------------------------ layout and layers

  function layout() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    res = Math.min(dpr, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const rel = (el) => {
      const b = el.getBoundingClientRect();
      return { left: b.left - r.left, right: b.right - r.left, top: b.top - r.top, bottom: b.bottom - r.top };
    };
    const left = rel(root.querySelector('.cb-left')).right + 14;
    const right = rel(rightBar).left - 14;
    const bottom = rel(colorBar).top - 14;
    const top = 14;
    let pw = right - left;
    let ph = pw / PAGE_ASPECT;
    if (ph > bottom - top) {
      ph = bottom - top;
      pw = ph * PAGE_ASPECT;
    }
    page = { x: left + (right - left - pw) / 2, y: top + (bottom - top - ph) / 2, w: pw, h: ph };
    return true;
  }

  function makeLayers() {
    const nw = Math.round(page.w * res);
    const nh = Math.round(page.h * res);
    const old = colorC;
    PW = nw;
    PH = nh;
    colorC = newCanvas(PW, PH);
    if (old) colorC.getContext('2d').drawImage(old, 0, 0, PW, PH);
    strokeC = newCanvas(PW, PH);
    workC = newCanvas(PW, PH);
    previewC = newCanvas(PW, PH);
    drawLinework();
  }

  function drawLinework() {
    lineC = newCanvas(PW, PH);
    drawPage(lineC.getContext('2d'), pageId, PW, PH);
    // The fill boundary map, at half resolution.
    wallW = Math.max(1, Math.round(PW / 2));
    wallH = Math.max(1, Math.round(PH / 2));
    const small = newCanvas(wallW, wallH);
    const sg = small.getContext('2d', { willReadFrequently: true });
    sg.drawImage(lineC, 0, 0, wallW, wallH);
    const d = sg.getImageData(0, 0, wallW, wallH).data;
    wall = new Uint8Array(wallW * wallH);
    for (let i = 0; i < wall.length; i++) wall[i] = d[i * 4 + 3] > 40 ? 1 : 0;
  }

  function resize() {
    if (!layout()) return;
    makeLayers();
    drawSwatches();
    drawPot();
    dirty = true;
  }

  // ------------------------------------------------------------ drawing on the page

  const toPage = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - page.x) * res, y: (e.clientY - r.top - page.y) * res };
  };

  const toolWidth = () => TOOLS[tool].width * (page.w / 860) * res;

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlock();
    if (pointer) return;
    const p = toPage(e);
    if (p.x < 0 || p.y < 0 || p.x > PW || p.y > PH) return;
    pointer = { id: e.pointerId, start: p, last: p, path: [p], t0: performance.now(), moved: false, filled: false };
    strokeC.getContext('2d').clearRect(0, 0, PW, PH);
    strokeSegment(strokeC.getContext('2d'), p, p, tool === 'eraser' ? '#000' : css(currentRgb()), toolWidth());
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Capture is a nicety; tracking still works.
    }
    dirty = true;
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointer || e.pointerId !== pointer.id || pointer.filled) return;
    e.preventDefault();
    const p = toPage(e);
    if (Math.hypot(p.x - pointer.start.x, p.y - pointer.start.y) > HOLD_SLOP_PX * res) pointer.moved = true;
    strokeSegment(strokeC.getContext('2d'), pointer.last, p, tool === 'eraser' ? '#000' : css(currentRgb()), toolWidth());
    pointer.last = p;
    pointer.path.push(p);
    dirty = true;
  });

  function endPointer(e, cancelled) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const p = pointer;
    pointer = null;
    if (!p.filled && !cancelled) commit(p.path);
    strokeC.getContext('2d').clearRect(0, 0, PW, PH);
    dirty = true;
  }
  canvas.addEventListener('pointerup', (e) => endPointer(e, false));
  canvas.addEventListener('pointercancel', (e) => endPointer(e, true));

  /** Put the pending stroke (or filled section) into the color layer. */
  function commit(path, sparklePoints = null) {
    const g = colorC.getContext('2d');
    if (tool === 'eraser') {
      g.globalCompositeOperation = 'destination-out';
      g.drawImage(strokeC, 0, 0);
    } else {
      styleStroke(workC, strokeC, tool, res);
      g.globalCompositeOperation = TOOLS[tool].blend;
      g.drawImage(workC, 0, 0);
      g.globalCompositeOperation = 'source-over';
      if (tool === 'paint' && sparkles) {
        drawSparkles(g, sparklePoints || sparklePointsAlong(path, toolWidth()), res, Math.floor(Math.random() * 1e6));
      }
    }
    g.globalCompositeOperation = 'source-over';
  }

  /** Fill the section under the held finger with the current tool. */
  function fillAt(p) {
    const sx = (p.x / PW) * wallW;
    const sy = (p.y / PH) * wallH;
    const mask0 = floodFill(wall, wallW, wallH, sx, sy);
    if (!mask0) {
      sfx.boop();
      return;
    }
    const mask = dilate(mask0, wallW, wallH, 2);
    const small = newCanvas(wallW, wallH);
    const sg = small.getContext('2d');
    const img = sg.createImageData(wallW, wallH);
    for (let i = 0; i < mask.length; i++) {
      if (mask[i]) {
        img.data[i * 4 + 3] = 255;
      }
    }
    sg.putImageData(img, 0, 0);
    const g = strokeC.getContext('2d');
    g.clearRect(0, 0, PW, PH);
    g.imageSmoothingEnabled = true;
    g.drawImage(small, 0, 0, PW, PH);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = tool === 'eraser' ? '#000' : css(currentRgb());
    g.fillRect(0, 0, PW, PH);
    g.globalCompositeOperation = 'source-over';
    let points = null;
    if (tool === 'paint' && sparkles) {
      const count = Math.min(700, Math.round(maskArea(mask0) / 60));
      points = [];
      for (let k = 0; k < count * 20 && points.length < count; k++) {
        const i = Math.floor(Math.random() * mask0.length);
        if (mask0[i]) points.push({ x: ((i % wallW) + Math.random()) * (PW / wallW), y: (Math.floor(i / wallW) + Math.random()) * (PH / wallH) });
      }
    }
    commit([p], points);
    g.clearRect(0, 0, PW, PH);
    sfx.pop();
  }

  // ------------------------------------------------------------ pages

  function openPages() {
    sfx.click();
    const grid = pagePicker.querySelector('.cb-page-grid');
    grid.innerHTML = '';
    for (const pg of PAGES) {
      const c = document.createElement('canvas');
      const b = button('scene-choice', '', pg.label, () => {
        sfx.pop();
        pageId = pg.id;
        colorC.getContext('2d').clearRect(0, 0, PW, PH);
        drawLinework();
        pagePicker.classList.add('hidden');
        dirty = true;
      });
      b.dataset.page = pg.id;
      b.classList.toggle('chosen', pg.id === pageId);
      b.append(c);
      grid.append(b);
    }
    pagePicker.classList.remove('hidden');
    for (const b of grid.children) {
      const { g, w, h } = sizeCanvas(b.querySelector('canvas'));
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w, h);
      drawPage(g, b.dataset.page, w, h);
    }
  }

  pagePicker.querySelector('.cb-pages-close').append(
    button('close', ICONS.close, 'Close pages', () => {
      sfx.click();
      pagePicker.classList.add('hidden');
    }),
  );

  // ------------------------------------------------------------ scrapbook

  function composePage() {
    const out = newCanvas(PW, PH);
    const g = out.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, PW, PH);
    g.drawImage(colorC, 0, 0);
    g.drawImage(lineC, 0, 0);
    return out;
  }

  async function onSave() {
    const url = composePage().toDataURL('image/jpeg', 0.9);
    sfx.shutter();
    flash.classList.remove('go');
    void flash.offsetWidth;
    flash.classList.add('go');
    flyToBook(url);
    await savePage(url, pageId);
    await refreshBadge();
  }

  function flyToBook(url) {
    const img = document.createElement('img');
    img.className = 'flying-photo';
    img.src = url;
    const cr = canvas.getBoundingClientRect();
    const target = bookButton.getBoundingClientRect();
    Object.assign(img.style, {
      left: `${cr.left + page.x}px`,
      top: `${cr.top + page.y}px`,
      width: `${page.w}px`,
      height: `${page.h}px`,
    });
    root.append(img);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const s = target.width / page.w;
        const dx = target.left + target.width / 2 - (cr.left + page.x + page.w / 2);
        const dy = target.top + target.height / 2 - (cr.top + page.y + page.h / 2);
        img.style.transform = `translate(${dx}px, ${dy}px) scale(${s}) rotate(-8deg)`;
        img.style.opacity = '0.2';
      });
    });
    setTimeout(() => img.remove(), 900);
  }

  let bookPages = [];
  let bookIndex = 0;
  const bookImg = book.querySelector('.cb-book-page');
  const bookSheet = book.querySelector('.cb-book-sheet');
  const bookCount = book.querySelector('.cb-book-count');

  function showBookPage(dir = 0) {
    book.classList.toggle('empty', bookPages.length === 0);
    if (!bookPages.length) {
      bookCount.textContent = '';
      return;
    }
    const swap = () => {
      bookImg.src = bookPages[bookIndex].url;
      bookCount.textContent = `${bookIndex + 1} / ${bookPages.length}`;
    };
    if (!dir) {
      swap();
      return;
    }
    // Turn the page: fold the old one away, then open the new one.
    bookSheet.classList.remove('turn-in-left', 'turn-in-right');
    bookSheet.classList.add(dir > 0 ? 'turn-out-left' : 'turn-out-right');
    setTimeout(() => {
      swap();
      bookSheet.classList.remove('turn-out-left', 'turn-out-right');
      void bookSheet.offsetWidth;
      bookSheet.classList.add(dir > 0 ? 'turn-in-left' : 'turn-in-right');
    }, 220);
  }

  function turn(dir) {
    const next = bookIndex + dir;
    if (next < 0 || next >= bookPages.length) {
      sfx.boop();
      return;
    }
    bookIndex = next;
    sfx.swish();
    showBookPage(dir);
  }

  async function openBook() {
    sfx.click();
    bookPages = await listPages();
    bookIndex = Math.max(0, bookPages.length - 1);
    book.classList.remove('hidden');
    showBookPage(0);
  }

  book.querySelector('.cb-book-close').append(
    button('close', ICONS.close, 'Close the scrapbook', () => {
      sfx.click();
      book.classList.add('hidden');
    }),
  );
  book.querySelector('.cb-book-prev').append(button('tool', ICONS.back, 'Previous page', () => turn(-1)));
  book.querySelector('.cb-book-next').append(button('tool flip-x', ICONS.back, 'Next page', () => turn(1)));
  book.querySelector('.cb-book-empty').innerHTML = ICONS.book;
  {
    let sx = null;
    bookSheet.addEventListener('pointerdown', (e) => {
      sx = e.clientX;
    });
    bookSheet.addEventListener('pointerup', (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx;
      sx = null;
      if (Math.abs(dx) > 60) turn(dx < 0 ? 1 : -1);
    });
  }

  // ------------------------------------------------------------ loop

  function draw(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f3e2c9';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = 'rgba(90, 60, 30, 0.25)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(page.x, page.y, page.w, page.h);
    ctx.restore();
    const pending = pointer && !pointer.filled;
    if (pending && tool === 'eraser') {
      const g = previewC.getContext('2d');
      g.globalCompositeOperation = 'copy';
      g.drawImage(colorC, 0, 0);
      g.globalCompositeOperation = 'destination-out';
      g.drawImage(strokeC, 0, 0);
      g.globalCompositeOperation = 'source-over';
      ctx.drawImage(previewC, page.x, page.y, page.w, page.h);
    } else {
      ctx.drawImage(colorC, page.x, page.y, page.w, page.h);
      if (pending) {
        styleStroke(workC, strokeC, tool, res);
        ctx.globalCompositeOperation = TOOLS[tool].blend;
        ctx.drawImage(workC, page.x, page.y, page.w, page.h);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    // The page's linework always stays on top.
    ctx.drawImage(lineC, page.x, page.y, page.w, page.h);
    // A ring fills in while a finger is held still, then the section fills.
    if (pending && !pointer.moved) {
      const t = (now - pointer.t0) / HOLD_MS;
      if (t > 0.2) {
        const cx = page.x + pointer.start.x / res;
        const cy = page.y + pointer.start.y / res;
        ctx.save();
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = tool === 'eraser' ? '#9a8a7a' : css(currentRgb());
        ctx.beginPath();
        ctx.arc(cx, cy, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, (t - 0.2) / 0.8));
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function frame(now) {
    if (!running) return;
    if (pointer && !pointer.filled && !pointer.moved && now - pointer.t0 >= HOLD_MS) {
      pointer.filled = true;
      fillAt(pointer.start);
      dirty = true;
    }
    if (dirty || (pointer && !pointer.moved && !pointer.filled)) {
      draw(now);
      dirty = false;
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', () => {
    if (running) resize();
  });

  return {
    show() {
      running = true;
      resize();
      refresh();
      refreshBadge();
      requestAnimationFrame(frame);
    },
    hide() {
      running = false;
      pagePicker.classList.add('hidden');
      book.classList.add('hidden');
    },
    _debug: {
      get page() { return page; },
      get state() { return { tool, colorId, usePot, sparkles, pageId, pot: pot.portions.length }; },
      pixelAt(x, y) {
        const probe = newCanvas(1, 1);
        const g = probe.getContext('2d', { willReadFrequently: true });
        g.drawImage(colorC, Math.round(x * res), Math.round(y * res), 1, 1, 0, 0, 1, 1);
        return Array.from(g.getImageData(0, 0, 1, 1).data);
      },
    },
  };
}
