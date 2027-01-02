/**
 * Which part of a body each of its bones is (docs/BOSS_MOTION.md): its head, its trunk, one of its arms or legs, a limb that is neither, a
 * tail, a wing, or flesh with no bone in it. So what a blow lands on is answered as that part is, whatever its model calls it. Pure, no
 * Three.js.
 */

import type { WoundRegion } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import type { Rig } from './rig';

export interface Region {
  of: WoundRegion;
  side: 1 | -1 | 0; // of a limb: its left, its right
  limb: number; // which of the rig's arms or legs (-1: none of them)
}

const [WING, TAIL] = [/^wing/, /^(tail|coil)\d/]; // (not the wings of a chair, nor the tails of a coat)

const ASIDE = 0.03; // of the height: a limb that hangs from nearer the middle than this is of neither side

/** `hangs`: what hangs loose of itself (cloth, hair, chains): it is of what it hangs from. */
export function regionsOf(model: CreatureModel, rig: Rig, hangs: ReadonlySet<number>): readonly Region[] {
  const n = model.bones.length;
  const own: (Region | undefined)[] = new Array(n).fill(undefined);
  const set = (bones: readonly number[], region: Region): void => {
    for (const b of bones) if (b >= 0) own[b] ??= region;
  };
  rig.legs.forEach((l, k) => l.side && set(l.bones, { of: 'leg', side: l.side, limb: k }));
  rig.arms.forEach((a, k) => set([a.shoulder, a.upper, a.fore, a.hand], { of: 'arm', side: a.side, limb: k })); // (an arm that leans on a cane is an arm)
  rig.legs.forEach((l, k) => set(l.bones, { of: 'leg', side: l.side, limb: k }));
  if (rig.limbs) model.bones.forEach((b, i) => { if (rig.limbs!.test(b.name)) set([i], { of: 'limb', side: b.at[0] > ASIDE * model.height ? 1 : b.at[0] < -ASIDE * model.height ? -1 : 0, limb: -1 }); });
  set(rig.crown, { of: 'head', side: 0, limb: -1 });
  set([rig.hips, ...rig.trunk], { of: 'trunk', side: 0, limb: -1 });
  const out: Region[] = [];
  const loose: Region = { of: 'mass', side: 0, limb: -1 };
  model.bones.forEach((b, i) => {
    const up = b.parent >= 0 ? out[b.parent] : loose;
    if (own[i]) out.push(own[i]!);
    else if (hangs.has(i)) out.push(up);
    else if (WING.test(b.name)) out.push({ of: 'wing', side: b.at[0] > 0 ? 1 : -1, limb: -1 });
    else if (TAIL.test(b.name)) out.push({ of: 'tail', side: 0, limb: -1 });
    else out.push(up);
  });
  return out;
}
