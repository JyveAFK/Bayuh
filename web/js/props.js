// Things that are not people: border beasts, trees, houses and stage props.
import { smooth } from './stitch.js';
import { drawFolk, limb } from './folk.js';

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

// Shorthand for the props below: points are given as [right of x, height above the ground].
const on = (x) => (ps) => ps.map(([a, b]) => [x + a, GROUND - b]);
const box = (cl, x, a0, b0, a1, b1, colour, angle = 90, w = 3) => cl.shape(on(x)([[a0, b0], [a0, b1], [a1, b1], [a1, b0]]), colour, angle, { w, smoothed: false });
const arch = (cl, x, b, r, h, colour) => cl.shape(on(x)([[-r, b], [-r, b + h * 0.7], [-r * 0.6, b + h * 0.92], [0, b + h], [r * 0.6, b + h * 0.92], [r, b + h * 0.7], [r, b]]), colour, 90, { w: 2.6, smoothed: false });
function waves(cl, x0, x1, rows, drop = 0) {
  const n = Math.max(3, Math.round((x1 - x0) / 38));
  for (let j = 0; j < rows; j++) cl.line(Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, GROUND + drop + j * 18 + (i % 2 ? 7 : -7)]), j % 2 ? 'teal' : 'blue', 4.4);
}
function wheelOf(cl, x, r) {
  const ring = (k) => Array.from({ length: 28 }, (_, i) => [x + k * Math.cos((i * Math.PI) / 14), GROUND - r + k * Math.sin((i * Math.PI) / 14)]);
  cl.bare(ring(r));
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4 + 0.2; cl.line([[x + r * Math.cos(a), GROUND - r + r * Math.sin(a)], [x - r * Math.cos(a), GROUND - r - r * Math.sin(a)]], 'terra', 5, false); }
  cl.stem(ring(r - 4), 'russet', 8, true); cl.dot(x, GROUND - r, 9, 'gold');
}

export function sun(cl, x, y) {
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, u = [Math.cos(a), Math.sin(a)], r = i % 2 ? 44 : 50; cl.line([[x + 50 + u[0] * 32, y + 55 + u[1] * 32], [x + 50 + u[0] * r, y + 55 + u[1] * r]], i % 2 ? 'terra' : 'gold', 5, false); }
  cl.dot(x + 50, y + 55, 28, 'gold', 2.6);
}
export function cloud(cl, x, y) {
  cl.shape([[0, 44], [14, 22], [40, 18], [62, 2], [92, 8], [106, 24], [130, 30], [136, 50], [100, 58], [40, 58]].map(([a, b]) => [x + a, y + b]), 'grey', 0, { w: 2.8 });
  for (let i = 0; i < 4; i++) cl.line([[x + 32 + i * 26, y + 68], [x + 22 + i * 26, y + 98]], 'blue', 4, false);
}
export function comet(cl, x, y) {
  [[0, 'terra'], [14, 'gold'], [28, 'terra'], [42, 'gold']].forEach(([d, c], i) => cl.line([[x + 6 + i * 4, y + 4 + d], [x + 70, y + 20 + d * 0.7], [x + 150, y + 44 + d * 0.3]], c, 5));
  cl.dot(x + 172, y + 52, 24, 'gold', 2.8); for (const a of [-0.7, 0, 0.7]) cl.line([[x + 172 + 26 * Math.cos(a), y + 52 + 26 * Math.sin(a)], [x + 172 + 36 * Math.cos(a), y + 52 + 36 * Math.sin(a)]], 'terra', 4, false);
}
export function stool(cl, x) {
  for (const g of [1, -1]) cl.shape(on(x)([[g * 34, 92], [g * 46, 0], [g * 30, 0], [g * 18, 92]]), 'russet', 90, HARD);
  box(cl, x, -50, 88, 50, 108, 'olive', 0);
}

