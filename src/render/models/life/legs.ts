/**
 * A body's legs brought to where its feet stand (docs/BOSS_MOTION.md). As it goes on past a foot the leg behind runs out of length, and
 * what a living leg does then it does here: the heel comes up over the toes, early and little by little; the hips come down by what the
 * furthest leg still lacks; and only then is a leg stretched. A foot taken up lets its heel fall through its swing, and one that comes
 * down behind the body comes down on its toes. Pure numbers, no Three.js.
 */

import { DROP, FEET } from '../../../data/motion/motionTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import type { Pose } from '../modelPose';
import { fade, near, smooth } from './drift';
import type { Feet } from './feet';
import { eased, hingesOf, reach, twist } from './limb';
import { underneath, type Rig } from './rig';
import { keepToes, rolled, rollFor, type Roll } from './roll';
import { carryBone, solveBone, turnedBy, type Stand } from './stand';

export interface Legs {
  /** Every leg of `pose` (its joints in `stand`) brought to where its foot stands; `much`: how far the hips come down for that (less as it dies); `knees`: how far each knee is knocked aside, radians, `knocked` of it. */
  lay(pose: Pose, stand: Stand, dt: number, much: number, knees: Float32Array | null, knocked: number): void;
  /** Nothing is known of how it stood. */
  forget(): void;
}

