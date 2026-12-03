/**
 * A soft body's morphs as the game reads them (docs/CREATURE_MODELS.md, "The formats": `morphs`; tools/creatures/morphs.py writes
 * them, keep the two in step): for each morph and level of detail the vertices it moves and their offsets, 16-bit numbers of a
 * scale, made dense here as one attribute a morph (render/models/modelBatch.ts `aMorph0..3`). The skin adds them, weighted by a
 * row's morph texel (a clip's `morph` tracks, modelPose.ts), before its bones carry the vertex (shaders/skin.ts). Pure: no Three.js.
 */

import type { CreatureModel } from './modelFormat';

/** Morphs at once: one texel of weights a row. */
export const MORPHS_MOST = 4;

interface RawMorphLod { n: number; scale: number; idx: number; d: number }
interface RawMorph { name: string; lods: RawMorphLod[] }

const raw = (model: CreatureModel): RawMorph[] => ((model.meta.morphs as RawMorph[] | undefined) ?? []).slice(0, MORPHS_MOST);

/** The names of its morphs, in the order their weights are kept (a track's `bone` is its index here). */
export const morphNames = (model: CreatureModel): string[] => raw(model).map((m) => m.name);

/** Each morph's offset of every vertex of level `lod` (metres, three floats a vertex); none for a body without morphs. */
export function morphOffsets(model: CreatureModel, lod: number): Float32Array[] {
  const level = model.lods[lod];
  if (!level) return []; // (a form has no levels of a mesh: render/models/formRibbons.ts)
  return raw(model).map((m) => {
    const verts = level.verts;
    const out = new Float32Array(verts * 3);
    const l = m.lods[lod];
    if (!l || l.n === 0) return out;
    const idx = new Uint16Array(model.slice(l.idx, l.n * 2));
    const d = new Int16Array(model.slice(l.d, l.n * 6));
    const s = l.scale / 32767;
    for (let i = 0; i < l.n; i++) for (let c = 0; c < 3; c++) out[idx[i] * 3 + c] = d[i * 3 + c] * s;
    return out;
  });
}
