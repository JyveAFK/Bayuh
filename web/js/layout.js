// Lays out a scene from a description in words. The description says who is there,
// what they are doing and which props they have. It never gives a position: this file
// measures every drawing and works out where things go so that nothing overlaps.
import { Ruler, textWidth, BAND } from './stitch.js';
import { figure, still, between, loop } from './motion.js';
import { ENDINGS, GROUND, HELD, LIVE_PROPS, PROPS, beast, cloud, comet, earth, moon, stool, sun } from './props.js';

const EDGE = 60;      // clear space at each end of a panel
const GAP = 24;       // least space between neighbours, at any height
const GROUP_GAP = 60; // least space between groups
const TOP = 164, LINE = 62, LETTER = 42; // the caption

const SIT = { sit: true, lf: [80, 3], lb: [74, -3], feet: [84, 84] };
const DIG = { lean: 30, nod: 10, af: [28, -30], hf: 'grip', ab: [40, -15], hb: 'grip', lf: [24, -8], lb: [-14, -30], feet: [80, 62], sad: true };

/** What a character can be told to do. */
export const DOING = {
  watch: () => between({ af: [25, 60], ab: [-15, 15], nod: -8 }, { nod: 4, af: [32, 80] }, 2.6),
  wonder: () => between({ af: [130, 150], hf: 'point', ab: [-20, 20], nod: -14 }, { af: [115, 132], nod: -6 }, 2),
  holdUp: () => between({ af: [70, 150], hf: 'grip', ab: [-15, 15], nod: -8 }, { af: [78, 158], nod: -14 }, 1.8),
  argue: () => between({ af: [75, 95], hf: 'point', ab: [-25, 30], lean: 5 }, { af: [55, 140], hf: 'open', lean: -2, nod: -8 }, 1.3, 0.4),
  refuse: () => between({ af: [60, 150], ab: [40, 140], lean: -5, nod: 4 }, { af: [48, 120], ab: [28, 115], nod: 12 }, 1.6, 0.5),
  lift: () => between({ af: [150, 172], hf: 'grip', ab: [165, 185], hb: 'grip', nod: -14, lean: -2 }, { af: [138, 166], ab: [152, 178], nod: -8 }, 1.4, 0.4),
  cheer: () => between({ af: [135, 165], ab: [-125, -160], nod: -12, lean: -3 }, { af: [118, 140], ab: [-105, -135], nod: -4 }, 0.9, 0.35),
  slump: () => between({ af: [12, 24], ab: [-4, 10], lean: 12, nod: 22, sad: true }, { nod: 30, lean: 15 }, 2.6, 1),
  bow: () => between({ lean: 26, nod: 14, af: [40, 70], ab: [20, 55] }, { lean: 8, nod: 6 }, 2, 0.8),
  bless: () => loop([[1.8, 0.7, { af: [75, 105], ab: [35, 80], nod: 6 }], [1.2, 0.7, { af: [100, 140], ab: [60, 110], nod: -4 }]]),
  welcome: () => between({ af: [60, 85], ab: [-50, -70] }, { af: [75, 110], ab: [-65, -95], nod: -6 }, 2.2, 0.7),
  enthroned: () => between({ ...SIT, af: [70, 100], hf: 'point', ab: [-10, 50] }, { af: [55, 130], hf: 'open', nod: -5 }, 2.4, 0.7),
  seated: () => between({ ...SIT, af: [35, 75], ab: [20, 70] }, { af: [48, 92], nod: 8 }, 2.4, 0.7),
  offer: () => between({ af: [62, 88], hf: 'grip', ab: [40, 80], lean: 6, nod: 4 }, { af: [70, 98], lean: 9 }, 2, 0.7),
  receive: () => between({ af: [58, 92], ab: [48, 84], lean: 5, nod: 6 }, { af: [68, 104], ab: [58, 96], lean: 8 }, 1.8, 0.7),
  point: () => between({ af: [82, 90], hf: 'point', ab: [-20, 15] }, { af: [92, 102], nod: -6 }, 2),
  proclaim: () => between({ af: [55, 105], hf: 'grip', ab: [-70, -110], nod: 2 }, { ab: [-95, -140], nod: -8 }, 1.6, 0.5),
  march: () => between({ lf: [24, 8], lb: [-20, -34], feet: [80, 52], af: [30, 60], ab: [-30, -5], lean: 4 }, { lf: [-12, -26], lb: [20, 6], feet: [58, 80], af: [12, 40], ab: [-12, 14] }, 0.5, 0.45),
  run: () => between({ lf: [46, 6], lb: [-26, -66], feet: [80, 30], af: [55, 110], ab: [-55, -5], lean: 12 }, { lf: [-18, -58], lb: [40, 2], feet: [36, 80], af: [-20, 40], ab: [35, 95] }, 0.25, 0.35),
  guard: () => between({ af: [45, 105], hf: 'grip', ab: [-20, 20] }, { nod: -8, ab: [-26, 4] }, 3),
  kneel: () => between({ lf: [72, -4], lb: [-4, -82], feet: [84, 20], af: [50, 100], ab: [40, 95], lean: 6, nod: 12 }, { nod: 20, lean: 10 }, 2.2, 0.8),
  work: () => loop([[0.5, 0.25, { af: [105, 145], hf: 'grip', ab: [-15, 25], lean: -2 }], [0.35, 0.5, { af: [58, 74], hf: 'grip', ab: [-5, 35], lean: 9, nod: 10 }]]),
  dance: () => between({ af: [100, 150], ab: [-50, 20], hb: 'grip', lf: [38, -20], lb: [-6, -6], feet: [50, 80], nod: -6 }, { af: [60, 20], ab: [-110, -150], lf: [6, 6], lb: [-34, -10], feet: [80, 50] }, 0.6, 0.45),
  dig: () => loop([[1, 0.7, DIG], [0.5, 0.8, { ...DIG, lean: 20, af: [42, 6], ab: [54, 18], nod: 4 }]]),
  weep: () => between({ af: [52, 168], ab: [40, 158], lean: 12, nod: 24, sad: true }, { lean: 15, nod: 30 }, 2.2, 1.2),
  mourn: () => between({ nod: 28, lean: 5, af: [18, 70], ab: [12, 75], sad: true }, { nod: 33, lean: 7 }, 3, 1.2),
  comfort: () => between({ af: [75, 60], ab: [20, 30], lean: 7, nod: 16, sad: true }, { af: [66, 70], nod: 22 }, 2.6, 1.2),
};
const SEATS = { enthroned: ['throne', 28], seated: ['stool', 0] };

