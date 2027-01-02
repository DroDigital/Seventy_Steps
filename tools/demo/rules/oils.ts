/**
 * The demo's pruning of the lantern's oils (docs/DEMO_BUILD.md, docs/LANTERN.md; 2026-12-28): see rules/index.ts. The one that nobody sells, carries or
 * has left lying in the demo's two realms is cut from every table that tells of the six, wherever its id stands in a key.
 */

import type { PruneRule } from '../prune.ts';
import { oilsOrOther } from './keep.ts';

const keep = oilsOrOther();
const table = (file: string, decl: string, path?: readonly string[]): PruneRule => ({ file, decl, shape: 'properties', keep, ...(path && { path }) });
const list = (file: string, decl: string): PruneRule => ({ file, decl, shape: 'elements', by: 'self', keep });

export const rules: readonly PruneRule[] = [
  // what it is, and what it does
  list('src/data/lanternOils.ts', 'LANTERN_OIL_IDS'),
  table('src/data/lanternOils.ts', 'LANTERN_OILS'),
  // how it burns, lights, smokes and sounds
  table('src/data/lanternFire.ts', 'OIL_FIRES'),
  table('src/data/lanternLook.ts', 'LANTERN_LIGHTS'),
  table('src/data/lanternMotes.ts', 'OIL_MOTES'),
  table('src/data/lanternSmoke.ts', 'OIL_SMOKES'),
  table('src/data/lanternSounds.ts', 'OIL_SOUNDS'),
  table('src/data/sampleLevels.ts', 'SAMPLE_LEVELS'),
  // what it comes in, and where it is found
  table('src/render/oilVessels.ts', 'FORMS'),
  table('src/data/wares.ts', 'WARES'),
  list('src/data/foeLoot.ts', 'LOOT_IDS'),
  list('src/data/foeLoot.ts', 'SUPPLIES'),
  ...['dream', 'galley'].map((purse) => table('src/data/foeLoot.ts', 'PURSES', [purse])),
  table('src/data/foeLootTuning.ts', 'MATTER_OF'),
  table('src/data/foeLootTuning.ts', 'LOOT_HUES'),
  // its signs on the screen, and its words
  table('src/ui/leafArt.ts', 'SIGN_OF'),
  table('src/ui/lootFeed.ts', 'LOOT_SIGN'),
  ...(['en', 'de', 'fr', 'es'] as const).map((l) => table(`src/data/lang/oils/${l}.ts`, `${l.toUpperCase()}_OILS`)),
  ...(['de', 'fr', 'es'] as const).map((l) => table(`src/data/lang/story/${l}/wares.ts`, `${l.toUpperCase()}_WARES`)),
];

export const rest: readonly string[] = [];
