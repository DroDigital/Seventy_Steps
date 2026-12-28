/** The demo's pruning of the render (docs/DEMO_BUILD.md): see rules/index.ts. */

import type { PruneRule } from '../prune.ts';
import { kept } from './keep.ts';

const weapons = kept('weapons');
const dungeons = kept('dungeons');
const ofDungeon = (key: string): boolean => dungeons(key.split('/')[0]!); // a table keyed 'dungeon' or 'dungeon/room'

export const rules: readonly PruneRule[] = [
  { file: 'src/render/armsMeshes.ts', decl: 'ARMS', shape: 'properties', keep: weapons },
  { file: 'src/render/curios.ts', decl: 'RELICS', shape: 'properties', keep: () => false }, // the relics' forms, and those of the keepsakes the demo's secrets do not hold (the menus show them)
  { file: 'src/render/curios.ts', decl: 'KEEPSAKES', shape: 'properties', keep: kept('keepsakes') },
  { file: 'src/render/errandCurios.ts', decl: 'FORMS', shape: 'properties', keep: kept('errands') }, // the things the side quests send one to fetch (2026-12-27)
  { file: 'src/render/placeCurios.ts', decl: 'PLACE_FORMS', shape: 'properties', keep: kept('placeThings') }, // and those of whoever waits at a place (2026-12-28)
  // (2026-12-13) the Deep package's rooms' own builders and air (render/lore/deep*.ts, data/lore/airDeep.ts), by 'dungeon/room'
  ...['deepTsath:TSATH_ROOMS', 'deepRlyeh:RLYEH_ROOMS', 'deepYuggoth:YUGGOTH_ROOMS', 'deepVoid:VOID_ROOMS', 'deepKadath:KADATH_ROOMS', 'deepSlumber:SLUMBER_ROOMS'].map((f): PruneRule => {
    const [file, decl] = f.split(':') as [string, string];
    return { file: `src/render/lore/${file}.ts`, decl, shape: 'properties', keep: ofDungeon };
  }),
  { file: 'src/data/lore/airDeep.ts', decl: 'AIR', shape: 'properties', keep: ofDungeon },
];

export const rest: readonly string[] = [];
