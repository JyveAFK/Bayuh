// The reader: lists the latest stories from Wikipedia and leaves them for a person to pick from.
// It uses no AI, and nothing it does can put a story on the tapestry.
import { finishedDays } from './daily.mjs';
import { parseDay } from './wikipedia.mjs';

const DAY = 86_400_000, EXPIRES = 14; // days a story waits before it is let go
const UNDECIDED = new Set(['waiting', 'held']);

/** The last three finished days, and today so far: a person reads these, so an unfinished day is fine. */
export const daysToRead = (now, today = true) => [...finishedDays(now), ...(today ? [new Date(now).toISOString().slice(0, 10)] : [])];

export async function runReader({ store, getDays, now = Date.now(), today = true, log = console.log }) {
  const days = daysToRead(now, today), pages = await getDays(days), stamp = new Date(now).toISOString();
  const count = await store.change((stories) => {
    const known = new Map(stories.map((s) => [s.id, s])), listed = new Set(), found = { added: 0, gone: 0 };
    for (const [date, page] of pages) {
      const items = parseDay(page, date);
      for (const { id, category, topics, text, links } of items) {
        listed.add(id);
        const old = known.get(id);
        if (!old) {
          const story = { id, date, status: 'waiting', region: 'World', language: 'en', category, topics, text, links, added: stamp };
          stories.push(story); known.set(id, story); found.added++;
        } else if (old.status === 'waiting' && old.date === date) Object.assign(old, { category, topics, text, links }); // corrected since
      }
      // A story that Wikipedia has taken off its page was probably wrong. An empty page is more likely a mishap.
      if (items.length) for (const s of stories) if (s.status === 'waiting' && s.date === date && !listed.has(s.id)) { s.status = 'gone'; found.gone++; }
    }
    const old = now - EXPIRES * DAY;
    stories.forEach((s, i) => {
      if (s.status === 'gone' || (UNDECIDED.has(s.status) && Date.parse(s.date) < old && Date.parse(s.changed ?? s.added ?? s.date) < old)) stories[i] = { id: s.id, date: s.date, status: 'lapsed' };
    });
    return found;
  });
  log(`Found ${count.added} new stories to pick from.${count.gone ? ` ${count.gone} were taken off Wikipedia's page.` : ''}`);
  return count;
}
