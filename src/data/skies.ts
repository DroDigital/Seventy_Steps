/**
 * What each realm's sky is (2026-12-31, asked: "review every regions overall sky design in depth and improve or change it dramatically in every way"; docs/SKIES.md has each one's
 * words from its tale). Every sky has one great form, which stands over the place the tale puts it, and the true stars. The plain numbers (the moon's size, how many small stars, the
 * cloud whose shadows cross the land) stay in `SKY` (data/playTuning.ts), the two colours it runs between in `LOOKS` (data/looks.ts), the Outer Dark's own things in
 * data/cosmos.ts; this has the rest. Strengths are 0..1 (0: none of it). Colours are display sRGB as they are seen: a sky keeps its own through the grade (`own`), and none may
 * read as an anomaly's hue (tests/skies.test.ts). render/skyForms.ts hands them to the shader. Data only.
 */

import type { Vec3 } from './tuning';

/** Which stars: the earth's as the north or the south of it sees them, those same mirrored and thrown about (a dream's, or no sky of ours), or only the small ones. */
export type StarSet = 'north' | 'south' | 'strange' | 'none';

/** Where on the earth a sky's great form stands: a point of interest, or metres from the realm's south-west corner; and how high over the land. */
export interface SkyPlace {
  poi?: string;
  at?: readonly [x: number, z: number];
  high: number;
}

export interface SkyForm {
  own: number; // how much the sky keeps of its own colours through the grade
  keeps: number; // how much of its light the sky over the horizon keeps at the deepest of the night (the land's own share is `NIGHT_DARK.sky`)
  mid: Vec3; // the colour between the horizon's and the zenith's...
  midAt: number; // ...and how high it lies (the sine of the height)
  side: Vec3; // a light low along one side of it (what is left of a sunset, a dream's gold)...
  sideAt: number; // ...its bearing (radians, atan2 of x over z)...
  sideShape: readonly [falls: number, narrow: number]; // ...how fast it thins upward, and how narrow it is
  stars: StarSet;
  hour: number; // the sidereal hour at the start of the night: which constellations stand over the land
  bright: number; // how bright the true stars are...
  large: number; // ...and how large (1: as fine as the picture draws them)
  galaxy: number; // the Milky Way's strength, as it is: its heart, its rift, its star clouds
  galaxyTint: Vec3;
  zodiac: readonly [bearing: number, strength: number]; // the cone of light that leans up out of the west after dusk
  figure: 0 | 1 | 2; // stars that hang about the place itself: 1 the Swan in the hole, 2 the double crown
  nebulae: number; // the globular nebulae and the two clouds of Magellan, great over a land that has no air
  nova: number; // the new star near Algol
  moonFace: number; // 0 the earth's own; 1 another's, with seas we do not know; 2 one blotched like a fungus
  moonPhase: number; // radians its light comes round from in front of it (0 full; the horns to the left if under 0)
  ring: number; // the halo of twenty-two degrees
  dogs: number; // and its two mock moons
  pillar: number;
  corona: number; // the coloured rings close about it, of cloud that is all of one drop
  cirrus: number; // mares' tails
  rings: number; // cloud in rings about the place
  scales: number; // a mackerel sky
  lens: number; // lenses that stand over hills
  lid: number; // a low lid with a hole in it over the place
  bars: number; // stratus that bars the lit side
  shaft: number; // a shaft of light that stands up out of it
  vortex: number; // cloud turning about the place
  heaps: number; // cumulus, standing round the horizon
  heapLit: Vec3;
  heapShade: Vec3;
  heapUnder: Vec3; // the light on their undersides
  heapLook: readonly [tall: number, base: number, count: number, lightning: number];
  heapTorn: number; // how torn their rims are: 0, as round as they are heaped; 1, thin and ragged, rags of them hanging off, and the farther bank dimmer behind the nearer
  ships: number; // the galleys that row to the moon
  curtainLow: Vec3; // the aurora's colour low on its rays...
  curtainHigh: Vec3; // ...up them (its strength is `SKY`'s)...
  curtainHem: Vec3; // ...and at their feet
  bands: readonly (readonly [bearing: number, half: number, foot: number, strength: number])[]; // the bands its rays stand in, three at the most: the bearing of each one's middle, half its length (under 2.7), how high the feet of its rays are, all in radians
  rays: readonly [broad: number, tall: number, quick: number]; // how broad they are (1: as fine as the picture draws them), how tall (radians to a third of their light), and how quick they come and go
  beams: number; // light that falls in directions that do not agree
  vault: number; // the seething roof of the world under the world
  globe: number; // a neighbour world, and the sun a star
  gate: number; // the other sky, seen through the arch that stands over the place (`GATE`)
  miasma: number; // the sky broken in planes that do not meet
  infall: number; // the stars drawn in to the black centre
  place: SkyPlace | null;
}

