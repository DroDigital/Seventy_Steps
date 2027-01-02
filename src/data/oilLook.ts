/**
 * How a weapon oil looks on the steel, in the blow and as the cloth lays it on (2027-01-02, docs/AFFLICTION_LOOKS.md "The oils"): every number that render/bladeCoat.ts, what stands in render/oils and shaders/bladeOil.ts draw
 * them by. The steel stays steel; what lies on it is matter, each oil by its own: leeches' oil that creeps back toward the hand, milk of wolfsbane that dries to a crust, wax that burns in the wind of a blow, ice that
 * stands off it in needles, and sap in which the blade is seen again a moment late. Lengths are metres, times seconds. Render only; what the oils do is data/bladeOils.ts's to say. Data only.
 */

import type { BladeOilId } from './bladeOils';

type Rgb = readonly [number, number, number];
type Span = readonly [least: number, most: number];

/** What grows on the steel: how many to a blade of `per` metres, how long and how wide each, and how many more of them stand at the edges than on the flats. */
export interface OilGrowth {
  n: number;
  long: Span;
  wide: Span;
  edgy: number;
}

/** What hangs from it in threads, and falls. */
export interface OilHang {
  n: number; // as many at once from a fresh coat
  long: Span; // how far one comes down before it parts
  takes: Span; // seconds from its first swelling to its fall
  thick: readonly [neck: number, drop: number];
}

export interface OilLook {
  rgb: Rgb; // the matter itself, as it is thrown and hangs
  deep: Rgb; // and where it is thick or dried
  growth: OilGrowth;
  hang: OilHang;
  /** Grains of ice, vapour, motes: as many a second from the whole of a fresh one at rest, and how many times more in a blow. */
  breath: readonly [rest: number, blow: number];
  creep: number; // metres a second it goes along the steel: under 0 toward the hand, whichever way that points; over 0 to the low end
}

export const OIL_LOOK: Readonly<Record<BladeOilId, OilLook>> = {
  leech: { rgb: [0.37, 0.05, 0.024], deep: [0.16, 0.0225, 0.012], growth: { n: 9, long: [0.03, 0.055], wide: [0.0052, 0.0085], edgy: 1 }, hang: { n: 7, long: [0.05, 0.12], takes: [1.4, 3.2], thick: [0.0014, 0.0062] }, breath: [0, 0], creep: -0.03 },
  aconite: { rgb: [0.76, 0.73, 0.88], deep: [0.86, 0.845, 0.87], growth: { n: 90, long: [0.0045, 0.0095], wide: [0.0048, 0.012], edgy: 2 }, hang: { n: 3, long: [0.02, 0.045], takes: [1.1, 2.4], thick: [0.0012, 0.005] }, breath: [1.4, 3], creep: 0.006 },
  phosphorus: { rgb: [0.84, 0.93, 0.76], deep: [0.5, 0.47, 0.36], growth: { n: 30, long: [0.018, 0.05], wide: [0.004, 0.0085], edgy: 2.5 }, hang: { n: 3, long: [0.02, 0.05], takes: [1.2, 2.6], thick: [0.0022, 0.006] }, breath: [0, 0], creep: 0.004 },
  rime: { rgb: [0.76, 0.87, 0.95], deep: [0.45, 0.58, 0.69], growth: { n: 150, long: [0.016, 0.09], wide: [0.0022, 0.0056], edgy: 4 }, hang: { n: 5, long: [0.008, 0.018], takes: [0.5, 1.1], thick: [0.001, 0.0044] }, breath: [8, 1.9], creep: 0 },
  moontree: { rgb: [0.79, 0.72, 0.88], deep: [0.706, 0.537, 0.847], growth: { n: 10, long: [0.005, 0.008], wide: [0.0045, 0.0075], edgy: 1.5 }, hang: { n: 2, long: [0.03, 0.07], takes: [2.4, 4.2], thick: [0.001, 0.0055] }, breath: [2.2, 2], creep: 0.003 },
};
/** The length of a blade the numbers above are for: a razor wears fewer of each, and smaller. */
export const OIL_PER = 0.75;

