/**
 * What a blow is put together from (2026-12-28; docs/IMPACT.md §6): the voice of each arm (its own crack, how much it opens or crushes, how
 * much weight is behind it, what it sounds like on a guard, on a wall and through the air), and the voice of each matter it can meet (how
 * it opens, how it gives, what the last blow does to it). render/audio/blows.ts lays them over one another. Data only.
 */

import type { Matter, WeaponPush } from './impact';
import type { SampleSetId } from './samples';

/** What strikes: an arm, the revolver's ball, or anything else (a boot, a thrown thing, a companion's own means). */
export type Striker = WeaponPush | 'other';

export interface ArmVoice {
  strike: SampleSetId; // its own crack as it lands
  level: number; // how loud an arm it is, of all it does but the weight behind it
  opens: number; // how much of what it does is a cut...
  crushes: number; // ...and how much a crushing, 0..1
  body: number; // the weight behind it
  guard: 'wood' | 'steel'; // what a blow taken on it rings
  wall: SampleSetId; // on stone...
  timber: SampleSetId; // ...and on wood
  swing: SampleSetId; // through the air...
  lead: number; // ...and the frames before its blow lands that it begins, so it is loudest as the blow does (a take's loudest instant, measured)
}

export const ARM_VOICE = {
  cane: { strike: 'hitCane', level: 1, opens: 0, crushes: 1, body: 0.55, guard: 'wood', wall: 'wallWood', timber: 'wallWood', swing: 'swingCane', lead: 9 },
  razor: { strike: 'hitRazor', level: 0.72, opens: 0.9, crushes: 0, body: 0.42, guard: 'steel', wall: 'wallSteel', timber: 'wallTimber', swing: 'swingRazor', lead: 5 },
  revolver: { strike: 'hitBullet', level: 1, opens: 0, crushes: 0.75, body: 0.6, guard: 'steel', wall: 'shotStone', timber: 'shotWood', swing: 'swingCane', lead: 9 },
  limb: { strike: 'slimeCrush', level: 1.05, opens: 0.2, crushes: 1, body: 1, guard: 'wood', wall: 'wetCrush', timber: 'wetCrush', swing: 'swingCane', lead: 9 }, // (wet before it is hard, and more behind it than behind the axe; its way through the air: render/audio/limbAudio.ts)
  other: { strike: 'smack', level: 0.85, opens: 0, crushes: 0.8, body: 0.8, guard: 'wood', wall: 'wallWood', timber: 'wallWood', swing: 'swingCane', lead: 9 },
  ...(__DEMO__ ? {} : { // (the demo has none of these arms)
    axe: { strike: 'hitAxe', level: 1, opens: 0.75, crushes: 0.6, body: 0.85, guard: 'wood', wall: 'wallSteel', timber: 'wallTimber', swing: 'swingAxe', lead: 13 },
    cutlass: { strike: 'hitCutlass', level: 0.85, opens: 0.9, crushes: 0.3, body: 0.5, guard: 'steel', wall: 'wallSteel', timber: 'wallTimber', swing: 'swingCutlass', lead: 10 },
    rapier: { strike: 'hitRapier', level: 0.85, opens: 0.75, crushes: 0, body: 0.42, guard: 'steel', wall: 'wallSteel', timber: 'wallTimber', swing: 'swingRapier', lead: 6 },
  }),
} as Readonly<Record<Striker, ArmVoice>>;

export interface MatterVoice {
  opens: SampleSetId; // under an edge
  crushes: SampleSetId; // under a stick
  last: SampleSetId; // the blow that ends it
  strike: number; // how much of the arm's own crack is left (it was recorded on meat: on a shell the shell is heard)
  lead: number; // how loud what is done to it is
  body: number; // how much of the weight is given back
  deep: number; // and how low (the rate of it)
  under: readonly SampleSetId[]; // the older recordings that belong to it, laid low beneath (render/audio/impact.ts)
  also: readonly [SampleSetId, SampleSetId, SampleSetId]; // what else a blow on it can find, now one and now another (TURNS): something hard in it, something that gives, something slack
}

