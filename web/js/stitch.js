// Wool on linen. A Cloth stitches onto a canvas; a Ruler has the same methods
// but only measures, so the layout code can find out how big a drawing is.
import { GLYPHS } from './glyphs.js';

export const COLOURS = {
  terra: '#a34c36', russet: '#7c3324', teal: '#44706a', sage: '#8c9668', olive: '#676b38',
  gold: '#c79a43', buff: '#dcb877', blue: '#40607f', navy: '#253347', ink: '#2b2a30',
  linen: '#ddd0b1', grey: '#8d8b7e', cream: '#e6d9b8',
};
const TAU = Math.PI * 2;
const SHADES = 5; // wool colour varies in this many steps, so stitches can be drawn in batches

const rgb = (name) => [1, 3, 5].map((i) => parseInt(COLOURS[name].slice(i, i + 2), 16));
const css = (c, alpha = 1) => `rgba(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join()},${alpha})`;
const shadeCache = new Map();
function shades(name, spread, lift = 1) {
  const key = `${name}|${spread}|${lift}`;
  if (!shadeCache.has(key)) {
    const base = rgb(name).map((v) => Math.min(255, v * lift));
    shadeCache.set(key, Array.from({ length: SHADES }, (_, i) => {
      const d = spread * ((2 * i) / (SHADES - 1) - 1);
      return css(base.map((v) => v * (1 + d) + 255 * d * 0.12));
    }));
  }
  return shadeCache.get(key);
}

export function random(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.between = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

/** Catmull-Rom curve through the points. */
export function smooth(p, closed = false, n = 8) {
  if (p.length < 3) return p;
  const P = closed ? [p.at(-1), ...p, p[0], p[1]] : [p[0], ...p, p.at(-1)];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const at = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
        + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([at(0), at(1)]);
    }
  }
  if (!closed) out.push(p.at(-1));
  return out;
}

export function boundsOf(points) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const [x, y] of points) {
    b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x);
    b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
  }
  return b;
}

/** Everything that is built from the basic stitches, shared by Cloth and Ruler. */
class Needle {
  shape(p, colour, angle = 90, { line = 'ink', w = 3, smoothed = true, couch = 13 } = {}) {
    if (smoothed) p = smooth(p, true);
    if (colour) this.laid(p, colour, angle, couch);
    if (line) this.stem(p, line, w, true);
  }
  line(p, colour = 'ink', w = 3, smoothed = true) { this.stem(smoothed ? smooth(p) : p, colour, w); }
  dot(x, y, r, colour, w = 2) {
    const p = Array.from({ length: 16 }, (_, t) => [x + r * Math.cos((t * Math.PI) / 8), y + r * Math.sin((t * Math.PI) / 8)]);
    if (colour) this.laid(p, colour, 70, 9); else this.bare(p);
    this.stem(p, 'ink', w, true);
  }
  /** Stitched capitals. A word starting with * is red and one starting with ~ is teal. */
  text(x, y, text, h = 42, w = 5, colour = 'ink') {
    let cx = x;
    for (let word of text.split(' ')) {
      let col = colour;
      if (word[0] === '*') { col = 'terra'; word = word.slice(1); } else if (word[0] === '~') { col = 'teal'; word = word.slice(1); }
      for (const ch of word) {
        const [width, strokes] = GLYPHS[ch];
        for (const [kind, points] of strokes) {
          const p = points.map(([a, b]) => [cx + a * h + this.r.between(-0.8, 0.8), y + b * h + this.r.between(-0.8, 0.8)]);
          this.stem(kind === 'c' ? smooth(p) : p, col, w, false, { slant: 0.1, reach: 2.1, inset: w * 0.55 });
        }
        cx += (width + 0.24) * h;
      }
      cx += 0.44 * h;
    }
  }
}

