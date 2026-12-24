// Drawing packs: new characters and things that arrive as a file of points and colours.
// A pack is only ever read as data. Nothing in it is run, and anything unexpected is refused.
// The format is described in design/drawing-packs.md.
import { COLOURS } from './stitch.js';
import { CAST } from './folk.js';
import { GROUND, HELD, LIVE_PROPS, PROPS } from './props.js';
import { CARRIED, PEOPLE, THINGS } from './kit.js';

export const HATS = ['none', 'crown', 'queen', 'helm', 'cap', 'brim', 'square', 'band', 'veil', 'hood'];
const SHELVES = { things: [THINGS, PROPS], carried: [CARRIED, HELD], people: [PEOPLE, CAST] };
const BUILT_IN = Object.fromEntries(Object.entries(SHELVES).map(([kind, [words]]) => [kind, new Set(Object.keys(words))]));
// How far a drawing may reach: [left, right, down, up]. Heads are measured in hundredths of a head.
const REACH = { things: [-320, 320, -20, 620], carried: [-120, 260, -200, 240], people: [-250, 250, -300, 300] };
const LOOK_COLOURS = ['tunic', 'trim', 'hose', 'hose2', 'cloak', 'capcol', 'hair', 'belt'], LOOK_SWITCHES = ['robe', 'long', 'beard', 'tache', 'mail'];
const MOST = { pieces: 40, marks: 150, points: 80, keywords: 24 };

const fail = (text) => { throw new Error(text); };
const isObject = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
function only(o, allowed, where) {
  if (!isObject(o)) fail(`${where} should be a group of settings.`);
  for (const k of Object.keys(o)) if (!allowed.includes(k)) fail(`${where} has something unknown in it: “${k.slice(0, 40)}”.`);
}
const words = (s, most, where) => (typeof s === 'string' && s.trim() && s.length <= most && !/[<>\p{Cc}]/u.test(s) ? s.trim() : fail(`${where} should be plain words, ${most} letters at most.`));
const number = (n, low, high, where) => (typeof n === 'number' && n >= low && n <= high ? n : fail(`${where} should be a number from ${low} to ${high}.`));
const colour = (c, where) => (typeof c === 'string' && Object.hasOwn(COLOURS, c) ? c : fail(`${where} is not one of the wool colours: ${Object.keys(COLOURS).join(', ')}.`));

function readDrawing(marks, reach, where) {
  if (!Array.isArray(marks) || !marks.length || marks.length > MOST.marks) fail(`${where} needs 1 to ${MOST.marks} marks.`);
  const point = (p, at) => (Array.isArray(p) && p.length === 2 ? [number(p[0], reach[0], reach[1], `${at}, across,`), number(p[1], reach[2], reach[3], `${at}, up,`)] : fail(`${at} should be [across, up].`));
  return marks.map((m, i) => {
    const at = `${where}, mark ${i + 1}`, kind = ['shape', 'line', 'dot'].find((k) => isObject(m) && Object.hasOwn(m, k));
    if (!kind) fail(`${at} should be a shape, a line or a dot.`);
    if (kind === 'dot') {
      only(m, ['dot', 'size', 'fill'], at);
      return { dot: point(m.dot, at), size: number(m.size, 1, 200, `${at}, size,`), fill: m.fill == null ? null : colour(m.fill, `${at}, fill,`) };
    }
    only(m, kind === 'shape' ? ['shape', 'fill', 'angle', 'width', 'curved'] : ['line', 'colour', 'width', 'curved'], at);
    const least = kind === 'shape' ? 3 : 2;
    if (!Array.isArray(m[kind]) || m[kind].length < least || m[kind].length > MOST.points) fail(`${at} needs ${least} to ${MOST.points} points.`);
    if (m.curved !== undefined && typeof m.curved !== 'boolean') fail(`${at}, curved, should be true or false.`);
    const base = { [kind]: m[kind].map((p) => point(p, at)), width: number(m.width ?? 3, 1, 14, `${at}, width,`), curved: m.curved ?? false };
    return kind === 'line' ? { ...base, colour: colour(m.colour ?? 'ink', `${at}, colour,`) }
      : { ...base, fill: m.fill == null ? null : colour(m.fill, `${at}, fill,`), angle: number(m.angle ?? 90, -360, 360, `${at}, angle,`) };
  });
}

