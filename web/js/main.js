// Hangs the tapestry on the page: sews panels as they come near, moves the characters
// that can be seen, and keeps the words underneath in step with the scroll.
import { Cloth, random, textWidth } from './stitch.js';
import { FPS } from './motion.js';
import { HEIGHT, borders } from './props.js';
import { SCENES } from './scenes.js';
import { layOut, measure } from './layout.js';
import { STORIES } from './stories.js';

const $ = (id) => document.getElementById(id);
const strip = $('tapestry');
const MAX_SCALE = 1.6;  // canvas pixels per tapestry unit, to keep phone memory in check
const BUDGET = 7;       // milliseconds of drawing allowed in one frame
let time = 0, paused = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Linen: one small woven tile, repeated behind everything ----
function weave() {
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
class Panel {
  constructor(story, index, linen) {
    this.story = story; this.index = index; this.layers = null; this.jobs = [];
    this.scene = story.drawn ? SCENES[story.drawn]() : layOut(story.scene);
    this.group();
    const a = this.el = document.createElement('a');
    a.className = 'panel'; a.href = story.url; a.target = '_blank'; a.rel = 'noopener'; a.draggable = false;
    a.setAttribute('aria-label', `${story.says} Opens the story at ${story.source}.`);
    a.style.aspectRatio = `${this.scene.width} / ${HEIGHT}`; a.style.backgroundImage = linen;
    a.addEventListener('click', () => { opened.add(story.id); });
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
  move(layer, now) {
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

const opened = new Set();
const linen = weave();
const panels = STORIES.map((s, i) => new Panel(s, i, linen));
strip.append(...panels.map((p) => p.el));

let scale = 1;
const near = new Set(), visible = new Set();
const fit = () => {
  const wanted = Math.min(MAX_SCALE, (strip.clientHeight / HEIGHT) * Math.min(devicePixelRatio || 1, 2));
  if (Math.abs(wanted / scale - 1) < 0.08) return; // a phone's address bar sliding away is not worth redrawing for
  scale = wanted;
  panels.forEach((p) => p.takeDown());
  near.forEach((p) => p.hang(scale));
};
const watch = (set, margin, enter, leave) => {
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const p = panels.find((q) => q.el === e.target);
      if (e.isIntersecting) { set.add(p); enter?.(p); } else { set.delete(p); leave?.(p); }
    }
    wake();
  }, { root: strip, rootMargin: `0px ${margin}` });
  panels.forEach((p) => seen.observe(p.el));
};

// ---- Drawing loop: sleeps when there is nothing to do ----
let ticking = false, last = 0;
function wake() { if (!ticking) { ticking = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(now) {
  const gap = now - last; last = now;
  if (performance.now() - scrolledAt < 150) frames.push(gap);
  const scrolling = performance.now() - scrolledAt < 150;
  if (!paused && !scrolling) time += Math.min(gap, 100) / 1000; // figures hold their pose during a swipe, which keeps it smooth
  const stop = performance.now() + BUDGET;
  let sewing = false;
  // Panels on screen first, then the ones just out of sight.
  for (const p of [...visible, ...near]) {
    while (p.jobs.length && performance.now() < stop) for (const job of p.jobs.splice(0, 2)) job();
    if (p.jobs.length) sewing = true;
  }
  const due = [...visible].flatMap((p) => (p.layers ?? []).filter((l) => l.live && (l.key === null || (!scrolling && l.due <= now))).map((l) => [p, l]))
    .sort((a, b) => a[1].due - b[1].due);
  let moved = false;
  for (const [p, l] of due) {
    if (moved && performance.now() > stop) break;
    if (p.move(l, now)) moved = true;
  }
  const unfinished = [...visible].some((p) => p.layers?.some((l) => l.live && l.key === null));
  const measuring = !scrolling && !sewing && performance.now() < stop && panels.some((p) => p.measureNext());
  if (!document.hidden && (sewing || measuring || unfinished || scrolling || !paused)) requestAnimationFrame(tick); else ticking = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

// ---- Words underneath ----
const dateText = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
let current = -1;
function read() {
  const middle = strip.scrollLeft + strip.clientWidth / 2;
  let i = panels.findIndex((p) => p.el.offsetLeft + p.el.offsetWidth > middle);
  if (i < 0) i = panels.length - 1;
  if (i === current) return;
  current = i;
  const s = panels[i].story;
  $('when').textContent = dateText.format(new Date(s.date));
  $('says').textContent = s.says;
  $('source').textContent = `Read the story at ${s.source}`; $('source').href = s.url;
  $('prev').disabled = i === 0; $('next').disabled = i === panels.length - 1;
}
const go = (i) => {
  const p = panels[Math.max(0, Math.min(panels.length - 1, i))];
  strip.scrollTo({ left: p.el.offsetLeft - Math.max(0, (strip.clientWidth - p.el.offsetWidth) / 2), behavior: paused ? 'auto' : 'smooth' });
};
$('prev').onclick = () => go(current - 1);
$('next').onclick = () => go(current + 1);
$('source').onclick = () => opened.add(panels[current].story.id);

let scrolledAt = -1e9;
strip.addEventListener('scroll', () => { scrolledAt = performance.now(); read(); wake(); }, { passive: true });
strip.addEventListener('wheel', (e) => { // an ordinary mouse wheel moves along the tapestry
  if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  e.preventDefault(); strip.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1);
}, { passive: false });

// ---- Controls and test notes ----
const showPaused = () => { $('motion').textContent = paused ? 'Play' : 'Pause'; $('motion').setAttribute('aria-pressed', paused); };
$('motion').onclick = () => { paused = !paused; showPaused(); wake(); };
showPaused();

const frames = [];
function results() {
  const f = frames.filter((g) => g > 0), late = f.filter((g) => g > 34).length;
  const rows = [
    ['Scenes opened', `${opened.size} of ${panels.length}${opened.size && opened.size < panels.length ? `. Still to try: ${STORIES.filter((s) => !opened.has(s.id)).map((s) => s.source).join(', ')}` : ''}`],
    ['Scrolling', f.length < 60 ? 'Swipe a bit more to measure this' : `${Math.round(100 * (1 - late / f.length))}% of frames on time, slowest ${Math.round(Math.max(...f))} ms`],
    ['Screen', `${innerWidth} × ${innerHeight} at ${devicePixelRatio}×`],
  ];
  $('results').replaceChildren(...rows.flatMap(([k, v]) => [Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: v })]));
}
$('notes-open').onclick = () => { results(); $('notes').showModal(); };
$('notes-close').onclick = () => $('notes').close();

// ---- The stitched title ----
{
  const words = 'BAYUH TAPINSTRY', w = textWidth(words, 42) + 16, c = $('title');
  c.width = w * 2; c.height = 60 * 2;
  const ctx = c.getContext('2d'); ctx.scale(2, 2);
  new Cloth(ctx, 2).text(8, 9, words, 42, 5, 'buff');
}

fit(); read();
watch(near, '75%', (p) => p.hang(scale), (p) => p.takeDown());
watch(visible, '0px');
new ResizeObserver(() => { fit(); read(); wake(); }).observe(strip);
