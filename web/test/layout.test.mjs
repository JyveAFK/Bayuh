// Run with `npm test` in the web folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { layOut, measure, problems, LAYOUTS, DOING } from '../js/layout.js';
import { random } from '../js/stitch.js';
import { CAST } from '../js/folk.js';
import { PROPS, HELD, LIVE_PROPS } from '../js/props.js';
import * as kit from '../js/kit.js';
import { SCENES } from '../js/scenes.js';
import { readFileSync } from 'node:fs';

const STORIES = JSON.parse(readFileSync(new URL('../../server/seed/stories.json', import.meta.url))).filter((s) => s.status === 'live');

test('every story has a scene, a source and an https link', () => {
  for (const s of STORIES) {
    assert.ok(s.says && s.source && s.region && s.language, s.id);
    assert.equal(new URL(s.url).protocol, 'https:');
    assert.ok(s.drawn ? SCENES[s.drawn] : s.scene, s.id);
  }
  assert.equal(new Set(STORIES.map((s) => s.id)).size, STORIES.length);
});

test('the stories laid out by the computer have nothing overlapping', () => {
  for (const s of STORIES.filter((s) => s.scene)) assert.deepEqual(problems(layOut(s.scene)), [], s.id);
});

test('hand-drawn scenes stay inside their panels', () => {
  for (const [name, make] of Object.entries(SCENES)) {
    const { width, items } = make(), { box } = measure(items);
    assert.ok(box.x0 >= 0 && box.x1 <= width && box.y0 >= 135 && box.y1 <= 870, `${name} ${JSON.stringify(box)}`);
  }
});

test('300 made-up scenes are laid out with nothing overlapping', () => {
  const { SKIES } = kit, THINGS = Object.keys(kit.THINGS), r = random(2026), words = 'HERE THE GREAT COUNCIL OF NORTHUMBRIA SEEKS A KEEPER : AND NONE WILL TAKE THE SEAT FOR MANY DAYS'.split(' ');
  const people = (lo, hi) => Array.from({ length: Math.floor(r.between(lo, hi + 1)) }, () => ({
    who: r.pick(Object.keys(CAST)), doing: r.pick(Object.keys(DOING)), with: r() < 0.3 ? r.pick(Object.keys(HELD)) : undefined,
  }));
  const props = (lo, hi) => Array.from({ length: Math.floor(r.between(lo, hi + 1)) }, () => r.pick(THINGS));
  for (let i = 0; i < 300; i++) {
    const scene = {
      layout: r.pick(Object.keys(LAYOUTS)), beasts: ['star'], sky: r.pick(Object.keys(SKIES)),
      caption: words.slice(0, Math.floor(r.between(5, words.length + 1))).join(' ').replace(/ :$/, ''),
      crowd: people(1, 5), object: props(1, 2), keeper: people(0, 1), visitors: people(1, 4), ruler: people(1, 1), seat: props(0, 1), place: props(0, 1), giver: people(1, 1), receiver: people(1, 1), witnesses: people(0, 3), travellers: people(1, 4), vehicle: props(0, 1), goal: props(1, 1),
      disaster: props(1, 1), helpers: people(0, 2), mourners: people(1, 3),
      left: people(1, 3), between: props(0, 1), right: people(1, 3),
    };
    assert.deepEqual(problems(layOut(scene)), [], JSON.stringify(scene));
  }
});

test('the kit names every drawing, and nothing that is not drawn', () => {
  const same = (a, b) => assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort());
  const { stone, ...cast } = CAST; // stone is only for the statue
  same(kit.PEOPLE, cast); same(kit.ACTIONS, DOING); same(kit.CARRIED, HELD); same(kit.THINGS, { ...PROPS, ...LIVE_PROPS });
  for (const [name, { parts }] of Object.entries(kit.ARRANGEMENTS)) assert.deepEqual(Object.keys(parts), LAYOUTS[name].map(([p]) => p), name);
  assert.equal(Object.keys(kit.ARRANGEMENTS).length, Object.keys(LAYOUTS).length);
});
