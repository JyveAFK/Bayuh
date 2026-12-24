// Things that are not people: border beasts, trees, houses and stage props.
import { smooth } from './stitch.js';
import { limb } from './folk.js';

export const GROUND = 836;
export const HEIGHT = 1000;
const HARD = { smoothed: false };

export function beast(cl, kind, x, y, s = 1, f = 1, col = 'terra', col2 = 'teal') {
  const T = ([a, b]) => [x + (f > 0 ? a : 120 - a) * s, y + b * s];
  const sh = (ps, c, a = 0, w = 2.2) => cl.shape(ps.map(T), c, a, { w, couch: 10 });
  const li = (ps, c = 'ink', w = 2) => cl.line(ps.map(T), c, w);
  const disc = (a, b, r, c) => cl.dot(...T([a, b]), r * s, c);
  if (kind === 'bird') {
    li([[58, 58], [56, 78], [66, 79]]); li([[70, 58], [72, 78], [82, 79]]);
    sh([[18, 50], [35, 30], [60, 28], [78, 22], [88, 8], [100, 6], [106, 14], [118, 19], [105, 22], [98, 34], [88, 52], [65, 62], [40, 60], [0, 78], [4, 64]], col);
    sh([[35, 36], [62, 34], [74, 46], [50, 53], [18, 64]], col2, 20); li([[98, 13], [99, 14]]);
  } else if (kind === 'lion') {
    li([[20, 40], [4, 32], [6, 10], [22, 6], [27, 16]], col, 4);
    sh([[18, 38], [40, 30], [70, 30], [84, 16], [100, 12], [112, 22], [116, 32], [104, 38], [96, 46], [92, 58], [98, 78], [88, 78], [80, 58], [50, 54], [40, 62], [44, 78], [34, 78], [24, 60]], col);
    sh([[72, 30], [84, 14], [96, 12], [94, 28], [88, 44], [76, 48]], col2, 60); li([[103, 21], [104, 22]]);
  } else if (kind === 'roo') {
    sh([[88, 0], [92, 10], [106, 16], [110, 22], [98, 26], [90, 32], [84, 42], [94, 50], [90, 55], [78, 51], [74, 62], [66, 70], [84, 76], [84, 80], [50, 80], [46, 70], [34, 68], [10, 80], [-4, 80], [22, 62], [36, 42], [56, 28], [76, 20], [80, 10], [80, 0]], col, 30);
    li([[97, 16], [98, 17]]); li([[60, 46], [48, 56], [52, 70]]);
  } else if (kind === 'fish') {
    sh([[0, 40], [25, 20], [70, 22], [95, 38], [118, 18], [110, 40], [118, 62], [95, 44], [70, 58], [25, 58]], col);
    li([[26, 22], [33, 40], [26, 56]]); li([[14, 34], [15, 35]]);
    for (const i of [46, 62, 78]) li([[i, 28], [i + 6, 40], [i, 52]], col2);
  } else if (kind === 'star') {
    for (let a = 0; a < 8; a++) {
      const c = Math.cos((a * Math.PI) / 4), d = Math.sin((a * Math.PI) / 4);
      li([[60 + 10 * c, 40 + 10 * d], [60 + 36 * c, 40 + 36 * d]], a % 2 ? col2 : col, 4);
    }
    disc(60, 40, 12, 'gold');
  } else if (kind === 'coin') {
    [[24, 52], [60, 28], [96, 52]].forEach(([a, b], i) => {
      disc(a, b, 19, i % 2 ? 'grey' : 'buff'); li([[a - 8, b], [a + 8, b]], 'ink', 2.2); li([[a, b - 8], [a, b + 8]], 'ink', 2.2);
    });
  } else if (kind === 'ball') {
    disc(60, 40, 28, col); li([[34, 32], [60, 42], [86, 32]], 'ink', 2.2); li([[60, 42], [58, 66]], 'ink', 2.2);
  } else if (kind === 'sprig') {
    li([[60, 80], [56, 50], [62, 22]], col2, 4);
    for (const [a, b, g] of [[56, 56, -1], [58, 40, 1], [62, 24, -1]]) li([[a, b], [a + g * 18, b - 8], [a + g * 30, b + 2], [a + g * 24, b + 10], [a + g * 17, b + 4]], col2, 3.4);
    sh([[62, 24], [54, 12], [62, 0], [70, 12]], col, 90);
  }
}

