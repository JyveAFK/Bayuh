// Run with `npm test` in the server folder. Nothing here uses the internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ACTIONS, ARRANGEMENTS, CARRIED, PEOPLE, THINGS } from '../../web/js/kit.js';
import { readPack, usePacks } from '../../web/js/pack.js';
import { Unreadable, fetchArticle, isPublic, readArticle, sentencesOf } from '../src/article.mjs';
import { gapsIn } from '../src/gaps.mjs';
import { makeDesk, makeManager } from '../src/manage.mjs';
import { placesIn } from '../src/places.mjs';
import { runReader } from '../src/read.mjs';
import { mustHold } from '../src/rules.mjs';
import { colours, compose, decompose } from '../src/scene.mjs';
import { captionDraft, skim } from '../src/skim.mjs';
import { Store } from '../src/store.mjs';
import { parseDay } from '../src/wikipedia.mjs';

const file = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const page = (date) => file(`fixtures/${date}.txt`);
const example = async () => JSON.parse(await file('../../design/packs/example-pack.json'));
const NOW = Date.parse('2026-12-24T09:00:00Z');
async function emptyStore() {
  const dir = await mkdtemp(join(tmpdir(), 'tapestry-')), seed = join(dir, 'seed.json');
  await writeFile(seed, '[]');
  return new Store(join(dir, 'data')).open(seed);
}
const days = async () => new Map([['2026-12-22', await page('2026-12-22')], ['2026-12-23', await page('2026-12-23')]]);
const quiet = { log() {}, now: NOW };

test('the reader lists stories and publishes none', async () => {
  const store = await emptyStore(), pages = await days();
  let asked;
  await runReader({ ...quiet, store, getDays: async (d) => { asked = d; return pages; } });
  assert.deepEqual(asked, ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']);
  assert.equal(store.stories.length, 37);
  assert.ok(store.stories.every((s) => s.status === 'waiting'));
  const before = JSON.stringify(store.stories);
  await runReader({ ...quiet, store, getDays: async () => pages });
  assert.equal(JSON.stringify(store.stories), before, 'a second look changes nothing');
});

test('a story taken off the page goes, a corrected one is updated, and an old one expires', async () => {
  const store = await emptyStore(), line = (n, text) => `*${text} [https://apnews.com/${n} (AP)]\n`;
  const look = (text, now = NOW) => runReader({ store, now, log() {}, getDays: async () => new Map([['2026-12-23', text]]) });
  await look(line(1, 'One.') + line(2, 'Two.'));
  await look(line(1, 'One, put right.'));
  assert.deepEqual(store.stories.map((s) => [s.status, s.text]), [['waiting', 'One, put right.'], ['lapsed', undefined]]);
  await look('');
  assert.equal(store.stories[0].status, 'waiting', 'an empty page removes nothing');
  await runReader({ store, now: NOW + 20 * 86_400_000, log() {}, getDays: async () => new Map() });
  assert.equal(store.stories[0].status, 'lapsed');
});

test('every real story gets a scene that can be sewn, and grim ones are always sober', async () => {
  for (const [date, text] of await days()) {
    for (const item of parseDay(text, date)) {
      const { draft, notes } = skim(item);
      compose(draft);
      assert.ok(!notes.some((n) => n.includes('could not be stitched')), item.text);
      if (/conflict|attack|disaster/i.test(item.category)) assert.equal(draft.layout, 'disaster-and-mourners', item.text);
    }
  }
});

test('keywords bring up the right scene', () => {
  const of = (text, category = 'Politics') => { const { kind, draft } = skim({ id: 'x', category, text }); return [kind, draft.layout, ...draft.things.map((t) => t.name)]; };
  assert.deepEqual(of('SpaceX launches a rocket to orbit.', 'Science'), ['a rocket or spaceflight', 'crowd-and-object', 'rocket', 'watchtower']);
  assert.deepEqual(of('Voters in Ghana go to the polls to elect a president.'), ['an election or vote', 'crowd-and-object', 'urn']);
  assert.deepEqual(of('A storm surge brings a hurricane to Cuba.'), ['a storm', 'disaster-and-mourners', 'flood']);
  assert.deepEqual(of('Canada defeats Sweden in the ice hockey final.', 'Sports').slice(0, 2), ['a sporting contest', 'two-sides']);
  assert.equal(of('Something quite unlike the rest occurs.')[0], 'news being read out');
});

test('captions are cut to fit and numbers are made fit to stitch', () => {
  assert.equal(captionDraft('The bank lends US$59.6 million to Chad.').says, 'Here the bank lends over fifty nine million dollars to Chad.');
  assert.equal(captionDraft('Some 12,345 people march (peacefully) in Rome.').says, 'Here some over twelve thousand people march in Rome.');
  const long = captionDraft('Scientists in the United States announce that they have found a new kind of very small frog living high in the trees of a remote forest after a search of ten years.');
  assert.ok(long.cut && long.says.length <= 100);
});

test('countries are known by their names and peoples, but not from money or parts of words', () => {
  assert.deepEqual(placesIn("Kenya's president meets a U.S. senator and the South Korean minister").map((p) => p.code), ['KE', 'US', 'KR']);
  assert.deepEqual(placesIn('US$5 million for Nigeriana and Omand'), []);
});

test('an article is read without its menus, and a hostile page is not slow', () => {
  const words = 'The council voted on Monday to repair the old bridge, said J. Smith of the U.S. embassy.';
  const a = readArticle(`<title>Bridge vote | Example News</title><nav><p>${'menu '.repeat(20)}</p></nav><script>"<p>${words} no</p>"</script><article><p>${words} It will cost &pound;5 &amp; more.</p></article>`);
  assert.equal(a.title, 'Bridge vote');
  assert.deepEqual(a.sentences, [words, 'It will cost £5 & more.']);
  assert.equal(a.partial, true);
  assert.equal(sentencesOf('Mr. Lee paid 4.5 dollars. He left.').length, 2);
  const begun = Date.now();
  for (const bad of ['<p', '<p>', '<script>', '<!--', '<meta name="', '&#', '<title>']) readArticle(bad.repeat(400_000));
  assert.ok(Date.now() - begun < 8000);
});

test('an article link can never lead into a private network', async () => {
  for (const a of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '172.20.0.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fe80::1', 'fd00::1', '::ffff:192.168.0.1', '64:ff9b::a00:1', '2002:a00:1::']) assert.equal(isPublic(a), false, a);
  for (const a of ['93.184.216.34', '2606:2800:220:1::1']) assert.equal(isPublic(a), true, a);
  const get = async () => ({ code: 302, headers: { location: 'https://192.168.0.1/admin' }, body: Buffer.from('') });
  await assert.rejects(fetchArticle('https://news.example/x', { get }), /private/);
  for (const bad of ['http://news.example/', 'https://news.example:8443/', 'https://[::1]/', 'https://localhost/', 'file:///etc/passwd']) await assert.rejects(fetchArticle(bad), Unreadable, bad);
  await assert.rejects(fetchArticle('https://news.example/x', { get: async () => ({ code: 403, headers: {}, body: Buffer.from('') }) }), /does not let/);
});