export function createLegs(model: CreatureModel, rig: Rig, feet: Feet, clips: readonly ModelClip[], root: number): Legs {
  const { legs, hips } = rig;
  const borne = hips >= 0 ? underneath(model, hips) : [];
  const hinges = hingesOf(model, legs, clips);
  const rolls: Roll[] = legs.map(() => ({ by: 0, x: 1, z: 0 })); // how far each foot is up on its toes...
  const spins = new Float32Array(legs.length); // ...how fast that changes, radians a second...
  const falls = new Float32Array(legs.length); // ...and, of one in the air, the seconds in which it is to be flat again
  const need: Roll = { by: 0, x: 1, z: 0 };
  const [over, ankle, turn, v] = [new Float32Array(3), new Float32Array(3), new Float32Array(4), new Float32Array(3)];
  const F: [number, number] = [0, 0];
  const clips4 = new Float32Array(Math.max(1, ...legs.map((l) => l.bones.length + l.below.length)) * 4); // a leg's joints as its clip has them
  let drop = 0; // how far the hips are brought down

  /** How long leg `i` is with its knee straight, how long its pose has it, and how far its foot is where its pose has it (0 to 1): into `L`. */
  const L: [number, number, number] = [0, 0, 0];
  const lengths = (stand: Stand, i: number): void => {
    const { p } = stand;
    const { bones, knee } = legs[i];
    const [h, k, a] = [bones[0] * 3, bones[knee] * 3, bones[bones.length - 1] * 3];
    L[0] = Math.hypot(p[k] - p[h], p[k + 1] - p[h + 1], p[k + 2] - p[h + 2]) + Math.hypot(p[a] - p[k], p[a + 1] - p[k + 1], p[a + 2] - p[k + 2]);
    L[1] = Math.hypot(p[a] - p[h], p[a + 1] - p[h + 1], p[a + 2] - p[h + 2]);
    const { at } = feet;
    L[2] = Math.max(0, 1 - Math.hypot(at[i * 3] - p[a], at[i * 3 + 1] - p[a + 1], at[i * 3 + 2] - p[a + 2]) / (FEET.near * L[0]));
  };

  /** How long the leg of the lengths `L` may be, that is to be no longer than `most` of its whole, but for as long as its clip has it. */
  const may = (most: number): number => Math.max(L[0] * most, L[0] * most + (Math.min(L[0], L[1]) - L[0] * most) * L[2]);

  /** How near straight leg `i` may be: nearly quite so as its foot comes down and the body goes over it, less and less as it is about to be taken up, and least as it is. */
  const straight = (i: number): number => {
    const [stands, goes] = FEET.straight;
    return stands + (goes - stands) * (feet.down[i] ? smooth((feet.stood[i] - FEET.folds) / (1 - FEET.folds)) : 1 - smooth(feet.through[i]));
  };

  /** What foot `i` rolls over, into `over`. */
  const pivot = (i: number): void => {
    turnedBy(feet.q, i * 4, legs[i].toes.at, v);
    for (let c = 0; c < 3; c++) over[c] = feet.at[i * 3 + c] + v[c];
  };

  /** How far foot `i` has to roll for its leg, now of the lengths `L`, to be at its ease: into `need`. */
  const wanted = (stand: Stand, i: number): void => {
    const h = legs[i].bones[0] * 3;
    pivot(i);
    const [hx, hy, hz] = [stand.p[h] - over[0], stand.p[h + 1] - over[1], stand.p[h + 2] - over[2]];
    const far = Math.hypot(hx + v[0], hy + v[1], hz + v[2]);
    const { q } = feet;
    const r = i * 4;
    const tipped = Math.max(0, -Math.asin(Math.max(-1, Math.min(1, 2 * (q[r + 1] * q[r + 2] - q[r + 3] * q[r]))))); // (its clip may have it on its toes already)
    const [gives, straight, folded] = FEET.eases;
    const most = straight + (folded - straight) * smooth((feet.stood[i] - FEET.folds) / (1 - FEET.folds)); // (a knee is folding again before the toes let go)
    rollFor(hx, hy, hz, -v[0], -v[1], -v[2], eased(far, L[0], L[1], L[2], gives, most), Math.max(0, FEET.roll - tipped), need);
  };

  /** The ankle of foot `i` rolled as `roll` says, into `ankle`, and how the foot is turned, into `turn`; how far that is from its hip. */
  const roll = (stand: Stand, i: number, by: Roll): number => {
    pivot(i);
    for (let c = 0; c < 3; c++) ankle[c] = -v[c];
    for (let c = 0; c < 4; c++) turn[c] = feet.q[i * 4 + c];
    if (by.by > 1e-4) rolled(by, ankle, 0, turn, 0);
    for (let c = 0; c < 3; c++) ankle[c] += over[c];
    const h = legs[i].bones[0] * 3;
    return Math.hypot(ankle[0] - stand.p[h], ankle[1] - stand.p[h + 1], ankle[2] - stand.p[h + 2]);
  };

  /** How far foot `i` is up on its toes this picture. */
  const step = (i: number, dt: number): void => {
    const r = rolls[i];
    if (feet.down[i]) {
      const was = r.by;
      if (need.by > r.by) [r.by, r.x, r.z] = [Math.min(need.by, r.by + (FEET.rises / root) * dt), need.x, need.z];
      else r.by += (need.by - r.by) * near(FEET.unroll * root, dt);
      spins[i] = dt > 0 ? Math.min(FEET.rolls, (r.by - was) / dt) : 0;
      falls[i] = 0;
      return;
    }
    if (falls[i] === 0) falls[i] = Math.max(FEET.unroll * root, FEET.flat * feet.left[i]); // (just taken up)
    fade(F, r.by, spins[i], falls[i], dt);
    [r.by, spins[i]] = F;
    falls[i] = Math.max(1e-4, falls[i] - dt);
    const lands = Math.min(need.by * smooth((feet.through[i] - 0.45) / 0.55), r.by + (FEET.rises / root) * dt); // (it comes down behind the body: toes first)
    if (lands > r.by) [r.by, r.x, r.z, spins[i]] = [lands, need.x, need.z, 0];
    if (r.by < 0) [r.by, spins[i]] = [0, 0];
  };

  /** The ankle and the turn of a foot that belongs to the ground only `holds` far: the rest of the way it goes with the body, that has it where `stand` says. */
  const goesWith = (stand: Stand, b: number, holds: number): void => {
    const { p, q } = stand;
    for (let c = 0; c < 3; c++) ankle[c] = p[b * 3 + c] + (ankle[c] - p[b * 3 + c]) * holds;
    const same = turn[0] * q[b * 4] + turn[1] * q[b * 4 + 1] + turn[2] * q[b * 4 + 2] + turn[3] * q[b * 4 + 3] < 0 ? -1 : 1;
    for (let c = 0; c < 4; c++) turn[c] = q[b * 4 + c] + (turn[c] * same - q[b * 4 + c]) * holds;
    const by = 1 / Math.hypot(turn[0], turn[1], turn[2], turn[3]);
    for (let c = 0; c < 4; c++) turn[c] *= by;
  };

  /** Every joint of a leg nearly let go of brought `lets` of the way from how its clip has it (`clips4`) to how it was just laid: a knee that is all but straight, or bent the wrong way, would else leap over as the last of it is let go. */
  const goesOver = (pose: Pose, stand: Stand, leg: Rig['legs'][number], lets: number): void => {
    let o = 0;
    const bring = (b: number): void => {
      const r = b * 4;
      const same = clips4[o] * pose.rot[r] + clips4[o + 1] * pose.rot[r + 1] + clips4[o + 2] * pose.rot[r + 2] + clips4[o + 3] * pose.rot[r + 3] < 0 ? -1 : 1;
      let n = 0;
      for (let c = 0; c < 4; c++) {
        pose.rot[r + c] = clips4[o + c] + (pose.rot[r + c] * same - clips4[o + c]) * lets;
        n += pose.rot[r + c] ** 2;
      }
      n = 1 / Math.sqrt(n);
      for (let c = 0; c < 4; c++) pose.rot[r + c] *= n;
      o += 4;
      solveBone(model, pose, stand, b);
    };
    leg.bones.forEach(bring);
    leg.below.forEach(bring);
  };

  return {
    forget() {
      drop = 0;
      for (const r of rolls) r.by = 0;
      spins.fill(0);
      falls.fill(0);
    },
    lay(pose, stand, dt, much, knees, knocked) {
      const { p } = stand;
      let lacks = 0;
      legs.forEach((leg, i) => {
        if (leg.bones.length < 3 || !feet.down[i] || feet.held[i] < 0.5 || feet.stood[i] > FEET.folds) return; // (for one about to go they are not)
        lengths(stand, i);
        wanted(stand, i);
        const long = may(FEET.straight[0]);
        if (roll(stand, i, need.by > rolls[i].by ? need : rolls[i]) <= long) return;
        const h = leg.bones[0] * 3;
        const flat = (ankle[0] - p[h]) ** 2 + (ankle[2] - p[h + 2]) ** 2;
        lacks = Math.max(lacks, Math.min(DROP.most * leg.length, p[h + 1] - ankle[1] - Math.sqrt(Math.max(0, long * long - flat))));
      });
      lacks *= much;
      drop += (lacks - drop) * near((lacks > drop ? DROP.down : DROP.up) * root, dt);
      if (drop > 1e-4 && hips >= 0) {
        carryBone(model, pose, stand, hips, 0, -drop, 0);
        p[hips * 3 + 1] -= drop;
        for (const b of borne) p[b * 3 + 1] -= drop;
      }
      legs.forEach((leg, i) => {
        if (leg.bones.length < 3) { // a foot under a hem, with no leg to it
          const b = leg.bones[0];
          carryBone(model, pose, stand, b, feet.at[i * 3] - p[b * 3], feet.at[i * 3 + 1] - p[b * 3 + 1], feet.at[i * 3 + 2] - p[b * 3 + 2]);
          solveBone(model, pose, stand, b);
          for (const c of leg.below) solveBone(model, pose, stand, c);
          return;
        }
        lengths(stand, i);
        wanted(stand, i);
        step(i, dt);
        const far = roll(stand, i, rolls[i]);
        const most = straight(i);
        feet.strain[i] = Math.max(0, far - may(most)) / leg.length;
        const holds = feet.held[i];
        if (holds < 0.001) return; // (it goes with the body, as its clip has it)
        if (holds < 0.999) goesWith(stand, leg.bones[leg.bones.length - 1], holds);
        const lets = holds / FEET.lets;
        if (lets < 1) [...leg.bones, ...leg.below].forEach((b, k) => clips4.set(pose.rot.subarray(b * 4, b * 4 + 4), k * 4));
        reach(model, pose, stand, leg, hinges[i], ankle[0], ankle[1], ankle[2], turn, 0, most, 1 - (1 - L[2]) * holds); // (and the less it is held the straighter it may be, as its clip has it)
        if (knees && Math.abs(knees[i] * knocked) > 1e-4) twist(model, pose, stand, leg, knees[i] * knocked, turn, 0);
        keepToes(model, pose, stand, leg, rolls[i]);
        if (lets < 1) goesOver(pose, stand, leg, lets);
      });
    },
  };
}
