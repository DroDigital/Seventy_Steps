/**
 * Toes that can be lifted (docs/BOSS_MOTION.md; 2026-12-28). A flying polyp's five toes are bones of its model, but only the discs under them
 * hung on those: the flesh of each toe hung on the lump of the body, so that nothing of it could be set down, left behind or let hang but all
 * of it at once. Here the skin near the ground is given to the toe it is nearest to, all of it at the sole and less and less the higher up,
 * with no seam to its neighbour. What does it is told in the body's motion (data/motion, `toes`), so that it holds for whatever file of the
 * model has shipped. Pure numbers, no Three.js.
 */

import { TOE_SKIN } from '../../data/motion/airTuning';
import type { SkinToes } from '../../data/motion/motionTypes';
import type { CreatureModel, ModelLod } from './modelFormat';

const DEG = Math.PI / 180;

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** How far apart two bearings are, radians. */
const between = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function give({ bones, height }: CreatureModel, { pos, bones: on, weights, verts }: ModelLod, spec: SkinToes): void {
  const toes = bones.flatMap(({ name, at }, bone) => (spec.bones.test(name) ? [{ bone, way: Math.atan2(at[0], at[2]) + (spec.round ?? 0) * DEG }] : []));
  if (toes.length < 2) return;
  const { seam, within } = TOE_SKIN;
  for (let v = 0; v < verts; v++) {
    const [x, y, z] = [pos[v * 3] / height, pos[v * 3 + 1] / height, pos[v * 3 + 2] / height];
    const much = (1 - smooth(spec.under, spec.over, y)) * smooth(within[0], within[1], Math.hypot(x, z));
    if (much <= 0) continue;
    const o = v * 4;
    let own = 0; // (a disc under a toe is that toe's already, whichever it lies nearest to)
    for (let k = 0; k < 4; k++) if (toes.some((t) => t.bone === on[o + k])) own = Math.max(own, weights[o + k]);
    if (own > 250) continue;
    const way = Math.atan2(x, z);
    const [first, second] = toes.map((t) => ({ bone: t.bone, off: between(way, t.way) / DEG })).sort((a, b) => a.off - b.off);
    const share = 1 - 0.5 * (1 - smooth(0, 2 * seam, second.off - first.off)); // (half and half in the middle between them)
    const hung = new Map<number, number>();
    for (let k = 0; k < 4; k++) if (weights[o + k]) hung.set(on[o + k], (hung.get(on[o + k]) ?? 0) + (weights[o + k] / 255) * (1 - much));
    hung.set(first.bone, (hung.get(first.bone) ?? 0) + much * share);
    hung.set(second.bone, (hung.get(second.bone) ?? 0) + much * (1 - share));
    const four = [...hung].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const all = four.reduce((sum, [, w]) => sum + w, 0);
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      on[o + k] = four[k]?.[0] ?? 0;
      weights[o + k] = Math.round((255 * (four[k]?.[1] ?? 0)) / all);
      sum += weights[o + k];
    }
    weights[o] += 255 - sum;
  }
}

/** `model` with its toes given the skin that is theirs: what its file holds is changed, once, as it is read. */
export function toed(model: CreatureModel, spec: SkinToes): void {
  for (const lod of model.lods) give(model, lod, spec);
}
