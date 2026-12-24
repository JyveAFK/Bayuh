// The jointed characters. A pose is a set of joint angles in degrees, so one
// character can be put into any position and moved between them.
import { smooth } from './stitch.js';

const rad = (a) => (a * Math.PI) / 180;
const dir = (a) => [Math.sin(rad(a)), Math.cos(rad(a))];
const add = (p, a, l) => { const u = dir(a); return [p[0] + u[0] * l, p[1] + u[1] * l]; };

/** Outline of a tapering limb through the joints. */
export function limb(pts, widths) {
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, w = widths[i];
    L.push([p[0] - (dy / n) * w, p[1] + (dx / n) * w]); R.push([p[0] + (dy / n) * w, p[1] - (dx / n) * w]);
  });
  return [...L, ...R.reverse()];
}

export const CAST = {
  king: { tunic: 'terra', trim: 'gold', hose: 'teal', hose2: 'sage', cloak: 'blue', head: 'crown', hair: 'russet', beard: true },
  messenger: { tunic: 'sage', trim: 'terra', hose: 'blue', hose2: 'terra', hair: 'gold', belt: 'russet', tache: true },
  soldier: { tunic: 'grey', trim: 'gold', hose: 'terra', hose2: 'olive', head: 'helm', hair: 'russet', mail: true, belt: 'russet' },
  widow: { tunic: 'teal', trim: 'gold', robe: true, head: 'veil', capcol: 'buff', belt: 'terra' },
  widow2: { tunic: 'russet', trim: 'buff', robe: true, head: 'veil', capcol: 'sage', belt: 'navy' },
  thief: { tunic: 'olive', trim: 'navy', hose: 'navy', hose2: 'russet', head: 'hood', capcol: 'navy', belt: 'ink' },
  thief2: { tunic: 'russet', trim: 'navy', hose: 'navy', hose2: 'russet', head: 'hood', capcol: 'teal', belt: 'ink' },
  thief3: { tunic: 'blue', trim: 'navy', hose: 'navy', hose2: 'russet', head: 'hood', capcol: 'russet', belt: 'ink' },
  man1: { tunic: 'blue', trim: 'gold', hose: 'gold', hose2: 'terra', hair: 'russet', tache: true },
  man2: { tunic: 'gold', trim: 'teal', hose: 'teal', hose2: 'olive', hair: 'navy', head: 'cap', capcol: 'terra' },
  man3: { tunic: 'terra', trim: 'buff', hose: 'olive', hose2: 'blue', hair: 'navy', beard: true },
  // Added for the scenes the computer lays out.
  elder: { tunic: 'blue', trim: 'gold', robe: true, hair: 'grey', beard: true, belt: 'russet' },
  elder2: { tunic: 'terra', trim: 'buff', robe: true, hair: 'cream', beard: true, head: 'cap', capcol: 'navy', belt: 'gold' },
  lady: { tunic: 'terra', trim: 'gold', robe: true, cloak: 'teal', head: 'veil', capcol: 'cream', belt: 'gold' },
  healer: { tunic: 'cream', trim: 'terra', robe: true, head: 'hood', capcol: 'cream', belt: 'terra' },
  bluePlayer: { tunic: 'blue', trim: 'cream', hose: 'cream', hose2: 'cream', hair: 'russet', belt: 'cream' },
  bluePlayer2: { tunic: 'blue', trim: 'cream', hose: 'cream', hose2: 'cream', hair: 'navy', belt: 'cream', tache: true },
  redPlayer: { tunic: 'russet', trim: 'navy', hose: 'navy', hose2: 'navy', hair: 'gold', belt: 'navy' },
  redPlayer2: { tunic: 'russet', trim: 'navy', hose: 'navy', hose2: 'navy', hair: 'navy', belt: 'navy', beard: true },
  // Added for the first version.
  queen: { tunic: 'blue', trim: 'gold', robe: true, cloak: 'terra', head: 'queen', capcol: 'cream', belt: 'gold' },
  commander: { tunic: 'grey', trim: 'gold', hose: 'navy', hose2: 'terra', cloak: 'russet', head: 'helm', hair: 'grey', beard: true, mail: true, belt: 'gold' },
  merchant: { tunic: 'olive', trim: 'gold', hose: 'terra', hose2: 'terra', cloak: 'gold', head: 'brim', capcol: 'russet', hair: 'navy', beard: true, belt: 'russet' },
  scholar: { tunic: 'navy', trim: 'cream', robe: true, head: 'square', capcol: 'ink', hair: 'grey', beard: true, belt: 'terra' },
  judge: { tunic: 'russet', trim: 'cream', robe: true, cloak: 'cream', head: 'cap', capcol: 'cream', hair: 'grey', belt: 'navy' },
  farmer: { tunic: 'buff', trim: 'olive', hose: 'olive', hose2: 'russet', head: 'brim', capcol: 'gold', hair: 'russet', belt: 'olive' },
  sailor: { tunic: 'navy', trim: 'cream', hose: 'cream', hose2: 'buff', head: 'cap', capcol: 'terra', hair: 'gold', beard: true, belt: 'terra' },
  builder: { tunic: 'gold', trim: 'russet', hose: 'navy', hose2: 'blue', hair: 'terra', tache: true, belt: 'russet' },
  youth: { tunic: 'teal', trim: 'gold', hose: 'terra', hose2: 'gold', hair: 'gold', belt: 'gold' },
  woman1: { tunic: 'gold', trim: 'terra', robe: true, long: true, hair: 'russet', belt: 'teal' },
  woman2: { tunic: 'sage', trim: 'navy', robe: true, long: true, hair: 'navy', belt: 'terra' },
  runner: { tunic: 'cream', trim: 'terra', hose: 'buff', hose2: 'buff', head: 'band', capcol: 'terra', hair: 'navy', belt: 'terra' },
  stone: { tunic: 'grey', trim: 'cream', hose: 'grey', hose2: 'grey', cloak: 'grey', hair: 'grey', beard: true, belt: 'cream' }, // only for the statue
  runner2: { tunic: 'gold', trim: 'teal', hose: 'buff', hose2: 'buff', head: 'band', capcol: 'teal', long: true, hair: 'russet', belt: 'teal' },
};

