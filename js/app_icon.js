// The home-screen icon: Marshmallow's face in his purple hat on a warm,
// snowy background. Drawn in code like the rest of the game; tools/app_icon.html
// renders it to the PNG files in icons/.

import { drawLion } from './snow.js';

/** Draw the icon into a square `size` pixels wide. iOS rounds the corners itself. */
export function drawAppIcon(g, size) {
  const bg = g.createRadialGradient(size * 0.5, size * 0.42, size * 0.05, size * 0.5, size * 0.5, size * 0.75);
  bg.addColorStop(0, '#fff3dc');
  bg.addColorStop(1, '#c9b3ff');
  g.fillStyle = bg;
  g.fillRect(0, 0, size, size);
  // A few snowflakes.
  g.fillStyle = 'rgba(255, 255, 255, 0.9)';
  for (const [x, y, r] of [[0.12, 0.16, 0.022], [0.86, 0.12, 0.018], [0.9, 0.62, 0.02], [0.08, 0.7, 0.016], [0.74, 0.3, 0.012], [0.2, 0.42, 0.012]]) {
    g.beginPath();
    g.arc(size * x, size * y, size * r, 0, Math.PI * 2);
    g.fill();
  }
  // Marshmallow, drawn large so his face and hat fill the icon.
  const h = size * 1.15;
  const s = h / 10;
  const headY = size * 0.56;
  drawLion(g, size * 0.5 - 0.3 * s, headY + 7.15 * s, h, { facing: 1, time: 0 });
}
