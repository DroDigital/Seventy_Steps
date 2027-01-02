/**
 * The bodiless plan's ribbons (docs/CREATURE_MODELS.md, "The formats": `form`), laid out from the file: each ribbon is rows of two
 * points that ride their bones (tools/creatures/formkit.py), and here each row pair is joined by two triangles into a strip the
 * world's material skins as it skins a body (shaders/skin.ts, `CREATURE_FORM`). What a strip is drawn with beside a body's
 * attributes is `form`: how much of it is there (its veil), how far along its strip, and a seed of its own, so two layers are not
 * dithered by one pattern. Its normal is the strip's own at rest; the shader turns it to the eye (a veil has two faces). A body may
 * have a form's veils over its mesh (`hasVeils`), laid out the same way. Pure.
 */

import type { CreatureModel, ModelLod } from './modelFormat';

interface RawRibbon { kind: 'ribbon'; name: string; part: number; rows: number; light: boolean; uv: [number, number, number, number]; verts: number; skin: number }
export interface FormLayers {
  light?: readonly { anchor: string; colour: string; size: number }[];
  matter?: { kind: string; from: readonly string[]; at: 'tip' };
  distortion?: { kind: string; parts: readonly string[] };
}
/** A point a layer of matter leaves from: the middle of a ribbon's last row, on its heaviest bone. */
export interface FormTip { bone: number; at: [number, number, number] }
export interface FormLaid { lod: ModelLod; form: Float32Array; tips: readonly FormTip[]; layers: FormLayers; ribbons: number }

const cache = new WeakMap<CreatureModel, FormLaid>();

/** The strips of a form, as one level of detail and its own attribute (veil, along, seed: three floats a point). */
export function formOf(model: CreatureModel): FormLaid {
  const kept = cache.get(model);
  if (kept) return kept;
  const meta = model.meta.form as { ribbons: RawRibbon[] } & FormLayers;
  const ribs = meta.ribbons;
  const verts = ribs.reduce((s, r) => s + r.rows * 2, 0);
  const tris = ribs.reduce((s, r) => s + (r.rows - 1) * 2, 0);
  const lod: ModelLod = {
    verts, tris, pos: new Float32Array(verts * 3), nrm: new Int8Array(verts * 4), uv: new Uint16Array(verts * 2), ao: new Uint8Array(verts),
    bones: new Uint8Array(verts * 4), weights: new Uint8Array(verts * 4), part: new Uint8Array(verts), index: new Uint16Array(tris * 3),
  };
  const form = new Float32Array(verts * 3);
  const tips: FormTip[] = [];
  const shed = new Set(meta.matter?.from ?? []);
  let [v, t] = [0, 0];
  ribs.forEach((r, k) => {
    const raw = new Float32Array(model.slice(r.verts, r.rows * 2 * 5 * 4)); // x, y, z, veil, along
    const skin = new Uint8Array(model.slice(r.skin, r.rows * 2 * 8)); // four bones, four weights
    const [u0, v0, u1, v1] = r.uv;
    const mid = (row: number, c: number): number => (raw[row * 10 + c] + raw[row * 10 + 5 + c]) / 2;
    for (let i = 0; i < r.rows * 2; i++) {
      const [row, side] = [i >> 1, i & 1];
      const at = v + i;
      lod.pos.set([raw[i * 5], raw[i * 5 + 1], raw[i * 5 + 2]], at * 3);
      const [prev, next] = [Math.max(0, row - 1), Math.min(r.rows - 1, row + 1)];
      const down = [mid(next, 0) - mid(prev, 0), mid(next, 1) - mid(prev, 1), mid(next, 2) - mid(prev, 2)]; // along the strip
      const across = [raw[row * 10 + 5] - raw[row * 10], raw[row * 10 + 6] - raw[row * 10 + 1], raw[row * 10 + 7] - raw[row * 10 + 2]];
      const n = [down[1] * across[2] - down[2] * across[1], down[2] * across[0] - down[0] * across[2], down[0] * across[1] - down[1] * across[0]];
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      lod.nrm.set([Math.round((n[0] / l) * 127), Math.round((n[1] / l) * 127), Math.round((n[2] / l) * 127), 0], at * 4);
      const along = raw[i * 5 + 4];
      lod.uv.set([Math.round((u0 + side * (u1 - u0)) * 65535), Math.round((1 - (v0 + along * (v1 - v0))) * 65535)], at * 2); // (the page's rows run top first; v runs up)
      lod.ao[at] = Math.round(255 * (1 - 0.22 * along)); // a veil's folds darker toward its hem
      lod.bones.set(skin.subarray(i * 8, i * 8 + 4), at * 4);
      lod.weights.set(skin.subarray(i * 8 + 4, i * 8 + 8), at * 4);
      lod.part[at] = r.part;
      form.set([raw[i * 5 + 3], along, ((k * 0.618034) % 1)], at * 3);
    }
    for (let i = 0; i < r.rows - 1; i++) {
      const [a, b, c, d] = [v + 2 * i, v + 2 * i + 1, v + 2 * i + 2, v + 2 * i + 3];
      lod.index.set([a, c, b, b, c, d], t * 3);
      t += 2;
    }
    if (shed.has(r.name)) {
      const last = r.rows - 1;
      const i = last * 2;
      tips.push({ bone: skin[i * 8], at: [mid(last, 0), mid(last, 1), mid(last, 2)] });
    }
    v += r.rows * 2;
  });
  const laid = { lod, form, tips, layers: meta, ribbons: ribs.length };
  cache.set(model, laid);
  return laid;
}

