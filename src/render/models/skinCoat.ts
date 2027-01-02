/**
 * A coat that its maker never told the game is cloth (docs/BOSS_MOTION.md; 2026-12-31). Zkauba's costume hangs on eight columns of two bones
 * round his legs, as every robe does, and his clips push each of them out by whatever leg comes under it. But a wound lifts a knee that no
 * clip has lifted, and a step taken up out of its turn does: that knee went through the coat by an eighth of his height, and a hole stood
 * open in it for a second. Told so in his motion (data/motion, `coat`), it is cloth from the moment it is read, and is hung round his legs as
 * the others are (modelDrape.ts). Pure numbers, no Three.js.
 */

import type { SkinCoat } from '../../data/motion/motionTypes';
import type { CreatureModel, ModelDrape } from './modelFormat';

/** The garment `coat` of `model`: its hems where the flesh of each lower bone ends as it was made. */
export function coatOf({ bones, parts }: CreatureModel, { columns: names, legs, ...hangs }: SkinCoat): ModelDrape {
  const capsules = parts.flatMap((p) => p.capsules);
  const columns = bones.flatMap(({ name }, upper) => {
    if (!names.test(name)) return [];
    const lower = bones.findIndex((b) => b.parent === upper);
    return [[upper, lower] as const];
  });
  const hems = columns.map(([, lower]) => {
    const [, , , , x, y, z] = capsules.find(([bone]) => bone === lower)!;
    return [x, y, z] as const;
  });
  return { ...hangs, columns, hems, closed: true, legs: bones.flatMap(({ name }, i) => (legs.test(name) ? [i] : [])) };
}

/** `model` with its coat hung as cloth: none of it swings on a chain besides. */
export function coated(model: CreatureModel, coat: SkinCoat): void {
  const drape = coatOf(model, coat);
  const cloth = new Set(drape.columns.flat());
  model.drapes = [...model.drapes, drape];
  model.chains = model.chains.filter((c) => !c.bones.some((b) => cloth.has(b)));
}
