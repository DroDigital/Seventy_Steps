/**
 * What a blow throws (docs/BOSS_MOTION.md): every joint between the place it landed on and the hips is turned by it, by the leverage it
 * has there against the weight that hangs from the joint. So a forearm is flung, a head is whipped aside and a trunk gives, the struck
 * part first and what bears it after, each coming back at its own pace; and what hangs from the struck part is left behind by it. Each
 * joint is a weight on a spring about where its clip has it. Pure numbers, no Three.js.
 */

import { THROW } from '../../../data/motion/woundTuning';
import type { CreatureModel } from '../modelFormat';
import type { Made } from './made';
import { massesOf } from './mass';
import type { Riders } from './ride';
import { placeOn, type Lay, type Stand } from './stand';

const DEG = Math.PI / 180;
const STEP = 1 / 120;
const TRUNK = 0.022; // how hard a man's trunk, with all it bears, is to turn about his hips (mass.ts)
const FINGER = 1e-6; // and a finger

interface Due { bone: number; x: number; y: number; z: number; in: number }

export interface Thrown {
  off: Float32Array; // how far each joint is off its clip, a rotation vector about the body's axes
  v: Float32Array;
  w: Float32Array; // how stiffly it is held, radians a second
  damp: Float32Array;
  live: number[]; // those that are off at all
  on: Uint8Array;
  due: Due[]; // what the shock has not come to yet
}

export function createThrown(model: CreatureModel, root: number, { turns }: Made): Thrown {
  const n = model.bones.length;
  const [w, damp] = [new Float32Array(n), new Float32Array(n)];
  const all = Math.log(TRUNK / FINGER);
  for (let i = 0; i < n; i++) {
    const light = Math.max(1e-9, TRUNK / Math.max(1e-9, turns[i]));
    const hz = Math.min(THROW.within[1], Math.max(THROW.within[0], THROW.hz * light ** THROW.light));
    w[i] = (2 * Math.PI * hz) / root;
    const [heavy, small] = THROW.damp;
    damp[i] = heavy + (small - heavy) * Math.min(1, Math.max(0, Math.log(light) / all));
  }
  return { off: new Float32Array(n * 3), v: new Float32Array(n * 3), w, damp, live: [], on: new Uint8Array(n), due: [] };
}

/** How fast a spring of the damping `z` that comes back at `w` has to be thrown to come one unit off. */
export const flung = (w: number, z: number): number => {
  if (z >= 0.999) return w * Math.E;
  const s = Math.sqrt(1 - z * z);
  return w * Math.exp((z / s) * Math.acos(z));
};

function kick(t: Thrown, bone: number, x: number, y: number, z: number, wait: number): void {
  t.due.push({ bone, x, y, z, in: wait });
}

/** What a wound throws, and how hard. */
export interface Push {
  bone: number; // the first joint it turns
  at: readonly [number, number, number]; // where it landed, in the body's space
  way: readonly [number, number, number]; // the way it drove, a unit vector
  hard: number; // against a plain blow on a man
  passes: number; // seconds the shock takes from joint to joint
  bears: (bone: number) => number; // how much of it each joint has to bear (1: all)
  turns: Float32Array; // how hard each is to turn (made.ts)
  feet?: Riders | null; // and what is turned not at its joint but where it stands in the skin (ride.ts)
}

/** What is left of `v` where no more than `most` of it can be: it comes to that little by little. */
const kept = (v: number, most: number): number => (v > 1e-6 ? (most * Math.tanh(v / most)) / v : 1);

const F = new Float32Array(3);

/** Throws every joint from `push.bone` up to `top` (with it), but those `held` says are not free; `spared`: those that already follow by themselves. */
export function throwBy(t: Thrown, model: CreatureModel, stand: Stand, push: Push, top: number, held: (bone: number) => boolean, spared: (bone: number) => boolean): void {
  const { reach } = massesOf(model);
  const { at, way, hard, turns } = push;
  const { p } = stand;
  const joints: Due[] = [];
  let [turned, gone, wait] = [0, 0, 0];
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
        joints.push({ bone: b, x: (x / lever) * angle, y: (y / lever) * angle, z: (z / lever) * angle, in: wait });
        turned += angle;
        gone += (angle * reach[b]) / model.height;
      }
      wait += push.passes;
    }
    if (b === top) break;
  }
  // (many light joints in a row share what one would take alone, and the end of them all goes no further than flesh lets it)
  const share = kept(turned, THROW.whole * DEG) * kept(gone, THROW.furthest);
  joints.forEach(({ bone, x, y, z, in: comes }, k) => {
    kick(t, bone, x * share, y * share, z * share, comes);
    if (k > 0) return;
    model.bones.forEach((c, i) => { // what hangs from the struck joint is left behind
      if (c.parent !== bone || held(i) || spared(i)) return;
      const lags = -THROW.lags * share;
      kick(t, i, x * lags, y * lags, z * lags, 0);
      model.bones.forEach((d, j) => {
        if (d.parent === i && !held(j) && !spared(j)) kick(t, j, x * lags * 0.6, y * lags * 0.6, z * lags * 0.6, push.passes);
      });
    });
  });
}

/** `dt` on; `back`, `damp`: how much quicker than its weight has it this body comes back, and how much sooner it is still. */
export function stepThrown(t: Thrown, dt: number, back: number, damp: number): void {
  for (let i = t.due.length - 1; i >= 0; i--) {
    const d = t.due[i];
    if ((d.in -= dt) > 0) continue;
    const by = flung(t.w[d.bone] * back, Math.min(1, t.damp[d.bone] * damp));
    const o = d.bone * 3;
    t.v[o] += d.x * by;
    t.v[o + 1] += d.y * by;
    t.v[o + 2] += d.z * by;
    if (!t.on[d.bone]) {
      t.on[d.bone] = 1;
      t.live.push(d.bone);
    }
    t.due.splice(i, 1);
  }
  if (!t.live.length || dt <= 0) return;
  const steps = Math.ceil(dt / STEP);
  const h = dt / steps;
  const most = THROW.most * 1.35 * DEG;
  for (let k = t.live.length - 1; k >= 0; k--) {
    const b = t.live[k];
    const [w, z] = [t.w[b] * back, Math.min(1, t.damp[b] * damp)];
    const o = b * 3;
    let far = 0;
    let fast = 0;
    for (let c = 0; c < 3; c++) {
      let [x, v] = [t.off[o + c], t.v[o + c]];
      for (let s = 0; s < steps; s++) {
        v += (-w * w * x - 2 * z * w * v) * h;
        x += v * h;
      }
      [t.off[o + c], t.v[o + c]] = [x, v];
      far += x * x;
      fast += v * v;
    }
    far = Math.sqrt(far);
    if (far > most) for (let c = 0; c < 3; c++) [t.off[o + c], t.v[o + c]] = [(t.off[o + c] * most) / far, t.v[o + c] * 0.6];
    if (far < 2e-4 && fast < 1e-4) {
      for (let c = 0; c < 3; c++) t.off[o + c] = t.v[o + c] = 0;
      t.on[b] = 0;
      t.live.splice(k, 1);
    }
  }
}

export function layThrown(t: Thrown, lay: Lay, amount: number): void {
  for (const b of t.live) for (let c = 0; c < 3; c++) lay.turn[b * 3 + c] += t.off[b * 3 + c] * amount;
}

export function stillThrown(t: Thrown): void {
  t.off.fill(0);
  t.v.fill(0);
  t.on.fill(0);
  t.live.length = 0;
  t.due.length = 0;
}
