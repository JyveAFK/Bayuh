// The three look-test scenes, arranged by hand (ported from design/look-test/source).
// Each returns { width, beasts, items }, drawn in order from back to front.
import { smooth } from './stitch.js';
import { figure, still, loop, between } from './motion.js';
import { GROUND as G, HELD, beast, earth, flame, house, moon, rock, tree } from './props.js';

const HARD = { smoothed: false };

function starship() {
  const W = 1840, tx = 1330, sx = 1160;
  const arm = (cl, dy, c) => cl.shape([[tx + 30, 392 + dy], [tx + 30, 424 + dy], [sx + 30, 418 + dy], [sx - 62, 420 + dy], [sx - 70, 398 + dy], [sx + 30, 396 + dy]], c, 0, { w: 3.2, smoothed: false });
  const back = still((cl) => {
    earth(cl, 20, W - 20);
    cl.text(60, 164, 'HERE *STARSHIP FALLS FROM HEAVEN :'); cl.text(60, 226, 'AND ITS OWN ~TOWER CATCHES IT');
    cl.text(66, 318, 'THESE FOLK WONDER', 32, 4.2, 'russet');
    cl.shape([[tx, G], [tx + 14, 250], [tx + 146, 250], [tx + 160, G]], 'buff', 90, { w: 3.6, smoothed: false });
    for (let j = 0; j < 5; j++) {
      const y0 = G - j * 112, y1 = y0 - 112, d = 2.7 * j;
      cl.line([[tx + d, y0], [tx + 158 - d, y1]], 'russet', 5, false); cl.line([[tx + 160 - d, y0], [tx + d + 2, y1]], 'terra', 5, false);
      cl.line([[tx + d, y1], [tx + 160 - d, y1]], 'ink', 3.6, false);
    }
    cl.shape([[-10, 252], [-10, 206], [16, 206], [16, 226], [44, 226], [44, 206], [72, 206], [72, 226], [100, 226], [100, 206], [128, 206], [128, 226], [148, 226], [148, 206], [172, 206], [172, 252]].map(([a, b]) => [tx + a, b]), 'terra', 0, HARD);
    arm(cl, -26, 'olive');
    for (const dx of [-110, -66, 64, 104]) cl.line([[0, 824], [-22, 802], [0, 782], [20, 798], [6, 812]].map(([a, b]) => [sx + dx + a, b]), 'blue', 4.4);
    for (const [x, y] of [[905, 330], [1010, 430], [1640, 250]]) beast(cl, 'star', x, y, 0.55, 1, 'gold', 'terra');
    tree(cl, W - 165, 390, 0.85);
  });
  const fire = {
    live: true, seed: 5, samples: [0, 0.2, 0.4, 0.6], key: (t) => `${Math.floor(t * 5) % 4}`,
    draw(cl, t) {
      const i = Math.floor(t * 5) % 4;
      for (const [a, l, w, c] of [[-24, [120, 104, 126, 112][i], 17, 'terra'], [24, [125, 128, 106, 118][i], 17, 'terra'], [0, [165, 148, 158, 140][i], 20, 'gold']]) flame(cl, sx + a, 650, l, w, c);
    },
  };
  const ship = still((cl) => {
    for (const g of [1, -1]) {
      cl.shape([[sx + g * 44, 560], [sx + g * 88, 610], [sx + g * 92, 668], [sx + g * 46, 646]], 'teal', 90, HARD);
      cl.shape([[sx + g * 38, 262], [sx + g * 72, 306], [sx + g * 74, 346], [sx + g * 46, 338]], 'teal', 90, HARD);
    }
    const hull = [...smooth([[sx - 48, 340], [sx - 44, 276], [sx - 26, 214], [sx, 176], [sx + 26, 214], [sx + 44, 276], [sx + 48, 340]]), [sx + 48, 652], [sx - 48, 652]];
    cl.laid(hull, 'grey', 90);
    for (const [y, h, c] of [[345, 20, 'gold'], [470, 56, 'blue'], [596, 20, 'terra']]) cl.shape([[sx - 47, y], [sx + 47, y], [sx + 47, y + h], [sx - 47, y + h]], c, 0, { w: 2.4, smoothed: false });
    for (const dx of [-28, 0, 28]) cl.dot(sx + dx, 498, 9, 'gold');
    cl.stem(hull, 'ink', 3.6, true);
    arm(cl, 24, 'gold');
  });
  const wonder = { af: [130, 150], hf: 'point', ab: [20, 50], nod: -14 };
  const run = { lean: -8, af: [125, 135], hf: 'point', ab: [-100, -150], lf: [20, 6], lb: [-22, -30], nod: -14, feet: [80, 60] };
  return {
    width: W, beasts: ['bird', 'sprig', 'star', 'lion', 'sprig'],
    items: [
      back, fire, ship,
      figure({ who: 'man3', x: 150, motion: between(wonder, { af: [112, 130], ab: [30, 80], nod: -8 }, 2.4), phase: 0.4 }),
      figure({ who: 'widow', x: 325, S: 3.9, motion: between({ af: [55, 165], ab: [40, 155], nod: -14, lean: -4 }, { af: [70, 172], ab: [55, 168], nod: -20, lean: -6 }, 1.6), phase: 1.5 }),
      figure({ who: 'man2', x: 500, S: 4.05, motion: between({ af: [125, 140], hf: 'point', ab: [-30, 20], nod: -18, lean: -3 }, { af: [138, 156], nod: -10, lean: 0 }, 1.9), phase: 2.2 }),
      figure({ who: 'soldier', x: 690, motion: between({ af: [45, 110], hf: 'grip', ab: [-20, 20], nod: -14 }, { nod: 2, ab: [-26, 6] }, 3), held: HELD.spear }),
      figure({
        who: 'messenger', x: 890, S: 4.1, phase: 1,
        motion: loop([[2.2, 0.5, run], [0.8, 0.5, { ...run, af: [135, 158], ab: [-130, -165], lean: -4 }], [0.3, 0.4, run], [0.8, 0.5, { ...run, ab: [-85, -120], af: [112, 122], nod: -6 }]]),
      }),
    ],
  };
}

