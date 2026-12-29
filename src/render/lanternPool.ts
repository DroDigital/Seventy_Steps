/**
 * The light the investigator's lantern lays on the place he stands in (2026-12-28; docs/LANTERN.md "The light"), by the oil that burns in it: its colour by the flame and at the rim
 * of its pool, how far it goes, how deep and how soft the shadows are that it throws, and what it shows. The world's shader lays it (shaders/lanternPool.ts,
 * shaders/lanternCast.ts, shaders/world.ts), and what stands in it is shown in its own colours (shaders/post.ts). Pure.
 */
import { LANTERN_LIGHTS, LANTERN_POOL, type OilLight } from '../data/lanternLook';
import { LANTERN_OILS, type LanternOilId } from '../data/lanternOils';
import { LANTERN } from '../data/tuning';
import { drawnIn } from '../systems/lanternLight';
import { luma, mixRgb, scaleRgb, type Rgb } from './palette';

/** A lantern's light: by the flame, and what that is multiplied by at the rim of its pool (another colour, as bright). */
export interface PoolLight {
  near: Rgb;
  far: Rgb;
  range: number; // metres from it to where the last of it is gone
  casts: number; // how deep a shadow it throws, of what a flame's is
  soft: number; // and how soft
  frieze: number; // 0..1: how much of Dothur's procession it shows
  special: number; // 0..1: whether an oil burns in it, whose light holds farther under a roof (render/dungeonLantern.ts)
}

/** Eases one light towards another. */
export function easeLight(from: PoolLight, to: PoolLight, by: number): PoolLight {
  if (by >= 1) return to;
  const between = (a: number, b: number): number => a + (b - a) * by;
  return {
    near: mixRgb(from.near, to.near, by),
    far: mixRgb(from.far, to.far, by),
    range: between(from.range, to.range),
    casts: between(from.casts, to.casts),
    soft: between(from.soft, to.soft),
    frieze: between(from.frieze, to.frieze),
    special: between(from.special, to.special),
  };
}

/** How bright a light is laid by the lantern, whatever its oil: as plain oil's is to the eye, times what the oil itself gives (`gain`). A special oil's goes a little past how far it works, `reach`. */
const BRIGHT = luma(LANTERN.color as Rgb);
export function oilLight(o: OilLight, reach?: number): PoolLight {
  const lift = luma(o.near) / luma(o.far);
  return {
    near: scaleRgb(o.near, (BRIGHT / luma(o.near)) * o.gain),
    far: [(o.far[0] / o.near[0]) * lift, (o.far[1] / o.near[1]) * lift, (o.far[2] / o.near[2]) * lift],
    range: reach === undefined ? LANTERN.range : reach * LANTERN_POOL.past,
    casts: o.casts ?? 1,
    soft: o.soft ?? 1,
    frieze: o.frieze ? 1 : 0,
    special: reach === undefined ? 0 : 1,
  };
}
const LAID = Object.fromEntries(Object.entries(LANTERN_LIGHTS).map(([id, o]) => [id, oilLight(o, id === 'plain' ? undefined : LANTERN_OILS[id as LanternOilId].reach)])) as Record<LanternOilId | 'plain', PoolLight>;
/** The light an oil lays, with that share of it left; none: what the lantern burns when nothing was poured in it. As it fails its light draws in, and what it does there with it. */
export function lightOf(oil: LanternOilId | null, left = 1): PoolLight {
  if (oil === null) return LAID.plain;
  const share = drawnIn(LANTERN_OILS[oil].seconds * left);
  return share < 1 ? { ...LAID[oil], range: LAID[oil].range * share } : LAID[oil];
}
export const PLAIN_POOL = LAID.plain;
/** The light the investigator's lantern lays now, eased from oil to oil (render/lantern.ts says it). */
export const POOL: PoolLight = { ...PLAIN_POOL };
