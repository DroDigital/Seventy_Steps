/**
 * Where a body goes down into the ground (docs/BOSS_MOTION.md; the author, 2026-12-28: "make sure the bosses feet/grounding never slides
 * even when it turns on the spot"). The Horror at Martin's Beach stands on its forelegs, and the length of it goes down behind it through the
 * sand; and with every breath, every step and every turn of the forepart that place was swept to and fro through the ground like a stick through
 * water. It is what the beast stands on behind, so it is held as a foot is: it stays where it is and lies the way it lay, the back above it bends
 * and is wrung to reach it, and once that can give no more the whole hind end is heaved round after the body, and is still again. Pure numbers,
 * no Three.js; nothing is allocated a frame.
 */

import { PLUNGES } from '../../../data/motion/motionTuning';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { near, smooth } from './drift';
import type { Went } from './pace';
import { underneath } from './rig';
import { placeOn, product, solveBone, turnOf, writeLocal, type Stand } from './stand';

export interface Plunge {
  /** Bends the body of `pose` (`stand`) to where it goes into the ground. `amount`: how far that is held, and not where its clip has it; `fresh`: it was put somewhere else. */
  lay(pose: Pose, stand: Stand, went: Went, dt: number, amount: number, fresh: boolean): void;
}

const T = new Float32Array(4);