/** The two decorative borders. A null in the list leaves a compartment empty. */
export function borders(cl, W, beasts) {
  for (const y of [24, 130, 870, 976]) {
    const n = Math.ceil(W / 60);
    cl.line(Array.from({ length: n + 1 }, (_, i) => [(i * W) / n, y + (i % n ? cl.r.between(-1.6, 1.6) : 0)]), y === 24 || y === 976 ? 'ink' : 'navy', 4);
  }
  const n = Math.round(W / 172), cw = W / n, cols = ['terra', 'teal', 'gold', 'blue', 'sage'];
  [38, 884].forEach((y, row) => {
    for (let i = 0; i < n; i++) {
      const x = i * cw, d = i % 2 ? 1 : -1;
      // The first slanted bar leans off the panel edge, so it starts further in.
      const x0 = i ? x : 30;
      cl.line([[x0, y - 8], [x0 + 26 * d, y + 86]], 'terra', 4, false);
      cl.line([[x0 + 11, y - 8], [x0 + 11 + 26 * d, y + 86]], 'olive', 4, false);
      const kind = beasts[(i + row * 2) % beasts.length];
      if (kind) beast(cl, kind, x + cw / 2 - 43 + (i ? 0 : 8), y + 5, 0.84, ((i >> 1) + row) % 2 ? 1 : -1, cols[(i * 2 + row) % 5], cols[(i * 2 + row + 3) % 5]);
    }
  });
}

export function earth(cl, x0, x1) {
  const ps = [];
  for (let x = x0; x < x1; x += 70) ps.push([x, GROUND + cl.r.between(-5, 5)]);
  ps.push([x1, GROUND]);
  cl.line(ps, 'olive', 4.5); cl.line(ps.slice(0, -1).map(([a, b]) => [a + 20, b + 13]), 'sage', 3.4);
}

export function tree(cl, x, h = 430, s = 1, c1 = 'teal', c2 = 'terra') {
  const branch = (q, c, a, w) => { cl.laid(q, c, a, 11); cl.stem(q, 'ink', w, true); };
  for (const [phase, c] of [[0, c1], [Math.PI, c2]]) {
    const ps = Array.from({ length: 8 }, (_, t) => [x + Math.sin(phase + t * 1.25) * 13 * s, GROUND - (t / 7) * h * 0.55]);
    branch(limb(ps, Array(8).fill(9 * s)), c, 0, 2.6);
  }
  const by = GROUND - h * 0.53;
  for (const [a, L, c] of [[-62, 0.32, c1], [58, 0.34, c2], [-28, 0.44, c2], [26, 0.46, c1], [0, 0.4, 'gold']]) {
    const r = (a * Math.PI) / 180, e = [x + Math.sin(r) * h * L, by - Math.cos(r) * h * L];
    const m = [(x + e[0]) / 2 - Math.cos(r) * 14, (by + e[1]) / 2 - Math.sin(r) * 14];
    branch(smooth(limb([[x, by], m, e], [7 * s, 6 * s, 4 * s]), true), c, 90, 2.4);
    [-55, 0, 55].forEach((da, i) => {
      const t = r + (da * Math.PI) / 180, u = [Math.sin(t), -Math.cos(t)];
      const z = (p, w) => [e[0] + (u[0] * p - u[1] * w) * s, e[1] + (u[1] * p + u[0] * w) * s];
      cl.shape([z(0, 0), z(14, -10), z(32, -8), z(44, 2), z(30, 9), z(12, 8)], ['teal', 'sage', 'olive'][i], a + da, { w: 2.2, couch: 10 });
    });
  }
}

export function house(cl, x, y, w, h, roof, tilt, wall, tiles, door = true) {
  const a = (tilt * Math.PI) / 180;
  const A = (ps) => ps.map(([p, q]) => [x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a)]);
  cl.shape(A([[0, 0], [0, -h], [w, -h], [w, 0]]), wall, tilt, HARD);
  cl.shape(A([[-16, -h], [w * 0.2, -h - roof], [w * 0.8, -h - roof], [w + 16, -h]]), tiles, 90 + tilt, HARD);
  for (const t of [1 / 3, 2 / 3]) cl.line(A([[-16 + (w * 0.2 + 16) * t, -h - roof * t], [w + 16 - (w * 0.2 + 16) * t, -h - roof * t]]), 'ink', 2, false);
  if (door) cl.shape(A([[w * 0.36, 0], [w * 0.36, -h * 0.5], [w * 0.5, -h * 0.68], [w * 0.64, -h * 0.5], [w * 0.64, 0]]), 'navy', tilt, { w: 2.4, smoothed: false });
}

export function rock(cl, x, y, r) {
  const b = cl.r.between;
  cl.shape(Array.from({ length: 7 }, (_, k) => [x + r * b(0.78, 1.2) * Math.cos((k * Math.PI) / 3.5), y + r * b(0.72, 1.05) * Math.sin((k * Math.PI) / 3.5)]),
    cl.r.pick(['grey', 'buff', 'grey']), cl.r.pick([20, 70]), { w: 2.6, couch: 9 });
}

