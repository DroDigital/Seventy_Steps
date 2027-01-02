/**
 * The world's small lives (playtest round 18: nothing in the open world moved of itself, and its owls,
 * dogs and whippoorwills were only ever heard): harmless things about the investigator. Crows on the
 * dead trees and gravestones take wing as they come near, bats flit about the trees and ruins, rats
 * run along the walls, moths circle the lamps, gulls sit on Innsmouth's ruins, whippoorwills wait in
 * Dunwich for the souls of the dying, Ulthar's cats keep the Dreamlands' streets, and fireflies drift
 * over the fields. They touch nothing in the simulation (world/haunts.ts places them, render/fauna.ts
 * gives them their lives). Data only.
 */

import type { PropKind } from './regions';
import type { VoiceId } from './voices';

export const CRITTER_IDS = ['crow', 'gull', 'whippoorwill', 'bat', 'rat', 'moth', 'cat', 'firefly', 'rabbit', 'rabbit_far', 'fox', 'heron', 'bullfrog', 'crab', 'crab_pale', 'fish', 'pigeon', 'magah', 'penguin', 'deer', 'deer_buck', 'deer_young', 'kangaroo', 'buopoth', 'buopoth_young', 'seal', 'lizard', 'grazer'] as const;
export type CritterId = (typeof CRITTER_IDS)[number];

/** How it lives: sits, and takes wing when startled; flits about; runs about the ground; circles a light; drifts, blinking; sits, and slinks off; feeds in company on a piece of ground (data/herds.ts); goes a round of its own (data/rounds.ts); lies on a warm stone, and is in a crack of it (render/baskLife.ts); comes out of a wood to drink (data/drinkers.ts). */
export type Habit = 'perch' | 'flit' | 'scurry' | 'orbit' | 'drift' | 'prowl' | 'herd' | 'round' | 'bask' | 'drinks';

export interface Critter {
  habit: Habit;
  size: number; // metres, as drawn
  speed: number; // m/s at its quickest: in flight, at a run
  reach: number; // metres about its haunt it keeps to (a bat's loops, a rat's runs, a firefly's drift)
  startle: number; // metres: the investigator this near sends it off (twice as far at a run); 0: it never minds them
  cry?: VoiceId; // what it says as it goes (its own recordings if it has any, by its name: data/creatureSets.ts, `go` for what is heard as it makes off and `call` for the rest)
  says?: CritterId; // ...or those of another kind, whose voice it has
  idle?: number; // seconds between its cries, on the average, as it goes about undisturbed near the investigator (2026-12-25; none: it cries only as it is sent off)
  carries?: number; // metres it is heard from as it calls of itself (none: FAUNA.idle)
  sings?: number; // it calls as its throat fills and at no other time (a bull-frog: data/chorus.ts): how loud
  glow?: boolean; // a light of its own (drawn as a glow, not a sprite)
  // Of those that live in company (render/herdLife.ts):
  watch?: number; // metres: the investigator this near brings their heads up (none: twice `startle`)
  pace?: number; // m/s as it strolls from one place to the next
  goes?: 'runs' | 'flies' | 'dives' | 'shuts' | 'digs'; // what it does in a fright (none: it runs; one that shuts stays where it is: render/rowLife.ts)
  flight?: number; // seconds it is in sight as it goes
  climb?: readonly [off: number, on: number]; // m/s it goes up as it takes wing, and the least it does after that (none: as a crow, steeply)
  turns?: number; // radians a second it turns at as it strolls (none: a rabbit's)
  rests?: readonly string[]; // what it does where it is, undisturbed: each as often as it is named (none: it feeds, and now and then sits)
  feeds?: readonly [least: number, most: number]; // seconds it keeps to one of them, in one place (none: HERD_LIFE's)
  far?: number; // metres from the lens it is still drawn at (none: data/lifeTuning.ts FAUNA.draw): a great beast is seen a long way off
  zig?: readonly [turn: number, beat: number]; // it runs in a zigzag: radians to either side, and radians a second it goes from the one to the other
  sidles?: boolean; // it goes sideways, in starts (render/sidleLife.ts)
  dares?: boolean; // it turns to whoever it has seen, and faces them
  slaps?: readonly number[]; // the frames of what it does where it is at which it strikes the water
  digs?: number; // seconds it takes to be under, where it goes to ground
  spreads?: number; // seconds to each metre from the first that takes fright to this one (none: HERD_LIFE's)
  leap?: { long: number; takes: number; enters: number; deep?: number }; // it goes to the water in leaps: metres, seconds, how far through the last of them it is in the water, and the water it must have (none: 0.1)
  slow?: number; // seconds more it takes to gather itself before it goes
  lasts?: Readonly<Record<string, number>>; // those of its rests that are played through once, and the seconds they take
  back?: { beyond: number; after: readonly [number, number] }; // it comes back while the investigator is this far off, so many seconds after (none: HERD_LIFE's)
}

