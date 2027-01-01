/**
 * What of a body is in the ground (docs/BOSS_MOTION.md; 2026-12-31). Some come up out of it, or go down into it, with all they have: the
 * Colossus lies under the sand with nothing but its paws out, and Cthulhu sinks to his brow. What the ground is about cannot turn in it. So
 * whatever the life lays over the clip along its back (a look, a lean, a breath, what swings on after it) is laid as far as that bone is out:
 * nothing while its joint is under, all of it once the ground is down to half of what flesh is about it. What it has above the sand is free,
 * and is turned on what lies below. One that stands in the ground by its nature is not held by it. Pure numbers, no Three.js.
 */

import { BURIED } from '../../../data/motion/motionTuning';
import type { CreatureModel } from '../modelFormat';
import { smooth } from './drift';
import type { Rig } from './rig';
import type { Lay, Stand } from './stand';

export interface Buried {
  out: Float32Array; // how far each bone is out of the ground, 0 to 1: always 1 off its back
  /** Looks how the body lies in `clip`. */
  see(clip: Stand): void;
  /** Takes from `lay` and from the `move` of its hips what the ground does not let them do. */
  holds(lay: Lay, move: Float32Array): void;
}

const MOSTLY = 100; // of 255: skin that hangs by so much on a bone is that bone's

/** How thick each of `model`'s `bones` is: how far from its joint the middling of its own skin lies, or, of one with next to none, half the way to the joint that bears it. */
function girthsOf(model: CreatureModel, bones: readonly number[]): number[] {
  const skin = model.lods.at(-1);
  if (!skin) return bones.map(() => 0);
  const far = bones.map((b) => {
    const { at, parent } = model.bones[b];
    const from = model.bones[Math.max(0, parent)].at;
    return [0.5 * Math.hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2])];
  });
  for (let o = 0; o < skin.verts * 4; o++) {
    if (skin.weights[o] <= MOSTLY) continue;
    const k = bones.indexOf(skin.bones[o]);
    if (k < 0) continue;
    const { at } = model.bones[bones[k]];
    const v = (o >> 2) * 3;
    far[k].push(Math.hypot(skin.pos[v] - at[0], skin.pos[v + 1] - at[1], skin.pos[v + 2] - at[2]));
  }
  return far.map((of) => of.sort((x, y) => x - y)[of.length >> 1]);
}

export function createBuried(model: CreatureModel, rig: Rig): Buried {
  const back = [...new Set([rig.hips, ...rig.trunk, ...rig.crown])].filter((b) => b >= 0); // (not what hangs under one that flies: its clips are made on the floor, and the game has it in the air)
  const girths = girthsOf(model, back);
  const held = back.flatMap((bone, k) => { // each bone of it, and how high its joint is when it is out
    const out = BURIED.out * Math.min(girths[k], model.bones[bone].at[1]);
    return out > BURIED.least * model.height ? [{ bone, out }] : [];
  });
  const out = new Float32Array(model.bones.length).fill(1);
  let any = false;
  return {
    out,
    see({ p }) {
      any = false;
      for (const { bone, out: high } of held) {
        const y = p[bone * 3 + 1];
        out[bone] = y >= high ? 1 : smooth(Math.max(0, y) / high);
        any ||= y < high;
      }
    },
    holds(lay, move) {
      if (!any) return;
      for (const { bone } of held) for (let c = 0; c < 3; c++) lay.turn[bone * 3 + c] *= out[bone];
      if (rig.hips >= 0) for (let c = 0; c < 3; c++) move[c] *= out[rig.hips];
    },
  };
}
