// The daily loop: read the news, sort it, write scenes for what is safe, and sew them on.
import { mustHold } from './rules.mjs';
import { outletFor } from './outlets.mjs';
import { parseDay } from './wikipedia.mjs';
import { Unusable } from './writer.mjs';

const DAY = 86_400_000, LOOK_BACK = 3, REMEMBER = 14;
const dateOf = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Only days that are over, oldest first: by then the entries have been read and corrected by others. */
export const finishedDays = (now) => Array.from({ length: LOOK_BACK }, (_, i) => dateOf(now - (LOOK_BACK - i) * DAY));

export async function runDaily({ store, writer, getDays, perDay = 5, now = Date.now(), log = console.log }) {
  const count = { live: 0, held: 0, dropped: 0 };
  const keep = async (item, status, more = {}) => {
    const { id, date, category, text, links } = item;
    await store.add({ id, date, status, region: 'World', language: 'en', category, text, links, ...more });
    count[status]++;
  };
  const days = finishedDays(now), pages = await getDays(days);
  for (const date of days) {
    if (!pages.has(date)) { log(`${date}: no page`); continue; }
    const fresh = parseDay(pages.get(date), date).filter((s) => !store.has(s.id));
    if (!fresh.length) continue;

    const open = [];
    for (const item of fresh) {
      const why = mustHold(item);
      if (why) await keep(item, 'held', { reason: why }); else open.push(item);
    }
    if (!open.length) continue;

    const recent = store.stories.filter((s) => s.status === 'live' && s.date >= dateOf(Date.parse(date) - REMEMBER * DAY));
    let sorted;
    try { sorted = await writer.sort(open, recent); } catch (e) {
      if (!(e instanceof Unusable)) throw e;
      for (const item of open) await keep(item, 'held', { reason: e.message });
      continue;
    }
    let room = perDay - store.stories.filter((s) => s.status === 'live' && s.date === date).length;
    const best = open.map((item, i) => ({ item, said: sorted[i] })).sort((a, b) => b.said.interest - a.said.interest);
    for (const { item, said } of best) {
      const region = /^[A-Z]{2}$/.test(said.region) ? said.region : 'World';
      if (said.verdict === 'drop') { await keep(item, 'dropped', { region, reason: said.reason }); continue; }
      if (said.verdict !== 'safe') { await keep(item, 'held', { region, reason: said.reason }); continue; }
      if (said.repeats && store.has(said.repeats)) { await keep(item, 'dropped', { region, reason: `It repeats the panel ${said.repeats}.` }); continue; }
      const url = item.links.find(outletFor);
      if (!url) { await keep(item, 'held', { region, reason: 'Its source is not on the approved list.' }); continue; }
      if (room <= 0) { await keep(item, 'held', { region, reason: `The day already has ${perDay} panels.` }); continue; }
      const linked = { region, source: outletFor(url), url };
      try {
        const made = await writer.write(item), verdict = await writer.check(item, made);
        if (verdict.accurate && verdict.harmless) { await keep(item, 'live', { ...linked, ...made }); room--; } else await keep(item, 'held', { ...linked, ...made, reason: `The check found a problem: ${verdict.problem}` });
      } catch (e) {
        if (!(e instanceof Unusable)) throw e;
        await keep(item, 'held', { ...linked, reason: e.message });
      }
    }
  }
  log(`Added ${count.live} panels. Held ${count.held}, dropped ${count.dropped}.`);
  return count;
}
