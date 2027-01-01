/**
 * What goes on wings in numbers, and is not a small life by itself but a company that goes as one (2027-01-01, asked for: "consider adding more variation for all the different
 * biomes/regions"; docs/FAUNA_REALMS.md): the pigeons of Providence, the magah birds of the Dreamlands. Render only (render/wonders/): they read the game and write none of it.
 */

/**
 * The pigeons of Providence. "The Haunter of the Dark", of the black church on Federal Hill as Blake saw it from his window: "a vague, singular aura of desolation hovered over the
 * place, so that even the pigeons and swallows shunned its smoky eaves. Around other towers and belfries his glass would reveal great flocks of birds, but they never rested here." So they are
 * about every tower but one; and a flock whose way goes over that one parts round it.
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

  // what they do there
  shuffles: [7, 26] as readonly [number, number], // seconds between one's moves along the row
  pace: 0.3, // m/s it walks at
  bows: [14, 50] as readonly [number, number], // seconds between one's bows on one roof, and how long he goes on
  bowing: [5, 11] as readonly [number, number],
  turns: 0.55, // radians a second he treads round at
  coos: 26, // metres his cooing is heard from...
  claps: 70, // ...and the wings of a whole roof of them going up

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

/**
 * The magah birds of the Dreamlands. "The Dream-Quest of Unknown Kadath": "all the magah birds sang blithely as they flashed their seven colours in the sun." A few to a grove, each with its
 * boughs to sing from; one sings and then another; and they go from bough to bough in a low swinging flight, their tails a second behind them.
 */
export const MAGAH = {
  region: 'dreamlands',
  size: 1.3, // times its model's: a body as long as a forearm, and a tail of more than a metre
  spread: 0.06,
  tone: 0.12, // the share of its realm's colour it takes: less than another, for it is what it is for
  every: 50, // metres to a side of the squares a grove of them is looked for in, in `share` of which there is one
  share: 0.74,
  many: [2, 4] as readonly [number, number],
  boughs: 9, // places to sing from a grove has, at the most...
  about: 21, // ...so many metres about its middle...
  high: [1.1, 4.4] as readonly [number, number], // ...and so high over the ground
  near: 64, // metres from the eye within which they are there...
  rises: 12, // ...and over how many they come in

  // what they do
  sits: [4, 13] as readonly [number, number], // seconds to one thing
  goes: [14, 40] as readonly [number, number], // seconds on one bough
  sings: 7.67, // seconds its song is (its clip's: tools/fauna/magah.py)
  carries: 58, // metres it is heard from
  answers: [0.6, 3.2] as readonly [number, number], // from the end of one's song to the next one's
  shy: 3.6, // metres from it the investigator may come before it goes to another bough
  looks: 8.5, // ...and before it looks at him

  // how they fly
  speed: 5.4, // m/s
  low: 1.5, // metres over the ground the lowest of their way is
  swings: 0.34, // metres up and down each swing of it...
  swing: 4.6, // ...which is so many metres long
  aside: 0.16, // and how far to one side it goes round, of its length

  /** Its tail: five feathers, each a chain that hangs, trails and swings by itself. */
  tail: {
    long: [1.14, 1.0, 1.0, 0.74, 0.74], // metres
    fan: [0, 0.055, -0.055, 0.15, -0.15], // radians each stands out from the way the tail points
    wide: 0.036, // metres from its shaft to its edge, where it is a feather...
    eye: 0.062, // ...and at the disc it ends in
    joints: 13,
    weight: 2.3, // m/s² it falls at
    air: 2.1, // how hard the air holds it: a feather goes where the one before it was
    stiff: 15, // how hard its root keeps to the way the tail points
    runs: 0.85, // of its colours, how many go by to each metre it is carried...
    idle: 0.16, // ...and each second as it sits
    turns: 1.5, // and how many it goes through as it is turned to the eye and away
    sheen: 0.26, // the light it gives back whatever falls on it, as a beetle's shell does
  },
  /** The seven, display sRGB, in their order. None is the hue of an anomaly. */
  seven: [[0.155, 0.19, 0.56], [0.19, 0.44, 0.8], [0.2, 0.66, 0.73], [0.64, 0.74, 0.27], [0.94, 0.74, 0.24], [0.93, 0.5, 0.18], [0.85, 0.265, 0.205]] as readonly (readonly [number, number, number])[],
} as const;

/**
 * The mourning-cloaks of the blasted heath. "The Colour Out of Space": "and the great, overgrown mourning-cloak butterflies behaved strangely in connexion with these saxifrages." They sit on the sick growth
 * round the well, all with their heads to it, and open and shut their wings together, as if one thing breathed them; whoever comes among them sends all of them up at one stroke.
 */
export const CLOAKS = {
  region: 'arkham',
  boss: 'colour_out_of_space', // whose court the well is in
  ring: [88, 158] as readonly [number, number], // metres from the well they sit at: where what grows is sick and not yet dust
  every: 24, // metres to a side of the squares a company is looked for in, in `share` of which there is one
  share: 0.8,
  about: 5.2, // how wide it sits
  of: [15, 26] as readonly [number, number],
  apart: 0.17,
  tall: 0.34, // metres: no lower plant is sat on, and that not below `up` of its height
  up: 0.62,
  size: 0.205, // metres from tip to tip: a hand and a half
  spread: 0.14,
  near: 44,
  rises: 12,
  // the one breath: seconds it opens, is open, shuts, is shut
  breath: [2.3, 1.1, 1.9, 1.5] as readonly [number, number, number, number],
  wave: 0.006, // seconds later for each metre farther from the well
  shy: 2.7, // metres
  spurts: 0.3, // seconds from the first of them that goes up to the last
  air: [7, 11] as readonly [number, number], // seconds they are up
  high: [1.7, 4.2] as readonly [number, number], // metres over what they sat on
  wide: 2.1,
  speed: 2.3, // m/s
  beat: 4.6, // strokes a second, all of them in step
} as const;

/**
 * The white ones of the Dreamlands' flowers: asleep with their wings shut, in hundreds; they go up in a cloud about whoever walks through them, and come down behind him.
 */
export const WHITES = {
  region: 'dreamlands',
  every: 21,
  share: 0.72,
  about: 7.5,
  of: [36, 66] as readonly [number, number],
  apart: 0.12,
  heart: 0.06, // how much of a blossom's heart a point must have
  size: 0.115,
  spread: 0.22,
  near: 34,
  rises: 9,
  shy: 1.9, // metres from one of them he may come before it goes up...
  wakes: 1.1, // ...and within which of that one others go with it
  air: [3.5, 7.5] as readonly [number, number],
  about1: [0.9, 2.3] as readonly [number, number], // metres round him they go
  high: [0.7, 2.5] as readonly [number, number], // over his feet
  speed: 2.1,
  beat: 8.5,
  flits: [9, 50] as readonly [number, number], // seconds until one goes to another flower by itself
  stirs: [5, 22] as readonly [number, number], // and until one half opens its wings in its sleep
} as const;
