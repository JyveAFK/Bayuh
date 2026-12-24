// Reads Wikipedia's current events pages: one page a day, a bullet for each story.
import { createHash } from 'node:crypto';

const API = 'https://en.wikipedia.org/w/api.php';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const titleFor = (date) => {
  const [y, m, d] = date.split('-').map(Number);
  return `Portal:Current events/${y} ${MONTHS[m - 1]} ${d}`;
};

/** Fetches several days in a single request. Returns a map from date to the page's text. Days with no page are left out. */
export async function fetchDays(dates, { contact = '', fetcher = fetch } = {}) {
  const query = new URLSearchParams({
    action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', format: 'json', formatversion: '2', maxlag: '5', titles: dates.map(titleFor).join('|'),
  });
  const reply = await fetcher(`${API}?${query}`, {
    headers: { 'User-Agent': `NewsTapestryBot/1.0${contact ? ` (${contact})` : ''}` }, signal: AbortSignal.timeout(30_000),
  });
  if (!reply.ok) throw new Error(`Wikipedia answered ${reply.status}`);
  const body = await reply.json();
  if (body.error) throw new Error(`Wikipedia answered: ${body.error.info}`);
  const byTitle = new Map(body.query.pages.map((p) => [p.title, p.revisions?.[0].slots.main.content]));
  return new Map(dates.map((d) => [d, byTitle.get(titleFor(d))]).filter(([, text]) => text));
}

/** Wiki markup to plain words. */
function plain(s) {
  let before;
  do { before = s; s = s.replace(/\{\{[^{}]*\}\}/g, ''); } while (s !== before);
  return s
    .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/<[^>]*>/g, '').replace(/'{2,}/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&ndash;/g, '–').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}
const tidyLink = (url) => {
  const u = new URL(url);
  for (const k of [...u.searchParams.keys()]) if (k.startsWith('utm_')) u.searchParams.delete(k);
  return u.href;
};

/** One entry for every bullet that links to a news article. */
export function parseDay(wikitext, date) {
  const items = [], seen = new Set();
  let category = '', topics = [];
  for (const line of wikitext.replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const heading = /^\s*(?:'''(.+?)'''|;(.+)|=+(.+?)=+)\s*$/.exec(line);
    if (heading) { category = plain(heading[1] ?? heading[2] ?? heading[3]); topics = []; continue; }
    const bullet = /^\s*(\*+)\s*(.+)$/.exec(line);
    if (!bullet) continue;
    const depth = bullet[1].length, links = [];
    const text = plain(bullet[2].replace(/(?<!\[)\[(https?:\/\/[^\s\]]+)(?:\s+(?:\[\[[^\]]*\]\]|[^\]])*)?\]/g, (_, url) => {
      try { links.push(tidyLink(url)); } catch { /* a broken link is no link */ }
      return '';
    }));
    topics.length = Math.min(topics.length, depth - 1);
    if (!links.length) { topics[depth - 1] = text; continue; }
    if (!text) continue;
    let id = createHash('sha256').update(links[0]).digest('hex').slice(0, 12);
    if (seen.has(id)) id = createHash('sha256').update(links[0] + text).digest('hex').slice(0, 12); // two stories, one article
    seen.add(id);
    items.push({ id, date, category, topics: topics.filter(Boolean), text, links });
  }
  return items;
}