function cyber() {
  const W = 1800, hx = 1010, sx = 120, cx = hx + 62;
  const back = still((cl) => {
    earth(cl, 850, W - 20);
    cl.text(60, 164, 'HERE *THIEVES BEYOND THE SEA ROB ~AUSTRALIA :'); cl.text(60, 226, 'MOSTLY FOR *SILVER : AND NOT FOR KINGS');
    moon(cl, 92, 312);
    for (const [x, y] of [[165, 300], [700, 300], [930, 310]]) beast(cl, 'star', x, y, 0.42, 1, 'gold', 'blue');
    cl.shape([[hx - 34, 472], [hx + 40, 330], [hx + 360, 330], [hx + 434, 472]], 'terra', 90, { w: 3.6, smoothed: false });
    for (let j = 1; j < 5; j++) cl.line([[hx - 34 + (74 * j) / 5, 472 - (142 * j) / 5], [hx + 434 - (74 * j) / 5, 472 - (142 * j) / 5]], 'russet', 3, false);
    for (const px of [hx, hx + 376]) {
      cl.shape([[px, G], [px, 492], [px + 24, 492], [px + 24, G]], 'blue', 90, HARD);
      cl.shape([[px - 9, 494], [px - 9, 472], [px + 33, 472], [px + 33, 494]], 'gold', 0, { w: 2.4, smoothed: false });
    }
    cl.line([[hx + 24, 560], [hx + 70, 505], [hx + 200, 488], [hx + 330, 505], [hx + 376, 560]], 'teal', 6);
  });
  const chest = still((cl) => {
    [[14, 96], [44, 104], [76, 100], [104, 94], [30, 114], [62, 120], [90, 112]].forEach(([a, b], i) => cl.dot(cx + a, G - b, 15, i % 2 ? 'cream' : 'grey'));
    cl.shape([[cx - 8, G], [cx - 8, G - 88], [cx + 128, G - 88], [cx + 128, G]], 'olive', 0, { w: 3.2, smoothed: false });
    for (const a of [10, 96]) cl.shape([[cx + a, G], [cx + a, G - 88], [cx + a + 14, G - 88], [cx + a + 14, G]], 'gold', 90, { w: 2, smoothed: false });
    cl.shape([[cx - 8, G - 90], [cx - 44, G - 168], [cx - 30, G - 176], [cx + 8, G - 92]], 'olive', 60, HARD);
  });
  const boat = still((cl) => {
    cl.shape([[-28, 560], [2, 574], [20, 650], [90, 690], [520, 690], [590, 645], [610, 560], [640, 548], [634, 650], [590, 740], [520, 776], [90, 776], [20, 735], [-20, 655]].map(([a, b]) => [sx + a, b]), 'gold', 0, { w: 3.6 });
    for (const [k, c] of [[712, 'terra'], [738, 'teal']]) cl.line([[sx + 4, k - 36], [sx + 90, k], [sx + 520, k], [sx + 606, k - 42]], c, 6);
    for (let i = 0; i < 6; i++) cl.dot(sx + 110 + i * 76, 704, 21, ['terra', 'sage', 'blue'][i % 3]);
    cl.shape([[606, 566], [612, 520], [640, 500], [676, 512], [690, 528], [664, 532], [646, 540], [640, 570]].map(([a, b]) => [sx + a, b]), 'gold', 30);
    cl.line([[sx + 650, 515], [sx + 652, 516]], 'ink', 4);
    ['blue', 'teal', 'blue'].forEach((c, j) => cl.line(Array.from({ length: 20 }, (_, i) => [30 + i * 42, 768 + j * 26 + (i % 2 ? 9 : -9)]), c, 4.6));
  });
  // A long hook and line that reaches over the water and into the chest.
  const hook = (end, tip, coins) => (cl, { hf: h }) => {
    const m = [tip[0] + (h[0] - tip[2]) * 0.5, tip[1] + (h[1] - tip[3]) * 1.5];
    cl.line([[h[0] - (m[0] - h[0]) * 0.16, h[1] - (m[1] - h[1]) * 0.16], h, m], 'russet', 5.5, false);
    const L = smooth([m, [m[0] * 0.6 + end[0] * 0.4, m[1] + 22], [m[0] * 0.2 + end[0] * 0.8, m[1] + 120], end], false, 12);
    cl.stem(L, 'ink', 2.6);
    cl.line([[end[0], end[1] - 8], [end[0] + 4, end[1] + 8], [end[0] - 8, end[1] + 14], [end[0] - 14, end[1] + 4]], 'ink', 4);
    for (const q of coins) cl.dot(L[q][0], L[q][1] + 13, 12, 'grey');
  };
  const onBoard = { ground: 800, S: 3.35, clip: [0, 0, 900, 689] }; // hidden below the side of the boat
  const pull = { af: [85, 125], hf: 'grip', ab: [65, 120], hb: 'grip', lean: -6 };
  return {
    width: W, beasts: ['roo', 'coin', 'fish', 'coin', 'roo', 'sprig'],
    items: [
      back,
      figure({ who: 'man2', x: hx + 262, S: 3.35, motion: between({ nod: 30, lean: 8, af: [38, 176], ab: [5, 60], asleep: true, sad: true }, { nod: 38, lean: 10 }, 1.4, 1.1) }),
      chest,
      figure({ ...onBoard, who: 'thief3', x: sx + 465, motion: between({ lean: 12, af: [95, 88], ab: [60, 95] }, { lean: 7, af: [104, 100], nod: -8 }, 2.2), phase: 1 }),
      boat,
      figure({ ...onBoard, who: 'thief', x: sx + 95, motion: between(pull, { lean: -9, af: [88, 129], nod: 6 }, 1.6), held: hook([cx + 44, G - 122], [478, 330, 302, 499], [8, 15, 22]) }),
      figure({ ...onBoard, who: 'thief2', x: sx + 285, motion: between({ ...pull, ab: [60, 112], lean: -8 }, { lean: -5, af: [82, 121], nod: 5 }, 1.9), phase: 0.9, held: hook([cx + 92, G - 128], [668, 362, 489, 499], [5, 11, 18]) }),
      figure({ who: 'soldier', x: 1555, S: 3.9, motion: between({ af: [35, 75], hf: 'grip', ab: [-20, 20] }, { nod: -10, ab: [-28, 0] }, 3), held: HELD.shield }),
    ],
  };
}