export const CRITTERS: Readonly<Record<CritterId, Critter>> = {
  // Drawn larger than life, as the creatures are, or the dark and the fog would swallow them.
  crow: { habit: 'perch', size: 0.8, speed: 7, reach: 0, startle: 8, cry: 'caw', idle: 45 },
  gull: { habit: 'perch', size: 0.85, speed: 6, reach: 0, startle: 7, cry: 'squawk', idle: 35 },
  whippoorwill: { habit: 'perch', size: 0.65, speed: 6, reach: 0, startle: 6, cry: 'flutter' },
  bat: { habit: 'flit', size: 0.7, speed: 5, reach: 4.5, startle: 0, cry: 'flutter', idle: 9 },
  rat: { habit: 'scurry', size: 0.55, speed: 4, reach: 3.5, startle: 4.5, cry: 'scurry', idle: 18 },
  moth: { habit: 'orbit', size: 0.34, speed: 2, reach: 0.6, startle: 0 },
  cat: { habit: 'prowl', size: 0.8, speed: 3, reach: 4, startle: 3.5, cry: 'meow', idle: 50 },
  firefly: { habit: 'drift', size: 0.1, speed: 0.5, reach: 4, startle: 0, glow: true },
  // The companies of the ground, each of its own realm (2027-01-01: docs/FAUNA_REALMS.md).
  rabbit: { habit: 'herd', size: 0.36, speed: 5.6, reach: 0, startle: 7, watch: 14, pace: 0.8, flight: 3.2, zig: [0.75, 5.2], cry: 'scurry' },
  rabbit_far: { habit: 'herd', size: 0.46, speed: 6.4, reach: 0, startle: 9, watch: 17, pace: 1.35, flight: 4.6, cry: 'scurry', says: 'rabbit' },
  fox: { habit: 'round', size: 0.6, speed: 5.4, reach: 0, startle: 6.5, watch: 17, pace: 1.95, flight: 7, cry: 'bay', idle: 75, carries: 80 },
  heron: { habit: 'herd', size: 0.68, speed: 5.4, reach: 0, startle: 8, watch: 18, pace: 0.21, goes: 'flies', flight: 9, climb: [1.15, 0.12], turns: 0.8, rests: ['sit', 'sit', 'graze'], feeds: [16, 46], cry: 'croak', idle: 110, carries: 40 },
  bullfrog: { habit: 'herd', size: 0.2, speed: 2.2, reach: 0, startle: 4.2, watch: 9.5, goes: 'dives', rests: ['pipe'], spreads: 0.3, leap: { long: 0.95, takes: 0.5, enters: 0.84 }, back: { beyond: 20, after: [12, 34] }, cry: 'croak', sings: 0.6 },
  crab: { habit: 'herd', size: 0.34, speed: 1.5, reach: 0, startle: 2.5, watch: 5.5, pace: 0.32, goes: 'digs', digs: 1.05, sidles: true, dares: true, rests: ['graze', 'graze', 'sit'], spreads: 0.3, back: { beyond: 17, after: [10, 32] }, cry: 'scurry' },
  crab_pale: { habit: 'herd', size: 0.36, speed: 1.7, reach: 0, startle: 2.3, watch: 5, pace: 0.36, goes: 'digs', digs: 0.95, sidles: true, dares: true, rests: ['graze', 'sit', 'sit'], spreads: 0.24, back: { beyond: 17, after: [10, 32] }, cry: 'scurry', says: 'crab' },
  fish: { habit: 'herd', size: 0.34, speed: 0, reach: 0, startle: 0, rests: ['gasp'], slaps: [107, 127, 229] },
  seal: { habit: 'herd', size: 0.62, speed: 1, reach: 0, startle: 4.8, watch: 11, goes: 'dives', flight: 16, turns: 2.4, rests: ['sleep', 'sleep', 'wake'], lasts: { wake: 16 }, feeds: [12, 34], spreads: 0.22, slow: 0.75, leap: { long: 0.62, takes: 0.7, enters: 0.7, deep: 0.3 }, back: { beyond: 40, after: [25, 70] }, cry: 'bay', idle: 50, carries: 42 },
  grazer: { habit: 'herd', size: 0.4, speed: 0, reach: 0, startle: 4.6, watch: 0, pace: 0.06, goes: 'shuts', spreads: 0.17, cry: 'scurry' },
  lizard: { habit: 'bask', size: 0.16, speed: 2.7, reach: 0, startle: 4.4, watch: 7.5, rests: ['bask', 'bask', 'bob', 'bask', 'cock'], lasts: { bob: 4.4, cock: 3.2 }, feeds: [5, 17], back: { beyond: 11, after: [9, 26] } },
  pigeon: { habit: 'herd', size: 0.34, speed: 7.2, reach: 0, startle: 4.6, watch: 8, pace: 0.5, goes: 'flies', flight: 7, climb: [3.4, 0.5], turns: 4, rests: ['graze', 'graze', 'graze', 'sit', 'bow'], feeds: [2, 9], cry: 'flutter', idle: 55, carries: 18 },
  magah: { habit: 'perch', size: 0.5, speed: 5.4, reach: 0, startle: 3.6 }, // (lives by rules of its own: render/wonders/magah.ts)
  penguin: { habit: 'herd', size: 0.8, speed: 1, reach: 0, startle: 0 }, // (so does this one: render/wonders/penguins.ts)
  deer: { habit: 'herd', size: 1.3, speed: 9, reach: 0, startle: 13, watch: 27, pace: 1.05, flight: 5.4, far: 96, cry: 'bay' },
  deer_buck: { habit: 'herd', size: 1.7, speed: 9.4, reach: 0, startle: 13, watch: 27, pace: 1.1, flight: 5.4, far: 96, cry: 'bay', says: 'deer' },
  deer_young: { habit: 'herd', size: 1, speed: 8.6, reach: 0, startle: 13, watch: 27, pace: 0.95, flight: 5.4, far: 96, cry: 'bay', says: 'deer' },
  kangaroo: { habit: 'herd', size: 1.4, speed: 8.6, reach: 0, startle: 19, watch: 38, pace: 0.55, flight: 7.2, far: 130, cry: 'bay' },
  // The Dreamlands' (data/drinkers.ts): two tons of shyness, and her young one.
  buopoth: { habit: 'drinks', size: 3, speed: 4.9, reach: 0, startle: 20, watch: 33, pace: 0.8, far: 125, cry: 'bay', idle: 48, carries: 70 },
  buopoth_young: { habit: 'drinks', size: 1.5, speed: 4.9, reach: 0, startle: 20, watch: 33, pace: 0.8, far: 125 },
};

