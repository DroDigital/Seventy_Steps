/** The loot taken up (2026-12-10, render/lootTake.ts): how its picture lifts, turns and is drawn into the investigator, and the light it sheds. */
type Rgb = readonly [number, number, number];

export const LOOT_TAKE = {
  seconds: 0.85, // from the touch to the last of it gone into the chest
  lift: 0.22, // metres it rises off the ground before it is drawn
  rise: 0.28, // the share of the time it rises and swells; the rest it is drawn in
  swell: 0.12, // how much larger it grows as it rises
  spin: 9, // radians it turns while it is drawn, quickening
  fade: [0.35, 0.95] as const, // the share of the time over which it is dithered away
  glow: 0.7, // the light it gives as it goes, added to its own at the height of the rise
  burst: 14, // motes thrown up as it is touched
  trail: 2, // motes it sheds a frame while drawn
  most: 6, // takings drawn at once; an older one goes at once
};

/** The light each find gives as it is taken, by its model (a weapon's by its prefix): the colour of what was in it. */
export const TAKE_HUES: Readonly<Record<string, Rgb>> = {
  cache: [0.35, 0.95, 0.55],
  shardCache: [0.95, 0.3, 0.75],
  keepsake: [0.98, 0.82, 0.5],
  errand: [1, 0.95, 0.82],
  flask: [0.95, 0.62, 0.22],
  ammo: [0.95, 0.78, 0.42],
  silverAmmo: [0.8, 0.9, 1],
  vial: [0.45, 1, 0.6],
  arm: [0.85, 0.9, 1],
};
