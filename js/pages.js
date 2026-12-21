// Coloring-book pages, drawn as linework in code. Each page is a list of SVG
// path strings in a 1000 x 750 design space; outlines are closed where they
// bound a section, so a long press fills that section.

export const PAGES = [
  { id: 'blank', label: 'Blank page' },
  { id: 'mermaid', label: 'Mermaid' },
  { id: 'forest', label: 'Magical forest' },
  { id: 'park', label: 'A day at the park' },
  { id: 'unicorn', label: 'Unicorn' },
  { id: 'dragon', label: 'Dragon' },
  { id: 'castle', label: 'Castle' },
  { id: 'hearts', label: 'Hearts and stars' },
];

export const PAGE_W = 1000;
export const PAGE_H = 750;
const LINE = 6;

// ---------------------------------------------------------------- helpers

const circle = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
const ellipse = (x, y, rx, ry) => `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;

function star(x, y, r, points = 5, inner = 0.45) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)} `;
  }
  return `${d}Z`;
}

function heart(x, y, s) {
  return `M${x} ${y + 0.35 * s} C${x - 0.9 * s} ${y - 0.25 * s} ${x - 0.45 * s} ${y - 0.95 * s} ${x} ${y - 0.45 * s} C${x + 0.45 * s} ${y - 0.95 * s} ${x + 0.9 * s} ${y - 0.25 * s} ${x} ${y + 0.35 * s} Z`;
}

function cloud(x, y, s) {
  return `M${x - 70 * s} ${y + 20 * s} a${30 * s} ${30 * s} 0 0 1 ${10 * s} ${-55 * s} a${40 * s} ${40 * s} 0 0 1 ${70 * s} ${-25 * s} a${38 * s} ${38 * s} 0 0 1 ${65 * s} ${30 * s} a${28 * s} ${28 * s} 0 0 1 ${-5 * s} ${50 * s} Z`;
}

function flower(x, y, s) {
  const out = [`M${x} ${y} L${x} ${y - 55 * s}`, ellipse(x - 14 * s, y - 22 * s, 12 * s, 6 * s)];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    out.push(circle(x + Math.cos(a) * 15 * s, y - 70 * s + Math.sin(a) * 15 * s, 11 * s));
  }
  out.push(circle(x, y - 70 * s, 9 * s));
  return out;
}

function tree(x, ground, s) {
  return [
    `M${x - 22 * s} ${ground} L${x - 16 * s} ${ground - 150 * s} L${x + 16 * s} ${ground - 150 * s} L${x + 22 * s} ${ground}`,
    `M${x - 110 * s} ${ground - 190 * s} a${55 * s} ${55 * s} 0 0 1 ${40 * s} ${-95 * s} a${70 * s} ${70 * s} 0 0 1 ${135 * s} ${-10 * s} a${60 * s} ${60 * s} 0 0 1 ${45 * s} ${95 * s} a${50 * s} ${50 * s} 0 0 1 ${-55 * s} ${65 * s} L${x - 60 * s} ${ground - 135 * s} a${50 * s} ${50 * s} 0 0 1 ${-50 * s} ${-55 * s} Z`,
  ];
}

const BORDER = 'M6 6 L994 6 L994 744 L6 744 Z';

// ---------------------------------------------------------------- pages

