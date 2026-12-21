// Mold shapes for the Play-Dough mini-game. Pure data, in local units where a
// person is about 160 units tall and +y points down.
//
// A mold is a list of parts drawn in order. A part rotates about its pivot.
// A part with a `range` (degrees, [min, max]) can be posed by dragging it;
// `spin: true` lets it turn all the way round (car wheels).
//
// Every dough shape belongs to a color group (`group` on the shape, else on
// the part, else the part key). Pressing dough onto a creation recolors the
// whole group it lands on, so both legs or all the hair change together.
// A dough shape marked `feature` (a horn, ear, spike or fin) is rounded on its
// own, at its own thickness, and rides on the dough beneath it, so it keeps a
// crisp edge instead of sinking into the soft dome of the part around it. Shapes with `detail` are flat marks such as eyes,
// drawn on top of the smooth dough. `shade` darkens (negative) or lightens (positive) the dough
// while a group still has the creation's own dough.

const DARK = -0.62;

const eye = (x, y, r = 3.6) => ({ t: 'circle', x, y, r, shade: DARK, detail: true });
const cheek = (x, y, r = 4.5) => ({ t: 'circle', x, y, r, shade: 0.35, detail: true });
const smile = (x, y, r = 9, w = 3) => ({ t: 'arc', x, y, r, a0: 0.2, a1: 0.8, w, shade: DARK, detail: true });