const NONE: SkyForm = {
  own: 0.86, keeps: 0.17, mid: [0, 0, 0], midAt: 0.25, side: [0, 0, 0], sideAt: 0, sideShape: [6, 2], stars: 'none', hour: 0, bright: 1.15, large: 1, galaxy: 0, galaxyTint: [0.6, 0.64, 0.78], zodiac: [0, 0], figure: 0, nebulae: 0, nova: 0,
  moonFace: 0, moonPhase: 0, ring: 0, dogs: 0, pillar: 0, corona: 0, cirrus: 0, rings: 0, scales: 0, lens: 0, lid: 0, bars: 0, shaft: 0, vortex: 0, heaps: 0,
  heapLit: [0.8, 0.78, 0.8], heapShade: [0.2, 0.2, 0.3], heapUnder: [0, 0, 0], heapLook: [1, 0, 1, 0], heapTorn: 0, ships: 0, curtainLow: [0.4, 0.75, 0.95], curtainHigh: [0.5, 0.58, 0.8], curtainHem: [0.5, 0.6, 0.8], bands: [], rays: [1, 0.4, 1], beams: 0,
  vault: 0, globe: 0, gate: 0, miasma: 0, infall: 0, place: null,
};

/** The bearing the day goes down at (opposite where the moon rises: render/skyHours.ts `oppositeOf`). */
export const DUSK_AT = 2.11;