function puno() {
  const W = 1780;
  const back = still((cl) => {
    earth(cl, 20, W - 20);
    cl.shape([[30, G], [34, G - 60], [34, 430], [90, 330], [170, 290], [250, 345], [330, 430], [420, 520], [560, 600], [700, 690], [820, 770], [900, G], [700, G + 4], [450, G + 6], [200, G + 4], [60, G + 4]], 'olive', 62, { w: 3.8 });
    for (const [c, p] of [
      ['sage', [[60, 390], [170, 305], [235, 360], [190, 470], [110, 560], [40, 600]]],
      ['terra', [[240, 365], [330, 440], [430, 540], [580, 625], [730, 725], [850, G - 4], [560, G - 4], [430, 740], [300, 620], [210, 480]]],
      ['buff', [[262, 430], [340, 510], [450, 610], [590, 700], [690, G - 6], [600, G - 6], [470, 725], [330, 600]]]]) cl.shape(p, c, 40);
    for (let a = 0; a < 4; a++) cl.line([[285 + a * 18, 470 + a * 42], [380 + a * 30, 560 + a * 44], [470 + a * 50, 640 + a * 42]], 'russet', 4);
    house(cl, 470, 712, 120, 72, 50, 24, 'cream', 'blue'); house(cl, 625, 800, 126, 74, 52, -19, 'cream', 'teal'); house(cl, 772, G - 24, 120, 60, 50, 13, 'buff', 'blue', false);
    for (const [x, y, r] of [[400, 545, 20], [455, 600, 14], [610, 655, 19], [590, 800, 22], [735, 730, 17], [890, 806, 24], [930, 822, 14], [330, 500, 13], [700, 815, 15]]) rock(cl, x, y, r);
    cl.text(400, 164, 'HERE THE *MOUNTAIN FELL AT ~PUNO IN PERU :'); cl.text(400, 226, 'AND AT LEAST XXIII PEOPLE DIED :'); cl.text(400, 288, 'OTHERS ARE NOT YET FOUND');
    tree(cl, W - 125, 280, 0.7, 'olive', 'russet');
  });
  const spade = (cl, { hf: [x, y] }) => {
    cl.line([[x + 62, y - 92], [x, y], [x - 52, y + 78]], 'russet', 6, false);
    cl.shape([[-42, 62], [-62, 78], [-92, 122], [-58, 112], [-36, 86]].map(([a, b]) => [x + a, y + b]), 'grey', 50, { w: 2.6 });
  };
  const dig = { lean: 30, nod: 10, af: [28, -30], hf: 'grip', ab: [40, -15], hb: 'grip', lf: [24, -8], lb: [-14, -30], feet: [80, 62], sad: true };
  return {
    width: W, beasts: ['sprig', null],
    items: [
      back,
      figure({ who: 'man1', x: 1040, f: -1, held: spade, motion: loop([[1, 0.7, dig], [0.5, 0.8, { ...dig, lean: 20, af: [42, 6], ab: [54, 18], nod: 4 }]]) }),
      figure({ who: 'widow', x: 1210, f: -1, motion: between({ af: [52, 168], ab: [40, 158], lean: 12, nod: 24, sad: true }, { lean: 15, nod: 30 }, 2.2, 1.2) }),
      figure({ who: 'widow2', x: 1375, S: 3.85, f: -1, phase: 1, motion: between({ af: [75, 40], ab: [20, 30], lean: 8, nod: 20, sad: true }, { af: [66, 52], nod: 26 }, 2.6, 1.2) }),
      figure({ who: 'messenger', x: 1520, f: -1, phase: 2, motion: between({ nod: 28, lean: 5, af: [18, 70], ab: [12, 75], sad: true }, { nod: 33, lean: 7 }, 3, 1.2) }),
    ],
  };
}

export const SCENES = { starship, cyber, puno };
