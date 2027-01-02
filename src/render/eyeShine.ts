/**
 * What an eye throws back of the investigator's lantern (docs/EYES.md): of the creatures' (creatureGlow.ts) and of the small lives'
 * (models/lifeShine.ts), by the lantern as it burns now. Render only.
 */

import { thrownBack } from '../data/eyeLights';
import { LANTERN } from '../data/tuning';
import { worldUniforms } from './worldMaterial';

interface Point { x: number; y: number; z: number }

/** The share of a whole lantern's light that an eye at (x, y, z) sends to `lens`: it looks along `ahead` (a unit way on the ground). */
export function lanternThrown(x: number, y: number, z: number, ahead: { x: number; z: number }, lens: Point): number {
  const { uLanternPos, uLanternColor } = worldUniforms;
  const [dx, dy, dz] = [lens.x - x, lens.y - y, lens.z - z];
  const [lx, ly, lz] = [uLanternPos.value.x - x, uLanternPos.value.y - y, uLanternPos.value.z - z];
  const away = Math.hypot(lx, ly, lz) || 1;
  const flame = Math.min(1.4, Math.max(uLanternColor.value.x, uLanternColor.value.y, uLanternColor.value.z) / (LANTERN.intensity * Math.max(...LANTERN.color)));
  const turned = (ahead.x * lx + ahead.z * lz) / (Math.hypot(lx, lz) || 1);
  const aside = Math.acos(Math.min(1, Math.max(-1, (lx * dx + ly * dy + lz * dz) / (away * (Math.hypot(dx, dy, dz) || 1)))));
  return flame * thrownBack(away, turned, aside);
}
