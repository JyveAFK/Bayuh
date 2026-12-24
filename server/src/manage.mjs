// The management screen's own small server. It listens on its own port, apart from the public page,
// and answers nobody who has not signed in with the password.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { packed, readPack } from '../../web/js/pack.js';
import { Unreadable, fetchArticle } from './article.mjs';
import { gapsIn } from './gaps.mjs';
import { outletFor } from './outlets.mjs';
import { COUNTRIES } from './places.mjs';
import { mustHold } from './rules.mjs';
import { colours, compose, decompose } from './scene.mjs';
import { HEADERS, fileFor, sendFile, sendText } from './serve.mjs';
import { skim } from './skim.mjs';

export const SHORTEST_PASSWORD = 12;
const SIGNED_IN = 14 * 86_400_000, LARGEST = 1_000_000;

/** Something the person can put right. The message is shown to them. */
class Refused extends Error { constructor(message, code = 422) { super(message); this.code = code; } }

const hash = (s) => createHash('sha256').update(s).digest();
const named = (url) => outletFor(url) ?? new URL(url).hostname.replace(/^www\./, '');
const isLink = (url) => { try { return /^https?:$/.test(new URL(url).protocol); } catch { return false; } };
const linksOf = (s) => [...new Set([...(s.url ? [s.url] : []), ...(s.links ?? [])])].filter(isLink);

/** What the screen is told about a story. */
function card(s) {
  const text = s.text ?? '';
  return {
    id: s.id, date: s.date, status: s.status, category: s.category ?? '', topics: s.topics ?? [], text, says: s.says ?? null, satire: Boolean(s.satire), region: s.region ?? 'World',
    flag: text ? mustHold({ category: s.category ?? '', text }) : null, reason: s.reason ?? null, gaps: text ? gapsIn(text) : [],
    url: s.url ?? null, links: linksOf(s).map((url) => ({ url, name: named(url), known: Boolean(outletFor(url)) })),
    drawn: Boolean(s.drawn), scene: s.scene ?? null, picture: s.drawn ?? null,
  };
}

/** A new or replaced pack must fit on the cloth, and must not take away what live panels use. */
export function checkFit(pack, stories) {
  const at = { says: 'Here is a trial.', red: [], teal: [], layout: 'crowd-and-object', sky: 'none', border: ['bird'] };
  const trial = (name, people, thing = 'ball') => {
    try { compose({ ...at, people: people.map((e) => ({ part: 'crowd', who: 'man1', doing: 'watch', carrying: null, ...e })), things: [{ part: 'object', name: thing }] }); } catch (e) { throw new Refused(`“${name}” cannot be sewn. ${e.message}`); }
  };
  for (const [kind, name] of packed().filter(([k, n]) => pack[k]?.[n])) {
    if (kind === 'things') trial(name, [{}], name);
    else if (kind === 'people') trial(name, ['watch', 'cheer', 'kneel'].map((doing) => ({ who: name, doing })));
    else trial(name, ['holdUp', 'offer', 'guard'].map((doing) => ({ doing, carrying: name })));
  }
  stillWhole(stories);
}
function stillWhole(stories) {
  for (const s of stories) {
    if (s.status !== 'live' || !s.scene) continue;
    try { compose(decompose(s)); } catch { throw new Refused(`A panel on the tapestry uses those drawings: “${s.says}” Change or remove that panel first.`); }
  }
}

