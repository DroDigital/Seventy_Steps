/**
 * The one beat of Dunwich's evenings (2027-01-01; The Dunwich Horror: the fireflies "dance to the raucous, creepily insistent rhythms of stridently piping bull-frogs"). A wave of it runs over the land:
 * a few begin, then all, some beats together, and then for some breaths nothing. The fireflies flash to it (data/wonders.ts SWARMS) and the bull-frogs' throats fill to it (render/models/lifeActs.ts):
 * it is one clock (render/chorus.ts). Data only.
 */

export const CHORUS = {
  beat: 1.25, // seconds from one flash, or one note, to the next
  flashes: 7, // ...so many of them
  rests: 4, // ...and so many beats of dark and silence after them
  runs: 34, // m/s the wave goes over the land...
  way: 0.7, // ...and the way it goes (radians)
  grows: [0.35, 0.7, 1, 1, 1, 0.8, 0.5], // the share of them in each beat of it: a few begin, and a few are left at the end
  early: 0.17, // of a beat: a throat begins to fill so long before the light, and is full as the light is at its brightest
  apart: 0.14, // seconds one frog may be before or behind another
} as const;
