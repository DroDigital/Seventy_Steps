/**
 * How often, how near and how long: every number of what the night of the thing in the sky leaves in the investigator's mind (2027-01-02;
 * docs/OUTSIDENESS.md 6.4). The voice, what is a little wrong, and the three nights on which he walks in his sleep have one measure between them:
 * they are seldom, they never come two together, and they never come when he has his hands full. All times are of play, in seconds. Data only.
 */

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** When nothing of it comes, whatever is due. */
export const STILL = {
  after: 6 * MINUTE, // after the thing in the sky has been seen: what has just been has the night to itself
  apart: 12 * MINUTE, // between any two of them: a line, a thing that is wrong, a waking somewhere else
  stir: 75, // after a limb has stirred, the kitten has been, or a couplet was sung (stirClock.ts), and before the next may come
  death: 2 * MINUTE,
  fight: 30, // since the last blow struck or taken
  said: 20, // since anybody near said anything: a place its words, somebody passing theirs
  sign: 14, // metres about an Elder Sign: as far as its light lies on the ground
  life: 0.5, // of his life, at the least
  away: 2 * 24 * HOUR, // the game has lain untouched so long (by the clock on the wall)...
  back: 30 * MINUTE, // ...and for so long after that there is nothing
  no: 15 * MINUTE, // after the tall man has been told no
  through: 20 * MINUTE, // after something that was wrong has been seen through
  name: HOUR, // after the Secret Name: he has what he wanted, and goes. It is noticed then
} as const;

/**
 * The voice. `most` counts all that have been heard since the sky: eight in the first four hours, eight in the eight after, ten for the rest of the
 * journey. `least` is what always lies between two; `more` is how much of it again there may be, by chance, so that nobody ever waits for him.
 */
export const VOICE = {
  spans: [
    { until: 4 * HOUR, least: 15 * MINUTE, more: 1, most: 8 },
    { until: 12 * HOUR, least: 30 * MINUTE, more: 0.9, most: 16 },
    { until: Infinity, least: 90 * MINUTE, more: 0.6, most: 26 },
  ],
  nothing: 1 / 3, // one time in three a line would be so, and he says nothing
  skips: 0.4, // ...and it is so much of the span again until he is asked anew
  opening: { heard: 2, minutes: 40 }, // the first three lines, and no others, until two of them were heard or so long after the sky
  seldom: 2, // times as long between two with the setting "Seldom"
  good: 2, // ...and on the road that is counted in those he stood by, from its second step; from its fourth there is none
  goodFrom: 2,
  goodEnds: 4,
  look: 15, // steps between two times it is asked whether a moment stands (rain that is coming is there in a second or two)
} as const;

/** What is a little wrong. How many of each, and at which stage: data/wrongs.ts. */
export const WRONG = {
  least: 32 * MINUTE,
  more: 0.8,
  steady: 5 * MINUTE, // after Laudanum nothing is anything but what it is
  sign: 14,
  stands: 30 * MINUTE, // something that is armed and was not come by in so long is let go, and something else is chosen
  friend: { after: 12 * HOUR, least: 5 }, // whoever has said no each time has a friend's line in place of the last of them: so long after the sky, and after so many, or when it is the last
  mark: { within: 400, least: 60, foes: 30, there: 9 }, // metres: how far off it may be set; no nearer than; nothing above him this near to it; and standing this near to it he has been there
  window: { from: 38, to: 60, dark: 12, ahead: 50, high: 2.6, lasts: 90 }, // metres off as it lights, and from where it is dark; degrees to either side of straight before him; the sill above his feet; and seconds it stays if he stands and looks
} as const;

/** The nights on which he walks in his sleep. */
export const WALKS = {
  dark: 2, // seconds the picture is black
  wakes: 3.2, // ...and it takes to open on his boots and to come up from them
  from: 14, // metres from the sign at the least, and at the most...
  to: 26,
  far: 70, // ...and at the most for a door, which is where it is
  sill: 110, // ...and for a hidden way (Gilman was found a good deal farther from his bed)
  clear: 24, // nothing that hunts has its post so near...
  walled: 11, // ...or, where walls stand between them, so near
  seen: 1.1, // seconds after the picture opens that what is seen stands there
  thinks: 6.4, // ...and what he thinks of it
  after: 20 * MINUTE, // nothing else of it for so long after such a night: it is enough
  died: 10 * MINUTE, // no such night for so long after a death
  rise: 2.4, // metres at the most that the open ground he is found on lies over or under the sign's
  lands: __DEMO__ ? ['hub', 'arkham'] : ['hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont', 'mountains', 'pnakotus', 'kn_yan', 'dreamlands'], // the waking world and the Dreamlands, where a man lies down to sleep
};

/** The moments (systems/moments.ts): seconds, metres and shares, by the sentence in `MOMENTS` each belongs to. */
export const MOMENT = {
  asks: 60, // what has happened stands for so long after it
  unrested: 20 * MINUTE,
  outFor: 2 * MINUTE,
  out: 16,
  rains: 30,
  dry: 0.1, // of the weather's coming on: no drop is drawn under it
  wet: 0.3,
  stands: 20,
  mind: 0.8,
  turns: 3,
  north: { seconds: 15, rise: 2, within: 40 }, // degrees to either side of north
  poleUnrested: 30 * MINUTE,
  ring: { near: 8, after: 10 * MINUTE },
  hidden: 14,
  wall: { near: 5, within: 35 },
  place: 5,
  land: 10 * MINUTE,
  house: 30, // metres from the nearest Elder Sign: two rooms or more
  horror: { from: 60, to: 5 * MINUTE, life: 0.5, mind: 2 / 3 },
  carries: 5 * MINUTE,
  ahead: { from: 8, to: 20, within: 30 },
  after: { from: 12, to: 45, back: 100 }, // seconds since the talk; and degrees from where they stand that his back is turned
  asked: 10,
  darkDoor: 15,
  waits: { from: 20, to: 60, within: 40 },
  stood: { from: 3 * MINUTE, to: 12 * MINUTE, n: [3, 4] },
  shadow: { lit: 0.45, step: 2.5, slope: 0.05, within: 55 },
  loss: 30,
  lossTo: 5 * MINUTE,
  quicker: 0.9, // of the time the last of its kind took him
} as const;

/** The smaller line under a favour (systems/keepIt.ts): from this stage on, and for these things, which are of use in the hand. */
export const KEEP_IT: { from: number; things: readonly string[] } = { from: 2, things: ['signed_leaf', 'jade_amulet', ...(__DEMO__ ? [] : ['easter_candle'])] }; // (the candle is Providence's)

/**
 * What is heard when a line of his stands on the screen, from the third stage on: nothing. One's own breath is held for a second; what the world sounds of
 * gives way, the small voices of the night leave off, and then it goes on. Where the line has a voice (data/speechNear.ts) that comes into the quiet, near
 * the ear and dry, and the world stays a little lower until it is over. Seconds, and shares.
 */
export const NEAR = {
  from: 3, // the stage of the line
  breath: 1.1, // the world is held
  dips: 0.85, // ...by so much of what a shot takes from it (data/impactMix.ts DUCK)
  down: 0.16,
  up: 0.7,
  before: 0.75, // from the line's coming to its first word
  under: 0.5, // the world while he speaks
  after: 0.5, // ...and after his last word
  gain: 0.8, // of how loud he is when he stands before one
  warm: { hz: 190, db: 3.5 }, // what a mouth so near does to a voice
} as const;
