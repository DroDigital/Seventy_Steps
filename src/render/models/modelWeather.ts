/**
 * What a body drawn as its model gives the rain and how far its picture steps (2026-12-02, docs/CREATURE_MODELS.md "Treatments"):
 * the top of its head, where the rain breaks on it (render/bodyWeather.ts), and its eyes, from its own anchors rather than a billboard's top; and a
 * texel of the art it was drawn in, in metres, which a failing mind's slips and the wavering under the sea move it by, as they moved its
 * picture by whole texels (shaders/skin.ts, data/creatureFx.ts MIND_SLIP). Pure: no Three.js.
 */

import { BEAM_FROM } from '../../data/beamStyles';
import { MIND_SLIP } from '../../data/creatureFx';
import type { EntityDef } from '../../data/schema';
import type { CreatureModel, ModelAnchor } from './modelFormat';
import { pointOn } from './modelPose';

const HEAD = ['crown', 'brow', 'head', 'eyeL', 'eyeR', 'eye', 'muzzle', 'mouth']; // the anchors that say where its head is, the highest first

/** A texel of the art `def` was drawn in, in metres: its square picture's side over its texels (one with no picture: its height, `tall`, over the same). */
export const artTexel = (def: Pick<EntityDef, 'sprite'>, tall: number): number => (def.sprite?.scale ?? tall) / MIND_SLIP.cell;

const heads = new WeakMap<CreatureModel, ModelAnchor | null>();

/** The anchor a model's head is told by, if it has one. */
export function headAnchor(model: CreatureModel): ModelAnchor | null {
  let a = heads.get(model);
  if (a === undefined) heads.set(model, (a = HEAD.map((name) => model.anchors.find((n) => n.name === name)).find((n) => n !== undefined) ?? null));
  return a;
}

/** Where a body drawn as `model` has its head now (its bones' matrices in `mats` from 0), into `out` (a new point if none): undefined for a model with no head. */
export function headOf(model: CreatureModel, mats: Float32Array, out?: { x: number; y: number; z: number }): { x: number; y: number; z: number } | undefined {
  const a = headAnchor(model);
  if (!a) return undefined;
  const at = out ?? { x: 0, y: 0, z: 0 };
  pointOn(mats, 0, a.bone, a.at, at);
  return at;
}

const GAZERS = ['eyeL', 'eyeR', 'eyeM'];
const gazers = new WeakMap<CreatureModel, readonly ModelAnchor[] | null>();

/** Where the three eyes of a gaze are now, left, right, middle, into `out`: undefined for a model that has not three (render/stoneGaze.ts). */
export function gazeOf(model: CreatureModel, mats: Float32Array, out?: { x: number; y: number; z: number }[]): { x: number; y: number; z: number }[] | undefined {
  let three = gazers.get(model);
  if (three === undefined) {
    const found = GAZERS.map((name) => model.anchors.find((n) => n.name === name)).filter((a) => a !== undefined);
    gazers.set(model, (three = found.length === GAZERS.length ? found : null));
  }
  if (!three) return undefined;
  const at = out ?? three.map(() => ({ x: 0, y: 0, z: 0 }));
  three.forEach((a, i) => pointOn(mats, 0, a.bone, a.at, at[i]));
  return at;
}

/** Where the point of a body drawn as `model` that its beams leave by is now (data/beamStyles.ts `BEAM_FROM`): undefined for a model with none. */
export function beamOf(model: CreatureModel, mats: Float32Array, out?: { x: number; y: number; z: number }): { x: number; y: number; z: number } | undefined {
  const name = BEAM_FROM[model.id];
  const a = name && model.anchors.find((n) => n.name === name);
  if (!a) return undefined;
  const at = out ?? { x: 0, y: 0, z: 0 };
  pointOn(mats, 0, a.bone, a.at, at);
  return at;
}

/** Where a body drawn as `model` has its eyes now, between the two: undefined for a model with no such anchor (a look leaves from there: render/gazes.ts). */
export function eyesOf(model: CreatureModel, mats: Float32Array, out?: { x: number; y: number; z: number }): { x: number; y: number; z: number } | undefined {
  const a = model.anchors.find((n) => n.name === 'eyes');
  if (!a) return undefined;
  const at = out ?? { x: 0, y: 0, z: 0 };
  pointOn(mats, 0, a.bone, a.at, at);
  return at;
}
