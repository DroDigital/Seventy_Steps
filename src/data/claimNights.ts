/**
 * What stays of the thing in the night sky (docs/OUTSIDENESS.md 4.4): in the last part of every later night it stands about its star, so far off that it is a few hairs of light
 * between the others, farther out with each stage of the Tall Man's path (`claimRestAt`); and when he takes a step on that path, or a seal breaks, it comes nearer for as long as
 * two lines take, sings them, and goes back (`claimAgainAt`). And in its scene it goes back to that from wherever it is, as soon as he looks away (`claimLeftAt`). It is the same body
 * as in its scene (render/claimBody.ts), and only its distance makes it small. Pure data and arithmetic.
 */

import { claimNow, sungAt, type ClaimNow, type Sung } from './claimCourse';
import { CLAIM } from './claimScene';
import { HELD, TUNE } from './claimSong';

const DEG = Math.PI / 180;
/** How far its limbs reach to each side of the point, in the body's own measure (render/claimBody.ts `POINT_AT`: the point lies 100 off). */
const HALF = 130;

type Rgb = readonly [number, number, number];

/** By the stage of the Tall Man's path, 0 to 5. At the last it is not there any more: there is no need. */
export const CLAIM_REST = {
  across: [2, 2, 4, 7, 12, 0], // degrees of the sky
  first: 4, // on the night of the scene itself: as large as the moon
  fine: [0.2, 0.2, 0.9, 1.3, 2, 0], // how fine the finest of its lines are that one sees
  turn: [0, 0, 0.1, 0.35, 0.8, 1], // how far its gold has gone to carmine
  wide: 28, // degrees to each side, when it has come near
} as const;

/** Seconds from the moment the crickets stop to the one in which its recording begins: so long it takes to look up. */
export const SUNG_AFTER = 2;
/**
 * What it sings when it comes near: when its recording begins (`after`, seconds) and the first line in it (`sings`), how long a beat is, and how long all of it takes (the recordings:
 * data/claimSound.ts `CLAIM_PIECES`). The last of the three is not sung, and nothing of it is in the sky: at the Court, once he who sleeps there sleeps again, one flute has the last couplet.
 */
export const CLAIM_AGAIN = {
  seal: { after: SUNG_AFTER, sings: SUNG_AFTER + 0.5, beat: 0.4, lines: [TUNE.first, TUNE.second], seconds: SUNG_AFTER + 13.7 }, // a couplet
  step: { after: SUNG_AFTER, sings: SUNG_AFTER + 0.5, beat: 0.5, lines: [TUNE.first], seconds: SUNG_AFTER + 10.1 }, // the first line alone
  court: { after: 0.5, sings: 3.4, beat: 0.7, lines: [TUNE.first, TUNE.last], seconds: 24.9 }, // the last couplet, piped: first it feels for the note
} as const;
export type ClaimAgain = keyof typeof CLAIM_AGAIN;

export interface SungNote { readonly at: number; readonly held: number; readonly overtone: number }
/** The notes of these lines, one after the other from `at` on: when, how long, how high. */
export const notesOf = (lines: readonly (readonly number[])[], beat: number, at: number): SungNote[] =>
  lines.flatMap((tune) => tune.map((overtone, i) => {
    const note = { at, held: HELD[i]! * beat, overtone };
    at += note.held;
    return note;
  }));
/** Every note of each. */
export const NOTES_OF = Object.fromEntries(Object.entries(CLAIM_AGAIN).map(([name, { sings, beat, lines }]) => [name, notesOf(lines, beat, sings)])) as unknown as Record<ClaimAgain, readonly SungNote[]>;

/**
 * From that night on all the stars grow a little brighter and a little darker together, in the measure of the song (docs/OUTSIDENESS.md 4.4): nobody mentions it. `share`: how much of each one's
 * twinkling is the common one, which nobody sees who does not look for a while; `sings`: while it sings and they are heard to.
 */
