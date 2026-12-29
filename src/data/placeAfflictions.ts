/**
 * What the places themselves carry (2026-12-29; docs/AFFLICTIONS.md §2): the mechanisms of the dungeons, the wards on the ways to the open
 * arenas and the bolts of a storm, as the creatures' blows do (data/blowAfflictions.ts). Falling stone and salt only hurt. Data only.
 */

import type { Carried } from './afflictions';
import type { Look } from './arenaWays';
import type { TrapKind } from './dungeonTraps';

/** By the mechanism. The gas works by the second, on whoever stands in it, and is told apart by what it is a gas of (GAS). */
export const TRAP_AFFLICTIONS: Readonly<Partial<Record<TrapKind, Carried>>> = {
  spikes: { kind: 'bleed', load: 60 },
  blades: { kind: 'bleed', load: 45 },
  darts: { kind: 'poison', load: 50 }, // two of them, and it is in the blood
  flames: { kind: 'burn', load: 70 },
  watcher: { kind: 'delirium', load: 45 },
  tide: { kind: 'frost', load: 45 }, // the sea's own cold, let in
};

/** A second in the gas: of the mind, or of the breath. */
export const GAS: Readonly<Record<'sanity' | 'stamina', Carried>> = {
  sanity: { kind: 'delirium', load: 32 },
  stamina: { kind: 'poison', load: 36 },
};

/** By the look of the ward. */
export const WARD_AFFLICTIONS: Readonly<Partial<Record<Look, Carried>>> = {
  flame: { kind: 'burn', load: 55 },
  bolt: { kind: 'burn', load: 45 },
  spore: { kind: 'poison', load: 50 },
  coil: { kind: 'poison', load: 45 }, // Yig's
  glass: { kind: 'bleed', load: 45 },
  frost: { kind: 'frost', load: 60 },
  brine: { kind: 'frost', load: 40 },
  void: { kind: 'frost', load: 40 },
  eye: { kind: 'delirium', load: 45 },
  sign: { kind: 'delirium', load: 45 },
};

/** A storm's bolt. */
export const BOLT: Carried = { kind: 'burn', load: 70 };
