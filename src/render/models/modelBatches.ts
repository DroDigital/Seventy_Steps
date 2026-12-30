/**
 * What the creatures' models are drawn in: a batch (modelBatch.ts) for each model in each of its skins, one set to a scene. The views draw from it
 * (modelViews.ts); before the menu it is filled in the dark, so that every body's programs are made with the world's (2026-12-28: render/stage.ts).
 */

import type * as THREE from 'three';
import type { EntityDef } from '../../data/schema';
import { WORLD } from '../../data/tuning';
import { WRONGNESS } from '../eldritch';
import { createModelBatch, type ModelBatch } from './modelBatch';
import type { CreatureModel } from './modelFormat';
import { loadedModels } from './modelLoad';
import { swarmOf } from './modelSwarm';
import { MODELS } from './modelSwitch';

const CAPACITY = WORLD.maxActive + 36; // creatures of one model and skin drawn at once: all the world lets live, though all are of one kind, and room for the dying, what deaths leave and severed pieces (2026-12-25: it was 24, and the rest of a pack was not drawn)

export interface ModelBatches {
  /** The one `model` is drawn from in the skin `skin`, made the first time it is asked for. */
  of(model: CreatureModel, skin: string, tier: EntityDef['tier']): ModelBatch;
  all(): Iterable<ModelBatch>;
}

const sets = new WeakMap<THREE.Scene, ModelBatches>();

/** A scene's. */
export function batchesIn(scene: THREE.Scene): ModelBatches {
  let set = sets.get(scene);
  if (set) return set;
  const made = new Map<string, ModelBatch>();
  set = {
    of(model, skin, tier) {
      const key = `${model.id}:${skin}`;
      let b = made.get(key);
      if (!b) made.set(key, (b = createModelBatch(scene, model, skin, CAPACITY * (swarmOf(model)?.count ?? 1), MODELS.filter, WRONGNESS[tier]))); // (a swarm's members each take a row)
      return b;
    },
    all: () => made.values(),
  };
  sets.set(scene, set);
  return set;
}

/** One for every model that has been read, in every skin it has, a batch a step: so that their programs are compiled with the world's, before its first frame. */
export function* everyBatch(scene: THREE.Scene): Generator<void, void> {
  if (!MODELS.on) return;
  const batches = batchesIn(scene);
  for (const model of loadedModels()) {
    for (const skin of Object.keys(model.skins)) {
      batches.of(model, skin, 'lesser');
      yield;
    }
  }
}