// What can stand at the end of a scene.
export const ENDINGS = {
  tree: (cl, x) => tree(cl, x, 340, 0.85),
  goldTree: (cl, x) => tree(cl, x, 390, 0.8, 'gold', 'russet'),
  smallTree: (cl, x) => tree(cl, x, 270, 0.75, 'sage', 'blue'),
  bareTree(cl, x) {
    const o = on(x);
    for (const ps of [[[0, 0], [-6, 90], [4, 170], [-4, 250]], [[2, 150], [40, 200], [48, 250]], [[-4, 110], [-44, 160], [-50, 214]], [[0, 200], [26, 246], [22, 290]], [[-2, 210], [-26, 250], [-24, 284]]]) cl.line(o(ps), 'olive', 7);
  },
  pine(cl, x) {
    box(cl, x, -8, 0, 8, 80, 'russet');
    [[70, 86, 78], [150, 68, 70], [224, 48, 66]].forEach(([b, w, h], i) => cl.shape(on(x)([[-w, b], [-w * 0.3, b + h * 0.6], [0, b + h + 26], [w * 0.3, b + h * 0.6], [w, b], [w * 0.3, b + 12], [-w * 0.3, b + 12]]), ['teal', 'sage', 'teal'][i], 70, { w: 2.8, smoothed: false }));
  },
  vine(cl, x) {
    const c = Array.from({ length: 12 }, (_, i) => [Math.sin(i * 0.95) * 26, i * 27]);
    cl.line(on(x)(c), 'olive', 8);
    c.slice(2).forEach(([a, b], i) => { const g = i % 2 ? 1 : -1; cl.shape(on(x)([[a, b], [a + g * 18, b + 16], [a + g * 42, b + 14], [a + g * 50, b - 4], [a + g * 28, b - 10]]), ['teal', 'terra', 'sage', 'gold'][i % 4], 30 * g, { w: 2.2, couch: 10 }); });
  },
  turret(cl, x) {
    box(cl, x, -36, 0, 36, 250, 'cream', 0); cl.shape(on(x)([[-50, 250], [0, 340], [50, 250]]), 'terra', 90, HARD);
    arch(cl, x, 0, 18, 76, 'russet'); arch(cl, x, 150, 12, 50, 'navy'); cl.line(on(x)([[-34, 120], [34, 120]]), 'russet', 3, false);
  },
};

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
  scroll(cl, { hf: [x, y], f }) {
    cl.shape([[x - 6 * f, y - 16], [x + 46 * f, y - 24], [x + 50 * f, y + 40], [x - 2 * f, y + 48]], 'cream', 90, { w: 2.4, smoothed: false });
    for (let i = 0; i < 4; i++) cl.line([[x + 4 * f, y - 6 + i * 12], [x + 38 * f, y - 12 + i * 12]], i ? 'navy' : 'terra', 2.2, false);
  },
  key(cl, { hf: [x, y], f }) {
    cl.line([[x - 8 * f, y], [x + 86 * f, y - 26]], 'gold', 8, false);
    cl.line([[x + 80 * f, y - 24], [x + 87 * f, y + 2]], 'gold', 7, false); cl.line([[x + 62 * f, y - 19], [x + 68 * f, y + 3]], 'gold', 7, false);
    cl.stem(Array.from({ length: 14 }, (_, i) => [x - 24 * f + 18 * Math.cos((i * Math.PI) / 7), y + 5 + 18 * Math.sin((i * Math.PI) / 7)]), 'gold', 7, true);
  },
  staff(cl, { hf: [x, y] }) { cl.line([[x, y + 175], [x, y - 120]], 'russet', 7, false); cl.dot(x, y - 130, 14, 'gold'); },
  flask(cl, { hf: [x, y], f }) {
    const a = x + 6 * f;
    cl.shape([[a - 7, y - 44], [a + 7, y - 44], [a + 7, y - 24], [a + 22, y - 2], [a + 16, y + 18], [a - 16, y + 18], [a - 22, y - 2], [a - 7, y - 24]], 'teal', 90, { w: 2.4 }); cl.line([[a - 10, y - 46], [a + 10, y - 46]], 'russet', 7, false);
  },
  purse(cl, { hf: [x, y] }) {
    cl.shape([[x - 8, y + 2], [x - 26, y + 30], [x - 20, y + 54], [x + 20, y + 54], [x + 26, y + 30], [x + 8, y + 2]], 'russet', 90, { w: 2.6 }); cl.line([[x - 11, y + 10], [x + 11, y + 10]], 'gold', 5, false); cl.dot(x, y + 34, 9, 'gold');
  },
  banner(cl, { hf: [x, y], f }) {
    cl.line([[x, y + 175], [x, y - 190]], 'russet', 6, false);
    cl.shape([[x + 3 * f, y - 186], [x + 78 * f, y - 180], [x + 60 * f, y - 150], [x + 80 * f, y - 118], [x + 3 * f, y - 112]], 'blue', 0, { w: 2.6, smoothed: false }); cl.line([[x + 6 * f, y - 150], [x + 56 * f, y - 150]], 'gold', 7, false);
  },
  hammer(cl, { hf: [x, y], f }) {
    cl.line([[x - 12 * f, y + 26], [x + 24 * f, y - 62]], 'russet', 7, false);
    cl.shape([[x + 2 * f, y - 82], [x + 58 * f, y - 58], [x + 48 * f, y - 36], [x - 8 * f, y - 60]], 'grey', 24, { w: 2.6, smoothed: false });
  },
  book(cl, { hf: [x, y], f }) {
    cl.shape([[x - 8 * f, y - 18], [x + 20 * f, y - 8], [x + 50 * f, y - 26], [x + 52 * f, y + 14], [x + 22 * f, y + 30], [x - 6 * f, y + 20]], 'cream', 90, { w: 2.6, smoothed: false }); cl.line([[x + 21 * f, y - 8], [x + 22 * f, y + 30]], 'terra', 4, false);
  },
  basket(cl, { hf: [x, y] }) {
    for (const a of [-16, 0, 16]) cl.dot(x + a, y - 14, 13, a ? 'terra' : 'gold');
    cl.shape([[x - 36, y - 10], [x + 36, y - 10], [x + 26, y + 30], [x - 26, y + 30]], 'buff', 0, { w: 2.6, smoothed: false }); cl.line([[x - 32, y + 6], [x + 32, y + 6]], 'russet', 3.4, false);
  },
  sprig(cl, { hf: [x, y] }) {
    cl.line([[x, y + 34], [x + 2, y - 20], [x - 2, y - 70]], 'olive', 4.4);
    for (const [b, g] of [[4, 1], [-14, -1], [-32, 1], [-50, -1]]) cl.shape([[x, y + b], [x + g * 16, y + b - 16], [x + g * 30, y + b - 14], [x + g * 18, y + b - 2]], 'sage', 20 * g, { w: 2 });
  },
  horn(cl, { hf: [x, y], f }) {
    cl.shape([[x - 20 * f, y - 5], [x + 40 * f, y - 16], [x + 82 * f, y - 44], [x + 92 * f, y + 10], [x + 40 * f, y + 2], [x - 20 * f, y + 3]], 'gold', 0, { w: 2.6, smoothed: false }); cl.line([[x + 36 * f, y - 16], [x + 38 * f, y + 2]], 'terra', 5, false);
  },
  spade(cl, { hf: [x, y], f }) {
    cl.line([[x - 62 * f, y - 92], [x, y], [x + 52 * f, y + 74]], 'russet', 6, false);
    cl.shape([[42, 58], [62, 74], [88, 114], [58, 106], [36, 82]].map(([a, b]) => [x + a * f, y + b]), 'grey', 50, { w: 2.6 });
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
  throne(cl, x, taken = false) {
    cl.shape([[x - 62, GROUND - 12], [x - 62, GROUND - 330], [x - 40, GROUND - 372], [x, GROUND - 398], [x + 40, GROUND - 372], [x + 62, GROUND - 330], [x + 62, GROUND - 12]], 'gold', 90, HARD);
    cl.shape([[x - 42, GROUND - 160], [x - 42, GROUND - 320], [x, GROUND - 356], [x + 42, GROUND - 320], [x + 42, GROUND - 160]], 'blue', 90, HARD);
    if (!taken) for (const y of [220, 290]) beast(cl, 'star', x - 24, GROUND - y - 16, 0.4, 1, 'gold', 'cream');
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
  // ---- Buildings ----
  castle(cl, x) {
    const o = on(x);
    box(cl, x, -110, 0, 110, 190, 'buff', 0);
    for (const g of [1, -1]) {
      box(cl, x, g * 110 - 38, 0, g * 110 + 38, 270, 'grey', 0);
      cl.shape(o([[-46, 270], [-46, 306], [-24, 306], [-24, 290], [-10, 290], [-10, 306], [10, 306], [10, 290], [24, 290], [24, 306], [46, 306], [46, 270]].map(([a, b]) => [a + g * 110, b])), 'terra', 0, HARD);
      box(cl, x, g * 110 - 8, 170, g * 110 + 8, 215, 'navy', 90, 2.2);
    }
    for (const b of [50, 100, 150]) cl.line(o([[-70, b], [70, b]]), 'russet', 2, false);
    arch(cl, x, 0, 38, 110, 'navy');
  },
  hall(cl, x) {
    const o = on(x);
    box(cl, x, -160, 0, 160, 150, 'cream');
    cl.shape(o([[-190, 150], [-130, 285], [130, 285], [190, 150]]), 'terra', 90, HARD);
    for (const b of [184, 218, 252]) cl.line(o([[-190 + (b - 150) * 0.44, b], [190 - (b - 150) * 0.44, b]]), 'russet', 3, false);
    for (const a of [-150, -62, 62, 150]) box(cl, x, a - 11, 0, a + 11, 150, 'blue', 90, 2.4);
    arch(cl, x, 0, 34, 116, 'olive'); arch(cl, x - 106, 40, 16, 60, 'navy'); arch(cl, x + 106, 40, 16, 60, 'navy');
  },
  church(cl, x) {
    const o = on(x);
    box(cl, x, -60, 0, 140, 130, 'buff'); cl.shape(o([[-60, 130], [-40, 215], [120, 215], [156, 130]]), 'teal', 90, HARD);
    box(cl, x, -130, 0, -50, 230, 'cream'); cl.shape(o([[-142, 230], [-90, 350], [-38, 230]]), 'terra', 90, HARD);
    cl.line(o([[-90, 350], [-90, 392]]), 'gold', 5, false); cl.line(o([[-104, 376], [-76, 376]]), 'gold', 5, false);
    arch(cl, x - 90, 150, 16, 50, 'navy'); arch(cl, x - 90, 0, 22, 80, 'russet');
    for (const a of [0, 50, 100]) arch(cl, x + a, 34, 13, 62, 'blue');
  },
  door(cl, x) {
    const o = on(x);
    cl.shape(o([[-96, 0], [-96, 220], [-60, 290], [0, 320], [60, 290], [96, 220], [96, 0]]), 'grey', 0, HARD);
    cl.shape(o([[-68, 0], [-68, 206], [-40, 256], [0, 278], [40, 256], [68, 206], [68, 0]]), 'russet', 90, HARD);
    cl.line(o([[0, 0], [0, 276]]), 'ink', 3, false);
    for (const b of [60, 180]) cl.line(o([[-66, b], [66, b]]), 'gold', 6, false);
    box(cl, x, -80, 108, 80, 128, 'olive', 0); // the bar across it
    for (const g of [1, -1]) cl.dot(x + g * 18, GROUND - 150, 8, 'gold');
  },
  countingHouse(cl, x) {
    const o = on(x);
    box(cl, x, -110, 0, 110, 170, 'grey', 0); cl.shape(o([[-130, 170], [0, 262], [130, 170]]), 'blue', 90, HARD);
    cl.dot(x, GROUND - 204, 20, 'gold'); cl.line(o([[0, 192], [0, 216]]), 'ink', 3, false);
    for (const a of [-92, -46, 46, 92]) box(cl, x, a - 9, 12, a + 9, 170, 'cream', 90, 2.4);
    box(cl, x, -28, 0, 28, 110, 'navy'); for (const b of [30, 60, 90]) cl.line(o([[-28, b], [28, b]]), 'gold', 5, false);
    box(cl, x, -124, 0, 124, 13, 'buff', 0);
  },
  watchtower(cl, x) {
    const o = on(x);
    cl.shape(o([[-62, 0], [-48, 270], [48, 270], [62, 0]]), 'buff', 90, HARD);
    for (let b = 0; b < 270; b += 90) { cl.line(o([[-58 + b / 20, b], [55 - b / 20, b + 90]]), 'russet', 5, false); cl.line(o([[58 - b / 20, b], [-55 + b / 20, b + 90]]), 'terra', 5, false); }
    cl.shape(o([[-66, 270], [-66, 318], [-40, 318], [-40, 298], [-13, 298], [-13, 318], [13, 318], [13, 298], [40, 298], [40, 318], [66, 318], [66, 270]]), 'terra', 0, HARD);
  },
  windmill(cl, x) {
    const o = on(x), cy = GROUND - 232;
    cl.shape(o([[-62, 0], [-40, 220], [40, 220], [62, 0]]), 'cream', 90, HARD); cl.shape(o([[-50, 216], [-20, 270], [20, 270], [50, 216]]), 'terra', 90, HARD);
    arch(cl, x, 0, 20, 70, 'navy'); arch(cl, x, 120, 12, 40, 'navy');
    for (const a of [0.45, 0.45 + Math.PI / 2, 0.45 + Math.PI, 0.45 + Math.PI * 1.5]) {
      const u = [Math.cos(a), Math.sin(a)], q = (l, w) => [x + u[0] * l - u[1] * w, cy + u[1] * l + u[0] * w];
      cl.shape([q(34, 3), q(148, 3), q(148, 36), q(34, 28)], 'sage', (a * 180) / Math.PI, { w: 2.4, smoothed: false }); cl.line([q(0, 0), q(154, 0)], 'russet', 6, false);
    }
    cl.dot(x, cy, 12, 'gold');
  },
  bridge(cl, x) {
    const o = on(x);
    cl.shape(o([[-220, 0], [-220, 60], [-120, 112], [0, 130], [120, 112], [220, 60], [220, 0], [166, 0], [150, 46], [110, 66], [70, 46], [54, 0], [-54, 0], [-70, 46], [-110, 66], [-150, 46], [-166, 0]]), 'grey', 0, HARD);
    cl.line(o([[-220, 82], [-120, 134], [0, 152], [120, 134], [220, 82]]), 'terra', 6);
    waves(cl, x - 160, x - 60, 1, -6); waves(cl, x + 60, x + 160, 1, -6);
  },
  tent(cl, x) {
    const o = on(x);
    cl.shape(o([[-130, 0], [-96, 130], [0, 262], [96, 130], [130, 0]]), 'cream', 90, HARD);
    for (const g of [1, -1]) cl.shape(o([[g * 130, 0], [g * 96, 130], [0, 262], [g * 60, 110], [g * 72, 0]]), 'terra', 90, HARD);
    cl.shape(o([[-34, 0], [0, 150], [34, 0]]), 'navy', 90, HARD);
    cl.line(o([[0, 262], [0, 316]]), 'russet', 5, false); cl.shape(o([[2, 316], [56, 302], [2, 284]]), 'gold', 0, { w: 2.4, smoothed: false });
  },
  stage(cl, x) {
    const o = on(x);
    box(cl, x, -170, 0, 170, 54, 'russet', 0); for (const a of [-110, -36, 38, 112]) cl.line(o([[a, 2], [a, 52]]), 'ink', 2.6, false);
    box(cl, x, -150, 54, 150, 268, 'navy');
    for (const g of [1, -1]) cl.shape(o([[g * 156, 54], [g * 156, 280], [g * 40, 280], [g * 76, 180], [g * 108, 120], [g * 96, 54]]), 'terra', 90, { w: 2.8 });
    box(cl, x, -170, 268, 170, 300, 'gold', 0); beast(cl, 'star', x - 27, GROUND - 210, 0.45, 1, 'gold', 'cream');
    for (const g of [1, -1]) cl.dot(x + g * 160, GROUND - 312, 12, 'gold');
  },
  // ---- Furniture and tools ----
  chest(cl, x) {
    [[-46, 96], [-14, 106], [18, 102], [48, 96], [-30, 116], [4, 124], [34, 114]].forEach(([a, b], i) => cl.dot(x + a, GROUND - b, 15, i % 2 ? 'cream' : 'gold'));
    box(cl, x, -70, 0, 70, 88, 'olive', 0); for (const a of [-50, 36]) box(cl, x, a, 0, a + 14, 88, 'gold', 90, 2);
    cl.shape(on(x)([[-70, 90], [-104, 168], [-90, 176], [-54, 92]]), 'olive', 60, HARD);
  },
  bench(cl, x) {
    for (const g of [1, -1]) box(cl, x, g * 100 - 10, 0, g * 100 + 10, 84, 'russet', 90, 2.6);
    box(cl, x, -128, 84, 128, 104, 'olive', 0); box(cl, x, -128, 128, 128, 168, 'terra', 0);
    for (const g of [1, -1]) box(cl, x, g * 116 - 7, 100, g * 116 + 7, 184, 'gold', 90, 2.2);
  },
  scales(cl, x) {
    const o = on(x);
    cl.shape(o([[-50, 0], [-14, 22], [14, 22], [50, 0]]), 'olive', 0, HARD); box(cl, x, -7, 20, 7, 262, 'russet');
    cl.line(o([[-108, 238], [0, 262], [108, 238]]), 'gold', 8); cl.dot(x, GROUND - 270, 13, 'gold');
    for (const g of [1, -1]) {
      cl.line(o([[g * 108 - 38, 118], [g * 108, 238], [g * 108 + 38, 118]]), 'ink', 2.4, false);
      cl.shape(o([[g * 108 - 46, 120], [g * 108 + 46, 120], [g * 108 + 26, 94], [g * 108 - 26, 94]]), 'gold', 0, { w: 2.8 });
    }
  },
  urn(cl, x) { // for votes
    const o = on(x);
    box(cl, x, -58, 0, 58, 100, 'olive', 0);
    cl.shape(o([[-24, 102], [-44, 130], [-46, 170], [-24, 206], [-30, 222], [30, 222], [24, 206], [46, 170], [44, 130], [24, 102]]), 'blue', 90, { w: 3 });
    cl.line(o([[-44, 160], [-20, 150], [0, 162], [20, 150], [44, 160]]), 'gold', 4);
    for (const [a, t] of [[-14, -8], [10, 7]]) cl.shape(o([[a - 12, 224], [a - 12 + t, 262], [a + 12 + t, 264], [a + 12, 224]]), 'cream', 90, { w: 2.2, smoothed: false });
  },
  bell(cl, x) {
    const o = on(x);
    for (const g of [1, -1]) box(cl, x, g * 84 - 9, 0, g * 84 + 9, 262, 'russet'); box(cl, x, -106, 262, 106, 284, 'olive', 0);
    cl.shape(o([[-58, 110], [-42, 140], [-34, 200], [-16, 234], [16, 234], [34, 200], [42, 140], [58, 110]]), 'gold', 90, { w: 3 });
    cl.line(o([[-48, 130], [48, 130]]), 'terra', 4, false); cl.dot(x, GROUND - 98, 12, 'grey'); cl.line(o([[0, 236], [0, 262]]), 'ink', 5, false);
  },
  cauldron(cl, x) {
    const o = on(x);
    for (const g of [1, -1]) cl.line(o([[g * 78, 0], [0, 210]]), 'russet', 6, false);
    cl.line(o([[0, 210], [0, 128]]), 'ink', 3, false);
    cl.shape(o([[-56, 112], [-50, 60], [0, 40], [50, 60], [56, 112]]), 'grey', 0, { w: 3 }); cl.line(o([[-60, 114], [60, 114]]), 'ink', 6, false);
    for (const [a, h, c] of [[-20, 34, 'terra'], [2, 40, 'gold'], [22, 30, 'terra']]) cl.shape(o([[a - 11, 2], [a, h], [a + 11, 2]]), c, 90, { w: 2.2 });
  },
  barrels(cl, x) {
    for (const [a, b, c] of [[-56, 0, 'gold'], [56, 0, 'russet'], [0, 106, 'olive']]) {
      cl.shape(on(x)([[a - 38, b], [a - 50, b + 52], [a - 38, b + 104], [a + 38, b + 104], [a + 50, b + 52], [a + 38, b]]), c, 90, HARD);
      for (const k of [26, 78]) cl.line(on(x)([[a - 45, b + k], [a + 45, b + k]]), 'ink', 4, false);
    }
  },
  cart(cl, x) {
    const o = on(x);
    cl.line(o([[120, 74], [214, 56]]), 'russet', 7, false);
    [[-66, 'gold'], [-22, 'buff'], [22, 'gold'], [64, 'buff'], [-44, 'sage'], [0, 'gold'], [44, 'sage']].forEach(([a, c], i) => cl.shape(o([[a - 30, 126 + (i > 3 ? 34 : 0)], [a - 20, 168 + (i > 3 ? 32 : 0)], [a + 20, 168 + (i > 3 ? 32 : 0)], [a + 30, 126 + (i > 3 ? 34 : 0)]]), c, 60, { w: 2.4 }));
    cl.shape(o([[-128, 70], [-138, 136], [134, 136], [122, 70]]), 'olive', 0, HARD); wheelOf(cl, x - 70, 54); wheelOf(cl, x + 70, 54);
  },
  globe(cl, x) {
    const o = on(x), cy = GROUND - 190;
    cl.shape(o([[-56, 0], [-12, 30], [-10, 84], [10, 84], [12, 30], [56, 0]]), 'russet', 90, HARD);
    cl.dot(x, cy, 92, 'blue', 3.4);
    cl.shape([[-60, -30], [-20, -66], [18, -50], [2, -10], [-30, 4], [-22, 44], [-48, 22]].map(([a, b]) => [x + a, cy + b]), 'sage', 30);
    cl.shape([[34, -20], [66, -30], [72, 12], [46, 44], [28, 18]].map(([a, b]) => [x + a, cy + b]), 'sage', 30);
    cl.line([[x - 106, cy + 34], [x - 60, cy + 92], [x + 30, cy + 104], [x + 100, cy + 44]], 'gold', 7);
  },
  telescope(cl, x) {
    const o = on(x);
    for (const a of [-60, 0, 60]) cl.line(o([[a, 0], [0, 148]]), 'russet', 6, false);
    cl.shape(o([[-92, 106], [-80, 84], [100, 210], [80, 242]]), 'gold', 34, HARD); cl.shape(o([[76, 248], [104, 204], [128, 222], [100, 266]]), 'terra', 34, HARD);
    cl.dot(x, GROUND - 156, 12, 'grey');
  },
  anvil(cl, x) {
    const o = on(x);
    box(cl, x, -44, 0, 44, 70, 'russet'); cl.shape(o([[-30, 70], [-16, 92], [-20, 108], [-78, 126], [-60, 138], [66, 138], [66, 110], [22, 104], [16, 92], [30, 70]]), 'grey', 0, HARD);
    cl.shape(o([[-20, 140], [-14, 152], [40, 152], [46, 140]]), 'terra', 0, { w: 2.2, smoothed: false });
  },
  gameboard(cl, x) {
    const o = on(x);
    for (const g of [1, -1]) box(cl, x, g * 62 - 8, 0, g * 62 + 8, 70, 'russet');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) box(cl, x, -88 + i * 44, 70 + j * 44, -44 + i * 44, 114 + j * 44, (i + j) % 2 ? 'cream' : 'terra', 90, 1.8);
    for (const d of [1, -1]) for (let k = -4; k <= 4; k++) { cl.stem(Array.from({ length: 10 }, (_, t) => [x + d * k * 22 + 13 * Math.cos(t * 0.63), GROUND - 158 - k * 22 + 9 * Math.sin(t * 0.63)]), 'grey', 5, true); }
    cl.dot(x, GROUND - 158, 24, 'gold', 3); cl.line(o([[0, 150], [0, 164]]), 'ink', 5, false);
  },
  hoop(cl, x) {
    const o = on(x);
    box(cl, x, 30, 0, 46, 300, 'russet'); box(cl, x, -34, 262, 60, 350, 'cream', 0); box(cl, x, -12, 278, 28, 312, null, 0, 3);
    cl.line(o([[-34, 270], [-104, 270]]), 'terra', 7, false);
    for (let i = 0; i < 4; i++) { cl.line(o([[-100 + i * 18, 268], [-88 + i * 12, 206]]), 'grey', 2.6, false); cl.line(o([[-40 - i * 18, 268], [-52 - i * 12, 206]]), 'grey', 2.6, false); }
  },
  standard(cl, x) { // a flag on a pole
    const o = on(x);
    box(cl, x, -30, 0, 30, 18, 'olive', 0); box(cl, x, -5, 18, 5, 340, 'russet', 90, 2.4); cl.dot(x, GROUND - 350, 11, 'gold');
    cl.shape(o([[6, 332], [76, 340], [146, 326], [122, 288], [148, 246], [76, 254], [6, 246]]), 'terra', 0, { w: 3 }); cl.line(o([[8, 290], [70, 296], [122, 288]]), 'gold', 8);
  },
  proclamation(cl, x) { // a law or notice nailed to a post
    const o = on(x);
    for (const g of [1, -1]) box(cl, x, g * 66 - 8, 0, g * 66 + 8, 268, 'russet'); box(cl, x, -86, 262, 86, 280, 'olive', 0);
    cl.shape(o([[-52, 250], [52, 250], [48, 90], [20, 82], [-10, 92], [-50, 84]]), 'cream', 90, HARD);
    for (let i = 0; i < 6; i++) cl.line(o([[-38, 226 - i * 20], [i % 2 ? 22 : 38, 226 - i * 20]]), i ? 'navy' : 'terra', 3.4, false);
    cl.dot(x + 14, GROUND - 98, 12, 'terra');
  },
  books(cl, x) {
    [['terra', 0, 66], ['blue', 30, 58], ['gold', 60, 62], ['teal', 90, 50]].forEach(([c, b, w], i) => { box(cl, x, -w + i * 4, b, w + i * 4, b + 28, c, 0); cl.line(on(x)([[-w + i * 4 + 14, b + 2], [-w + i * 4 + 14, b + 26]]), 'cream', 4, false); });
    cl.shape(on(x)([[-60, 150], [-30, 126], [4, 134], [40, 126], [74, 152], [40, 144], [6, 152], [-26, 144]]), 'cream', 0, HARD);
  },
  statue(cl, x) {
    box(cl, x, -58, 0, 58, 64, 'grey', 0); box(cl, x, -46, 64, 46, 80, 'cream', 0);
    drawFolk(cl, 'stone', x, GROUND - 82, { af: [120, 150], hf: 'point', ab: [-20, 40], nod: -8, asleep: true }, 2.7, 1);
  },
  graves(cl, x) {
    for (const [a, h, c] of [[-84, 78, 'grey'], [0, 96, 'cream'], [84, 72, 'grey']]) { arch(cl, x + a, 0, 27, h, c); cl.line(on(x)([[a, h * 0.35], [a, h * 0.75]]), 'ink', 3.4, false); cl.line(on(x)([[a - 10, h * 0.6], [a + 10, h * 0.6]]), 'ink', 3.4, false); }
  },
  // ---- Beasts and vehicles ----
  horse(cl, x) {
    const o = on(x);
    for (const [a, b, c] of [[-74, -98, 'olive'], [58, 84, 'olive']]) cl.shape(o([[a, 116], [b - 4, 56], [b - 8, 6], [b + 10, 6], [b + 12, 58], [a + 26, 110]]), c, 90);
    cl.line(o([[-108, 168], [-142, 140], [-140, 86]]), 'russet', 10);
    cl.shape(o([[-108, 172], [-60, 180], [20, 172], [58, 196], [88, 256], [100, 286], [112, 268], [150, 230], [146, 214], [116, 222], [100, 170], [80, 122], [20, 106], [-60, 108], [-104, 124]]), 'blue', 10, { w: 3.2 });
    for (const [a, b] of [[-94, -76], [70, 52]]) cl.shape(o([[a, 120], [b - 6, 58], [b - 6, 4], [b + 14, 4], [b + 10, 60], [a + 34, 112]]), 'blue', 90);
    cl.line(o([[94, 276], [68, 236], [54, 196]]), 'gold', 10); cl.dot(x + 114, GROUND - 246, 4, 'ink');
    cl.shape(o([[-44, 182], [-36, 124], [14, 122], [20, 178]]), 'terra', 90, { w: 2.6 }); cl.line(o([[116, 224], [122, 252]]), 'russet', 4, false); cl.line(o([[118, 236], [60, 206], [18, 178]]), 'russet', 3.4);
  },
  cow(cl, x) {
    const o = on(x);
    for (const a of [-86, -54, 48, 78]) box(cl, x, a - 9, 0, a + 9, 74, a % 4 ? 'buff' : 'russet', 90, 2.6);
    cl.shape(o([[-110, 150], [-40, 160], [60, 158], [98, 178], [146, 158], [150, 132], [116, 126], [94, 82], [10, 62], [-90, 70], [-114, 100]]), 'russet', 10, { w: 3.2 });
    cl.shape(o([[-62, 150], [-20, 154], [-6, 118], [-40, 96], [-70, 116]]), 'cream', 50); cl.line(o([[104, 176], [112, 206], [132, 212]]), 'cream', 6); cl.line(o([[92, 176], [84, 204], [96, 216]]), 'cream', 6);
    cl.dot(x + 122, GROUND - 156, 4, 'ink'); cl.line(o([[-110, 146], [-130, 100], [-124, 60]]), 'russet', 5);
  },
  sheep(cl, x) {
    for (const [a, s] of [[-66, 1], [66, 0.86]]) {
      const o = (ps) => ps.map(([p, q]) => [x + a + p * s, GROUND - q * s]);
      for (const k of [-32, -14, 20, 36]) cl.line(o([[k, 40], [k, 3]]), 'navy', 6, false);
      cl.shape(o([[-54, 60], [-46, 92], [-20, 104], [14, 102], [42, 92], [48, 60], [30, 38], [-10, 34], [-44, 40]]), 'cream', 30, { w: 3 });
      for (const [p, q] of [[-28, 78], [0, 84], [22, 68], [-14, 56]]) cl.line(o([[p - 9, q], [p, q + 8], [p + 7, q]]), 'olive', 2.6);
      cl.shape(o([[40, 98], [60, 104], [80, 84], [72, 74], [48, 78]]), 'navy', 20, { w: 2.4 });
    }
  },
  whale(cl, x) {
    const o = on(x);
    cl.shape(o([[-190, 40], [-160, 110], [-60, 146], [50, 124], [120, 80], [150, 90], [140, 150], [166, 128], [204, 146], [180, 92], [150, 50], [90, 16], [-60, 0], [-160, 8]]), 'blue', 8, { w: 3.6 });
    cl.line(o([[-186, 48], [-120, 40], [-80, 56]]), 'cream', 5); cl.dot(x - 112, GROUND - 84, 6, 'cream');
    for (const g of [1, -1]) cl.line(o([[-90, 146], [-90 + g * 8, 190], [-90 + g * 36, 204], [-90 + g * 44, 184]]), 'teal', 5);
    waves(cl, x - 220, x + 220, 2, 4);
  },
  ship(cl, x) {
    const o = on(x);
    box(cl, x, -7, 90, 7, 350, 'russet', 90, 2.6); cl.shape(o([[-118, 330], [118, 330], [134, 240], [104, 150], [-104, 150], [-134, 240]]), 'cream', 90, { w: 3.2 });
    for (const a of [-76, 0, 76]) cl.shape(o([[a - 18, 330], [a + 18, 330], [a + 20, 152], [a - 20, 152]]), a ? 'terra' : 'blue', 90, { w: 2, smoothed: false });
    cl.shape(o([[-206, 190], [-184, 176], [-168, 116], [-110, 84], [110, 84], [170, 120], [190, 196], [220, 210], [206, 110], [170, 40], [110, 14], [-110, 14], [-170, 44], [-200, 110]]), 'gold', 0, { w: 3.6 });
    cl.line(o([[-186, 92], [-110, 58], [110, 58], [186, 94]]), 'terra', 6); for (let i = 0; i < 5; i++) cl.dot(x - 100 + i * 50, GROUND - 74, 17, ['teal', 'terra', 'blue'][i % 3]);
    waves(cl, x - 230, x + 230, 2, -8);
  },
  ironBird(cl, x) { // an aeroplane
    const o = on(x), up = (ps) => o(ps.map(([a, b]) => [a, b + 74]));
    for (const a of [-50, 60]) { cl.line(o([[a, 100], [a, 20]]), 'russet', 6, false); cl.dot(x + a, GROUND - 17, 16, 'navy'); }
    cl.shape(up([[-196, 118], [-236, 176], [-196, 178], [-150, 116]]), 'terra', 60, HARD);
    cl.shape(up([[-206, 90], [-150, 118], [60, 122], [140, 104], [196, 96], [216, 78], [190, 62], [130, 34], [-60, 32], [-160, 62]]), 'grey', 0, { w: 3.4 });
    cl.shape(up([[-20, 84], [44, 78], [-46, -16], [-92, -14]]), 'teal', 60, HARD); for (let i = 0; i < 5; i++) cl.dot(x - 96 + i * 46, GROUND - 174, 9, 'gold');
    cl.line(up([[168, 72], [205, 76]]), 'ink', 3); cl.dot(x + 156, GROUND - 168, 8, 'cream');
  },
  // ---- Land, sea and crops ----
  mountain(cl, x) {
    const o = on(x);
    cl.shape(o([[-210, 0], [-150, 110], [-104, 170], [-50, 290], [-10, 330], [36, 280], [90, 190], [150, 100], [214, 0]]), 'olive', 62, { w: 3.6 });
    cl.shape(o([[-66, 254], [-50, 290], [-10, 330], [36, 280], [54, 250], [26, 262], [0, 236], [-28, 260]]), 'cream', 80);
    cl.line(o([[-110, 60], [-60, 120], [-20, 190]]), 'sage', 5); cl.line(o([[60, 30], [70, 110], [40, 180]]), 'sage', 5);
  },
  volcano(cl, x) {
    const o = on(x);
    cl.shape(o([[-200, 0], [-120, 110], [-60, 226], [60, 226], [120, 110], [200, 0]]), 'russet', 70, { w: 3.6 });
    cl.shape(o([[-56, 226], [-40, 160], [-20, 190], [-6, 90], [16, 180], [36, 130], [56, 226]]), 'terra', 90); cl.line(o([[-4, 214], [0, 130]]), 'gold', 8);
    for (const [a, b, r, c] of [[-10, 262, 34, 'grey'], [34, 296, 30, 'buff'], [-34, 312, 28, 'grey']]) cl.dot(x + a, GROUND - b, r, c, 2.6);
  },
  greatRock(cl, x) { // a sheer rock over the sea
    const o = on(x);
    cl.shape(o([[-190, 0], [-176, 130], [-150, 270], [-110, 320], [-60, 290], [20, 250], [90, 170], [160, 110], [214, 0]]), 'grey', 74, { w: 3.6 });
    cl.shape(o([[-60, 290], [20, 250], [90, 170], [160, 110], [120, 100], [40, 150], [-40, 220]]), 'sage', 30);
    for (const ps of [[[-150, 30], [-140, 130], [-120, 240]], [[-90, 20], [-90, 120], [-70, 200]], [[-10, 20], [0, 100]]]) cl.line(o(ps), 'olive', 4);
    waves(cl, x - 200, x + 214, 2, -4);
  },
  wheat(cl, x) {
    for (let i = 0; i < 9; i++) {
      const a = -112 + i * 28, h = 130 + (i % 3) * 16, t = (i % 2 ? 6 : -5);
      cl.line(on(x)([[a, 0], [a + t / 2, h / 2], [a + t, h]]), 'olive', 4);
      for (let k = 0; k < 3; k++) for (const g of [1, -1]) cl.shape(on(x)([[a + t, h + k * 14], [a + t + g * 11, h + 10 + k * 14], [a + t + g * 5, h + 20 + k * 14]]), 'gold', 60, { w: 1.8, couch: 9 });
    }
  },
  // ---- Calamities, drawn soberly ----
  landslide(cl, x) {
    const o = on(x);
    cl.shape(o([[-250, 0], [-246, 230], [-200, 316], [-130, 340], [-60, 260], [40, 170], [150, 80], [260, 0]]), 'olive', 62, { w: 3.6 });
    cl.shape(o([[-130, 338], [-60, 260], [40, 170], [150, 80], [262, 0], [40, 0], [-20, 90], [-100, 190], [-150, 270]]), 'terra', 40); cl.shape(o([[-104, 262], [-30, 180], [60, 90], [120, 4], [80, 4], [0, 110], [-90, 210]]), 'buff', 40);
    house(cl, x - 10, GROUND - 92, 82, 48, 34, 24, 'cream', 'blue'); house(cl, x + 116, GROUND - 26, 84, 48, 34, -17, 'cream', 'teal');
    for (const [a, b, r] of [[-70, 206, 15], [30, 60, 18], [96, 96, 14], [230, 16, 15], [70, 18, 17]]) rock(cl, x + a, GROUND - b, r);
  },
  flood(cl, x) {
    house(cl, x - 150, GROUND - 26, 110, 66, 48, -5, 'cream', 'terra', false); house(cl, x + 36, GROUND - 40, 116, 70, 50, 6, 'buff', 'blue', false);
    cl.shape(on(x)([[-220, 0], [-220, 62], [-170, 74], [-120, 58], [-60, 72], [0, 56], [60, 72], [120, 58], [180, 74], [220, 60], [220, 0]]), 'teal', 0, { w: 3 });
    waves(cl, x - 214, x + 214, 3, -44);
  },
  ruins(cl, x) {
    const o = on(x);
    cl.shape(o([[-170, 0], [-170, 190], [-146, 210], [-128, 160], [-104, 176], [-90, 110], [-70, 92], [-70, 0]]), 'buff', 0, HARD); cl.shape(o([[70, 0], [64, 84], [96, 100], [104, 148], [134, 132], [160, 160], [160, 0]]), 'cream', 0, HARD);
    arch(cl, x - 124, 60, 13, 54, 'navy'); cl.line(o([[-80, 20], [60, 120]]), 'russet', 10, false); cl.line(o([[-40, 6], [84, 66]]), 'russet', 9, false);
    for (const [a, b, r] of [[-46, 14, 20], [0, 18, 24], [44, 14, 19], [-20, 44, 16], [26, 46, 15], [184, 12, 15]]) rock(cl, x + a, GROUND - b, r);
  },
  wreck(cl, x) { // a foundering boat
    const T = (ps) => ps.map(([a, b]) => { const t = -0.3; return [x + a * Math.cos(t) + b * Math.sin(t), GROUND - 64 - (b * Math.cos(t) - a * Math.sin(t))]; });
    cl.line(T([[0, 60], [10, 230]]), 'russet', 8, false); cl.shape(T([[14, 220], [84, 150], [12, 100]]), 'cream', 90, HARD);
    cl.shape(T([[-190, 120], [-150, 62], [120, 62], [190, 128], [168, 20], [110, -26], [-110, -26], [-172, 24]]), 'russet', -16, { w: 3.4 }); cl.line(T([[-168, 44], [-110, 22], [110, 22], [172, 46]]), 'gold', 5);
    cl.shape(on(x)([[-230, -4], [-230, 44], [-180, 58], [-120, 40], [-60, 58], [0, 40], [60, 58], [120, 40], [180, 58], [230, 42], [230, -4]]), 'blue', 0, { w: 3 }); waves(cl, x - 224, x + 224, 2, -26);
  },
};