export const flame = (cl, x, y, l, w, c) => cl.shape([[x - w, y], [x - w * 1.1, y + l * 0.3], [x - w * 0.3, y + l * 0.62], [x - w * 0.5, y + l * 0.8], [x + w * 0.1, y + l],
  [x + w * 0.35, y + l * 0.65], [x + w, y + l * 0.35], [x + w, y]], c, 90, { w: 2.4, couch: 11 });

export const moon = (cl, x, y) => cl.shape([[0, 0], [32, 16], [42, 50], [24, 82], [-8, 90], [12, 66], [16, 38]].map(([a, b]) => [x + a, y + b]), 'gold', 90, { w: 2.6 });

// Carried things. Each takes the hands returned by drawFolk.
export const HELD = {
  spear(cl, { hf: [x, y] }) {
    cl.line([[x, y + 195], [x, y - 185]], 'russet', 5, false);
    cl.shape([[x, y - 229], [x + 10, y - 197], [x, y - 185], [x - 10, y - 197]], 'grey', 90, { w: 2.2, smoothed: false });
  },
  shield(cl, { hf: [hx, hy], f }, _flick, colour = 'sage') {
    const x = hx + 6 * f, y = hy + 20, P = [[0, -78], [34, -70], [44, -40], [34, 20], [0, 104], [-34, 20], [-44, -40], [-34, -70]];
    const R = (k) => ([a, b]) => [x + 0.92 * k * a, y + 0.92 * k * b];
    cl.shape(P.map(R(1)), colour, 90, { w: 3.2 }); cl.stem(smooth(P.map(R(0.82)), true), 'terra', 3, true);
    for (const g of [1, -1]) cl.line([[0, 60], [g * 16, 20], [g * 4, -10], [g * 20, -40], [g * 8, -52]].map(R(1)), 'teal', 3.4);
    cl.dot(x, y - 17, 7.4, 'terra');
  },
  candle(cl, { hf: [x, y] }, flick) {
    cl.shape([[x - 7, y + 16], [x - 7, y - 46], [x + 7, y - 46], [x + 7, y + 16]], 'cream', 90, { w: 2.2, smoothed: false });
    const lean = [0, 4, -1, -4][flick], tall = [40, 34, 43, 37][flick];
    cl.shape([[x, y - 48], [x - 10, y - 60], [x + lean, y - 50 - tall], [x + 10, y - 60]], 'gold', 90, { w: 2.2, couch: 9 });
  },
  cup(cl, { hf, hb }) {
    const x = (hf[0] + hb[0]) / 2, y = Math.min(hf[1], hb[1]) - 6;
    for (const g of [1, -1]) cl.line([[x + g * 26, y - 66], [x + g * 52, y - 62], [x + g * 44, y - 34], [x + g * 18, y - 26]], 'gold', 5);
    cl.shape([[x - 32, y - 78], [x + 32, y - 78], [x + 24, y - 34], [x + 7, y - 18], [x + 20, y + 4], [x - 20, y + 4], [x - 7, y - 18], [x - 24, y - 34]], 'gold', 90, { smoothed: false, w: 2.8 });
    cl.line([[x - 27, y - 58], [x + 27, y - 58]], 'terra', 4, false);
  },
};