export const STAND = { lean: 0, nod: 0, af: [25, 40], ab: [-15, 10], lf: [8, 2], lb: [-10, -14], hf: 'open', hb: 'open', feet: [78, 78] };

/** Draws one character standing at x and returns where the hands and head ended up. */
export function drawFolk(cl, who, x, ground, pose, S = 4, f = 1) {
  const K = CAST[who], P = { ...STAND, ...pose };
  const lf = [[1.5, 0]]; lf.push(add(lf[0], P.lf[0], 23)); lf.push(add(lf[1], P.lf[1], 23));
  const lb = [[-1.5, 0]]; lb.push(add(lb[0], P.lb[0], 23)); lb.push(add(lb[1], P.lb[1], 23));
  const low = Math.max(lf[2][1], lb[2][1]) + 2.6;
  const T = (q) => [x + f * S * q[0], ground + S * (q[1] - low)];
  const all = (ps) => ps.map(T);
  const sin = Math.sin(rad(P.lean)), cos = Math.cos(rad(P.lean));
  const up = (d, o = 0) => [sin * d + cos * o, -cos * d + sin * o];

  const fill = (ps, colour, angle = 90, w = 2.7, sm = true, couch = 12) => {
    let q = all(ps);
    if (sm) q = smooth(q, true);
    if (colour) cl.laid(q, colour, angle * f, couch); else cl.bare(q);
    cl.stem(q, 'ink', w, true);
    return q;
  };
  const thread = (ps, w = 2.2, colour = 'ink') => cl.line(all(ps), colour, w);

  const leg = (j, colour, foot) => {
    fill(limb(j, [4.2, 3, 1.9]), colour);
    const a = j[2], t = dir(foot), n = [t[1], -t[0]];
    const pt = (u, v) => [a[0] + t[0] * u - n[0] * v, a[1] + t[1] * u - n[1] * v];
    fill([pt(-2.6, -1), pt(-2.6, 2.4), pt(3, 2.6), pt(9.5, 2), pt(5, -0.4), pt(1.8, -2.2)], 'navy', 0, 2.4);
  };
  const arm = (o, a, hand) => {
    const e = add(o, a[0], 14.5), h = add(e, a[1], 14), q = dir(a[1]), n = [q[1], -q[0]];
    fill(limb([o, e, h], [3.7, 3, 2]), K.tunic, a[0]);
    fill(limb([add(e, a[1], 12), h], [2.2, 2.2]), K.trim, 0, 2, false);
    const pt = (u, v) => [h[0] + q[0] * u + n[0] * v, h[1] + q[1] * u + n[1] * v];
    if (hand === 'point') {
      fill([pt(0, -1.5), pt(3.5, -2), pt(5, -1.6), pt(11, -1.3), pt(11, -0.2), pt(5.4, 0.3), pt(5, 1.8), pt(2, 2.2), pt(0, 1.4)], null, 0, 1.8);
    } else if (hand === 'grip') {
      fill([pt(-0.3, -1.8), pt(3, -2.4), pt(4.8, -0.6), pt(4.4, 1.6), pt(1.8, 2.4), pt(-0.3, 1.6)], null, 0, 1.8);
    } else {
      fill([pt(0, -1.5), pt(3.5, -2.3), pt(9.5, -2.2), pt(10, -0.9), pt(9.2, 0.2), pt(5, 1), pt(5.2, 3.8), pt(4, 4), pt(2.4, 1.9), pt(0, 1.4)], null, 0, 1.8);
      thread([pt(5, -0.9), pt(9.3, -1)], 1.3);
    }
    return T(add(h, a[1], 2.5));
  };

  const hb = arm(up(28, -4.2), P.ab, P.hb);
  if (K.cloak) {
    fill([up(32, 2), up(30, -5), up(14, -11), [-15, 8], [-17, 22], [-6, 24], [2, 14], up(16, 4)], K.cloak, 80);
    thread([up(24, -6), [-9, 4], [-11, 21]]); thread([up(22, -3), [-4, 6], [-6, 22]]);
  }
  if (!K.robe) {
    leg(lb, K.hose2, P.feet[1]); leg(lf, K.hose, P.feet[0]);
    const hemf = add(lf[0], P.lf[0], 21), hemb = add(lb[0], P.lb[0], 21);
    const hx = Math.max(hemf[0], hemb[0]) + 5.5, bx = Math.min(hemf[0], hemb[0]) - 5.5;
    let hy = Math.max(hemf[1], 10), by = Math.max(hemb[1], 10);
    if (hemf[0] < hemb[0]) [hy, by] = [by, hy];
    const mid = [(hx + bx) / 2, Math.max(hy, by) + 1.5];
    const body = fill([up(31, 1.5), up(29.5, 5.4), up(20, 6.4), up(6, 5), [hx * 0.72 + 1, hy * 0.55], [hx, hy], mid, [bx, by],
      [bx * 0.72 - 1, by * 0.55], up(6, -5), up(20, -6.2), up(29.5, -5.4), up(31, -1.5)], K.tunic, K.mail ? 0 : 90);
    fill([[hx, hy], mid, [bx, by], [bx + 0.3, by - 3], [mid[0], mid[1] - 3], [hx - 0.3, hy - 3]], K.trim, 0, 2);
    for (const t of [0.3, 0.55, 0.78]) {
      const ex = bx + (hx - bx) * t;
      thread([up(3, (t - 0.5) * 7), [ex * 0.6, hy * 0.55], [ex, mid[1] - 3.4]], 1.8);
    }
    if (K.mail) cl.mail(body);
  } else {
    const hx = 9, gy = low - 2;
    if (P.sit) {
      // A seated robe falls over the knees.
      fill([[20, gy - 1], [30, gy + 1.5], [25, gy + 2.6], [18, gy + 2.4]], 'navy', 0, 2);
      fill([up(31, 1.5), up(29.5, 5.2), up(20, 6.2), up(6, 5), [16, -3], [24, 1], [26, 10], [25, gy], [14, gy + 1.5], [8, gy], [6, 13], [-5, 9], [-8, 4],
        up(6, -5), up(20, -6), up(29.5, -5.2), up(31, -1.5)], K.tunic);
      fill([[25, gy], [14, gy + 1.5], [8, gy], [8, gy - 3.5], [14, gy - 2], [25.3, gy - 3.5]], K.trim, 0, 2);
      thread([[4, 2], [18, 5], [20, gy - 4]], 1.8); thread([[2, 6], [12, 9], [14, gy - 4]], 1.8);
    } else {
    fill([[3, gy - 1], [12, gy + 1.5], [7, gy + 2.6], [2, gy + 2.4]], 'navy', 0, 2);
    fill([up(31, 1.5), up(29.5, 5.2), up(20, 6.2), up(6, 4.8), [7, 18], [hx, gy], [0, gy + 1.8], [-11, gy], [-8, 18],
      up(6, -5), up(20, -6), up(29.5, -5.2), up(31, -1.5)], K.tunic);
    fill([[hx, gy], [0, gy + 1.8], [-11, gy], [-10.6, gy - 3.5], [0, gy - 1.8], [hx - 0.4, gy - 3.5]], K.trim, 0, 2);
    for (const t of [-6, -1.5, 4]) thread([up(3, t * 0.5), [t, 20], [t * 1.15, gy - 4]], 1.8);
    }
  }
  fill([up(6, 5.4), up(6, -5.4), up(3.6, -5.4), up(3.6, 5.4)], K.belt ?? 'navy', 0, 2, false);

  // Head
  const hd = add(up(32), 180 - P.lean - P.nod, 7.5), nod = rad(P.lean * 0.35 + P.nod);
  const h = (ps) => ps.map(([a, b]) => [hd[0] + 7 * (a * Math.cos(nod) - b * Math.sin(nod)), hd[1] + 7 * (a * Math.sin(nod) + b * Math.cos(nod))]);
  fill([up(29, 2.2), up(35, 2.3), up(35, -2.2), up(29, -2.2)], null, 0, 1.8);
  fill(h([[-0.15, -0.95], [0.35, -0.88], [0.56, -0.52], [0.55, -0.24], [0.84, 0.14], [0.6, 0.22], [0.64, 0.38], [0.55, 0.5], [0.55, 0.74],
    [0.28, 0.97], [-0.12, 0.86], [-0.42, 0.5], [-0.55, 0.1], [-0.6, -0.4], [-0.45, -0.8]]), null, 0, 1.9);
  if (!P.asleep) {
    thread(h([[0.02, -0.16], [0.2, -0.27], [0.4, -0.14]]), 1.5);
    const [ex, ey] = T(h([[0.23, -0.14]])[0]);
    cl.eye(ex, ey, (1.9 * S) / 4.5);
  }
  thread(h([[0.05, -0.1], [0.22, -0.03], [0.38, -0.1]]), P.asleep ? 1.8 : 1.2);
  thread(h([[-0.04, -0.38], [0.2, -0.47], [0.48, -0.34]]), 1.6);
  thread(h(P.sad ? [[0.6, 0.44], [0.45, 0.44], [0.3, 0.56]] : [[0.6, 0.45], [0.36, 0.47]]), 1.6);
  if (!['veil', 'hood', 'queen'].includes(K.head)) {
    const hair = K.hair ?? 'terra';
    fill(h([[0.52, -0.56], [0.42, -0.98], [0, -1.16], [-0.5, -1.02], [-0.8, -0.5], [-0.78, 0.1], [-0.6, 0.5], [-0.36, 0.3], [-0.3, -0.15], [-0.1, -0.5], [0.2, -0.62]]), hair, 40, 2);
    if (K.long) fill(h([[-0.2, -1], [-0.7, -0.85], [-0.95, 0], [-1.1, 1.2], [-1.35, 2.3], [-0.85, 2.5], [-0.5, 1.4], [-0.4, 0.4], [-0.35, -0.3]]), hair, 80, 2);
    if (K.beard) fill(h([[0.5, 0.56], [0.2, 0.42], [-0.2, 0.3], [-0.42, 0.3], [-0.35, 0.75], [0.05, 1.15], [0.42, 1.35], [0.62, 0.95]]), hair, 90, 1.8);
    if (K.tache) thread(h([[0.7, 0.33], [0.45, 0.36], [0.2, 0.52]]), 3, hair);
  }
  if (K.head === 'veil' || K.head === 'queen') {
    fill(h([[0.45, -0.72], [0.3, -1.1], [-0.15, -1.25], [-0.7, -1], [-0.95, -0.3], [-1, 0.7], [-1.5, 1.9], [-0.7, 2.3], [-0.1, 1.9], [0.3, 1.35], [0.45, 1.02], [0.05, 0.9], [-0.3, 0.5], [-0.32, -0.1], [-0.05, -0.58]]), K.capcol, 80, 2);
    thread(h([[-0.6, -0.4], [-0.7, 0.6], [-1, 1.8]]), 1.5);
  }
  if (K.head === 'crown' || K.head === 'queen') {
    fill(h([[-0.72, -0.72], [-0.86, -1.4], [-0.5, -1.12], [-0.32, -1.62], [-0.04, -1.2], [0.24, -1.62], [0.36, -1.12], [0.7, -1.36], [0.58, -0.66], [0, -0.8]]), 'gold', 0, 2, false);
  } else if (K.head === 'helm') {
    fill(h([[0.66, -0.5], [0.42, -1.15], [-0.02, -1.85], [-0.5, -1.2], [-0.78, -0.42], [0, -0.55]]), 'grey', 90, 2.2);
    fill(h([[0.5, -0.6], [0.72, -0.56], [0.8, 0.08], [0.66, 0.1]]), 'gold', 90, 1.7, false);
  } else if (K.head === 'cap') {
    fill(h([[0.6, -0.6], [0.5, -1.05], [0.05, -1.35], [-0.55, -1.2], [-0.85, -0.6], [-0.2, -0.72]]), K.capcol, 0, 2);
  } else if (K.head === 'brim') {
    fill(h([[0.5, -0.75], [0.35, -1.3], [-0.05, -1.5], [-0.5, -1.35], [-0.7, -0.72]]), K.capcol, 0, 2);
    fill(h([[1.15, -0.5], [0.5, -0.78], [-0.3, -0.84], [-1.3, -0.5], [-0.4, -0.55], [0.4, -0.5]]), K.capcol, 0, 2);
  } else if (K.head === 'square') {
    fill(h([[0.55, -0.62], [0.5, -1.05], [-0.6, -1.05], [-0.75, -0.5], [-0.1, -0.7]]), K.capcol, 0, 2, false);
    fill(h([[1, -1.02], [0.1, -1.3], [-1.1, -1.12], [-0.2, -0.88]]), K.capcol, 0, 2, false);
  } else if (K.head === 'band') {
    fill(h([[0.6, -0.72], [0.56, -0.46], [-0.75, -0.3], [-0.82, -0.58]]), K.capcol, 0, 1.8, false);
  } else if (K.head === 'hood') {
    fill(h([[0.62, -0.6], [0.35, -1.1], [-0.2, -1.4], [-0.95, -1.55], [-0.9, -0.6], [-0.85, 0.5], [-1.15, 1.5], [-0.2, 1.9], [0.7, 1.5], [0.42, 0.98], [-0.02, 0.86], [-0.34, 0.45], [-0.36, -0.15], [-0.02, -0.6]]), K.capcol, 70, 2.2);
  }
  K.hat?.(cl, (q) => T(h([q])[0]), (7 * S) / 100); // drawn by a pack
  if (K.cloak) {
    fill([up(32, -3), up(31.5, 3.5), up(27, 4.5), up(25, 1), up(28, -5)], K.cloak, 20, 2);
    cl.dot(...T(up(28, 2.6)), 1.5 * S, 'gold', 1.7);
  }
  const hf = arm(up(28, 4.2), P.af, P.hf);
  return { hf, hb, head: T(hd), f, S };
}
