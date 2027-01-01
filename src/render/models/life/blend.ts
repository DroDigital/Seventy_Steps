/**
 * One clip gone over to from another (docs/BOSS_MOTION.md). What the pose last drawn is off the new one is taken away over a moment, as
 * render/inertia.ts does it (the least jerk from where it is, as it goes, to nothing), but with the speed of both poses: an arm that swung
 * goes on a little and comes back, as the weight of it must, and a leg that is wanted in the middle of a step starts from rest. How far
 * anything goes past the new pose is held to `BLEND.past`: what is quicker than that allows is stopped sooner. A size is held harder
 * (`BLEND.swells`): what comes out of nothing in five frames, as the globes of Yog-Sothoth do in his last phase, would go on to several times
 * itself, or through nothing and out again inside out (till 2027-01-01 it did). Pure numbers, no Three.js.
 */

import { BLEND } from '../../../data/motion/motionTuning';
import { MORPHS_MOST } from '../modelMorphs';
import type { Pose } from '../modelPose';
import { product, turnOf, vectorOf } from './stand';

export interface Blend {
  /**
   * Takes up what is under way. `was` and `before`: the two poses last played, `is`: the new one now, and `next`: that a picture on (null:
   * it hardly moves), `dt` seconds apart each; `over`: the seconds bone `b` takes, and `slides`: those of all that is no turn (an offset, a swell, a morph).
   */
  take(was: Pose, before: Pose, is: Pose, next: Pose | null, dt: number, over: (b: number) => number, slides: number): void;
  /** What is left of it laid on `pose`, a picture on from the last. */
  lay(pose: Pose, dt: number): void;
  /** Nothing is under way. */
  stop(): void;
}

const PAST = 0.17; // how far past the end the least jerk carries a thing, of its speed times the time it is given

/** The speed (times its time) a size `e` off the new one may go on at: so that it goes past neither of the two by more than `BLEND.swells`. */
const held = (v: number, e: number): number => {
  const [on, back] = [BLEND.swells / PAST, (BLEND.swells + Math.abs(e)) / PAST]; // (on, away from the new size; and back to it)
  return e < 0 ? Math.max(-on, Math.min(back, v)) : Math.max(-back, Math.min(on, v));
};

/** What is left at `s` (0 to 1) of an error `e` whose speed times its time is `v`. */
const left = (e: number, v: number, s: number): number => {
  const c = s * s * s;
  return e * (1 - c * (10 - s * (15 - 6 * s))) + v * (s - c * (6 - s * (8 - 3 * s)));
};

const D = new Float32Array(4);
const V = new Float32Array(3);
const W = new Float32Array(3);
const O = new Float32Array(3);

/** The turn from `b` to `a` at `o` of two poses, as a rotation vector, into `out`. */
function apart(a: Float32Array, b: Float32Array, o: number, out: Float32Array): void {
  product(D, 0, a[o], a[o + 1], a[o + 2], a[o + 3], -b[o], -b[o + 1], -b[o + 2], b[o + 3]);
  vectorOf(D, 0, out, 0);
}

export function createBlend(bones: number): Blend {
  const [off, going] = [new Float32Array(bones * 3), new Float32Array(bones * 3)]; // each bone's turn off the new pose, and how fast that was changing (times its time)
  const lasts = new Float32Array(bones); // the seconds it takes
  const parts = bones * 6 + MORPHS_MOST;
  const [slid, sliding] = [new Float32Array(parts), new Float32Array(parts)];
  let slidesFor = 0;
  let longest = 0;
  let since = Infinity;

  /** The seconds a thing `far` off and changing at `fast` may take, of `most`: no more than carries it so far past, and never less than two pictures. */
  const time = (far: number, fast: number, most: number, past: number): number => Math.max(Math.min(most, 2 / 60), Math.min(most, (past + far) / Math.max(1e-6, PAST * fast)));

  return {
    stop() {
      since = Infinity;
    },
    take(was, before, is, next, dt, over, slides) {
      const per = dt > 0 ? 1 / dt : 0;
      longest = slides;
      for (let b = 0; b < bones; b++) {
        const [r, v] = [b * 4, b * 3];
        apart(was.rot, before.rot, r, V);
        if (next) apart(next.rot, is.rot, r, W);
        else W.fill(0);
        apart(was.rot, is.rot, r, O);
        let [far, fast] = [0, 0];
        for (let c = 0; c < 3; c++) { // (as it was a picture ago, when `was` was drawn: the new pose was that much less far on)
          off[v + c] = O[c] + W[c];
          going[v + c] = (V[c] - W[c]) * per;
          far += off[v + c] ** 2;
          fast += going[v + c] ** 2;
        }
        const lasting = time(Math.sqrt(far), Math.sqrt(fast), over(b), BLEND.past);
        for (let c = 0; c < 3; c++) going[v + c] *= lasting;
        lasts[b] = lasting;
        longest = Math.max(longest, lasting);
      }
      slidesFor = slides;
      const take = (at: number, a: Float32Array, b: Float32Array, i: Float32Array, n: Float32Array | null, sizes = false): void => {
        for (let k = 0; k < i.length; k++) {
          const on = n ? n[k] - i[k] : 0;
          slid[at + k] = a[k] - i[k] + on;
          const going = (a[k] - b[k] - on) * per * slides;
          sliding[at + k] = sizes ? held(going, slid[at + k]) : going;
        }
      };
      take(0, was.pos, before.pos, is.pos, next?.pos ?? null);
      take(bones * 3, was.scl, before.scl, is.scl, next?.scl ?? null, true);
      take(bones * 6, was.morph, before.morph, is.morph, next?.morph ?? null, true);
      since = 0;
    },
    lay(pose, dt) {
      if (since >= longest) return;
      since += dt;
      for (let b = 0; b < bones; b++) {
        const s = since / lasts[b];
        if (s >= 1) continue;
        const [r, v] = [b * 4, b * 3];
        turnOf(D, 0, left(off[v], going[v], s), left(off[v + 1], going[v + 1], s), left(off[v + 2], going[v + 2], s));
        product(pose.rot, r, D[0], D[1], D[2], D[3], pose.rot[r], pose.rot[r + 1], pose.rot[r + 2], pose.rot[r + 3]);
      }
      const s = since / slidesFor;
      if (s >= 1) return;
      const lay = (at: number, into: Float32Array): void => {
        for (let k = 0; k < into.length; k++) into[k] += left(slid[at + k], sliding[at + k], s);
      };
      lay(0, pose.pos);
      lay(bones * 3, pose.scl);
      for (let k = 0; k < pose.scl.length; k++) pose.scl[k] = Math.max(0, pose.scl[k]);
      lay(bones * 6, pose.morph);
    },
  };
}