/** Whether a model is a form (its layers in place of a mesh). */
export const isForm = (model: CreatureModel): boolean => model.plan === 'form' && !!model.meta.form;
/** Whether a body has a form's veils over it (tools/creatures/formveil.py: the Shunned House entity's vapour over its jelly): its ribbons drawn from its own rows on their own page (`page`). */
export const hasVeils = (model: CreatureModel): boolean => model.plan !== 'form' && !!model.meta.form;
/** The page a body's veils are painted on. */
export const veilPage = (model: CreatureModel): number => (model.meta.form as { page?: number }).page ?? 0;

const THERE = 0.35; // how much of a veil must be there for it to be something he could walk into: its hem goes to nothing

/** The skin of a body that can be met, as its mesh has it: what its bones, its weights and its parts are, and its faces. */
export type MetSkin = Pick<ModelLod, 'verts' | 'tris' | 'pos' | 'bones' | 'weights' | 'part'> & { index: Uint16Array | Uint32Array };

/**
 * The skin of a great adversary that could be met (docs/BOSS_SOLID.md; the bake's fitter and the audit ask it, never the game): its mesh, and after it the veils of each part that its maker
 * gave capsules and that has no other skin. So the Shunned House's vapour, which is drawn as licks about an axis, is a body, as it is to a blade (2027-01-02: held against the
 * mesh alone it was thought to be air). Veils hung on a mesh, or of a part with no capsule, have no substance: wind, rays, the strings of a viol.
 */
export function metSkin(model: CreatureModel): MetSkin {
  const mesh = model.lods[0];
  if (!hasVeils(model)) return mesh;
  const skinned = new Set(mesh.part);
  const { lod, form } = formOf(model);
  const faces: number[] = [];
  for (let t = 0; t < lod.tris * 3; t += 3) {
    const three = [lod.index[t], lod.index[t + 1], lod.index[t + 2]];
    const part = lod.part[three[0]];
    if (skinned.has(part) || !model.parts[part].capsules.length) continue;
    if (three.reduce((sum, v) => sum + form[v * 3], 0) / 3 >= THERE) faces.push(...three);
  }
  if (!faces.length) return mesh;
  const both = <T extends Float32Array | Uint8Array>(out: T, a: T, b: T): T => {
    out.set(a);
    out.set(b, a.length);
    return out;
  };
  const verts = mesh.verts + lod.verts;
  const index = new Uint32Array(mesh.tris * 3 + faces.length);
  index.set(mesh.index);
  index.set(faces.map((v) => v + mesh.verts), mesh.tris * 3);
  return {
    verts,
    tris: index.length / 3,
    pos: both(new Float32Array(verts * 3), mesh.pos, lod.pos),
    bones: both(new Uint8Array(verts * 4), mesh.bones, lod.bones),
    weights: both(new Uint8Array(verts * 4), mesh.weights, lod.weights),
    part: both(new Uint8Array(verts), mesh.part, lod.part),
    index,
  };
}
