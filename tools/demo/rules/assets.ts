/** The demo's pruning of the assets (docs/DEMO_BUILD.md): see rules/index.ts. */

import type { PruneRule } from '../prune.ts';
import { hasEffect, kept, weaponGripsOrOther, weaponPartsOrOther, weaponsOrOther } from './keep.ts';

/** The models the arenas and the places stand, by id (data/models): each pack's record and its index's. */
const models = kept('models');
const setKits = kept('setKits');
const modelFiles = ['bossIndex', 'bossPack', 'kenneyIndex', 'kenneyPack', 'webIndex', 'webPack', 'gateIndex', 'gatePack', 'builtIndex'];
const modelDecl: Record<string, string> = { bossIndex: 'BOSS_INFO', builtIndex: 'BUILT_INFO', bossPack: 'BOSS_PACK', kenneyIndex: 'KENNEY_INFO', kenneyPack: 'KENNEY_PACK', webIndex: 'WEB_INFO', webPack: 'WEB_PACK', gateIndex: 'GATE_INFO', gatePack: 'GATE_PACK' };

export const rules: readonly PruneRule[] = [
  { file: 'src/render/boats/builtModels.ts', decl: 'BUILT', shape: 'properties', keep: models }, // (those built in code under a kit's name)
  ...modelFiles.map((f): PruneRule => ({ file: `src/data/models/${f}.ts`, decl: modelDecl[f]!, shape: 'properties', keep: models })),
  { file: 'src/data/models/solidsFill.ts', decl: 'SOLIDS_FILL', shape: 'properties', keep: models, mustRemove: false }, // (2026-12-14: the boxes read from a model's faces)
  { file: 'src/data/sceneKits.ts', decl: 'SCENE_SOLIDS', shape: 'properties', keep: models, mustRemove: false }, // (2026-12-25: what a model is solid in where a secret's scene stands it)
  { file: 'src/data/models/index.ts', decl: 'ENCLOSURE_MODELS', shape: 'elements', by: 'self', keep: models, mustRemove: false },
  { file: 'src/data/effectSets.ts', decl: 'EFFECT_SETS', shape: 'properties', keep: hasEffect }, // (2026-12-31: the recorded effects)
  // the investigator's clips and parts: the weapons the demo keeps (a move of another weapon is `axe.guard`)
  { file: 'src/data/player/playerClips.ts', decl: 'PLAYER_CLIPS', shape: 'properties', keep: weaponsOrOther() },
  { file: 'src/data/player/playerIndex.ts', decl: 'PLAYER_PARTS', shape: 'elements', by: 'id', keep: weaponPartsOrOther() },
  { file: 'src/data/player/playerHands.ts', decl: 'PLAYER_HANDS', path: ['R'], shape: 'properties', keep: weaponGripsOrOther() },
  { file: 'src/data/player/playerIndex.ts', decl: 'PLAYER_KNOBS', shape: 'properties', keep: kept('weapons') },
  { file: 'src/data/player/playerIndex.ts', decl: 'PLAYER_WEAPON_ENDS', shape: 'properties', keep: kept('weapons') },
  // what a blow of each weapon gives, how thick a limb it goes through, how clean it leaves it, and what it does to a crate (2026-12-28, docs/IMPACT.md)
  { file: 'src/data/ailLook.ts', decl: 'BLADE_SPAN', shape: 'properties', keep: weaponsOrOther() }, // (where an oil lies on each, 2026-12-29)
  { file: 'src/data/impact.ts', decl: 'PUSH', shape: 'properties', keep: weaponsOrOther() },
  { file: 'src/data/impact.ts', decl: 'SEVERS', shape: 'properties', keep: weaponsOrOther() },
  { file: 'src/data/stumpTuning.ts', decl: 'RAGGED', shape: 'properties', keep: weaponsOrOther() },
  { file: 'src/data/breakables.ts', decl: 'BREAKS', path: ['hurt'], shape: 'properties', keep: weaponsOrOther() },
  // the set pieces that burn (data/burns.ts, 2026-11-27): those the demo stands, a model or a built piece
  { file: 'src/data/burns.ts', decl: 'BURNING_MODEL_IDS', shape: 'elements', by: 'self', keep: (id) => models(id) || setKits(id) },
  { file: 'src/data/breakables.ts', decl: 'FORM_OF', shape: 'properties', keep: models }, // (which of the models come apart, 2026-12-28)
  { file: 'src/render/breaks/comeApart.ts', decl: 'MADE', shape: 'properties', keep: models },
  // the models with faces of two colours in one plane (render/modelTwins.ts, 2026-12-22)
  { file: 'src/render/modelTwins.ts', decl: 'TWINNED_IDS', shape: 'elements', by: 'self', keep: models },
  // the models mended as they are read, and those whose colours were read as the wrong stuff (render/modelMends.ts, 2026-12-22)
  { file: 'src/render/modelMends.ts', decl: 'MENDS', shape: 'properties', keep: models },
  { file: 'src/render/modelMends.ts', decl: 'MATTER', shape: 'properties', keep: models },
  { file: 'src/render/modelMends.ts', decl: 'GROWN_ON', shape: 'properties', keep: models },
];

export const rest: readonly string[] = [];
