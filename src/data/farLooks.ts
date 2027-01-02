/**
 * How the far land looks (2026-12-31, asked: "Dramatically Improve the visuals of the things seen at the horizon"; docs/HORIZON.md). A far body
 * (data/skylines.ts) is solid, and what is here says how each thing it is made of takes the night: how much of the light it gives back and of
 * what hue, in the moon and out of it, and how its realm changes that; how thick the air before it is; and how its mist lies. Numbers and
 * choices only. (Round 117 it was a flat outline with a slope guessed for each of its columns.)
 */

/** What a far body is made of, in the order tools/far/mesh.py numbers it (`MAT`). */
export const MATTER = ['rock', 'snow', 'turf', 'wood', 'marble', 'basalt', 'metal', 'hide', 'roof', 'wall', 'glow', 'sand', 'wet', 'water', 'cloth', 'web'] as const;
export type Matter = (typeof MATTER)[number];

export interface MatterLook {
  tone: readonly [number, number, number]; // what it gives back of a light, as a share: its colour (display sRGB, as everything)
  sheen: number; // 0..1: how it glints toward a moon behind it: wet stone, ice, metal, a hide out of the sea
}

const m = (r: number, g: number, b: number, sheen = 0): MatterLook => ({ tone: [r, g, b], sheen });

/** Each matter as it is anywhere. */
export const MATTERS: Readonly<Record<Matter, MatterLook>> = {
  rock: m(0.42, 0.42, 0.46, 0.12),
  snow: m(1.0, 1.02, 1.08, 0.25), // moonlit snow outshines the night sky
  turf: m(0.3, 0.35, 0.27, 0.05),
  wood: m(0.17, 0.23, 0.18, 0.04),
  marble: m(0.95, 0.92, 0.9, 0.2),
  basalt: m(0.26, 0.26, 0.31, 0.35),
  metal: m(0.95, 0.74, 0.4, 0.9),
  hide: m(0.34, 0.37, 0.37, 0.55),
  roof: m(0.22, 0.21, 0.25, 0.15),
  wall: m(0.42, 0.4, 0.4, 0.04),
  glow: m(1, 0.86, 0.55, 0),
  sand: m(0.62, 0.52, 0.4, 0.05),
  wet: m(0.28, 0.35, 0.33, 0.8),
  water: m(0.5, 0.6, 0.7, 0.6), // falling water
  cloth: m(0.86, 0.85, 0.84, 0), // a sail: the light comes through it
  web: m(0.4, 0.37, 0.36, 0.3), // the skin of a wing or a fin: and through it
};

/** What a realm changes of them. */
export const REALM_MATTERS: Readonly<Record<string, Partial<Record<Matter, MatterLook>>>> = {
  arkham: { hide: m(0.38, 0.37, 0.31, 0.2), turf: m(0.28, 0.29, 0.22) },
  kn_yan: { metal: m(1.9, 1.25, 0.42, 1) }, // (gold, in a light that has none)
  mountains: { rock: m(0.32, 0.34, 0.44, 0.2), basalt: m(0.34, 0.34, 0.46, 0.25) },
  pnakotus: { basalt: m(0.42, 0.32, 0.27, 0.15), rock: m(0.46, 0.35, 0.28) },
  dreamlands: { rock: m(0.44, 0.4, 0.52, 0.15), basalt: m(0.24, 0.2, 0.33, 0.6), hide: m(0.3, 0.28, 0.36, 0.1), roof: m(0.24, 0.52, 0.55, 0.3) }, // (Celephaïs's domes are turquoise)
  rlyeh: { hide: m(0.3, 0.4, 0.35, 0.6), web: m(0.34, 0.42, 0.36, 0.35), wet: m(0.34, 0.44, 0.38, 0.85) },
  yuggoth: { basalt: m(0.3, 0.21, 0.28, 0.6), rock: m(0.38, 0.26, 0.33, 0.1) },
  cloud_summit: { rock: m(0.42, 0.38, 0.36, 0.1) },
  black_wood: { hide: m(0.42, 0.2, 0.18, 0.4), wood: m(0.2, 0.1, 0.09, 0.1) },
  pale_lattice: { marble: m(0.96, 0.95, 1.08, 0.55) }, // (chalk and glass, and the light goes into it)
  piping_dark: { hide: m(0.34, 0.38, 0.24, 0.6) },
};

