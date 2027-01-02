/**
 * The night's turn (round 26: the night was one hour, always): a long night of three parts that turns and
 * begins again — the gloaming, when the windows are lit and the lamps new; the deep of the night, when the
 * lights go out one by one; and the hour before a dawn that does not come, when the sky greys and the
 * birds stir — the dream never reaches morning, and the night turns. A function of the game's seconds,
 * and of how far a vigil's place has hurried the night on (`NIGHT`), so the picture and the sound and the
 * simulation agree. Pure: no Three.js.
 */

import { HOURS } from '../data/hours';
import { CLOCK } from '../data/tuning';

export type Hour = 'gloaming' | 'deep' | 'waning';

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Seconds the night has been hurried on past the game's own (round 65: a vigil's place calls the hour it asks, systems/vigilCall.ts).
 * The game keeps it (`OverworldState.hurried`, not in a save, like the weather) and `stepGame` sets it here each step, so every reader
 * of the hour (the moon, the windows, the people's acts, the HUD's clock, the window shader's `uHurried`) follows without being told.
 */
export const NIGHT = { hurried: 0 };

/** How many nights have gone by at `seconds` of play, and where in this one it is (the part after the point). */
export const nightOf = (seconds: number): number => (seconds + NIGHT.hurried) / CLOCK.night + CLOCK.start;

/** Where in the night `seconds` of play are (0..1). */
export const phaseOf = (seconds: number): number => ((nightOf(seconds) % 1) + 1) % 1;

/** Where in the night an hour begins. */
export const HOUR_FROM: Readonly<Record<Hour, number>> = { gloaming: 0, deep: 0.14, waning: 0.7 };

export const hourOf = (phase: number): Hour => (phase < HOUR_FROM.deep ? 'gloaming' : phase < HOUR_FROM.waning ? 'deep' : 'waning');

/** The share of windows that are lit at `phase`: all in the gloaming, fewer through the night, a third at its last hour, and the lamps lit anew as it turns. */
export function windowShare(phase: number): number {
  if (phase < 0.14) return 1;
  if (phase < 0.7) return 1 - 0.3 * smooth(0.14, 0.7, phase);
  if (phase < 0.96) return 0.7 - 0.4 * smooth(0.7, 0.96, phase);
  return 0.3 + 0.7 * smooth(0.96, 1, phase);
}

/** How grey the sky is (0..1): nothing until the last hour, then the nearest thing to a dawn the dream has, gone at the turn. */
export const dawnOf = (phase: number): number => smooth(0.72, 0.93, phase) * (1 - smooth(0.96, 1, phase));

/** How high the moon stands (0..1): it climbs to a peak past the middle and is low again at the end. */
export const moonHigh = (phase: number): number => Math.sin(Math.PI * Math.min(1, phase * 1.02)) ** 0.8;

/** How deep the dark is (0..1): half dark in the gloaming, wholly in the deep of the night, lifting through the last hour toward the grey. */
export function darkOf(phase: number): number {
  const rise = 0.55 + 0.45 * smooth(0.0, 0.16, phase); // the gloaming deepens
  const fall = 1 - 0.55 * smooth(0.7, 0.93, phase); // and the last hour thins it
  return Math.min(rise, fall) * (1 - smooth(0.96, 1, phase) * 0.0);
}

/** The hour's name for the HUD's small clock. */
export const hourName = (phase: number): string => (phase < 0.14 ? 'GLOAMING' : phase < 0.7 ? 'THE DEEP' : 'THE WANING');

/** How bright the afterglow of the dusk is (0..1; round 80): whole at the turn of the night, thinning over the gloaming, none in the deep, and gathering again just before the turn; continuous across the wrap, 1 at both ends. */
export const afterglowOf = (phase: number): number => (phase >= 0.975 ? smooth(0.975, 1, phase) : 1 - smooth(0, 0.14, phase));

/** How pale the false dawn is (0..1; round 80): the grey of the last hour, which the sky's wedge of light keeps to. */
export const falseDawnOf = dawnOf;

/** How far the stars have wheeled (radians, 0..2π; round 80): steadily through the night and the next, so a vigil's called hour turns them in sight; a whole turn is the same sky, so there is no jump when it wraps. */
export const skyTurnOf = (seconds: number): number => ((((seconds + NIGHT.hurried) / CLOCK.night) * HOURS.turn) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
