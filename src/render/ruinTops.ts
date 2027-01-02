/**
 * How high a dungeon's walls stand (2026-12-22, found with "floating prop residue in the middle of the air"). A roofless kit's walls are
 * broken: drawn in sections, each fallen by its own measure, up to three metres short of the wall they were (ruinWall.ts). What the rooms'
 * builders laid on them was laid on whole walls: carved bands ran on through the air over the gaps, and towers and dead trees stood on tops
 * that were no longer there. Asked here: `wallTop`, where a foot on a wall comes to stand, and `ruinsOf`, the broken walls and their
 * sections (ruinWay.ts ends at them what is laid on a wall's face). Render only.
 */

import { dungeonParts, type BoxPart, type Part } from '../world/dungeonParts';
import type { DungeonLayout } from '../world/dungeonKit';
import { drawn, shiedFrom } from '../world/wallJoins';
import type { RoomCtx } from './roomOwn';
import { ruinSections } from './ruinWall';

/** A wall as it is drawn: which way it runs, and its sections: from `s0` to `s1` along it (x or z), and the height of its top there (a whole wall has one). */
export interface Standing { part: BoxPart; broken: boolean; alongX: boolean; sections: readonly { s0: number; s1: number; top: number }[] }

const WALLS = new WeakMap<DungeonLayout, readonly Standing[]>();

/** The walls of a dungeon (`parts`: its parts, where the caller has them). */
function wallsOf(d: DungeonLayout, parts?: readonly Part[]): readonly Standing[] {
  let all = WALLS.get(d);
  if (!all) {
    all = shiedFrom(drawn(parts ?? dungeonParts(d).parts)).flatMap(({ part: p }) => {
      if (p.shape !== 'box' || p.look !== 'wall') return [];
      const alongX = p.max.x - p.min.x >= p.max.z - p.min.z;
      const [from, to] = alongX ? [p.min.x, p.max.x] : [p.min.z, p.max.z];
      const broken = p.finish === 'ruin';
      return [{ part: p, broken, alongX, sections: broken ? ruinSections(p.min, p.max).map((s) => ({ s0: from + s.start, s1: from + s.start + s.width, top: p.min.y + s.height })) : [{ s0: from, s1: to, top: p.max.y }] }];
    });
    WALLS.set(d, all);
  }
  return all;
}

const BROKEN = new WeakMap<DungeonLayout, readonly Standing[]>();
/** The broken walls of a dungeon. */
export function ruinsOf(d: DungeonLayout, parts?: readonly Part[]): readonly Standing[] {
  let some = BROKEN.get(d);
  if (!some) BROKEN.set(d, (some = wallsOf(d, parts).filter((w) => w.broken)));
  return some;
}

/** Where a foot `r` metres about (x, z) comes to stand on the dungeon's walls: the lowest top of the sections under it, of the wall it is on (where two meet at a corner, the higher); null where there is no wall. */
export function wallTop(d: DungeonLayout, x: number, z: number, r: number): number | null {
  let [top, least] = [null as number | null, Infinity];
  for (const { part: p, alongX, sections } of wallsOf(d)) {
    const off = Math.max(p.min.x - x, x - p.max.x, p.min.z - z, z - p.max.z, 0); // how far off the wall the foot's middle is
    if (off > r) continue;
    const s = alongX ? x : z;
    const under = sections.filter((q) => q.s1 > s - r && q.s0 < s + r);
    if (!under.length) continue;
    const low = Math.min(...under.map((q) => q.top));
    if (off < least - 0.05 || (off < least + 0.05 && (top === null || low > top))) [top, least] = [low, Math.min(off, least)];
  }
  return top;
}

/** Whether the walls within `r` of (x, z) stand all at one height there: no step in the top under it, and nothing beside it that rises out of it. */
function levelTop(d: DungeonLayout, x: number, z: number, r: number): boolean {
  let [low, high] = [Infinity, -Infinity];
  for (const { part: p, alongX, sections } of wallsOf(d)) {
    if (Math.max(p.min.x - x, x - p.max.x, p.min.z - z, z - p.max.z) > r) continue;
    const s = alongX ? x : z;
    for (const q of sections) {
      if (q.s1 <= s - r || q.s0 >= s + r) continue;
      low = Math.min(low, q.top);
      high = Math.max(high, q.top);
    }
  }
  return high > -Infinity && high - low < 0.02;
}

/** The spot nearest (u, v) on a room's wall that is level `r` about and `free`, no more than `far` along it ('l' and 'r' walls run along v, the others along u): null where there is none. Where a beast sits down on a broken wall (2027-01-01: one sat half inside the next block, which stood higher). */
export function levelSpot(x: Pick<RoomCtx, 'd' | 'at'>, side: string, u: number, v: number, r: number, free: (u: number, v: number) => boolean, far = 2): { u: number; v: number } | null {
  const alongV = side === 'l' || side === 'r';
  for (let off = 0; off <= far; off += 0.1) {
    for (const by of off ? [off, -off] : [0]) {
      const spot = alongV ? { u, v: v + by } : { u: u + by, v };
      const p = x.at(spot.u, spot.v);
      if (levelTop(x.d, p.x, p.z, r) && free(spot.u, spot.v)) return spot;
    }
  }
  return null;
}

/** What stands on a whole wall's top has its foot this high over the room's floor: four centimetres into the wall (6 m), so nothing lies in its top face's plane and no line of sky shows under it (2026-12-22: it was 6.1, and every tower, block and cat of the skylines stood ten centimetres over its wall). */
export const TOP = 5.96;

/** Where a foot on the wall at a spot of a room's axes goes, metres over its floor: four centimetres into the wall as it stands there (`r`: how far about the spot the foot reaches). */
export function wallFoot(x: Pick<RoomCtx, 'd' | 'floor' | 'at'>, u: number, v: number, r = 0.4): number {
  const p = x.at(u, v);
  const top = wallTop(x.d, p.x, p.z, r);
  return top === null ? TOP : top - x.floor - 0.04;
}
