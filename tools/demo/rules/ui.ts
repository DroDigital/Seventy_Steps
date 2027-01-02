/** The demo's pruning of the ui (docs/DEMO_BUILD.md): see rules/index.ts. */

import type { PruneRule } from '../prune.ts';
import { kept } from './keep.ts';

const weapons = kept('weapons');
const bosses = kept('bosses');

export const rules: readonly PruneRule[] = [
  { file: 'src/ui/relicGlyphs.ts', decl: 'MARKS', shape: 'properties', keep: () => false }, // the relics are the rest of the game's
  { file: 'src/ui/weaponGlyphs.ts', decl: 'MARKS', shape: 'properties', keep: weapons },
  { file: 'src/ui/keepsakeGlyphs.ts', decl: 'MARKS', shape: 'properties', keep: kept('keepsakes') },
  { file: 'src/ui/endingSigns.ts', decl: 'ENDING_SIGNS', shape: 'properties', keep: () => false }, // the endings, which the demo does not reach
  { file: 'src/ui/hints.ts', decl: 'BOSS_HINTS', shape: 'properties', keep: bosses },
  { file: 'src/ui/leafArt.ts', decl: 'ERRAND_SIGN', shape: 'properties', keep: (id) => kept('errands')(id) || kept('placeThings')(id) },
  { file: 'src/ui/journeys.ts', decl: 'GATE_CALLED', shape: 'properties', keep: kept('gates') }, // what the dark calls a gate, where the map has another name for it
];

export const rest: readonly string[] = [];