// Props the computer can place. Each is drawn standing on the ground around x.
export const PROPS = {
  tree(cl, x) { tree(cl, x, 340, 0.85); },
  wheel(cl, x) {
    const cy = GROUND - 205, R = 168, at = (a, r) => [x + r * Math.cos(a), cy + r * Math.sin(a)];
    for (const g of [1, -1]) cl.shape([[x + g * 12, cy - 16], [x + g * 128, GROUND], [x + g * 100, GROUND], [x - g * 8, cy + 4]], 'russet', 80, HARD);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      if (i < 6) cl.line([at(a, R - 10), at(a + Math.PI, R - 10)], i % 2 ? 'terra' : 'olive', 7, false);
      cl.shape([at(a - 0.05, R - 8), at(a - 0.05, R + 24), at(a + 0.07, R + 24), at(a + 0.07, R - 8)], i % 2 ? 'blue' : 'teal', (a * 180) / Math.PI, { w: 2.4, smoothed: false });
    }
    for (const [r, c] of [[R, 'gold'], [R - 14, 'olive']]) {
      const ring = Array.from({ length: 48 }, (_, i) => at((i * Math.PI) / 24, r));
      cl.stem(ring, c, 9, true);
    }
    for (const r of [R + 6, R - 21]) cl.stem(Array.from({ length: 48 }, (_, i) => at((i * Math.PI) / 24, r)), 'ink', 2.6, true);
    cl.dot(x, cy, 24, 'gold', 3);
  },
  table(cl, x) {
    for (const g of [1, -1]) cl.shape([[x + g * 96, GROUND - 130], [x + g * 112, GROUND], [x + g * 88, GROUND], [x + g * 76, GROUND - 130]], 'russet', 90, HARD);
    cl.shape([[x - 128, GROUND - 160], [x + 128, GROUND - 160], [x + 134, GROUND - 130], [x - 134, GROUND - 130]], 'olive', 0, HARD);
    cl.shape([[x - 70, GROUND - 160], [x + 70, GROUND - 160], [x + 62, GROUND - 84], [x + 30, GROUND - 98], [x, GROUND - 82], [x - 30, GROUND - 98], [x - 62, GROUND - 84]], 'terra', 90, HARD);
    cl.line([[x - 62, GROUND - 108], [x + 62, GROUND - 108]], 'gold', 4, false);
    cl.shape([[x - 34, GROUND - 174], [x + 34, GROUND - 180], [x + 36, GROUND - 162], [x - 36, GROUND - 160]], 'cream', 0, { w: 2.4, smoothed: false });
  },
  throne(cl, x) {
    cl.shape([[x - 62, GROUND - 12], [x - 62, GROUND - 330], [x - 40, GROUND - 372], [x, GROUND - 398], [x + 40, GROUND - 372], [x + 62, GROUND - 330], [x + 62, GROUND - 12]], 'gold', 90, HARD);
    cl.shape([[x - 42, GROUND - 160], [x - 42, GROUND - 320], [x, GROUND - 356], [x + 42, GROUND - 320], [x + 42, GROUND - 160]], 'blue', 90, HARD);
    for (const y of [220, 290]) beast(cl, 'star', x - 24, GROUND - y - 16, 0.4, 1, 'gold', 'cream');
    cl.shape([[x - 88, GROUND - 130], [x + 88, GROUND - 130], [x + 78, GROUND - 160], [x - 78, GROUND - 160]], 'terra', 0, HARD);
    cl.shape([[x - 80, GROUND - 128], [x + 80, GROUND - 128], [x + 80, GROUND - 28], [x - 80, GROUND - 28]], 'olive', 90, HARD);
    for (const dx of [-46, 0, 46]) cl.shape([[x + dx - 14, GROUND - 28], [x + dx - 14, GROUND - 84], [x + dx, GROUND - 104], [x + dx + 14, GROUND - 84], [x + dx + 14, GROUND - 28]], 'navy', 90, { w: 2.4, smoothed: false });
    cl.shape([[x - 100, GROUND], [x - 100, GROUND - 28], [x + 100, GROUND - 28], [x + 100, GROUND]], 'buff', 0, HARD);
    for (const g of [1, -1]) cl.dot(x + g * 62, GROUND - 344, 13, 'terra');
    cl.dot(x, GROUND - 404, 13, 'terra');
  },
  bed(cl, x) {
    cl.shape([[x - 170, GROUND], [x - 170, GROUND - 210], [x - 144, GROUND - 210], [x - 144, GROUND]], 'russet', 0, HARD);
    cl.shape([[x + 148, GROUND], [x + 148, GROUND - 150], [x + 172, GROUND - 150], [x + 172, GROUND]], 'russet', 0, HARD);
    cl.shape([[x - 144, GROUND - 34], [x - 144, GROUND - 66], [x + 148, GROUND - 66], [x + 148, GROUND - 34]], 'olive', 0, HARD);
    cl.shape([[x - 142, GROUND - 68], [x - 142, GROUND - 108], [x + 146, GROUND - 108], [x + 146, GROUND - 68]], 'cream', 90, HARD);
    cl.shape([[x - 40, GROUND - 58], [x - 46, GROUND - 114], [x + 146, GROUND - 114], [x + 146, GROUND - 58]], 'teal', 0, HARD);
    for (const dx of [0, 48, 96]) cl.line([[x + dx - 12, GROUND - 108], [x + dx - 8, GROUND - 64]], 'gold', 5, false);
    cl.shape([[x - 136, GROUND - 108], [x - 138, GROUND - 136], [x - 98, GROUND - 146], [x - 60, GROUND - 134], [x - 62, GROUND - 108]], 'buff', 20);
    for (const [dx, h] of [[-157, 218], [160, 158]]) cl.dot(x + dx, GROUND - h, 13, 'gold');
  },
  ball(cl, x) { beast(cl, 'ball', x - 60, GROUND - 70, 1, 1, 'cream'); },
};
