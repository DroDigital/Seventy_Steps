/**
 * What is seen on the sea and in it (2026-12-31, asked: "Dramatically Improve the visuals of the things seen at the horizon and/in the water, and
 * consider adding more"; docs/HORIZON.md; render/seaSights.ts). Now and then, while the investigator looks out over open water, one of these
 * comes, by the realm: out where the ships go (`far`: the White Ship, the galleys, a derelict, a long back), or before the shore (`near`: arms, heads, great lit
 * things going by under the surface). It is never a creature and never touched; the less sound the mind, the oftener. Data only.
 */

import type { SampleSetId } from './samples';

export type SightId = 'white_ship' | 'galleys' | 'black_galley' | 'derelict' | 'leviathan' | 'arms' | 'crown' | 'watchers' | 'passer' | 'city_below';
export type SightReach = 'far' | 'near';

/** A sound it makes: seconds after it begins, how loud and how low (render/audio/gameAudio.ts `far`). */
export interface SightSound { at: number; set: SampleSetId; gain: number; pitch: number }

export interface SightDef {
  reach: SightReach;
  sounds: readonly SightSound[];
  overcast?: number; // it does not come under a sky more closed than this
  hours?: readonly [number, number]; // it comes only between these shares of the night
}

export const SIGHTS: Readonly<Record<SightId, SightDef>> = {
  // "Out of the South it was that the White Ship used to come when the moon was full and high in the heavens" (The White Ship)
  white_ship: { reach: 'far', overcast: 0.45, hours: [0.12, 0.9], sounds: [{ at: 57, set: 'bell', gain: 0.13, pitch: 1.5 }] },
  // "to the harbour, where galleys ... sailed for the cloud-city of Serannian": they go out to where the sea meets the sky, and on up (Celephaïs; The Dream-Quest)
  galleys: { reach: 'far', overcast: 0.7, sounds: [{ at: 4, set: 'bell', gain: 0.16, pitch: 1.25 }, { at: 33, set: 'bell', gain: 0.14, pitch: 1.33 }] },
  // the black galleys of the ruby traders, whose rowers no one sees (The Dream-Quest)
  black_galley: { reach: 'far', sounds: [{ at: 6, set: 'creak', gain: 0.4, pitch: 0.7 }, { at: 24, set: 'creak', gain: 0.4, pitch: 0.62 }] },
  derelict: { reach: 'far', sounds: [{ at: 8, set: 'creak', gain: 0.4, pitch: 0.6 }, { at: 19, set: 'bell', gain: 0.17, pitch: 0.74 }, { at: 31, set: 'bell', gain: 0.12, pitch: 0.74 }, { at: 52, set: 'bell', gain: 0.17, pitch: 0.74 }] },
  leviathan: { reach: 'far', sounds: [{ at: 0.5, set: 'whale', gain: 0.42, pitch: 0.5 }, { at: 17, set: 'whale', gain: 0.3, pitch: 0.44 }] },
  arms: { reach: 'near', sounds: [{ at: 0, set: 'gurgle', gain: 0.55, pitch: 0.68 }] },
  crown: { reach: 'near', sounds: [{ at: 0, set: 'gurgle', gain: 0.6, pitch: 0.55 }, { at: 1.5, set: 'whale', gain: 0.38, pitch: 0.52 }] },
  // "the heads were the heads of fish, with prodigious bulging eyes that never closed" (The Shadow over Innsmouth)
  watchers: { reach: 'near', sounds: [] }, // (not one: they are not there, and then they are)
  passer: { reach: 'near', sounds: [{ at: 3, set: 'whale', gain: 0.24, pitch: 0.72 }] },
  // "Cyclopean and many-columned Y'ha-nthlei", its light seen under the sea by night (The Shadow over Innsmouth)
  city_below: { reach: 'near', sounds: [{ at: 6, set: 'chant', gain: 0.16, pitch: 0.6 }] },
};

/** The body it is, of those in public/far; the rest are made as they are drawn (render/sights/). */
export const SIGHT_BODY: Partial<Record<SightId, string>> = { white_ship: 'white_ship', galleys: 'galley', black_galley: 'black_galley', derelict: 'derelict', leviathan: 'leviathan', watchers: 'watcher' };

/** What a realm's sea shows, each as often as its weight says. */
export const REALM_SIGHTS: Readonly<Record<string, Partial<Record<SightId, number>>>> = {
  hub: { white_ship: 3, leviathan: 1, passer: 2, arms: 1.5 },
  arkham: { leviathan: 2, arms: 2, passer: 1 },
  innsmouth: { leviathan: 1.5, watchers: 3, city_below: 2.5, passer: 1.5, arms: 2 },
  providence: { white_ship: 3, leviathan: 2, passer: 2, arms: 1 },
  dreamlands: { galleys: 3, black_galley: 2, white_ship: 1, passer: 2, arms: 1 },
  rlyeh: { derelict: 2, leviathan: 1.5, crown: 3, arms: 2, passer: 1.5 },
};
/** And any other sea. */
export const ANY_SIGHTS: Partial<Record<SightId, number>> = { arms: 3, passer: 1.5 };

export const SIGHT_TIMES = {
  first: { far: 9, near: 18 }, // seconds of looking out over open water before the first
  every: { far: [70, 160], near: [36, 100] } as const, // and between one and the next, at ease
  mad: 0.5, // the share of that a failing mind takes off
} as const;

/** The colour of what shines of itself in a realm's water. */
export const SEA_LIGHTS: Readonly<Record<string, readonly [number, number, number]>> = {
  innsmouth: [0.42, 0.95, 0.72], // "phosphorescent"
  rlyeh: [0.5, 0.95, 0.55],
  dreamlands: [0.78, 0.82, 1.0],
  yuggoth: [0.95, 0.62, 0.45],
};
export const SEA_LIGHT: readonly [number, number, number] = [0.5, 0.85, 0.95];
