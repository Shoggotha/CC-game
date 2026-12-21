// Backgrounds for the Play-Dough table, drawn in code. Each scene keeps its
// lower half open as ground for the dough creations.

const TAU = Math.PI * 2;

export const SCENES = [
  { id: 'mat', label: 'Play mat' },
  { id: 'forest', label: 'Forest' },
  { id: 'lake', label: 'Lake' },
  { id: 'living', label: 'Living room' },
  { id: 'house', label: 'Outside a house' },
  { id: 'playground', label: 'Playground' },
  { id: 'carnival', label: 'Carnival' },
];

/** Paint scene `id` over a w x h CSS-pixel area. */
export function drawScene(ctx, id, w, h) {
  ctx.save();
  (PAINTERS[id] || PAINTERS.mat)(ctx, w, h, Math.min(w, h) / 800);
  ctx.restore();
}

// ---------------------------------------------------------------- helpers

function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

function fillRect(ctx, x, y, w, h, style) {
  ctx.fillStyle = style;
  ctx.fillRect(x, y, w, h);
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function rrect(ctx, x, y, w, h, r, color, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function sky(ctx, w, h, horizon, top = '#9fd8ff', bottom = '#e6f6ff') {
  fillRect(ctx, 0, 0, w, horizon + 2, vgrad(ctx, 0, horizon, [top, bottom]));
}

function ground(ctx, w, h, y, top, bottom) {
  fillRect(ctx, 0, y, w, h - y, vgrad(ctx, y, h, [top, bottom]));
}

function cloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * s, 22 * s, 0, 0, TAU);
  ctx.ellipse(x - 34 * s, y + 6 * s, 28 * s, 17 * s, 0, 0, TAU);
  ctx.ellipse(x + 36 * s, y + 7 * s, 30 * s, 16 * s, 0, 0, TAU);
  ctx.ellipse(x + 6 * s, y - 16 * s, 28 * s, 20 * s, 0, 0, TAU);
  ctx.fill();
}

function sun(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(255, 220, 90, 0.35)';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6, 0, TAU);
  ctx.fill();
  circle(ctx, x, y, r, '#ffd93d');
}

function hills(ctx, w, y, amp, color, phase = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, y + amp * 2);
  for (let x = 0; x <= w; x += 10) ctx.lineTo(x, y - Math.sin(x / (w * 0.18) + phase) * amp - amp * 0.4);
  ctx.lineTo(w, y + amp * 3);
  ctx.closePath();
  ctx.fill();
}

function tree(ctx, x, y, s, leaf = '#3fa34d', trunk = '#8a5a3b') {
  rrect(ctx, x - 9 * s, y - 60 * s, 18 * s, 62 * s, 8 * s, trunk);
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.arc(x, y - 92 * s, 40 * s, 0, TAU);
  ctx.arc(x - 30 * s, y - 70 * s, 30 * s, 0, TAU);
  ctx.arc(x + 30 * s, y - 70 * s, 30 * s, 0, TAU);
  ctx.arc(x, y - 124 * s, 28 * s, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(x - 12 * s, y - 104 * s, 18 * s, 0, TAU);
  ctx.fill();
}

function flower(ctx, x, y, s, petal) {
  ctx.strokeStyle = '#3f9b4a';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 18 * s);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    circle(ctx, x + Math.cos(a) * 6 * s, y - 22 * s + Math.sin(a) * 6 * s, 5 * s, petal);
  }
  circle(ctx, x, y - 22 * s, 4 * s, '#ffd93d');
}

