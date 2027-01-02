/**
 * The HUD's numbers (docs/HUD.md; 2026-12-29). Sizes are pixels of a window 720 lines tall (ui/uiScale.ts draws them larger with the
 * window), times are seconds unless a name says otherwise. Presentation only: nothing here reaches the simulation.
 */

import type { BloodKind } from './gore';

/** The body's two vessels (data/instrumentTuning.ts has the rest of their measures). Their length is what the body can bear: `px` at `base`, and by the root of what it has grown to, so that thirty levels of Vigour are twice as long and not four times. */
export const LINES = {
  health: { px: 212, base: 160, mark: 50 }, // an engraved mark at every fifty
  breath: { px: 158, base: 100 },
  knock: 4, // px a blow knocks the instrument, away from where it came
  clear: 290, // px of the picture's width they leave to the dial and the compass: in a narrow one a grown body's two are drawn to a shorter scale, both alike
};

/** What is carried (ui/belt.ts): how long a thing's word stands under it when it has changed, and when it was asked for in vain. */
export const BELT = { said: 2.4, asked: 1.7 };

/**
 * The compass at the upper right (ui/minimap.ts, ui/compassArt.ts), px from its middle: the ground in its glass, the ring with the winds' letters round it, the case's edge, and over it the arch
 * the moon goes through the night by, `half` of it to either side of the top (radians).
 */
export const COMPASS = {
  glass: 58,
  ring: { from: 58.8, to: 70.2 },
  rim: 71.8,
  letter: 13,
  night: { at: 83, half: 1.1, moon: 4.7 },
  canvas: { left: 94, right: 94, up: 95, down: 83 }, // how far what is painted reaches
  clear: [8, 18], // a mark fades as it comes so near the middle, where the investigator's arrow is read
  fps: 30,
  art: 1.5, // ms a frame for drawing the map's sheets
  finest: 3, // canvas pixels to one of the page's, at most
};

/** The mark on the foe locked on to (ui/reticle.ts). */
export const RETICLE = {
  radius: 10, // px from its middle to a corner
  spread: 7, // px its sides stand off when the bullet has none of its force left
  from: 16, // ...and further, as it takes hold
  takes: 190, // ms
  open: { wide: 2.1, shut: 0.95 }, // the gold diamond about an open foe: as it opens, and as the time is up
};

/** The crescent for a blow from out of sight (ui/threatMarks.ts). */
export const THREAT = {
  radius: 148, // px from the middle of the picture
  half: 0.3, // radians to either end
  thick: 9,
  most: 3,
  edge: 0.02, // of the picture's width: a foe whose middle is nearer its side than this is not seen
  faint: 0.2, // how strong it is as the blow is begun, and as it falls
  full: 0.8,
  comes: 0.35, // seconds to come, and to be gone once the blow has fallen
  goes: 0.16,
};

/** A word at a foe (ui/callouts.ts). */
export const CALLOUT = {
  most: 3,
  lasts: 1.05, // seconds
  rises: 20, // px
  at: 0.86, // how far up the body it is said, and at most so many metres over the ground
  highest: 3,
  half: 58, // half a word's width, and the height of its line (px)
  line: 22,
};

/** The upper corners, px from the picture's sides and its top, that what hangs on the world (a word at a foe, a foe's plate) keeps out of: the investigator's instrument and belt, and the compass with its hour. */
export const CORNERS = { vitals: { across: 340, down: 154 }, compass: { across: 172, down: 194 } };

/** The counts at the lower right (ui/counters.ts): what a run of kills has paid stands beside them so many ms after the last, and fades over so many. */
export const COUNTERS = { gain: { hold: 2600, fade: 700 } };

/** A horror's bar (ui/bossBar.ts), in seconds: how long its line takes to be drawn, when it begins to fill and how long that takes, how long its name takes to come, how long the light of a phase runs, and how long it is in going. */
export const HORROR_BAR = { draws: 0.7, after: 0.3, fills: 1.1, name: 0.5, runs: 0.75, frays: 1.5, leaves: 0.4 };

/** The colour of a horror's life by what it bleeds (data/gore.ts `BloodKind`): the lit top, the body, the foot. Muted, and each light enough to stand off the empty part of its bar. */
export const VEINS: Readonly<Record<Exclude<BloodKind, 'none'>, readonly [string, string, string]>> = {
  red: ['#d8796a', '#a8433a', '#591c1d'],
  dark: ['#b9786a', '#83443a', '#3f1c1a'],
  ichor: ['#9cc0ac', '#5b8571', '#233a31'],
  black: ['#a7a6c4', '#66658a', '#292840'],
  pale: ['#efe6c2', '#b9ad84', '#5f5639'],
  yellow: ['#e8dc8c', '#aa9d47', '#50481c'],
  tar: ['#c4a87c', '#84694a', '#3a2c1c'],
  green: ['#b2d08a', '#6c9148', '#2d401d'],
  dust: ['#e6d8c2', '#a8977f', '#54493b'],
};