/** The fixed layouts. Each lists its groups from left to right as [part, facing]. */
export const LAYOUTS = {
  'crowd-and-object': [['crowd', 1], ['object', 1], ['keeper', -1]],
  'ruler-and-visitors': [['visitors', 1], ['ruler', -1], ['seat', 1]],
  'two-sides': [['left', 1], ['between', 1], ['right', -1], ['seat', 1]],
  handover: [['place', 1], ['giver', 1], ['receiver', -1], ['witnesses', -1]],
  journey: [['travellers', 1], ['vehicle', 1], ['goal', 1]],
  'disaster-and-mourners': [['disaster', 1], ['helpers', -1], ['mourners', -1]],
};
const SOBER = new Set(['disaster-and-mourners']);

export function measure(items) {
  const ruler = new Ruler();
  for (const item of items) for (const t of item.samples ?? [0]) item.draw(ruler, t);
  return ruler;
}

function piece(entry, facing, index) {
  if (typeof entry === 'string') {
    const moves = LIVE_PROPS[entry];
    if (moves) {
      const at = (t) => ((Math.floor(t * 5) % 4) + 4) % 4;
      return { name: entry, make: (x) => [{ live: true, seed: 5, samples: [0, 0.2, 0.4, 0.6], key: (t) => `${at(t)}`, draw: (cl, t) => moves(cl, x, at(t)) }] };
    }
    const draw = ENDINGS[entry] ?? PROPS[entry];
    if (!draw) throw new Error(`No drawing for the prop "${entry}"`);
    return { name: entry, make: (x) => [still((cl) => draw(cl, x))] };
  }
  const { who, doing, with: carried } = entry;
  if (!DOING[doing]) throw new Error(`No movement called "${doing}"`);
  if (carried && !HELD[carried]) throw new Error(`No drawing for "${carried}" in the hand`);
  const motion = DOING[doing](), [seat, step] = SEATS[doing] ?? [];
  const under = seat === 'throne' ? PROPS.throne : stool;
  return {
    name: who,
    make: (x) => [...(seat ? [still((cl) => under(cl, x, true))] : []), figure({
      who, x: x - (seat ? 14 * facing : 0), ground: GROUND - (step ?? 0), f: facing, motion, held: HELD[carried], flicker: carried === 'candle' ? 5 : 0,
      S: 3.9 + ((index * 7) % 3) * 0.08, phase: index * 1.3, seed: 3 + index,
    })],
  };
}

