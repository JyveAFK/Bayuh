// Lays out a scene from a description in words. The description says who is there,
// what they are doing and which props they have. It never gives a position: this file
// measures every drawing and works out where things go so that nothing overlaps.
import { Ruler, textWidth, BAND } from './stitch.js';
import { figure, still, between, loop } from './motion.js';
import { GROUND, HELD, PROPS, beast, earth, moon } from './props.js';

const EDGE = 60;      // clear space at each end of a panel
const GAP = 24;       // least space between neighbours, at any height
const GROUP_GAP = 60; // least space between groups
const TOP = 164, LINE = 62, LETTER = 42; // the caption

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
};

/** The fixed layouts. Each lists its groups from left to right as [part, facing]. */
export const LAYOUTS = {
  'crowd-and-object': [['crowd', 1], ['object', 1], ['keeper', -1]],
  'ruler-and-visitors': [['visitors', 1], ['ruler', -1], ['seat', 1]],
  'two-sides': [['left', 1], ['between', 1], ['right', -1], ['seat', 1]],
};

export function measure(items) {
  const ruler = new Ruler();
  for (const item of items) for (const t of item.samples ?? [0]) item.draw(ruler, t);
  return ruler;
}

function piece(entry, facing, index) {
  if (typeof entry === 'string') {
    const draw = PROPS[entry];
    if (!draw) throw new Error(`No drawing for the prop "${entry}"`);
    return { name: entry, make: (x) => [still((cl) => draw(cl, x))] };
  }
  const { who, doing, with: carried } = entry;
  if (!DOING[doing]) throw new Error(`No movement called "${doing}"`);
  if (carried && !HELD[carried]) throw new Error(`No drawing for "${carried}" in the hand`);
  const motion = DOING[doing]();
  return {
    name: who,
    make: (x) => [figure({
      who, x, f: facing, motion, held: HELD[carried], flicker: carried === 'candle' ? 5 : 0,
      S: 3.9 + ((index * 7) % 3) * 0.08, phase: index * 1.3, seed: 3 + index,
    })],
  };
}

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

export function layOut(d) {
  const template = LAYOUTS[d.layout];
  if (!template) throw new Error(`No layout called "${d.layout}"`);
  const groups = template.map(([part, facing]) => [].concat(d[part] ?? []).map((e) => [e, facing])).filter((g) => g.length);
  groups.push([['tree', 1]]); // a tree closes every scene, as in the original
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
  if (d.sky === 'night') {
    const spots = [];
    for (let x = EDGE; x < width - 130; x += 70) for (const y of [300, 170, 390]) spots.push([x, y]);
    for (const [x, y] of spots) {
      const box = { x0: x - 10, y0: y, x1: x + 60, y1: y + 95 };
      const free = clear(box, 16) && !(box.x0 < captionBox.x1 + 16 && box.x1 > captionBox.x0 - 16 && box.y0 < captionBox.y1 + 16 && box.y1 > captionBox.y0 - 16);
      if (free && sky.every((s) => Math.hypot(s.x - x, s.y - y) > 170)) sky.push({ x, y });
    }
  }

  const props = pieces.flatMap((p) => { const items = p.make(p.x); return items.some((i) => i.live) ? [] : items; });
  const people = pieces.flatMap((p) => p.make(p.x).filter((i) => i.live));
  const back = still((cl) => {
    earth(cl, 20, width - 20);
    caption.lines.forEach((l, i) => cl.text(caption.x, TOP + i * LINE, l, LETTER));
    sky.forEach(({ x, y }, i) => (i ? beast(cl, 'star', x, y + 20, 0.42, 1, 'gold', 'blue') : moon(cl, x, y)));
  });
  return { width, beasts: d.beasts, items: [back, ...props, ...people], pieces, caption: { ...caption, box: captionBox } };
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
