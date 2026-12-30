/**
 * What each vertex of a creature's mesh carries, by the names its shaders have for it (shaders/skin.ts, shaders/skinCast.ts). The same
 * arrays are drawn (modelBatch.ts) and cut (flesh.ts), so a body that has been cut lacks nothing its shader asks for. Pure: no Three.js.
 */

import { beyondOf, beyondVerts } from './modelBeyond';
import type { CreatureModel, ModelLod } from './modelFormat';
import { gleamOf, gleamVerts } from './modelGleam';
import { MORPHS_OWN, morphBend, morphNames, morphOffsets } from './modelMorphs';

export type Numbers = Float32Array | Int8Array | Uint8Array | Uint16Array;
/** One thing each vertex carries. */
export interface Carried {
  data: Numbers;
  size: number;
  scaled?: boolean; // its whole numbers stand for 0..1 (-1..1)
  near?: boolean; // a name, not an amount: a vertex made between two takes the nearer's
}

/** What a level of any mesh carries: a body's, or a form's ribbons laid out as one (formRibbons.ts). */
export function plainVerts(lod: ModelLod): Record<string, Carried> {
  const shade = new Uint8Array(lod.verts * 3); // (the occlusion baked into each vertex, as the world's vertex colours are)
  for (let i = 0; i < lod.verts; i++) shade[i * 3] = shade[i * 3 + 1] = shade[i * 3 + 2] = lod.ao[i];
  return {
    position: { data: lod.pos, size: 3 },
    normal: { data: lod.nrm, size: 4, scaled: true },
    uv: { data: lod.uv, size: 2, scaled: true },
    color: { data: shade, size: 3, scaled: true },
    aSkinIndex: { data: lod.bones, size: 4, near: true },
    aSkinWeight: { data: lod.weights, size: 4, scaled: true },
    aPart: { data: lod.part, size: 1, near: true },
  };
}

/** What a part is to the opening its body carries, and what is lit from within, by vertex. */
export function partVerts(model: CreatureModel, lod: ModelLod): Record<string, Carried> {
  const [beyond, gleam] = [beyondOf(model), gleamOf(model)];
  return {
    ...(beyond && { aBeyond: { data: beyondVerts(beyond, lod.part), size: 1, near: true } }), // (shaders/beyond.ts)
    ...(gleam && { aGleam: { data: gleamVerts(gleam, lod.part), size: 1, near: true } }), // (shaders/gleam.ts)
  };
}

const known = new WeakMap<CreatureModel, Map<number, Readonly<Record<string, Carried>>>>();
/** All that a body's level carries: with it what a soft body's morphs move and turn (shaders/skin.ts SKIN_MORPHS, SKIN_MORPHS_MORE, SKIN_BEND). */
export function vertsOf(model: CreatureModel, level: number): Readonly<Record<string, Carried>> {
  const levels = known.get(model) ?? new Map<number, Readonly<Record<string, Carried>>>();
  known.set(model, levels);
  const had = levels.get(level);
  if (had) return had;
  const lod = model.lods[level];
  const out = { ...plainVerts(lod), ...partVerts(model, lod) };
  const morphs = morphOffsets(model, level);
  if (morphs.length > 0) for (let i = 0; i < MORPHS_OWN; i++) out[`aMorph${i}`] = { data: morphs[i] ?? new Float32Array(lod.verts * 3), size: 3 }; // (four, the absent ones none)
  if (morphNames(model).length > MORPHS_OWN) { // its texels in the morphs past the fourth, every level's vertices one after another
    const start = model.lods.slice(0, level).reduce((sum, l) => sum + l.verts, 0);
    out.aMorphAt = { data: Float32Array.from({ length: lod.verts }, (_, v) => start + v), size: 1, near: true };
  }
  const bend = morphBend(model, level);
  if (bend) out.aBend = { data: bend.turns, size: 3 };
  levels.set(level, out);
  return out;
}
