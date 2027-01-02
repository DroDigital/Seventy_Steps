/**
 * Floors over floors (2026-12-31, docs/CHAMBERS.md §3): what can be stood on at a place of a laid dungeon of chambers, what is over it, and which chamber holds a point.
 *
 * - `floorsAt(layout, x, z)`: every height feet can stand at there: floors, decks, a stair's slope, a sunk floor's bed, the sill of a way's passage, a lift's car where it is now.
 *   `floorsIn` is the same in one chamber. What lies buried in a solid deck or under the closed foot of a stair is not among them.
 * - `floorAt(layout, x, z, y)`: the highest of them not above `y` and a step; where all are above, the lowest, as a body in the ground is lifted out of it.
 * - `ceilingAt(layout, x, z, y)`: the underside of the first thing over the point.
 * - `roomAt(layout, x, z, y)`: the chamber whose volume holds it. In a way's passage, the nearer of the two.
 *
 * **A stair that winds over itself** is one surface with many heights at a place. Of its plan only the ring is kept; at a place the angle from its foot is taken, in the direction
 * it climbs, and every whole turn more that still lies within its sweep gives one more height, a turn's rise over the last. So five storeys of a tower's stair cost one angle.
 *
 * **Joints.** The plan of a passage and the plans of its two chambers share their lines exactly, and a point can fall on a line: a passage is therefore a centimetre larger here
 * than it is drawn. A lift's car is a hand's breadth larger, so that no foot is lost between it and a sill.
 *
 * Asked thousands of times a frame: a square of the plan (`Chambers.cells`) names the few chambers and ways that touch it. The arrays returned are used again by the next
 * call: read them and let them go. Pure: no Three.js.
 */

import type { HeightFn } from '../heightfield';
import { CHAMBER } from '../../data/chambers';
import type { DungeonLayout, RoomLayout } from '../dungeonKit';
import { inBox, inside, insideRegion, toFrame } from './outline';
import type { ChamberLayout, Chambers, Surface, WayLayout } from './types';

const TURN = 2 * Math.PI;

/** What stands at a height: `foot` is how far down it is solid (its own height where it is only a slab), `under` the height of its underside. */
export interface Stand {
  y: number;
  foot: number;
  under: number;
  of: Surface | null; // whose height it is; null, a lift's car or a passage's sill
}

const stands: Stand[] = [];
let count = 0;
function stand(y: number, foot: number, under: number, of: Surface | null = null): void {
  const s = stands[count];
  if (s) {
    s.y = y;
    s.foot = foot;
    s.under = under;
    s.of = of;
  } else stands.push({ y, foot, under, of });
  count++;
}

const inRegions = (s: Surface, x: number, z: number): boolean => {
  for (const r of s.region) if (insideRegion(r, x, z)) return true;
  return false;
};

/** Every height of a surface over a place, each with how far down it is solid. */
function standsOf(s: Surface, x: number, z: number): void {
  if (!inBox(s.box, x, z)) return;
  if (s.spiral) {
    const { spiral: p } = s;
    const [dx, dz] = [x - p.x, z - p.z];
    const r = Math.hypot(dx, dz);
    if (r < p.r0 || r > p.r1) return;
    const by = Math.sign(p.sweep);
    const whole = Math.abs(p.sweep);
    let t = ((Math.atan2(dx, -dz) - p.from) * by) % TURN;
    if (t < 0) t += TURN;
    if (t > TURN - 1e-6) t -= TURN; // (its very foot, seen from the other side)
    for (; t <= whole + 1e-6; t += TURN) {
      const y = s.y0 + ((s.y1 - s.y0) * Math.max(0, t)) / whole;
      const full = s.solid !== undefined && t <= (s.closed ?? Infinity);
      stand(y, full ? s.solid! : y, full ? s.solid! : y - s.thick, s);
    }
    return;
  }
  if (!inRegions(s, x, z)) return;
  if (s.climb) {
    const { climb: c } = s;
    const t = Math.min(c.long, Math.max(0, (x - c.x) * c.dx + (z - c.z) * c.dz));
    const y = s.y0 + ((s.y1 - s.y0) * t) / c.long;
    const full = s.solid !== undefined && t <= (s.closed ?? Infinity);
    stand(y, full ? s.solid! : y, full ? s.solid! : y - s.thick, s);
    return;
  }
  stand(s.y0, s.solid ?? s.y0, s.solid ?? s.y0 - s.thick, s);
}