export const SKIES: Readonly<Record<string, Partial<SkyForm>>> = {
  // An autumn evening over the college: the ring about the moon, and the new star.
  hub: { mid: [0.17, 0.22, 0.42], midAt: 0.3, stars: 'north', hour: 0.6, galaxy: 0.8, cirrus: 0.75, ring: 1, dogs: 0.6, moonPhase: 0.35, nova: 1 },
  // The lid, and the hole over the well.
  arkham: { mid: [0.25, 0.27, 0.18], midAt: 0.3, stars: 'north', hour: 20.4, bright: 0.9, galaxy: 0.7, lid: 1, corona: 0.5, moonPhase: 0.5, figure: 1, place: { poi: 'arkham_blasted_well', high: 120 } },
  // The rings over Sentinel Hill, lit from below; the blue gone too deep.
  dunwich: { mid: [0.15, 0.17, 0.28], midAt: 0.34, side: [0.3, 0.1, 0.04], sideAt: DUSK_AT, sideShape: [7, 1.5], stars: 'north', hour: 21.5, galaxy: 0.55, rings: 1, moonPhase: -0.6, place: { poi: 'dunwich_sentinel_altar', high: 150 } },
  // A mackerel sky, and a yellow moon in its corona.
  innsmouth: { mid: [0.13, 0.24, 0.29], midAt: 0.3, stars: 'north', hour: 18.5, bright: 0.8, galaxy: 0.25, scales: 1, corona: 1, moonPhase: 0.2 },
  // The sunset that has not gone out, and the winter night over against it.
  providence: { mid: [0.17, 0.21, 0.4], midAt: 0.3, side: [3.6, 1.3, 0.42], sideAt: DUSK_AT, sideShape: [6.2, 2.6], stars: 'north', hour: 3.4, bright: 1.1, galaxy: 0.5, bars: 1, shaft: 1, moonPhase: -0.45 },
  // The clouds that do not move, and the road of stars.
  vermont: { mid: [0.15, 0.2, 0.21], midAt: 0.3, stars: 'north', hour: 21.2, galaxy: 1, galaxyTint: [0.6, 0.7, 0.74], lens: 1, moonPhase: 0.08 },
  mountains: { mid: [0.2, 0.31, 0.5], midAt: 0.28, stars: 'south', hour: 12.4, bright: 1.1, galaxy: 0.6, ring: 0.9, dogs: 1, pillar: 0.8, moonPhase: -0.3, curtainLow: [0.3, 0.7, 0.92], curtainHigh: [0.6, 0.53, 0.72], curtainHem: [0.95, 0.5, 0.44], bands: [[0.35, 1.3, 0.27, 1], [-1.55, 1.15, 0.42, 0.85], [1.7, 2.6, 0.95, 0.7]], rays: [1, 0.42, 1] },
  pnakotus: { mid: [0.42, 0.32, 0.37], midAt: 0.24, side: [0.34, 0.14, 0.05], sideAt: DUSK_AT, sideShape: [8, 1.5], stars: 'south', hour: 17.6, bright: 1.15, galaxy: 1.35, galaxyTint: [0.78, 0.7, 0.66], zodiac: [2.0, 1.3], moonFace: 2, moonPhase: 0.75 },
  kn_yan: { mid: [0.08, 0.2, 0.44], midAt: 0.3, vault: 1, place: { at: [300, 800], high: 120 } },
  dreamlands: {
    own: 0.94, keeps: 0.3, mid: [0.62, 0.6, 0.84], midAt: 0.26, side: [1.1, 0.6, 0.24], sideAt: 1.9, sideShape: [6, 1.3], stars: 'strange', hour: 6, bright: 1.15, large: 1.5, galaxy: 0.9, galaxyTint: [0.7, 0.68, 0.82], moonFace: 1, moonPhase: 0.9,
    heaps: 1, heapLit: [1, 0.82, 0.68], heapShade: [0.15, 0.2, 0.4], heapUnder: [0.72, 0.4, 0.17], heapLook: [1.2, 0.0, 12, 0], heapTorn: 1, ships: 1, figure: 2, bands: [[-0.5, 1.15, 0.34, 1]], rays: [3.6, 0.5, 0.35], place: { at: [520, 2650], high: 1110 },
  },
  rlyeh: { mid: [0.13, 0.185, 0.168], midAt: 0.3, stars: 'south', hour: 11, bright: 0.9, galaxy: 0.3, vortex: 1, miasma: 1.6, moonPhase: 0.9 },
  yuggoth: { mid: [0.085, 0.062, 0.078], midAt: 0.16, stars: 'north', hour: 17, bright: 1.8, galaxy: 1.4, galaxyTint: [0.78, 0.68, 0.74], globe: 1, nebulae: 1 },
  beyond: { mid: [0.09, 0.11, 0.24], midAt: 0.25, stars: 'strange', hour: 13, bright: 0.8, galaxy: 0, gate: 1, beams: 1, place: { at: [400, 1850], high: 343 } },
  cloud_summit: { mid: [0.27, 0.25, 0.28], midAt: 0.3, stars: 'strange', hour: 2, galaxy: 0.4, moonFace: 1, moonPhase: -0.5, heaps: 1, heapLit: [0.86, 0.78, 0.58], heapShade: [0.17, 0.15, 0.2], heapUnder: [0.1, 0.07, 0.03], heapLook: [0.8, -0.02, 17, 1], curtainLow: [0.95, 0.72, 0.3], curtainHigh: [0.72, 0.5, 0.36], curtainHem: [1, 0.5, 0.2], bands: [[-1.9, 1.3, 0.44, 0.8], [0.9, 2.6, 0.98, 1]], rays: [1.1, 0.42, 0.6] },
  black_wood: { mid: [0.3, 0.07, 0.04], midAt: 0.35, stars: 'none', moonFace: 2, moonPhase: 0.4 },
  pale_lattice: { mid: [0.36, 0.35, 0.44], midAt: 0.3, stars: 'none', moonFace: 1, moonPhase: 0 }, // (its stars are the dome's own, behind the crystals that hang before them)
  piping_dark: { mid: [0.06, 0.07, 0.03], midAt: 0.3, stars: 'none' },
  spheres: { mid: [0.1, 0.21, 0.29], midAt: 0.3, stars: 'strange', hour: 16, bright: 0.9, galaxy: 0.5 },
  court_centre: { mid: [0.1, 0.035, 0.03], midAt: 0.3, stars: 'none', infall: 1 },
  slumber_stairs: { mid: [0.02, 0.018, 0.03], midAt: 0.3 },
};

