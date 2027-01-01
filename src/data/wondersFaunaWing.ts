/**
 * What goes on wings in numbers, and is not a small life by itself but a company that goes as one (2027-01-01, asked for: "consider adding more variation for all the different
 * biomes/regions"; docs/FAUNA_REALMS.md): the pigeons of Providence. Render only (render/wonders/): they read the game and write none of it.
 */

/**
 * The pigeons of Providence. "The Haunter of the Dark", of the black church on Federal Hill as Blake saw it from his window: "the birds [...] shunned it [...] he noticed that around the other
 * towers and belfries great flocks of pigeons would flutter, but they never rested here." So they are about every tower but one; and a flock whose way goes over that one parts round it.
 */
export const PIGEONS = {
  region: 'providence',
  size: 1.22, // times its model's (which is 1.2 times life)
  spread: 0.07,
  tone: 0.2, // the share of its realm's colour it takes
  near: 92, // metres from the eye within which a roof has its birds...
  rises: 14, // ...and over how many they come in
  /** Which roofs: every steeple, and of the houses so many. */
  houses: 0.36,
  row: [5, 13] as readonly [number, number], // how many sit on one...
  seats: 26, // ...and how many could
  apart: [0.19, 0.3] as readonly [number, number], // metres from one to the next along a ridge
  gap: 0.16, // the share of them that leave a wider gap
  least: 2.6, // metres over the ground the lowest sits
  /** The coats, as they go in any town: how many of twenty wear each. */
  coats: { base: 9, chequered: 7, dusky: 3, pale: 1 } as Readonly<Record<string, number>>,

  // what they do there
  shuffles: [7, 26] as readonly [number, number], // seconds between one's moves along the row
  pace: 0.3, // m/s it walks at
  bows: [14, 50] as readonly [number, number], // seconds between one's bows on one roof, and how long he goes on
  bowing: [5, 11] as readonly [number, number],
  turns: 0.55, // radians a second he treads round at

  // how they fly
  every: [34, 80] as readonly [number, number], // seconds from one roof's going up to the next's, by the light of evening
  asleep: 2.6, // times longer in the deep of the night
  goes: [18, 110] as readonly [number, number], // metres from the roof they leave to the one they come down on
  sees: 78, // metres from the investigator a roof is that goes up before him
  speed: 11.5, // m/s
  quickens: 5, // m/s² at the most
  wheel: 0.95, // radians a second the whole flock turns at, at the most
  round: [17, 27] as readonly [number, number], // metres about the roof they wheel at first...
  over: [7, 13] as readonly [number, number], // ...and over it
  cloud: 1.25, // metres from the middle of the flock the first of them is, and more with the root of how many
  lands: 34, // metres from their roof they break up at
  shot: 55, // metres from which a shot sends up every roof

  /** The church none of them goes near (data/dungeons: its own id). */
  shunned: {
    house: 'starry_wisdom',
    keeps: 58, // metres from any part of it that no roof has a bird
    parts: 17, // metres to each side of its steeple a flock is pushed apart...
    long: 48, // ...beginning and ending so many before it and behind
    over: [13, 19] as readonly [number, number], // metres over its floor the flock goes past
    within: 125, // while the investigator is so near, flocks cross over it...
    every: [30, 62] as readonly [number, number], // ...this often
    first: 9,
    of: [20, 32] as readonly [number, number],
    from: 135, // metres off they are first seen, and last
  },
} as const;
