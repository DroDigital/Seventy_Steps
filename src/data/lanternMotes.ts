/**
 * Round 80, atmosphere: specks hung in the lantern's light (render/lanternAir.ts): a few of dust and spores in the pool of it outdoors,
 * more, and falling, in a crypt's still air. They make the lantern's light a thing in the air and give the third-person view its parallax.
 * They thin out in a gale and are not born when the flame is out or guttering. Data only.
 */

import type { LanternOilId } from './lanternOils';

export const LANTERN_MOTES = {
  rate: { open: 5, roofed: 9 }, // specks a second
  reach: [0.8, 5.5] as readonly [number, number], // metres from the lantern
  lens: 2.4, // metres: none within this of the lens (2026-12-29: at 1 a speck was a square of fifteen pixels, and an oil's light has more of them)
  size: [0.02, 0.035] as readonly [number, number],
  life: [6, 10] as readonly [number, number],
  drift: [0.04, 0.15] as readonly [number, number], // m/s
  rise: -0.02, // gravity: they hang and lift a little in the open air...
  fall: 0.03, // ...and settle in a crypt's
  alpha: 0.8,
  color: [0.95, 0.9, 0.78] as readonly [number, number, number], // warm bone
  windOff: 1.6, // none are born when the wind (uWind) is past this
  dim: 0.35, // none when the lantern's light (its colour's red, 1.15 at its steadiest) is below this
};

/** What a special oil's light makes of them (2026-12-28; docs/LANTERN.md): so many times as many, of its own colour, `size` times as large, and what they fall by. */
export interface OilMotes {
  times: number;
  color: readonly [number, number, number];
  size?: number;
  falls?: number; // m/s² downward: under 0 they lift
}
export const OIL_MOTES: Readonly<Record<LanternOilId, OilMotes>> = {
  olibanum: { times: 2.6, color: [1, 0.79, 0.66], falls: -0.05 }, // they lift, as what it mends does
  petrol: { times: 0.6, color: [0.96, 0.94, 0.86] },
  sanctuary: { times: 2, color: [1, 0.9, 0.62], falls: 0.012 }, // an altar's dust
  river: { times: 0, color: [0, 0, 0] }, // nothing stirs in that light
  ghazi: { times: 6, color: [0.8, 0.8, 0.87], size: 1.3, falls: 0 }, // the powder hangs: it is what shows the unseen
  dothur: { times: 1.4, color: [1, 0.72, 0.5] },
};

/**
 * The powder of Ibn Ghazi on what it shows (render/baredDust.ts): the tale's "instant's flash of grey cloud" over the whole of a thing as the light finds it ("The Dunwich
 * Horror"), and then grains of it that sift down off the thing for as long as it stands bared. Of a body a man's size; a greater one has more, and larger.
 */
export const BARED_DUST = {
  seen: 45, // metres from the eye past which none is thrown
  cloud: { puffs: 16, size: [0.45, 0.8] as const, spreads: 1.9, life: [0.45, 1.1] as const, out: [0.25, 0.8] as const, alpha: 0.5, color: [0.6, 0.6, 0.65] as const },
  grains: { flash: 34, rate: 16, size: [0.018, 0.034] as const, life: [0.9, 2.2] as const, falls: 0.35, out: [0.05, 0.5] as const, color: [0.86, 0.85, 0.96] as const, dies: [0.42, 0.41, 0.48] as const },
  most: 3.5, // times as many of both, at the most, for the greatest of them
} as const;
