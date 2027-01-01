/**
 * A staff somebody leans on as he dies, or as he is struck (docs/BOSS_MOTION.md; 2027-01-01). While he lives it is a leg of his, and is kept
 * where it stands as his feet are (legs.ts). But his death bows him over it, and it is no leg that could bend: the Terrible Old Man's cane
 * went through the boards by a twelfth of his height, and its foot after his hands over them. So its foot stays where it came down, and it
 * goes up through his hands by as much as those come nearer to that. Pure numbers, no Three.js; nothing is allocated a frame.
 */

import { LEANT } from '../../../data/motion/motionTuning';
import { endsOf } from '../hangsOn';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { lifted } from './clear';
import { smooth } from './drift';
import { least } from './limb';
import { underneath } from './rig';
import { carryBone, placeOn, product, solveBone, writeLocal, type Stand } from './stand';

interface Staff {
  bone: number; // its joint is where the hand has hold of it
  below: readonly number[];
  foot: readonly [number, number, number]; // the far end of it, at rest
  down: boolean; x: number; z: number; // it stands on the ground, and where
}

export interface Leant {
  /** Keeps the staffs in `pose` (`stand`: its joints) out of the floor, and the foot of each, as he dies (`dying`), where it came down. */
  lay(pose: Pose, stand: Stand, dying: boolean): void;
  /** He lives, and is not struck: it is a leg again. */
  forget(): void;
}

/** `held`: the bones of `model` that are such staffs. */
export function createLeant(model: CreatureModel, held: readonly number[]): Leant {
  const { bones, height } = model;
  const staffs = held.map((bone): Staff => {
    const from = bones[bone].at;
    const far = (at: readonly number[]): number => Math.hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
    const foot = endsOf(model, bone).map(({ at }) => at).reduce((a, b) => (far(b) > far(a) ? b : a));
    return { bone, below: underneath(model, bone), foot, down: false, x: 0, z: 0 };
  });
  const [eases, lands, lifts] = [LEANT.eases * height, LEANT.lands * height, LEANT.lifts * height];
  const at = new Float32Array(3);
  const turn = new Float32Array(4);
  return {
    lay(pose, stand, dying) {
      const { p, q } = stand;
      for (const staff of staffs) {
        const { bone, below, foot } = staff;
        const [o, r] = [bone * 3, bone * 4];
        placeOn(model, stand, bone, foot, at, 0);
        const [ox, oy, oz] = [at[0] - p[o], at[1] - p[o + 1], at[2] - p[o + 2]];
        const long = Math.hypot(ox, oy, oz);
        if (long < 1e-4 * height) continue;
        if (!dying || at[1] > lifts) staff.down = false;
        else if (!staff.down && at[1] < lands) [staff.down, staff.x, staff.z] = [true, at[0], at[2]];
        const stands = staff.down ? 1 - smooth((at[1] - lands) / (lifts - lands)) : 0; // (where he takes it up again it goes back to the way he has it)
        let [x, z] = [ox + (staff.x - at[0]) * stands, oz + (staff.z - at[2]) * stands];
        const y = oy + lifted(-at[1], eases);
        const flat = Math.hypot(x, z);
        if (Math.hypot(flat, y) > long && flat > 1e-6) { // (and it is no longer than it is: it is drawn after his hands)
          const k = Math.sqrt(Math.max(0, long * long - y * y)) / flat;
          [x, z] = [x * k, z * k];
          if (staff.down) [staff.x, staff.z] = [p[o] + x, p[o + 2] + z];
        }
        const far = Math.hypot(x, y, z);
        if (far < 1e-4 * height || Math.hypot(x - ox, y - oy, z - oz) < 1e-5 * height) continue;
        least(ox / long, oy / long, oz / long, x / far, y / far, z / far, turn);
        product(turn, 0, turn[0], turn[1], turn[2], turn[3], q[r], q[r + 1], q[r + 2], q[r + 3]);
        for (let c = 0; c < 4; c++) q[r + c] = turn[c];
        writeLocal(model, pose, stand, bone);
        const up = Math.max(0, long - far) / far;
        carryBone(model, pose, stand, bone, -x * up, -y * up, -z * up);
        solveBone(model, pose, stand, bone);
        for (const b of below) solveBone(model, pose, stand, b);
      }
    },
    forget() {
      for (const staff of staffs) staff.down = false;
    },
  };
}
