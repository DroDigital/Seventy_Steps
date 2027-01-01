/**
 * Small hands that go along on the ground of themselves (docs/BOSS_MOTION.md; the author, 2026-12-28: "make sure the bosses feet/grounding
 * never slides even when it turns on the spot"). Under the hem of the Crawling Chaos a dozen of them lie, that hang on no arm: his clips
 * have each of them pat about its place, and that place was carried over the floor with him, so that they slid on it like coasters. A
 * hand that lies on the ground stays where it was laid now. When the body has gone on, or come round, further than it lies from its place
 * under the hem, it is taken up, knuckles first, and put down ahead by as much: no two that lie side by side at once, as a crab goes. And
 * where the body does nothing but stand, each follows what little its clip has it wander in steps of its own. Pure numbers, no Three.js;
 * nothing is allocated a frame.
 */

import { SCUTTLE } from '../../../data/motion/motionTuning';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { near, smooth } from './drift';
import { wrap, type Went } from './pace';
import { underneath } from './rig';
import { product, putBone, solveBone, type Stand } from './stand';

/** One of them. */
interface Hand {
  bone: number;
  digits: readonly number[]; // what goes with it, in the order it is solved in
  long: number; // how far its skin goes from its joint, metres
  out: readonly [left: number, ahead: number]; // which way it points, at rest
  at: [x: number, z: number, yaw: number]; // where it lies, and how far round, by the way the body faces
  from: [x: number, z: number, yaw: number]; // where it was taken up
  step: number; // how far through a step it is, 0 to 1; less than nought: it lies
  over: number; // the seconds that takes
  high: number; // how high it is taken, metres
  waits: number; // seconds until it goes after its clip again, at rest
}

export interface Scuttle {
  /** `whole`: it is about something its whole body goes into; `dies`: it falls dead, and takes no more steps; `amount`: none of this, up in the air. */
  lay(pose: Pose, clip: Stand, stand: Stand, on: { went: Went; dt: number; fresh: boolean; dies: boolean; amount: number }): void;
}

/** How far the skin that hangs on any of `of` goes from the joint of the first of them. */
function longOf({ bones, lods: [skin] }: CreatureModel, of: readonly number[]): number {
  const { at } = bones[of[0]];
  let long = 0;
  for (let v = 0; v < skin.verts; v++) for (let k = 0; k < 4; k++) {
    if (skin.weights[v * 4 + k] > 127 && of.includes(skin.bones[v * 4 + k])) long = Math.max(long, Math.hypot(...at.map((c, a) => skin.pos[v * 3 + a] - c)));
  }
  return long;
}

/** The turn at `o` of `q` brought `k` of the way to `to`. */
function toward(q: Float32Array, o: number, to: ArrayLike<number>, k: number): void {
  const same = q[o] * to[0] + q[o + 1] * to[1] + q[o + 2] * to[2] + q[o + 3] * to[3] < 0 ? -k : k;
  let n = 0;
  for (let c = 0; c < 4; c++) n += (q[o + c] = q[o + c] * (1 - k) + to[c] * same) ** 2;
  n = 1 / (Math.sqrt(n) || 1);
  for (let c = 0; c < 4; c++) q[o + c] *= n;
}

