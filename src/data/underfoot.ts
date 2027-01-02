/**
 * What each realm's ground is to a foot where the photographed grounds lie (2027-01-02; docs/GROUNDS.md): the land's own, and the two that lie over it in patches, the second on its slopes too. It is named as
 * the steps and the prints know it (world/groundKind.ts). What a realm wears is render/groundFaces.ts's to say, and tests/groundKind.test.ts holds the two together: until now ash was heard as rot, and the
 * bare rock of a slope as turf. Also where the patches lie, for the shader that draws them (render/shaders/patches.ts) and for the foot. Data only.
 */

import type { GroundTexture } from './regions';

/** A realm whose ground is no more than its biome says (data/regions.ts) is not here. */
export const UNDERFOOT: Readonly<Record<string, readonly [land: GroundTexture, first: GroundTexture, second: GroundTexture]>> = {
  hub: ['grass', 'leaves', 'dirt'],
  arkham: ['grass', 'dirt', 'dirt'], // ash, and what was burnt
  dunwich: ['grass', 'gravel', 'stone'],
  innsmouth: ['mud', 'gravel', 'sand'],
  providence: ['grass', 'leaves', 'grass'],
  vermont: ['leaves', 'grass', 'stone'], // the mould of the woods, moss, and the tors
  pnakotus: ['sand', 'sand', 'gravel'],
  kn_yan: ['slab', 'grass', 'gravel'],
  dreamlands: ['grass', 'leaves', 'dirt'], // (petals)
  rlyeh: ['stone', 'rot', 'stone'],
  yuggoth: ['flesh', 'rot', 'stone'],
  d_edge: ['grass', 'leaves', 'dirt'],
  p_edge: ['grass', 'leaves', 'dirt'],
  v_edge: ['grass', 'leaves', 'dirt'],
};

/** Of the land's slow noise (shaders/patches.ts `patchShare`): from where the one patch lies and how soft its edge is; and with two, the first's the same, below what the second lies, and how much of that a slope adds. */
export const PATCHES = { one: [0.54, 0.08], two: [0.54, 0.1, 0.42, 0.7] } as const;
