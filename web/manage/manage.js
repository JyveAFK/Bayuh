// The management screen: pick a story, check what the skim suggests, adjust it, and sew it on.
// Everything typed or fetched is put on the page as text, never as markup.
import { ACTIONS, ARRANGEMENTS, BORDERS, CARRIED, PEOPLE, SKIES, THINGS } from '/js/kit.js';
import { GROUND, HELD, HEIGHT, PROPS } from '/js/props.js';
import { Cloth } from '/js/stitch.js';
import { drawFolk } from '/js/folk.js';
import { measure } from '/js/layout.js';
import { piecesOf, usePacks } from '/js/pack.js';
import { MAX_SCALE, Panel, weave } from '/js/panel.js';
import { refit } from './refit.js';

const $ = (id) => document.getElementById(id);
/** Makes an element: el('p', { class: 'soft' }, 'words', another element). */
function el(tag, set = {}, ...inside) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(set)) { if (k.startsWith('on')) e[k] = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); }
  e.append(...inside.flat(9).filter((x) => x != null && x !== false));
  return e;
}
const button = (words, onclick, look = '') => el('button', { type: 'button', class: look, onclick }, words);
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const moment = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const capital = (s) => s[0].toUpperCase() + s.slice(1);

async function call(name, body = {}) {
  let reply;
  try { reply = await fetch(`/api/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new Error('The server could not be reached.'); }
  const answer = await reply.json().catch(() => ({ error: 'The server gave an answer that could not be read.' }));
  if (reply.status === 401 && name !== 'sign-in') { show('sign-in'); throw new Error('Sign in again.'); }
  if (!reply.ok) throw Object.assign(new Error(answer.error), { code: reply.status });
  return answer;
}
function show(which) {
  for (const id of ['sign-in', 'workshop', 'bench']) $(id).hidden = id !== which;
  if (which !== 'bench') clearCloth();
  if (which === 'sign-in') $('password').focus();
}
/** Asks before something that matters. Resolves to true or false. */
function sure(question, yes) {
  const d = $('ask'), [no, go] = d.querySelectorAll('button');
  d.querySelector('p').textContent = question; go.textContent = yes;
  return new Promise((done) => {
    let said = false;
    no.onclick = () => d.close(); go.onclick = () => { said = true; d.close(); };
    d.onclose = () => done(said);
    d.showModal();
  });
}

// ---- Lists ----
let state = null, tab = 'news', filter = 'all', message = '';
const LISTS = { news: ['waiting', 'held'], live: ['live'], aside: ['dropped', 'removed'] };
const inList = (name) => state.stories.filter((s) => LISTS[name].includes(s.status)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
function take(next) { state = next; usePacks(state.packs); draw(); }

/** Runs a button's work, with the button switched off meanwhile. */
const busy = (work) => async (event) => {
  const b = event.currentTarget, words = b.textContent;
  b.disabled = true; message = '';
  try { await work(b); } catch (e) { message = e.message; if (state && !$('workshop').hidden) draw(); else if (!$('bench').hidden) $('wrong').textContent = e.message; } finally { b.disabled = false; if (b.isConnected && b.textContent === 'Looking…') b.textContent = words; }
};

function storyCard(s) {
  const act = {
    waiting: () => [button('Make a scene', busy(() => openStory(s.id)), 'main'), button('Skip', busy(async () => { await call('skip', { id: s.id }); take(await call('list')); }))],
    live: () => [!s.drawn && button('Change', busy(() => openStory(s.id)), 'main'), button('Remove', busy(async () => {
      if (!await sure('Take this panel off the tapestry? You can put it back later.', 'Remove')) return;
      await call('remove', { id: s.id }); take(await call('list'));
    }), 'danger')],
    aside: () => [button(s.status === 'removed' ? 'Put back on the tapestry' : 'Put back in the list', busy(async () => { await call('restore', { id: s.id }); take(await call('list')); }))],
  };
  const which = s.status === 'live' ? 'live' : LISTS.aside.includes(s.status) ? 'aside' : 'waiting', undecided = which === 'waiting';
  return el('article', { class: 'card' },
    el('p', { class: 'soft' }, [day.format(new Date(s.date)), s.category].filter(Boolean).join(' · ')),
    el('p', {}, s.says && !undecided ? s.says : s.text),
    el('div', {},
      s.satire && el('span', { class: 'tag grim' }, 'Satire'),
      s.status === 'removed' && el('span', { class: 'tag' }, 'Removed panel'),
      undecided && s.flag && el('span', { class: 'tag grim' }, `Grim: ${s.flag}`),
      undecided && !s.flag && s.reason && el('span', { class: 'tag' }, s.reason),
      undecided && s.gaps.map((g) => el('span', { class: 'tag need' }, `I need: ${g.need}`))),
    el('p', { class: 'soft' }, s.links.map((l, i) => [i ? ', ' : 'Source: ', el('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer' }, l.name)])),
    el('div', { class: 'row' }, act[which]()));
}

function newsList() {
  const all = inList('news'), pass = { all: () => true, safe: (s) => !s.flag, grim: (s) => s.flag }, shown = all.filter(pass[filter]);
  const needs = new Map();
  for (const s of all) for (const g of s.gaps) needs.set(g.need, (needs.get(g.need) ?? 0) + 1);
  const { at, error, hours, auto } = state.last;
  return [
    el('div', { class: 'row' },
      button('Look for news now', busy(async (b) => { b.textContent = 'Looking…'; take(await call('look')); })),
      el('span', { class: 'soft' }, at ? `Last look: ${moment.format(new Date(at))}.` : 'No look yet since the server started.', hours ? ` It looks every ${count(hours, 'hour')}.` : ' It only looks when you ask.')),
    error && el('p', { class: 'trouble' }, `The last look failed: ${error}`),
    auto && el('p', { class: 'note' }, 'Claude is switched on and may sew safe stories on by itself.'),
    needs.size > 0 && el('p', { class: 'note' }, `To explain these stories I still need: ${[...needs].sort((a, b) => b[1] - a[1]).map(([n, c]) => (c > 1 ? `${n} (${c} stories)` : n)).join(', ')}. Open a story to use the nearest thing, or to copy it for Claude.`),
    el('label', { class: 'field' }, el('span', {}, 'Show'), choose({ all: `Everything (${all.length})`, safe: `Not flagged (${all.filter(pass.safe).length})`, grim: `Flagged as grim (${all.filter(pass.grim).length})` }, filter, (v) => { filter = v; draw(); })),
    shown.length ? shown.map(storyCard) : el('p', {}, all.length ? 'Nothing here matches.' : 'No stories are waiting. Look for news to fetch the latest.'),
  ];
}

function picture(kind, name) {
  const c = el('canvas', { width: 260, height: 260, role: 'img', 'aria-label': name }), items = [{
    draw(cl) {
      if (kind === 'things') PROPS[name](cl, 0);
      else { const hands = drawFolk(cl, kind === 'people' ? name : 'man1', 0, GROUND, kind === 'people' ? {} : { af: [70, 150], hf: 'grip' }); if (kind === 'carried') HELD[name](cl, hands, 0); }
    },
  }], { x0, y0, x1, y1 } = measure(items).box, scale = 240 / Math.max(x1 - x0, y1 - y0), ctx = c.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 130 - ((x0 + x1) / 2) * scale, 130 - ((y0 + y1) / 2) * scale);
  items[0].draw(new Cloth(ctx, 3));
  return c;
}
function drawingsList() {
  const input = el('input', { type: 'file', accept: '.json,application/json', class: 'unseen', onchange: async () => {
    const file = input.files[0];
    if (!file) return;
    message = '';
    try {
      if (file.size > 900_000) throw new Error('That file is too large to be a drawing pack.');
      let pack;
      try { pack = JSON.parse(await file.text()); } catch { throw new Error('That file is not a drawing pack.'); }
      const old = state.packs.some((p) => p.name === pack?.name);
      if (old && !await sure(`Replace the pack “${pack.name}” with this one?`, 'Replace')) return;
      take(await call('addPack', { pack }));
    } catch (e) { message = e.message; draw(); }
  } });
  return [
    el('p', {}, `The collection has ${count(Object.keys(PEOPLE).length, 'character')}, ${count(Object.keys(THINGS).length, 'thing')} and ${count(Object.keys(CARRIED).length, 'thing')} to carry. A drawing pack adds more, with the keywords that bring them up.`),
    el('label', { class: 'file' }, 'Add a drawing pack', input),
    state.packs.map((pack) => el('section', { class: 'card pack' }, el('h3', {}, pack.name),
      el('div', { class: 'drawings' }, piecesOf(pack).map(([kind, name, piece]) => el('figure', {}, picture(kind, name), el('figcaption', {}, capital(piece.means), el('br'), el('span', { class: 'soft' }, piece.keywords.join(', ')))))),
      button('Remove this pack', busy(async () => { if (await sure(`Remove the pack “${pack.name}” and its drawings?`, 'Remove')) take(await call('removePack', { name: pack.name })); }), 'danger'))),
  ];
}
function draw() {
  for (const b of document.querySelectorAll('nav button')) {
    const t = b.dataset.tab;
    b.setAttribute('aria-current', t === tab);
    b.lastElementChild.textContent = t === 'drawings' ? state.packs.length || '' : inList(t).length;
  }
  const inside = tab === 'news' ? newsList() : tab === 'drawings' ? drawingsList() : inList(tab).map(storyCard);
  $('list').replaceChildren(...[message && el('p', { class: 'trouble', role: 'alert' }, message), ...inside].flat().filter(Boolean));
  if (!inside.length) $('list').append(el('p', {}, tab === 'live' ? 'Nothing has been sewn yet.' : 'Nothing has been put aside.'));
}

// ---- The preview: sewn by the same code as the public page ----
const linen = weave();
let panel = null, time = 0, before = 0, frame = 0;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function clearCloth() { cancelAnimationFrame(frame); panel?.takeDown(); panel = null; $('cloth').replaceChildren(); }
function hang(made) {
  const next = new Panel({ ...made, url: work.url, source: '', satire: work.satire }, 0, linen);
  next.el.onclick = (e) => e.preventDefault();
  next.el.removeAttribute('href'); next.el.setAttribute('role', 'img'); next.el.setAttribute('aria-label', made.says);
  clearCloth(); panel = next;
  next.hang(Math.min(MAX_SCALE, ($('cloth').clientHeight / HEIGHT) * Math.min(devicePixelRatio || 1, 2)));
  $('cloth').append(next.el);
  before = performance.now(); frame = requestAnimationFrame(tick);
}
function tick(now) {
  if (!still) time += Math.min(now - before, 100) / 1000;
  before = now;
  const stop = performance.now() + 9;
  while (panel.jobs.length && performance.now() < stop) for (const job of panel.jobs.splice(0, 2)) job();
  for (const l of panel.layers) if (l.live && l.due <= now) panel.move(l, now, time);
  if (!still || panel.jobs.length) frame = requestAnimationFrame(tick);
}

// ---- The bench: one story being worked on ----
let work = null, asked = 0, timer = 0;
async function openStory(id, fresh = false) {
  const got = await call('open', { id, fresh });
  const { story, draft, skim } = got;
  work = {
    story, draft, skim: skim ?? (fresh ? null : work?.story.id === id ? work.skim : null), words: [], ok: false, changed: false, satire: story.satire,
    url: story.url ?? (story.links.find((l) => l.known) ?? story.links[0])?.url, region: story.scene ? story.region : skim?.region ?? story.region,
  };
  show('bench'); scrollTo(0, 0); $('wrong').textContent = ''; $('status').textContent = '';
  tellStory(); drawForm(); drawActions(); preview(0);
}
const labelled = (label, ...inside) => el('label', { class: 'field' }, el('span', {}, label), ...inside);
/** A drop-down. `options` maps each value to its words. */
function choose(options, value, change, label) {
  const s = el('select', { 'aria-label': label ?? false, onchange: () => change(s.value) }, Object.entries(options).map(([v, words]) => el('option', { value: v }, capital(words))));
  s.value = value;
  return s;
}
const alter = (change) => { change(work.draft); work.changed = true; drawForm(); preview(); };

function tellStory() {
  const { story: s, skim: k } = work;
  const fact = (name, list) => (list?.length ? [el('dt', {}, name), el('dd', {}, list.join(', '))] : []);
  $('story').replaceChildren(...[
    el('h2', {}, 'The story'),
    s.flag && el('p', {}, el('span', { class: 'tag grim' }, `Grim: ${s.flag}`)),
    el('p', {}, s.text || s.says),
    el('p', { class: 'soft' }, s.links.map((l, i) => [i ? ', ' : 'Read it at ', el('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer' }, l.name)])),
    k && [
      el('h2', {}, 'What the skim found'),
      k.trouble && el('p', { class: 'note' }, `${k.trouble} ${k.title ? '' : 'The suggestion comes from Wikipedia\'s summary alone.'}`),
      k.notes.map((n) => el('p', { class: 'note' }, n)),
      k.title && el('p', {}, el('strong', {}, k.title)),
      k.gist.length > 0 && el('ul', {}, k.gist.map((g) => el('li', {}, g))),
      el('dl', {}, fact('Looks like', [k.kind]), fact('Because of', k.words.map((w) => `“${w}”`)), fact('Names', k.names), fact('Places', k.places), fact('Numbers', k.numbers)),
    ],
    s.gaps.map((g) => el('div', { class: 'note need' }, el('p', {}, el('strong', {}, `I need a drawing to explain this story: ${g.need}.`), ` The nearest I have is ${(g.kind === 'people' ? PEOPLE : THINGS)[g.use]}.`),
      el('div', { class: 'row' }, button('Use the nearest', () => alter((d) => {
        if (g.kind === 'people') d.people[0].who = g.use;
        else { const [part] = Object.entries(ARRANGEMENTS[d.layout].parts).find(([, [kind]]) => kind === 'things'); d.things = [{ part, name: g.use }, ...d.things.filter((t) => t.part !== part)]; }
      }))))),
    s.text && el('div', { class: 'row' }, button('Copy the story for Claude', busy(async (b) => {
      const words = `Which new drawings would help the tapestry tell this story? Please make a drawing pack for them.\n\n${s.category}: ${s.text}\n${s.links.map((l) => l.url).join('\n')}${s.gaps.length ? `\nMissing now: ${s.gaps.map((g) => g.need).join(', ')}` : ''}`;
      try { await navigator.clipboard.writeText(words); b.textContent = 'Copied'; } catch { b.after(el('textarea', { rows: 6, readonly: true, 'aria-label': 'Copy this' }, words)); }
    }))),
  ].flat(3).filter(Boolean));
}

function drawForm() {
  const d = work.draft, { parts } = ARRANGEMENTS[d.layout], spoken = (part) => capital(part);
  const says = el('textarea', { rows: 3, maxlength: 200, oninput: () => { d.says = says.value; work.changed = true; size.textContent = `${d.says.length} of 100 letters`; preview(); } });
  says.value = d.says;
  const size = el('span', { class: 'soft', id: 'size' }, `${d.says.length} of 100 letters`);
  const groups = Object.entries(parts).map(([part, [kind, least, most]]) => {
    const list = d[kind], here = list.filter((e) => e.part === part), out = (e) => alter(() => { list.splice(list.indexOf(e), 1); });
    const x = (e, name) => el('button', { type: 'button', class: 'x', 'aria-label': `Take out ${name}`, disabled: here.length <= least, onclick: () => out(e) }, '✕');
    return el('fieldset', {}, el('legend', {}, `${spoken(part)}: ${kind === 'people' ? 'people' : 'things'}, ${least === most ? least : `${least} to ${most}`}`),
      here.map((e, i) => (kind === 'people'
        ? el('div', { class: 'person' }, choose(PEOPLE, e.who, (v) => alter(() => { e.who = v; }), `${spoken(part)} ${i + 1}, who`), choose(ACTIONS, e.doing, (v) => alter(() => { e.doing = v; }), `${spoken(part)} ${i + 1}, doing`), x(e, PEOPLE[e.who]),
          el('div', { class: 'carry' }, choose({ '': 'carries nothing', ...CARRIED }, e.carrying ?? '', (v) => alter(() => { e.carrying = v || null; }), `${spoken(part)} ${i + 1}, carrying`)))
        : el('div', { class: 'thing' }, choose(THINGS, e.name, (v) => alter(() => { e.name = v; }), `${spoken(part)} ${i + 1}`), x(e, THINGS[e.name])))),
      here.length < most && button(kind === 'people' ? 'Add a person' : 'Add a thing', () => alter(() => { list.push(kind === 'people' ? { part, who: 'woman1', doing: d.layout === 'disaster-and-mourners' ? 'mourn' : 'watch', carrying: null } : { part, name: 'tree' }); })));
  });
  const sober = d.layout === 'disaster-and-mourners';
  $('draft').replaceChildren(...[
    el('h2', {}, 'The scene'),
    labelled('Caption', says), size,
    el('p', { class: 'soft' }, 'Tap a word to stitch it in red, again for teal, and again for plain.'), el('div', { class: 'words', id: 'words' }),
    labelled('Layout', choose(Object.fromEntries(Object.entries(ARRANGEMENTS).map(([k, a]) => [k, a.use])), d.layout, (v) => alter(() => { work.draft = refit(d, v); }))),
    groups,
    labelled('Sky', choose(SKIES, d.sky, (v) => alter(() => { d.sky = v; }))),
    !sober && el('fieldset', {}, el('legend', {}, 'Border figures, 1 to 4'), d.border.map((b, i) => el('div', { class: 'thing' }, choose(BORDERS, b, (v) => alter(() => { d.border[i] = v; }), `Border figure ${i + 1}`),
      el('button', { type: 'button', class: 'x', 'aria-label': `Take out ${BORDERS[b]}`, disabled: d.border.length < 2, onclick: () => alter(() => { d.border.splice(i, 1); }) }, '✕'))), d.border.length < 4 && button('Add a figure', () => alter(() => { d.border.push('bird'); }))),
    labelled('Tapping the panel opens', choose(Object.fromEntries(work.story.links.map((l) => [l.url, `${l.name}${l.known ? '' : ' (not on the approved list)'}: ${l.url}`])), work.url, (v) => { work.url = v; work.changed = true; })),
    labelled('Where it happened', choose({ World: 'the whole world', ...Object.fromEntries(Object.entries(state.countries).sort((a, b) => a[1].localeCompare(b[1]))) }, work.region, (v) => { work.region = v; work.changed = true; })),
    satireBox(),
  ].flat(2).filter(Boolean));
  drawWords();
}
function satireBox() {
  const box = el('input', { type: 'checkbox', onchange: () => { work.satire = box.checked; work.changed = true; preview(0); } });
  box.checked = work.satire;
  return el('label', { class: 'check' }, box, el('span', {}, 'This is satire. The panel gets a visible “Satire” patch.'));
}
function drawWords() {
  const box = $('words');
  if (!box) return;
  const held = [...box.children].indexOf(document.activeElement);
  box.replaceChildren(...work.words.map(({ word, colour }) => el('button', { type: 'button', class: colour, 'aria-label': `${word}, ${colour || 'plain'}`, onclick: () => {
    const next = { '': 'red', red: 'teal', teal: '' }[colour];
    for (const w of work.words) if (w.word === word) w.colour = next;
    for (const c of ['red', 'teal']) work.draft[c] = [...new Set(work.words.filter((w) => w.colour === c).map((w) => w.word))];
    work.changed = true; drawWords(); preview();
  } }, word)));
  box.children[held]?.focus();
}
/** Asks the server to check and lay out the draft, then sews it. Only the newest answer counts. */
function preview(wait = 250) {
  clearTimeout(timer);
  const n = ++asked;
  work.ok = false; drawActions(); $('cloth').classList.add('stale');
  timer = setTimeout(async () => {
    try {
      const made = await call('compose', { draft: work.draft });
      if (n !== asked || $('bench').hidden) return;
      work.words = made.words; drawWords(); hang(made);
      $('wrong').textContent = ''; $('cloth').classList.remove('stale'); work.ok = true;
    } catch (e) { if (n === asked) $('wrong').textContent = e.message; }
    drawActions();
  }, wait);
}
function drawActions() {
  const live = work.story.status === 'live';
  $('actions').replaceChildren(
    el('button', { type: 'button', class: 'main', disabled: !work.ok, onclick: busy(() => save(false)) }, live ? 'Save the change' : 'Save to the tapestry'),
    button('Skim again', busy(async () => { if (!work.changed || await sure('Start again from the skim? What you changed here is lost.', 'Start again')) await openStory(work.story.id, true); })));
}
async function save(certain) {
  const { story, draft, url, region, satire } = work;
  try { await call('save', { id: story.id, draft, url, region, satire, sure: certain }); } catch (e) {
    if (e.code !== 428) throw e;
    if (await sure(e.message, 'Publish it as satire anyway')) return save(true);
    return;
  }
  work.changed = false;
  await leave();
}
async function leave() { asked++; clearTimeout(timer); const next = await call('list'); show('workshop'); take(next); }
$('back').onclick = busy(async () => { if (!work.changed || await sure('Leave without saving? What you changed here is lost.', 'Leave')) await leave(); });
addEventListener('beforeunload', (e) => { if (!$('bench').hidden && work?.changed) e.preventDefault(); });

// ---- Signing in ----
$('sign-in').onsubmit = async (e) => {
  e.preventDefault(); $('sign-in-trouble').textContent = '';
  try { await call('sign-in', { password: $('password').value }); $('password').value = ''; await start(); } catch (e2) { $('sign-in-trouble').textContent = e2.message; }
};
$('sign-out').onclick = busy(async () => { await call('sign-out'); state = null; show('sign-in'); });
for (const b of document.querySelectorAll('nav button')) b.onclick = () => { tab = b.dataset.tab; message = ''; draw(); };
async function start() { const next = await call('list'); show('workshop'); take(next); }
start().catch((e) => { if ($('sign-in').hidden) { show('sign-in'); $('sign-in-trouble').textContent = e.message; } });
