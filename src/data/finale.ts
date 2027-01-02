/**
 * Where the dream is ended, and when (round 98). The Court still offers seal and herald (`courtEndings`),
 * but they are done in the world: the silver key before the sign, the tall man aside. The Guide's passage
 * is two steps. A scene waits at the start of the word the gesture answers. Data only.
 */

import { wordMoments } from '../core/pace';
import { DIRS } from '../world/worldMap';
import { shown } from './speech';

export const KEY_OUT = 3.15; // metres out from the sign, on the way it faces
export const KEY_REACH = 1.5; // the rise point (4.6 on, 1.2 aside) stays a rest
export const MAN_ASIDE = 7.6; // opposite the rise's side, past the sign's reach
export const MAN_REACH = 2.2;
export const GATE_AHEAD = 9; // where the Guide's turned back opens the Gate
export const GATE_REACH = 2.1;
/** The Guide once he has yielded: the share of his strength that is left him, and the metres within which he turns to whoever comes. */
export const GUIDE = { left: 0.25, heeds: 16 } as const;

/**
 * The key tried while its road wants something yet (2026-12-29; docs/OUTSIDENESS.md 9.5): "as far as it will go and no farther". He takes it between
 * his fingers (`reach`; 2027-01-02: until then it turned by itself, edge on, and nobody could see that it did), it turns so many degrees, comes up
 * hard against the stop (and only then is it said why), stands against it a moment, turns back, and is let go of, to hang again as it hung.
 */
export const KEY_TRIAL = { reach: 0.55, degrees: 64, stop: 0.42, held: 0.74, over: 1.5, lets: 0.6 } as const; // (`reach` and `lets` are seconds of their own; the rest counts from the moment it begins to turn)
/** Seconds from the trying until it is stopped, and until his hand is his own again. */
export const [KEY_STOPS, KEY_DONE] = [KEY_TRIAL.reach + KEY_TRIAL.stop, KEY_TRIAL.reach + KEY_TRIAL.over + KEY_TRIAL.lets] as const;

/** The camera, for as long as the key is tried (and a moment after) or a hand is held out to it: so many radians to one side of it, so that it does not hang hidden behind the investigator's own back (and no more than that: at 0.88 the tall man stood exactly behind his hat, and what grows on him looked like the hat's). A hand on the camera has it at once. `face`: how high it looks at the tall man, above his feet, metres. */
export const KEY_VIEW = { turn: 0.7, after: 1.1, face: 1.5 } as const;

/** How far round the tried key is, in degrees, `age` seconds after it began to turn. */
export function keyTurn(age: number): number {
  const { degrees, stop, held, over } = KEY_TRIAL;
  if (!(age > 0) || age >= over) return 0;
  if (age < stop) return degrees * (age / stop) ** 1.7; // it goes the more easily the farther it goes...
  const since = age - stop;
  if (age < held) return degrees - 3.2 * Math.exp(-since * 16) * Math.sin(since * 58); // ...and is stopped dead, and rings against it
  const back = (age - held) / (over - held);
  return degrees * (1 - back * back * (3 - 2 * back));
}

/** The words that shut a gate, a line at a time: they come and go on the screen while a hand is closed on the key (docs/OUTSIDENESS.md 9.2). They stand on Charles Ward's leaf too (data/placePeople/ward.ts), and a test holds the two to each other. `[cdw]` */
export const FORMULA: readonly string[] = __DEMO__ ? [] : ["OGTHROD AI'F", "GEB'L EE'H", 'YOG-SOTHOTH', "'NGAH'NG AI'Y", 'ZHRO'];

export interface FinaleSpot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** The key, the man and the clock, in the sign's frame (it faces `face`; its right is the rise's side). */
export function courtPlaces(sign: { x: number; z: number; y: number; face: keyof typeof DIRS }): { key: FinaleSpot; man: FinaleSpot; clock: FinaleSpot } {
  const f = DIRS[sign.face];
  const s = { x: f.z, z: -f.x };
  return {
    key: { x: sign.x + f.x * KEY_OUT, y: sign.y + 1.42, z: sign.z + f.z * KEY_OUT, yaw: Math.atan2(f.x, f.z) },
    man: { x: sign.x - s.x * MAN_ASIDE, y: sign.y, z: sign.z - s.z * MAN_ASIDE, yaw: Math.atan2(s.x, s.z) },
    clock: { x: sign.x + s.x * 4.8 - f.x * 1.2, y: sign.y, z: sign.z + s.z * 4.8 - f.z * 1.2, yaw: Math.atan2(-s.x, -s.z) },
  };
}

/** Where the Gate stands, `GATE_AHEAD` metres along `yaw` from the Guide. */
export function gatePoint(from: { x: number; z: number }, yaw: number): { x: number; z: number } {
  return { x: from.x + Math.sin(yaw) * GATE_AHEAD, z: from.z + Math.cos(yaw) * GATE_AHEAD };
}

/** Seconds into a recording (no curve: by the weight of the words) that `word` begins. */
export function wordAt(line: { say: string; seconds: number }, word: string): number {
  const words = shown(line.say).split(/\s+/).filter(Boolean);
  const at = wordMoments(words, null, 1, line.seconds);
  const i = words.findIndex((w) => w.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase() === word.toLowerCase());
  return i < 0 ? 0 : at[i]!;
}