const ART = {
  blank: [],

  mermaid: [
    BORDER,
    'M6 640 Q120 610 250 640 T500 640 T750 640 T994 640',
    'M600 640 Q600 530 690 510 Q800 490 840 570 Q858 615 850 640',
    // Hair behind the head.
    'M338 200 Q320 285 285 335 Q345 320 362 265 Z',
    'M460 200 Q475 290 505 340 Q445 318 438 262 Z',
    circle(400, 195, 58),
    'M342 180 Q350 120 400 118 Q455 118 462 180 Q430 150 400 160 Q370 150 342 180 Z',
    'M374 195 q9 9 18 0', 'M410 195 q9 9 18 0', 'M386 220 q14 14 28 0',
    // Body, shells and arms.
    'M382 250 L376 275 Q346 285 346 322 L350 382 L450 382 L454 322 Q454 285 424 275 L418 250',
    'M352 305 q24 -26 48 0 q-24 18 -48 0 Z', 'M400 305 q24 -26 48 0 q-24 18 -48 0 Z',
    'M350 292 Q300 330 314 382 Q330 394 342 380 Q332 344 360 318',
    'M450 292 Q500 322 522 290 Q532 274 516 270 Q496 296 454 282',
    // Tail and fin.
    'M350 382 Q338 476 396 552 Q446 612 540 624 L540 592 Q470 572 452 528 Q440 470 450 382',
    'M540 592 Q600 540 652 558 Q612 600 652 652 Q600 664 540 624 Z',
    'M378 430 q16 12 32 0', 'M410 430 q16 12 32 0', 'M392 468 q16 12 32 0', 'M424 506 q16 12 32 0',
    // Sea friends.
    'M140 310 q45 -45 100 0 q-55 45 -100 0 Z', 'M240 310 l34 -24 l0 48 Z', circle(170, 302, 6),
    circle(250, 190, 15), circle(272, 140, 10), circle(700, 210, 18), circle(732, 160, 12), circle(760, 118, 8),
    star(200, 690, 42),
    'M80 640 Q55 560 100 500 Q130 450 100 380 Q140 450 120 510 Q100 560 112 640 Z',
  ],

  forest: [
    BORDER,
    'M6 600 Q250 570 500 600 T994 590',
    'M430 744 Q480 660 505 602', 'M650 744 Q570 660 540 600',
    ...tree(150, 590, 1),
    ...tree(860, 590, 0.95),
    'M300 600 L300 562 Q236 562 248 520 Q290 458 352 468 Q424 480 422 532 Q422 562 362 562 L362 600',
    circle(300, 512, 12), circle(352, 500, 10), circle(392, 526, 9),
    'M690 595 L690 572 Q650 572 656 548 Q680 514 716 520 Q756 528 752 556 Q750 572 716 572 L716 595',
    circle(690, 545, 7), circle(726, 540, 6),
    'M780 90 a62 62 0 1 0 62 92 a46 46 0 1 1 -62 -92 Z',
    star(560, 80, 22), star(650, 140, 15), star(470, 130, 13), star(320, 70, 18),
    // A butterfly.
    ellipse(505, 330, 6, 26), ellipse(470, 310, 32, 22), ellipse(540, 310, 32, 22), ellipse(478, 350, 22, 16), ellipse(532, 350, 22, 16),
    'M500 306 Q490 280 478 272', 'M510 306 Q520 280 532 272',
    ...flower(430, 690, 0.9), ...flower(600, 700, 0.8),
  ],

  park: [
    BORDER,
    circle(130, 120, 55),
    'M130 40 L130 20', 'M130 200 L130 220', 'M50 120 L30 120', 'M210 120 L230 120', 'M75 65 L60 50', 'M185 65 L200 50', 'M75 175 L60 190', 'M185 175 L200 190',
    cloud(450, 120, 1), cloud(760, 150, 0.8),
    'M6 520 Q500 480 994 520',
    ...tree(840, 520, 0.95),
    // A bench.
    'M200 500 L420 500 L420 530 L200 530 Z', 'M190 560 L430 560 L430 585 L190 585 Z',
    'M215 585 L215 640', 'M405 585 L405 640', 'M230 530 L230 560', 'M390 530 L390 560',
    // A kite on a string.
    'M560 170 L610 230 L560 300 L510 230 Z', 'M560 170 L560 300', 'M510 230 L610 230',
    'M560 300 Q540 380 580 440 Q600 480 570 520',
    'M548 352 l-14 -8 l0 16 Z', 'M582 430 l14 -8 l0 16 Z',
    // A ball.
    circle(640, 640, 40), 'M600 640 Q640 610 680 640', 'M640 600 Q615 640 640 680',
    ...flower(110, 690, 0.9), ...flower(470, 700, 0.8), ...flower(750, 690, 0.85),
  ],

  unicorn: [
    BORDER,
    // Rainbow behind, ending in clouds.
    'M70 640 A430 430 0 0 1 930 640', 'M130 640 A370 370 0 0 1 870 640', 'M190 640 A310 310 0 0 1 810 640',
    cloud(110, 640, 1), cloud(890, 640, 1),
    'M6 690 L994 690',
    // A chunky pony with closed legs, a curly mane and tail.
    'M325 440 Q258 420 244 482 Q234 532 270 562 Q232 602 272 632 Q322 612 320 562 Q300 522 332 492 Z',
    'M352 520 L352 640 Q352 662 376 662 Q400 662 400 640 L400 520',
    'M412 530 L412 648 Q412 670 436 670 Q460 670 460 648 L460 530',
    'M500 530 L500 648 Q500 670 524 670 Q548 670 548 648 L548 530',
    'M556 520 L556 640 Q556 662 580 662 Q604 662 604 640 L604 520',
    'M352 630 L400 630', 'M412 638 L460 638', 'M500 638 L548 638', 'M556 630 L604 630',
    ellipse(470, 470, 150, 95),
    'M560 420 Q590 330 612 300 L690 330 Q652 402 612 470 Z',
    'M605 300 Q565 290 575 330 Q540 340 560 375 Q530 395 556 425 L562 418 Q590 330 612 300 Z',
    'M600 300 Q590 230 660 220 Q740 215 760 280 Q775 330 735 345 Q690 355 660 335 Q630 330 600 300 Z',
    'M650 230 L690 116 L702 234 Z', 'M660 205 L694 196', 'M670 175 L696 168', 'M678 146 L698 140',
    'M624 240 L630 188 L656 230 Z',
    ellipse(678, 272, 10, 13), circle(681, 266, 3), circle(752, 306, 5), 'M718 330 q10 8 20 0',
    star(250, 230, 26), star(800, 190, 20), star(500, 260, 15), star(390, 330, 12),
  ],

  dragon: [
    BORDER,
    'M6 500 L180 300 L330 470 L470 280 L640 480',
    'M6 640 L994 640',
    cloud(220, 130, 0.9), cloud(820, 110, 0.8),
    // Tail behind.
    'M400 590 Q300 640 220 600 Q190 580 205 560 L170 548 L218 538 Q232 570 260 580 Q330 600 396 560',
    // Wing.
    'M450 400 Q380 270 290 290 Q332 322 312 356 Q356 358 356 398 Q398 390 418 422 Z',
    // Body and belly.
    'M380 560 Q350 420 470 380 Q590 360 612 480 Q622 562 560 600 L420 600 Q390 590 380 560 Z',
    'M440 596 Q420 480 490 440 Q552 470 540 596 Z',
    'M446 562 L538 562', 'M442 532 L540 532', 'M452 502 L536 502', 'M466 472 L522 472',
    'M470 382 L482 352 L496 378 L510 350 L524 374 L538 350 L548 372',
    // Feet.
    'M430 600 Q424 640 456 640 Q482 640 476 600', 'M520 600 Q514 640 546 640 Q572 640 566 600',
    // Head, horns and a puff of smoke.
    'M560 380 Q540 290 620 270 Q700 255 722 320 Q738 380 670 396 Q610 406 560 380 Z',
    'M600 280 L588 228 L622 272', 'M650 268 L656 212 L678 268',
    circle(640, 318, 11), circle(700, 360, 5), circle(716, 352, 5),
    'M760 340 a26 26 0 0 1 40 -28 a30 30 0 0 1 52 8 a24 24 0 0 1 -6 44 a26 26 0 0 1 -44 4 a22 22 0 0 1 -42 -28 Z',
  ],

  castle: [
    BORDER,
    circle(110, 110, 50),
    cloud(420, 110, 0.8), cloud(820, 90, 0.7),
    'M6 610 Q250 560 500 600 T994 580',
    // Towers with pointed roofs and flags.
    'M220 600 L220 260 L320 260 L320 600', 'M205 260 L270 140 L335 260 Z', 'M270 140 L270 90 L310 105 L270 120',
    'M680 600 L680 260 L780 260 L780 600', 'M665 260 L730 140 L795 260 Z', 'M730 140 L730 90 L770 105 L730 120',
    'M440 350 L440 210 L560 210 L560 350', 'M425 210 L500 80 L575 210 Z', 'M500 80 L500 30 L545 45 L500 60',
    // Main wall with battlements.
    (() => {
      let d = 'M320 600 L320 350';
      for (let x = 320; x < 680; x += 40) d += ` L${x + 20} 350 L${x + 20} 330 L${x + 40} 330 L${x + 40} 350`;
      return `${d} L680 350 L680 600`;
    })(),
    // Gate and windows.
    'M450 600 L450 520 Q500 460 550 520 L550 600', 'M500 492 L500 600', 'M470 520 L470 600', 'M530 520 L530 600',
    'M255 330 L255 300 Q270 280 285 300 L285 330 Z', 'M715 330 L715 300 Q730 280 745 300 L745 330 Z',
    'M485 290 L485 260 Q500 240 515 260 L515 290 Z',
    'M360 420 L400 420', 'M380 450 L420 450', 'M600 420 L640 420', 'M580 450 L620 450', 'M250 450 L290 450', 'M710 470 L750 470',
    ...flower(110, 700, 0.8), ...flower(880, 700, 0.8),
  ],

  hearts: [
    BORDER,
    heart(170, 170, 110), star(500, 150, 80), heart(830, 170, 110),
    circle(170, 420, 80), circle(170, 420, 45), star(500, 410, 100, 5, 0.5), circle(500, 425, 30), circle(830, 420, 80), heart(830, 425, 70),
    star(170, 640, 60), heart(500, 650, 90), star(830, 640, 60),
    star(330, 290, 22), star(670, 290, 22), heart(330, 560, 34), heart(670, 560, 34),
  ],
};

const compiled = new Map();
function pathsFor(id) {
  if (!compiled.has(id)) compiled.set(id, (ART[id] || []).map((d) => new Path2D(d)));
  return compiled.get(id);
}

/** Draw page `id`'s linework in black over a w x h area. */
export function drawPage(ctx, id, w, h) {
  const s = Math.min(w / PAGE_W, h / PAGE_H);
  ctx.save();
  ctx.translate((w - PAGE_W * s) / 2, (h - PAGE_H * s) / 2);
  ctx.scale(s, s);
  ctx.strokeStyle = '#2b2422';
  ctx.lineWidth = LINE;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of pathsFor(id)) ctx.stroke(p);
  ctx.restore();
}
