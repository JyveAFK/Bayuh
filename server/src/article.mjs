// Fetches one news article that a person has picked, and pulls the plain words out of it.
// The words are only used to suggest a scene. They are never saved or published.
import { lookup } from 'node:dns';
import { request } from 'node:https';
import { BlockList, isIP } from 'node:net';
import { brotliDecompressSync, gunzipSync, inflateSync } from 'node:zlib';

const LARGEST = 4_000_000, PATIENCE = 15_000, HOPS = 5;

/** The page could not be read. The message is shown to the person, who then works from Wikipedia's summary. */
export class Unreadable extends Error {}

// The links come from a page that anyone can edit, so they must never lead into the home network this runs on.
const PRIVATE = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) PRIVATE.addSubnet(net, bits, 'ipv4');
const PUBLIC6 = new BlockList();
PUBLIC6.addSubnet('2000::', 3, 'ipv6');
for (const [net, bits] of [['2002::', 16], ['2001::', 32]]) PRIVATE.addSubnet(net, bits, 'ipv6'); // these can wrap a private address

export function isPublic(address) {
  if (isIP(address) === 4) return !PRIVATE.check(address, 'ipv4');
  return isIP(address) === 6 && PUBLIC6.check(address, 'ipv6') && !PRIVATE.check(address, 'ipv6');
}
function publicLookup(host, options, done) {
  lookup(host, { ...options, all: true }, (e, found) => {
    if (e) return done(e);
    if (!found.every((a) => isPublic(a.address))) return done(new Unreadable('The link leads to a private address, so it was not opened.'));
    return options.all ? done(null, found) : done(null, found[0].address, found[0].family);
  });
}

function getOnce(url, signal) {
  return new Promise((done, fail) => {
    const ask = request(url, {
      signal, lookup: publicLookup,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NewsTapestryBot/1.0)', Accept: 'text/html', 'Accept-Language': 'en', 'Accept-Encoding': 'gzip, deflate, br' },
    }, (reply) => {
      const parts = [];
      let size = 0;
      reply.on('data', (part) => { size += part.length; if (size > LARGEST) ask.destroy(new Unreadable('The page is too large to skim.')); else parts.push(part); });
      reply.on('end', () => done({ code: reply.statusCode, headers: reply.headers, body: Buffer.concat(parts) }));
      reply.on('error', fail);
    });
    ask.on('error', fail); ask.end();
  });
}

function decode({ headers, body }) {
  const unpack = { gzip: gunzipSync, br: brotliDecompressSync, deflate: inflateSync }[headers['content-encoding']];
  const bytes = unpack ? unpack(body, { maxOutputLength: LARGEST * 4 }) : body;
  const charset = /charset=["']?([\w-]+)/i.exec(headers['content-type'] ?? '')?.[1] ?? /<meta[^>]{0,200}charset=["']?([\w-]+)/i.exec(bytes.subarray(0, 2048).toString('latin1'))?.[1] ?? 'utf-8';
  try { return new TextDecoder(charset).decode(bytes); } catch { return bytes.toString('utf8'); }
}

export async function fetchArticle(link, { get = getOnce } = {}) {
  const signal = AbortSignal.timeout(PATIENCE);
  let url = link;
  try {
    for (let hop = 0; hop < HOPS; hop++) {
      const u = new URL(url), host = u.hostname.replace(/^\[|\]$/g, '');
      if (u.protocol !== 'https:' || u.port || u.username) throw new Unreadable('The link is not an ordinary secure web address.');
      if (isIP(host) && !isPublic(host)) throw new Unreadable('The link leads to a private address, so it was not opened.');
      const reply = await get(u, signal);
      if (reply.code >= 300 && reply.code < 400 && reply.headers.location) { url = new URL(reply.headers.location, u).href; continue; }
      if ([401, 402, 403, 429, 451].includes(reply.code)) throw new Unreadable('The site does not let programs read this article.');
      if (reply.code !== 200) throw new Unreadable(`The site answered with an error (${reply.code}).`);
      if (!/html/i.test(reply.headers['content-type'] ?? '')) throw new Unreadable('The link is not a web page.');
      const article = readArticle(decode(reply));
      if (!article.title && !article.sentences.length) throw new Unreadable('No article was found on the page.');
      if (/\brobot\b|captcha|access denied|just a moment|enable javascript|attention required|verify you are|subscribe to read/i.test(article.title)) throw new Unreadable('The site does not let programs read this article.');
      return article;
    }
    throw new Unreadable('The link kept leading somewhere else.');
  } catch (e) {
    if (e instanceof Unreadable) throw e;
    throw new Unreadable(signal.aborted ? 'The site took too long to answer.' : 'The site could not be reached.');
  }
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', eacute: 'é', pound: '£', euro: '€' };
const unescape = (s) => s.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w{2,8}));/gi, (all, dec, hex, name) => {
  if (name) return NAMED[name] ?? all;
  const n = dec ? Number(dec) : parseInt(hex, 16);
  return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : ' ';
});
const tidy = (s) => unescape(s).replace(/\s+/g, ' ').trim();