test('a finished scene can be taken apart and put together again unchanged', async () => {
  for (const s of JSON.parse(await file('../seed/stories.json')).filter((x) => x.scene)) assert.deepEqual(compose(decompose(s)), { says: s.says, scene: s.scene }, s.id);
  assert.deepEqual(colours('Here 42 win, at last.', 'HERE *XLII WIN : AT LAST').map((w) => w.colour), ['', 'red', '', '', '']);
});

test('a pack is only data: anything unexpected in it is refused', async () => {
  const good = await example();
  assert.equal(readPack(good).name, good.name);
  const change = (fn) => { const p = structuredClone(good); fn(p); return p; };
  for (const [why, fn] of [
    [/unknown/, (p) => { p.script = 'alert(1)'; }], [/version/, (p) => { p.version = 2; }], [/built-in/, (p) => { p.things.castle = p.things.submarine; }], [/usable name/, (p) => { p.things.constructor = p.things.submarine; }],
    [/number from/, (p) => { p.things.submarine.drawing[0].line[0][0] = 9999; }], [/wool colours/, (p) => { p.things.submarine.drawing[1].fill = 'url(x)'; }], [/plain words/, (p) => { p.things.submarine.means = '<img src=x>'; }],
    [/keyword/, (p) => { p.things.submarine.keywords = ['(a+)+$']; }], [/unknown head/, (p) => { p.people.astronaut.look.head = 'halo'; }], [/1 to 150/, (p) => { p.things.submarine.drawing = []; }], [/should be a group/, (p) => { p.things = []; }],
  ]) assert.throws(() => readPack(change(fn)), why);
  for (const bad of [null, [], 'x', 5, {}]) assert.throws(() => readPack(bad));
  assert.throws(() => readPack(JSON.parse(JSON.stringify(good).replace('"submarine":', '"__proto__":'))));
});

