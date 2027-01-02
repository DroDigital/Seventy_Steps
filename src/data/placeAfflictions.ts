/**
 * What the places themselves carry (2026-12-29; docs/AFFLICTIONS.md §2): the mechanisms of the dungeons, the wards on the ways to the open
 * arenas and the bolts of a storm, as the creatures' blows do (data/blowAfflictions.ts), and the cold of the
 * places that are cold. Falling stone and salt only hurt. Data only.
 */

import type { Carried } from './afflictions';
import type { Look } from './arenaWays';
import type { TrapKind } from './dungeonTraps';

/**
 * By the mechanism. 2027-01-02, asked: "bleeding or poisoning should escalate rapidly when triggered by relevant traps": iron that goes through a boot, and a dart with something on it, fill nearly the whole of a gauge at one stroke
 * (they were 60, 45 and 50, the gas 36 a second). The gas works by the second, on whoever stands in it, and is told apart by what it is a gas of (GAS). */
export const TRAP_AFFLICTIONS: Readonly<Partial<Record<TrapKind, Carried>>> = {
  spikes: { kind: 'bleed', load: 95 },
  blades: { kind: 'bleed', load: 80 },
  darts: { kind: 'poison', load: 70 }, // two of them, and it is in the blood
  flames: { kind: 'burn', load: 90 },
  watcher: { kind: 'delirium', load: 45 },
  tide: { kind: 'frost', load: 60 }, // the sea's own cold, let in
};

/** ...but where the same mechanism throws or sends something else, by what that is made of: a harpoon goes through him and has nothing on it, and what comes down the Rue d'Auseil in waves is the music. */
export const TRAP_MATTERS: Readonly<Partial<Record<TrapKind, Partial<Record<Look, Carried>>>>> = {
  darts: { brine: { kind: 'bleed', load: 85 } },
  tide: { sign: { kind: 'delirium', load: 55 } },
};

/** A second in the gas: of the mind, or of the breath. */
export const GAS: Readonly<Record<'sanity' | 'stamina', Carried>> = {
  sanity: { kind: 'delirium', load: 40 },
  stamina: { kind: 'poison', load: 55 },
};

/** By the look of the ward. */
export const WARD_AFFLICTIONS: Readonly<Partial<Record<Look, Carried>>> = {
  flame: { kind: 'burn', load: 55 },
  bolt: { kind: 'burn', load: 45 },
  spore: { kind: 'poison', load: 75 },
  coil: { kind: 'poison', load: 75 }, // Yig's
  glass: { kind: 'bleed', load: 75 },
  frost: { kind: 'frost', load: 60 },
  brine: { kind: 'frost', load: 40 },
  void: { kind: 'frost', load: 40 },
  eye: { kind: 'delirium', load: 45 },
  sign: { kind: 'delirium', load: 45 },
};

/** A storm's bolt: it sets no one alight where the storm is one of rain (systems/wet.ts), but it does in driven snow and in sand. */
export const BOLT: Carried = { kind: 'burn', load: 70 };

/**
 * The cold of a place (2027-01-02, asked: "the freeze gauge should fill gradually and continuously while traversing snowy regions"; systems/cold.ts): what it fills of the investigator's gauge a second, for as long as they are
 * out in it. Three minutes and more at a walk under a still sky, and one in a blizzard. What lives in such a place is used to it: no enemy's gauge fills by it.
 */
export const COLD = {
  every: 10, // frames between two touches of it
  felt: 0.4, // how full the gauge is when it is said what it is, the first times
  realms: (__DEMO__ ? {} : { mountains: 0.65, cloud_summit: 0.5 }) as Readonly<Record<string, number>>, // the plateau of Leng and beyond; Hatheg-Kla's top
  snow: 0.45, // where snow lies in any other land
  rooms: { 'munoz_rooms/cold': 0.8 } as Readonly<Record<string, number>>, // ("Cool Air": his engine keeps the room at the cold of winter, and stops with him)
  driven: { storm: 2.4, rain: 2, gale: 1.6 } as Readonly<Record<string, number>>, // times as much in driven snow, by the weather
  water: 2.5, // ...in water
  runs: 0.5, // ...for one who runs: it warms them
  petrol: 1 / 3, // ...and by a lantern that burns petrol, which is hot enough to be felt
} as const;
