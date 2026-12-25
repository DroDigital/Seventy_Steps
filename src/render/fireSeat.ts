/**
 * What burns at a light, and where (2026-12-22): a fire is a hearth, several flames on a bed of coals; a torch one tongue on its brand's head, with an ember under it;
 * a lamp a wick; and a spot may say otherwise (`burns`: a bowl of coals lit as a torch is, a candle in a dungeon whose lights are its fires and torches) or
 * name each of its wicks. The flames' foot rests where the spot's `seat` says, or its kind's `base` under the light. One place for it, read
 * by what draws the flames (worldLights.ts) and by the audit that looks for something under each of them (tests/fireSeats.test.ts). Pure.
 */

import { LIGHTS } from '../data/tuning';
import type { FlameForm } from './flames';
import type { LightSpot } from './worldLights';

export type Burns = 'hearth' | 'torch' | 'wick';
const OF_KIND: Partial<Record<LightSpot['kind'], Burns>> = { fire: 'hearth', torch: 'torch', lamp: 'wick' };
const FIRES = { hearth: LIGHTS.flames.fire, torch: LIGHTS.flames.torch, wick: LIGHTS.flames.lamp } as const;
const LEAST = 0.45; // a hearth smaller than this has no coals: a candelabrum's flames, a lamp's
const TALLEST = 1.2; // the middle flame, of its kind's height

/** What burns at a spot; undefined for a window, a sign, or a light with no flame of its own (`flame` 0). */
export const burnsAt = (s: LightSpot): Burns | undefined => (s.flame === 0 ? undefined : (s.burns ?? OF_KIND[s.kind]));

/** The height a spot's flames stand on. */
export const footOf = (s: LightSpot): number => s.y + (s.seat ?? (LIGHTS.flames[s.kind]?.base ?? 0) * (s.flame ?? 1));

/** The middle of what burns there, where its glow hangs (the light itself may stand higher, over a parapet that would hide it from the ground). */
export function heartOf(s: LightSpot): { x: number; y: number; z: number } {
  const burns = burnsAt(s);
  if (!burns || (s.seat === undefined && !s.wicks)) return { x: s.x, y: s.y, z: s.z };
  const foot = s.wicks ? s.wicks.reduce((sum, w) => sum + w[1], 0) / s.wicks.length : footOf(s); // (among its flames: a gasolier's light is cast from under them, and its glow hung there, 2026-12-23)
  const up = 0.42 * FIRES[burns].height * (s.flame ?? 1);
  if (!s.leans || !s.wicks) return { x: s.x, y: foot + up, z: s.z };
  const mean = (k: 0 | 2): number => s.wicks!.reduce((sum, w) => sum + w[k], 0) / s.wicks!.length;
  return { x: mean(0) + up * s.leans[0], y: foot + up * s.leans[1], z: mean(2) + up * s.leans[2] }; // (out before a daemon's mouth: its glow hung over its brow)
}

/** How wide a heap of coals lies under it (metres from its middle; 0: none) and how high it is heaped (a share of that). A light with no flame but a bed is coals alone: a censer's. */
export function bedOf(s: LightSpot, size = s.flame || 1): { reach: number; heap: number } {
  const burns = s.flame === 0 && s.bed ? 'hearth' : burnsAt(s);
  if (!burns || burns === 'wick' || s.wicks || (burns === 'hearth' && s.bed === undefined && (s.flame ?? 1) < LEAST)) return { reach: 0, heap: 0 };
  return { reach: FIRES[burns].bed * size * (s.bed ?? 1), heap: FIRES[burns].heap };
}

/** Calls `put` with each flame of a spot burning `size` times its kind's: its foot's middle, its height, which fire it is, a number of its own (0..1), and how tall it stands when nothing moves it (`size` wavers). False from `put` ends it. */
export function layFlames(s: LightSpot, size: number, seed: number, put: (x: number, y: number, z: number, height: number, form: FlameForm, own: number, full: number) => boolean): boolean {
  const burns = burnsAt(s);
  if (!burns) return true;
  const f = FIRES[burns];
  const whole = s.flame ?? 1;
  if (s.wicks) {
    return s.wicks.every(([x, y, z, k = 1], i) => {
      const tall = k * f.height * TALLEST * (0.85 + 0.3 * ((seed * 5 + i * 0.61) % 1));
      return put(x, y, z, tall * size, burns === 'wick' ? 'wick' : 'torch', (seed + i * 0.37) % 1, tall * whole);
    });
  }
  const foot = footOf(s);
  for (let i = 0; i < f.count; i++) { // a tall plume in the middle draws the shorter flames about it inward
    const a = (seed + i / Math.max(1, f.count - 1)) * Math.PI * 2;
    const out = i === 0 ? 0 : f.spread * size * (s.bed ?? 1);
    const high = i === 0 ? TALLEST : 0.59 + 0.43 * ((seed * 7 + i * 0.37) % 1);
    if (!put(s.x + Math.cos(a) * out, foot, s.z + Math.sin(a) * out, f.height * size * high, i && burns === 'hearth' ? 'torch' : burns, (seed * 3 + i * 0.27) % 1, f.height * whole * high)) return false;
  }
  return true;
}
