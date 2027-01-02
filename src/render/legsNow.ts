/**
 * Where the bulk of his legs is now (legBulk.ts), from his joints as they are posed: for his coat (playerCloth.ts) and for the lantern that hangs against it (lanternSwing.ts). Render only.
 */
import * as THREE from 'three';
import type { Figure } from './figures';
import { LEG } from './legBulk';

/**
 * The joint each length of a leg begins and ends at, how far outward and ahead of the bone, by the first joint's own turn, the middle of what he wears on it lies at either end, and how thick
 * that is. (His breeches blouse out over the knee, before it and on its outer side: 13 cm off the bone, and 6 behind it.)
 */
const LEGS = (['R', 'L'] as const).flatMap((s) => {
  const out = s === 'R' ? -1 : 1;
  return [
    { from: `leg${s}`, at0: [0.006 * out, 0.008], r0: 0.1, to: `knee${s}`, at1: [0.026 * out, 0.05], r1: 0.092 },
    { from: `knee${s}`, at0: [0.01 * out, 0.018], r0: 0.092, to: `foot${s}`, at1: [0, -0.004], r1: 0.066 },
  ] as const;
});
/** ...and his hips, from side to side in their own frame: they turn within the coat as he strikes, and would come through it behind. */
const HIPS = { x: 0.075, y: 0.02, z: 0.015, r: 0.08 };

const [point, moved, along, axis, down] = Array.from({ length: 5 }, () => new THREE.Vector3());
const swing = new THREE.Quaternion();

/** Into `legs` (`BONES * LEG` numbers), in the world. His joints' world matrices must be current. */
export function legsNow(f: Figure, legs: Float32Array): void {
  const hips = f.body.matrixWorld.elements;
  down.set(-hips[4], -hips[5], -hips[6]).normalize();
  LEGS.forEach((l, i) => {
    const to = i * LEG;
    const [from, end] = [f[l.from].matrixWorld, f[l.to].matrixWorld];
    point.set(l.at0[0], 0, l.at0[1]).applyMatrix4(from).toArray(legs, to);
    legs[to + 3] = l.r0;
    point.set(l.at1[0], 0, l.at1[1]).transformDirection(from).multiplyScalar(Math.hypot(...l.at1)).add(moved.setFromMatrixPosition(end)).toArray(legs, to + 4);
    legs[to + 7] = l.r1;
    // which way its left and its front are to the coat: his hips' own, swung as the leg is, whichever way the knee is turned
    along.setFromMatrixPosition(end).sub(point.setFromMatrixPosition(from)).normalize();
    swing.setFromUnitVectors(down, along);
    axis.set(hips[0], hips[1], hips[2]).normalize().applyQuaternion(swing).toArray(legs, to + 8);
    axis.set(hips[8], hips[9], hips[10]).normalize().applyQuaternion(swing).toArray(legs, to + 11);
  });
  const to = LEGS.length * LEG;
  for (const s of [0, 1]) {
    point.set(s ? HIPS.x : -HIPS.x, HIPS.y, HIPS.z).applyMatrix4(f.body.matrixWorld).toArray(legs, to + 4 * s);
    legs[to + 3 + 4 * s] = HIPS.r;
    axis.fromArray(hips, 8 * s).normalize().toArray(legs, to + 8 + 3 * s);
  }
}
