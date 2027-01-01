/**
 * All that the world is made of and that is read from a file, read once: the arenas' and the dungeons' models, the plants, the people, the mounts, the
 * flames, the creatures and the investigator's lantern (2026-12-28), the four eyes of the HUD's dial, and the sculpts among the lands' wonders. It is begun before the menu (ui/ready.ts), and the game waits for whatever
 * of it is still on its way (main.ts).
 */

import { loadFigureModels } from './figureModels';
import { loadFireBook } from './fireBook';
import { loadFlora } from './floraData';
import { loadEyeModels } from './instrument/eyeModels';
import { loadLanternModel } from './lanternModel';
import { loadModels } from './modelKit';
import { loadLifeModels } from './models/lifeLoad';
import { loadCreatureModels } from './models/modelLoad';
import { MODELS } from './models/modelSwitch';
import { loadMountModels } from './mountModels';
import { loadSculpts } from './wonders/sculpts';

const FILES = {
  models: loadModels,
  flora: loadFlora,
  people: () => loadFigureModels(),
  mounts: () => loadMountModels(__DEMO__ ? ['horse', 'wagon'] : undefined),
  fires: loadFireBook,
  creatures: async () => (MODELS.on ? void (await Promise.all([loadCreatureModels(), loadLifeModels()])) : undefined),
  eyes: loadEyeModels,
  lantern: loadLanternModel,
  wonders: async () => (__DEMO__ ? undefined : loadSculpts()), // (none of them stands in a land of the demo's)
} satisfies Record<string, () => Promise<void>>;
export type Asset = keyof typeof FILES;
export const ASSETS = Object.keys(FILES) as Asset[];

const reading = new Map<Asset, Promise<void>>();

/** Read by whoever asks for it first; again, where that failed. */
export function asset(name: Asset): Promise<void> {
  let one = reading.get(name);
  if (!one) {
    reading.set(name, (one = FILES[name]()));
    one.catch(() => reading.delete(name));
  }
  return one;
}

export const everyAsset = async (): Promise<void> => void (await Promise.all(ASSETS.map(asset)));
