/**
 * What a horror's body does to the water, the air and the light about it in an act of its own: a cue, hung on a mark its clip carries for
 * its sounds (`snd_<name>`), or on a frame where it has none, so it comes as the body does the thing (docs/FX_FIDELITY.md, "The changes of
 * phase", "The other moments"). The tables are data/bossPhaseFx.ts, data/bossArrivalFx.ts and data/bossFallFx.ts; the player is render/bodyCues.ts. Its blood is
 * the clip's own (`gore_`), and the crowns under its feet come with its weight (`land`): neither is told again in a table. Lengths are shares
 * of the body's height. Data only.
 */

import type { Matter } from './matterKinds';

/** A point of the model: an anchor, a bone's joint, or `MIDDLE`. */
type Point = string;

/** The middle of the body, for a model no name of whose is known (what comes with every arrival: data/bossArrivalFx.ts). */
export const MIDDLE = 'middle';

export type BodyEffect =
  | { do: 'draw'; at: Point; range: number; frames: number } // it is drawn in to there out of the air and off the ground, the thicker the longer
  | { do: 'fall'; at: Point; hard: number } // something of it comes down there: the ground, or the water, stands up about it
  | { do: 'stand'; from: number; to: number; up: number; seconds: number } // a wall of it stands up round the body, opening from one breadth to the other (or closing on it), and hangs
  | { do: 'break'; at: Point; size: number; many?: number } // it bursts there, off the body: `many` pieces
  | { do: 'run'; from: readonly Point[]; frames: number; many: number; out?: number } // it runs off it there: `many` drops or pieces a frame, thrown `out` m/s from the body's middle
  | { do: 'shed'; from: readonly (readonly [Point, Point])[]; frames: number } // it comes down off a limb in a sheet, between two points of it
  | { do: 'heave'; from: number; to: number; hard: number } // the sea, or the ground, heaves up round it
  | { do: 'breath'; at: Point; sides?: boolean; many: number; speed: number } // breath and spray given there: ahead, or to either side
  | { do: 'front'; reach: number } // a sound goes out
  | { do: 'glow'; at: Point; strength: number; range: number; seconds: number }; // the horror's own light, a moment

/** When a cue comes: on the sound its clip marks there (`nth`: which of them where there are several, from 0; default: each), or, where its clip marks none, on that frame of the act. */
export type When = { on: string; nth?: number } | { frame: number };
/** `of`: what it is made of there, where that is not what the horror's blows are (data/horrorFx.ts). */
export type BodyCue = When & { of?: readonly Matter[] } & BodyEffect;
