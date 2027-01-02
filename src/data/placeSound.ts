/**
 * What a place sounds of (2026-12-28, asked: "significantly increase the sound design of all dungeons, boss rooms and arenas"; the plan
 * and every place's list: docs/PLACE_SOUND.md). The forms the places' tables are written in, and the numbers of the mix.
 *
 * Every dungeon is one zone or several (`PlaceZone`: Akeley's house and the tunnels under it are two), and every horror's hall and open
 * arena is a stage (`StageSound`). Each has an air of its own (`bed`), things that sound where they stand (`things`: Muñoz's engine, the
 * thirteen balefires, a shutter), sounds now and then from the dark (`spots`), and what it is built of (`matter`), which a heavy blow
 * shakes loose. A zone has its haunts besides: something that goes by, overhead or in the wall, and is not seen. A stage has a second air
 * that rises as its horror passes from phase to phase (`roused`), an answer as the fight closes (`wake`) and as the horror falls (`end`),
 * and what is left when it is dead: a thing may sound only while the horror lives, or only after.
 *
 * The recordings are data/placeSets.ts's, by whose they are (a dungeon's id, a horror's id, or `shared`) and what they are.
 * render/audio/placePlan.ts says what is heard from where the investigator stands; render/audio/atm/places.ts plays it. Data only.
 */

import type { PlaceSoundId } from './placeSets';

export type Range = readonly [least: number, most: number];

/**
 * Where a thing stands. `piece`: at every set piece of that id in the place (data/roomSets.ts, hallSets*.ts, arenaSets*.ts), the nearest
 * first, so that what is heard is what is seen. `u`, `v`: metres across and along a room from its middle, `v` away from the way in (`room`:
 * which; a hall's own if unsaid). `deg`, `m`: in an arena, degrees round from its front and metres from its heart. `h`: metres over the floor.
 */
export type Where =
  | { readonly piece: string; readonly h?: number }
  | { readonly u: number; readonly v: number; readonly room?: string; readonly h?: number }
  | { readonly deg: number; readonly m: number; readonly h?: number };

/** When a thing sounds: while its horror lives, once it is dead, only in the fight, only out of it; always if unsaid. In a dungeon's rooms the horror is its last. */
export type When = 'living' | 'after' | 'fight' | 'calm';

/** Something that sounds where it stands: held (a loop), or, with `every`, now and then. */
export interface PlaceThing {
  readonly id: PlaceSoundId;
  readonly at: Where | readonly Where[];
  readonly range: number; // metres it carries
  readonly gain?: number;
  readonly every?: Range; // seconds between its turns: one of its places at a time
  readonly beat?: { readonly s: number; readonly at?: number }; // it takes its turn each `s` seconds of the world's own clock (from `at`), so that it falls with what is seen to swing there (render/motion.ts)
  readonly part?: Range; // only while its horror is roused so far (0 its first phase .. 1 its last)
  readonly when?: When;
  readonly pitch?: Range;
}

/** A sound from the dark of the place, now and then: from no one spot, `away` metres off. */
export interface PlaceSpot {
  readonly id: PlaceSoundId;
  readonly every: Range;
  readonly gain?: number;
  readonly lowpass?: number; // Hz: heard through a wall
  readonly pitch?: Range;
  readonly away?: Range;
  readonly when?: When;
}

/**
 * How a haunt goes by. `over`: across the ceiling, from one side to the other. `wall`: along the nearest wall, keeping pace a little behind.
 * `past`: far off, from one side to the other. `round`: about the investigator, out of reach. `up`: from far below to under the feet.
 */
export type HauntWay = 'over' | 'wall' | 'past' | 'round' | 'up';

/** Something that goes by and is not seen: seldom, never in a fight. */
export interface PlaceHaunt {
  readonly id: PlaceSoundId;
  readonly way: HauntWay;
  readonly every: Range; // seconds
  readonly gain?: number;
  readonly lowpass?: number;
  readonly when?: 'living' | 'after';
  readonly steps?: { readonly n: Range; readonly gap: Range }; // a tread: so many of its takes, so many seconds apart, along the way; else one recording carried along it
}

/** What a place is built and furnished of: what a blow shakes loose (data/placeSets.ts `shared`). */
export type Matter = 'stone' | 'grit' | 'timber' | 'glass' | 'iron' | 'chain' | 'water' | 'ice' | 'bone' | 'crystal' | 'leaves' | 'sand' | 'snow' | 'paper' | 'earth' | 'flesh' | 'void';

