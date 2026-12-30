/**
 * How many enemies may stand together (2026-12-25, asked: "in some dungeons or POIs the enemy density is too high and can be
 * frustrating"; docs/LEVEL_DESIGN.md, "How thick the enemies stand"). The crowds had been written before the rebalance (docs/REBALANCE.md),
 * for enemies that cost a half or a third of the health its own do; it made the enemies stronger and left as many of them together.
 *
 * A crowd is counted by weight, not by heads: a swarm is half a man, a greater creature two.
 *   - The land: `most` within `reach` metres of any one of them, and `wider` times that within `wide`; those of its posts that would crowd it
 *     past that are left out (world/crowds.ts).
 *   - Its places: `guard`, and no more (2026-12-27, asked again: "the high density of enemies at points of interest (POIs) results in frustrating
 *     combat encounters": nearly every place was guarded by all its region's `most` allowed). A guard is written so (data/pois*.ts, monuments*.ts),
 *     and the land's posts near one keep to its measure, not to theirs.
 *   - A dungeon's rooms: the measure the Stairs of Slumber were given by play (round 121), in every dungeon: two at most where one can only
 *     go on or back, three in a hall, and never three rooms in a row that hold any. Two rooms side by side hold no more than `most` together.
 * tests/crowds.test.ts holds all of it.
 */

import { VERMIN_PRESS } from './regionPress';
import type { EntityDef } from './schema';

export const CROWD = {
  reach: 16, // metres: as far as a creature's call to its kind carries (AI.call), so all that may come to one fight
  wide: 40, // ...and as far as a long fight is driven, giving ground: whoever it passes joins it (at the Mill at the Falls, nine at once)
  wider: 2,
  swarm: 0.5,
  greater: 2,
  most: {
    hub: 3, arkham: 3, // the first hours
    ...(__DEMO__ ? {} : { // (the demo ends with them)
      dunwich: 4, innsmouth: 4, providence: 4, vermont: 4,
      dreamlands: 4, // the first realm past the waking world
      pale_lattice: 4, piping_dark: 4, // nearly all that lives there is great: a third beside two of them was a camp that could only be run from
    }),
  } as Readonly<Record<string, number>>,
  mostBeyond: 5, // every other realm
  guard: { hub: 2, arkham: 2 } as Readonly<Record<string, number>>, // the guard of a place: a pair in the first hours...
  guardBeyond: 3, // ...and three, or a greater creature and one more, everywhere else
  room: { narrow: 2, hall: 3, inARow: 2, greaterNarrow: 1, greaterHall: 2 },
};

/** What a creature weighs in a crowd. One that only a sunken mind can see weighs as a man: few ever meet it. */
export const crowdWeight = (def: Pick<EntityDef, 'id' | 'tier' | 'hidden'>): number =>
  VERMIN_PRESS.has(def.id) ? CROWD.swarm : def.tier === 'greater' && !def.hidden ? CROWD.greater : 1;

/** The most that may stand together in a region, by weight. */
export const crowdMost = (region: string): number => CROWD.most[region] ?? CROWD.mostBeyond;

/** The most that may guard one of its places, by weight. */
export const guardMost = (region: string): number => CROWD.guard[region] ?? CROWD.guardBeyond;