function grassTufts(ctx, w, h, y0, color, s, seed = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const x = ((Math.sin(i * 12.9898 + seed) * 43758.5453) % 1 + 1) % 1 * w;
    const y = y0 + (((Math.sin(i * 78.233 + seed) * 12345.678) % 1 + 1) % 1) * (h - y0);
    for (const d of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(x + d * s, y);
      ctx.lineTo(x + d * 1.6 * s, y - 10 * s);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- scenes

const PAINTERS = {
  mat(ctx, w, h) {
    fillRect(ctx, 0, 0, w, h, vgrad(ctx, 0, h, ['#fff3dc', '#ffe2bf']));
    const step = 46;
    ctx.fillStyle = 'rgba(255, 190, 140, 0.28)';
    for (let y = step / 2; y < h; y += step) {
      for (let x = ((y / step) % 2) * (step / 2) + step / 4; x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, TAU);
        ctx.fill();
      }
    }
  },

  forest(ctx, w, h, s) {
    const horizon = h * 0.46;
    sky(ctx, w, h, horizon, '#a8dcff', '#e9f8ff');
    cloud(ctx, w * 0.3, h * 0.12, s);
    hills(ctx, w, horizon, 26 * s, '#7cc483', 0.5);
    for (let i = 0; i < 9; i++) tree(ctx, w * (0.06 + i * 0.11), horizon + 18 * s, 0.75 * s, i % 2 ? '#3d8f48' : '#4aa357');
    ground(ctx, w, h, horizon + 14 * s, '#8fd16a', '#5fae45');
    grassTufts(ctx, w, h, horizon + 30 * s, '#4f9a3a', s, 3);
    tree(ctx, w * 0.02, h * 0.98, 1.7 * s, '#358a40');
    tree(ctx, w * 0.98, h * 0.94, 1.6 * s, '#3d9748');
    for (const [fx, fy] of [[0.22, 0.7], [0.75, 0.62], [0.55, 0.88]]) {
      const x = w * fx;
      const y = h * fy;
      rrect(ctx, x - 5 * s, y - 16 * s, 10 * s, 18 * s, 4 * s, '#fff4e0');
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.ellipse(x, y - 16 * s, 16 * s, 11 * s, 0, Math.PI, 0);
      ctx.fill();
      circle(ctx, x - 6 * s, y - 21 * s, 2.6 * s, '#fff');
      circle(ctx, x + 5 * s, y - 19 * s, 2.2 * s, '#fff');
    }
    for (let i = 0; i < 10; i++) flower(ctx, w * (0.1 + i * 0.085), h * (0.62 + (i % 3) * 0.1), s, ['#ff8fab', '#ffd166', '#c77dff'][i % 3]);
  },

  lake(ctx, w, h, s) {
    const horizon = h * 0.36;
    sky(ctx, w, h, horizon, '#8fd3ff', '#e5f7ff');
    sun(ctx, w * 0.8, h * 0.12, 36 * s);
    cloud(ctx, w * 0.25, h * 0.1, 0.9 * s);
    hills(ctx, w, horizon, 22 * s, '#89c9a0', 1.3);
    const shore = h * 0.68;
    fillRect(ctx, 0, horizon + 10 * s, w, shore - horizon, vgrad(ctx, horizon, shore, ['#7cc6f0', '#4a9fde']));
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const x = w * ((i * 0.37) % 1);
      const y = horizon + 30 * s + (i % 5) * (shore - horizon - 50 * s) / 5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 20 * s, y - 6 * s, x + 40 * s, y);
      ctx.stroke();
    }
    for (const [lx, ly] of [[0.18, 0.56], [0.3, 0.62], [0.68, 0.5]]) {
      ctx.fillStyle = '#4caf50';
      ctx.beginPath();
      ctx.ellipse(w * lx, h * ly, 22 * s, 9 * s, 0, 0.3, TAU - 0.1);
      ctx.lineTo(w * lx, h * ly);
      ctx.fill();
    }
    // A duck.
    const dx = w * 0.5;
    const dy = h * 0.5;
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath();
    ctx.ellipse(dx, dy, 24 * s, 13 * s, 0, 0, TAU);
    ctx.fill();
    circle(ctx, dx + 18 * s, dy - 16 * s, 10 * s, '#ffd93d');
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.ellipse(dx + 30 * s, dy - 14 * s, 7 * s, 3.5 * s, 0, 0, TAU);
    ctx.fill();
    circle(ctx, dx + 21 * s, dy - 18 * s, 2 * s, '#333');
    ground(ctx, w, h, shore, '#f3dca2', '#a8d97f');
    ctx.strokeStyle = '#5c9e45';
    ctx.lineWidth = 4 * s;
    for (let i = 0; i < 8; i++) {
      const x = i < 4 ? w * (0.02 + i * 0.03) : w * (0.88 + (i - 4) * 0.03);
      ctx.beginPath();
      ctx.moveTo(x, shore + 8 * s);
      ctx.lineTo(x + 4 * s, shore - 60 * s);
      ctx.stroke();
      rrect(ctx, x, shore - 64 * s, 8 * s, 18 * s, 4 * s, '#8a5a3b');
    }
  },

  living(ctx, w, h, s) {
    const floor = h * 0.58;
    fillRect(ctx, 0, 0, w, floor, '#ffe6cc');
    ctx.fillStyle = 'rgba(255, 190, 150, 0.22)';
    for (let x = 0; x < w; x += 60 * s) ctx.fillRect(x, 0, 26 * s, floor);
    // Window with curtains.
    const wx = w * 0.5 - 110 * s;
    rrect(ctx, wx, h * 0.07, 220 * s, 150 * s, 10 * s, '#bfe7ff', '#ffffff');
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(wx + 110 * s, h * 0.07);
    ctx.lineTo(wx + 110 * s, h * 0.07 + 150 * s);
    ctx.stroke();
    cloud(ctx, wx + 70 * s, h * 0.07 + 50 * s, 0.5 * s);
    rrect(ctx, wx - 36 * s, h * 0.05, 50 * s, 190 * s, 16 * s, '#ef476f');
    rrect(ctx, wx + 206 * s, h * 0.05, 50 * s, 190 * s, 16 * s, '#ef476f');
    // Picture frame.
    rrect(ctx, w * 0.12, h * 0.12, 90 * s, 70 * s, 6 * s, '#fff8e7', '#b07d4f');
    ctx.fillStyle = '#8fd16a';
    ctx.beginPath();
    ctx.ellipse(w * 0.12 + 40 * s, h * 0.12 + 66 * s, 40 * s, 22 * s, 0, Math.PI, 0);
    ctx.fill();
    circle(ctx, w * 0.12 + 62 * s, h * 0.12 + 22 * s, 10 * s, '#ffd93d');
    // Sofa.
    const sy = floor - 70 * s;
    rrect(ctx, w * 0.62, sy - 40 * s, 240 * s, 70 * s, 22 * s, '#5aa9e6');
    rrect(ctx, w * 0.62 - 16 * s, sy, 272 * s, 60 * s, 22 * s, '#4d96d1');
    // Lamp.
    rrect(ctx, w * 0.08, floor - 120 * s, 8 * s, 120 * s, 4 * s, '#b07d4f');
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(w * 0.08 - 30 * s, floor - 120 * s);
    ctx.lineTo(w * 0.08 + 38 * s, floor - 120 * s);
    ctx.lineTo(w * 0.08 + 20 * s, floor - 170 * s);
    ctx.lineTo(w * 0.08 - 12 * s, floor - 170 * s);
    ctx.fill();
    // Wooden floor and a rug.
    fillRect(ctx, 0, floor, w, h - floor, vgrad(ctx, floor, h, ['#d9a066', '#c08048']));
    ctx.strokeStyle = 'rgba(120, 70, 30, 0.25)';
    ctx.lineWidth = 2;
    for (let y = floor + 30 * s; y < h; y += 34 * s) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffb3c6';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.8, w * 0.32, h * 0.12, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6 * s;
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.8, w * 0.27, h * 0.09, 0, 0, TAU);
    ctx.stroke();
  },

  house(ctx, w, h, s) {
    const horizon = h * 0.52;
    sky(ctx, w, h, horizon);
    sun(ctx, w * 0.12, h * 0.12, 34 * s);
    cloud(ctx, w * 0.75, h * 0.1, s);
    // House.
    const hx = w * 0.5;
    const base = horizon + 20 * s;
    rrect(ctx, hx - 130 * s, base - 170 * s, 260 * s, 170 * s, 10 * s, '#fff1c1');
    ctx.fillStyle = '#e76f51';
    ctx.beginPath();
    ctx.moveTo(hx - 160 * s, base - 160 * s);
    ctx.lineTo(hx, base - 270 * s);
    ctx.lineTo(hx + 160 * s, base - 160 * s);
    ctx.closePath();
    ctx.fill();
    rrect(ctx, hx - 26 * s, base - 90 * s, 52 * s, 90 * s, 12 * s, '#8338ec');
    circle(ctx, hx + 14 * s, base - 44 * s, 4 * s, '#ffd166');
    for (const wx of [-90, 50]) {
      rrect(ctx, hx + wx * s, base - 140 * s, 44 * s, 40 * s, 6 * s, '#bfe7ff', '#ffffff');
    }
    rrect(ctx, hx + 70 * s, base - 260 * s, 30 * s, 60 * s, 4 * s, '#b5523b');
    // Lawn, path and fence.
    ground(ctx, w, h, base, '#98d872', '#6fbf52');
    ctx.fillStyle = '#f2d4a4';
    ctx.beginPath();
    ctx.moveTo(hx - 24 * s, base);
    ctx.lineTo(hx + 24 * s, base);
    ctx.lineTo(hx + 90 * s, h);
    ctx.lineTo(hx - 90 * s, h);
    ctx.fill();
    for (let x = 6 * s; x < w; x += 34 * s) {
      if (Math.abs(x - hx) < 70 * s) continue;
      rrect(ctx, x, base - 50 * s, 20 * s, 58 * s, 8 * s, '#ffffff');
    }
    fillRect(ctx, 0, base - 34 * s, hx - 70 * s, 8 * s, '#ffffff');
    fillRect(ctx, hx + 70 * s, base - 34 * s, w, 8 * s, '#ffffff');
    for (let i = 0; i < 12; i++) flower(ctx, i < 6 ? w * (0.04 + i * 0.05) : w * (0.66 + (i - 6) * 0.055), base + 14 * s, s, ['#ff6b6b', '#ffd166', '#c77dff'][i % 3]);
  },

  playground(ctx, w, h, s) {
    const horizon = h * 0.5;
    sky(ctx, w, h, horizon);
    cloud(ctx, w * 0.2, h * 0.12, s);
    cloud(ctx, w * 0.7, h * 0.08, 0.8 * s);
    ground(ctx, w, h, horizon, '#a3dc7a', '#79c25a');
    const base = horizon + 30 * s;
    // Swing set.
    const sx = w * 0.2;
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 10 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 100 * s, base);
    ctx.lineTo(sx - 70 * s, base - 190 * s);
    ctx.lineTo(sx + 70 * s, base - 190 * s);
    ctx.lineTo(sx + 100 * s, base);
    ctx.stroke();
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 3 * s;
    for (const dx of [-35, 35]) {
      ctx.beginPath();
      ctx.moveTo(sx + (dx - 14) * s, base - 190 * s);
      ctx.lineTo(sx + (dx - 14) * s, base - 60 * s);
      ctx.moveTo(sx + (dx + 14) * s, base - 190 * s);
      ctx.lineTo(sx + (dx + 14) * s, base - 60 * s);
      ctx.stroke();
      rrect(ctx, sx + (dx - 20) * s, base - 64 * s, 40 * s, 10 * s, 4 * s, '#ffd166');
    }
    // Slide.
    const lx = w * 0.72;
    ctx.strokeStyle = '#3a86ff';
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(lx, base);
    ctx.lineTo(lx, base - 170 * s);
    ctx.moveTo(lx + 40 * s, base);
    ctx.lineTo(lx + 40 * s, base - 170 * s);
    ctx.stroke();
    ctx.lineWidth = 5 * s;
    for (let y = base - 20 * s; y > base - 170 * s; y -= 28 * s) {
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(lx + 40 * s, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(lx + 40 * s, base - 170 * s);
    ctx.quadraticCurveTo(lx + 120 * s, base - 120 * s, lx + 170 * s, base - 8 * s);
    ctx.lineTo(lx + 200 * s, base - 8 * s);
    ctx.quadraticCurveTo(lx + 140 * s, base - 150 * s, lx + 40 * s, base - 196 * s);
    ctx.fill();
    rrect(ctx, lx - 10 * s, base - 200 * s, 60 * s, 30 * s, 8 * s, '#3a86ff');
    // Sandbox.
    rrect(ctx, w * 0.42, base + 40 * s, 170 * s, 70 * s, 16 * s, '#b07d4f');
    rrect(ctx, w * 0.42 + 10 * s, base + 48 * s, 150 * s, 54 * s, 12 * s, '#f6d98b');
    grassTufts(ctx, w, h, base + 20 * s, '#5aa83f', s, 7);
  },

  carnival(ctx, w, h, s) {
    const horizon = h * 0.55;
    fillRect(ctx, 0, 0, w, horizon, vgrad(ctx, 0, horizon, ['#3a2a7a', '#a24ea8', '#ff9f7a']));
    for (let i = 0; i < 30; i++) {
      const x = ((i * 97.3) % 100) / 100 * w;
      const y = ((i * 53.7) % 100) / 100 * horizon * 0.5;
      circle(ctx, x, y, 2 * s, 'rgba(255,255,255,0.85)');
    }
    // Ferris wheel.
    const fx = w * 0.24;
    const fy = horizon - 150 * s;
    const R = 120 * s;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6 * s;
    ctx.beginPath();
    ctx.arc(fx, fy, R, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 3 * s;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(a) * R, fy + Math.sin(a) * R);
      ctx.stroke();
      rrect(ctx, fx + Math.cos(a) * R - 14 * s, fy + Math.sin(a) * R, 28 * s, 22 * s, 6 * s, ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0'][i % 4]);
    }
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(fx - 60 * s, horizon + 10 * s);
    ctx.lineTo(fx, fy);
    ctx.lineTo(fx + 60 * s, horizon + 10 * s);
    ctx.stroke();
    // Striped tent.
    const tx = w * 0.72;
    const ty = horizon + 10 * s;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ef233c';
      ctx.beginPath();
      ctx.moveTo(tx - 120 * s + i * 30 * s, ty);
      ctx.lineTo(tx - 120 * s + (i + 1) * 30 * s, ty);
      ctx.lineTo(tx, ty - 190 * s);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(tx, ty - 190 * s);
    ctx.lineTo(tx + 30 * s, ty - 205 * s);
    ctx.lineTo(tx, ty - 220 * s);
    ctx.fill();
    // Lights across the top.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.06);
    ctx.quadraticCurveTo(w / 2, h * 0.2, w, h * 0.06);
    ctx.stroke();
    for (let i = 1; i < 18; i++) {
      const t = i / 18;
      const x = t * w;
      const y = (1 - t) * (1 - t) * h * 0.06 + 2 * (1 - t) * t * h * 0.2 + t * t * h * 0.06;
      circle(ctx, x, y + 6 * s, 6 * s, ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0'][i % 4]);
    }
    ground(ctx, w, h, horizon, '#f0cf8f', '#e2b56c');
    for (let i = 0; i < 60; i++) {
      const x = ((i * 61.7) % 100) / 100 * w;
      const y = horizon + 10 * s + (((i * 37.1) % 100) / 100) * (h - horizon);
      circle(ctx, x, y, 3 * s, ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#c77dff'][i % 5]);
    }
    // Balloons.
    for (const [bx, by, c] of [[0.48, 0.2, '#ef476f'], [0.53, 0.16, '#ffd166'], [0.57, 0.22, '#4cc9f0']]) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * bx, h * by + 26 * s);
      ctx.lineTo(w * 0.53, h * 0.42);
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(w * bx, h * by, 20 * s, 26 * s, 0, 0, TAU);
      ctx.fill();
    }
  },
};
