/**
 * How a body comes round where it stands (docs/BOSS_MOTION.md). Its turning loop was made for a slow shuffle, and the simulation brings
 * it round several times as fast; gone round with the ground, that loop would patter under it, a man's a dozen steps a second. So it goes
 * as a walk does: half of being quicker is quicker steps and half longer ones, and past a pace its size can keep all of it is longer
 * steps (each foot set down that much further round: course.ts). Pure numbers, no Three.js.
 */

import { WHEEL } from '../../../data/motion/motionTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { smooth } from './drift';
import type { Gait } from './gait';
import { wrap } from './pace';
import type { Rig } from './rig';
import { treadsOf } from './tread';

export interface Wheel {
  rate: number; // turns of its loop a second, now
  round: number; // the radians it comes round in each, + to its left (the loop goes backward for a body that turns to its right)
}

const LEAST = 0.05; // radians a second: under this it does not turn

const rooms = new WeakMap<Gait, number>();

/** How far it may come round in one turn of its loop, radians, before a foot is set down on the one across from it: a beast's forepaws go round a long way before its middle, and close together. */
export function roomOf(model: CreatureModel, rig: Rig, gait: Gait): number {
  const known = rooms.get(gait);
  if (known !== undefined) return known;
  let room = Infinity;
  const treads = treadsOf(model, rig.legs);
  const pivot = rig.hips >= 0 ? model.bones[rig.hips].at : [0, 0, 0];
  rig.legs.forEach((leg, i) => {
    const mate = leg.mate;
    if (leg.side !== 1 || mate < 0 || !gait.feet[i] || !gait.feet[mate]) return;
    const pair = [gait.feet[i], gait.feet[mate]];
    const [[x, z], [u, v]] = pair.map(({ mid }) => [mid[0] - pivot[0], mid[1] - pivot[2]]);
    const between = wrap(Math.atan2(x, z) - Math.atan2(u, v));
    const paws = (treads[i].wide[2] + treads[mate].wide[0]) / Math.max(1e-3, (Math.hypot(x, z) + Math.hypot(u, v)) / 2);
    let nears = 0; // how much nearer they come for each radian
    for (let k = 0; k < pair[0].down.length; k++) {
      const [a, b] = pair.map((line) => (line.stay[k] / 2) * (line.down[k] ? 1 - 2 * line.on[k] : 2 * smooth(line.through[k]) - 1)); // (as course.ts has them)
      nears = Math.max(nears, Math.sign(between) * (b - a));
    }
    if (nears > 0.05 && Math.abs(between) > paws) room = Math.min(room, (Math.abs(between) - paws) / nears);
  });
  rooms.set(gait, room);
  return room;
}

/** How `clip` goes round for a body that turns `yaw` radians a second and has `room` for so many in each turn of it, `treads` times as quick as another would (`Motion.wheels`): into `out`. */
export function wheelAt(clip: ModelClip, yaw: number, room: number, treads: number, out: Wheel): void {
  const made = 60 / clip.frames;
  const quick = Math.abs(yaw / (clip.stride || 1)) / made; // against the pace it was made for, by its own steps
  if (Math.abs(yaw) < LEAST) {
    [out.rate, out.round] = [0, 0];
    return;
  }
  const rate = made * treads * Math.min(WHEEL.most, Math.sqrt(quick));
  out.rate = Math.min(WHEEL.hurries * rate, Math.max(rate, Math.abs(yaw) / room));
  out.round = (yaw * Math.sign(clip.stride || 1)) / out.rate;
}

/** Where in its loop it begins, turning to its left (`to` 1) or its right (-1): the foot on that side, the first of a beast's, just taken up. */
export function wheelsFrom(gait: Gait, rig: Rig, to: number): number {
  let first = rig.legs.findIndex((l) => l.side === to && l.fore);
  if (first < 0) first = rig.legs.findIndex((l) => l.side === to);
  const line = gait.feet[first];
  if (!line || line.duty >= 1) return 0;
  return to > 0 ? line.lands - line.air * (1 - WHEEL.first) : line.lands - line.air * WHEEL.first; // (to its right the loop goes backward: it is taken up where it would else come down)
}
