/**
 * Reads the creatures' baked models (docs/CREATURE_MODELS.md): one compact binary file a creature under `creatures/models`,
 * fetched and parsed under the veil when the switch is on (render/models/modelSwitch.ts), so no creature waits for its body
 * when it first appears. A model that fails to load leaves its creature drawn as its sprite.
 */

import { still } from '../../core/jobs';
import { assetsOf } from '../../data/modelAssets';
import { ENTITIES } from '../../data/registry';
import type { EntityDef } from '../../data/schema';
import { parseModel, type CreatureModel } from './modelFormat';
import { showsModel } from './modelSwitch';
import { tidied } from './skinStray';

const loaded = new Map<string, CreatureModel>();
export const MODEL_LOAD = { ms: 0, bytes: 0 }; // what the last load took, for the proof (docs/CREATURE_MODELS.md §13)

/** The model baked as `asset`, once read. */
export const loadedModel = (asset: string): CreatureModel | undefined => loaded.get(asset);
export const loadedModels = (): readonly CreatureModel[] => [...loaded.values()];

/** Every asset the edition's creatures name that the switch shows: each one's, and its variants' and phases' own (an eldritch or boss variant draws its base's unless it names its own: data/modelAssets.ts). */
export const modelAssets = (entities: readonly EntityDef[] = ENTITIES): string[] => [...new Set(entities.flatMap((d) => (showsModel(d.model) ? assetsOf(d) : [])))];

export async function loadCreatureModels(assets: readonly string[] = modelAssets()): Promise<void> {
  const from = performance.now();
  await Promise.all(assets.filter((a) => !loaded.has(a)).map(async (asset) => {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}creatures/models/${asset}.s7m`);
      if (!response.ok) throw new Error(`${response.status}`);
      const bytes = await response.arrayBuffer();
      await still();
      const model = tidied(parseModel(bytes));
      loaded.set(asset, model);
      MODEL_LOAD.bytes += model.bytes;
    } catch (error) {
      console.warn(`creature model ${asset} could not be read: its sprite is drawn`, error);
    }
  }));
  MODEL_LOAD.ms = performance.now() - from;
}
