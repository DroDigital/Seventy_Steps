/** A creature's own model, posed as it moves, for tests of what is drawn from a body (render/models/bodyPoints.ts): the file as the game loads it, sampled by the move it is in. */

import { readFileSync } from 'node:fs';
import type { Entity } from '../src/core/ecs';
import { assetAt } from '../src/data/modelAssets';
import { getEntity, variantOf, type Variant } from '../src/data/registry';
import type { Posed } from '../src/render/models/bodyPoints';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, sampleClip } from '../src/render/models/modelPose';
import type { Game } from '../src/systems/components';

const models = new Map<string, CreatureModel>();

/** The model `asset`, read once. */
export function modelOf(asset: string): CreatureModel {
  let m = models.get(asset);
  if (!m) {
    const b = readFileSync(`public/creatures/models/${asset}.s7m`);
    models.set(asset, (m = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)));
  }
  return m;
}

export interface Rig {
  posed: Posed;
  /** Sets the body where it stands, in the frame of the move it is in (a move its model has no clip of leaves it as it was). */
  pose(): void;
}

/** The body of entity `e`, roster creature `id`, in the first of its shapes: undefined for one that has no model. */
export function rigOf(g: Game, e: Entity, id: string, variant?: Variant): Rig | undefined {
  const def = variant ? variantOf(getEntity(id)!, variant) : getEntity(id);
  const asset = def?.model && assetAt(def, 0);
  if (!asset) return undefined;
  const c = g.ecs.c;
  const model = modelOf(asset);
  const n = model.bones.length;
  const [pose, scratch] = [createPose(n), createScratch(n)];
  const posed: Posed = { model, mats: new Float32Array(n * 12), scale: c.body.get(e)!.height / model.height };
  const lay = (clip: string, frame: number): void => {
    const [tr, k] = [c.transform.get(e), model.clips.get(clip) ?? model.clips.get(model.borrows[clip]!)];
    if (!tr || !k) return;
    sampleClip(k, frame, pose);
    boneMatrices(model, pose, { x: tr.pos.x, y: tr.pos.y, z: tr.pos.z, yaw: tr.yaw, scale: posed.scale }, scratch, posed.mats, 0);
  };
  lay('idle', 0);
  return {
    posed,
    pose() {
      const a = c.actor.get(e);
      if (a?.move) lay(a.move, a.frame);
    },
  };
}
