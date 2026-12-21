// Coloring Book drawing tools. A stroke is first drawn as a smooth solid line;
// each tool then shapes it with its own paper grain, so a crayon catches the
// paper's tooth, a colored pencil leaves fine streaks, a marker is see-through
// and darkens where strokes cross, and paint is thick and opaque.

export const TOOLS = {
  crayon: { width: 15, grain: 'crayon', blend: 'source-over' },
  pencil: { width: 7, grain: 'pencil', blend: 'source-over' },
  marker: { width: 22, grain: 'marker', blend: 'multiply' },
  paint: { width: 32, grain: 'paint', blend: 'source-over' },
  eraser: { width: 38, grain: null, blend: 'destination-out' },
};

export const TOOL_ORDER = ['crayon', 'pencil', 'marker', 'paint', 'eraser'];

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function tile(size, fn) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  fn(img.data, size);
  g.putImageData(img, 0, 0);
  return c;
}

/** Smooth noise in 0..1 from a random lattice, wrapping at `size`. */
function valueNoise(size, cell, rand) {
  const n = Math.ceil(size / cell);
  const lattice = Array.from({ length: n * n }, () => rand());
  return (x, y) => {
    const gx = x / cell;
    const gy = y / cell;
    const x0 = Math.floor(gx) % n;
    const y0 = Math.floor(gy) % n;
    const x1 = (x0 + 1) % n;
    const y1 = (y0 + 1) % n;
    const fx = gx - Math.floor(gx);
    const fy = gy - Math.floor(gy);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = lattice[y0 * n + x0] + (lattice[y0 * n + x1] - lattice[y0 * n + x0]) * sx;
    const b = lattice[y1 * n + x0] + (lattice[y1 * n + x1] - lattice[y1 * n + x0]) * sx;
    return a + (b - a) * sy;
  };
}

const grainTiles = {};

/** The alpha grain tile for a tool: white pixels whose alpha shapes the stroke. */
function grainTile(kind) {
  if (grainTiles[kind]) return grainTiles[kind];
  const rand = rng(kind.length * 97 + 13);
  const size = 128;
  let c;
  if (kind === 'crayon') {
    const coarse = valueNoise(size, 6, rand);
    const fine = valueNoise(size, 2, rand);
    c = tile(size, (d) => {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const v = coarse(x, y) * 0.55 + fine(x, y) * 0.3 + rand() * 0.15;
          const a = v > 0.3 ? 232 + rand() * 23 : v * 160;
          const i = (y * size + x) * 4;
          d[i] = d[i + 1] = d[i + 2] = 255;
          d[i + 3] = a;
        }
      }
    });
  } else if (kind === 'pencil') {
    const fine = valueNoise(size, 2, rand);
    c = tile(size, (d) => {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const streak = 0.5 + 0.5 * Math.sin((x + y) * 1.4 + fine(x, y) * 4);
          const v = streak * 0.5 + fine(x, y) * 0.35 + rand() * 0.15;
          const i = (y * size + x) * 4;
          d[i] = d[i + 1] = d[i + 2] = 255;
          d[i + 3] = 60 + v * 170;
        }
      }
    });
  } else if (kind === 'marker') {
    c = tile(size, (d) => {
      for (let i = 0; i < size * size; i++) {
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255;
        d[i * 4 + 3] = 205 + rand() * 12;
      }
    });
  } else {
    c = tile(size, (d) => {
      for (let i = 0; i < size * size; i++) {
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255;
        d[i * 4 + 3] = 255;
      }
    });
  }
  grainTiles[kind] = c;
  return c;
}

let streakTile = null;
/** Faint bristle streaks laid over paint. */
function paintStreaks() {
  if (streakTile) return streakTile;
  const rand = rng(7);
  const size = 128;
  const wave = valueNoise(size, 16, rand);
  streakTile = tile(size, (d) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = 0.5 + 0.5 * Math.sin(y * 0.9 + wave(x, y) * 6);
        const i = (y * size + x) * 4;
        const light = v > 0.5;
        d[i] = d[i + 1] = d[i + 2] = light ? 255 : 0;
        d[i + 3] = Math.abs(v - 0.5) * 50;
      }
    }
  });
  return streakTile;
}

/**
 * Shape the solid stroke in `stroke` with the tool's grain into `out`
 * (both page-sized canvases). `scale` is device pixels per CSS pixel, so the
 * grain keeps its size on any screen.
 */
export function styleStroke(out, stroke, tool, scale) {
  const g = out.getContext('2d');
  g.globalCompositeOperation = 'copy';
  g.drawImage(stroke, 0, 0);
  const t = TOOLS[tool];
  if (t.grain) {
    const pat = g.createPattern(grainTile(t.grain), 'repeat');
    pat.setTransform(new DOMMatrix().scale(scale));
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = pat;
    g.fillRect(0, 0, out.width, out.height);
  }
  if (tool === 'paint') {
    const pat = g.createPattern(paintStreaks(), 'repeat');
    pat.setTransform(new DOMMatrix().scale(scale));
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = pat;
    g.fillRect(0, 0, out.width, out.height);
  }
  g.globalCompositeOperation = 'source-over';
  return out;
}

/** Draw one solid segment of a stroke. */
export function strokeSegment(g, a, b, color, width) {
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.stroke();
}

/** Glitter for sparkly paint: white and gold specks and little stars at points. */
export function drawSparkles(g, points, scale, seed = 1) {
  const rand = rng(seed);
  g.save();
  g.globalCompositeOperation = 'source-over';
  for (const p of points) {
    const r = (1 + rand() * 2.2) * scale;
    const gold = rand() < 0.35;
    g.fillStyle = gold ? 'rgba(255, 215, 90, 0.95)' : 'rgba(255, 255, 255, 0.95)';
    if (rand() < 0.25) {
      // A four-point twinkle.
      const s = r * 2.6;
      g.beginPath();
      g.moveTo(p.x, p.y - s);
      g.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
      g.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
      g.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
      g.quadraticCurveTo(p.x, p.y, p.x, p.y - s);
      g.fill();
    } else {
      g.beginPath();
      g.arc(p.x, p.y, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

/** Points scattered along a stroke's path, for its sparkles. */
export function sparklePointsAlong(path, width, rand = Math.random) {
  const out = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.round(len / (width * 0.45)));
    for (let k = 0; k < n; k++) {
      const t = rand();
      const ang = rand() * Math.PI * 2;
      const d = rand() * width * 0.42;
      out.push({ x: a.x + (b.x - a.x) * t + Math.cos(ang) * d, y: a.y + (b.y - a.y) * t + Math.sin(ang) * d });
    }
  }
  if (path.length === 1) {
    for (let k = 0; k < 4; k++) {
      const ang = rand() * Math.PI * 2;
      const d = rand() * width * 0.42;
      out.push({ x: path[0].x + Math.cos(ang) * d, y: path[0].y + Math.sin(ang) * d });
    }
  }
  return out;
}