/** `of`: its bones from the trunk to its very end, in the body's own order; `root`: the time its size takes, against a man's. */
export function createPlunge(model: CreatureModel, of: RegExp, root: number): Plunge {
  const { bones, height } = model;
  const row = bones.flatMap((b, i) => (of.test(b.name) ? [i] : []));
  const below = row.map((b) => underneath(model, b));
  const last = row[row.length - 1];
  const tip = bones[last].at.map((v, c) => 2 * v - bones[row[row.length - 2]].at[c]) as [number, number, number]; // (its end is as far on again)
  const end = new Float32Array(3);
  const gives = PLUNGES.gives * height;
  const spot = new Float32Array(2); // where it goes into the ground, as `where` last found it...
  let on = 0; // ...how far along that link...
  let steep = 0; // ...and how steeply it does: 1, straight down
  const was = new Float32Array(2); // where it would have by its life alone, when it was last drawn
  let [offX, offZ, round] = [0, 0, 0]; // how far the place that is held is from that, metres about the body's axes, and radians
  let grip = 1; // how fast the ground has it
  let drawn = false; // it is being heaved round
  let still = 0; // seconds it has not been asked to go anywhere
  let holds = 0; // how far there is anything to hold: what lies along the ground, or dives into it with all of itself, goes in at no one place
  let known = false;

  /** Into `spot`: where the row goes down through the ground. The link that does, or less than nought. */
  const where = (stand: Stand): number => {
    const { p } = stand;
    placeOn(model, stand, last, tip, end, 0);
    for (let k = 0; k < row.length; k++) {
      const a = row[k] * 3;
      const [to, b] = k < row.length - 1 ? [p, row[k + 1] * 3] : [end, 0];
      if (p[a + 1] <= 0 || to[b + 1] > 0) continue;
      const [x, y, z] = [to[b] - p[a], p[a + 1] - to[b + 1], to[b + 2] - p[a + 2]];
      on = p[a + 1] / y;
      steep = y / Math.hypot(x, y, z);
      spot[0] = p[a] + x * on;
      spot[1] = p[a + 2] + z * on;
      return k;
    }
    return -1;
  };

  /** Turns the `k`th of the row by (x, y, z), radians about the body's axes, and all that hangs from it. */
  const turned = (pose: Pose, stand: Stand, k: number, x: number, y: number, z: number): void => {
    const { q } = stand;
    const r = row[k] * 4;
    turnOf(T, 0, x, y, z);
    product(q, r, T[0], T[1], T[2], T[3], q[r], q[r + 1], q[r + 2], q[r + 3]);
    writeLocal(model, pose, stand, row[k]);
    for (const b of below[k]) solveBone(model, pose, stand, b);
  };

  return {
    lay(pose, stand, went, dt, amount, fresh) {
      const link = where(stand);
      if (fresh || !known || link < 0) {
        [offX, offZ, round, grip, drawn, still, holds, known] = [0, 0, 0, 1, false, 0, 0, link >= 0];
        was.set(spot);
        return;
      }
      const [low, high] = PLUNGES.stands;
      const holding = smooth((steep - PLUNGES.steep[0]) / (PLUNGES.steep[1] - PLUNGES.steep[0])) * smooth((stand.p[row[0] * 3 + 1] / height - low) / (high - low));
      holds += (holding - holds) * near(PLUNGES.lets * root, dt);
      // how the place would have gone over the ground since then...
      const [s, c] = [Math.sin(went.yaw), Math.cos(went.yaw)];
      const [heldX, heldZ] = [was[0] + offX, was[1] + offZ];
      const [ownX, ownZ] = [was[0] * c - was[1] * s - went.left, was[1] * c + was[0] * s - went.ahead];
      const [goesX, goesZ] = [spot[0] - ownX, spot[1] - ownZ];
      const goes = Math.hypot(goesX, goesZ) / Math.max(dt, 1e-4) / height;
      // ...and where it is from there if it is held
      const [stayX, stayZ] = [heldX * c - heldZ * s - went.left - spot[0], heldZ * c + heldX * s - went.ahead - spot[1]];
      const stays = round - went.yaw;
      const far = Math.max(Math.hypot(stayX, stayZ) / gives, Math.abs(stays) / PLUNGES.wrings);
      const carried = Math.hypot(went.left, went.ahead) / Math.max(dt, 1e-4) / height + Math.abs(went.yaw) / Math.max(dt, 1e-4) > PLUNGES.goes;
      still = carried ? 0 : still + dt;
      if (far > 1 || (still > PLUNGES.waits * root && far > PLUNGES.rests)) drawn = true;
      // heaved round, it is brought on past where it would be, for the body to go on over it
      const leads = carried && goes > 1e-3 ? (PLUNGES.leads * gives) / Math.hypot(goesX, goesZ) : 0;
      const [toX, toZ, to] = [goesX * leads, goesZ * leads, carried ? PLUNGES.leads * PLUNGES.wrings * Math.max(-1, Math.min(1, went.yaw / Math.max(dt, 1e-4))) : 0];
      const by = near(PLUNGES.heaves * root, dt);
      grip += ((drawn ? 0 : 1) - grip) * near(PLUNGES.grips * root, dt);
      const slips = (1 - grip) * by;
      offX = stayX + (toX - stayX) * slips;
      offZ = stayZ + (toZ - stayZ) * slips;
      round = stays + (to - stays) * slips;
      if (drawn && Math.max(Math.hypot(offX - toX, offZ - toZ) / gives, Math.abs(round - to) / PLUNGES.wrings) < PLUNGES.there) drawn = false;
      // but its back gives no further than so far, and in the midst of a blow it is where its clip has it
      const most = Math.min(1, PLUNGES.most / Math.max(1e-6, Math.hypot(offX, offZ) / gives, Math.abs(round) / PLUNGES.wrings)) * Math.min(1, amount) * holds;
      offX *= most;
      offZ *= most;
      round *= most;
      was.set(spot);
      const [atX, atZ] = [spot[0] + offX, spot[1] + offZ];
      if (Math.abs(offX) + Math.abs(offZ) < 1e-5 && Math.abs(round) < 1e-5) return;
      // wrung by as much from joint to joint down to where the ground has it, and then bent from its end up to go in there
      let before = 0;
      for (let k = 0; k <= link; k++) {
        const share = Math.min(1, (k + 1) / (link + on)) ** 2;
        turned(pose, stand, k, 0, round * (share - before), 0);
        before = share;
      }
      for (let pass = 0; pass < PLUNGES.passes; pass++) {
        for (let k = link; k >= 0; k--) {
          const at = where(stand);
          if (at < k) continue;
          const a = row[k] * 3;
          const { p } = stand;
          const [ax, ay, az] = [spot[0] - p[a], -p[a + 1], spot[1] - p[a + 2]];
          const bears = smooth(Math.hypot(ax, ay, az) / (PLUNGES.near * height)); // (what goes in close to its own joint would be turned right over to go in beside it)
          const [bx, bz] = [atX - p[a], atZ - p[a + 2]];
          const [x, y, z] = [ay * bz - az * ay, az * bx - ax * bz, ax * ay - ay * bx];
          const sine = Math.hypot(x, y, z);
          if (sine < 1e-7) continue;
          const angle = (Math.atan2(sine, ax * bx + ay * ay + az * bz) * PLUNGES.each * bears) / sine;
          turned(pose, stand, k, x * angle, y * angle, z * angle);
        }
      }
    },
  };
}
