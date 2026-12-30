/**
 * The picture as the investigator is struck, by the place of the blow (docs/IMPACT.md §4; render only): the lens pushed the way he is thrown, on a spring that brings it back: over to one side for
 * a head, an arm or a leg, down with him for his belly or a knee, on after him for his back. Then what stays of it: a blow on the head leaves the picture swimming a moment (`daze`, which the
 * FX controller hands to computeFx), one in the belly a lens that rises and sinks with the breath he is getting back. It never shakes, and it is slow to nothing: a foe's next blow is always seen.
 */

import * as THREE from 'three';
import { STRUCK_VIEW as V } from '../data/struckTuning';
import { FEEL } from './feel';
import { struckHimReader, type StruckHim } from './struckHim';

export interface StruckView {
  /** Reads what struck him since the last frame, and moves the lens over what has set it; `time` is render seconds. */
  update(camera: THREE.Camera, time: number): void;
  /** 0..1: how far his head swims now. */
  readonly daze: number;
}

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const mix = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;
const kindOf = (z: StruckHim['zone']): keyof typeof V.kicks => (z === 'armR' || z === 'armL' ? 'arm' : z === 'legR' || z === 'legL' ? 'leg' : z);

/** How far a swimming head is gone `t` seconds after a blow that leaves it so for `seconds`. */
export const dazeAt = (t: number, seconds: number): number => (t < 0 || t >= seconds ? 0 : Math.min(1, t / V.daze.rise) * (1 - t / seconds) ** 1.6);

export function createStruckView(): StruckView {
  const read = struckHimReader();
  const x = new Float64Array(5); // the lens: metres across, up and along the world; radians of roll and of pitch
  const v = new Float64Array(5);
  let last = -1;
  let head = { at: -Infinity, k: 0, seconds: 1 };
  let wind = { at: -Infinity, k: 0 };
  let daze = 0;
  const [right, turn, axis] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];

  function take(s: StruckHim, time: number): void {
    const w = clamp01(s.weight);
    const k = (V.light + (1 - V.light) * w) * (s.guarded ? V.guarded : 1);
    const kick = V.kicks[kindOf(s.zone)];
    const across = s.dir.x * right.x + s.dir.z * right.z; // + : it goes to the right of the picture
    v[0] += s.dir.x * kick.along * k;
    v[1] -= kick.down * k;
    v[2] += s.dir.z * kick.along * k;
    v[3] -= Math.sign(across) * Math.sqrt(Math.abs(across)) * kick.roll * k; // (his head goes over the way the blow does: the picture tips with him)
    v[4] -= kick.pitch * k;
    if (s.guarded) return;
    if (s.zone === 'head' && w >= V.daze.from) head = { at: time, k: Math.max(w, daze), seconds: mix(V.daze.seconds, w) };
    if (s.zone === 'belly' && w >= V.breath.from) wind = { at: time + mix(V.breath.after, w), k: w };
  }

  return {
    get daze() {
      return daze;
    },
    update(camera, time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      for (const s of read(time)) take(s, time);
      const n = Math.max(1, Math.ceil(dt * 240));
      const w = 2 * Math.PI * V.hz;
      let still = true;
      for (let i = 0; i < 5; i++) {
        for (let k = 0; k < n; k++) {
          v[i] += (-w * w * x[i] - 2 * V.damping * w * v[i]) * (dt / n);
          x[i] += v[i] * (dt / n);
        }
        if (Math.abs(x[i]) > 1e-5 || Math.abs(v[i]) > 1e-4) still = false;
      }
      if (still) (x.fill(0), v.fill(0));
      daze = head.k * dazeAt(time - head.at, head.seconds);
      const t = time - wind.at;
      const drawing = t >= 0 && t < V.breath.seconds ? wind.k * (1 - t / V.breath.seconds) ** 1.4 : 0;
      const g = FEEL.shake;
      if (g <= 0 || (still && !daze && !drawing)) return;
      const held = (value: number, most: number): number => most * Math.tanh(value / most) * g;
      const breath = drawing ? Math.sin(2 * Math.PI * V.breath.hz * t) * drawing : 0;
      camera.position.x += held(x[0], V.most.move);
      camera.position.y += held(x[1], V.most.move) + V.breath.heave * breath * g;
      camera.position.z += held(x[2], V.most.move);
      const swim = daze ? V.daze.sway * daze * Math.sin(2 * Math.PI * V.daze.hz * (time - head.at) + 0.6) * g : 0;
      camera.quaternion.multiply(turn.setFromAxisAngle(axis.set(0, 0, 1), held(x[3], V.most.turn) + swim));
      camera.quaternion.multiply(turn.setFromAxisAngle(axis.set(1, 0, 0), held(x[4], V.most.turn) + V.breath.nod * breath * g));
    },
  };
}
