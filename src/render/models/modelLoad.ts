/**
 * Reads the creatures' baked models (docs/CREATURE_MODELS.md): one compact binary file a creature under `creatures/models`,
 * fetched and parsed under the veil when the switch is on (render/models/modelSwitch.ts), so no creature waits for its body
 * when it first appears. A model that fails to load leaves its creature drawn as its sprite.
 */

import { ENTITIES } from '../../data/registry';
import { parseModel, type CreatureModel } from './modelFormat';
import { showsModel } from './modelSwitch';

const loaded = new Map<string, CreatureModel>();
export const MODEL_LOAD = { ms: 0, bytes: 0 }; // what the last load took, for the proof (docs/CREATURE_MODELS.md §13)

/** The model baked as `asset`, once read. */
export const loadedModel = (asset: string): CreatureModel | undefined => loaded.get(asset);
export const loadedModels = (): readonly CreatureModel[] => [...loaded.values()];

/** Every asset the edition's creatures name that the switch shows (an eldritch or boss variant draws its base's). */
export const modelAssets = (): string[] => [...new Set(ENTITIES.flatMap((d) => (showsModel(d.model) ? [d.model.asset] : [])))];

export async function loadCreatureModels(assets: readonly string[] = modelAssets()): Promise<void> {
  const from = performance.now();
  await Promise.all(assets.filter((a) => !loaded.has(a)).map(async (asset) => {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}creatures/models/${asset}.s7m`);
      if (!response.ok) throw new Error(`${response.status}`);
      const model = parseModel(await response.arrayBuffer());
      loaded.set(asset, model);
      MODEL_LOAD.bytes += model.bytes;
    } catch (error) {
      console.warn(`creature model ${asset} could not be read: its sprite is drawn`, error);
    }
  }));
  MODEL_LOAD.ms = performance.now() - from;
}