/** What `matter` is in `region`. */
export const matterOf = (region: string, matter: Matter): MatterLook => REALM_MATTERS[region]?.[matter] ?? MATTERS[matter];

/** The low mist a realm's far bodies rise out of (shaders/farBody.ts), over the air of data/fogs.ts: how thick at their feet (0..1), and metres it rises to. */
export interface FarMist { thick: number; rise: number }
const MIST: FarMist = { thick: 0.75, rise: 34 };
const REALM_MIST: Readonly<Record<string, Partial<FarMist>>> = {
  hub: { rise: 24 },
  arkham: { thick: 0.8, rise: 34 },
  dunwich: { thick: 0.85, rise: 28 },
  innsmouth: { thick: 0.6, rise: 26 },
  providence: { thick: 0.6, rise: 22 },
  vermont: { thick: 0.9, rise: 40 },
  mountains: { thick: 0.8, rise: 70 },
  pnakotus: { thick: 0.7, rise: 44 },
  kn_yan: { thick: 0.85, rise: 40 },
  dreamlands: { thick: 0.7, rise: 48 },
  rlyeh: { thick: 0.75, rise: 36 },
  yuggoth: { thick: 0.75, rise: 40 },
  cloud_summit: { thick: 1, rise: 90 },
  pale_lattice: { thick: 0.5, rise: 30 },
  piping_dark: { thick: 0.9, rise: 70 },
};
export const farMistOf = (region: string): FarMist => ({ ...MIST, ...REALM_MIST[region] });

/** The far land's numbers (render/skyline.ts, render/shaders/farBody.ts, render/shaders/skylineFar.ts). */
export const FAR = {
  air: 0.065, // the far air's thickness per metre, as a share of the realm's haze (data/fogs.ts: 0.0035 a metre is a far shape's crest a fifth gone at 1 km, half at 3 km)
  edge: 1, // (2026-11-25) and the near haze over the world's own reach (RENDER.far) as a share, which every far shape lies beyond: it was 15 times clearer than the land 100 m off, and read as nearer than it
  ground: 1.5, // how much thicker the air is at a far shape's foot than over its crest...
  groundRise: 50, // ...thinning over this many metres up it
  weather: 1.5, // a closed sky (rain, storm, gale) thickens the air by this share more
  most: 0.94, // the most of a far shape the air takes: it is never wholly gone while its realm shows it
  sky: 0.8, // of the sky's own brightness (halfway up it), what a white thing in the moon's shadow, open to the whole sky, gives back...
  moon: 34, // ...and what it gains where the light falls square on it
  key: { follow: 0.5, rise: 0.5 }, // that light goes round at this share of the moon's pace, and stands this high (the sine of it): render/far/farKey.ts
  fill: { gain: 1.3, rise: 0.42 }, // the light of the rest of the sky, from over against it: × its brightness, and how high it stands
  hue: 0.5, // how much of the moon's own hue it takes there
  sheen: 5, // the moon thrown back off what is wet or bright, seen toward it
  rim: 7, // the light along the edge of what the moon stands behind
  brightest: 7, // of the sky's brightness, the most a far face shows (a soft knee): a far land is lit by the night, and is not a lamp in it
  drift: { size: 460, wind: [9, 4] as const, least: 0.4 }, // the cloud's shadows going over it: metres across, metres a second, and what is left of the moon under one
  windowAir: 0.3, // the share of the far air a lit window is greyed by (the stone about it takes all of it): the glow of a far city's windows is what is seen of it (asked: "I liked the glow of the city")
  pane: [4.6, 5.2] as const, // metres from one window to the next, across and up
  starCover: 0.35, // a far body part faded (coming into its realm, a town handed off) covers the stars behind it in full from this much of its own alpha, the gap filled by the starless air (asked: "the stars shouldn't be seen through the backdrop")
  handoff: [100, 150] as const, // metres: a far town's walls nearer than these give way to the real town, which the world draws there
  mistAway: 420, // metres off at which two thirds of the low mist lies before what stands in it: a wreck on the reef shows, a city's feet do not
  near: 5, // metres from the eye at which a far body is cut away (its own depth begins there: shaders/farPlace.ts)
  shadow: { size: 2048, every: 0.004 }, // the moon's map over a realm's far land: its texels a side, and how far (radians) the moon goes before it is drawn again
} as const;