/** The hands `which` names in `model`; `root`: the time its size takes, against a man's. */
export function createScuttle(model: CreatureModel, which: RegExp, root: number): Scuttle | null {
  const { bones, height } = model;
  const hands = bones.flatMap((b, bone): Hand[] => {
    if (!which.test(b.name)) return [];
    const digits = underneath(model, bone);
    const tip = digits.length ? [0, 2].map((c) => digits.reduce((sum, i) => sum + bones[i].at[c], 0) / digits.length - b.at[c]) : [b.at[0], b.at[2]];
    const wide = Math.hypot(tip[0], tip[1]) || 1;
    return [{ bone, digits, long: longOf(model, [bone, ...digits]), out: [tip[0] / wide, tip[1] / wide], at: [0, 0, 0], from: [0, 0, 0], step: -1, over: 1, high: 0, waits: 0 }];
  });
  if (!hands.length) return null;
  const ring = hands.map((_, i) => i).sort((a, b) => Math.atan2(bones[hands[a].bone].at[0], bones[hands[a].bone].at[2]) - Math.atan2(bones[hands[b].bone].at[0], bones[hands[b].bone].at[2])); // as they lie round it
  const beside = hands.map((_, i) => [1, ring.length - 1].map((by) => hands[ring[(ring.indexOf(i) + by) % ring.length]]));
  const [reach, turns, lift] = [SCUTTLE.reach * height, SCUTTLE.turns * (Math.PI / 180), SCUTTLE.lift * height];
  const Q = new Float32Array(4);
  const pace = [0, 0, 0]; // how fast the body goes: to its left, ahead, round
  let live = false;
  let [clock, eased] = [0, 1]; // seconds; and how far the body stands

  return {
    lay(pose, clip, stand, { went, dt, fresh, dies, amount }) {
      if (fresh || amount < 1e-3) live = false;
      const [c, s] = [Math.cos(went.yaw), Math.sin(went.yaw)];
      if (dt > 0) [went.left, went.ahead, went.yaw].forEach((by, k) => (pace[k] += (by / dt - pace[k]) * (live ? near(SCUTTLE.evens, dt) : 1)));
      const [left, ahead, spin] = pace;
      const goes = Math.hypot(left, ahead) > SCUTTLE.still * height || Math.abs(spin) > 0.2;
      clock += dt / root;
      eased += ((goes || dies ? 0 : 1) - eased) * near(0.15 * root, dt);
      let up = 0;
      for (const hand of hands) if (hand.step >= 0) up++;
      for (let i = 0; i < hands.length; i++) {
        const hand = hands[i];
        const { bone, digits, at, from } = hand;
        const o = bone * 3;
        const [hx, hz] = [clip.p[o], clip.p[o + 2]]; // (its place under the body, as its clip has that)
        const hy = 2 * Math.atan2(clip.q[bone * 4 + 1], clip.q[bone * 4 + 3]);
        if (!live) {
          [at[0], at[1], at[2], hand.step, hand.waits] = [hx, hz, hy, -1, SCUTTLE.rests * ((i * 0.618) % 1)];
        } else for (const p of hand.step >= 0 ? [at, from] : [at]) { // where it was, now that the body has gone on and come round
          const [x, z] = p;
          p[0] = x * c - z * s - went.left;
          p[1] = x * s + z * c - went.ahead;
          p[2] = wrap(p[2] - went.yaw);
        }
        const [vx, vz] = [left + spin * hz, ahead - spin * hx]; // how fast the ground goes by under its place
        const fast = Math.hypot(vx, vz);
        const stays = Math.min(SCUTTLE.stays * root, reach / Math.max(1e-3, fast), turns / Math.max(1e-3, Math.abs(spin))); // (and for how long it may lie, set down as far ahead as it is left behind)
        const [offX, offZ] = [at[0] - hx, at[1] - hz];
        const early = offX * vx + offZ * vz > 0 ? SCUTTLE.early : 0; // (laid ahead of its place it waits for that to come up to it)
        const round = wrap(at[2] - hy);
        const wrung = round * spin > 0 ? SCUTTLE.early : 0;
        const off = Math.max(Math.hypot(offX, offZ) / reach - early, Math.abs(round) / turns - wrung);
        if (hand.step < 0 && live && !dies) {
          hand.waits -= dt;
          const waits = beside[i].some((h) => h.step >= 0);
          if (off > SCUTTLE.late || (off > 1 && !waits) || (!goes && off > SCUTTLE.wanders && hand.waits < 0 && !waits && up < SCUTTLE.most)) {
            [hand.step, hand.waits] = [0, SCUTTLE.rests * (0.5 + ((i * 0.618) % 1))];
            [from[0], from[1], from[2]] = at;
            hand.over = Math.min(SCUTTLE.over * root, Math.max(SCUTTLE.quick * root, 2 * stays));
            hand.high = lift * Math.min(1, 0.45 + 0.55 * off);
            up++;
          }
        }
        let [high, hangs] = [0, 0];
        if (hand.step >= 0) {
          hand.step += dt / hand.over;
          const u = Math.min(1, hand.step);
          const due = (1 - u) * hand.over + stays; // it is laid as far ahead of its place as that will have come to be behind it
          const w = smooth(u);
          const [tx, tz, ty] = [hx + vx * due, hz + vz * due, hy + spin * due];
          [at[0], at[1], at[2]] = [from[0] + (tx - from[0]) * w, from[1] + (tz - from[1]) * w, from[2] + wrap(ty - from[2]) * w];
          high = hand.high * Math.sqrt(4 * u * (1 - u)); // (up at once, and at once down)
          hangs = Math.sin(2 * Math.PI * u) * Math.asin(Math.min(1, high / hand.long)); // its fingers hang to the ground as it is taken up, and are held up from it as it comes down
          if (hand.step >= 1) hand.step = -1;
        }
        // and so it is drawn: no higher than it lies but in its steps, for its clip's pats are at places it has never been
        solveBone(model, pose, stand, bone);
        const rests = bones[bone].at[1];
        const lies = rests - Math.max(0, rests - clip.p[o + 1] - SCUTTLE.sinks * height); // (but as he dies, and goes down into the ground with all of them)
        stand.p[o] += (at[0] - stand.p[o]) * amount;
        stand.p[o + 1] += (lies + high - stand.p[o + 1]) * amount;
        stand.p[o + 2] += (at[1] - stand.p[o + 2]) * amount;
        // (flat on the ground as it was made, and not rocked with its clip's pats: by those its fingers would go to and fro on it)
        const [ty, by] = [at[2] / 2, hangs / 2];
        const [ax, az] = [hand.out[1] * Math.cos(at[2]) - hand.out[0] * Math.sin(at[2]), -hand.out[0] * Math.cos(at[2]) - hand.out[1] * Math.sin(at[2])]; // across it
        product(Q, 0, ax * Math.sin(by), 0, az * Math.sin(by), Math.cos(by), 0, Math.sin(ty), 0, Math.cos(ty));
        toward(stand.q, bone * 4, Q, amount);
        putBone(model, pose, stand, bone);
        digits.forEach((d, k) => { // (as they were made, for the same reason; and as it lies there one or another of them is lifted, and tapped)
          const tap = SCUTTLE.taps[1] * (Math.PI / 360) * eased * Math.max(0, Math.sin(2 * Math.PI * (clock / SCUTTLE.taps[0] + i * 0.618 + k * 0.27))) ** 6;
          const [ox, oz] = hand.out;
          Q.set([-oz * Math.sin(tap), 0, ox * Math.sin(tap), Math.cos(tap)]);
          toward(pose.rot, d * 4, Q, amount);
          solveBone(model, pose, stand, d);
        });
      }
      live = amount >= 1e-3;
    },
  };
}
