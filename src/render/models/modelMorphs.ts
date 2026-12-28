/**
 * A soft body's morphs as the game reads them (docs/CREATURE_MODELS.md, "The formats": `morphs`; tools/creatures/morphs.py writes
 * them, keep the two in step): for each morph and level of detail the vertices it moves and their offsets, 16-bit numbers of a
 * scale, made dense here as one attribute a morph (render/models/modelBatch.ts `aMorph0..3`), and past the fourth laid into one float
 * texture of every level's vertices (`morphTexels`). The skin adds them, weighted by a
 * row's morph texel (a clip's `morph` tracks, modelPose.ts), before its bones carry the vertex (shaders/skin.ts). Pure: no Three.js.
 */

import { numbers, type CreatureModel } from './modelFormat';

/** Morphs at once: four texels of weights a row (one, four morphs, until 2026-12-12); the first four ride the vertex, the rest a texture
 * (`morphTexels`, shaders/skin.ts SKIN_MORPHS_MORE). */
export const MORPHS_MOST = 16;
/** Morphs that ride the vertex's own attributes (aMorph0..3). */
export const MORPHS_OWN = 4;

interface RawMorphLod { n: number; scale: number; idx: number; d: number }
interface RawMorph { name: string; lods: RawMorphLod[]; shade?: number; reach?: number; bends?: boolean }

const raw = (model: CreatureModel): RawMorph[] => ((model.meta.morphs as RawMorph[] | undefined) ?? []).slice(0, MORPHS_MOST);

/** The names of its morphs, in the order their weights are kept (a track's `bone` is its index here). */
export const morphNames = (model: CreatureModel): string[] => raw(model).map((m) => m.name);

/** How far each of its first four morphs darkens the skin, a metre of the offset it gives a vertex (its `shade` at its largest offset,
 * its `reach`: tools/creatures/morphs.py), for shaders/skin.ts SKIN_SHADE; null for a body none of whose morphs darkens it. */
export function morphShades(model: CreatureModel): [number, number, number, number] | null {
  const out: [number, number, number, number] = [0, 0, 0, 0];
  raw(model).slice(0, MORPHS_OWN).forEach((m, i) => {
    if ((m.shade ?? 0) > 0 && (m.reach ?? 0) > 0) out[i] = m.shade! / m.reach!;
  });
  return out.some((v) => v > 0) ? out : null;
}

/** A page of its own that one of its morphs turns the skin to, no skin of any variant (tools/creatures/build.py `TURN`; shaders/skin.ts
 * SKIN_FRAG_TURN): which page, which morph, and where on the rest pose the turn begins and how far it runs; null for a body with none. */
export function morphTurn(model: CreatureModel): { page: number; morph: number; from: [number, number, number, number] } | null {
  const t = model.meta.turn as { page: number; morph: string; from: [number, number, number]; reach: number } | undefined;
  return t ? { page: t.page, morph: morphNames(model).indexOf(t.morph), from: [...t.from, t.reach] } : null;
}

/** Each morph's offset of every vertex of level `lod` (metres, three floats a vertex); none for a body without morphs. */
export function morphOffsets(model: CreatureModel, lod: number): Float32Array[] {
  const level = model.lods[lod];
  if (!level) return []; // (a form has no levels of a mesh: render/models/formRibbons.ts)
  return raw(model).map((m) => {
    const verts = level.verts;
    const out = new Float32Array(verts * 3);
    const l = m.lods[lod];
    if (!l || l.n === 0) return out;
    const wide = verts < 65536 ? 2 : 4;
    const idx = numbers(model.slice(l.idx, l.n * wide), 0, l.n, verts);
    const d = new Int16Array(model.slice(l.d, l.n * 6));
    const s = l.scale / 32767;
    for (let i = 0; i < l.n; i++) for (let c = 0; c < 3; c++) out[idx[i] * 3 + c] = d[i * 3 + c] * s;
    return out;
  });
}

/** The unit normal of each vertex of a mesh at `pos`, vertices at one place in the rest pose (a seam's) as one: three floats a vertex. */
function normalsOf(pos: Float32Array, index: ArrayLike<number>, one: Uint32Array): Float32Array {
  const sum = new Float32Array(pos.length);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const [ux, uy, uz] = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]];
    const [vx, vy, vz] = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; // (as long as the triangle is large)
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) sum[one[index[t + k]] * 3 + i] += n[i];
  }
  const out = new Float32Array(pos.length);
  for (let v = 0; v < one.length; v++) {
    const at = one[v] * 3;
    const len = Math.hypot(sum[at], sum[at + 1], sum[at + 2]) || 1;
    for (let i = 0; i < 3; i++) out[v * 3 + i] = sum[at + i] / len;
  }
  return out;
}

/** The morph that turns the skin it moves, so the light shows its shape (a module's `BENDS`: tools/creatures/morphs.py; one a body, of
 * the first four), and by how much it turns each vertex of level `lod` at its full weight: what is added to its normal (three floats),
 * nothing where its triangles stay. For shaders/skin.ts SKIN_BEND; null for a body with none (its morphs only move). */
export function morphBend(model: CreatureModel, lod: number): { morph: number; turns: Float32Array } | null {
  const morph = raw(model).slice(0, MORPHS_OWN).findIndex((m) => m.bends);
  const level = model.lods[lod];
  if (morph < 0 || !level) return null;
  const first = new Map<string, number>();
  const one = Uint32Array.from({ length: level.verts }, (_, v) => {
    const key = level.pos.subarray(v * 3, v * 3 + 3).join();
    if (!first.has(key)) first.set(key, v);
    return first.get(key)!;
  });
  const by = morphOffsets(model, lod)[morph];
  const was = normalsOf(level.pos, level.index, one);
  const is = normalsOf(level.pos.map((p, i) => p + by[i]), level.index, one);
  return { morph, turns: is.map((n, i) => n - was[i]) };
}

/** Each morph's offsets past the fourth, every level's vertices one after another, a texel each (four floats, the fourth unused), in
 * rows of `row`: for shaders/skin.ts `uMorphs`; and where each level's vertices begin. Null for a body of four morphs or fewer. */
export function morphTexels(model: CreatureModel, row: number): { data: Float32Array; width: number; height: number; verts: number; start: number[] } | null {
  const names = morphNames(model);
  if (names.length <= MORPHS_OWN) return null;
  const start: number[] = [];
  let verts = 0;
  for (const l of model.lods) {
    start.push(verts);
    verts += l.verts;
  }
  const more = names.length - MORPHS_OWN;
  const height = Math.ceil((verts * more) / row);
  const data = new Float32Array(row * height * 4);
  model.lods.forEach((_, lod) => {
    morphOffsets(model, lod).slice(MORPHS_OWN).forEach((off, k) => {
      for (let v = 0; v < off.length / 3; v++) {
        const t = (k * verts + start[lod] + v) * 4;
        for (let c = 0; c < 3; c++) data[t + c] = off[v * 3 + c];
      }
    });
  });
  return { data, width: row, height, verts, start };
}