function readPiece(kind, name, piece) {
  const at = `“${name}”`;
  if (!/^[a-z][A-Za-z0-9]{1,30}$/.test(name) || name in {}) fail(`${at} is not a usable name. Use letters and numbers, starting with a small letter.`);
  if (BUILT_IN[kind].has(name) || (kind === 'people' && name === 'stone')) fail(`${at} is already the name of a built-in drawing. Choose another.`);
  only(piece, ['means', 'keywords', ...(kind === 'people' ? ['look', 'hat'] : ['drawing']), ...(kind === 'things' ? ['sober'] : [])], at);
  if (!Array.isArray(piece.keywords) || piece.keywords.length > MOST.keywords) fail(`${at} needs a list of keywords, ${MOST.keywords} at most.`);
  const out = {
    means: words(piece.means, 100, `${at}, means,`),
    keywords: piece.keywords.map((k) => (/^[\p{L}\d][\p{L}\d '’-]{1,39}$/u.test(k) ? k.trim().toLowerCase() : fail(`${at} has a keyword that is not plain words: “${String(k).slice(0, 40)}”.`))),
  };
  if (kind === 'things') {
    if (piece.sober !== undefined && typeof piece.sober !== 'boolean') fail(`${at}, sober, should be true or false.`);
    if (piece.sober) out.sober = true;
  }
  if (kind !== 'people') return { ...out, drawing: readDrawing(piece.drawing, REACH[kind], at) };
  only(piece.look, [...LOOK_COLOURS, ...LOOK_SWITCHES, 'head'], `${at}, look,`);
  const look = {};
  for (const k of LOOK_COLOURS) if (piece.look[k] !== undefined) look[k] = colour(piece.look[k], `${at}, ${k},`);
  for (const k of LOOK_SWITCHES) if (piece.look[k] !== undefined) look[k] = typeof piece.look[k] === 'boolean' ? piece.look[k] : fail(`${at}, ${k}, should be true or false.`);
  for (const k of ['tunic', 'trim', ...(look.robe ? [] : ['hose', 'hose2'])]) if (!look[k]) fail(`${at} needs a colour for its ${k}.`);
  const head = piece.look.head ?? 'none';
  if (!HATS.includes(head)) fail(`${at} has an unknown head: use one of ${HATS.join(', ')}.`);
  if (['queen', 'cap', 'brim', 'square', 'band', 'veil', 'hood'].includes(head) && !look.capcol) fail(`${at} needs capcol, the colour of its ${head}.`);
  if (head !== 'none') look.head = head;
  return { ...out, look, ...(piece.hat === undefined ? {} : { hat: readDrawing(piece.hat, REACH.people, `${at}, hat`) }) };
}

/** Checks a pack from top to bottom and returns a clean copy holding only what is understood. Throws in plain words. */
export function readPack(data) {
  only(data, ['format', 'version', 'name', ...Object.keys(SHELVES)], 'The file');
  if (data.format !== 'tapestry-pack' || data.version !== 1) fail('This is not a drawing pack that this version understands.');
  const pack = { format: data.format, version: 1, name: words(data.name, 60, 'The name of the pack') };
  let pieces = 0;
  for (const kind of Object.keys(SHELVES)) {
    if (data[kind] === undefined) continue;
    if (!isObject(data[kind])) fail(`“${kind}” should be a group of drawings.`);
    pack[kind] = Object.fromEntries(Object.entries(data[kind]).map(([name, piece]) => { pieces++; return [name, readPiece(kind, name, piece)]; }));
  }
  if (!pieces || pieces > MOST.pieces) fail(`A pack holds 1 to ${MOST.pieces} drawings, and this one has ${pieces}.`);
  return pack;
}

/** Every drawing in a pack: [kind, name, piece]. */
export const piecesOf = (pack) => Object.keys(SHELVES).flatMap((kind) => Object.entries(pack[kind] ?? {}).map(([name, piece]) => [kind, name, piece]));

/** Sews the marks of a drawing, with `place` turning its points into places on the cloth. */
function sew(cl, marks, place, scale = 1) {
  for (const m of marks) {
    if (m.dot) cl.dot(...place(m.dot), m.size * scale, m.fill);
    else if (m.shape) cl.shape(m.shape.map(place), m.fill, m.angle, { w: m.width, smoothed: m.curved });
    else cl.line(m.line.map(place), m.colour, m.width, m.curved);
  }
}
const DRAW = {
  things: ({ drawing }) => (cl, x) => sew(cl, drawing, ([a, b]) => [x + a, GROUND - b]),
  carried: ({ drawing }) => (cl, { hf: [x, y], f }) => sew(cl, drawing, ([a, b]) => [x + a * f, y - b]),
  people: ({ look, hat }) => (hat ? { ...look, hat: (cl, place, scale) => sew(cl, hat, ([a, b]) => place([a / 100, -b / 100]), scale) } : look),
};

let added = [];
/** Makes the collection hold exactly the built-in drawings and these packs, already checked by readPack. */
export function usePacks(packs) {
  for (const [kind, name] of added) for (const shelf of SHELVES[kind]) delete shelf[name];
  added = packs.flatMap(piecesOf);
  for (const [kind, name, piece] of added) { const [meanings, drawings] = SHELVES[kind]; meanings[name] = piece.means; drawings[name] = DRAW[kind](piece); }
}
/** The drawings that came from packs: [kind, name, piece]. */
export const packed = () => added;
export const isBuiltIn = (kind, name) => BUILT_IN[kind].has(name) || (kind === 'things' && Object.hasOwn(LIVE_PROPS, name));
