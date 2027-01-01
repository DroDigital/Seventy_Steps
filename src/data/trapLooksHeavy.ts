/**
 * How the heavy mechanisms among the dungeons' traps look and move (2026-12-31): the numbers of render/traps/blades.ts, slabs.ts and rollers.ts. What they do is
 * data/levelTuning.ts `TRAP`; what each is made of, data/dungeonTraps.ts `form`. Metres and seconds, unless said. Data only.
 */

/** What swings from a ceiling. */
export const BLADE_LOOK = {
  pivot: 0.1, // under the ceiling
  middle: 0.8, // over the floor at the bottom of its swing: the middle of what strikes (systems/trapHits.ts: from 0.35 to 1.25)
  yoke: 0.22, // the share of the swing that what it hangs from goes along with, late
  smear: { span: 0.2, there: 0.2, tone: [0.5, 0.52, 0.56] }, // radians of its arc it is drawn over, how thick, its colour
  wake: { puffs: 3, grit: 5, ahead: 1.5 }, // what it stirs off the floor at the bottom of each pass, and how fast it is carried after it (m/s)
  ends: { puffs: 2, grit: 4 }, // what its weight shakes from the pivot as it turns
  felt: { by: 0.022, reach: 3.6 },
} as const;

/** What hangs overhead and falls. */
export const SLAB_LOOK = {
  shade: { still: 0.42, warned: 0.86, wide: 0.75, tight: 0.12 }, // the dark under it: how deep as it waits and as it comes, how soft its edge then (metres)
  slip: [{ at: 0.22, by: 0.05 }, { at: 0.58, by: 0.06 }, { at: 0.84, by: 0.05 }], // through its warning it slips so far on what holds it, three times
  strain: 0.012, // metres it shudders by the end of its warning
  sift: { still: 1.4, warned: 170, caught: 0.9 }, // grains a second that fall from its edges; and how much of them shows where there is no light, as it warns
  bounce: { by: 0.05, for: 0.2 }, // it leaps so high from the floor, for so long
  notches: 18, // it is hauled up by so many
  ring: { puffs: 34, chips: 44, out: 3.1 }, // what it drives out along the floor as it lands, and how fast (m/s)
  felt: { by: 0.15, reach: 12 },
} as const;

/** What rolls down a lane. */
export const ROLL_LOOK = {
  perch: 2.62, // metres over the floor that what it waits on stands clear: nobody walks into it
  back: 0.95, // how far behind the place it begins to roll from
  tip: 30, // the last frames of its warning: it goes over the lip, and falls, and is on the floor as it begins to roll
  rock: 0.1, // radians it rocks on its seat by then
  hop: { by: 0.075, every: 1.9 }, // it leaps so high, once in so many metres
  stray: 0.05,
  felt: { by: 0.05, reach: 8, every: 7, land: 0.13 }, // the floor shakes under it: how much, how far off, once in so many frames; and as it comes down
  lies: 3.2, // seconds what is left of it lies there, and then crumbles
  again: [330, 372], // frames into its rest: the next comes down on the perch, and has settled
} as const;
