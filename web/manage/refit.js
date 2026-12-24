// Moves the people and things of a draft into another layout, keeping as many as will fit.
import { ARRANGEMENTS } from '/js/kit.js';

export function refit(draft, layout) {
  const parts = Object.entries(ARRANGEMENTS[layout].parts), sober = layout === 'disaster-and-mourners';
  const place = (kind, list, spare) => {
    const slots = parts.filter(([, [k]]) => k === kind).map(([part, [, least, most]]) => ({ part, least, most, held: [] })), queue = [...list];
    for (const s of slots) while (s.held.length < s.least) s.held.push(queue.shift() ?? spare());
    for (const s of slots) while (s.held.length < s.most && queue.length) s.held.push(queue.shift());
    return slots.flatMap((s) => s.held.map((e) => ({ ...e, part: s.part })));
  };
  const people = place('people', draft.people, () => ({ who: 'man1', doing: sober ? 'mourn' : 'watch', carrying: null }));
  return { ...draft, layout, people, things: place('things', draft.things, () => ({ name: sober ? 'ruins' : 'hall' })) };
}
