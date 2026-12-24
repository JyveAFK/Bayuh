// Run with `npm test` in the server folder. Nothing here uses the internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { makeAsk } from '../src/claude.mjs';
import { finishedDays, runDaily } from '../src/daily.mjs';
import { outletFor } from '../src/outlets.mjs';
import { mustHold } from '../src/rules.mjs';
import { captionFor, compose, roman } from '../src/scene.mjs';
import { makeServer } from '../src/serve.mjs';
import { Store } from '../src/store.mjs';
import { fetchDays, parseDay, titleFor } from '../src/wikipedia.mjs';
import { CHECKED, Unusable, makeWriter } from '../src/writer.mjs';

const page = (date) => readFile(new URL(`fixtures/${date}.txt`, import.meta.url), 'utf8');
const folder = () => mkdtemp(join(tmpdir(), 'tapestry-'));
const draft = {
  says: 'Here Vancouver wins the cup: one goal to none.', red: ['cup'], teal: ['Vancouver'], layout: 'two-sides', sky: 'none', border: ['ball'],
  people: [{ part: 'left', who: 'bluePlayer', doing: 'lift', carrying: 'cup' }, { part: 'right', who: 'redPlayer', doing: 'slump', carrying: null }],
  things: [{ part: 'between', name: 'ball' }],
};
async function emptyStore() {
  const dir = await folder(), seed = join(dir, 'seed.json');
  await writeFile(seed, '[]');
  return new Store(join(dir, 'data')).open(seed);
}

test('a real page is read into stories with a category, words and links', async () => {
  const items = parseDay(await page('2026-12-23'), '2026-12-23');
  assert.equal(items.length, 17);
  assert.equal(new Set(items.map((i) => i.id)).size, 17);
  const kenya = items.find((i) => i.text.includes('Ebola-free'));
  assert.equal(kenya.text, "Kenya's Ministry of Health declares the country Ebola-free after forty-two days of no new infections.");
  assert.equal(kenya.category, 'Health and environment');
  assert.deepEqual(kenya.topics, ['2026 Ebola epidemic']);
  assert.equal(kenya.links.length, 2);
  assert.ok(items.every((i) => !/[[\]{}]|''|https?:/.test(i.text)));
  assert.ok(items.some((i) => i.links[0].startsWith('https://yle.fi/') && !i.links[0].includes('utm_')));
});

test('several days are asked for at once, and a refusal is an error', async () => {
  let asked;
  const fetcher = async (url, options) => { asked = { url: new URL(url), options }; return Response.json({ query: { pages: [{ title: titleFor('2026-12-23'), revisions: [{ slots: { main: { content: 'words' } } }] }, { title: titleFor('2026-12-22'), missing: true }] } }); };
  assert.deepEqual([...await fetchDays(['2026-12-22', '2026-12-23'], { fetcher, contact: 'me' })], [['2026-12-23', 'words']]);
  assert.equal(asked.url.searchParams.get('titles').split('|').length, 2);
  assert.match(asked.options.headers['User-Agent'], /\(me\)$/);
  await assert.rejects(fetchDays(['2026-12-22'], { fetcher: async () => new Response('', { status: 429 }) }), /429/);
});

test('grim stories always wait for a person', async () => {
  const items = parseDay(await page('2026-12-22'), '2026-12-22');
  const free = items.filter((i) => !mustHold(i)).map((i) => i.text);
  assert.ok(free.length < items.length / 2);
  assert.ok(free.some((t) => t.includes('Starship')) && free.some((t) => t.includes('Las Vegas')));
  for (const text of ['Two people die.', 'A child is found.', 'He is accused of fraud.', 'A flood reaches the town.']) assert.ok(mustHold({ category: 'Sports', text }), text);
  assert.ok(mustHold({ category: 'Disasters and accidents', text: 'All is well.' }));
});

test('outlets are known by their address, not by their label', () => {
  assert.equal(outletFor('https://www.bbc.com/news/1'), 'BBC News');
  for (const bad of ['http://www.bbc.com/x', 'https://bbc.com.evil.example/x', 'https://notbbc.com/x', 'javascript:alert(1)', 'nonsense']) assert.equal(outletFor(bad), null, bad);
});