export const COAT_FX = {
  thins: 0.55, // the share of itself it has as its minute runs out, before it dries...
  spent: 0.14, // ...and when the last of it goes
  cloth: [[15, 0], [19, 0.13], [23, 0.13], [29, 0.26], [37, 0.66], [46, 1]] as readonly (readonly [frame: number, along: number])[], // how far along the steel the cloth has come, by the frame of the move `coat` (tools/player/clips/coat.py)
  eases: { comes: 9, goes: 5 }, // the share of the way a second at which one that is cut short or wiped off comes and goes
  worn: 0.13, // of what is left on the cutting edge, what a blow that lands takes with it...
  wears: 7, // ...and how quickly that is seen, the share of the way a second
  behind: 0.55, // seconds from the one end of the blade to the other, as what grows on it follows the cloth
  sways: { most: 0.42, stiff: 190, slack: 13, parts: 1.9 }, // what hangs from it: how hard it is drawn back under its root, what slows it, and at how many times its own length it parts
} as const;

/** The fire that phosphorus takes in the wind of a blow. */
export const OIL_FIRE = {
  catches: 16, // the share of the way a second at which it comes up...
  dies: 2.4, // ...and goes down after
  tongues: 13, // flames along a blade of `OIL_PER`
  tall: [0.12, 0.3], // from the hand's end to the point
  laid: 0.55, // after the cloth has come off: seconds it burns of itself
  light: { rgb: [0.84, 1, 0.66] as Rgb, rest: 0.22, range: 3, fire: [1, 0.86, 0.56] as Rgb, blow: 1.5, far: 6.5 },
  rain: 0.55, // what of it is left in the rain
} as const;

/** The smoke of phosphorus and the cold about rime, which fall off the steel in a soft sheet (render/oils/smokeFall.ts). */
export const OIL_FALL = {
  life: 1.15, // seconds
  sinks: [0.1, 0.55], // metres a second as it comes off, and how much faster each second
  strays: 0.05, // metres a second, to either side
  fast: 1, // metres a second of the steel at which it is drawn out half as thick
  alpha: 0.78,
  smoke: [0.86, 0.89, 0.84] as Rgb,
  cold: [0.74, 0.84, 0.93] as Rgb,
  blow: 1.3, // how many times more comes off in the wind of a blow
} as const;

/** The blade seen again in the sap of the moon tree: how late each of the two is, how far it strays when nothing moves (radians about the grip), and how much of it is there. */
export const OIL_LATE = {
  lag: [0.075, 0.16],
  strays: [0.085, 0.15],
  there: [1, 0.72],
  rgb: [0.79, 0.73, 0.87] as Rgb,
} as const;

/** The track of a blow with each on the steel (render/swingTrails.ts): seconds it lasts, how thick it is laid, metres a second squared it falls (under 0 it rises). */
export const OIL_TRAIL: Readonly<Record<BladeOilId, { life: number; alpha: number; falls: number }>> = {
  leech: { life: 0.36, alpha: 0.95, falls: 3.2 },
  aconite: { life: 0.42, alpha: 1, falls: 0.9 },
  phosphorus: { life: 0.34, alpha: 1, falls: -2.2 },
  rime: { life: 0.55, alpha: 0.8, falls: 1.5 },
  moontree: { life: 0.42, alpha: 0.85, falls: 0 },
};

/** What a blow throws off the blade: as it cuts, a second; and as it lands. */
export const OIL_BLOW: Readonly<Record<BladeOilId, { flung: number; lands: number }>> = {
  leech: { flung: 34, lands: 15 },
  aconite: { flung: 30, lands: 14 },
  phosphorus: { flung: 26, lands: 14 },
  rime: { flung: 60, lands: 20 },
  moontree: { flung: 8, lands: 7 },
};
