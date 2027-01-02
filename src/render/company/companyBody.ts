/**
 * The body of the one that keeps him company (docs/OUTSIDENESS.md 8.4): the cat of the streets with what it does besides (`cat_company.s7m`, tools/fauna/cat_company.py), and its parts
 * in the proportions of its age (data/kitten.ts). Its joints are moved and its skin goes with them, each point by the bones that hold it, so that every clip of a cat's is
 * the kitten's too; its feet stay on the ground, for the legs, the hips' height and what the hips do are all shortened alike. No Three.js.
 */

import type { KittenBuild } from '../../data/kitten';
import type { CreatureModel, ModelBone, ModelClip, ModelLod } from '../models/modelFormat';

type V3 = [number, number, number];
const TAIL = 7;

/** How a bone's own part is scaled about its joint (`skin`), and how far the joints that hang on it are from it (`hold`). */
interface Share { skin: V3; hold: V3 }

/** The part of the body a bone is of, by its name, in `b`'s proportions. */
function shareOf(name: string, b: KittenBuild): Share {
  const even = (k: number): V3 => [k, k, k];
  const tail = /^tail(\d)$/.exec(name);
  if (tail) {
    const n = (Number(tail[1]) - 1) / (TAIL - 1);
    const thick = b.tail[1] + (b.tail[2] - b.tail[1]) * n;
    return { skin: [thick, (thick + b.tail[0]) / 2, b.tail[0]], hold: even(b.tail[0]) };
  }
  if (/^ear/.test(name)) return { skin: even(b.head * b.ears), hold: even(b.head * b.ears) };
  if (/^(head|jaw|whisk)/.test(name)) return { skin: [b.head, b.head, b.head * b.snout], hold: [b.head, b.head, b.head * b.snout] };
  if (name === 'neck') return { skin: [(b.girth[0] + b.head) / 2, (b.girth[1] + b.head) / 2, b.neck], hold: even(b.neck) };
  if (/^(paw|toe|foot|htoe)/.test(name)) return { skin: [b.paws, b.legs, b.paws], hold: [b.paws, b.legs, b.legs] }; // (no deeper than the leg is shortened: it stands on the ground)
  if (/^(arm|fore|thigh|shin|meta)/.test(name)) return { skin: [(b.girth[0] + b.paws) / 2, b.legs, (b.legs + b.girth[1]) / 2], hold: even(b.legs) };
  if (/^scap/.test(name)) return { skin: [b.girth[0], b.legs, b.trunk], hold: even(b.legs) };
  return { skin: [b.girth[0], b.girth[1], b.trunk], hold: [1, b.legs, b.trunk] }; // (the trunk; what hangs on it of the legs is set by `legged`)
}

const LEGGED = /^(thigh|scap)/;

/** Where each joint is in those proportions. */
function joints(bones: readonly ModelBone[], shares: readonly Share[], b: KittenBuild): V3[] {
  const at: V3[] = [];
  bones.forEach((bone) => {
    const p = bone.parent;
    if (p < 0) return void at.push([...bone.at] as V3);
    const from = bones[p]!.at;
    const hold: V3 = bone.name === 'hips' ? [b.legs, b.legs, b.legs] : LEGGED.test(bone.name) ? [b.apart, b.legs, b.legs] : shares[p]!.hold;
    at.push([0, 1, 2].map((k) => at[p]![k] + (bone.at[k]! - from[k]!) * hold[k]!) as V3);
  });
  return at;
}

function drawnAfter(lod: ModelLod, bones: readonly ModelBone[], shares: readonly Share[], at: readonly V3[]): ModelLod {
  const pos = new Float32Array(lod.pos.length);
  const nrm = new Int8Array(lod.nrm);
  for (let v = 0; v < lod.verts; v++) {
    let all = 0;
    const n: V3 = [0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const w = lod.weights[v * 4 + k]! / 255;
      if (!w) continue;
      const i = lod.bones[v * 4 + k]!;
      const { skin } = shares[i]!;
      all += w;
      for (let c = 0; c < 3; c++) {
        pos[v * 3 + c]! += w * (at[i]![c]! + skin[c]! * (lod.pos[v * 3 + c]! - bones[i]!.at[c]!));
        n[c]! += (w * lod.nrm[v * 4 + c]!) / skin[c]!;
      }
    }
    const long = Math.hypot(...n) || 1;
    for (let c = 0; c < 3; c++) {
      pos[v * 3 + c]! /= all || 1;
      nrm[v * 4 + c] = Math.round((n[c]! / long) * 127);
    }
  }
  return { ...lod, pos, nrm };
}

/** The clips of both files on one body, what they carry its hips by shortened as its legs are. */
function clipsOf(model: CreatureModel, more: CreatureModel, legs: number): ReadonlyMap<string, ModelClip> {
  const all = new Map<string, ModelClip>();
  for (const clip of [...model.clips.values(), ...more.clips.values()]) {
    const turns = clip.name === 'turn'; // (its stride is an angle)
    all.set(clip.name, { ...clip, stride: clip.stride * (turns ? 1 : legs), tracks: clip.tracks.map((t) => (t.kind === 'pos' ? { ...t, scale: t.scale * legs } : t)) });
  }
  return all;
}

/** `model` (a coat of `cat.s7m`) with `more`'s clips, in `build`'s proportions: of its own id, for its own batch. Its size is whoever draws it's (`build.size`). */
export function grownBody(model: CreatureModel, more: CreatureModel, build: KittenBuild, name: string): CreatureModel {
  const shares = model.bones.map((b) => shareOf(b.name, build));
  const at = joints(model.bones, shares, build);
  const moved = (bone: number, p: readonly number[]): V3 => [0, 1, 2].map((c) => at[bone]![c]! + shares[bone]!.skin[c]! * (p[c]! - model.bones[bone]!.at[c]!)) as V3;
  return {
    ...model,
    id: `${model.id}_${name}`,
    bones: model.bones.map((b, i) => ({ ...b, at: at[i]! })),
    anchors: model.anchors.map((a) => ({ ...a, at: moved(a.bone, a.at) })),
    lods: model.lods.map((l) => drawnAfter(l, model.bones, shares, at)),
    clips: clipsOf(model, more, build.legs),
  };
}

/** The same body with what is not fur made as dark as the fur: the band about its neck (lifeCoats.ts turns the fur alone), not its eyes, which are lit of themselves. */
export function bandless(model: CreatureModel, colour: readonly number[]): CreatureModel {
  const page = model.pages[0]!;
  const rgba = new Uint8Array(page.rgba);
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3]! > 0 || rgba[i]! >= rgba[i + 1]! * 0.97) continue; // (an eye; or fur, which is no bluer than it is red)
    const lit = 0.6 + (0.5 * (rgba[i]! + rgba[i + 1]! + rgba[i + 2]!)) / 384;
    for (let c = 0; c < 3; c++) rgba[i + c] = Math.round(Math.min(1, colour[c]! * lit) * 255);
  }
  return { ...model, pages: [{ ...page, rgba }] };
}
