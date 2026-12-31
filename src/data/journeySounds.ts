/**
 * What is heard of a journey (2026-12-30; docs/VEIL.md, "What is heard"): the world's own sound goes under as the world comes apart, and comes back with the
 * other place; over that a journey has a sound for each thing that is seen of it. Low, dark and short, for they are heard a hundred times. render/audio/journeyAudio.ts
 * plays by these numbers; the recordings are in data/samples.ts (`journeyDraw` and on), and how they were made in tools/journey_sounds.mjs. Data only.
 */

import type { WayId } from './passage';
import type { SampleSetId } from './samples';

/** One sound of it: a set, how loud against that, how high, how dull (Hz), and how many seconds after what it answers. */
export interface JourneySound {
  readonly set: SampleSetId;
  readonly gain: number;
  readonly pitch?: number;
  readonly lowpass?: number;
  readonly delay?: number;
}
export type JourneyWay = WayId | 'title' | 'sea';

/** The world comes apart. `fits`: it is as long as that takes, and ends with it. The sea has whoever drowns in it already: there it is the water alone. */
export const LEAVES: Readonly<Record<JourneyWay, JourneySound & { readonly fits?: boolean }>> = {
  travel: { set: 'journeyDraw', gain: 1, lowpass: 4200, fits: true },
  title: { set: 'journeyDraw', gain: 1, pitch: 0.9, lowpass: 3600, fits: true },
  gate: { set: 'journeyGate', gain: 1, lowpass: 3000 },
  death: { set: 'journeyAsh', gain: 1, lowpass: 5200 },
  dream: { set: 'journeyBreath', gain: 1, lowpass: 2600 },
  fall: { set: 'journeyFall', gain: 1.2, lowpass: 3400, fits: true },
  sea: { set: 'journeyUnder', gain: 0.75, pitch: 0.8, lowpass: 900 },
};

/** Nothing of it stands, and the water has closed. */
export const CLOSES_OVER: Readonly<Record<JourneyWay, JourneySound | null>> = {
  travel: { set: 'journeyUnder', gain: 0.9, lowpass: 1400 },
  title: { set: 'journeyUnder', gain: 1, pitch: 0.94, lowpass: 1400 },
  gate: { set: 'journeyUnder', gain: 0.5, pitch: 0.94, lowpass: 900 }, // (its window is there, and the land beyond it)
  death: { set: 'journeyUnder', gain: 0.75, pitch: 0.86, lowpass: 900 },
  dream: { set: 'journeyUnder', gain: 0.7, pitch: 0.82, lowpass: 800 },
  fall: { set: 'journeyUnder', gain: 1.15, pitch: 0.92, lowpass: 1600 },
  sea: null,
};

/** The other place comes together: the stone of its sign rings once as the lights run back, and the water runs off. Through a gate the air goes by again. */
export const COMES: Readonly<Record<JourneyWay, readonly JourneySound[]>> = {
  travel: [{ set: 'journeyStone', gain: 1, lowpass: 1800, delay: 0.2 }, { set: 'journeyRise', gain: 1, lowpass: 5000, delay: 0.1 }],
  title: [{ set: 'journeyRise', gain: 1, lowpass: 5000, delay: 0.1 }],
  gate: [{ set: 'journeyGate', gain: 0.6, pitch: 0.86, lowpass: 2200 }],
  death: [{ set: 'journeyStone', gain: 0.7, pitch: 0.84, lowpass: 1300, delay: 0.25 }, { set: 'journeyRise', gain: 0.8, pitch: 0.94, lowpass: 4000, delay: 0.12 }],
  dream: [{ set: 'journeyStone', gain: 0.75, pitch: 0.79, lowpass: 1200, delay: 0.35 }, { set: 'journeyRise', gain: 0.5, pitch: 0.88, lowpass: 2600, delay: 0.3 }],
  fall: [{ set: 'journeyStone', gain: 0.7, pitch: 0.84, lowpass: 1300, delay: 0.25 }, { set: 'journeyRise', gain: 0.8, pitch: 0.94, lowpass: 4000, delay: 0.12 }],
  sea: [{ set: 'journeyStone', gain: 0.7, pitch: 0.84, lowpass: 1300, delay: 0.25 }, { set: 'journeyRise', gain: 1.1, pitch: 0.94, lowpass: 4600, delay: 0.1 }],
};

/** Down out of the title, before there is a world: the water shuts over us, and the thing in it goes up past us, turning (ui/titleFlow.ts; the theme plays on over it). */
export const GOES_DOWN: readonly JourneySound[] = [
  { set: 'journeyUnder', gain: 1.4, pitch: 0.9, lowpass: 1300, delay: 0.05 },
  { set: 'journeyEye', gain: 3, pitch: 1.1, lowpass: 700, delay: 0.3 },
  { set: 'journeyGate', gain: 1.6, pitch: 0.8, lowpass: 1100, delay: 0.7 },
];

/** The water itself, for as long as there is nothing else: a loop, its level, its top (Hz), and in how many seconds it comes and goes. `begins`: it starts somewhere in so many of its first seconds. */
export const WATER_BED = { file: 'amb/deep_water', gain: 0.12, lowpass: 900, comes: 0.5, goes: 0.35, begins: 5 } as const;

/** What looks in behind the sky, turning over: with the first journey of a sitting, and then now and again. */
export const EYE_TURNS: JourneySound & { readonly chance: number } = { set: 'journeyEye', gain: 1, lowpass: 500, delay: 0.55, chance: 0.3 };

/**
 * The world's own sound as it goes under (0 the world whole, 1 nothing of it stands): its top closes from `open` to `shut` (Hz), and it sinks to nothing over the last of the way, `fades`.
 * `music`: how far the realm's music gives way with it (render/audio/realmMusic.ts `hush`). `over`: from here on what is heard in the head is heard over the water.
 */
export const SUNK = { open: 20000, shut: 260, fades: [0.5, 1], tau: 0.05, music: 0.7, over: 0.3 } as const;

/** Seconds in which the beds of one land give way to another's where the journey between them hides it (elsewhere data/playTuning.ts `AUDIO.fade`). */
export const LEAP = 0.8;

/** Whoever walks on in a gate's window: their boots, dulled (Hz), as loud as this at `near` metres from the eye and less beyond; and how old (ms) a footfall may be that is told of late. */
export const WALKS_ON = { gain: 1.3, lowpass: 1800, near: 2.5, speed: 2.1, late: 120, hoof: { gain: 0.5, second: 0.11 } } as const;