// Skies: what to draw first, what to draw after that, how many in all, and the room each needs.
const star = (cl, x, y) => beast(cl, 'star', x, y + 20, 0.42, 1, 'gold', 'blue');
const SKY = { night: [moon, star, 9, 60, 95], sun: [sun, null, 1, 110, 110], storm: [cloud, cloud, 4, 150, 110], comet: [comet, star, 5, 210, 90] };

/** Every way to break the caption into n lines, best balanced first. A colon likes to end a line. */
function wrap(caption, n) {
  const words = caption.split(' ');
  let best = null;
  const attempt = (start, left, lines) => {
    if (left === 1) {
      const all = [...lines, words.slice(start).join(' ')];
      if (all.some((l) => !l || l[0] === ':')) return;
      const widths = all.map((l) => textWidth(l, LETTER)), width = Math.max(...widths);
      const score = width - 90 * all.slice(0, -1).filter((l) => l.endsWith(':')).length;
      if (!best || score < best.score) best = { lines: all, widths, width, score };
      return;
    }
    for (let end = start + 1; end <= words.length - left + 1; end++) attempt(end, left - 1, [...lines, words.slice(start, end).join(' ')]);
  };
  attempt(0, n, []);
  return best;
}

/** Does this box touch a drawing? The drawing's shape is shifted right by dx. */
export function touches(bands, dx, box, pad = 0) {
  for (let k = Math.floor((box.y0 - pad) / BAND); k <= Math.floor((box.y1 + pad) / BAND); k++) {
    const s = bands.get(k);
    if (s && s[0] + dx < box.x1 + pad && s[1] + dx > box.x0 - pad) return true;
  }
  return false;
}

/** A number that is always the same for the same words, used to vary scenes without chance. */
const numberFor = (words) => [...words].reduce((n, ch) => Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);

