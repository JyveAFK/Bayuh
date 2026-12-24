// Turns a short description of a scene into something the web page can sew, and refuses
// anything it could not sew properly.
import { ARRANGEMENTS, ACTIONS, BORDERS, CARRIED, PEOPLE, SKIES, THINGS } from '../../web/js/kit.js';
import { layOut, problems } from '../../web/js/layout.js';
import { GLYPHS } from '../../web/js/glyphs.js';

export const LONGEST = 100; // letters in a caption

export function roman(n) {
  let out = '';
  for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { out += r; n -= v; }
  return out;
}

const letters = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss').replace(/[Øø]/g, 'o').replace(/[Łł]/g, 'l').replace(/[Ææ]/g, 'ae').replace(/[Đđ]/g, 'd').replace(/ı/g, 'i').toUpperCase();

const words = (s) => letters(s.replace(/(\d),(?=\d{3})/g, '$1')).replace(/[.’'"“”]/g, '').replace(/[-–—/]/g, ' ').replace(/[:;,]/g, ' : ').split(/\s+/).filter(Boolean);

/** The sentence as it is stitched: capitals, Roman numerals, and a colon for every pause. */
export function captionFor(says, red = [], teal = []) {
  if (/\d\.\d/.test(says)) throw new Error('Numbers with a decimal point cannot be stitched. Write them in words or leave them out.');
  const coloured = (list) => new Set(list.flatMap(words).filter((w) => w !== ':'));
  const reds = coloured(red), teals = coloured(teal);
  const out = words(says).map((w) => {
    const mark = reds.has(w) ? '*' : teals.has(w) ? '~' : '';
    if (/^\d+$/.test(w)) {
      const n = Number(w);
      if (n < 1 || n > 3999) throw new Error(`The number ${w} cannot be stitched. Write it in words or leave it out.`);
      w = roman(n);
    }
    for (const ch of w) if (!GLYPHS[ch]) throw new Error(`There is no stitched letter for “${ch}”. Use plain letters, whole numbers, commas and colons.`);
    return mark + w;
  });
  while (out.at(-1) === ':') out.pop();
  return out.join(' ');
}

/** The words of a stitched sentence with the colour of each: '', 'red' or 'teal'. */
export function colours(says, caption) {
  const marks = caption.split(' ');
  return words(says).slice(0, marks.length).map((word, i) => ({ word, colour: { '*': 'red', '~': 'teal' }[marks[i][0]] ?? '' })).filter((w) => w.word !== ':');
}

const known = (list, name, what) => { if (!Object.hasOwn(list, name)) throw new Error(`There is no ${what} called “${name}”.`); };

/** A draft names who and what is in each part of the layout. Returns the scene for the page, or throws saying what is wrong. */
export function compose(draft) {
  const { says, layout, people, things, sky, border } = draft;
  if (!/^Here\b/.test(says)) throw new Error('The sentence must begin with “Here”.');
  if (says.length > LONGEST) throw new Error(`The sentence has ${says.length} letters. The most is ${LONGEST}.`);
  known(ARRANGEMENTS, layout, 'layout'); known(SKIES, sky, 'sky');
  if (!border.length) throw new Error('Name at least one figure for the border.');
  border.forEach((b) => known(BORDERS, b, 'border figure'));
  const { parts } = ARRANGEMENTS[layout], scene = { layout, caption: captionFor(says, draft.red, draft.teal), beasts: border };
  if (sky !== 'none') scene.sky = sky;
  for (const [kind, list] of [['people', people], ['things', things]]) {
    for (const { part } of list) if (parts[part]?.[0] !== kind) throw new Error(`The layout ${layout} has no part for ${kind} called “${part}”.`);
  }
  for (const [part, [kind, least, most]] of Object.entries(parts)) {
    const here = (kind === 'people' ? people : things).filter((e) => e.part === part);
    if (here.length < least || here.length > most) throw new Error(`“${part}” holds ${least} to ${most} ${kind}, not ${here.length}.`);
    if (!here.length) continue;
    scene[part] = kind === 'things' ? here.map(({ name }) => { known(THINGS, name, 'thing'); return name; })
      : here.map(({ who, doing, carrying }) => {
        known(PEOPLE, who, 'person'); known(ACTIONS, doing, 'action'); if (carrying) known(CARRIED, carrying, 'carried thing');
        return { who, doing, ...(carrying ? { with: carrying } : {}) };
      });
  }
  const wrong = problems(layOut(scene));
  if (wrong.length) throw new Error(`The scene does not fit: ${wrong.join('; ')}.`);
  return { says, scene };
}

/** The other way round: the draft that a finished scene was made from, so that it can be changed. */
export function decompose({ says, scene }) {
  const { parts } = ARRANGEMENTS[scene.layout], people = [], things = [], coloured = colours(says, scene.caption);
  for (const [part, [kind]] of Object.entries(parts)) {
    for (const e of [].concat(scene[part] ?? [])) {
      if (kind === 'things') things.push({ part, name: e }); else people.push({ part, who: e.who, doing: e.doing, carrying: e.with ?? null });
    }
  }
  const only = (colour) => [...new Set(coloured.filter((w) => w.colour === colour).map((w) => w.word))];
  return { says, red: only('red'), teal: only('teal'), layout: scene.layout, people, things, sky: scene.sky ?? 'none', border: scene.beasts };
}
