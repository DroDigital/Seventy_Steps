/**
 * The lantern's combustion (2026-12-28, asked: "The lantern's combustion is now more dynamic and realistic"; render/lanternFire.ts works it, docs/LANTERN.md "The flame").
 * One fire: the flame that is seen, the light it throws, its halo, its smoke and its sound all come from it. Metres, seconds.
 */

import type { LanternOilId } from './lanternOils';

export const LANTERN_FIRE = {
  nodes: 10, // places up the flame its shape is known at
  step: 1 / 240, // seconds: the longest step it is worked in
  tall: 0.046, // metres it stands over the wick, burning quietly: to the chimney's mouth, and up into it as it flares
  least: 0.22, // of that, what is left of it as it goes out: a bead on the wick
  wide: 0.0118, // half its breadth along the wick, which is flat...
  thin: 0.0074, // ...and across it
  hot: [0.93, 0.0052] as const, // the hottest it is seen, on the fires' own scale (its body is gold, only its heart pale), and the metres of burning gas that make it most of that
  rise: [0.24, 0.86] as const, // m/s its gases climb at, at the wick and at its tip: what happens at its foot is seen at its tip a tenth of a second later
  pull: 1.25, // how hard a jolt draws it over, against what it does to the lantern: hot gas is light, and leans into the way the lantern is hurried
  drag: 5, // how soon that is spent, a second
  glass: 0.6, // the share of the room in the globe it may lean through
  // It burns by a balance of oil and air that swings before it settles: a gust robs it, and it flares up after.
  beat: 11.5, // how quickly it would swing, radians a second
  zeta: 0.34, // how soon that dies
  puffs: 10.5, // times a second it puffs, as every flame with a free edge does...
  puff: [0.09, 0.4] as const, // ...and how much of its breadth, quiet and stirred
  // What stirs it, each to its own most: the air it is carried through, the jolts, the rain on the hood.
  air: [0.35, 4.8, 0.86] as const, // m/s from which the draught through its tubes is felt, at which it is all it can be, and how much that stirs it (a gale stirred it by a quarter once, and it stood there calmer than at rest)
  blown: 0.85, // how hard that draught lays it over to the lee side, by its gusts
  jolt: [1.5, 15, 0.8] as const, // m/s², the same
  rain: 0.22,
  stirs: [16, 2.1] as const, // how quickly it is stirred, and calms, a second
  robbed: 0.3, // how much of its oil a full jolt keeps from it
  gust: 0.42, // how much its burning comes and goes while it is stirred
  calm: 0.09, // and while nothing stirs it
  duck: [0.36, 0.55] as const, // now and then a breath of air finds it at rest: how low it ducks, and how often that is looked for, a second
  smokes: [1.12, 1.5] as const, // it burns too high for its air and smokes from the first of these on, wholly at the second
  drifts: 1.5, // m/s²: what wanders through the air about it at rest, so that it is never still
  throws: [0.52, 13] as const, // of its flicker, the share its light has on what is round about, and how quickly that follows it: a flame may dance, a room must not blink
  ember: 1.5, // seconds the wick glows on when the flame has gone
  wisp: 2.6, // ...and gives off its thread of smoke
  settle: 0.5, // seconds it is worked in one go at the most (a stall, a journey): it is let settle
};

/** The weather as the flame has it, m/s: what always stirs out of doors, what each part of the world's wind (`uWind`) over a calm night's brings, and what is left of it between two gusts. */
export const LANTERN_WIND = { calm: 0.35, each: 2.6, lulls: 0.3, snow: 0.4 } as const; // (snow: how much of rain's hiss there is in it)

export interface OilFire {
  tall: number; // how high it stands, of plain oil's
  wide: number; // how broad
  stirs: number; // how much of what stirs it, it feels: a thin spirit all of it, a heavy oil little
  puffs: number; // how fast it puffs
  light: number; // how strong its light is
  smoke: number; // how much it smokes at any time
  sparks: number; // sparks a second
}

/** How each oil burns, beside the plain one. */
export const OIL_FIRES: Readonly<Record<LanternOilId | 'plain', OilFire>> = {
  plain: { tall: 1, wide: 1, stirs: 1, puffs: 1, light: 1, smoke: 0, sparks: 0 },
  olibanum: { tall: 0.94, wide: 1.06, stirs: 0.7, puffs: 0.75, light: 1, smoke: 0.55, sparks: 0 }, // resin in oil: slow, round and sweetly smoking
  petrol: { tall: 1.3, wide: 1.1, stirs: 1.5, puffs: 1.45, light: 1.16, smoke: 0.35, sparks: 7 }, // a spirit no lamp is made for: high, ragged, spitting
  sanctuary: { tall: 1.18, wide: 0.92, stirs: 0.3, puffs: 0.6, light: 1.08, smoke: 0, sparks: 0 }, // the clearest olive oil: tall, and nearly still
  river: { tall: 0.84, wide: 1.2, stirs: 0.55, puffs: 0.5, light: 0.94, smoke: 0.12, sparks: 0 }, // "sick": low, broad, heavy, slow
  ghazi: { tall: 1.06, wide: 0.98, stirs: 0.85, puffs: 1.1, light: 0.98, smoke: 0.2, sparks: 2.5 }, // a powder in it that flashes as it goes
  dothur: { tall: 1.12, wide: 1.12, stirs: 0.6, puffs: 0.66, light: 1.02, smoke: 0.15, sparks: 0 }, // a torch's fire, broad and stately
};