export function textWidth(text, h = 42) {
  let w = 0;
  for (const word of text.split(' ')) {
    for (const ch of word.replace(/^[*~]/, '')) {
      if (!GLYPHS[ch]) throw new Error(`No stitched letter for "${ch}" in "${text}"`);
      w += (GLYPHS[ch][0] + 0.24) * h;
    }
    w += 0.44 * h;
  }
  return w - 0.68 * h;
}

export class Cloth extends Needle {
  /** With a queue, stitches are saved up as functions so a big drawing can be sewn a little at a time. */
  constructor(ctx, seed = 7, queue = null) {
    super();
    this.ctx = ctx; this.r = random(seed); this.queue = queue;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  do(fn) { if (this.queue) this.queue.push(fn); else fn(); }
  trace(p, closed = true) {
    const c = this.ctx;
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
    if (closed) c.closePath();
  }
  clip(x, y, w, h) { this.do(() => { this.ctx.save(); this.ctx.beginPath(); this.ctx.rect(x, y, w, h); this.ctx.clip(); }); }
  unclip() { this.do(() => this.ctx.restore()); }

  /** Laid-and-couched work: long threads side by side, held down by crossing ones. */
  laid(p, colour, angle = 90, couch = 13) {
    this.do(() => {
      const c = this.ctx, r = this.r, gap = 2.5;
      const b = boundsOf(p), R = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2 + 4;
      c.save(); this.trace(p); c.clip();
      c.fillStyle = css(rgb(colour).map((v) => v * 0.74)); c.fill();
      c.translate((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); c.rotate((angle * Math.PI) / 180);
      const batch = Array.from({ length: SHADES }, () => []);
      let run = 0, band = 0;
      for (let o = -R; o < R; o += gap) {
        if (run-- <= 0) { run = 3 + Math.floor(r() * 11); band = r.between(-1.1, 1.1); }
        const s = Math.round((SHADES - 1) / 2 + band + r.between(-1, 1));
        batch[Math.max(0, Math.min(SHADES - 1, s))].push(o);
      }
      c.lineWidth = gap * 0.92;
      shades(colour, 0.15).forEach((shade, i) => {
        c.strokeStyle = shade; c.beginPath();
        for (const o of batch[i]) { c.moveTo(-R, o + r.between(-0.5, 0.5)); c.lineTo(0, o + r.between(-0.7, 0.7)); c.lineTo(R, o + r.between(-0.5, 0.5)); }
        c.stroke();
      });
      const cross = [];
      for (let o = -R + r() * couch; o < R; o += couch + r.between(-1.5, 1.5)) cross.push(o);
      const stroke = (dx, width, style) => {
        c.strokeStyle = style; c.lineWidth = width; c.beginPath();
        for (const o of cross) { c.moveTo(o + dx, -R); c.lineTo(o + dx + r.between(-1, 1), R); }
        c.stroke();
      };
      stroke(1, 2.6, css(rgb(colour).map((v) => v * 0.66), 0.5));
      stroke(0, 1.7, shades(colour, 0.07, 1.07)[2]);
      c.restore();
    });
  }

  /** Stem stitch: short slanted stitches that overlap like a rope. */
  stem(p, colour = 'ink', w = 3, closed = false, { slant = 0.2, reach = 2.9, inset = 0 } = {}) {
    this.do(() => {
      const c = this.ctx, r = this.r;
      if (closed) p = [...p, p[0]];
      const d = [0];
      for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      const T = d.at(-1);
      if (T < 0.5) return;
      c.save(); c.translate(0.9, 1.3); this.trace(p, false); c.restore();
      c.lineWidth = w * 1.25; c.strokeStyle = 'rgba(64,51,33,.22)'; c.stroke();
      const n = Math.max(1, Math.round(T / (w * 1.55))), half = Math.min(w * reach, T + w) / 2;
      const batch = Array.from({ length: SHADES }, () => []);
      for (let k = 0, i = 0; k <= n; k++) {
        const t = Math.min(Math.max((T * k) / n, inset), Math.max(inset, T - inset));
        while (i < d.length - 2 && d[i + 1] < t) i++;
        const u = (t - d[i]) / Math.max(1e-6, d[i + 1] - d[i]);
        const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1];
        const a = Math.atan2(dy, dx) + slant + r.between(-0.05, 0.05);
        batch[Math.floor(r() * SHADES)].push(p[i][0] + dx * u, p[i][1] + dy * u, half * Math.cos(a), half * Math.sin(a));
      }
      c.lineWidth = w * 0.8;
      shades(colour, 0.16).forEach((shade, i) => {
        const s = batch[i];
        c.strokeStyle = shade; c.beginPath();
        for (let k = 0; k < s.length; k += 4) { c.moveTo(s[k] - s[k + 2], s[k + 1] - s[k + 3]); c.lineTo(s[k] + s[k + 2], s[k + 1] + s[k + 3]); }
        c.stroke();
      });
    });
  }

  /** Plain linen, so nearer things hide farther ones. */
  bare(p) { this.do(() => { this.trace(p); this.ctx.fillStyle = css(rgb('linen').map((v) => v * 0.985)); this.ctx.fill(); }); }
  eye(x, y, r) { this.do(() => { const c = this.ctx; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#21212b'; c.fill(); }); }
  mail(p) {
    this.do(() => {
      const c = this.ctx, b = boundsOf(p);
      c.save(); this.trace(p); c.clip(); c.beginPath();
      for (let y = b.y0, row = 0; y < b.y1; y += 8, row++) {
        for (let x = b.x0 + (row % 2) * 5; x < b.x1; x += 10) { c.moveTo(x + 3.6, y); c.arc(x, y, 3.6, 0, TAU); }
      }
      c.strokeStyle = '#262933'; c.lineWidth = 1.5; c.stroke(); c.restore();
    });
  }
}

export const BAND = 8; // height of one measuring band
/** Measures a drawing: its bounds, and how far left and right it reaches at each height. */
export class Ruler extends Needle {
  constructor(seed = 7) {
    super();
    this.r = random(seed); this.bands = new Map(); this.box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }; this.limit = null;
  }
  clip(x, y, w, h) { this.limit = { x0: x, y0: y, x1: x + w, y1: y + h }; }
  unclip() { this.limit = null; }
  mark(x, y, m) {
    const l = this.limit;
    if (l) { x = Math.max(l.x0, Math.min(l.x1, x)); y = Math.max(l.y0, Math.min(l.y1, y)); }
    const b = this.box;
    b.x0 = Math.min(b.x0, x - m); b.x1 = Math.max(b.x1, x + m); b.y0 = Math.min(b.y0, y - m); b.y1 = Math.max(b.y1, y + m);
    for (let k = Math.floor((y - m) / BAND); k <= Math.floor((y + m) / BAND); k++) {
      const s = this.bands.get(k);
      if (!s) this.bands.set(k, [x - m, x + m]); else { s[0] = Math.min(s[0], x - m); s[1] = Math.max(s[1], x + m); }
    }
  }
  stem(p, _colour, w = 3, closed = false, { reach = 2.9 } = {}) {
    if (closed) p = [...p, p[0]];
    const m = w * (0.4 + reach * 0.1) + 1.5; // half a thread, plus how far a slanted stitch sticks out
    for (let i = 0; i < p.length; i++) {
      const [x0, y0] = p[Math.max(0, i - 1)], [x1, y1] = p[i];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / BAND));
      for (let k = 1; k <= n; k++) this.mark(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, m);
    }
    for (const end of [p[0], p.at(-1)]) this.mark(end[0], end[1], m + w * reach * 0.35);
  }
  laid(p) { this.stem(p, null, 1, true); }
  bare(p) { this.stem(p, null, 1, true); }
  eye() {}
  mail() {}
}
