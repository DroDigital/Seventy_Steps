/**
 * The train of a robe (docs/BOSS_MOTION.md; 2026-12-28). The Black Man's lies on the floor round his shoes, and its maker hung it on his
 * feet: with every heel that came up a stiff plate of cloth came up behind it. It is hung on the toes instead, that stay flat on the
 * ground as the foot rolls over them: it lies where the foot stands, and is drawn along with it as it goes. Pure numbers, no Three.js.
 */

import type { SkinTrain } from '../../data/motion/motionTypes';
import type { CreatureModel, ModelLod } from './modelFormat';

/** How many of its own radii (x, y, z) lies off the nearest of a foot's volumes, those of the `bones`. */
export function offFoot(model: CreatureModel, bones: readonly number[], x: number, y: number, z: number): number {
  let least = Infinity;
  for (const { capsules } of model.parts) for (const [bone, ax, ay, az, bx, by, bz, r] of capsules) {
    if (!bones.includes(bone)) continue;
    const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
    const long = dx * dx + dy * dy + dz * dz;
    const t = long > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / long)) : 0;
    least = Math.min(least, Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) / r);
  }
  return least;
}

/** The train of `model`'s robe hung on its toes, in every level of it. */
export function trained(model: CreatureModel, train: SkinTrain): void {
  const named = (which: RegExp): number[] => model.bones.flatMap((b, i) => (which.test(b.name) ? [i] : []));
  for (const { foot, toe } of train.feet) {
    const [feet, [toes]] = [named(foot), named(toe)];
    for (const lod of model.lods) hang(model, lod, feet, toes, train.beyond);
  }
}

function hang(model: CreatureModel, lod: ModelLod, feet: readonly number[], toe: number, beyond: number): void {
  const { pos, bones: on, weights } = lod;
  for (let v = 0; v < lod.verts; v++) {
    const o = v * 4;
    const held = [0, 1, 2, 3].filter((k) => weights[o + k] && (feet.includes(on[o + k]) || on[o + k] === toe));
    if (!held.length) continue;
    const off = offFoot(model, [...feet, toe], pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    if (off <= beyond) continue;
    const all = held.reduce((sum, k) => sum + weights[o + k], 0);
    for (const k of held) weights[o + k] = 0;
    [on[o + held[0]], weights[o + held[0]]] = [toe, all];
  }
}
