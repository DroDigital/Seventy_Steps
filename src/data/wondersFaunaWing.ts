/**
 * What goes on wings in numbers, and is not a small life by itself but a company that goes as one (2027-01-01, asked for: "consider adding more variation for all the different
 * biomes/regions"; docs/FAUNA_REALMS.md): the pigeons of Providence, the magah birds of the Dreamlands, the butterflies, the high
 * birds of K'n-yan; and the penguins of the Mountains, which go on everything but their wings. Render only (render/wonders/): they read the game and write none of it.
 */

/**
 * The pigeons of Providence. "The Haunter of the Dark", of the black church on Federal Hill as Blake saw it from his window: "a vague, singular aura of desolation hovered over the
 * place, so that even the pigeons and swallows shunned its smoky eaves. Around other towers and belfries his glass would reveal great flocks of birds, but here they never rested." So they are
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
  /** Far off one on the wing is drawn so much larger, over so many metres: a bird is four points of the picture wide at sixty, and among the stars it would be one of them. */
  grown: 1.0,
  grows: [22, 62] as readonly [number, number],

  /** The church none of them goes near (data/dungeons: its own id). */
  shunned: {
    house: 'starry_wisdom',
    keeps: 58, // metres from any part of it that no roof has a bird
    parts: 17, // metres to each side of its steeple a flock is pushed apart...
    long: 48, // ...beginning and ending so many before it and behind
    over: [22, 28] as readonly [number, number], // metres over its floor the flock goes past: clear of its roofs, about the foot of its spire, with the sky behind it
    within: 125, // while the investigator is so near, flocks cross over it...
    every: [30, 62] as readonly [number, number], // ...this often
    first: 9,
    of: [26, 40] as readonly [number, number],
    from: 135, // metres off they are first seen, and last
  },
} as const;

/**
 * The magah birds of the Dreamlands. "The Dream-Quest of Unknown Kadath": "all the magah birds sang blithely as they flashed their seven colours in the sun." A few to a grove, each with its
 * boughs to sing from; one sings and then another; and they go from bough to bough in a low swinging flight, their tails a second behind them.
 */
export const MAGAH = {
  region: 'dreamlands',
  size: 1.55, // times its model's: a body as long as a forearm and a hand, and a tail of a metre and a half
  night: [2.5, 2.1] as readonly [number, number], // how many times over it takes the night's sky and its moon: it is to be seen from one grove to the next, and no lantern reaches there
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
    wide: 0.045, // metres from its shaft to its edge, where it is a feather...
    eye: 0.076, // ...and at the disc it ends in
    joints: 13,
    weight: 2.3, // m/s² it falls at
    air: 2.1, // how hard the air holds it: a feather goes where the one before it was
    stiff: 15, // how hard its root keeps to the way the tail points
    runs: 0.85, // of its colours, how many go by to each metre it is carried...
    idle: 0.28, // ...and each second as it sits
    turns: 1.5, // and how many it goes through as it is turned to the eye and away
    sheen: 0.44, // the light it gives back whatever falls on it, as a beetle's shell does...
    flash: 0.75, // ...and how much more where a flash of it runs down the feather, once in every so many colours that go by
    flashes: 3.2,
  },
  /** The seven, display sRGB, in their order. None is the hue of an anomaly. */
  seven: [[0.155, 0.19, 0.56], [0.19, 0.44, 0.8], [0.2, 0.66, 0.73], [0.64, 0.74, 0.27], [0.94, 0.74, 0.24], [0.93, 0.5, 0.18], [0.85, 0.265, 0.205]] as readonly (readonly [number, number, number])[],
} as const;

/**
 * The mourning-cloaks of the blasted heath. "The Colour Out of Space": "the way the great, overgrown mourning-cloak butterflies behaved in connexion with these saxifrages." They sit on the sick growth
 * round the well, all with their heads to it, and open and shut their wings together, as if one thing breathed them; whoever comes among them sends all of them up at one stroke.
 */