export const MOLDS = {
  // Toy proportions, after the art direction sheet: big heads, short chunky
  // limbs, and a few crisp features.
  person: {
    parts: [
      {
        key: 'legL', group: 'legs', pivot: [-10, 24], range: [-40, 85],
        shapes: [
          { t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 24, w: 19 },
          { t: 'ellipse', group: 'shoes', x: -3, y: 29, rx: 13, ry: 8, shade: -0.3, feature: true },
        ],
      },
      {
        key: 'legR', group: 'legs', pivot: [10, 24], range: [-85, 40],
        shapes: [
          { t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 24, w: 19 },
          { t: 'ellipse', group: 'shoes', x: 3, y: 29, rx: 13, ry: 8, shade: -0.3, feature: true },
        ],
      },
      {
        key: 'body', pivot: [0, 0],
        shapes: [
          { t: 'poly', pts: [[-19, -24], [19, -24], [26, 24], [-26, 24]], round: 11 },
          { t: 'circle', x: 0, y: -10, r: 2.8, shade: 0.45, detail: true },
          { t: 'circle', x: 0, y: 3, r: 2.8, shade: 0.45, detail: true },
        ],
      },
      {
        key: 'armL', group: 'arms', pivot: [-19, -18], range: [-30, 170],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: -3, y2: 24, w: 13 }, { t: 'circle', x: -3, y: 28, r: 8.5 }],
      },
      {
        key: 'armR', group: 'arms', pivot: [19, -18], range: [-170, 30],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 3, y2: 24, w: 13 }, { t: 'circle', x: 3, y: 28, r: 8.5 }],
      },
      {
        key: 'head', pivot: [0, -24], range: [-25, 25],
        shapes: [
          { t: 'circle', x: -29, y: -27, r: 6 },
          { t: 'circle', x: 29, y: -27, r: 6 },
          { t: 'circle', x: 0, y: -30, r: 30 },
          { t: 'ellipse', group: 'hair', x: 0, y: -51, rx: 29, ry: 14, shade: -0.25, feature: true },
          { t: 'circle', group: 'hair', x: -25, y: -42, r: 9, shade: -0.25, feature: true },
          { t: 'circle', group: 'hair', x: 25, y: -42, r: 9, shade: -0.25, feature: true },
          eye(-10, -27, 4), eye(10, -27, 4),
          smile(0, -21, 9, 3),
          cheek(-18, -18, 5), cheek(18, -18, 5),
        ],
      },
    ],
  },

  baby: {
    parts: [
      {
        key: 'legL', group: 'legs', pivot: [-11, 26], range: [-70, 40],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 13, w: 18 }, { t: 'ellipse', x: -2, y: 18, rx: 11, ry: 8.5 }],
      },
      {
        key: 'legR', group: 'legs', pivot: [11, 26], range: [-40, 70],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 13, w: 18 }, { t: 'ellipse', x: 2, y: 18, rx: 11, ry: 8.5 }],
      },
      {
        key: 'body', pivot: [0, 0],
        shapes: [
          { t: 'ellipse', x: 0, y: 12, rx: 24, ry: 22 },
          { t: 'rrect', group: 'diaper', x: -23, y: 16, w: 46, h: 18, r: 9, shade: 0.45, feature: true },
        ],
      },
      {
        key: 'armL', group: 'arms', pivot: [-20, 2], range: [10, 170],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 17, w: 14 }, { t: 'circle', x: 0, y: 20, r: 8 }],
      },
      {
        key: 'armR', group: 'arms', pivot: [20, 2], range: [-170, -10],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 17, w: 14 }, { t: 'circle', x: 0, y: 20, r: 8 }],
      },
      {
        key: 'head', pivot: [0, -8], range: [-25, 25],
        shapes: [
          { t: 'circle', x: -30, y: -28, r: 7 },
          { t: 'circle', x: 30, y: -28, r: 7 },
          { t: 'circle', x: 0, y: -30, r: 31 },
          { t: 'circle', group: 'hair', x: 3, y: -62, r: 7, shade: -0.25, feature: true },
          { t: 'circle', group: 'hair', x: -6, y: -60, r: 5, shade: -0.25, feature: true },
          eye(-11, -30, 4), eye(11, -30, 4),
          cheek(-18, -20, 5.5), cheek(18, -20, 5.5),
          { t: 'ellipse', group: 'pacifier', x: 0, y: -14, rx: 11, ry: 7, shade: 0.45, feature: true },
          { t: 'circle', x: 0, y: -14, r: 3.4, shade: -0.35, detail: true },
        ],
      },
    ],
  },

  unicorn: {
    parts: [
      {
        key: 'tail', pivot: [-40, -8], range: [-45, 40],
        shapes: [
          { t: 'capsule', x1: 0, y1: 0, x2: -16, y2: 8, w: 18, shade: 0.3 },
          { t: 'circle', x: -21, y: 16, r: 11, shade: 0.3 },
          { t: 'circle', x: -23, y: 30, r: 10, shade: 0.3 },
          { t: 'circle', x: -17, y: 42, r: 8, shade: 0.3 },
        ],
      },
      {
        key: 'legBackFar', group: 'legs', pivot: [-18, 14], range: [-35, 35],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 26, w: 17, shade: -0.12 }, { t: 'ellipse', group: 'hooves', x: 0, y: 30, rx: 10.5, ry: 7, shade: 0.35 }],
      },
      {
        key: 'legFrontFar', group: 'legs', pivot: [20, 14], range: [-45, 30],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 26, w: 17, shade: -0.12 }, { t: 'ellipse', group: 'hooves', x: 0, y: 30, rx: 10.5, ry: 7, shade: 0.35 }],
      },
      {
        key: 'body', pivot: [0, 0],
        shapes: [{ t: 'ellipse', x: 0, y: 0, rx: 44, ry: 30 }],
      },
      {
        key: 'legBack', group: 'legs', pivot: [-30, 14], range: [-35, 35],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 28, w: 18 }, { t: 'ellipse', group: 'hooves', x: 0, y: 32, rx: 11, ry: 7.5, shade: 0.35 }],
      },
      {
        key: 'legFront', group: 'legs', pivot: [32, 14], range: [-45, 30],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 28, w: 18 }, { t: 'ellipse', group: 'hooves', x: 0, y: 32, rx: 11, ry: 7.5, shade: 0.35 }],
      },
      {
        key: 'head', pivot: [30, -14], range: [-25, 25],
        shapes: [
          { t: 'circle', group: 'mane', x: -9, y: -4, r: 11, shade: 0.3 },
          { t: 'circle', group: 'mane', x: -11, y: -19, r: 12, shade: 0.3 },
          { t: 'circle', group: 'mane', x: -7, y: -34, r: 12, shade: 0.3 },
          { t: 'circle', group: 'mane', x: 1, y: -48, r: 12, shade: 0.3 },
          { t: 'capsule', x1: 0, y1: 0, x2: 8, y2: -24, w: 30 },
          { t: 'poly', pts: [[6, -54], [9, -76], [20, -58]], round: 3, feature: true },
          { t: 'ellipse', x: 24, y: -38, rx: 26, ry: 22, rot: 0.15 },
          { t: 'ellipse', group: 'muzzle', x: 41, y: -29, rx: 13, ry: 11, shade: 0.25, feature: true },
          { t: 'poly', group: 'horn', pts: [[19, -56], [37, -112], [33, -53]], round: 1.5, shade: 0.45, feature: true },
          { t: 'capsule', x1: 22, y1: -66, x2: 33, y2: -69, w: 2.4, shade: -0.25, detail: true },
          { t: 'capsule', x1: 25, y1: -81, x2: 34, y2: -84, w: 2.2, shade: -0.25, detail: true },
          { t: 'capsule', x1: 29, y1: -95, x2: 35, y2: -97, w: 2, shade: -0.25, detail: true },
          { t: 'circle', group: 'mane', x: 10, y: -58, r: 10, shade: 0.3, feature: true },
          eye(29, -42, 4.6),
          smile(41, -28, 6, 2.6),
          { t: 'circle', x: 49, y: -32, r: 2.2, shade: DARK, detail: true },
          cheek(33, -30, 5),
        ],
      },
    ],
  },

  puppy: {
    parts: [
      {
        key: 'tail', pivot: [-30, -6], range: [-40, 50],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: -10, y2: -18, w: 11 }, { t: 'circle', x: -11, y: -21, r: 7 }],
      },
      {
        key: 'legBackFar', group: 'legs', pivot: [-16, 12], range: [-35, 35],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 15, w: 15, shade: -0.12 }, { t: 'ellipse', group: 'paws', x: 2, y: 18, rx: 9, ry: 6.5, shade: 0.3 }],
      },
      {
        key: 'legFrontFar', group: 'legs', pivot: [16, 12], range: [-45, 30],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 15, w: 15, shade: -0.12 }, { t: 'ellipse', group: 'paws', x: 2, y: 18, rx: 9, ry: 6.5, shade: 0.3 }],
      },
      {
        key: 'body', pivot: [0, 0],
        shapes: [
          { t: 'ellipse', x: 0, y: 0, rx: 32, ry: 22 },
          { t: 'ellipse', group: 'belly', x: 4, y: 8, rx: 18, ry: 11, shade: 0.35, feature: true },
        ],
      },
      {
        key: 'legBack', group: 'legs', pivot: [-22, 12], range: [-35, 35],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 16, w: 16 }, { t: 'ellipse', group: 'paws', x: 2, y: 19, rx: 10, ry: 7, shade: 0.3 }],
      },
      {
        key: 'legFront', group: 'legs', pivot: [22, 12], range: [-45, 30],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 16, w: 16 }, { t: 'ellipse', group: 'paws', x: 2, y: 19, rx: 10, ry: 7, shade: 0.3 }],
      },
      {
        key: 'head', pivot: [24, -12], range: [-30, 25],
        shapes: [
          { t: 'capsule', x1: -2, y1: 4, x2: 6, y2: -12, w: 22 },
          { t: 'circle', x: 12, y: -24, r: 26 },
          { t: 'ellipse', group: 'snout', x: 33, y: -14, rx: 14, ry: 11, shade: 0.35, feature: true },
          { t: 'circle', group: 'nose', x: 45, y: -18, r: 6, shade: -0.55, feature: true },
          { t: 'ellipse', group: 'ears', x: -8, y: -14, rx: 10, ry: 20, rot: 0.35, shade: -0.22, feature: true },
          eye(17, -30, 4.4),
          smile(35, -9, 6, 2.4),
          cheek(24, -18, 4.5),
        ],
      },
    ],
  },

  dinosaur: {
    parts: [
      {
        key: 'tail', pivot: [-26, 6], range: [-30, 30],
        shapes: [
          { t: 'capsule', x1: 0, y1: 0, x2: -26, y2: 6, w: 30 },
          { t: 'capsule', x1: -26, y1: 6, x2: -46, y2: 0, w: 18 },
          { t: 'circle', x: -50, y: -2, r: 8 },
        ],
      },
      {
        key: 'legBackFar', group: 'legs', pivot: [-10, 22], range: [-30, 30],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 15, w: 20, shade: -0.12 }, { t: 'ellipse', x: 5, y: 19, rx: 13, ry: 8, shade: -0.12 }],
      },
      {
        key: 'body', pivot: [0, 0],
        shapes: [
          { t: 'poly', group: 'spikes', pts: [[-34, -12], [-32, -30], [-20, -20]], round: 2, shade: 0.3, feature: true },
          { t: 'poly', group: 'spikes', pts: [[-22, -22], [-16, -40], [-6, -28]], round: 2, shade: 0.3, feature: true },
          { t: 'poly', group: 'spikes', pts: [[-6, -28], [2, -46], [10, -30]], round: 2, shade: 0.3, feature: true },
          { t: 'poly', group: 'spikes', pts: [[10, -28], [20, -42], [24, -24]], round: 2, shade: 0.3, feature: true },
          { t: 'ellipse', x: 0, y: 0, rx: 36, ry: 32 },
          { t: 'ellipse', group: 'belly', x: 8, y: 8, rx: 22, ry: 20, shade: 0.32, feature: true },
        ],
      },
      {
        key: 'legBack', group: 'legs', pivot: [8, 24], range: [-30, 30],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 15, w: 22 }, { t: 'ellipse', x: 5, y: 19, rx: 14, ry: 8.5 }],
      },
      {
        key: 'arm', group: 'arms', pivot: [26, -2], range: [-40, 70],
        shapes: [{ t: 'capsule', x1: 0, y1: 0, x2: 8, y2: 12, w: 11 }],
      },
      {
        key: 'head', pivot: [22, -22], range: [-25, 25],
        shapes: [
          { t: 'capsule', x1: 0, y1: 4, x2: 8, y2: -12, w: 30 },
          { t: 'ellipse', x: 24, y: -26, rx: 28, ry: 22, rot: 0.1 },
          eye(24, -34, 4.6),
          smile(36, -22, 10, 2.8),
          { t: 'circle', x: 48, y: -30, r: 2.2, shade: DARK, detail: true },
          cheek(32, -20, 5),
        ],
      },
    ],
  },

  snail: {
    parts: [
      {
        key: 'antennae', pivot: [44, -24], range: [-35, 35],
        shapes: [
          { t: 'capsule', x1: 0, y1: 0, x2: -6, y2: -24, w: 7 },
          { t: 'circle', x: -6, y: -27, r: 6 },
          { t: 'capsule', x1: 0, y1: 0, x2: 10, y2: -22, w: 7 },
          { t: 'circle', x: 11, y: -25, r: 6 },
        ],
      },
      {
        key: 'body', pivot: [0, 0],
        shapes: [
          { t: 'capsule', x1: -46, y1: 26, x2: 40, y2: 26, w: 22 },
          { t: 'capsule', x1: 36, y1: 26, x2: 44, y2: -6, w: 22 },
          { t: 'circle', x: 46, y: -12, r: 15 },
          eye(50, -16, 3.6),
          smile(48, -10, 6, 2.4),
        ],
      },
      {
        key: 'shell', pivot: [0, 0],
        shapes: [
          { t: 'circle', x: -8, y: -4, r: 33, shade: 0.12 },
          { t: 'arc', x: -8, y: -4, r: 23, a0: 0.1, a1: 1.7, w: 3.4, shade: -0.35, detail: true },
          { t: 'arc', x: -6, y: -2, r: 14, a0: 0.6, a1: 2.2, w: 3.4, shade: -0.35, detail: true },
          { t: 'arc', x: -8, y: -4, r: 6, a0: 1.0, a1: 2.6, w: 3.2, shade: -0.35, detail: true },
        ],
      },
    ],
  },

  car: {
    parts: [
      {
        key: 'body', pivot: [0, 0],
        shapes: [
          { t: 'poly', group: 'roof', pts: [[-42, -16], [-28, -50], [24, -50], [46, -16]], round: 16 },
          { t: 'rrect', x: -80, y: -28, w: 160, h: 46, r: 23 },
          { t: 'poly', pts: [[-36, -22], [-25, -43], [-5, -43], [-5, -22]], round: 5, shade: 0.5, detail: true },
          { t: 'poly', pts: [[4, -22], [4, -43], [21, -43], [38, -22]], round: 5, shade: 0.5, detail: true },
          { t: 'circle', x: 70, y: -10, r: 6.5, shade: 0.6, detail: true },
          { t: 'circle', x: -72, y: -10, r: 5.5, shade: DARK, detail: true },
          { t: 'capsule', x1: -1, y1: -20, x2: -1, y2: 10, w: 2.5, shade: -0.3, detail: true },
        ],
      },
      {
        key: 'wheelB', group: 'wheels', pivot: [-46, 18], spin: true,
        shapes: [
          { t: 'circle', x: 0, y: 0, r: 24, shade: -0.35, feature: true },
          { t: 'capsule', x1: -15, y1: 0, x2: 15, y2: 0, w: 4, shade: 0.2, detail: true },
          { t: 'circle', x: 0, y: 0, r: 8, shade: 0.35, detail: true },
        ],
      },
      {
        key: 'wheelF', group: 'wheels', pivot: [46, 18], spin: true,
        shapes: [
          { t: 'circle', x: 0, y: 0, r: 24, shade: -0.35, feature: true },
          { t: 'capsule', x1: -15, y1: 0, x2: 15, y2: 0, w: 4, shade: 0.2, detail: true },
          { t: 'circle', x: 0, y: 0, r: 8, shade: 0.35, detail: true },
        ],
      },
    ],
  },

  // Laboratory equipment, drawn as the beaker on the art direction sheet.
  beaker: {
    parts: [
      {
        key: 'body', pivot: [0, 0],
        shapes: [
          { t: 'poly', pts: [[-44, -54], [-58, -62], [-44, -38]], round: 4 },
          { t: 'rrect', x: -40, y: -50, w: 80, h: 94, r: 14 },
          { t: 'rrect', group: 'rim', x: -46, y: -58, w: 92, h: 15, r: 7.5, shade: 0.15 },
          { t: 'rrect', group: 'liquid', x: -32, y: -6, w: 64, h: 42, r: 11, shade: 0.4 },
          { t: 'capsule', x1: -29, y1: -36, x2: -14, y2: -36, w: 3.2, shade: -0.4, detail: true },
          { t: 'capsule', x1: -29, y1: -24, x2: -20, y2: -24, w: 3.2, shade: -0.4, detail: true },
          { t: 'capsule', x1: -29, y1: -12, x2: -14, y2: -12, w: 3.2, shade: -0.4, detail: true },
          { t: 'circle', x: 10, y: 8, r: 4.5, shade: 0.6, detail: true },
          { t: 'circle', x: 20, y: 20, r: 3.2, shade: 0.6, detail: true },
        ],
      },
    ],
  },

  flower: {
    parts: [
      {
        key: 'stem', pivot: [0, 0],
        shapes: [
          { t: 'capsule', x1: 0, y1: 0, x2: 0, y2: 64, w: 10 },
          { t: 'ellipse', group: 'leaves', x: -17, y: 42, rx: 18, ry: 8, rot: -0.5, feature: true },
          { t: 'ellipse', group: 'leaves', x: 17, y: 30, rx: 18, ry: 8, rot: 0.5, feature: true },
        ],
      },
      {
        key: 'bloom', group: 'petals', pivot: [0, 4], range: [-30, 30],
        shapes: [
          ...[0, 1, 2, 3, 4].map((i) => ({
            t: 'circle',
            x: Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / 5) * 21,
            y: -22 + Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / 5) * 21,
            r: 16,
            feature: true,
          })),
          { t: 'circle', group: 'center', x: 0, y: -22, r: 13, shade: 0.4 },
        ],
      },
    ],
  },

  rocket: {
    parts: [
      {
        key: 'flame', pivot: [0, 30],
        shapes: [{ t: 'poly', pts: [[-13, 0], [0, 30], [13, 0]], round: 6, shade: 0.3 }],
      },
      {
        key: 'body', pivot: [0, 0],
        shapes: [
          { t: 'poly', group: 'fins', pts: [[-18, 0], [-42, 36], [-18, 28]], round: 4, shade: -0.15, feature: true },
          { t: 'poly', group: 'fins', pts: [[18, 0], [42, 36], [18, 28]], round: 4, shade: -0.15, feature: true },
          { t: 'ellipse', x: 0, y: -4, rx: 25, ry: 40 },
          { t: 'poly', group: 'nose', pts: [[-20, -30], [0, -82], [20, -30]], round: 6, shade: -0.15, feature: true },
          { t: 'circle', group: 'window', x: 0, y: -10, r: 12, shade: 0.5, feature: true },
          { t: 'circle', x: 0, y: -10, r: 5.5, shade: 0.75, detail: true },
        ],
      },
    ],
  },
};

/** Mold families, in menu order. */
export const FAMILIES = [
  { id: 'people', label: 'People', icon: 'person', molds: ['person', 'baby'] },
  { id: 'animals', label: 'Animals', icon: 'puppy', molds: ['unicorn', 'puppy', 'dinosaur', 'snail'] },
  { id: 'objects', label: 'Objects', icon: 'car', molds: ['car', 'beaker', 'flower', 'rocket'] },
];

export const MOLD_ORDER = FAMILIES.flatMap((f) => f.molds);

export function partGroup(part, shape) {
  return (shape && shape.group) || part.group || part.key;
}

export function isPosable(part) {
  return Boolean(part.spin || (part.range && part.range[1] > part.range[0]));
}

/** Rest angle of a posable part: 0 when the range allows it. */
export function restAngle(part) {
  if (part.spin || !part.range) return 0;
  return Math.min(part.range[1], Math.max(part.range[0], 0));
}

/** Color groups of a mold, in drawing order. */
export function moldGroups(moldId) {
  const out = [];
  for (const part of MOLDS[moldId].parts) {
    for (const shape of part.shapes) {
      if (shape.detail) continue;
      const g = partGroup(part, shape);
      if (!out.includes(g)) out.push(g);
    }
  }
  return out;
}
