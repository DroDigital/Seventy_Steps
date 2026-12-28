/**
 * The stone before a lit door is ground (2026-12-28; docs/SIDE_QUESTS.md): whoever knocks there steps up onto it, for the door is out of an arm's
 * reach from the street. It was drawn and walked through at every house of a town, and since 2026-12-27 solid at these, which kept him a step off
 * the wood. A step rises over the last hand's breadths before its edge, so a body walks up onto it in a stride and a boot is lifted to it.
 * Laid by each region's plan as it is made (regionPlan.ts), read by terrain.ts's `ground`. Pure: no Three.js.
 */

import { houseFrame, houseHalf, STEP, TREAD } from './houseAddons';
import type { Prop } from './props';

/** Metres before a stone's edge over which the ground rises to its top: from the land, and from the lower stone to the upper. */
const RISE = { land: 0.3, stone: 0.15 } as const;

interface Stoop { x: number; z: number; sin: number; cos: number; top: number; tread: number | null }

/** By squares of `CELL` metres: every square a step or its rise reaches into. Nearly every square of the world has none, and that is all that is asked of most feet. */
const CELL = 16;
const laid = new Map<number, Stoop[]>();
const cell = (v: number): number => Math.floor(v / CELL);
const key = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);

/** Lays the step before `house`'s door as ground. */
export function layStoop(house: Prop): void {
  const mid = houseFrame(house)(0, houseHalf(house)[1] + STEP.z);
  const s: Stoop = { ...mid, sin: Math.sin(house.yaw), cos: Math.cos(house.yaw), top: house.y + STEP.h, tread: house.tread ? house.y + TREAD.h : null };
  const reach = Math.hypot(STEP.w / 2, STEP.d / 2) + TREAD.out + RISE.land;
  for (let cx = cell(s.x - reach); cx <= cell(s.x + reach); cx++) {
    for (let cz = cell(s.z - reach); cz <= cell(s.z + reach); cz++) {
      const k = key(cx, cz);
      const there = laid.get(k);
      if (there) there.push(s);
      else laid.set(k, [s]);
    }
  }
}

/** The ground `off` metres outside a stone whose top is at `top`, where it is at `from` without it: risen to the stone over the last `rise` metres. */
function upTo(top: number, from: number, off: number, rise: number): number {
  if (off >= rise) return from;
  const k = 1 - Math.max(0, off) / rise;
  return Math.max(from, from + (top - from) * k * k * (3 - 2 * k));
}

/** The height of the ground at (x, z), where the land is at `land`: the stones', before a lit door. */
export function overStoops(x: number, z: number, land: number): number {
  const near = laid.get(key(cell(x), cell(z)));
  if (!near) return land;
  let y = land;
  for (const s of near) {
    const [dx, dz] = [x - s.x, z - s.z];
    const [along, out] = [Math.abs(dx * s.cos - dz * s.sin) - STEP.w / 2, Math.abs(dx * s.sin + dz * s.cos) - STEP.d / 2]; // (within the stone both are under nought)
    const off = Math.hypot(Math.max(0, along), Math.max(0, out));
    if (s.tread !== null) y = upTo(s.tread, y, off - TREAD.out, RISE.land);
    y = upTo(s.top, y, off, s.tread === null ? RISE.land : RISE.stone);
  }
  return y;
}