/** Whether it may be found up on something: a bird, whether it lives on its perch or walks about in company and only now and then stands on a post. */
export const perches = (c: Critter): boolean => c.habit === 'perch' || c.goes === 'flies';

/** Critters kept to one kind of prop: the share of those props that hold any, and how many each holds. */
export interface Haunt {
  critter: CritterId;
  on: readonly PropKind[];
  share: number; // 0..1 of those props
  count: readonly [min: number, max: number]; // a murder of crows on one tree, a cloud of moths about one lamp
}

const haunt = (critter: CritterId, on: readonly PropKind[], share: number, count: readonly [number, number] = [1, 1]): Haunt => ({ critter, on, share, count });

const crows = haunt('crow', ['tree', 'grave', 'cross', 'obelisk'], 0.18, [2, 5]);
const bats = haunt('bat', ['tree', 'ruin', 'house'], 0.09, [1, 3]);
const rats = haunt('rat', ['house', 'wall', 'ruin'], 0.3, [1, 2]);
const moths = haunt('moth', ['lamp'], 1, [2, 3]);
const fireflies = haunt('firefly', ['bush', 'stump', 'log'], 0.4, [5, 9]);

/** Each region's ambient critters (none of these on the dead plateau, on Yuggoth or beyond the Gate). Selected oil lanterns have their own moths in world/haunts.ts. */
export const FAUNA: Readonly<Record<string, readonly Haunt[]>> = {
  hub: [crows, bats, rats, moths],
  arkham: [crows, bats, rats, moths, fireflies],
  dunwich: [haunt('whippoorwill', ['tree', 'wall', 'rock', 'monolith'], 0.08, [1, 3]), haunt('crow', ['tree', 'grave', 'cross'], 0.05, [1, 3]), bats, moths, haunt('firefly', ['bush', 'stump', 'log'], 0.45, [3, 8])],
  innsmouth: [haunt('heron', ['stump', 'pillar'], 0.1), haunt('gull', ['ruin', 'rock', 'pillar', 'house'], 0.14, [1, 3]), haunt('rat', ['house', 'ruin', 'wall'], 0.22, [1, 3]), haunt('bat', ['ruin', 'house'], 0.04, [1, 2]), moths],
  providence: [crows, bats, rats, moths],
  vermont: [haunt('crow', ['tree', 'pine'], 0.06, [1, 3]), haunt('bat', ['tree', 'pine'], 0.04, [1, 3]), moths, fireflies],
  kn_yan: [haunt('bat', ['pillar', 'monolith', 'rock'], 0.06, [2, 4])],
  dreamlands: [haunt('cat', ['house', 'wall', 'ruin'], 0.3, [1, 2]), haunt('crow', ['tree', 'pine'], 0.03, [1, 2]), haunt('bat', ['tree', 'pine', 'ruin'], 0.03, [1, 2]), moths, haunt('firefly', ['bush', 'stump', 'log'], 0.4, [3, 8])],
  pnakotus: [haunt('lizard', ['ruin', 'block', 'wall'], 0.7, [3, 6]), haunt('lizard', ['rock'], 0.09, [2, 5])],
  rlyeh: [haunt('gull', ['monolith', 'pillar'], 0.04, [1, 2])],
};

