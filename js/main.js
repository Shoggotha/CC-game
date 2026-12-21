// App shell: the main menu and switching between mini-games.

import { createPlayDough } from './playdough.js';
import { createColoring } from './coloring.js';
import { createRaceGame, drawRaceTile } from './race.js';
import { createSnowGame, drawSnowTile } from './snow.js';
import { drawPage } from './pages.js';
import { drawMoldPreview, drawLumpAt } from './render.js';
import { drawScene } from './scenes.js';
import { paletteRyb } from './color.js';
import { unlock, sfx } from './audio.js';

// Stop iPad Safari's pinch-zoom and double-tap zoom from moving the page.
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
document.addEventListener('pointerdown', unlock, { capture: true });

const screens = {
  menu: document.getElementById('menu'),
  playdough: document.getElementById('playdough'),
  coloring: document.getElementById('coloring'),
  race: document.getElementById('race'),
  snow: document.getElementById('snow'),
};

const games = {};
let current = 'menu';

function show(name) {
  if (current !== 'menu' && games[current]) games[current].hide();
  for (const [key, el] of Object.entries(screens)) el.classList.toggle('hidden', key !== name);
  current = name;
  if (name === 'menu') {
    drawTileArt();
    drawColoringTile();
    drawGameTiles();
  }
  else games[name].show();
}

games.playdough = createPlayDough(screens.playdough, { onHome: () => show('menu') });
window.__pd = games.playdough._debug;
games.coloring = createColoring(screens.coloring, { onHome: () => show('menu') });
window.__cb = games.coloring._debug;
games.race = createRaceGame(screens.race, { onHome: () => show('menu') });
window.__rc = games.race._debug;
games.snow = createSnowGame(screens.snow, { onHome: () => show('menu') });
window.__sn = games.snow._debug;

function drawGameTiles() {
  for (const c of document.querySelectorAll('.tile-art[data-game="race"]')) drawRaceTile(c);
  for (const c of document.querySelectorAll('.tile-art[data-game="snow"]')) drawSnowTile(c);
}

function drawTileArt() {
  for (const c of document.querySelectorAll('.tile-art[data-game="playdough"]')) {
    const r = c.getBoundingClientRect();
    if (r.width < 2) continue;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(r.width * d);
    c.height = Math.round(r.height * d);
    const g = c.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    const w = r.width;
    const h = r.height;
    drawScene(g, 'mat', w, h);
    const tile = (fx, fy, fw, fh, fn) => {
      g.save();
      g.translate(w * fx, h * fy);
      fn(w * fw, h * fh);
      g.restore();
    };
    tile(0.03, 0.12, 0.38, 0.78, (tw, th) => drawMoldPreview(g, 'unicorn', paletteRyb('purple'), tw, th, d));
    tile(0.4, 0.12, 0.26, 0.76, (tw, th) => drawMoldPreview(g, 'person', paletteRyb('pink'), tw, th, d));
    drawLumpAt(g, paletteRyb('blue'), w * 0.8, h * 0.66, Math.min(w, h) * 0.13, 11, d);
    drawLumpAt(g, paletteRyb('yellow'), w * 0.82, h * 0.3, Math.min(w, h) * 0.1, 29, d);
  }
}

function drawColoringTile() {
  for (const c of document.querySelectorAll('.tile-art[data-game="coloring"]')) {
    const r = c.getBoundingClientRect();
    if (r.width < 2) continue;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(r.width * d);
    c.height = Math.round(r.height * d);
    const g = c.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    const w = r.width;
    const h = r.height;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    // A few crayon colors under the unicorn page's linework.
    const blobs = [['#ffb3c6', 0.47, 0.62, 0.16], ['#c77dff', 0.6, 0.38, 0.08], ['#8fd3ff', 0.2, 0.5, 0.12], ['#ffd166', 0.66, 0.26, 0.04]];
    for (const [col, x, y, rr] of blobs) {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(w * x, h * y, w * rr, h * rr * 0.9, 0, 0, Math.PI * 2);
      g.fill();
    }
    drawPage(g, 'unicorn', w, h);
  }
}

for (const tile of document.querySelectorAll('.game-tile')) {
  tile.addEventListener('pointerup', (e) => {
    e.preventDefault();
    sfx.pop();
    show(tile.dataset.game);
  });
}

window.addEventListener('resize', () => {
  if (current === 'menu') {
    drawTileArt();
    drawColoringTile();
    drawGameTiles();
  }
});

show('menu');
