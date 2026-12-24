// Movement: a motion is a loop of poses, each held for a while and then moved on from.
import { STAND, drawFolk } from './folk.js';

export const FPS = 12; // figures move in small steps, like stop-motion

const mix = (a, b, u) => {
  if (Array.isArray(a)) return a.map((v, i) => v + (b[i] - v) * u);
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * u;
  return u < 0.5 ? a : b;
};

/** keys: [[seconds held, seconds moving to the next pose, pose], ...] */
export function loop(keys) {
  const full = keys.map(([hold, move, pose]) => ({ hold, move, pose: { ...STAND, ...pose } }));
  const length = full.reduce((s, k) => s + k.hold + k.move, 0);
  const at = (time) => {
    let t = ((time % length) + length) % length;
    for (let i = 0; i < full.length; i++) {
      const k = full[i];
      if (t < k.hold) return { pose: k.pose, key: `${i}` };
      t -= k.hold;
      if (t < k.move) {
        const step = Math.floor(t * FPS), u = Math.min(1, step / (k.move * FPS)), ease = u * u * (3 - 2 * u);
        const next = full[(i + 1) % full.length].pose, pose = {};
        for (const name of new Set([...Object.keys(k.pose), ...Object.keys(next)])) pose[name] = mix(k.pose[name], next[name], ease);
        return { pose, key: `${i}+${step}` };
      }
      t -= k.move;
    }
    return { pose: full[0].pose, key: '0' };
  };
  // Enough moments to see everywhere the figure reaches.
  const samples = [];
  let start = 0;
  for (const k of full) { samples.push(start, ...[0.25, 0.5, 0.75].map((u) => start + k.hold + k.move * u)); start += k.hold + k.move; }
  return { at, length, samples };
}

/** A small change to one pose and back again. */
export const between = (pose, change, hold = 2, move = 0.6) => loop([[hold, move, pose], [hold * 0.6, move, { ...pose, ...change }]]);

/** A moving character, ready to put in a scene. `held(cl, hands, t)` draws what they carry. */
const flick = (t, rate) => (rate ? ((Math.floor(t * rate) % 4) + 4) % 4 : 0); // which of four flame shapes to show
export function figure({ who, x, ground = 836, S = 4, f = 1, motion, held, clip, phase = 0, flicker = 0, seed = 3 }) {
  return {
    live: true, seed, samples: motion.samples.map((t) => t - phase),
    key: (t) => motion.at(t + phase).key + (flicker ? `~${flick(t, flicker)}` : ''),
    draw(cl, t) {
      if (clip) cl.clip(...clip);
      const hands = drawFolk(cl, who, x, ground, motion.at(t + phase).pose, S, f);
      if (clip) cl.unclip();
      held?.(cl, hands, flick(t, flicker));
    },
  };
}
/** Something that never moves. */
export const still = (draw) => ({ draw });