test('captions are stitched in capitals with Roman numerals', () => {
  assert.equal(roman(1994), 'MCMXCIV');
  assert.equal(captionFor('Here São Tomé wins, after 42 days.', ['wins'], ['São Tomé']), 'HERE ~SAO ~TOME *WINS : AFTER XLII DAYS');
  assert.throws(() => captionFor('Here 5000 march.'), /5000/);
  assert.throws(() => captionFor('Here $ fell.'), /no stitched letter/);
});

test('a scene that cannot be sewn is refused with a reason', () => {
  assert.equal(compose(draft).scene.left[0].with, 'cup');
  for (const [change, reason] of [
    [{ says: 'Vancouver wins.' }, /begin with/], [{ says: `Here ${'on '.repeat(60)}` }, /letters/], [{ layout: 'handover' }, /no part/],
    [{ people: draft.people.slice(0, 1) }, /“right” holds/], [{ things: [{ part: 'between', name: 'toString' }] }, /no thing/], [{ border: [] }, /border/],
  ]) assert.throws(() => compose({ ...draft, ...change }), reason);
});

test('the writer is told what was wrong and tries again, then gives up', async () => {
  const prompts = [];
  const flaky = makeWriter(async ({ prompt }) => { prompts.push(prompt); return prompts.length === 1 ? { ...draft, layout: 'handover' } : draft; });
  assert.equal((await flaky.write({ category: 'Sports', text: 'x' })).says, draft.says);
  assert.match(prompts[1], /could not be sewn.*no part/);
  await assert.rejects(makeWriter(async () => ({ ...draft, border: [] })).write({ category: '', text: '' }), Unusable);
});

test('a story the AI skips or answers twice is held', async () => {
  const one = { n: 1, verdict: 'safe', reason: '', repeats: null, interest: 5, region: 'CA' };
  const said = await makeWriter(async () => ({ stories: [one, one] })).sort([{ topics: [] }, { topics: [] }], []);
  assert.deepEqual(said.map((s) => s.verdict), ['hold', 'hold']);
});

test('the daily loop publishes only what every check allows, once', async () => {
  const store = await emptyStore(), now = Date.parse('2026-12-24T06:00:00Z');
  assert.deepEqual(finishedDays(now), ['2026-12-21', '2026-12-22', '2026-12-23']);
  const pages = new Map([['2026-12-22', await page('2026-12-22')], ['2026-12-23', await page('2026-12-23')]]);
  const shown = [];
  let broken = true;
  const writer = {
    sort: async (items) => { shown.push(...items); return items.map((i, k) => ({ verdict: /IMF|Monetary/.test(i.text) ? 'drop' : 'safe', reason: 'r', repeats: null, interest: k % 10, region: k ? 'KE' : 'nowhere' })); },
    write: async (item) => { if (broken) throw new Error('network down'); if (item.text.includes('Las Vegas')) throw new Unusable('no'); return compose(draft); },
    check: async (item) => ({ accurate: !item.text.includes('Australian'), harmless: true, problem: 'p' }),
  };
  const run = () => runDaily({ store, writer, getDays: async () => pages, perDay: 2, now, log() {} });
  await assert.rejects(run(), /network down/);
  assert.ok(!store.stories.some((s) => s.status === 'live'));
  broken = false;
  await run();
  const by = (status) => store.stories.filter((s) => s.status === status);
  assert.equal(store.stories.length, 37);
  assert.ok(shown.every((i) => !mustHold(i)), 'the AI is never asked about a story that must be held');
  assert.equal(by('live').filter((s) => s.date === '2026-12-22').length, 2);
  assert.equal(by('live').filter((s) => s.date === '2026-12-23').length, 2);
  assert.ok(by('live').every((s) => !mustHold(s) && outletFor(s.url) === s.source && /^([A-Z]{2}|World)$/.test(s.region)));
  assert.ok(by('dropped').some((s) => s.text.includes('Monetary Fund')));
  assert.ok(by('held').some((s) => s.reason === 'The day already has 2 panels.'));
  const before = JSON.stringify(store.stories);
  await run();
  assert.equal(JSON.stringify(store.stories), before, 'a second look adds nothing');

  const index = JSON.parse(await readFile(join(store.publicDir, 'index.json'), 'utf8')), files = await readFile(join(store.publicDir, '0.json'), 'utf8');
  assert.deepEqual(index, { files: 1, panels: 4 });
  assert.deepEqual(JSON.parse(files).map((p) => p.date), ['2026-12-22', '2026-12-22', '2026-12-23', '2026-12-23']);
  assert.ok(!/reason|"text"|status|links/.test(files), 'nothing private is written for the public');
});

