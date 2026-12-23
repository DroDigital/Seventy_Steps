/**
 * Where a thing may be hung on a room's wall (2026-12-22; reported: "windows are clipping into furniture and doorway"). A room's own builder
 * hung its windows, clocks and portraits at places it named, on whatever wall it had in mind: the reading room's middle window stood in the
 * doorway to the next room, and lost to it all but its head, the founders' portraits hung behind the cases. `takenOn` says what a wall
 * bears already between two heights (its doorways with their casings, its torches, its buttresses, the pieces of the room's set that stand at it), and
 * `placesOn` spreads things over what is left. All in the wall's own run: `u` along the far wall and the entry's, `v` along a side one.
 * Render only.
 */

import { DUNGEON } from '../data/tuning';
import type { Prop } from '../world/props';
import { baysOf, cornersOf, roomStyle } from '../world/roomStyle';
import type { RoomCtx } from './roomOwn';
import { doorsOn, local, type Side } from './roomWalls';

export type Run = [from: number, to: number];

/** Metres to either side of a doorway's middle that are its own: the opening, its jambs and a hand's breadth. */
const DOOR = DUNGEON.door / 2 + 0.35;
/** And how high over the floor: its lintel, and the stone over it. */
const DOOR_TOP = DUNGEON.lintel + 0.1;
/** A torch's own stretch of wall, and its height: from its bracket to where its flame blackens the stone. */
const TORCH = { half: 0.4, lo: 1.5, hi: 3.1 } as const;

/** The pieces of the room's set that stand or hang at the wall `side`: the run each takes of it, and from what height over the floor to what. */
function atWall(x: RoomCtx, side: Side): { run: Run; lo: number; hi: number }[] {
  const face = x.half - DUNGEON.wall / 2;
  return x.avoid.flatMap((a) => {
    const p = a.prop;
    if (!p) return [];
    const [u, v] = local(x.r, a);
    const [across, along] = side[0] === 'u' ? [u, v] : [v, u];
    const off = face - across * (side.endsWith('+') ? 1 : -1); // how far off the wall its middle is
    if (off < -0.5) return [];
    const [hu, hv] = spread(x, p);
    const [deep, half] = side[0] === 'u' ? [hu, hv] : [hv, hu];
    if (off - deep >= 0.35) return [];
    return [{ run: [along - half, along + half] as Run, lo: p.y - x.floor, hi: p.y - x.floor + p.h }];
  });
}

/** A piece's half extents across the room and along it, turned as it stands. */
function spread(x: RoomCtx, p: Prop): [number, number] {
  const [o, e] = [x.at(0, 0), x.at(1, 0)];
  const c = Math.min(1, Math.abs(Math.cos(p.yaw) * (e.x - o.x) - Math.sin(p.yaw) * (e.z - o.z))); // how nearly its breadth runs across the room
  const k = Math.sqrt(1 - c * c);
  return [p.w * c + p.d * k, p.w * k + p.d * c];
}

/** How high over the floor what of the room's set stands at the wall `side` reaches, over the run `s0` to `s1` of it (0 where the wall is bare). */
export const standsOn = (x: RoomCtx, side: Side, s0: number, s1: number): number =>
  atWall(x, side).reduce((top, p) => (p.run[0] < s1 && p.run[1] > s0 ? Math.max(top, p.hi) : top), 0);

/** How high over the floor the set's pieces reach over a point of it, or within `m` metres of the point (0 where none stands). */
export const topAt = (x: RoomCtx, u: number, v: number, m = 0.1): number => x.avoid.reduce((top, a) => {
  if (!a.prop) return top;
  const [pu, pv] = local(x.r, a);
  const [hu, hv] = spread(x, a.prop);
  return Math.abs(pu - u) < hu + m && Math.abs(pv - v) < hv + m ? Math.max(top, a.prop.y - x.floor + a.prop.h) : top;
}, 0);

/** What of the wall `side` is taken between `lo` and `hi` metres over the floor, in order, joined where they touch. */
export function takenOn(x: RoomCtx, side: Side, lo: number, hi: number): Run[] {
  const out: Run[] = [];
  if (lo < DOOR_TOP) for (const s of doorsOn(x.d, x.r, side)) out.push([s - DOOR, s + DOOR]);
  const face = x.half - DUNGEON.wall / 2;
  if (x.r.def.kind === 'hall') { // the solid wall that stands out into it: a buttressed hall's bays, a cross-shaped hall's corners
    const plan = roomStyle(x.d, x.r);
    for (const [u0, u1, v0, v1] of [...cornersOf(plan, x.r, []), ...baysOf(plan, x.r)]) {
      const [far, near, a, b] = side === 'u+' ? [u1, u0, v0, v1] : side === 'u-' ? [-u0, -u1, v0, v1] : side === 'v+' ? [v1, v0, u0, u1] : [-v0, -v1, u0, u1];
      if (far > face && near < face - 0.05) out.push([a, b]);
    }
  }
  for (const a of x.avoid) {
    if (a.prop) continue; // (a torch, or what is as good as one)
    const [u, v] = local(x.r, a);
    const [across, along] = side[0] === 'u' ? [u, v] : [v, u];
    const off = face - across * (side.endsWith('+') ? 1 : -1);
    if (off > -0.5 && off < 0.8 && lo < TORCH.hi && hi > TORCH.lo) out.push([along - TORCH.half, along + TORCH.half]);
  }
  for (const p of atWall(x, side)) if (p.lo < hi && p.hi > lo) out.push([...p.run]);
  out.sort((a, b) => a[0] - b[0]);
  const joined: Run[] = [];
  for (const run of out) {
    const last = joined[joined.length - 1];
    if (last && run[0] <= last[1]) last[1] = Math.max(last[1], run[1]);
    else joined.push([...run]);
  }
  return joined;
}

/** The free runs of the wall `side` between two heights, `edge` clear of its corners. */
export function freeOn(x: RoomCtx, side: Side, lo: number, hi: number, edge = 0.3): Run[] {
  const end = x.half - DUNGEON.wall / 2 - edge;
  const out: Run[] = [];
  let from = -end;
  for (const [a, b] of takenOn(x, side, lo, hi)) {
    if (a > from) out.push([from, Math.min(a, end)]);
    from = Math.max(from, b);
  }
  if (from < end) out.push([from, end]);
  return out.filter(([a, b]) => b - a > 0.05);
}

/** Where along the wall `side` things `width` wide may hang between `lo` and `hi`, at least `gap` between two: as many as fit, each run's spread evenly in it. */
export function placesOn(x: RoomCtx, side: Side, width: number, lo: number, hi: number, gap = 0.8, edge = 0.3): number[] {
  return freeOn(x, side, lo, hi, edge).flatMap(([a, b]) => {
    const n = Math.floor((b - a + gap) / (width + gap));
    const pitch = (b - a) / Math.max(1, n);
    return Array.from({ length: n }, (_, k) => a + pitch * (k + 0.5));
  });
}

/** Whether a thing `width` wide may hang at `s` along the wall `side` between `lo` and `hi`. */
export const mayHang = (x: RoomCtx, side: Side, s: number, width: number, lo: number, hi: number): boolean =>
  Math.abs(s) + width / 2 < x.half - DUNGEON.wall / 2 && takenOn(x, side, lo, hi).every(([a, b]) => s + width / 2 <= a || s - width / 2 >= b);
