// One panel of the tapestry: the drawing, its link, and the layers that move.
// The page and the management screen's preview both sew with this, so they always look the same.
import { Cloth, random, textWidth } from './stitch.js';
import { FPS } from './motion.js';
import { HEIGHT, borders } from './props.js';
import { SCENES } from './scenes.js';
import { layOut, measure } from './layout.js';

export const MAX_SCALE = 1.6;  // canvas pixels per tapestry unit, to keep phone memory in check

/** Satire still links to a real news report, so it always carries this patch in the lower border. */
function satireMark(cl, W) {
  const words = 'SATIRE', w = textWidth(words, 46), x = (W - w) / 2;
  cl.shape([[x - 30, 878], [x + w + 30, 878], [x + w + 30, 968], [x - 30, 968]], 'cream', 0, { w: 4, smoothed: false });
  cl.text(x, 900, words, 46, 6, 'terra');
}

// ---- Linen: one small woven tile, repeated behind everything ----
export function weave() {
  const n = 256, c = Object.assign(document.createElement('canvas'), { width: n, height: n });
  const ctx = c.getContext('2d'), img = ctx.createImageData(n, n), r = random(4);
  const threads = () => Array.from({ length: n / 2 }, () => r.between(-0.022, 0.022));
  const rows = threads(), cols = threads();
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const over = ((x >> 1) + (y >> 1)) % 2 ? 0.02 : -0.02;
      const v = 0.985 + over + rows[y >> 1] + cols[x >> 1] + r.between(-0.012, 0.012);
      img.data.set([221 * v, 208 * v, 177 * v, 255], (y * n + x) * 4);
    }
  }
  ctx.putImageData(img, 0, 0);
  return `url(${c.toDataURL()})`;
}

// ---- Panels ----
export class Panel {
  constructor(story, index, linen) {
    this.story = story; this.index = index; this.layers = null; this.jobs = [];
    this.scene = story.drawn ? SCENES[story.drawn]() : layOut(story.scene);
    this.group();
    const a = this.el = document.createElement('a');
    a.className = 'panel'; a.href = story.url; a.target = '_blank'; a.rel = 'noopener'; a.draggable = false;
    a.setAttribute('aria-label', `${story.satire ? 'Satire. ' : ''}${story.says} Opens the story at ${story.source}.`);
    a.style.aspectRatio = `${this.scene.width} / ${HEIGHT}`; a.style.backgroundImage = linen;
  }
  /** Group the drawing into layers: things that stay still share one, each moving thing has its own. */
  group() {
    this.groups = [];
    for (const item of this.scene.items) {
      const last = this.groups.at(-1);
      if (!item.live && last && !last.live) last.items.push(item); else this.groups.push({ live: item.live, items: [item] });
    }
    this.groups[0].box = { x: 0, y: 0, w: this.scene.width, h: HEIGHT };
  }
  /** Measure one layer that has no size yet. Slow, so the loop does one at a time. Returns false when all are done. */
  measureNext() {
    const g = this.groups.find((h) => !h.box);
    if (!g) return false;
    const b = measure(g.items).box, x = Math.floor(b.x0 - 8), y = Math.floor(b.y0 - 8);
    g.box = { x, y, w: Math.ceil(b.x1 + 8) - x, h: Math.ceil(b.y1 + 8) - y };
    return true;
  }
  hang(scale) {
    if (this.layers) return;
    while (this.measureNext());
    this.layers = this.groups.map((g, i) => {
      const c = document.createElement('canvas'), { x, y, w, h } = g.box;
      c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
      c.style.cssText = `left:${(x / this.scene.width) * 100}%;top:${(y / HEIGHT) * 100}%;width:${(w / this.scene.width) * 100}%;height:${(h / HEIGHT) * 100}%`;
      const ctx = c.getContext('2d');
      ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
      this.el.append(c);
      if (!g.live) {
        const cloth = new Cloth(ctx, 11 + this.index * 7 + i, this.jobs);
        if (i === 0) borders(cloth, this.scene.width, this.scene.beasts);
        if (i === 0 && this.story.satire) satireMark(cloth, this.scene.width);
        for (const item of g.items) item.draw(cloth);
      }
      return { ...g, ctx, item: g.items[0], key: null, due: 0 };
    });
  }
  takeDown() {
    if (!this.layers) return;
    for (const { ctx } of this.layers) { ctx.canvas.width = ctx.canvas.height = 0; ctx.canvas.remove(); } // give the memory back at once
    this.layers = null; this.jobs = [];
  }
  /** Redraw one moving layer if its pose has changed. Returns true if it drew anything. */
  move(layer, now, time) {
    layer.due = now + 1000 / FPS;
    const key = layer.item.key(time);
    if (key === layer.key) return false;
    layer.key = key;
    const { ctx, box } = layer;
    ctx.clearRect(box.x, box.y, box.w, box.h);
    layer.item.draw(new Cloth(ctx, layer.item.seed), time);
    return true;
  }
}