export const CLOAKS = {
  region: 'arkham',
  boss: 'colour_out_of_space', // whose court the well is in
  ring: [88, 158] as readonly [number, number], // metres from the well they sit at: where what grows is sick and not yet dust
  every: 24, // metres to a side of the squares a company is looked for in, in `share` of which there is one
  share: 0.8,
  about: 5.2, // how wide it sits
  of: [24, 40] as readonly [number, number],
  apart: 0.34, // metres from one to the next...
  tries: 6, // ...and how many places are looked at for each that is taken: the highest are
  tall: 0.34, // metres: no lower plant is sat on, and that not below `up` of its height
  up: 0.82,
  size: 0.24, // metres from tip to tip: two hands
  /** The share of its colours it gives back of itself: "a dim though distinct luminosity seemed to inhere in all the vegetation, grass, leaves, and blossoms alike", and in what has fed on them; its pale hem above all. */
  pale: 0.36,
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
  of: [72, 118] as readonly [number, number],
  apart: 0.17,
  tries: 2.6,
  heart: 0.06, // how much of a blossom's heart a point must have
  size: 0.145,
  spread: 0.22,
  pale: 0.19, // the share of its own white it gives back in the dark, as chalk does: or it is one more flower among the flowers it sleeps on
  near: 34,
  rises: 9,
  shy: 2.6, // metres from one of them he may come before it goes up...
  wakes: 1.6, // ...and within which of that one others go with it
  air: [4.5, 9] as readonly [number, number],
  about1: [0.9, 2.3] as readonly [number, number], // metres round him they go
  high: [0.7, 2.5] as readonly [number, number], // over his feet
  speed: 2.1,
  beat: 8.5,
  flits: [9, 50] as readonly [number, number], // seconds until one goes to another flower by itself
  slack: 0.4, // how far open the slackest of them holds them asleep: most are shut, and edge-on a shut one is a line
  stirs: [5, 22] as readonly [number, number], // and until one half opens its wings in its sleep
} as const;

/**
 * The penguins of the Mountains of Madness. "At the Mountains of Madness": "On the barren shore, and on the lofty ice barrier in the background, myriads of grotesque penguins squawked and flapped
 * their fins". They go in files over the snow, each with its own waddle; down a slope they go on their breasts; before a squall they stand with their backs to it; and they have never learnt to
 * be afraid of a man. To the way into the city under the ice none of them goes.
 */
export const PENGUINS = {
  region: 'mountains',
  every: 92, // metres to a side of the squares a file is looked for in, in `share` of which there is one
  share: 0.97,
  of: [8, 15] as readonly [number, number],
  near: 96, // metres from the eye within which they are there...
  rises: 16, // ...and over how many they come in

  // the round a file goes
  corners: 9,
  ring: [13, 34] as readonly [number, number], // metres from its middle they are at
  steep: 0.5,
  road: 1.6, // metres it keeps from the edge of a way
  doors: 58, // metres from the door of the city under the ice, and from any part of it, that none of them goes...
  court: 24, // ...and from a horror's court
  turnsBack: 74, // ...and from which they look at it as they go

  // how they go along it
  gap: [0.84, 1.16] as readonly [number, number], // metres from one to the next, each its own
  aside: 0.13, // metres to either side of the line each keeps
  elbow: 0.44, // metres two of them keep from one another, whatever they are at
  pace: 0.54, // m/s
  quick: 1.02, // ...at the most, where one has fallen behind
  lags: 4.2, // metres behind its place from which it lies down and goes sledging after them
  waits: 7, // metres the last may be behind before the first stops for it
  turns: 2.7, // radians a second
  // ...on their breasts
  down: 0.12, // how steep a slope is that they go down so (metres to a metre)...
  long: 4.5, // ...and how long
  flats: [8, 15] as readonly [number, number], // and a stretch of the flat they do so for the sake of it
  slides: 0.62, // the share of its weight a slope gives one
  rubs: 0.5, // m/s² the snow takes...
  air: 0.3, // ...and by the speed
  fastest: 3.6, // m/s
  rows: 1.12, // m/s it kicks itself along at on the flat
  gets: 0.55, // m/s under which one that lies gets up

  // and stand about
  walks: [30, 62] as readonly [number, number], // metres between two stops
  stops: [20, 52] as readonly [number, number], // seconds
  room: 0.44, // metres from one to the next where they stand, times the root of how many
  acts: [3, 11] as readonly [number, number], // seconds to one thing
  calls: 0.16, // the share of them that is somebody saying what it thinks...
  answers: 0.42, // ...and the share of those about it who have something to say to that

  carries: 46, // metres one is heard from that says what it thinks

  // the wind
  squall: [0.42, 0.18] as readonly [number, number], // how much of a gale there is as they turn their backs to it, and as they go on
  packed: 0.4, // metres, as `room`
  leans: 0.2, // radians into a wind in their faces

  // and whoever comes
  sees: 15, // metres
  calm: 3.1, // m/s: who goes faster is not gone up to
  bold: 3, // how many of a file go up to him at the most
  comes: [1.75, 2.35] as readonly [number, number], // metres from him they stop
  follows: 1.1, // metres he may go before they come after him
  far: 26, // metres from the others they come with him
  stays: [14, 30] as readonly [number, number], // seconds...
  again: [26, 60] as readonly [number, number], // ...and how long till they wonder about him again
  close: 1.2, // metres he may come before one steps back
  rushed: [3.4, 4] as readonly [number, number], // metres and m/s: run at, they run...
  runs: 5.5, // ...so many metres
  parts: 1.15, // metres a file on its way leaves about him

  // a fight
  fled: 11, // metres they are gone after
  back: [14, 42] as readonly [number, number], // seconds, and metres from the investigator, before they are about again
} as const;

