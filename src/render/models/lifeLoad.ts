/**
 * Reads the small lives' models (docs/FAUNA_MODELS.md): one file a body under `creatures/life`, in the creatures' own format, fetched under the veil
 * beside theirs (render/assets.ts). One that cannot be read leaves its critter drawn as its sprite was, and a scene's as the shapes they were.
 */

import { still } from '../../core/jobs';
import type { CritterId } from '../../data/fauna';
import { LIFE_MODELS } from '../../data/lifeModels';
import { WATER_BODIES } from '../../data/waterLives';
import { parseModel, type CreatureModel } from './modelFormat';
import { MODELS } from './modelSwitch';

const loaded = new Map<string, CreatureModel>();

const assetsOf = (critter: CritterId): string[] => {
  const life = LIFE_MODELS[critter];
  return [life?.still, life?.wing, life?.hung].filter((a): a is string => !!a);
};

/** Every body the edition's small lives have. */
export const lifeAssets = (): string[] => [...(Object.keys(LIFE_MODELS) as CritterId[]).flatMap(assetsOf), ...WATER_BODIES];

/** The body baked as `asset`, once read. */
export const lifeModel = (asset: string): CreatureModel | undefined => loaded.get(asset);

/** Whether a critter is drawn in its own body: it has one, all of it is read, and models are drawn at all. */
export function lifeShown(critter: CritterId): boolean {
  const assets = assetsOf(critter);
  return MODELS.on && assets.length > 0 && assets.every((a) => loaded.has(a));
}

export async function loadLifeModels(assets: readonly string[] = lifeAssets()): Promise<void> {
  await Promise.all(assets.filter((a) => !loaded.has(a)).map(async (asset) => {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}creatures/life/${asset}.s7m`);
      if (!response.ok) throw new Error(`${response.status}`);
      const bytes = await response.arrayBuffer();
      await still();
      loaded.set(asset, parseModel(bytes));
    } catch (error) {
      console.warn(`small life ${asset} could not be read: its sprite is drawn`, error);
    }
  }));
}
