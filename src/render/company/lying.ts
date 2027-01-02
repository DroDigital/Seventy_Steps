/**
 * The investigator on his back at the Elder Sign, and how he sits up (2027-01-02; docs/OUTSIDENESS.md 8.3, V): out flat, one knee drawn up; then his head comes up before anything else, an
 * elbow goes under him and after it a hand, he sits with his legs out before him, and gets a knee under him, from which he rises as he does from every rest (poses.ts). Laid over the pose he
 * has on that knee, joint by joint, no two of them at the same time. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import { poseJoints } from '../poseBlend';

/** How far he is up: 0 on his back, 1 sitting, 2 on the knee he had before; null, nobody lies. */
let up: number | null = null;
export const setLying = (u: number | null): void => void (up = u);

type Turn = readonly [x: number, y: number, z: number];
type Joint = 'body' | 'torso' | 'head' | 'armR' | 'armL' | 'elbowR' | 'elbowL' | 'handR' | 'handL' | 'legR' | 'legL' | 'kneeR' | 'kneeL' | 'footR' | 'footL';
type Stand = Readonly<Record<Joint, Turn>>;

const LOW = 0.17; // metres his hips are off the ground, lying and sitting
const FLAT: Stand = {
  body: [-1.5, 0, 0.05], torso: [0.03, 0.05, 0], head: [0.12, 0.34, 0], armR: [0.12, 0, -0.62], armL: [-0.25, 0, 0.42], elbowR: [-0.35, 0, 0], elbowL: [-1.25, 0, 0], handR: [-0.1, 0, 0], handL: [0.15, 0, 0],
  legR: [-0.62, 0, -0.06], legL: [-0.05, 0, 0.12], kneeR: [1.12, 0, 0], kneeL: [0.12, 0, 0], footR: [-0.35, 0, 0], footL: [0.35, 0, 0],
};
/** On an elbow, on the way. */
const PROPPED: Stand = {
  body: [-1.05, 0.16, 0.12], torso: [0.22, 0.1, 0.05], head: [0.42, 0.2, 0], armR: [0.75, 0, -0.3], armL: [-0.55, 0, 0.3], elbowR: [-1.45, 0, 0], elbowL: [-0.8, 0, 0], handR: [0, 0, 0], handL: [0.1, 0, 0],
  legR: [-0.85, 0, -0.06], legL: [-0.42, 0, 0.12], kneeR: [1.15, 0, 0], kneeL: [0.18, 0, 0], footR: [-0.25, 0, 0], footL: [0.3, 0, 0],
};
const SITS: Stand = {
  body: [-0.3, 0.1, 0.04], torso: [0.3, 0.06, 0.03], head: [0.22, 0.3, 0], armR: [0.62, 0, -0.34], armL: [-0.75, 0, 0.14], elbowR: [-0.12, 0, 0], elbowL: [-0.72, 0, 0], handR: [0.7, 0, 0], handL: [0.1, 0, 0],
  legR: [-1.65, 0, -0.1], legL: [-1.22, 0, 0.14], kneeR: [1.3, 0, 0], kneeL: [0.2, 0, 0], footR: [-0.05, 0, 0], footL: [0.2, 0, 0],
};
const WAY: readonly (readonly [at: number, stand: Stand])[] = [[0, FLAT], [0.5, PROPPED], [1, SITS]];

/** How much sooner (or later) than the rest of him each goes. */
const SOON: Readonly<Record<Joint, number>> = { head: 0.16, torso: 0.07, armR: 0.1, elbowR: 0.1, handR: 0.06, body: 0, armL: -0.05, elbowL: -0.09, handL: -0.12, legR: -0.02, kneeR: -0.05, legL: -0.07, kneeL: -0.1, footR: -0.1, footL: -0.14 };
const JOINTS = Object.keys(SOON) as Joint[];
const smooth = (x: number): number => Math.max(0, Math.min(1, x)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, x)));

const [a, b, knee, none, e] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler()];
const of = (s: Stand, j: Joint, q: THREE.Quaternion): THREE.Quaternion => q.setFromEuler(e.set(s[j][0], s[j][1], s[j][2], 'YXZ'));

/** Lays him down over the pose he was given, as far as he is down. */
export function layDown(f: Figure): void {
  if (up === null || up >= 2) return;
  const own = new Set<THREE.Object3D>();
  for (const j of JOINTS) {
    const o = f[j] as THREE.Object3D | undefined;
    if (!o) continue;
    own.add(o);
    const at = Math.max(0, Math.min(2, up + SOON[j] * Math.sin((Math.PI * up) / 2)));
    knee.copy(o.quaternion);
    if (at >= 1) {
      o.quaternion.slerpQuaternions(of(SITS, j, a), knee, smooth(at - 1));
      continue;
    }
    const k = at < WAY[1]![0] ? 0 : 1;
    const [[from, one], [till, other]] = [WAY[k]!, WAY[k + 1]!];
    o.quaternion.slerpQuaternions(of(one, j, a), of(other, j, b), smooth((at - from) / (till - from)));
  }
  const rest = 1 - smooth(up - 1);
  for (const o of poseJoints(f)) if (!own.has(o)) o.quaternion.slerp(none, rest * 0.7);
  f.body.position.set(f.body.position.x * (1 - rest), LOW * rest + f.body.position.y * (1 - rest), f.body.position.z * (1 - rest));
}
