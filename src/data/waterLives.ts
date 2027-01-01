/**
 * What lives in the waters and is seen from the land (2027-01-02; docs/FAUNA_REALMS.md): the shoals driven up off Innsmouth ("the fish are always thick off Innsmouth Harbour": The Shadow over
 * Innsmouth), the lit ones of the Dreamlands' lakes, and the dolphins of The Temple, that keep about R'lyeh's island and are never seen to come up for breath. Metres, seconds, radians, display
 * sRGB. Data only.
 */

/** Their bodies, besides those of the land (data/lifeModels.ts). */
export const WATER_BODIES: readonly string[] = __DEMO__ ? [] : ['dolphin'];

/** A shoal driven up from under: the water boils over it, and some of it goes clear of the sea. */
export const SHOAL = {
  region: 'innsmouth',
  first: [3, 8] as const, // seconds on the shore before the first...
  every: [9, 26] as const, // ...and from the end of one to the next
  off: [9, 42] as const, // how far from the investigator it comes up
  loud: 1.12, // the size from which on one is heard to fall back...
  heard: 90, // ...metres away
  deep: 0.7, // the least water it comes up in
  wide: [1.5, 3.1] as const, // from its middle to its edge
  lasts: [5, 9] as const,
  goes: [0.5, 1.5] as const, // m/s it is driven on at
  leaps: [6.5, 11] as const, // fish to a second that go clear, at its height
  up: [2.3, 4.1] as const, // m/s they leave the water at...
  on: [0.7, 2.1] as const, // ...and go over it
  turns: 1.15, // a whole turn about itself, and so much more or less, from the one side of its leap to the other
  size: [0.85, 1.35] as const, // times the body as it is made
  most: 40,
  night: [3.8, 3] as const, // how many times over they take the night's sky and its moon: wet silver
} as const;

/** The lit ones of the lakes: each draws a slow line under the water, and never comes up. */
export const LAKE_FISH = {
  region: 'dreamlands',
  near: 75, // they are seen within this
  each: 17, // square metres of water to one of them...
  most: 60, // ...and no more than so many to a water
  deep: 0.28, // the least water they keep to
  speed: [0.28, 0.62] as const,
  trail: 4.4, // how long a line is...
  steps: 18, // ...in so many pieces
  wide: 0.12, // how broad it is to either side
  long: 0.5, // how long the one that draws it is
  tint: [[0.52, 0.72, 1], [0.62, 0.66, 1], [0.94, 0.83, 0.6]] as const, // most are blue as the moon is; one in some is gold
  golds: 0.14,
  strong: 2.1,
  breathes: [5, 11] as const, // it pales and brightens in so long
  shy: 3.2, // whoever stands this near the water's edge has them go dark, those by them...
  light: 0.3, // what one lays on the water about it
} as const;

/** The pack about R'lyeh: one behind the other all round the island, the one way, and the ring has no gap. */
export const PACK = {
  region: 'rlyeh',
  points: 300, // places of the ring that are worked out, the first time he comes in sight of the sea
  out: 15, // how far off the last of the land it lies...
  deep: 2.2, // ...in no less water than this
  apart: [6.2, 10.5] as const, // from one of them to the next
  speed: 2.3, // m/s, all of them
  aside: 1.6, // none keeps the line exactly
  near: 105, // they are seen within this
  most: 44,
  under: 0.34, // its middle lies so far under the water...
  rises: 0.21, // ...and it comes up by so much and goes down again, its fin through the surface and never its brow...
  each: [5.5, 9] as const, // ...in so many seconds
  size: [0.9, 1.25] as const,
  night: [2.6, 3] as const, // (wet backs)
  rings: 32, // those this near leave a ring where a fin comes through
  wake: { far: 95, long: 6.5, every: 0.5, opens: 0.17, half: 0.16, rgb: [0.46, 0.66, 0.62], strong: 0.5 }, // the thin line of it a fin draws on the sea, to either side, and how long it is seen: one sees them go by that, where a back is black on black
} as const;