/** All that can be stood on in a chamber over a place of its plan, into `stands`; what is buried is left there, its height NaN. */
function gather(c: ChamberLayout, x: number, z: number, cars = true): void {
  const from = count;
  for (const s of c.surfaces) standsOf(s, x, z);
  if (cars) for (const l of c.lifts) {
    if (!inBox(l.box, x, z) || !l.reach.some((r) => insideRegion(r, x, z))) continue;
    const y = c.cars.get(l.id) ?? l.stops[0]!;
    stand(y, y, y - 0.2);
  }
  for (let i = from; i < count; i++) {
    const s = stands[i]!;
    if (s.foot >= s.y) continue;
    for (let j = from; j < count; j++) if (j !== i && stands[j]!.y >= s.foot - 0.01 && stands[j]!.y < s.y - 1e-6) stands[j]!.y = NaN;
  }
}

const found: number[] = [];
const collect = (): readonly number[] => {
  found.length = 0;
  for (let i = 0; i < count; i++) if (!Number.isNaN(stands[i]!.y)) found.push(stands[i]!.y);
  return found;
};

/** Whether a lift's car stands at a height over a place, or within a hand's breadth of it, when it is at one of its stops: there is a floor there whenever its gate is open. */
export const liftStops = (c: ChamberLayout, x: number, z: number, y: number): boolean =>
  c.lifts.some((l) => l.reach.some((r) => insideRegion(r, x, z)) && l.stops.some((s) => Math.abs(s - y) <= CHAMBER.step));

/** Every height feet can stand at in one chamber (its ways' passages are not in it). Used again at the next call. */
export function floorsIn(c: ChamberLayout, x: number, z: number): readonly number[] {
  count = 0;
  if (inBox(c.box, x, z) && inside(c.outline, x, z)) gather(c, x, z);
  return collect();
}

/** The same as they stand, without the lifts' cars, whose places change: what the walking grid and the checks are made from. What is buried has the height NaN. Used again at the next call. */
export function standsIn(c: ChamberLayout, x: number, z: number, each: (s: Readonly<Stand>) => void): void {
  count = 0;
  if (inBox(c.box, x, z) && inside(c.outline, x, z)) gather(c, x, z, false);
  for (let i = 0; i < count; i++) each(stands[i]!);
}

const NONE: readonly number[] = [];

function cellOf(q: Chambers, x: number, z: number): number {
  const { cells: k } = q;
  const [i, j] = [Math.floor((x - k.x0) / k.size), Math.floor((z - k.z0) / k.size)];
  return i < 0 || j < 0 || i >= k.nx || j >= k.nz ? -1 : i * k.nz + j;
}

const chambersOf = (d: DungeonLayout): Chambers => d.chambers!;

/** Whether a place of the plan is in a way's passage (or a hatch's well), a centimetre about it included. */
export const inThroat = (w: WayLayout, x: number, z: number): boolean => inBox(w.box, x, z) && inside(w.reach, x, z);

/** Every height feet can stand at, at a place of the plan. Used again at the next call. */
export function floorsAt(d: DungeonLayout, x: number, z: number): readonly number[] {
  const q = chambersOf(d);
  const k = cellOf(q, x, z);
  if (k < 0) return NONE;
  count = 0;
  for (const i of q.cells.rooms[k]!) {
    const c = q.list[i]!;
    if (inBox(c.box, x, z) && inside(c.outline, x, z)) gather(c, x, z);
  }
  for (const i of q.cells.ways[k]!) {
    const w = q.ways[i]!;
    if (w.walked && w.kind !== 'hatch' && inThroat(w, x, z)) stand(w.sill, w.sill, w.sill);
  }
  return collect();
}

/** The highest of some heights not above `y` and a step; the lowest where all of them are; NaN where there are none. */
export function highest(floors: readonly number[], y: number): number {
  let [best, least] = [-Infinity, Infinity];
  for (const f of floors) {
    if (f <= y + CHAMBER.step && f > best) best = f;
    if (f < least) least = f;
  }
  return best > -Infinity ? best : least < Infinity ? least : NaN;
}

/** The floor under feet at `y`; null where there is none at that place of the plan. */
export function floorAt(d: DungeonLayout, x: number, z: number, y: number): number | null {
  const f = highest(floorsAt(d, x, z), y);
  return Number.isNaN(f) ? null : f;
}

/** The world's height of a chamber's roof over a place: Infinity under the sky. */
export function roofAt(c: ChamberLayout, x: number, z: number): number {
  const [u, v] = toFrame(c.frame, x, z);
  return c.floor + c.roof(u, v);
}

