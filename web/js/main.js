// Hangs the tapestry on the page: sews panels as they come near, moves the characters
// that can be seen, and keeps the words underneath in step with the scroll.
//
// The newest panel is at the right-hand end and older ones are fetched as the reader
// scrolls back. The strip runs right to left, so older panels join its far end and
// nothing already on screen moves.
import { Cloth, textWidth } from './stitch.js';
import { HEIGHT } from './props.js';
import { usePacks } from './pack.js';
import { MAX_SCALE, Panel, weave } from './panel.js';

const $ = (id) => document.getElementById(id);
const strip = $('tapestry');
const BUDGET = 7;       // milliseconds of drawing allowed in one frame
let time = 0, paused = matchMedia('(prefers-reduced-motion: reduce)').matches;

const linen = weave();
const panels = [];           // newest first
const panelOf = new Map();   // from its place on the page

let scale = 1;
const near = new Set(), visible = new Set();
const fit = () => {
  const wanted = Math.min(MAX_SCALE, (strip.clientHeight / HEIGHT) * Math.min(devicePixelRatio || 1, 2));
  if (Math.abs(wanted / scale - 1) < 0.08) return; // a phone's address bar sliding away is not worth redrawing for
  scale = wanted;
  panels.forEach((p) => p.takeDown());
  near.forEach((p) => p.hang(scale));
  if (current >= 0) go(current, true);
};
const watch = (set, margin, enter, leave) => {
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const p = panelOf.get(e.target);
      if (e.isIntersecting) { set.add(p); enter?.(p); } else { set.delete(p); leave?.(p); }
    }
    wake();
  }, { root: strip, rootMargin: `0px ${margin}` });
  return seen;
};

// ---- Drawing loop: sleeps when there is nothing to do ----
let ticking = false, last = 0;
function wake() { if (!ticking) { ticking = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(now) {
  const gap = now - last; last = now;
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
    if (p.move(l, now, time)) moved = true;
  }
  const unfinished = [...visible].some((p) => p.layers?.some((l) => l.live && l.key === null));
  const measuring = !scrolling && !sewing && performance.now() < stop && panels.some((p) => p.measureNext());
  if (!document.hidden && (sewing || measuring || unfinished || scrolling || !paused)) requestAnimationFrame(tick); else ticking = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

// ---- Words underneath ----
const dateText = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
let current = -1;    // the panel being read about
let chosen = false;  // it was picked with a button, so it stays until the reader scrolls by hand
function read() {
  if (!panels.length) return;
  const was = current;
  if (!chosen) {
    const middle = strip.scrollLeft + strip.clientWidth / 2;
    current = panels.findIndex((p) => p.el.offsetLeft <= middle);
    if (current < 0) current = panels.length - 1;
  }
  $('newest').hidden = current === 0;
  $('earlier').disabled = current === panels.length - 1 && !unread; $('later').disabled = current === 0;
  if (current === was && $('says').textContent) return;
  const s = panels[current].story;
  $('when').textContent = dateText.format(new Date(s.date));
  $('says').textContent = s.satire ? `Satire: ${s.says}` : s.says;
  $('source').textContent = `Read the story at ${s.source}`; $('source').href = s.url;
}
function go(i, atOnce = paused) {
  current = Math.max(0, Math.min(panels.length - 1, i)); chosen = true;
  $('says').textContent = ''; read();
  const { el } = panels[current];
  strip.scrollTo({ left: el.offsetLeft - Math.max(0, (strip.clientWidth - el.offsetWidth) / 2), behavior: atOnce ? 'auto' : 'smooth' });
}
for (const hand of ['wheel', 'pointerdown', 'touchstart', 'keydown']) strip.addEventListener(hand, () => { chosen = false; }, { passive: true });
$('earlier').onclick = () => go(current + 1);
$('later').onclick = () => go(current - 1);
$('newest').onclick = () => { go(0, current > 6); $('tapestry').focus({ preventScroll: true }); };

let scrolledAt = -1e9;
strip.addEventListener('scroll', () => { scrolledAt = performance.now(); read(); older(); wake(); }, { passive: true });
strip.addEventListener('wheel', (e) => { // an ordinary mouse wheel moves back in time
  if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  e.preventDefault(); strip.scrollLeft -= e.deltaY * (e.deltaMode ? 30 : 1);
}, { passive: false });

// ---- Controls ----
const showPaused = () => { $('motion').textContent = paused ? 'Play' : 'Pause'; $('motion').setAttribute('aria-pressed', paused); };
$('motion').onclick = () => { paused = !paused; showPaused(); wake(); };
showPaused();

$('about-open').onclick = () => $('about').showModal();
$('about-close').onclick = () => $('about').close();

// ---- The stitched title ----
{
  const words = 'BAYUH TAPINSTRY', w = textWidth(words, 42) + 16, c = $('title');
  c.width = w * 2; c.height = 60 * 2;
  const ctx = c.getContext('2d'); ctx.scale(2, 2);
  new Cloth(ctx, 2).text(8, 9, words, 42, 5, 'buff');
}

// ---- Fetching panels: numbered files, the highest number being the newest ----
const nearby = watch(near, '75%', (p) => p.hang(scale), (p) => p.takeDown());
const seen = watch(visible, '0px');
const get = async (name) => {
  const reply = await fetch(`tapestry/${name}.json`);
  if (!reply.ok) throw new Error(`${name}: ${reply.status}`);
  return reply.json();
};
const nextFrame = () => new Promise((done) => { requestAnimationFrame(done); });
let unread = 0, fetching = false; // files not fetched yet

async function fetchOlder() {
  const left = strip.scrollWidth - strip.clientWidth + strip.scrollLeft;
  if (fetching || !unread || left > Math.max(strip.clientWidth * 5, 4000)) return;
  fetching = true;
  try {
    const stories = await get(unread - 1);
    unread--;
    for (const story of stories.reverse()) {
      // Adding to the strip during a swipe can throw the browser's own scrolling off.
      while (panels.length && performance.now() - scrolledAt < 150) await nextFrame();
      let p;
      try { p = new Panel(story, panels.length, linen); } catch (e) { console.error(`Left out ${story.id}:`, e); continue; }
      panels.push(p); panelOf.set(p.el, p); strip.append(p.el); nearby.observe(p.el); seen.observe(p.el);
      if (panels.length === 1) go(0, true);
      await nextFrame(); // laying out a scene takes a moment, so do one a frame
    }
  } finally { fetching = false; }
  read(); wake();
  return fetchOlder();
}
const older = () => fetchOlder().catch(console.error); // the next scroll tries again
async function start() {
  $('trouble').hidden = true;
  try {
    const [index, packs] = await Promise.all([get('index'), get('packs')]);
    usePacks(packs); // drawings added since this page was written
    unread = index.files;
    if (!unread) $('says').textContent = 'Nothing has been sewn yet.';
    await fetchOlder();
  } catch (e) {
    console.error(e);
    if (!panels.length) $('trouble').hidden = false;
  }
}
$('again').onclick = start;

fit(); start();
new ResizeObserver(() => { fit(); read(); older(); wake(); }).observe(strip);
