/**
 * What the lantern can burn (2026-12-28, asked: "various oils to fuel the lantern, providing temporary buffs within its radius"; docs/LANTERN.md).
 * Plain lamp oil burns always and never runs out. Six others are poured into it by the flask and burn for a while, each with a flame, a light and
 * a power of its own, and each is from a tale:
 * - olibanum: "came the hypnotic fumes of olibanum" (Through the Gates of the Silver Key), and Muñoz's "Egyptian incense" (Cool Air);
 * - petrol: "the plain and familiar one of common petrol—every-day gasoline" (At the Mountains of Madness);
 * - sanctuary: the crowd about the church on Federal Hill with its candles and lamps, "a guard of light to save the city from the nightmare that
 *   stalks in darkness" (The Haunter of the Dark);
 * - river: the "wide oily river" under Kingsport and the green flame beside it, "casting no shadows as healthy flame should" (The Festival);
 * - ghazi: "blow the powder of Ibn Ghazi at it" (The Dunwich Horror), the powder that makes the unseen show;
 * - dothur: "when lighted with torches dipt in the oil of Dothur their walls shewed vast paintings of kings and armies, of a splendour at once
 *   inspiring and stupefying to the beholder" (The Doom That Came to Sarnath).
 * An oil is told by its look until it has burnt once (systems/lanternOil.ts). What each does, it does in the lantern's light (`reach`, and a clear line
 * to the flame: systems/lanternLight.ts). How its flame and its light look is data/lanternLook.ts's, how it burns data/lanternFire.ts's. Data only.
 */

import type { Carried } from './afflictions';
import type { FlameHue } from './flameHue';

export type LanternOilId = 'olibanum' | 'petrol' | 'sanctuary' | 'river' | 'ghazi' | 'dothur';
export const LANTERN_OIL_IDS: readonly LanternOilId[] = ['olibanum', 'petrol', 'sanctuary', 'river', 'ghazi', 'dothur'];
export const isLanternOil = (id: unknown): id is LanternOilId => (LANTERN_OIL_IDS as readonly unknown[]).includes(id);

export interface LanternOilDef {
  seconds: number; // how long a flask of it burns
  reach: number; // metres from the lantern within which it does what it does
  dry: string; // its own colour in the flask (CSS): what the HUD shows until it has been burnt...
  flame: string; // ...and its flame's, after
  hue: FlameHue; // which of the fires' colours its flame is made of (render/flameRamp.ts)
  mend?: number; // the share of full health a second it gives the investigator, a companion and allies
  sear?: { every: number; damage: number; carries: Carried }; // it burns each foe: this much, every so many frames, and each time fills its gauge of burning by so much (2027-01-02, asked)
  ward?: { lamp: number }; // what shuns the light keeps out of it (systems/lightShy.ts); within `lamp` metres it is one of the lit lamps the Haunter cannot bear (systems/reality.ts)
  mind?: { loses: number } | { gains: number }; // the share of its losses the mind still takes, or what it gains a second
  hush?: { sight: number; sure: number }; // foes see him from this share of their sight, and are sure of him at this share of the pace
  bare?: { blow: number; linger: number }; // the unseen is seen, what lies in wait is flushed; blows on what stands in it weigh this much more; it stays seen so many frames after
  breath?: number; // stamina comes back at this rate (× its own)
  dull?: { foe: number; horror: number }; // one frame in this many of its wait between blows does not count, for a foe and for a boss
}

export const LANTERN_OILS: Readonly<Record<LanternOilId, LanternOilDef>> = {
  olibanum: { seconds: 45, reach: 6, dry: '#d99a7a', flame: '#ffb28c', hue: 'rose', mend: 0.008 },
  petrol: { seconds: 40, reach: 6.5, dry: '#cfdad6', flame: '#fff0c4', hue: 'white', sear: { every: 30, damage: 2, carries: { kind: 'burn', load: 6 } } },
  sanctuary: { seconds: 75, reach: 7.5, dry: '#e3c46a', flame: '#ffdc82', hue: 'gold', ward: { lamp: 3.5 }, mind: { loses: 0.5 } },
  river: { seconds: 75, reach: 6.5, dry: '#4c6b58', flame: '#a4e0b8', hue: 'corpse', hush: { sight: 0.55, sure: 0.5 } },
  ghazi: { seconds: 75, reach: 7, dry: '#8f8a9c', flame: '#b8a4ff', hue: 'violet', bare: { blow: 1.12, linger: 60 } },
  dothur: { seconds: 50, reach: 7, dry: '#96322e', flame: '#ff8a5a', hue: 'ruby', mind: { gains: 0.6 }, breath: 1.35, dull: { foe: 3, horror: 6 } },
};

/** The most flasks of each carried. */
export const LANTERN_OIL_CARRY = 3;

/** What the save holds once an oil has been seen to burn: `lantern:<id>`. */
export const LANTERN_OIL_KNOWN = 'lantern:';

/** How the lantern is worked, whatever burns in it. */
export const LANTERN_WORK = {
  height: 0.75, // metres over his feet the flame hangs, for the line from it to what it lights
  rise: 3.5, // metres above or below it that are still in its light
  look: 6, // what stands in the light is looked for once in so many frames
  topUp: 0.8, // the oil that burns already may be poured again once less than this share of it is left
  wanes: 8, // seconds before the end that the flame begins to fail
  shrink: 0.45, // ...and the share of its reach the light has drawn in to as it goes
  learn: 45, // frames an oil burns before it is known for what it is
  hooded: 0.7, // foes see him from this share of their sight while the lantern is out
  horror: 2, // a horror is seared once in so many times
  flushed: 70, // frames before one flushed out of hiding by the light may strike: its surprise is gone
  darkened: 20, // seconds of the oil a horror's darkness takes, when the lantern is the light nearest to it
  lamp: 0.5, // the share of a lamp's weight the lantern has on a horror bound by the light
} as const;

/** How what shuns the light keeps out of it (systems/lightShy.ts). */
export const LIGHT_SHY = {
  gap: 0.8, // metres past the edge of the light it holds at...
  band: 2.6, // ...and how deep the dark is that it goes round in there
  pace: 0.55, // share of its speed it circles at...
  turns: [260, 90], // ...in turns of so many frames, for so many of which it stands and stares
  veers: 0.006, // chance each frame of its going round the other way
  apart: 4, // metres it keeps from the next of them there: they stand about the light, and not in one another
  comes: [3, 0.6], // it comes on at its full speed until it is so many times as deep in the dark, and at this share of it from there
  back: 1.15, // share of its speed it gives ground at
  struck: 210, // frames it keeps farther off, having been struck out of the light...
  farther: 6, // ...by so many metres
  still: 0.35, // metres farther than it has yet got that count as getting away
  corner: 75, // frames cornered in the light before it turns and fights...
  bold: 150, // ...and frames it goes on fighting
} as const;