const MEAT: readonly SampleSetId[] = ['flesh', 'crunch', 'splat', 'chop', 'smack', 'boom'];

export const MATTER_VOICE: Readonly<Record<Matter, MatterVoice>> = {
  flesh: { opens: 'wetCut', crushes: 'fleshCrush', last: 'killFlesh', strike: 1, lead: 0.85, body: 1, deep: 1, under: MEAT, also: ['boneCrush', 'wetCrush', 'hideCrush'] },
  hide: { opens: 'hideCut', crushes: 'hideCrush', last: 'killFlesh', strike: 0.85, lead: 0.95, body: 1.15, deep: 0.92, under: MEAT, also: ['boneCrush', 'wetCrush', 'fleshCrush'] },
  wet: { opens: 'wetCut', crushes: 'wetCrush', last: 'killFlesh', strike: 0.85, lead: 1.05, body: 1, deep: 0.95, under: MEAT, also: ['boneCrush', 'slimeCrush', 'fleshCrush'] },
  bone: { opens: 'boneCut', crushes: 'boneCrush', last: 'killBone', strike: 0.5, lead: 1, body: 0.6, deep: 1.12, under: ['crunch', 'boom'], also: ['chitinCrush', 'dryCrush', 'hideCrush'] },
  chitin: { opens: 'chitinCut', crushes: 'chitinCrush', last: 'killChitin', strike: 0.5, lead: 0.85, body: 0.75, deep: 1.06, under: ['crunch', 'boom'], also: ['boneCrush', 'wetCrush', 'hideCrush'] },
  dry: { opens: 'dryCut', crushes: 'dryCrush', last: 'killDry', strike: 0.5, lead: 1, body: 0.55, deep: 1.14, under: ['crunch', 'boom'], also: ['boneCrush', 'dryCut', 'hideCrush'] },
  slime: { opens: 'slimeCut', crushes: 'slimeCrush', last: 'killSlime', strike: 0.4, lead: 1.15, body: 0.85, deep: 0.86, under: ['splat', 'boom'], also: ['fleshCrush', 'wetCrush', 'wetCut'] },
};

/** One way a blow can fall: what its crack, its matter and its weight are worth that time, the rate of it all, and which of the matter's other sounds comes with it. */
export interface Turn {
  crack: number;
  matter: number;
  body: number;
  pitch: number;
  also: 0 | 1 | 2;
  share: number; // how much of that other sound (of the blow's own level)
}

/**
 * The turns a blow takes, never one of the last two again. Several takes laid over one another are more alike than the takes are (measured:
 * the cane on flesh, 4 dB from one blow to the next, where the old single recordings were 10): it is what leads that tells two blows apart.
 */
export const TURNS: readonly Turn[] = [
  { crack: 1.25, matter: 0.5, body: 0.65, pitch: 1.1, also: 0, share: 0.55 }, // it cracks on something hard
  { crack: 0.4, matter: 0.7, body: 1.3, pitch: 0.87, also: 2, share: 0.4 }, // it goes into the thick of it, dull
  { crack: 0.55, matter: 1.15, body: 0.7, pitch: 1.02, also: 1, share: 0.75 }, // it gives, wet or splintering
  { crack: 1.1, matter: 1, body: 0.9, pitch: 0.96, also: 0, share: 0.2 }, // square on
  { crack: 0.8, matter: 0.45, body: 0.75, pitch: 1.16, also: 2, share: 0.8 }, // a slap, along it
];

