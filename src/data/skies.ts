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
  city: number; // the city on the cloud...
  cityAt: number; // ...and its bearing
  ships: number; // the galleys that row to the moon
  curtainLow: Vec3; // the aurora's colour at its hem...
  curtainHigh: Vec3; // ...and up its rays (its strength is `SKY`'s)...
  curtainHem: Vec3; // ...and the last of it, below, where it ends
  curtainSoft: number; // how soft that end is, of its height over the horizon: a sheet with an edge, or a veil that has none
  curtainTurn: number; // how far round the sky its curtains hang from where the Mountains' do (radians), and how else they are folded
  vault: number; // the seething roof of the world under the world
  globe: number; // a neighbour world, and the sun a star
  gate: number; // the other sky, seen through the arch that stands over the place (`GATE`)
  miasma: number; // the sky broken in planes that do not meet
  mirage: number; // towers on their heads over the ice
  infall: number; // the stars drawn in to the black centre
  place: SkyPlace | null;
}

const NONE: SkyForm = {
  own: 0.86, keeps: 0.17, mid: [0, 0, 0], midAt: 0.25, side: [0, 0, 0], sideAt: 0, sideShape: [6, 2], stars: 'none', hour: 0, bright: 1.15, large: 1, galaxy: 0, galaxyTint: [0.6, 0.64, 0.78], zodiac: [0, 0], figure: 0, nebulae: 0, nova: 0,
  moonFace: 0, moonPhase: 0, ring: 0, dogs: 0, pillar: 0, corona: 0, cirrus: 0, rings: 0, scales: 0, lens: 0, lid: 0, bars: 0, shaft: 0, vortex: 0, heaps: 0,
  heapLit: [0.8, 0.78, 0.8], heapShade: [0.2, 0.2, 0.3], heapUnder: [0, 0, 0], heapLook: [1, 0, 1, 0], city: 0, cityAt: 0, ships: 0, curtainLow: [0.4, 0.75, 0.95], curtainHigh: [0.5, 0.58, 0.8], curtainHem: [0.5, 0.6, 0.8], curtainSoft: 0.16, curtainTurn: 0,
  vault: 0, globe: 0, gate: 0, miasma: 0, mirage: 0, infall: 0, place: null,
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
  mountains: { mid: [0.2, 0.31, 0.5], midAt: 0.28, stars: 'south', hour: 12.4, bright: 1.1, galaxy: 0.6, ring: 0.9, dogs: 1, pillar: 0.8, moonPhase: -0.3, curtainLow: [0.3, 0.7, 0.92], curtainHigh: [0.42, 0.5, 0.78], curtainHem: [0.95, 0.56, 0.46], curtainSoft: 0.016, mirage: 0 },
  pnakotus: { mid: [0.36, 0.27, 0.33], midAt: 0.24, side: [0.34, 0.14, 0.05], sideAt: DUSK_AT, sideShape: [8, 1.5], stars: 'south', hour: 17.6, bright: 1.15, galaxy: 1.35, galaxyTint: [0.78, 0.7, 0.66], zodiac: [2.0, 0.8], moonFace: 2, moonPhase: 0.75 },
  kn_yan: { mid: [0.08, 0.2, 0.44], midAt: 0.3, vault: 1, place: { at: [300, 800], high: 120 } },
  dreamlands: {
    own: 0.94, keeps: 0.3, mid: [0.62, 0.6, 0.84], midAt: 0.26, side: [1.1, 0.6, 0.24], sideAt: 1.9, sideShape: [6, 1.3], stars: 'strange', hour: 6, bright: 1.15, large: 1.5, galaxy: 0.9, galaxyTint: [0.7, 0.68, 0.82], moonFace: 1, moonPhase: 0.9,
    heaps: 1, heapLit: [1, 0.82, 0.68], heapShade: [0.15, 0.2, 0.4], heapUnder: [0.72, 0.4, 0.17], heapLook: [1.2, 0.0, 12, 0], city: 0, cityAt: 1.35, ships: 1, figure: 2, curtainTurn: 0.45, place: { at: [520, 1500], high: 560 },
  },
  rlyeh: { mid: [0.145, 0.2, 0.2], midAt: 0.3, stars: 'south', hour: 11, bright: 0.9, galaxy: 0.3, vortex: 1, miasma: 1.6, moonPhase: 0.9, place: { at: [352, 336], high: 210 } },
  yuggoth: { mid: [0.085, 0.062, 0.078], midAt: 0.16, stars: 'north', hour: 17, bright: 1.8, galaxy: 1.4, galaxyTint: [0.78, 0.68, 0.74], globe: 1, nebulae: 1 },
  beyond: { mid: [0.09, 0.11, 0.24], midAt: 0.25, stars: 'strange', hour: 13, bright: 0.8, galaxy: 0, gate: 1, curtainTurn: -1.3, place: { at: [400, 760], high: 420 } },
  cloud_summit: { mid: [0.27, 0.25, 0.28], midAt: 0.3, stars: 'strange', hour: 2, galaxy: 0.4, moonFace: 1, moonPhase: -0.5, heaps: 1, heapLit: [0.86, 0.78, 0.58], heapShade: [0.17, 0.15, 0.2], heapUnder: [0.1, 0.07, 0.03], heapLook: [0.8, -0.02, 17, 1], curtainLow: [0.95, 0.72, 0.3], curtainHigh: [0.72, 0.5, 0.36], curtainHem: [1, 0.5, 0.2], curtainSoft: 0.05, curtainTurn: 0.9 },
  black_wood: { mid: [0.3, 0.07, 0.04], midAt: 0.35, stars: 'none', moonFace: 2, moonPhase: 0.4 },
  pale_lattice: { mid: [0.36, 0.35, 0.44], midAt: 0.3, stars: 'strange', hour: 9, bright: 0.8, moonFace: 1, moonPhase: 0 },
  piping_dark: { mid: [0.06, 0.07, 0.03], midAt: 0.3, stars: 'none' },
  spheres: { mid: [0.08, 0.17, 0.24], midAt: 0.3, stars: 'strange', hour: 16, bright: 0.9, galaxy: 0.5, curtainLow: [0.3, 0.6, 0.7], curtainHigh: [0.36, 0.42, 0.55], curtainHem: [0.5, 0.62, 0.7], curtainTurn: 2.2 },
  court_centre: { mid: [0.1, 0.035, 0.03], midAt: 0.3, stars: 'none', infall: 1 },
  slumber_stairs: { mid: [0.02, 0.018, 0.03], midAt: 0.3 },
};

/** The opening of the arch over the Shore Beyond, as the other sky fills it (metres): half its width, and how high the round of it springs. */
export const GATE = { wide: 150, spring: 190 } as const;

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