/** Props that move by themselves: fire, for now. `t` is one of four flame shapes. */
export const LIVE_PROPS = {
  beacon(cl, x, t) {
    const o = on(x);
    cl.line(o([[-44, 0], [-14, 150]]), 'russet', 7, false); cl.line(o([[44, 0], [14, 150]]), 'russet', 7, false); cl.line(o([[-30, 70], [30, 70]]), 'russet', 6, false);
    for (const [a, h, w, c] of [[-20, [96, 84, 102, 90][t], 15, 'terra'], [20, [88, 100, 84, 98][t], 15, 'terra'], [0, [132, 118, 126, 112][t], 17, 'gold']]) flame(cl, x + a, GROUND - 176, -h, w, c);
    cl.shape(o([[-52, 180], [52, 180], [34, 144], [-34, 144]]), 'grey', 0, HARD);
  },
  burningHouse(cl, x, t) {
    house(cl, x - 90, GROUND, 180, 110, 80, 0, 'buff', 'russet');
    for (const [a, b, h, w, c] of [[-62, 150, [80, 92, 74, 88][t], 16, 'terra'], [60, 150, [90, 76, 94, 82][t], 16, 'terra'], [0, 186, [104, 92, 110, 96][t], 19, 'gold'], [-26, 180, [70, 82, 66, 76][t], 14, 'terra']]) flame(cl, x + a, GROUND - b, -h, w, c);
    for (const [a, b, r] of [[-30, 316, 20], [6, 336, 24]]) cl.dot(x + a + t, GROUND - b, r, 'grey', 2.4);
  },
  rocket(cl, x, t) {
    const o = on(x);
    for (const [a, h, w, c] of [[-22, [70, 58, 74, 62][t], 14, 'terra'], [22, [64, 72, 58, 70][t], 14, 'terra'], [0, [84, 74, 80, 70][t], 16, 'gold']]) flame(cl, x + a, GROUND - 88, h, w, c);
    for (const g of [1, -1]) cl.shape(o([[g * 38, 170], [g * 78, 120], [g * 82, 66], [g * 40, 90]]), 'teal', 90, HARD);
    cl.shape(o([[-42, 88], [-42, 290], [-34, 330], [0, 384], [34, 330], [42, 290], [42, 88]]), 'grey', 90, HARD);
    for (const [b, h, c] of [[284, 16, 'gold'], [186, 48, 'blue'], [110, 18, 'terra']]) box(cl, x, -41, b, 41, b + h, c, 0, 2.4);
    for (const a of [-24, 0, 24]) cl.dot(x + a, GROUND - 210, 8, 'gold');
  },
};