export const STARS_KEEP = { beat: 0.66, share: 0.4, sings: 0.85, comes: 0.34 } as const; // (a beat in seconds; and the seconds in which a note has come, if it is long enough for that)
/** The first line, over and over: what they keep to when nobody is heard. */
const ROUND = (() => {
  let at = 0;
  return HELD.map((beats) => ({ at: (at += beats * STARS_KEEP.beat) - beats * STARS_KEEP.beat, held: beats * STARS_KEEP.beat }));
})();
const ROUND_LASTS = ROUND.at(-1)!.at + ROUND.at(-1)!.held;
/** How bright they are at `t` seconds of these notes, 0 to 1: with each of them they come up, and go until the next. */
export function measureOf(notes: readonly { at: number; held: number }[], t: number): number {
  let now: { at: number; held: number } | undefined;
  for (const n of notes) if (n.at <= t) now = n;
  if (!now || t >= now.at + now.held) return 0;
  const came = now.at + Math.min(STARS_KEEP.comes, now.held * 0.45);
  return smooth(now.at, came, t) * (1 - smooth(came, now.at + now.held, t));
}
/** ...and at any second of the nights after, while nothing is sung. */
export const measureAt = (time: number): number => measureOf(ROUND, ((time % ROUND_LASTS) + ROUND_LASTS) % ROUND_LASTS);

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const lit = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

const NONE: Rgb = [0, 0, 0];
const ALL: Rgb = [1, 1, 1];
const GOLD: Rgb = [1, 0.8, 0.46];
const PALE: Rgb = [0.84, 0.76, 0.64];
const CARMINE: Rgb = CLAIM.most;
const EMBER: Rgb = [0.95, 0.4, 0.2];
const SILENT: readonly Sung[] = sungAt(-1);

/** How far off it stands to reach `half` radians to each side of its star, as a share of the way that it has come nearer (below 0: farther away than in its scene). */
export const nearFor = (half: number): number => 1 - HALF / 100 / Math.tan(half);

/**
 * It at `phase` of the night (systems/clock.ts `phaseOf`) once it has been seen, or null when nothing of it is there: it comes up with its star in the last part of the night
 * and goes with the turn. `first`: this is still the night of its scene. `clock`: the seconds it moves by.
 */
export function claimRestAt(phase: number, stage: number, first = false, clock = 0): ClaimNow | null {
  const s = Math.min(5, Math.max(0, Math.floor(stage)));
  const across = first && s < 5 ? Math.max(CLAIM_REST.first, CLAIM_REST.across[s]!) : CLAIM_REST.across[s]!;
  const shown = smooth(0.67, 0.715, phase) * (1 - smooth(0.97, 0.995, phase));
  if (!across) return null;
  const turn = CLAIM_REST.turn[s]!;
  return {
    bearing: CLAIM.bearing,
    elevation: CLAIM.elevation * (0.45 + 0.55 * smooth(0.66, 0.72, phase)) + 5 * DEG * smooth(0.72, 1, phase),
    clock, shown, hush: 0, front: -14, spark: 0, fine: CLAIM_REST.fine[s]!, taut: 0, open: 0.9, near: nearFor((across / 2) * DEG), close: 0, swell: 1, solid: 0, roll: 0.006 * clock, drag: 0,
    lines: 2.4, hides: 0.4, thread: 0.3, veil: 0, tips: 0, few: 0, drift: 0, sung: SILENT, heart: 0, beating: 0,
    far: mix(GOLD, EMBER, turn), out: mix(PALE, CARMINE, turn), zone: 60, rim: GOLD, vein: NONE, glow: NONE, star: PALE,
    point: lit(mix(PALE, EMBER, turn), 0.8), wide: 2.5, about: 1,
    behind: ALL, change: 0, air: [NONE, NONE], wider: [NONE, NONE], low: NONE, fails: 3, torn: 1, shafts: 0, still: 0, clears: 0, lies: 0, mist: 1, other: 0, gaze: 0, night: NONE, river: NONE, cloud: [NONE, NONE],
    turns: 0, lights: 1, looks: [0, 0, 0, 0, 0],
  };
}

