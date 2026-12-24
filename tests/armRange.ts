/**
 * What a man's arm can do, read off the figure as it stands (2026-12-23): how far his wrist is bent and his forearm turned, how far his upper arm is rolled in its shoulder, and how near his
 * hand and his elbow come to the middle of his trunk. The limits are those the clips are solved by (tools/player/motion/wrist.py: `MOST`, `rolled`); each is given as a share of its limit.
 */

import * as THREE from 'three';
import type { Figure } from '../src/render/figures';

export interface ArmRange {
  bend: number; // the wrist's two bends together: 1 is as far as it goes
  twist: number; // the forearm's turn
  roll: number; // the upper arm's, about its own length
  clear: number; // the least of his elbow, wrist and palm from the middle of his trunk: less than 1 is inside him
}

const DEG = 180 / Math.PI;
const MOST = { flex: [-50, 44], lean: [-15, 27], twist: [-78, 86] } as const;
const share = (x: number, [low, high]: readonly [number, number]): number => (x < 0 ? x / low : x / high);
const round = (a: number): number => ((((a + 180) % 360) + 360) % 360) - 180;
const smooth = (x: number): number => THREE.MathUtils.smoothstep(x, 0, 1);

/** A wrist's flexion (toward the palm), its lean (toward the little finger) and the forearm's turn (palm down), degrees. */
export function wristOf(q: THREE.Quaternion, side: 'R' | 'L'): [number, number, number] {
  const turn = new THREE.Quaternion(0, q.y, 0, q.w).normalize();
  const bend = turn.clone().invert().multiply(q);
  if (bend.w < 0) bend.set(-bend.x, -bend.y, -bend.z, -bend.w);
  const angle = 2 * Math.acos(Math.min(1, bend.w));
  const m = Math.hypot(bend.x, bend.y, bend.z) || 1;
  const way = side === 'R' ? 1 : -1;
  return [(way * DEG * angle * bend.z) / m, (DEG * angle * bend.x) / m, way * round(2 * DEG * Math.atan2(turn.y, turn.w))];
}

/** How far an upper arm is rolled inward (more than 0) or outward from the middle of what a shoulder allows where the arm points, as a share of the most. `u`: its turn on the ribs. */
export function rollOf(u: THREE.Quaternion, side: 'R' | 'L'): number {
  const d = new THREE.Vector3(0, -1, 0).applyQuaternion(u);
  const f = new THREE.Vector3(0, 0, 1).applyQuaternion(u);
  const c = -d.y;
  const k = d.x / Math.max(1 + c, 1e-6);
  const ahead = new THREE.Vector3(-d.z * k, d.z, c + d.x * k); // where the forearm would bend to, had the arm been swung there from hanging
  const across = new THREE.Vector3().crossVectors(d.clone().negate(), ahead);
  const way = side === 'R' ? 1 : -1;
  const roll = way * DEG * Math.atan2(f.dot(across), f.dot(ahead));
  const up = DEG * Math.acos(THREE.MathUtils.clamp(c, -1, 1));
  let az = DEG * Math.atan2(-way * d.x, d.z); // 0 raised before him, 90 out at his side
  az = THREE.MathUtils.clamp(az < -100 ? 115 : az, -45, 115);
  const [low, high] = [smooth(up / 90), smooth((up - 90) / 90)];
  const level = 40 - 0.53 * az;
  const middle = 17 + (level - 17) * low + (45 - 2 * az - level) * high;
  return round(roll - middle) / (78 + 14 * low - 17 * high);
}

/** The arm of a figure whose matrices are up to date. */
export function armRange(f: Figure, side: 'R' | 'L'): ArmRange {
  const [clav, arm, elbow, hand] = side === 'R' ? [f.clavR!, f.armR, f.elbowR, f.handR] : [f.clavL!, f.armL, f.elbowL, f.handL];
  const [flex, lean, twist] = wristOf(hand.quaternion, side);
  const at = (o: THREE.Object3D, on: THREE.Object3D, y = 0): THREE.Vector3 => on.worldToLocal(o.localToWorld(new THREE.Vector3(0, y, 0)));
  let clear = Infinity;
  for (const [o, y] of [[elbow, 0], [hand, 0], [hand, -0.075]] as const) {
    const ribs = at(o, f.chest!, y);
    if (ribs.y > -0.05 && ribs.y < 0.3) clear = Math.min(clear, Math.hypot(ribs.x / 0.165, (ribs.z - 0.01) / 0.125));
    const hips = at(o, f.body, y);
    if (hips.y > -0.05 && hips.y < 0.25) clear = Math.min(clear, Math.hypot(hips.x / 0.155, hips.z / 0.13));
  }
  return { bend: Math.hypot(share(flex, MOST.flex), share(lean, MOST.lean)), twist: share(twist, MOST.twist), roll: Math.abs(rollOf(clav.quaternion.clone().multiply(arm.quaternion), side)), clear };
}
