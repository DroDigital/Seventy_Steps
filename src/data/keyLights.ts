/**
 * The light each boss's place is lit by (2026-12-25, asked: "review every boss arena and boss room, and make them look significantly
 * better in every way"). A hall of forty-eight metres stood in the light of torches that reach six, so that its furniture, its carvings
 * and its walls were not seen at all. Each place now has a few great lights laid for it as a stage's are: one that falls where the fight
 * is and throws the shadows of what stands in it (`casts`), one that burns behind the horror so that it is read against it, and one or two
 * of the other temper in the corners. They are seen by what they light, and as shafts in the air (`Shaft`: from a pane, a gap in a roof, a
 * grate): never as flames, which are their own lights' (data/playTuning.ts LIGHTS). They mend no mind and are not heard.
 *
 * All in the place's own frame (world/bossStages.ts): `at` is metres to the left hand as one comes in, metres along the way in from the fight's middle
 * (the door at the negative end), and metres over the floor. A tone may not read as an anomaly's (magenta, purple, void green: tests/bossStages.test.ts).
 * By boss: the settled lands' halls (keyLightsHouses.ts), the deep's and the far's (keyLightsDeep.ts), the open courts' (keyLightsCourts.ts). Data only.
 */

import { COURT_KEYS } from './keyLightsCourts';
import { DEEP_KEYS } from './keyLightsDeep';
import { HOUSE_KEYS } from './keyLightsHouses';

type Hex = `#${string}`;
type At = readonly [across: number, along: number, up: number];

export interface KeyLight {
  at: At;
  tone: Hex;
  power: number; // of its light close to (a street lamp's is 2.6)
  reach: number; // metres: it is at nothing there
  soft?: number; // how fast it falls off, as a share of the lantern's own (KEY.soft unless it is said): the less, the farther it carries
  casts?: true; // it throws shadows
  waver?: number; // share it wavers by, as a fire's does
}

/** Light in the air: from a pane or a gap (`from`, `wide` across there) to where it falls (`to`, `ends` across). */
export interface Shaft {
  from: At;
  to: At;
  wide: number;
  ends: number;
  tone: Hex;
  gain: number;
}

export interface StageLight {
  keys: readonly KeyLight[];
  shafts?: readonly Shaft[];
}

export const KEY = {
  gain: 2.4, // on every one's power
  open: 1.75, // and besides on those of a court, which has no walls near to throw them back
  soft: 0.07, // of the lantern's falloff
  pool: { hall: 3.6, court: 2 }, // the most one lays on the floor right under it: a lamp hung at a man's height burnt the ground beneath it white, where one over the roofs lit the same ground softly
  door: [7, 1] as const, // metres outside a hall's walls, in the rooms about it (one under a roof lights nothing out of doors), at which its lights begin to show, and at which they are whole
  court: [8, -3] as const, // and a court's (negative: within)
  porch: { at: [0, -15, 4.8] as const, power: 0.7, reach: 21 }, // a hall's light within its door: the pillars either side of the way in stood black against it all
};

export const STAGE_LIGHTS: Readonly<Record<string, StageLight>> = __DEMO__ ? { ...HOUSE_KEYS, ...COURT_KEYS } : { ...HOUSE_KEYS, ...DEEP_KEYS, ...COURT_KEYS };
