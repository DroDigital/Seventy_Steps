/**
 * What is heard of the thing in the night sky (docs/SOUND.md, "The voice in the night sky"; docs/OUTSIDENESS.md 4). The notes are data/claimSong.ts's, and the picture is made from the
 * same: here is in which recording each of them lies, when it begins and how loud it is. The scene is in parts that each begin on a beat and run on past the next one's
 * beginning, so that a slow machine is in step again with every part. How the voices and the muttering swell, thirty times a second, is data/claimSwell.ts, measured in the same
 * recordings. Made by nobody's hand but a program's, out of the voices of the people of this game. What goes before the first star and comes after the last is his own: he draws breath as it
 * begins, and holds it, for the whole of it, and lets it go when it is over; and there is one cricket. Data only.
 */

import { BREATH, STOPS, SUNG } from './claimSong';
import { CLAIM_GAINS, CLAIM_LENGTHS, CLAIM_SWELL } from './claimSwell';

/** One of the scene's recordings: it begins at `from` (seconds of the scene), it is the one that is heard up to `to`, and `gain` sets it as loud as it was mixed. */
export interface ClaimPart {
  readonly file: string; // under public/audio, no extension
  readonly from: number;
  readonly to: number;
  readonly lasts: number; // seconds of it there are: past `to`, so that the next can rise over it
  readonly gain: number;
}

const DIR = 'claim';
/** What a recording's own level is taken back to. */
const gainOf = (name: string): number => CLAIM_GAINS[name] ?? 1;
const lengthOf = (name: string): number => CLAIM_LENGTHS[name] ?? 0;
const part = (name: string, from: number, to: number): ClaimPart => ({ file: `${DIR}/${name}`, from, to, lasts: lengthOf(name), gain: gainOf(name) });

/** When he is first heard to breathe: out, and by and by in, and then no more. */
export const BREATHES = 0.4;
/** When the first star is heard, and when the last one has gone out. */
export const FIRST_STAR = 6.5;
export const LAST_STAR = 72.1;

/** The scene, in order: his breath, which he holds from the first star on; the stars and the first note; the first two lines; the next two, nearer; the turning over, which comes in the midst of the fourth; the fifth, to where a hand comes down on it; and, out of nothing, the breath and the hush. */
export const CLAIM_PARTS: readonly ClaimPart[] = [
  part('breath', BREATHES, FIRST_STAR - 0.04), // (so that the first star has its own beginning)
  part('stars', FIRST_STAR, 18),
  part('far', 18, 34),
  part('nearer', 34, 42),
  part('stirs', 42, SUNG[4]!.at),
  part('hurried', SUNG[4]!.at, STOPS),
  part('hush', BREATH, LAST_STAR),
];

/** How long one part takes to rise over the one before it, and one that begins a frame late; how far (seconds) a part may be out of step before it is set right within itself (less in the last before the silence, for the cut is seen), and how quickly that is done. */
export const CLAIM_JOINS = { over: 0.25, starts: 0.012, adrift: 0.4, close: 0.12, mends: 0.06 } as const;
/** How quickly all of it goes when he looks away; when they stop; and when the clock itself stands (the game is paused). */
export const CLAIM_GOES = { away: 0.35, stops: 0.008, stands: 0.12 } as const;

/** How far the world's own sound is under, by the scene's seconds: crickets, wind and lamp are gone when the first star is heard, and come back when the last one is alone. */
export const CLAIM_UNDER: readonly (readonly [at: number, k: number])[] = [[0, 0], [6, 1], [68.5, 1], [75, 0]];

/** The part that is to be heard at a moment of the scene: none before the stars, none in the silence, none when it is over. */
export const partAt = (seconds: number): ClaimPart | null => CLAIM_PARTS.find((p) => seconds >= p.from && seconds < p.to) ?? null;

/** How far the world is under at a moment of the scene, 0..1. */
export function underAt(seconds: number): number {
  const next = CLAIM_UNDER.findIndex(([at]) => seconds < at);
  if (next === 0) return CLAIM_UNDER[0]![1];
  if (next < 0) return CLAIM_UNDER.at(-1)![1];
  const [t0, a] = CLAIM_UNDER[next - 1]!;
  const [t1, b] = CLAIM_UNDER[next]!;
  return a + ((b - a) * (seconds - t0)) / (t1 - t0);
}

export type ClaimSwell = keyof typeof CLAIM_SWELL.of;
/** How strongly a layer is heard at a moment of the scene, 0..1 of the most it ever is: `song`, all the singing; `mutter`, what it says in its sleep; `heart`. Nothing in the silence. */
export function swellAt(of: ClaimSwell, seconds: number): number {
  const list = CLAIM_SWELL.of[of];
  const i = (seconds - CLAIM_SWELL.from) * CLAIM_SWELL.rate;
  const k = Math.floor(i);
  if (k < 0 || seconds >= STOPS || k >= list.length) return 0;
  const a = list[k]!;
  return (a + ((list[k + 1] ?? a) - a) * (i - k)) / 100;
}

/** What is sung outside the scene, and what is piped: each a recording of its own. */
export type ClaimPiece = 'couplet1' | 'couplet2' | 'couplet3' | 'couplet4' | 'step1' | 'step2' | 'step3' | 'step4' | 'answer' | 'fluteA' | 'fluteB' | 'fluteC' | 'fluteThree' | 'fluteLast' | 'near' | 'cricket' | 'letsGo';
export interface ClaimRecording {
  readonly file: string;
  readonly lasts: number; // seconds; of a loop, its length
  readonly gain: number;
  readonly loops?: boolean;
}
const piece = (name: string, loops?: boolean): ClaimRecording => ({ file: `${DIR}/${name}`, lasts: lengthOf(name), gain: gainOf(name), loops });
export const CLAIM_PIECES: Readonly<Record<ClaimPiece, ClaimRecording>> = {
  couplet1: piece('couplet1'), // a seal's each (data/claimSong.ts RHYME), out of an ordinary night sky: one understands them, and they come from far up
  couplet2: piece('couplet2'),
  couplet3: piece('couplet3'),
  couplet4: piece('couplet4'),
  step1: piece('step1'), // the tall man's four: the first line alone, by a hundred, by twelve, by three, and by one
  step2: piece('step2'),
  step3: piece('step3'),
  step4: piece('step4'),
  answer: piece('answer'), // the first note of its scene again, once: to whoever looks up at it
  fluteA: piece('flute_a'), // at the Court (data/courtPiping.ts): the first couplet on one cracked flute, once round...
  fluteB: piece('flute_b'), // ...and once more, as somebody pipes who does not listen...
  fluteC: piece('flute_c'), // ...and where it has lost its place, and has the first line twice...
  fluteThree: piece('flute3', true), // ...in the fight without end, by three that do not agree...
  fluteLast: piece('flute_last'), // ...and when they have all stopped, by the one alone: it feels for the note, and has the last couplet, that comes home
  near: piece('near', true), // the crickets close about him, before it and after (render/audio/claimCrickets.ts)
  cricket: piece('cricket'), // the one that begins again, and the one that answers it
  letsGo: piece('lets_go'), // the breath he has held, let go
};
