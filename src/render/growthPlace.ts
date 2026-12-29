/**
 * What of the investigator's growth is there, where, and what is asked of it (docs/OUTSIDENESS.md 7.1; the limbs themselves: growthSix.ts).
 * At each stage of the Tall Man's way some of the six limbs are on him, and more of them are only in his shadow, in glass and in still water,
 * which are a stage ahead of him: at the second stage his shadow alone has them. In the two endings that are a man's (the seal's and the silver
 * key's) there is nothing of it, in his shadow and his image neither, from the moment the ending begins.
 * And the rest that needs no picture to be worked out: the beat they keep, a little behind his step; how they draw back from light and from
 * what his hand is at; how they fold before a wall. Pure: no Three.js.
 */

import type { Stage } from '../data/asks/types';
import { MORE_LIMBS, STAGE_ROWS } from '../data/outside';

/** How many limbs there are in all. */
export const LIMBS = 6;

/** What there is of it: for each limb whether it is on him, and whether it is in what is ahead of him (with those on him). Then his back, crooked or not, and his coat, open or not. */
export interface Shown {
  on: readonly boolean[];
  ahead: readonly boolean[];
  bent: boolean;
  open: boolean;
}

const only = (...which: number[]): readonly boolean[] => Array.from({ length: LIMBS }, (_, i) => which.includes(i));
const first = (many: number): readonly boolean[] => Array.from({ length: LIMBS }, (_, i) => i < many);
const NOTHING: Shown = { on: only(), ahead: only(), bent: false, open: false };

/** The three his shadow has before he has one: at the sleeve, over the shoulder and at the hem, so that they stand apart on the ground. */
const SHADOWED = only(0, 2, 3);

/** The herald's ending: whoever kneels has the coat open and six limbs. */
const WHOLE: Shown = { on: first(LIMBS), ahead: first(LIMBS), bent: true, open: true };
/** The endings in which he is a man to look at. */
const PLAIN: ReadonlySet<string> = new Set(__DEMO__ ? [] : ['seal', 'silver_key']); // (the demo has no ending, and holds no name of one)

/** How many limbs are on him. */
export const onHim = (stage: Stage, weight: number): number => (stage === 4 ? STAGE_ROWS[4].limbs + MORE_LIMBS.filter((w) => weight >= w).length : STAGE_ROWS[stage].limbs);

/** What is there at a stage and a weight; `ending`: the one that has begun, if one has. */
export function shownAt(stage: Stage, weight: number, ending: string | null = null): Shown {
  if (ending === 'herald') return WHOLE;
  if (stage < 2 || (ending !== null && PLAIN.has(ending))) return NOTHING;
  const on = first(onHim(stage, weight));
  if (stage === 2) return { on, ahead: SHADOWED, bent: false, open: false };
  if (stage === 5) return WHOLE;
  if (stage === 3) return { on, ahead: first(LIMBS - 2), bent: false, open: false }; // (as he will be: all four of the next stage)
  return { on, ahead: first(LIMBS), bent: true, open: false };
}

/** The beat. `late`: seconds behind his step; `calm`: how much of it is in them as he goes, at a walk's pace and at a run's; `drums`: strokes a second when he stands and it is to be kept, and how much of it. */
export const BEAT = { late: 0.12, going: [0.75, 1], pace: [1.2, 4.5], ease: 3, drums: 0.42, struck: 0.5, breath: 0.16 } as const;

export interface Beat {
  time: number; // radians: a whole turn for two of his steps
  much: number;
}

/**
 * The beat they keep: his stride's (`phase` radians, a whole turn to two steps, `hz` of them a second), a little behind it; and as he stands, his
 * breath, or, from the last step on, the strokes of a drum nobody hears. It goes over from the one to the other without a jump, and they never lose their place in it.
 */
export function keepBeat(b: Beat, phase: number, hz: number, speed: number, drums: boolean, dt: number): void {
  const goes = speed > 0.25;
  const [slow, fast] = BEAT.pace;
  const k = Math.min(1, Math.max(0, (speed - slow) / (fast - slow)));
  const much = goes ? BEAT.going[0] + (BEAT.going[1] - BEAT.going[0]) * k : drums ? BEAT.struck : BEAT.breath;
  b.much += (much - b.much) * Math.min(1, BEAT.ease * dt);
  const rate = goes ? 2 * Math.PI * hz : 2 * Math.PI * BEAT.drums;
  b.time += rate * dt;
  if (!goes) return;
  const want = phase - 2 * Math.PI * hz * BEAT.late;
  const off = Math.atan2(Math.sin(want - b.time), Math.cos(want - b.time));
  b.time += off * Math.min(1, 6 * dt);
}

/** Metres from him to a wall on his left at which they begin to fold, and are folded; and how much of their length that takes. */
export const WALL = { from: 1.05, to: 0.4, drawn: 0.42 } as const;

/** How far they are folded, 0 to 1, with a wall `far` metres from the middle of him. */
export function foldAt(far: number): number {
  const k = Math.min(1, Math.max(0, (WALL.from - far) / (WALL.from - WALL.to)));
  return k * k * (3 - 2 * k);
}

/** Light they draw back from: how near a flame that is not his own must be, in shares of what it lights, and how much it does at the most. */
export const SHUN = { from: 0.9, whole: 0.35, most: 1 } as const;

/** How much of a light with a reach of `range` metres they mind at `far` metres. */
export function mindsLight(far: number, range: number): number {
  const u = far / Math.max(0.5, range);
  const k = Math.min(1, Math.max(0, (SHUN.from - u) / (SHUN.from - SHUN.whole)));
  return SHUN.most * k * k * (3 - 2 * k);
}

/** How much of its length a limb has: what is asked of it takes some of it, never more than half. Each a share 0 to 1. */
export const DRAWN = { haste: 0.18, tense: 0.18, light: 0.3, hand: 0.5 } as const;
export const lengthFor = (haste: number, tense: number, light: number, fold: number, hand: number): number =>
  Math.max(0.42, (1 - DRAWN.haste * haste) * (1 - DRAWN.tense * tense) * (1 - DRAWN.light * light) * (1 - WALL.drawn * fold) * (1 - DRAWN.hand * hand));

/** The first limb is half as long again from the Name on: at the Mark it is as long as a forearm, "half a metre below the cuff". */
export const YOUNG = 0.78;