/** The levels and the instants of the layers. */
export const BLOW_MIX = {
  base: 0.5, // of full level, with no weight at all...
  weight: 0.46, // ...and what a weight of 1 adds (render/audio/impact.ts `blowWeight`: 0.5 a touch, 1.4 the heaviest)
  most: 1.4, // no layer over this, whatever it is
  matter: 0.004, // seconds after the crack that what it does begins
  second: 0.45, // a heavy edge crushes too, at this share
  head: 0.5, // the skull under a blow to the head...
  limb: { body: 0.6, pitch: 1.06 }, // ...and the little there is behind one to a limb
  deep: { gain: 1.05, last: 1.3, delay: 0.09 }, // a riposte goes in, and comes out again; and how much of a last blow is in it
  last: { gain: 0.64, delay: 0.055 }, // the last blow
  keen: { bite: 0.8, high: 1.3, hard: 0.95, delay: 0.012 }, // a critical strike (systems/keen.ts), the ear's sign of it: an axe's bite pitched high over whatever struck, and what is hard in the body giving under it
  sear: { gain: 1, delay: 0.03 }, // silver in what silver hurts (systems/revolver.ts): the wound burns
  under: 0.32, // the older recordings beneath
  pitch: { small: 1.3, metre: 0.4, least: 0.7, most: 1.22 }, // a broader body is lower
  crowd: [1, 0.68, 0.45] as readonly number[], // several struck in one swing: the first whole, the next its crack and its matter, the rest what is done to them
  apart: 0.017, // seconds between them
  swing: 0.12, // blows this close are one swing's
  others: 0.55, // blows that are nobody's at the controls
  mate: 0.85, // a companion's
};

/** A limb cut through (render/audio/severAudio.ts): the sound of it with a bone in it and without, how loud that matter is and its rate. */
export interface SeverVoice {
  bone: SampleSetId;
  soft: SampleSetId;
  gain: number;
  pitch: number;
}

export const SEVER_VOICE: Readonly<Record<Matter, SeverVoice>> = {
  flesh: { bone: 'severFlesh', soft: 'severSoft', gain: 1, pitch: 1 },
  hide: { bone: 'severFlesh', soft: 'severSoft', gain: 1.05, pitch: 0.92 },
  wet: { bone: 'severFlesh', soft: 'severSoft', gain: 0.95, pitch: 0.96 },
  bone: { bone: 'severDry', soft: 'severDry', gain: 1.1, pitch: 0.94 },
  chitin: { bone: 'severShell', soft: 'severShell', gain: 1, pitch: 1 },
  dry: { bone: 'severDry', soft: 'severDry', gain: 1.1, pitch: 1.04 },
  slime: { bone: 'severSoft', soft: 'severSoft', gain: 1, pitch: 0.88 },
};

export const SEVER_MIX = {
  arm: 0.1, // metres: so thick a limb is heard as it was recorded...
  loud: 0.3, // ...a thicker one the louder (the power of the ratio)...
  deep: 0.24, // ...and the lower
  gain: [0.55, 1.25] as readonly [number, number],
  pitch: [0.68, 1.25] as readonly [number, number],
  body: { from: 0.07, gain: 0.65, pitch: 0.9 }, // the weight that goes through it, from so many metres across
  neck: { gain: 0.7, pitch: 0.9, delay: 0.018 }, // the bones of a neck
  crowd: [1, 0.65, 0.45] as readonly number[], // several in one stroke, the thickest first...
  apart: 0.045, // ...and the seconds between them
};

/** A blow on a guard: his own or another's. */
export const GUARD_MIX = {
  held: { ring: 0.95, body: 0.55, give: 0.3 }, // the arm that holds, the weight that comes through it, the sleeve
  turned: { ring: 1, bell: 0.6 }, // a parry: the arm, and the old bright ring that says it was timed
  broken: { ring: 1, body: 1 },
};

/** A swing that finds a wall: how loud, how many frames after its window opens it is looked for, and what it must not follow on (frames). */
export const WALL_MIX = { gain: 0.5, after: 3, quiet: 10, height: 1.15, low: 0.35 };

/** A swing through the air: the arm's own, by how heavy, and the old recordings beneath. */
export const SWING_MIX = { light: 0.8, heavy: 1, pitch: [1.06, 0.92] as readonly [number, number], under: 0.35 };