/** The underside of the first thing over a point that is in a chamber or in a way; Infinity under the sky, and where the point is in neither. */
export function ceilingAt(d: DungeonLayout, x: number, z: number, y: number): number {
  const q = chambersOf(d);
  const k = cellOf(q, x, z);
  if (k < 0) return Infinity;
  for (const i of q.cells.rooms[k]!) {
    const c = q.list[i]!;
    if (!inBox(c.box, x, z) || y < c.low - CHAMBER.step || y > c.top + CHAMBER.over || !inside(c.outline, x, z)) continue;
    const roof = roofAt(c, x, z);
    if (y > roof + CHAMBER.over) continue;
    let over = roof;
    count = 0;
    gather(c, x, z);
    for (let s = 0; s < count; s++) {
      const { y: top, under } = stands[s]!;
      if (!Number.isNaN(top) && under > y && under < over) over = under;
    }
    for (const m of c.masses) if (m.y0 > y && m.y0 < over && inside(m.outline, x, z)) over = m.y0;
    if (over === roof) for (const h of c.hatches) if (h.up && inside(h.hole, x, z)) return ceilingAt(d, x, z, q.ways[h.way]!.sill + 0.01); // through its roof, into the chamber over it
    return over;
  }
  for (const i of q.cells.ways[k]!) {
    const w = q.ways[i]!;
    if (w.kind !== 'hatch' && y >= w.sill - CHAMBER.step && y <= w.sill + w.high && inThroat(w, x, z)) return w.sill + w.high;
  }
  return Infinity;
}

/** The chamber that holds a point: from a step under its lowest floor to its roof and the solid over it. Without a height, the one whose floor lies nearest the entrance's. */
export function roomAt(d: DungeonLayout, x: number, z: number, y?: number): RoomLayout | undefined {
  const q = chambersOf(d);
  const k = cellOf(q, x, z);
  if (k < 0) return undefined;
  let best: { room: number; off: number } | null = null;
  const offer = (room: number, off: number): void => {
    if (!best || off < best.off) best = { room, off };
  };
  for (const i of q.cells.rooms[k]!) {
    const c = q.list[i]!;
    if (!inBox(c.box, x, z) || !inside(c.outline, x, z)) continue;
    if (y === undefined) offer(i, Math.abs(c.floor - d.base));
    else {
      const roof = c.open ? c.top + 40 : roofAt(c, x, z); // (one who falls into a court, and what flies over it, is in it)
      if (y >= c.low - CHAMBER.step && y <= roof + CHAMBER.over) offer(i, Math.max(0, c.low - y, y - roof));
    }
  }
  if (best) return d.rooms[(best as { room: number }).room];
  for (const i of q.cells.ways[k]!) {
    const w = q.ways[i]!;
    if (!inThroat(w, x, z)) continue;
    if (y !== undefined && (y < w.sill - CHAMBER.step - (w.kind === 'hatch' ? w.long : 0) || y > w.sill + w.high + CHAMBER.over)) continue;
    const off = y === undefined ? Math.abs(w.sill - d.base) : Math.max(0, w.sill - y, y - w.sill - w.high);
    const past = w.kind === 'hatch' ? y !== undefined && y < w.sill - w.long / 2 : (x - w.x) * w.out.x + (z - w.z) * w.out.z > 0;
    offer((past && w.b ? w.b : w.a).index, off);
  }
  return best ? d.rooms[(best as { room: number }).room] : undefined;
}

/**
 * Whether a dungeon's chambers stand through the land at a place, the land lying at `land` there: its mesh has a hole then. It is whole over a chamber whose roof lies under it, and
 * under one whose floor is more than a man's height over it.
 */
export function standsThrough(d: DungeonLayout, x: number, z: number, land: number): boolean {
  const q = chambersOf(d);
  const k = cellOf(q, x, z);
  if (k < 0) return false;
  for (const i of q.cells.rooms[k]!) {
    const c = q.list[i]!;
    if (c.low > land + CHAMBER.way.leastHigh || c.top < land || !inBox(c.box, x, z) || !inside(c.outline, x, z)) continue;
    count = 0;
    gather(c, x, z);
    let low = Infinity;
    for (const f of collect()) low = Math.min(low, f);
    if (low > land + CHAMBER.way.leastHigh) continue;
    if (c.open || roofAt(c, x, z) > land) return true;
  }
  for (const i of q.cells.ways[k]!) {
    const w = q.ways[i]!;
    if (w.walked && w.sill <= land + CHAMBER.way.leastHigh && w.sill + w.high > land && inThroat(w, x, z)) return true;
  }
  return false;
}

/** What terrain.ts asks of a dungeon with floors over floors (world/storeys.ts `Storeys`, which this fills): the layout's answers, and the land's height for where it is cut. */
export function storeysFrom(d: DungeonLayout, land: HeightFn): {
  floorsAt(x: number, z: number): readonly number[];
  roomAt(x: number, z: number, y: number): RoomLayout | undefined;
  cut(x: number, z: number): boolean;
  ceilingAt(x: number, z: number, y: number): number;
  roofed(room: RoomLayout): boolean;
} {
  return {
    floorsAt: (x, z) => floorsAt(d, x, z),
    roomAt: (x, z, y) => roomAt(d, x, z, y),
    cut: (x, z) => standsThrough(d, x, z, land(x, z)),
    ceilingAt: (x, z, y) => ceilingAt(d, x, z, y),
    roofed: (r) => !r.chamber?.open,
  };
}