test('a pack fills a gap, and its keywords bring its drawings up', async () => {
  const text = 'A submarine is found near Norway.', item = { id: 'y', category: 'Science', text };
  assert.deepEqual(gapsIn(text).map((g) => [g.need, g.use]), [['submarine', 'ship']]);
  usePacks([readPack(await example())]);
  try {
    assert.deepEqual(gapsIn(text), []);
    const { draft } = skim(item);
    assert.equal(draft.things[0].name, 'submarine'); compose(draft);
    assert.ok(skim({ ...item, text: 'Astronauts reach orbit.' }).draft.people.some((e) => e.who === 'astronaut'));
    assert.notEqual(skim({ ...item, text: 'A submarine sinks and all aboard die.', category: 'Disasters and accidents' }).draft.things[0].name, 'submarine', 'only a sober drawing is used for a disaster');
  } finally { usePacks([]); }
  assert.ok(!('submarine' in THINGS) && !('astronaut' in PEOPLE) && !('microphone' in CARRIED));
});

test('every nearest thing is one that can be drawn', async () => {
  const source = await file('../src/gaps.mjs');
  for (const [, need, use, kind] of source.matchAll(/\['([a-z ]+)', \/.*?\/i, '(\w+)'(?:, '(people)')?\]/g)) assert.ok((kind ? PEOPLE : THINGS)[use], `${need}: ${use}`);
});

test('changing the layout always leaves a scene that can be sewn', async () => {
  const source = (await file('../../web/manage/refit.js')).replace("'/js/kit.js'", `'${new URL('../../web/js/kit.js', import.meta.url)}'`);
  const { refit } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
  for (const from of Object.keys(ARRANGEMENTS)) for (const to of Object.keys(ARRANGEMENTS)) {
    const start = refit({ says: 'Here is a trial.', red: [], teal: [], sky: 'none', border: ['bird'], people: Object.keys(ACTIONS).slice(0, 5).map((doing) => ({ who: 'man2', doing, carrying: null })), things: [{ name: 'bell' }, { name: 'cart' }] }, from);
    compose(refit(start, to));
  }
});

test('two programs can change the stories without undoing each other', async () => {
  const one = await emptyStore(), two = await new Store(one.data).open();
  await Promise.all(Array.from({ length: 12 }, (_, i) => (i % 2 ? one : two).add({ id: `s${i}`, date: '2026-12-24', status: 'waiting' })));
  assert.equal((await one.refresh()).length, 12);
  await assert.rejects(one.change((s) => { s.length = 0; throw new Error('stop'); }), /stop/);
  assert.equal((await two.refresh()).length, 12, 'a change that fails saves nothing');
});

const PASSWORD = 'a long enough password';
async function workshop(t) {
  const store = await emptyStore(), pages = await days();
  const look = () => runReader({ ...quiet, store, getDays: async () => pages });
  await look();
  const desk = makeDesk({ store, look, article: async () => { throw new Unreadable('No entry.'); } });
  const server = makeManager({ web: new URL('../../web', import.meta.url).pathname, password: PASSWORD, desk, wait: 20 });
  const at = await new Promise((done) => { server.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${server.address().port}`)); });
  t.after(() => { usePacks([]); server.close(); server.closeAllConnections(); });
  let cookie = '';
  const call = async (name, body = {}, headers = {}) => {
    const reply = await fetch(`${at}/api/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie, ...headers }, body: JSON.stringify(body) });
    return { code: reply.status, set: reply.headers.get('set-cookie'), ...(await reply.json()) };
  };
  const signIn = async () => { const r = await call('sign-in', { password: PASSWORD }); cookie = r.set.split(';')[0]; return r; };
  return { store, at, call, signIn, publicText: async () => (await Promise.all(['index', 'packs', '0'].map((f) => readFile(join(store.publicDir, `${f}.json`), 'utf8').catch(() => '')))).join('\n') };
}

