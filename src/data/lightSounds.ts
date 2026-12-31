/**
 * Round 80, atmosphere: the small noise of the world's lights (numbers only; render/audio/hearth.ts plays them, recordings since
 * 2026-12-31, public/audio/made/bed; hearthPlan.ts says which are heard and how). A flame's little noise is what makes the silence about it audible, and
 * its stopping is the horror: the torches of the dungeons were mute, the fires too. A torch spits and pops at the investigator's
 * side and swells with its flicker; a brazier crackles broader and deeper; a street lamp hisses thinly; a lit Elder Sign carries a
 * soft shimmering hum, two pairs of tones beating against each other. A light the eye cannot see (lightSight.ts) is heard dulled,
 * not cut. As the mind fails the flames gutter, and the crackle drops out with them. Quiet by design: about -40 dBFS at two
 * metres (SOUND.md's rounds 60 and 61: a sound that is annoying over time is cut).
 */

import type { LightKind } from './tuning';

export type HearthKind = Exclude<LightKind, 'window' | 'ship' | 'moon'>;

export interface HearthSound {
  range: number; // metres it is heard from (no more than 1.6 x the light's own range, data/playTuning.ts LIGHTS)
  gain: number; // its level at two metres, against the bed bus
  cutoff: number; // Hz: its top, in plain sight
}

export const HEARTH = {
  voices: 4, // lights heard at once
  reach: 18, // metres: the farthest light listened for (render/worldLights.ts lists the nearest in earshot)
  listed: 6, // lights the list holds
  ease: 0.28, // seconds: a voice's level glides in and out
  flick: 0.04, // seconds: the flame's flicker glides
  release: 1.6, // seconds after a voice is told to fade that it is let go
  floor: 0.38, // the share of a hidden flame's level that stays: heard through the wall, dulled
  dull: 700, // Hz: the top of a flame wholly behind stone
  kinds: {
    fire: { range: 14, gain: 0.13, cutoff: 5600 }, // 9 m light x 1.6 = 14.4
    torch: { range: 10, gain: 0.115, cutoff: 6200 }, // 6.5 x 1.6 = 10.4
    lamp: { range: 7, gain: 0.05, cutoff: 7500 }, // 11 x 1.6 = 17.6, but a lamp's hiss is a thin thing
    sigil: { range: 12.5, gain: 0.05, cutoff: 3800 }, // 8 x 1.6 = 12.8
  } satisfies Record<HearthKind, HearthSound>,
};