/** Everything the screen can ask for, once signed in. Each takes what was sent and returns an answer. */
export function makeDesk({ store, look, article = fetchArticle, last = {} }) {
  const read = new Map(); // articles already skimmed, so that opening a story twice asks its site once
  const must = (id) => store.find(id) ?? (() => { throw new Refused('That story is no longer on the list.', 404); })();
  const settle = (id, from, status) => store.change(() => {
    const s = must(id);
    if (!from.includes(s.status)) throw new Refused('That story has changed since. Reload the list.', 409);
    Object.assign(s, { status, changed: new Date().toISOString() });
    return card(s);
  });
  const list = async () => {
    const stories = await store.refresh();
    return { stories: stories.filter((s) => s.text || s.scene || s.drawn).map(card), packs: store.packs, countries: COUNTRIES, last };
  };
  async function readArticle(s) {
    const link = linksOf(s).find((u) => outletFor(u)) ?? linksOf(s)[0];
    if (!link) return { found: null, trouble: 'The story has no link to read.' };
    if (!read.has(link)) {
      try { read.set(link, { found: await article(link), trouble: null }); } catch (e) {
        if (!(e instanceof Unreadable)) throw e;
        return { found: null, trouble: e.message };
      }
      if (read.size > 60) read.delete(read.keys().next().value);
    }
    return read.get(link);
  }
  return {
    list,
    async look() { await look(); return list(); },
    /** Opens a story for work: its own scene if it has one, or a fresh suggestion from a skim. */
    async open({ id, fresh }) {
      await store.refresh();
      const s = must(id);
      if (s.drawn) throw new Refused('That scene was drawn by hand, so it can only be removed.');
      if (s.scene && !fresh) return { story: card(s), skim: null, draft: decompose(s) };
      const { found, trouble } = await readArticle(s);
      const item = { id: s.id, category: s.category ?? '', text: s.text || s.says.replace(/^Here /, '') };
      const { draft, ...rest } = skim(item, found);
      return { story: card(s), draft, skim: { ...rest, trouble: trouble ?? (found.partial ? 'Only part of the article could be read.' : null), title: found?.title ?? null } };
    },
    async compose({ draft }) {
      const { says, scene } = sewn(draft);
      return { says, scene, words: colours(says, scene.caption) };
    },
    async save({ id, draft, url, region, satire, sure }) {
      return store.change(() => {
        const s = must(id);
        if (!linksOf(s).includes(url)) throw new Refused('Choose which news article the panel opens.');
        if (region !== 'World' && !Object.hasOwn(COUNTRIES, region)) throw new Refused('Choose a country from the list.');
        const made = sewn(draft), flag = s.text ? mustHold({ category: s.category ?? '', text: s.text }) : null;
        if (satire && draft.layout === 'disaster-and-mourners') throw new Refused('The disaster layout is only for sober scenes. Choose another layout, or turn satire off.');
        if (satire && flag && sure !== true) throw new Refused(`This story is flagged as grim. ${flag} Satire is meant for safe stories.`, 428);
        const now = new Date().toISOString();
        Object.assign(s, made, { status: 'live', url, source: named(url), region, language: s.language ?? 'en', satire: satire === true, approved: s.approved ?? now, changed: now });
        delete s.reason;
        return card(s);
      });
    },
    skip: ({ id }) => settle(id, ['waiting', 'held'], 'dropped'),
    remove: ({ id }) => settle(id, ['live'], 'removed'),
    async restore({ id }) {
      await store.refresh();
      if (must(id).status === 'dropped') return settle(id, ['dropped'], 'waiting');
      const s = must(id);
      if (s.scene) try { compose(decompose(s)); } catch (e) { throw new Refused(`This panel can no longer be sewn. ${e.message}`); }
      return settle(id, ['removed'], 'live');
    },
    async addPack({ pack }) {
      let clean;
      try { clean = readPack(pack); } catch (e) { throw new Refused(e.message); }
      await store.change((stories) => {
        const others = store.packs.filter((p) => p.name !== clean.name);
        for (const p of others) for (const kind of ['things', 'carried', 'people']) for (const name of Object.keys(clean[kind] ?? {})) if (p[kind]?.[name]) throw new Refused(`The pack “${p.name}” already has a drawing called “${name}”.`);
        store.setPacks([...others, clean]);
        checkFit(clean, stories);
      });
      return list();
    },
    async removePack({ name }) {
      await store.change((stories) => { store.setPacks(store.packs.filter((p) => p.name !== name)); stillWhole(stories); });
      return list();
    },
  };
}
function sewn(draft) {
  try { return compose(tidy(draft)); } catch (e) { throw new Refused(e.message); }
}
/** Keeps only the parts of a draft that are known, each of the right sort. */
function tidy(d) {
  const text = (v) => (typeof v === 'string' ? v.slice(0, 500) : ''), many = (v) => (Array.isArray(v) ? v.slice(0, 40) : []);
  return {
    says: text(d?.says).trim(), red: many(d?.red).map(text), teal: many(d?.teal).map(text), layout: text(d?.layout), sky: text(d?.sky), border: many(d?.border).map(text).slice(0, 8),
    people: many(d?.people).map((e) => ({ part: text(e?.part), who: text(e?.who), doing: text(e?.doing), carrying: text(e?.carrying) || null })),
    things: many(d?.things).map((e) => ({ part: text(e?.part), name: text(e?.name) })),
  };
}