export interface PlaceBed {
  readonly id: PlaceSoundId;
  readonly gain?: number;
}

export interface PlaceZone {
  readonly rooms?: readonly string[]; // the rooms it takes in; unsaid: all that no other zone of the dungeon names
  readonly bed: PlaceBed;
  readonly things?: readonly PlaceThing[];
  readonly spots?: readonly PlaceSpot[];
  readonly haunts?: readonly PlaceHaunt[];
  readonly shown?: readonly PlaceSoundId[]; // what is heard as it is seen (2027-01-02: render/gulf/wings.ts says when and where): fetched while the investigator is here
  readonly matter: Matter;
}

/** What is seen to happen in a court (render/seenPlays.ts), heard as it does: each step of a chase of lights, an arc between two pylons, Azathoth's drums. */
export interface PlaceSeen {
  readonly what: 'signal' | 'drum';
  readonly id: PlaceSoundId;
  readonly range: number;
  readonly gain?: number;
  readonly scale?: Range; // its pitch at the first step of a chase and at the last; as it was recorded if unsaid
  readonly when?: When;
}

export interface StageSound {
  readonly bed: PlaceBed;
  readonly roused: PlaceBed;
  readonly wake: PlaceSoundId;
  readonly end: PlaceSoundId;
  readonly things?: readonly PlaceThing[];
  readonly spots?: readonly PlaceSpot[];
  readonly seen?: readonly PlaceSeen[];
  readonly matter: Matter;
  readonly also?: Matter; // a second thing it is built of, shaken by every other blow
}

/** The mix of the places, and how they are played (render/audio/atm/places.ts, placePlan.ts, loopVoices.ts). */
export const PLACE = {
  every: 0.25, // seconds between looks at what is heard from where the investigator stands
  bed: 2.1, // a place's air, over its own level (2026-12-29: at 1 it lay under what was left of the kit's bed, measured at -41 dBFS against -39: nothing was gained)
  thing: 1.6, // what stands in it
  kit: 0.5, // what is left of a kit's bed (data/dungeonAmbience.ts) under a place's own
  region: 0.7, // and of the realm's own air under an open dungeon's or a ring's
  rarer: 1.6, // times as far apart its spots come, where the place has some of its own
  fight: { bed: 0.5, thing: 0.4, roused: 0.6 }, // in a fight the place sinks back: the horror's sounds and its music come first, but the roused air rises
  after: 0.7, // the air of a hall whose horror is dead
  door: { range: 20, gain: 0.55, lowpass: 1500, most: 3 }, // the next zone's air, and the land's, heard at its doorway
  fog: { range: 15, gain: 0.6, lowpass: 800 }, // a hall's air, through the fog at its gate
  ring: { inner: 0.95, outer: 46 }, // an open arena's air: whole within this share of its ring, gone this many metres beyond it
  things: 8, // the things heard at once: the loudest...
  alike: 2, // ...and no more than these of one recording (thirteen fires are heard as the two nearest)
  fade: { in: 1.2, out: 1.4 }, // time constants of a held sound's coming and going (seconds)
  bedFade: { in: 1.6, out: 1.8 },
  release: 5, // how many of its time constants a voice is given to fade before it is let go
  follow: 0.1, // a time constant: how closely its level, tone and side are followed
  forget: 30, // seconds after it was last wanted a recording is let go
  readers: { apart: 0.62, rate: 0.965 }, // an air is read twice, apart to either side, the second a little slower, so the two never fall into step
  answer: { least: 0.18, gap: 0.55, tire: 0.45, rest: 9, delay: [0.05, 0.3] as Range, gain: 0.8, range: 60 }, // what a blow shakes loose: from this strength, at most so often, each a share quieter for those just before it, rested after so many seconds
  anew: 20, // seconds a horror with no script must have been still before its place wakes to it again
  voices: { calm: 0.6, fight: 0.4 }, // of the one-shot voices (AUDIO.polyphony): with this many sounding, a place's own give way to the creatures' steps, and in a fight to every cry and blow
  wake: { gain: 0.85, delay: 0.7 }, // the place's answer as the fight closes, after the horror's own cry has begun
  end: { gain: 0.95, delay: 1.6 },
  spot: { gain: 1, away: [9, 22] as Range },
  haunt: { gain: 1, first: [35, 90] as Range, gap: 25, over: 3.4, far: 26, round: 11 }, // the first comes no sooner than this after the investigator enters; no two within `gap` seconds
  still: 1, // everything's level: the one knob
} as const;
