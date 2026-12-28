/**
 * The light each boss's place is lit by (2026-12-25, asked: "review every boss arena and boss room, and make them look significantly
 * better in every way"). A hall of forty-eight metres stood in the light of torches that reach six, so that its furniture, its carvings
 * and its walls were not seen at all. Each place now has a few great lights laid for it as a stage's are, seen by what they light, and as
 * shafts in the air (`Shaft`: from a pane, a gap in a roof, a grate): never as flames, which are their own lights' (data/playTuning.ts
 * LIGHTS). They mend no mind and are not heard.
 *
 * 2026-12-27 ("most of the redesigned boss rooms and arenas are excessively bright now, which diminishes the intended horror atmosphere"):
 * they hung as bare globes, so each lit the vault over it, the walls behind it and the floor alike, and four of them at once left nothing
 * dark and no shadow whole. Now each is one of two things. A beam comes from somewhere (a window, a hole in the vault, the moon through
 * cloud), falls on one place (`to`) so many metres wide (`ends`), and is all but nothing outside it; a fire burns low, bright about itself and
 * soon gone. So a place is laid out in three: a pool where the fight is; what the place is about (an altar, a hearth, a burnt house) lit at
 * its far side, so that the horror is read against it; and one or two small ones of the other temper in the corners. The rest is left dark.
 * Then each was looked at with its horror standing in it: a light coming down steeply lights the floor under him, and one laid low from before him
 * and to one side lights him (half as much again as what lies), so where the ground was the brightest thing in a fight, the first gave way to the second.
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
  lays: number; // what it lays on the floor where it falls (a fire: right under it), of its own tone: 1 is a floor seen plainly, 3 as bright as lamps make one (what they give together is eased: shaders/common.ts lampLight), and a pale floor wants half what a dark one does
  reach: number; // metres: it is at nothing there
  to?: At; // it is a beam, and falls there; unsaid, it is a fire, and shines all round
  ends?: number; // metres from the middle of a beam to its edge, there (KEY.beam.ends unless it is said)
  soft?: number; // how fast it falls off, as a share of the lantern's own (KEY's, of a beam or a fire, unless it is said): the less, the farther it carries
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
  beam: {
    ends: 10,
    soft: 0.03, // (the sky's light does not weaken as it comes down: a rafter near the window is lit as the floor is, and not burnt white)
    edge: 0.5, // the share of a beam its edge is soft over
    spill: 0.04, // of its light, what is thrown back from where it falls on everything outside it
  },
  fire: { soft: 0.32 },
  pool: 0.6, // how much brighter what a shaft of light falls on is, in the middle of it (1.1 until 2026-12-28, when its beams were given floors of their own to light: it doubled the lamps' and the lantern's light with the moon's)
  door: [7, 1] as const, // metres outside a hall's walls, in the rooms about it (one under a roof lights nothing out of doors), at which its lights begin to show, and at which they are whole
  court: [8, -3] as const, // and a court's (negative: within)
};

export const STAGE_LIGHTS: Readonly<Record<string, StageLight>> = __DEMO__ ? { ...HOUSE_KEYS, ...COURT_KEYS } : { ...HOUSE_KEYS, ...DEEP_KEYS, ...COURT_KEYS };
