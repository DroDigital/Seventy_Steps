/**
 * What a blow throws (docs/BOSS_MOTION.md): every joint between the place it landed on and the hips is turned by it, by the leverage it
 * has there against the weight that hangs from the joint. So a forearm is flung, a head is whipped aside and a trunk gives, the struck
 * part first and what bears it after, each coming back at its own pace; and what hangs from the struck part is left behind by it. Each
 * joint is a weight on a spring about where its clip has it, driven off at once and then let go (jolt.ts). Pure numbers, no Three.js.
 */

import { JOLT, THROW } from '../../../data/motion/woundTuning';
import type { CreatureModel } from '../modelFormat';
import { createJolts, jolt, joltedBy, stepJolts, stillJolts, type Jolts } from './jolt';
import type { Made } from './made';
import { massesOf } from './mass';
import type { Riders } from './ride';
import { placeOn, type Lay, type Stand } from './stand';

const DEG = Math.PI / 180;
const TRUNK = 0.022; // how hard a man's trunk, with all it bears, is to turn about his hips (mass.ts)
const FINGER = 1e-6; // and a finger
const SOON = [1, 1, 0.5] as const; // how much of what each joint does for the place is there in time, the nearest first: it is those that give for it to go as far as it is to

interface Due { bone: number; x: number; y: number; z: number; in: number; over: number; stays: number }

export interface Thrown {
  joints: Jolts; // how far each joint is off its clip, a rotation vector about the body's axes
  w: Float32Array; // how stiffly it is held, radians a second
  damp: Float32Array;
  over: Float32Array; // seconds in which a blow on it drives it off...
  most: Float32Array; // ...and how far it gives for the place that was struck to be seen to go, radians
  due: Due[]; // what the shock has not come to yet
}

export function createThrown(model: CreatureModel, root: number, { turns }: Made): Thrown {
  const n = model.bones.length;
  const [w, damp, over, most] = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const all = Math.log(TRUNK / FINGER);
  const slow = Math.max(1, root) ** JOLT.size;
  for (let i = 0; i < n; i++) {
    const light = Math.max(1e-9, TRUNK / Math.max(1e-9, turns[i]));
    const hz = Math.min(THROW.within[1], Math.max(THROW.within[0], THROW.hz * light ** THROW.light));
    w[i] = (2 * Math.PI * hz) / root;
    const small = Math.min(1, Math.max(0, Math.log(light) / all)); // (0: a trunk, 1: a finger)
    damp[i] = THROW.damp[0] + (THROW.damp[1] - THROW.damp[0]) * small;
    over[i] = JOLT.over * (1 + (slow - 1) * (1 - small) ** 2);
    const trunk = JOLT.bends[1] / Math.max(1, root * root);
    most[i] = (trunk + (JOLT.bends[0] - trunk) * Math.min(1, 1.4 * small)) * DEG;
  }
  return { joints: createJolts(n), w, damp, over, most, due: [] };
}

/** How fast a spring of the damping `z` that comes back at `w` has to be thrown to come one unit off. */
export const flung = (w: number, z: number): number => {
  if (z >= 0.999) return w * Math.E;
  const s = Math.sqrt(1 - z * z);
  return w * Math.exp((z / s) * Math.acos(z));
};

/** What a wound throws, and how hard. */
export interface Push {
  bone: number; // the first joint it turns
  at: readonly [number, number, number]; // where it landed, in the body's space
  way: readonly [number, number, number]; // the way it drove, a unit vector
  hard: number; // against a plain blow on a man
  goes: number; // metres: how far that place is to go along that way at the least, if its joints let it
  passes: number; // seconds the shock takes from joint to joint
  stays: number; // seconds what was struck is held off by it
  bears: (bone: number) => number; // how much of it each joint has to bear (1: all)
  turns: Float32Array; // how hard each is to turn (made.ts)
  feet?: Riders | null; // and what is turned not at its joint but where it stands in the skin (ride.ts)
}

/** What is left of `v` where no more than `most` of it can be: it comes to that little by little. */
const kept = (v: number, most: number): number => (v > 1e-6 ? (most * Math.tanh(v / most)) / v : 1);

const F = new Float32Array(3);

interface Joint { bone: number; lever: number; x: number; y: number; z: number; angle: number; in: number; over: number }