/** It as it comes near once more, `t` seconds in, out of what stands there (`rest`; by day's end or under no star it comes out of its star alone) and back into it. */
export function claimAgainAt(t: number, rest: ClaimNow, what: ClaimAgain = 'seal', still = false): ClaimNow {
  const { seconds } = CLAIM_AGAIN[what];
  const k = smooth(0, 3.6, t) * (1 - smooth(seconds - 4.6, seconds, t));
  const there = rest.shown > 0.01;
  const near = (from: number): number => 1 - Math.exp(Math.log(1 - from) * (1 - k) + Math.log(1 - nearFor(CLAIM_REST.wide * DEG)) * k); // (by the logarithm of how far off it is: it comes as evenly as it goes)
  const pace = still ? CLAIM.still : 1;
  return {
    ...rest,
    elevation: there ? rest.elevation : CLAIM.elevation,
    clock: rest.clock + t * (pace - 1),
    shown: there ? rest.shown + (1 - rest.shown) * smooth(0, 1, k) : smooth(0, 0.16, k),
    hush: 0.8 * k,
    near: near(rest.near),
    fine: rest.fine + (3.2 - rest.fine) * k,
    lines: rest.lines + (1.15 - rest.lines) * k,
    hides: rest.hides + (0.8 - rest.hides) * k,
    swell: rest.swell + (0.8 - rest.swell) * k,
    tips: k, few: k, still: k,
    sung: sungAt(t, NOTES_OF[what]),
    point: lit(rest.point, 1 + 0.5 * k), wide: rest.wide + 8 * k,
    behind: mix(ALL, [0.62, 0.6, 0.68], k),
    air: [lit([0.24, 0.17, 0.085], k), NONE], wider: [lit([0.06, 0.05, 0.12], k), NONE], fails: rest.fails + (2.6 - rest.fails) * k,
    cloud: [lit([0.5, 0.38, 0.17], k), NONE],
    lies: 0.6 * k, mist: 1 - 0.3 * k,
    looks: [0.6 * k, 0, 0, 0, 0],
  };
}

/** How long it takes to answer whoever looks up at it: as long as the note it answers with is heard (data/claimSound.ts `answer`). */
export const ANSWERS = 7.6;
/** It `t` seconds after that note began, out of what stands there: it opens a little with it, as somebody does who draws a breath in his sleep, and is as it was. */
export function claimAnswerAt(t: number, rest: ClaimNow): ClaimNow {
  const k = smooth(0.1, 1.9, t) * (1 - smooth(2.6, ANSWERS - 0.6, t));
  const half = Math.atan(HALF / 100 / (1 - rest.near));
  return {
    ...rest,
    near: nearFor(half * (1 + 0.35 * k)),
    fine: rest.fine + 0.9 * k,
    swell: rest.swell * (1 + 0.5 * k),
    point: lit(rest.point, 1 + 0.7 * k),
    wide: rest.wide + 3 * k,
  };
}

/** Seconds in which it goes back once he has looked away, or somebody has made a noise against it. */
export const GOES_IN = 1.6;
/** ...and from which on what stays of it moves by the night's own clock, where it had the scene's: his face is down by then, and nobody sees it change over. */
const DOWN = 0.4;
/** It when nothing of it is there, as its scene has it at the end. */
const GONE = claimNow(CLAIM.seconds);

type Led = number | readonly Led[];
const led = (a: Led, b: Led, k: number): Led => (typeof a === 'number' ? a + ((b as number) - a) * k : a.map((x, i) => led(x, (b as readonly Led[])[i]!, k)));

/** It `since` seconds after he looked away from it as it `was`: what is on the land of its light, its mist and its shadows goes back with it to what stays of it that night (`rest`), if anything does. `seen`: his eyes are on it, and it moves on by the night's clock as it did. */
export function claimLeftAt(since: number, was: ClaimNow, rest: ClaimNow | null, seen = false): ClaimNow {
  const [k, to] = [smooth(0, GOES_IN, since), rest ?? GONE];
  const now = Object.fromEntries((Object.keys(was) as (keyof ClaimNow)[]).map((part) => [part, led(was[part] as Led, to[part] as Led, k)])) as unknown as ClaimNow;
  return {
    ...now,
    near: 1 - Math.exp(Math.log(1 - was.near) * (1 - k) + Math.log(1 - to.near) * k), // (by the logarithm of how far off it is, as it comes and goes at any other time)
    clock: since < DOWN && !seen ? was.clock : to.clock,
    looks: was.looks.map((share) => share * (1 - k)), // (back to the land's the way it came, and not through those it had not come to)
  };
}
