// Run with `npm test` in the web folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { layOut, measure, problems, LAYOUTS, DOING } from '../js/layout.js';
import { random } from '../js/stitch.js';
import { CAST } from '../js/folk.js';
import { PROPS, HELD } from '../js/props.js';
import { SCENES } from '../js/scenes.js';
import { STORIES } from '../js/stories.js';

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
  const r = random(2026), words = 'HERE THE GREAT COUNCIL OF NORTHUMBRIA SEEKS A KEEPER : AND NONE WILL TAKE THE SEAT FOR MANY DAYS'.split(' ');
  const people = (lo, hi) => Array.from({ length: Math.floor(r.between(lo, hi + 1)) }, () => ({
    who: r.pick(Object.keys(CAST)), doing: r.pick(Object.keys(DOING)), with: r() < 0.3 ? r.pick(Object.keys(HELD)) : undefined,
  }));
  const props = (lo, hi) => Array.from({ length: Math.floor(r.between(lo, hi + 1)) }, () => r.pick(Object.keys(PROPS)));
  for (let i = 0; i < 300; i++) {
    const scene = {
      layout: r.pick(Object.keys(LAYOUTS)), beasts: ['star'], sky: r.pick(['night', undefined]),
      caption: words.slice(0, Math.floor(r.between(5, words.length + 1))).join(' ').replace(/ :$/, ''),
      crowd: people(1, 5), object: props(1, 2), keeper: people(0, 1), visitors: people(1, 4), ruler: people(1, 1), seat: props(0, 1),
      left: people(1, 3), between: props(0, 1), right: people(1, 3),
    };
    assert.deepEqual(problems(layOut(scene)), [], JSON.stringify(scene));
  }
});