test('a damaged story file is never replaced by a new tapestry', async () => {
  const store = await emptyStore();
  await writeFile(store.file, '{broken');
  await assert.rejects(new Store(store.data).open(join(store.data, 'none')));
  assert.equal(await readFile(store.file, 'utf8'), '{broken');
});

test('the first week opens as a tapestry of fifteen panels', async () => {
  const store = await new Store(join(await folder(), 'data')).open(new URL('../seed/stories.json', import.meta.url));
  const live = store.stories.filter((s) => s.status === 'live');
  assert.equal(live.length, 15);
  assert.ok(live.every((s) => outletFor(s.url) === s.source));
});

const listen = (server) => new Promise((done) => { server.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${server.address().port}`)); });

test('the web server gives out the page and the panels, and nothing else', async (t) => {
  const store = await emptyStore(), server = makeServer({ web: new URL('../../web', import.meta.url).pathname, tapestry: store.publicDir });
  const at = await listen(server); t.after(() => { server.close(); server.closeAllConnections(); });
  const first = await fetch(at);
  assert.equal(first.status, 200); assert.match(await first.text(), /Bayuh Tapinstry/); assert.equal(first.headers.get('x-robots-tag'), 'noindex');
  assert.equal((await fetch(at, { headers: { 'If-None-Match': first.headers.get('etag') } })).status, 304);
  for (const good of ['/style.css', '/js/main.js', '/tapestry/index.json']) assert.equal((await fetch(at + good)).status, 200, good);
  for (const bad of ['/js/', '/js/..%2f..%2fserver%2fsrc%2fconfig.mjs', '/tapestry/..%2fstories.json', '/stories.json', '/js/%00.js', '/%', '/package.json', '/test/layout.test.mjs']) assert.equal((await fetch(at + bad)).status, 404, bad);
  assert.equal((await fetch(at, { method: 'POST' })).status, 405);
});

test('Claude is asked properly, and an answer that cannot be used is told apart from a failure', async (t) => {
  let sent, answer;
  const api = createServer(async (ask, reply) => {
    let body = ''; for await (const part of ask) body += part;
    sent = { body: JSON.parse(body), beta: ask.headers['anthropic-beta'] };
    reply.writeHead(answer.code ?? 200, { 'Content-Type': 'application/json' });
    reply.end(JSON.stringify(answer.code ? { type: 'error', error: { type: 'api_error', message: 'down' } }
      : { id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-6', stop_reason: answer.stop ?? 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: answer.text ? [{ type: 'text', text: answer.text }] : [] }));
  });
  const at = await listen(api); t.after(() => { api.close(); api.closeAllConnections(); });
  const ask = makeAsk({ model: 'claude-sonnet-5-6', client: new Anthropic({ apiKey: 'test', baseURL: at, maxRetries: 0 }) });
  const go = () => ask({ system: 'S', prompt: 'P', schema: CHECKED, effort: 'medium' });
  answer = { text: '{"accurate":true,"harmless":true,"problem":""}' };
  assert.deepEqual(await go(), { accurate: true, harmless: true, problem: '' });
  assert.equal(sent.body.model, 'claude-sonnet-5-6'); assert.equal(sent.body.fallbacks, 'default'); assert.match(sent.beta, /server-side-fallback-2026-07-01/);
  assert.equal(sent.body.output_config.format.type, 'json_schema'); assert.equal(sent.body.output_config.effort, 'medium');
  for (const bad of [{ stop: 'refusal' }, { stop: 'schema_enforcement_failed', text: '{"accurate":' }, { stop: 'max_tokens', text: '{"accurate":tr' }, { text: '{"accurate":"maybe"}' }]) { answer = bad; await assert.rejects(go(), Unusable, JSON.stringify(bad)); }
  answer = { code: 500 };
  await assert.rejects(go(), (e) => !(e instanceof Unusable));
});
