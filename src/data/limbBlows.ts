/**
 * What the limbs on the investigator do in a fight (2027-01-02; docs/OUTSIDENESS.md 7.3), in numbers. At the Mark one of them strikes by itself
 * after a heavy blow of his; from the Name on they do as they are asked ("the other hand": a key of its own); at the last stage all six of them
 * together, and bands that have not seen him walk away in a line. Three rules hold for every one of them: the limb opens and the weapon kills
 * (it never makes a critical strike, but what it has drawn or broken is open, and the weapon's next blow finds its mark); the mind is its powder,
 * and where there is too little of it his body pays; and silver is against it. What they weigh is reckoned from the heavy blow of the weapon in
 * his hand, so that they are worth as much at the end as on the day they came. Data only; systems/limbs.ts does it.
 */

import type { Window } from './moves';

/** What a limb can do: unasked, and asked. */
export type LimbKind = 'own' | 'hand' | 'beckon' | 'shadows' | 'rhythm';
export const LIMB_KINDS: readonly LimbKind[] = ['own', 'hand', 'beckon', 'shadows', 'rhythm'];

/** Why it does not do as it is asked: each has its words (`limb.no.<why>`). */
export type LimbWhy = 'none' | 'wild' | 'saddle' | 'silver' | 'kin' | 'far' | 'stays' | 'rest';

export interface LimbBlow {
  stage: 3 | 4 | 5; // from which he has it
  mind: number; // what it takes of the mind
  weight: number; // times the heavy blow of the weapon in hand, on a lesser or a great foe...
  horror: number; // ...and on a horror
  poise: number; // times that blow's weight on the stance, on the one...
  sway: number; // ...and on the other
  hitstop: number;
  reach: number; // metres from the middle of him to the end of it
  lands: readonly Window[]; // the frames it lands on, from its first
  back: number; // the frame at which it is back where it hangs
}

/** Frames a limb holds quite still before it goes: the only warning there is, and his own. */
export const STILL = 6;

export const LIMB_BLOWS: Readonly<Record<LimbKind, LimbBlow>> = {
  own: { stage: 3, mind: 0, weight: 0.4, horror: 0.4, poise: 0.4, sway: 0.4, hitstop: 2, reach: 3.4, lands: [[13, 16]], back: 30 }, // (back before he is: the shortest recovery of a heavy blow is 29 frames, the razor's)
  hand: { stage: 4, mind: 2, weight: 1.1, horror: 0.55, poise: 1.5, sway: 1.6, hitstop: 5, reach: 3.6, lands: [[20, 26]], back: 66 },
  beckon: { stage: 4, mind: 2, weight: 0, horror: 0, poise: 0, sway: 0, hitstop: 0, reach: 1.6, lands: [[18, 19]], back: 62 },
  shadows: { stage: 4, mind: 2, weight: 0.7, horror: 0.55, poise: 1, sway: 1.3, hitstop: 5, reach: 1.2, lands: [[30, 32]], back: 96 },
  rhythm: { stage: 5, mind: 8, weight: 0.5, horror: 0.35, poise: 0.7, sway: 0.7, hitstop: 3, reach: 3.8, lands: [[34, 38], [54, 58], [74, 78]], back: 118 },
};

export const LIMBS = {
  again: 600, // frames before one strikes by itself again
  hold: 36, // frames the key is held for the greater one
  near: 4, // metres, edge to edge, within which the hand strikes...
  far: 12, // ...and out to which one that is locked on is beckoned, or reached out of the dark
  open: 54, // frames what was drawn or broken stands open: the weapon's next blow finds its mark
  short: 0.03, // of all his health, for each point of the mind that is wanting
  least: 1, // what it leaves him at the least: nobody dies of his own hand
  bears: 34, // the least that a heavy blow is taken to weigh on a stance, where the weapon in hand is a light one: it is the limb that opens
  drinks: 1 / 12, // of what a limb takes comes back to him...
  half: 0.5, // ...never over this share of his health
  third: 3, // limbs on him, before they come out of another's shadow
  called: { pace: 3, frames: 330, stop: 1.5 }, // m/s at the least it comes at, for how long, and how near it comes, edge to edge
  held: 60, // frames a great foe is held down
  rest: 45 * 60, // frames from one Walpurgis-Rhythm to the next
  sweep: 62, // degrees to either side of him that the hand goes across
  high: 1.15, // metres over the ground it goes at
  thick: 0.34, // metres about it within which it strikes
} as const;

/** What walks away in a line (docs/OUTSIDENESS.md 7.3: Involuntary Formations). */
export const FORMATIONS = {
  stage: 5,
  every: 90, // frames between one look about and the next
  within: 46, // metres of him
  seen: 36, // metres within which it is told of, once, if he has it before his eyes
  apart: 16, // metres between one of a band and the next
  least: 3,
  most: 7,
  pace: 0.85, // m/s, all of them alike
  gap: 1.7, // metres from one to the next in the line
  for: 60 * 40, // frames they walk
  again: 60 * 180, // ...and before they do again
  close: 5, // metres at which one of them wakes to him, though he makes no sound
  way: { x: -Math.SQRT1_2, z: -Math.SQRT1_2 }, // southeast: the east is the land's -x, as the map has it, and the south its -z
} as const;

/**
 * Those that have such limbs themselves (by what the tales say of them): they are not drawn, held or drunk from. They are struck like anything else.
 */
export const KIN: ReadonlySet<string> = new Set([
  'moon_beast', 'elder_thing', 'shoggoth', 'star_spawn', 'flying_polyp', 'formless_spawn', 'thousand_young',
  'wilbur_whateley', 'dunwich_horror', 'the_unnamable', 'colossus_pyramids', 'cthulhu', 'ghatanothoa', 'rhan_tegoth', 'nug', 'yeb', 'azathoth', 'yog_sothoth', 'shub_niggurath',
]);
