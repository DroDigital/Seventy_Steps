/** What rises out of the lantern (2026-12-28; render/lanternSmoke.ts, docs/LANTERN.md "The flame"). Metres, seconds; particles a second. When, and how much of it, its fire says (render/lanternFire.ts). */
import type { LanternOilId } from './lanternOils';
import type { Vec3 } from './tuning';

type Span = readonly [number, number];

export const LANTERN_SMOKE = {
  seen: 26, // metres from the eye it is drawn to
  vent: 0.172, // over the wick: the hood's openings
  mouth: 0.03, // how wide those are
  rate: 9, // puffs a second of a flame that smokes wholly...
  wisp: 13, // ...and of a wick just put out
  life: [1.3, 2.3] as Span,
  size: 0.022,
  drag: 0.9,
  carried: 0.35, // the share of the lantern's own pace it leaves with
  wind: [0.12, 1.1] as const, // m/s it goes with the air: on a calm night, and for each part of the wind over that
  jolted: 3.2, // sparks a second a plain flame throws when it is shaken as hard as it can be
  spark: { up: [0.5, 1.3] as Span, out: [0.03, 0.3] as Span, life: [0.35, 0.9] as Span, size: 0.011, falls: -0.5 },
  steam: { rate: 5, up: [0.25, 0.5] as Span, life: [0.5, 1] as Span, spreads: 6, color: [0.66, 0.69, 0.75] as Vec3, alpha: 0.2, above: 0.02, wide: 0.07 },
};

export interface OilSmoke {
  color: Vec3;
  alpha: number;
  rises: Span; // m/s it leaves at
  sinks: number; // m/s² downward it is drawn with: under 0 it goes on rising
  spreads: number; // how many times as wide it goes out as it came
  spark: Vec3; // its sparks, hot...
  cools: Vec3; // ...and as they go out
}
const EMBER = { spark: [1, 0.78, 0.36] as Vec3, cools: [0.55, 0.09, 0.03] as Vec3 };
export const OIL_SMOKES: Readonly<Record<LanternOilId | 'plain', OilSmoke>> = {
  plain: { color: [0.42, 0.41, 0.42], alpha: 0.34, rises: [0.3, 0.5], sinks: -0.12, spreads: 8, ...EMBER },
  olibanum: { color: [0.86, 0.8, 0.77], alpha: 0.3, rises: [0.16, 0.3], sinks: -0.05, spreads: 11, ...EMBER }, // incense: pale, slow, and it hangs
  petrol: { color: [0.13, 0.12, 0.12], alpha: 0.42, rises: [0.45, 0.8], sinks: -0.2, spreads: 9, spark: [1, 0.93, 0.7], cools: [0.7, 0.2, 0.04] }, // black, and quick
  sanctuary: { color: [0.8, 0.77, 0.7], alpha: 0.22, rises: [0.25, 0.4], sinks: -0.1, spreads: 8, ...EMBER },
  river: { color: [0.3, 0.36, 0.32], alpha: 0.34, rises: [0.04, 0.12], sinks: 0.3, spreads: 10, ...EMBER }, // no flame of any health: its smoke runs down off the hood
  ghazi: { color: [0.6, 0.6, 0.66], alpha: 0.32, rises: [0.2, 0.4], sinks: -0.04, spreads: 10, spark: [0.93, 0.92, 1], cools: [0.4, 0.4, 0.5] }, // the powder's grey cloud
  dothur: { color: [0.36, 0.27, 0.25], alpha: 0.34, rises: [0.25, 0.45], sinks: -0.1, spreads: 10, ...EMBER },
};

/** What the light of expedition petrol does to the skin it falls on (render/searFx.ts), each time it bites (data/lanternOils.ts `sear`: twice a second). */
export const SEARED = {
  seen: 40, // metres from the eye past which none is drawn
  // How many places of a man catch at a bite, and at the most on the greatest; metres tall (`most` times that on a great one); the seconds within which a bite's come up one after another, and what each takes
  // to rise, stands and dies in: together they outlast the half second to the next bite, so a foe that stays in the light is never quite out (at first they were one, a hand high and gone at once: a red dot).
  tongues: { each: [2, 8] as const, tall: [0.2, 0.36] as const, most: 2.4, within: 0.38, rises: 0.08, stands: 0.16, dies: 0.2, gone: 0.06, gain: [0.75, 1.3] as const },
  // What burns at each: a ragged patch that lies on the skin, and a lick that climbs out of it a little to one side (shares of its height; one flame alone stood there like a candle's).
  patch: { high: 0.72, wide: 1.55, sunk: 0.22 },
  lick: { high: 1.1, wide: 1.3, aside: 0.3, sunk: 0.12, later: 0.05 },
  sparks: { each: 2, up: [0.5, 1.5] as const, out: [0.2, 0.8] as const, life: [0.25, 0.6] as const, size: 0.016, falls: 2.6, color: [1, 0.86, 0.55] as const, cools: [0.75, 0.2, 0.05] as const },
  smoke: { alpha: 0.3, size: [0.07, 0.12] as const, spreads: 3.4, life: [0.7, 1.4] as const, up: [0.35, 0.7] as const, color: [0.13, 0.12, 0.12] as const },
} as const;