/**
 * The high birds of K'n-yan. "The Mound": "the flocks of high-soaring birds, whose nature he could not clearly make out". A few pixels each, very high under the blue light, wheeling without a stroke.
 * Going straight on they might be birds. As one lies over into its turn it is seen that its wings are not where a bird's are. They never come down.
 */
export const HIGH_BIRDS = {
  region: 'kn_yan',
  every: 210, // metres to a side of the squares a flock is looked for in, in `share` of which there is one
  share: 0.82,
  of: [8, 17] as readonly [number, number],
  reach: [330, 430] as readonly [number, number], // metres from the eye over which they are lost in the murk

  high: [78, 122] as readonly [number, number], // metres over the land the middle of one flock is at...
  deep: 15, // ...and as much over and under that its birds are
  ring: [30, 62] as readonly [number, number], // metres from its middle each has its own round at
  speed: [6.6, 9.2] as readonly [number, number], // m/s
  size: [9, 15] as readonly [number, number], // metres from tip to tip
  least: 7, // points of the picture one is across at the least
  eases: 0.75, // how soon one lies over, of a second
  lies: [6, 22] as readonly [number, number], // seconds between one's tight turns...
  tight: [2.6, 5.2] as readonly [number, number], // ...how long one is...
  rate: 0.46, // ...and how fast it comes round in it, radians a second
  leans: 2.15, // radians it lies over for each of those
  most: 1.12, // radians at the most
  drifts: 1.5, // m/s the nearest flock comes his way at, as long as he is about...
  over: 200, // ...till it is this near, and stands in his sky: whoever looks up after a while finds them there
  flees: [64, 7] as readonly [number, number], // metres up that they go from a fight, and seconds

  // what is wrong with them
  shows: [0.6, 0.9] as readonly [number, number], // how far over one lies as its wings begin to go to where they are, and as they are there
  /** Where its wings come out of it, by kinds: along its body (of its span; a bird's are at `bird`, its head is at 0.5) and how far round it each is turned (radians), the left one's and the right one's; and how many in so many are of that kind. */
  bird: 0.1,
  forms: [
    { roots: [-0.37, -0.37], turns: [0, 0], of: 4 }, // both at the hinder end
    { roots: [0.36, -0.35], turns: [0, 0], of: 4 }, // one at the neck, one at the tail
    { roots: [0.12, -0.3], turns: [2.75, 0], of: 2 }, // both on one side
    { roots: [0.34, -0.1], turns: [-0.5, -1.35], of: 2 }, // one out of its side, one out of its back
  ] as readonly { roots: readonly [number, number]; turns: readonly [number, number]; of: number }[],

  // how they are seen
  skin: [0.018, 0.026, 0.05] as readonly [number, number, number],
  from: [0.36, 0.8, 0.48] as readonly [number, number, number], // where the light comes from: there is no moon down there, but the roof itself
  sheen: [0.5, 0.74, 1] as readonly [number, number, number],
  caught: 0.92, // how bright one is that lies full to it...
  catches: [0.63, 0.98] as readonly [number, number], // ...and how full that is, from where it begins (the cosine): level they are dark, and pale on one side of their round
} as const;