/** At most this many critters are kept to one chunk. */
export const CHUNK_CRITTERS = 20;

/** How a great winged thing wanders off the straight line it crosses by (render/skyCourse.ts). */
export interface SkyWander {
  side: number; // metres to either side...
  rise: number; // ...and up and down
  every: number; // seconds from one swing to the next
  lean: number; // how far it leans into a turn: 1 as far as the turn asks, more for a light body that throws itself about
}

/**
 * What crosses the sky now and then (round 18): a flock of the region's birds, or one of the great
 * winged things of the realm (a roster creature, in the body it is fought in: render/models/flownBodies.ts),
 * high over the investigator and gone into the dark again, with a cry as it passes nearest.
 */
export interface SkyVisitor {
  flock?: CritterId; // a flock of these (render/fauna.ts draws them)...
  shape?: string; // ...or one of these roster creatures...
  size?: number; // ...this many metres across where its sprite is drawn (`?models=off`)...
  grown?: number; // ...and in its own body, this many times the size of the one that is fought (1)
  night?: readonly [sky: number, moon: number]; // how many times over that body takes the night's light, no lantern reaching it (render/nightRead.ts)
  wander?: SkyWander;
  count: readonly [min: number, max: number];
  every: readonly [min: number, max: number]; // seconds between
  height: readonly [min: number, max: number]; // metres over the investigator
  speed: number; // m/s
  cry?: VoiceId;
}

const flock = (kind: CritterId, every: readonly [number, number], count: readonly [number, number] = [5, 9]): SkyVisitor => ({ flock: kind, count, every, height: [5, 9], speed: 8, cry: CRITTERS[kind].cry });

const UNGAINLY: SkyWander = { side: 1.7, rise: 0.9, every: 4.6, lean: 1.3 }; // the Mi-Go: their wings are made for the ether, and serve them ill in air (The Whisperer in Darkness)

/** Metres from the middle of one to the middle of the next of its kind where several sit on one thing: about its length, for each turns as it likes. */
export const ROOM: Readonly<Partial<Record<CritterId, number>>> = { crow: 0.42, gull: 0.55, heron: 0.9, whippoorwill: 0.27, cat: 0.62 };

export const SKY_VISITORS: Readonly<Record<string, readonly SkyVisitor[]>> = {
  hub: [flock('crow', [60, 130])],
  arkham: [flock('crow', [50, 110])],
  dunwich: [flock('whippoorwill', [40, 90], [7, 12])], // they gather where a soul is passing
  innsmouth: [flock('gull', [35, 80], [4, 8])],
  providence: [flock('crow', [55, 120])],
  vermont: [flock('crow', [70, 140]), { shape: 'mi_go', size: 3.4, grown: 1.7, night: [4, 3.2], wander: UNGAINLY, count: [1, 3], every: [45, 110], height: [8, 14], speed: 11, cry: 'buzz' }],
  yuggoth: [{ shape: 'mi_go', size: 3.4, grown: 1.7, night: [4, 3.2], wander: UNGAINLY, count: [2, 5], every: [25, 60], height: [8, 16], speed: 12 }], // (round 68: they pass unheard; their buzz every half-minute was the buzzing the ambience was complained of)
  dreamlands: [{ shape: 'night_gaunt', size: 3.6, grown: 1.6, night: [5, 6], wander: { side: 2.6, rise: 1.4, every: 6.5, lean: 1.5 }, count: [1, 3], every: [40, 90], height: [7, 13], speed: 9 }, { shape: 'shantak', size: 6.5, wander: { side: 4, rise: 1.6, every: 11, lean: 1.7 }, count: [1, 1], every: [100, 200], height: [12, 18], speed: 13, cry: 'squawk' }],
  rlyeh: [flock('gull', [60, 130], [3, 6])],
};