async function bodyOf(ask) {
  if (!/^application\/json\b/.test(ask.headers['content-type'] ?? '')) throw new Refused('Not understood', 415);
  const parts = [];
  let size = 0;
  for await (const part of ask) { size += part.length; if (size > LARGEST) throw new Refused('That is too large.', 413); parts.push(part); }
  let body;
  try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw new Refused('Not understood', 400); }
  if (!body || typeof body !== 'object') throw new Refused('Not understood', 400);
  return body;
}

export function makeManager({ web, password, desk, log = () => {}, wait = 1000 }) {
  if (password.length < SHORTEST_PASSWORD) throw new Error(`TAPESTRY_PASSWORD must have at least ${SHORTEST_PASSWORD} letters.`);
  const sessions = new Map(), right = hash(password);
  let checking = false;
  const PAGE = { '/': 'index.html', '/manage.css': 'manage.css', '/manage.js': 'manage.js', '/refit.js': 'refit.js' };
  const tokenOf = (ask) => /(?:^|;\s*)tapestry=([\w-]{43})(?:;|$)/.exec(ask.headers.cookie ?? '')?.[1];
  const signedIn = (ask) => {
    const key = tokenOf(ask) && hash(tokenOf(ask)).toString('hex'), until = sessions.get(key);
    if (until > Date.now()) return true;
    sessions.delete(key);
    return false;
  };
  const cookie = (ask, value, age) => `tapestry=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${ask.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;

  return createServer(async (ask, reply) => {
    const path = ask.url.split('?')[0];
    const answer = (code, body, more = {}) => { reply.writeHead(code, { ...HEADERS, 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', ...more }); reply.end(JSON.stringify(body)); };
    try {
      if (!path.startsWith('/api/')) {
        if (ask.method !== 'GET' && ask.method !== 'HEAD') return sendText(ask, reply, 405, 'Not allowed');
        const file = Object.hasOwn(PAGE, path) ? join(web, 'manage', PAGE[path]) : path.startsWith('/js/') ? fileFor(path, { web, tapestry: web }) : null;
        return await sendFile(ask, reply, file);
      }
      if (ask.method !== 'POST') return sendText(ask, reply, 405, 'Not allowed');
      // Another web page in the same browser must not be able to press these buttons.
      const { origin, host } = ask.headers;
      if (origin && (!URL.canParse(origin) || new URL(origin).host !== host)) throw new Refused('Not allowed', 403);
      const name = path.slice(5);
      if (name === 'sign-in') {
        const said = await bodyOf(ask);
        if (checking) throw new Refused('Try again in a moment.', 429);
        if (!timingSafeEqual(hash(String(said.password ?? '')), right)) {
          checking = true; // one wrong guess at a time, so that guessing is hopelessly slow
          try { await new Promise((done) => { setTimeout(done, wait); }); } finally { checking = false; }
          log('A wrong password was tried on the management screen.');
          throw new Refused('That is not the password.', 403);
        }
        const token = randomBytes(32).toString('base64url');
        for (const [key, until] of sessions) if (until < Date.now()) sessions.delete(key);
        sessions.set(hash(token).toString('hex'), Date.now() + SIGNED_IN);
        return answer(200, {}, { 'Set-Cookie': cookie(ask, token, SIGNED_IN / 1000) });
      }
      if (!signedIn(ask)) throw new Refused('Sign in first.', 401);
      if (name === 'sign-out') { sessions.delete(hash(tokenOf(ask)).toString('hex')); return answer(200, {}, { 'Set-Cookie': cookie(ask, '', 0) }); }
      if (!Object.hasOwn(desk, name)) throw new Refused('Not found', 404);
      return answer(200, await desk[name](await bodyOf(ask)));
    } catch (e) {
      if (!(e instanceof Refused)) log(`The management screen had trouble: ${e.stack}`);
      if (reply.headersSent) return reply.destroy();
      return answer(e instanceof Refused ? e.code : 500, { error: e instanceof Refused ? e.message : 'Something went wrong. The server\'s log says what.' });
    }
  });
}