/** The opening of the arch at the Shore Beyond's horizon, which the other sky fills: half its width, metres, a little more than the stone leaves open (data/skylines.ts `beyond_arch`; tools/far/forms/cities.py). The round of it springs at its realm's `place.high`. */
export const GATE = { wide: 178 } as const;

/**
 * The one clear window in R'lyeh's broken sky (asked by the horizon's session, which draws a face in the stars there: shaders/skyFace.ts): from anywhere in the realm the sky within `clear` of this direction is a single pane, seen where
 * it truly is, with no cut through it and no second moon; from `soft` inward the cloud thins to a tenth. All in radians: `bearing` from the north (atan2 of x over z), `up` over the horizon.
 */
export const CLEAR_PANE = {
  bearing: 0.44, up: 0.47, clear: 0.5, soft: 0.6, thins: 0.1,
  // the planes that break the sky: each passes `off` from the window's middle, on the side `way` (round from the east, upward); `bend`: 0 a great circle, else the sine of how far from one
  cuts: [{ way: 0.16, off: 0.65, bend: 0 }, { way: 3.3, off: 0.63, bend: 0 }, { way: 1.9, off: 0.72, bend: 0 }, { way: 0.95, off: 0.86, bend: 0.12 }, { way: -2.4, off: 1.35, bend: -0.3 }],
  // the moons that are not there: how far round from it, how much higher (and three tenths of the true one's height besides), how bright, how large
  moons: [{ off: 1.02, over: -0.14, bright: 0.62, large: 1.22 }, { off: -1.06, over: 0.1, bright: 0.4, large: 0.8 }],
} as const;

/** A realm's sky (null: the plain night of the arena and the look test, the college's). */
export const skyFormOf = (region: string | null): SkyForm => ({ ...NONE, ...(SKIES[region ?? 'hub'] ?? {}) });

/** The new star near Algol: when in the night it is seen (0..1 of it), and the magnitude it has at its height (Capella's is 0.08). */
export const NOVA = { ra: 0.9118, dec: 0.7667, from: 0.2, whole: 0.42, gone: 0.72, mag: -0.6 } as const; // (GK Persei, which was the star of February 1901)

/**
 * Stars that hang about a sky's place itself, not about the pole: degrees to the right of it and over it, and their magnitude. The Swan, as it stands over the well with Deneb the
 * brightest of it; and "a pshent of unknown stars": the tall white crown within the red one, over Kadath's peak, sallow and flaring.
 */
export const FIGURES: Readonly<Record<1 | 2, { tint: Vec3; flare: number; stars: readonly (readonly [right: number, up: number, mag: number])[] }>> = {
  1: { tint: [0.86, 0.92, 1], flare: 0, stars: [[-3.6, 6.2, 0.7], [-1.2, 1.9, 1.9], [4.4, 4.2, 2.6], [-6.4, -3.1, 2.5], [2.2, -2.9, 3.6], [5.6, -8.4, 2.9], [-9.4, 5.2, 3.7], [6.9, 7.6, 3.6], [0.6, 8.9, 3.9], [3.1, 0.6, 4.2]] },
  2: { tint: [1, 0.86, 0.58], flare: 1, stars: [
    [-5.2, 5, 1.4], [-2.6, 4.4, 2], [0, 4.2, 1.2], [2.6, 4.4, 2], [5.2, 5, 1.4], // the band
    [5.9, 8.2, 2.1], [6.5, 11.6, 1.8], [6.8, 15, 1.2], // the red crown's tall back
    [-3.2, 8, 2], [-2.6, 11.6, 2.1], [-1.4, 15.2, 1.9], [0, 18.6, 0.5], [1.4, 15.2, 1.9], [2.6, 11.6, 2.1], [3.2, 8, 2], // the white crown within it, and its bulb
    [-5, 8.4, 2.4], [-6.8, 10.4, 2.5], [-7.6, 12.6, 2.1], // the curl
  ] },
};