export function layOut(d) {
  let template = LAYOUTS[d.layout];
  if (!template) throw new Error(`No layout called "${d.layout}"`);
  const n = numberFor(d.caption), sober = SOBER.has(d.layout);
  // Half of the scenes are turned round, so that neighbours do not look alike.
  if (!sober && d.layout !== 'journey' && (n >>> 13) % 2) template = template.map(([part, facing]) => [part, -facing]).reverse();
  const groups = template.map(([part, facing]) => [].concat(d[part] ?? []).map((e) => [e, facing])).filter((g) => g.length);
  // Something tall closes every scene, as in the original.
  const endings = Object.keys(ENDINGS).filter((e) => e !== 'bareTree');
  groups.push([[sober ? 'bareTree' : endings[(n >>> 17) % endings.length], 1]]);
  let index = 0;
  const pieces = groups.flatMap((g, gi) => g.map(([e, facing], i) => {
    const p = piece(e, facing, index++), ruler = measure(p.make(0));
    return { ...p, bands: ruler.bands, box: ruler.box, startsGroup: i === 0 && gi > 0 };
  }));

  // Slide each drawing left until it would come too close to anything before it.
  // Comparing shapes height by height lets an arm reach over something low.
  const reach = new Map();
  for (const p of pieces) {
    let x = EDGE - p.box.x0;
    const gap = p.startsGroup ? GROUP_GAP : GAP, near = Math.ceil(gap / BAND);
    for (const [k, [left]] of p.bands) {
      for (let j = k - near; j <= k + near; j++) if (reach.has(j)) x = Math.max(x, reach.get(j) + gap - left);
    }
    p.x = Math.round(x + 0.5);
    for (const [k, [, right]] of p.bands) reach.set(k, Math.max(reach.get(k) ?? -Infinity, p.x + right));
  }
  const right = () => Math.max(...pieces.map((p) => p.x + p.box.x1));

  // Find clear sky for the caption, trying the calmest shapes first.
  let caption = null;
  const clear = (box, pad) => !pieces.some((p) => touches(p.bands, p.x, box, pad));
  const options = [2, 3, 1, 4].map((n) => wrap(d.caption, n)).filter(Boolean);
  const boxFor = (o, x) => ({ x0: x, y0: TOP - 4, x1: x + o.width, y1: TOP + (o.lines.length - 1) * LINE + LETTER + 4 });
  for (const o of options) {
    const room = Math.max(right() - EDGE - o.width, 0);
    if (o.width > Math.max(right(), 1000) * 1.15) continue;
    for (let x = EDGE; x <= EDGE + room && !caption; x += 20) if (clear(boxFor(o, x), 22)) caption = { ...o, x };
    if (caption) break;
  }
  if (!caption) { // no clear sky, so the caption gets a column of its own
    const o = options.reduce((a, b) => (b.width < a.width ? b : a));
    for (const p of pieces) p.x += Math.ceil(o.width) + GROUP_GAP;
    caption = { ...o, x: EDGE };
  }
  const width = Math.ceil(Math.max(right(), caption.x + caption.width) + EDGE);

  // A wide caption over a small cast leaves room to spare: share it out between the groups.
  const spare = width - EDGE - right(), breaks = pieces.filter((p) => p.startsGroup).length;
  if (spare > 1 && breaks) {
    const before = pieces.map((p) => p.x);
    let shift = 0;
    for (const p of pieces) { if (p.startsGroup) shift += spare / breaks; p.x += Math.floor(shift); }
    if (!clear(boxFor(caption, caption.x), 22)) pieces.forEach((p, i) => { p.x = before[i]; });
  }

  const captionBox = boxFor(caption, caption.x);
  const sky = [];
  const kinds = SKY[d.sky];
  if (kinds) {
    const [first, rest, most, w, h] = kinds;
    for (const y of [300, 170, 390]) for (let x = EDGE; x < width - w - 60; x += 70) {
      if (sky.length >= most) break;
      const box = { x0: x - 10, y0: y, x1: x + w, y1: y + h };
      const free = clear(box, 16) && !(box.x0 < captionBox.x1 + 16 && box.x1 > captionBox.x0 - 16 && box.y0 < captionBox.y1 + 16 && box.y1 > captionBox.y0 - 16);
      if (free && sky.every((s) => Math.hypot(s.x - x, s.y - y) > w + 100)) sky.push({ x, y, draw: sky.length ? rest : first });
    }
  }

  const made = pieces.flatMap((p) => p.make(p.x));
  const props = made.filter((i) => !i.live), people = made.filter((i) => i.live);
  const back = still((cl) => {
    earth(cl, 20, width - 20);
    caption.lines.forEach((l, i) => cl.text(caption.x, TOP + i * LINE, l, LETTER));
    sky.forEach(({ x, y, draw }) => draw(cl, x, y));
  });
  return { width, beasts: sober ? ['sprig', null] : d.beasts, items: [back, ...props, ...people], pieces, caption: { ...caption, box: captionBox } };
}

/** Independent check of a finished layout. Returns a list of problems, empty when all is well. */
export function problems({ width, pieces, caption }) {
  const out = [];
  if (!(width > 0 && width < 6000)) out.push(`the panel is ${width} wide`);
  pieces.forEach((a, i) => {
    if (![a.x, ...Object.values(a.box)].every(Number.isFinite)) out.push(`${a.name} has no proper size`);
    if (a.x + a.box.x0 < 0 || a.x + a.box.x1 > width) out.push(`${a.name} is cut off by the panel edge`);
    if (a.box.y0 < 140) out.push(`${a.name} reaches into the border`);
    if (touches(a.bands, a.x, caption.box)) out.push(`${a.name} covers the caption`);
    for (const b of pieces.slice(i + 1)) {
      for (const [k, s] of a.bands) {
        const t = b.bands.get(k);
        if (t && s[0] + a.x < t[1] + b.x && t[0] + b.x < s[1] + a.x) { out.push(`${a.name} overlaps ${b.name}`); break; }
      }
    }
  });
  if (caption.box.x1 > width) out.push('the caption runs off the panel');
  return out;
}