/** Throws every joint from `push.bone` up to `top` (with it), but those `held` says are not free; `spared`: those that already follow by themselves. How far short that leaves the place of `push.goes`, metres. */
export function throwBy(t: Thrown, model: CreatureModel, stand: Stand, push: Push, top: number, held: (bone: number) => boolean, spared: (bone: number) => boolean): number {
  const { reach } = massesOf(model);
  const { at, way, hard, turns, stays } = push;
  const { p } = stand;
  const joints: Joint[] = [];
  let [turned, gone, wait, further] = [0, 0, 0, 1];
  for (let b = push.bone; b >= 0; b = model.bones[b].parent) {
    if (!held(b)) {
      const stands = push.feet?.list.find((r) => r.bone === b);
      if (stands) placeOn(model, stand, b, stands.round, F, 0);
      else F.set(p.subarray(b * 3, b * 3 + 3));
      const [lx, ly, lz] = [at[0] - F[0], at[1] - F[1], at[2] - F[2]];
      const [x, y, z] = [ly * way[2] - lz * way[1], lz * way[0] - lx * way[2], lx * way[1] - ly * way[0]];
      const lever = Math.hypot(x, y, z);
      if (lever > 1e-6) {
        const gives = (THROW.gives * hard * lever) / model.height / Math.max(1e-7, turns[b]);
        const angle = ((THROW.most * DEG * gives) / (1 + gives)) * push.bears(b) * (stands ? THROW.stands : 1);
        joints.push({ bone: b, lever, x: x / lever, y: y / lever, z: z / lever, angle, in: wait, over: t.over[b] * further });
        turned += angle;
        gone += (angle * reach[b]) / model.height;
        further += JOLT.further;
      }
      wait += push.passes;
    }
    if (b === top) break;
  }
  // (many light joints in a row share what one would take alone, and the end of them all goes no further than flesh lets it)
  const share = kept(turned, THROW.whole * DEG) * kept(gone, THROW.furthest);
  let short = push.goes;
  let room = Math.max(0, THROW.furthest - gone * share) * model.height;
  joints.forEach((j, k) => {
    j.angle *= share;
    short -= j.angle * j.lever * (SOON[k] ?? 0);
  });
  for (const [k, soon] of SOON.entries()) { // (and where that is too little to be seen, those nearest the place give further, the first of them first)
    const j = joints[k];
    if (!j || short <= 0) break;
    const has = Math.min(1, j.lever / (JOLT.lever * model.height)); // (a blow in the middle of the breast does not wring the breast round)
    const more = Math.min(Math.max(0, t.most[j.bone] * has * push.bears(j.bone) - j.angle), short / j.lever, room / Math.max(1e-6, reach[j.bone]));
    j.angle += more;
    short -= more * j.lever * soon;
    room -= more * reach[j.bone];
  }
  const kick = (bone: number, { x, y, z, angle }: Joint, much: number, wait: number, over: number): void => {
    t.due.push({ bone, x: x * angle * much, y: y * angle * much, z: z * angle * much, in: wait, over, stays });
  };
  joints.forEach((j, k) => {
    kick(j.bone, j, 1, j.in, j.over);
    if (k > 0) return;
    model.bones.forEach((c, i) => { // what hangs from the struck joint is left behind
      if (c.parent !== j.bone || held(i) || spared(i)) return;
      kick(i, j, -THROW.lags, 0, j.over);
      model.bones.forEach((d, n) => {
        if (d.parent === i && !held(n) && !spared(n)) kick(n, j, -THROW.lags * 0.6, push.passes, j.over);
      });
    });
  });
  return Math.max(0, short);
}

/** `dt` on; `back`, `damp`: how much quicker than its weight has it this body comes back, and how much sooner it is still. */
export function stepThrown(t: Thrown, dt: number, back: number, damp: number): void {
  for (let i = t.due.length - 1; i >= 0; i--) {
    const d = t.due[i];
    if ((d.in -= dt) > 0) continue;
    jolt(t.joints, d.bone, d.x, d.y, d.z, d.over, d.stays);
    t.due.splice(i, 1);
  }
  stepJolts(t.joints, dt, (b) => [t.w[b] * back, Math.min(1, t.damp[b] * damp)], THROW.most * 1.35 * DEG);
}

export function layThrown({ joints }: Thrown, lay: Lay, amount: number): void {
  for (const b of joints.live) for (let c = 0; c < 3; c++) lay.turn[b * 3 + c] += joltedBy(joints, b, c) * amount;
}

export function stillThrown(t: Thrown): void {
  stillJolts(t.joints);
  t.due.length = 0;
}