test('the management screen answers nobody who has not signed in', async (t) => {
  const { at, call, signIn } = await workshop(t);
  for (const name of ['list', 'look', 'open', 'save', 'remove', 'addPack', 'sign-out', 'nonsense']) assert.equal((await call(name)).code, 401, name);
  assert.equal((await call('sign-in', { password: 'wrong' })).code, 403);
  assert.equal((await call('list', {}, { cookie: `tapestry=${'A'.repeat(43)}` })).code, 401);
  const { set } = await signIn();
  assert.match(set, /HttpOnly; SameSite=Strict/);
  assert.equal((await call('list')).code, 200);
  assert.equal((await call('list', {}, { origin: 'https://evil.example' })).code, 403, 'another web page cannot press the buttons');
  assert.equal((await call('list', {}, { 'Content-Type': 'text/plain' })).code, 415);
  assert.equal((await call('constructor')).code, 404);
  assert.equal((await fetch(`${at}/api/list`)).status, 405);
  for (const bad of ['/stories.json', '/js/..%2fmanage%2findex.html', '/manage/index.html', '/tapestry/index.json']) assert.equal((await fetch(at + bad)).status, 404, bad);
  await call('sign-out');
  assert.equal((await call('list')).code, 401);
  assert.throws(() => makeManager({ web: '', password: 'short', desk: {} }), /at least/);
});

test('a story goes from the list to the tapestry, is changed, removed and put back', async (t) => {
  const { store, call, signIn, publicText } = await workshop(t);
  await signIn();
  const { stories } = await call('list'), kenya = stories.find((s) => s.text.includes('Ebola-free')), { id } = kenya;
  assert.equal(kenya.flag, null);
  const { draft, skim: found } = await call('open', { id });
  assert.equal(found.trouble, 'No entry.');
  const url = kenya.links[0].url, save = (more) => call('save', { id, draft, url, region: 'KE', satire: false, ...more });
  assert.equal((await save({ url: 'https://evil.example/' })).code, 422, 'only the story\'s own links can be used');
  assert.equal((await save({ draft: { ...draft, says: 'No.' } })).code, 422);
  assert.ok(!(await publicText()).includes('Kenya'));
  assert.equal((await save()).status, 'live');
  assert.match(await publicText(), /Kenya/);
  assert.equal((await save({ satire: true, draft: { ...draft, says: 'Here Kenya is well again.' } })).code, 200);
  assert.match(await publicText(), /Kenya is well again.*"satire":true/s);
  assert.doesNotMatch(await publicText(), /category|"text"|links|reason|approved/, 'nothing private is written for the public');
  assert.equal((await call('open', { id })).draft.says, 'Here Kenya is well again.');
  await call('remove', { id });
  assert.ok(!(await publicText()).includes('Kenya'));
  assert.equal((await call('remove', { id })).code, 409);
  assert.equal((await call('restore', { id })).status, 'live');
  const other = stories.find((s) => s.flag);
  await call('skip', { id: other.id });
  assert.equal(store.find(other.id).status, 'dropped');
  assert.equal((await call('restore', { id: other.id })).status, 'waiting');
});

test('satire about a flagged story is asked for twice', async (t) => {
  const { call, signIn } = await workshop(t);
  await signIn();
  const s = (await call('list')).stories.find((x) => x.text.includes('Tito Sotto')), { draft } = await call('open', { id: s.id });
  assert.ok(mustHold(s));
  const save = (sure) => call('save', { id: s.id, draft, url: s.links[0].url, region: 'PH', satire: true, sure });
  assert.equal((await save()).code, 428);
  assert.equal((await save(true)).status, 'live');
});

test('a pack can be added and used, and stays while a panel needs it', async (t) => {
  const { store, call, signIn, publicText } = await workshop(t), pack = await example();
  await signIn();
  assert.equal((await call('addPack', { pack: { ...pack, extra: 1 } })).code, 422);
  assert.equal((await call('addPack', { pack })).packs.length, 1);
  assert.match(await publicText(), /submarine/);
  const s = (await call('list')).stories.find((x) => x.text.includes('Ebola-free')), { draft } = await call('open', { id: s.id });
  draft.things = [{ part: 'object', name: 'submarine' }];
  assert.equal((await call('save', { id: s.id, draft, url: s.links[0].url, region: 'KE' })).code, 200);
  const refused = await call('removePack', { name: pack.name });
  assert.equal(refused.code, 422); assert.match(refused.error, /uses those drawings/);
  assert.equal((await call('list')).packs.length, 1, 'a refusal changes nothing');
  await call('remove', { id: s.id });
  assert.equal((await call('removePack', { name: pack.name })).code, 200);
  assert.equal((await call('restore', { id: s.id })).code, 422, 'a panel whose drawing has gone cannot come back');
  assert.equal((await new Store(store.data).open()).stories.length, store.stories.length);
});
