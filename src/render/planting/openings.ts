/**
 * Where a planted realm's growth keeps low for what else grows there and has to be seen: the lamp-flowers' beds and what shines at the feet of the trees (render/wonders/beds.ts says where they stand).
 */

import { GROWTHS, LAMP_FLOWERS } from '../../data/wonders';
import type { Opening } from '../../world/plantSheet';
import { spotsOf } from '../wonders/beds';
import { growthSalt } from '../wonders/glowGrowths';
import { FLOWER_SALT } from '../wonders/lampFlowers';

export function wondersIn(cx: number, cz: number): Opening[] {
  if (__DEMO__) return []; // (none of these grow in its realms)
  const out: Opening[] = spotsOf(LAMP_FLOWERS.bed, cx, cz, FLOWER_SALT).map((s) => ({ x: s.x, z: s.z, r: 0.7, tall: 0.24 * s.size + 0.1, past: 0.3 }));
  for (const kind of Object.keys(GROWTHS) as (keyof typeof GROWTHS)[]) for (const s of spotsOf(GROWTHS[kind], cx, cz, growthSalt(kind))) out.push({ x: s.x, z: s.z, r: 0.5 * s.size, tall: 0.12 * s.size, past: 0.35 });
  return out;
}