/** Splits text into sentences, without stopping at U.S., Mr. or 4.5. */
export function sentencesOf(text) {
  return text.replace(/\b(Mr|Mrs|Ms|Dr|St|Gen|Lt|Col|Sen|Rep|Gov|Prof|No|vs|Jan|Feb|Aug|Sept|Oct|Nov|Dec)\./g, '$1\u0001').replace(/(?<=\s)([A-Z])\.(?=\s[A-Z][a-z])/g, '$1\u0001').replace(/\b([A-Z])\.(?=\s?[A-Z]\b|[A-Z]\.|\s[a-z])/g, '$1\u0001')
    .split(/(?<=[.!?][”"’']?)\s+(?=[“"‘'A-Z0-9])/).map((s) => s.replaceAll('\u0001', '.').trim()).filter(Boolean);
}

const SKIPPED = new Set(['script', 'style', 'noscript', 'template', 'svg', 'textarea', 'iframe']); // nothing inside is prose
const ASIDE = new Set(['nav', 'footer', 'aside', 'form', 'figure', 'button', 'header']);
const BREAKS = new Set(['p', 'div', 'li', 'ul', 'ol', 'h1', 'h2', 'h3', 'h4', 'section', 'article', 'table', 'blockquote', 'main', 'body']);

/** Walks the page once, tag by tag, so that even a hostile page cannot make it slow. */
export function readArticle(html) {
  const meta = {}, data = [], paragraphs = [], tag = /<(\/?)([a-z][a-z0-9]*)([^<>]*)>/gi, lower = html.toLowerCase();
  let title = '', aside = 0, inP = false, text = '', from = 0;
  const finish = () => { const t = tidy(text); if (t.length > 40) paragraphs.push(t); text = ''; };
  for (let m; (m = tag.exec(html));) {
    if (inP) text += html.slice(from, m.index).replace(/<!--[^>]*-->/g, '');
    from = tag.lastIndex;
    const [, closing, raw, rest] = m, name = raw.toLowerCase();
    if (!closing && (SKIPPED.has(name) || name === 'title') && !rest.endsWith('/')) {
      let end = lower.indexOf(`</${name}`, from);
      if (end < 0) end = html.length;
      const inside = html.slice(from, end);
      if (name === 'title' && !title) title = tidy(inside);
      if (name === 'script' && /ld\+json/i.test(rest) && data.length < 20) data.push(inside);
      tag.lastIndex = from = end;
      if (end === html.length) break;
    } else if (name === 'meta') {
      const key = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(rest)?.[1].toLowerCase(), content = /content\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(rest);
      if (key && content && !Object.hasOwn(meta, key)) meta[key] = tidy(content[1] ?? content[2]);
    } else if (ASIDE.has(name)) { aside = Math.max(0, aside + (closing ? -1 : 1)); if (inP) { finish(); inP = false; } } else if (BREAKS.has(name)) {
      if (inP) finish();
      inP = name === 'p' && !closing && !aside;
    } else if (name === 'br' && inP) text += ' ';
  }
  if (inP) finish();

  let told = '', walled = false;
  const look = (o, depth) => {
    if (!o || typeof o !== 'object' || depth > 6) return;
    if (Array.isArray(o)) { o.slice(0, 50).forEach((x) => look(x, depth + 1)); return; }
    if (o.isAccessibleForFree === false || /^false$/i.test(o.isAccessibleForFree)) walled = true;
    if (typeof o.articleBody === 'string' && o.articleBody.length > told.length) told = tidy(o.articleBody.replace(/<[^<>]*>/g, ' '));
    if (o['@graph']) look(o['@graph'], depth + 1);
  };
  for (const d of data) try { look(JSON.parse(d), 0); } catch { /* not every page writes it properly */ }

  const own = paragraphs.join(' '), body = own.length >= told.length / 2 ? own : told;
  return {
    title: (meta['og:title'] ?? title).replace(/\s+[|–—-]\s+[^|–—-]{2,40}$/, ''), summary: meta['og:description'] ?? meta.description ?? '',
    sentences: sentencesOf(body).slice(0, 60), partial: walled || body.length < 400,
  };
}
