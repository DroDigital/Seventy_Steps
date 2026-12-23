/**
 * The walls a WakingA room's own builder may hang things on (2026-12-13; render/lore/wakingA*.ts): each a run of a wall's face, with
 * its doorways, as the room's kind leaves it (a hall's four walls, a corridor's lanes, a stair's two sides), and the turn that stands a
 * thing built in a wall's own frame (x along it, y up, z out of its face into the room) on one. Geometry in the room's frame (wakingAKit
 * `lay` takes it to the world). Render only.
 */

import { DUNGEON } from '../../data/tuning';
import { stepTop } from '../../world/abyssStair';
import { floorRange } from '../../world/dungeonKit';
import { stepsOf } from '../../world/dungeonParts';
import type { RoomCtx } from '../roomOwn';
import { local } from '../roomWalls';
import { placesOn } from '../wallRuns';
import { soft } from '../roomLedger';
import { fuse, lay, type G } from './wakingAKit';

export type Side = 'u+' | 'u-' | 'v+' | 'v-';
/** A run of a wall's face: `inner` metres from the room's middle, from `s0` to `s1` along it (in the frame `onSide` stands things by). */
export interface Seg { side: Side; inner: number; s0: number; s1: number }

const LANE = DUNGEON.lane / 2;
const STAIR = DUNGEON.stairLane / 2;

/**
 * Stands a geometry built in a wall's frame on the wall `side`, its face `inner` from the middle: along it `s` runs so that the turn is a
 * true turn (never a mirror): on the far wall u = -s, on the entry's u = s, on the right v = s, on the left v = -s.
 */
export function onSide(g: G, side: Side, inner: number): G {
  if (side === 'v+') return g.rotateY(Math.PI).translate(0, 0, inner);
  if (side === 'v-') return g.translate(0, 0, -inner);
  if (side === 'u+') return g.rotateY(-Math.PI / 2).translate(inner, 0, 0);
  return g.rotateY(Math.PI / 2).translate(-inner, 0, 0);
}

/** The room's frame point (u, v) of a wall's frame point (s, d) on the wall `side` at `inner`. */
export function sidePoint(side: Side, inner: number, s: number, d: number): [number, number] {
  if (side === 'v+') return [-s, inner - d];
  if (side === 'v-') return [s, -inner + d];
  if (side === 'u+') return [inner - d, s];
  return [-inner + d, -s];
}

/** Where along a wall's own frame (`onSide`'s `s`) the place `t` of its run is, as render/wallRuns.ts tells runs (u along the far wall and the entry's, v along a side one). */
export const alongOf = (side: Side, t: number): number => (side === 'v+' || side === 'u-' ? -t : t);

/** The places along the wall `side`, in its frame, where things `width` wide may hang between `lo` and `hi` metres over the floor, clear of its doorways, torches and what stands at it (render/wallRuns.ts). */
export const hangs = (x: RoomCtx, side: Side, width: number, lo: number, hi: number, gap = 0.8, edge = 0.3): number[] => placesOn(x, side, width, lo, hi, gap, edge).map((t) => alongOf(side, t));

/** The sides of the room with a doorway or a window. */
export function openSides(x: RoomCtx): Set<Side> {
  const out = new Set<Side>();
  for (const o of [...x.d.doors, ...x.d.windows]) {
    if (o.a !== x.r && o.b !== x.r) continue;
    const [u, v] = local(x.r, o);
    out.add(Math.abs(u) > Math.abs(v) ? (u > 0 ? 'u+' : 'u-') : v > 0 ? 'v+' : 'v-');
  }
  return out;
}

/** Where along a wall (in `onSide`'s `s`) the room's doorways and windows in it are. */
export function doorsAlong(x: RoomCtx, side: Side, _inner: number): number[] {
  const out: number[] = [];
  for (const o of [...x.d.doors, ...x.d.windows]) {
    if (o.a !== x.r && o.b !== x.r) continue;
    const [u, v] = local(x.r, o);
    const [across, along] = side[0] === 'u' ? [u, v] : [v, u];
    if (Math.abs(Math.abs(across) - x.half) > 1.2 || Math.sign(across) !== (side.endsWith('+') ? 1 : -1)) continue;
    out.push(side === 'v+' ? -along : side === 'u-' ? -along : along);
  }
  return out;
}

/** The walls a thing may be hung on, as the room's kind leaves them. */
export function wallsOf(x: RoomCtx): Seg[] {
  const h = x.half;
  const kind = x.r.def.kind;
  if (kind === 'corridor') {
    const open = openSides(x);
    const out: Seg[] = [];
    const arm = (side: Side, pair: [Seg, Seg]): void => void (open.has(side) ? out.push(...pair) : out.push({ side, inner: LANE, s0: -LANE, s1: LANE }));
    arm('v+', [{ side: 'u+', inner: LANE, s0: LANE, s1: h }, { side: 'u-', inner: LANE, s0: -h, s1: -LANE }]);
    arm('v-', [{ side: 'u+', inner: LANE, s0: -h, s1: -LANE }, { side: 'u-', inner: LANE, s0: LANE, s1: h }]);
    arm('u+', [{ side: 'v+', inner: LANE, s0: -h, s1: -LANE }, { side: 'v-', inner: LANE, s0: LANE, s1: h }]);
    arm('u-', [{ side: 'v+', inner: LANE, s0: LANE, s1: h }, { side: 'v-', inner: LANE, s0: -h, s1: -LANE }]);
    return out;
  }
  if (kind === 'stair') return [{ side: 'u+', inner: STAIR, s0: -h, s1: h }, { side: 'u-', inner: STAIR, s0: -h, s1: h }];
  if (kind === 'bridge') return [];
  const i = h - DUNGEON.wall / 2;
  return (['u+', 'u-', 'v+', 'v-'] as const).map((side) => ({ side, inner: i, s0: -i, s1: i }));
}

/** Stops every `step` metres along a run of wall, `edge` clear of its ends and `door` clear of its doorways. */
export function stops(x: RoomCtx, w: Seg, step: number, edge = 0.8, door = 2.4): number[] {
  const doors = w.inner > x.half - 1 ? doorsAlong(x, w.side, w.inner) : [];
  const len = w.s1 - w.s0 - 2 * edge;
  if (len <= 0) return [];
  const n = Math.max(1, Math.floor(len / step) + 1);
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    const s = n === 1 ? (w.s0 + w.s1) / 2 : w.s0 + edge + (len * k) / (n - 1);
    if (doors.every((d) => Math.abs(d - s) > door)) out.push(s);
  }
  return out;
}

/** The step of a stair under `v` (2026-12-22): how high its tread is over the room's upper floor (0 or less), and where along the way it begins and ends; the floor itself elsewhere. */
export function stepAt(x: RoomCtx, v: number): { y: number; v0: number; v1: number } {
  if (x.r.def.kind !== 'stair') return { y: 0, v0: -x.half, v1: x.half };
  const n = stepsOf(x.r);
  const deep = (2 * x.half) / n;
  const k = Math.min(n - 1, Math.max(0, Math.floor((v + x.half) / deep)));
  return { y: stepTop(x.r, k, n) - floorRange(x.r)[1], v0: -x.half + deep * k, v1: -x.half + deep * (k + 1) };
}

/** The height of a stair's steps at `v` over the room's upper floor (0 or less), as the slope they are cut in runs; 0 elsewhere. */
export function floorAt(x: RoomCtx, v: number): number {
  if (x.r.def.kind !== 'stair') return 0;
  const [lo, hi] = floorRange(x.r);
  const rise = (x.r.def.rise ?? 0) >= 0;
  const t = (v + x.half) / (2 * x.half);
  return (rise ? lo + (hi - lo) * t : hi + (lo - hi) * t) - hi;
}

/**
 * Along every free run of wall: `fn` builds a thing in the wall's frame at `s` (x along it, y up, z out of its face) and it is stood there. `yields`: a crust,
 * a paper, a weed that gives way to whatever else stands at the wall (roomLedger.ts `soft`).
 */
export function alongWalls(x: RoomCtx, step: number, fn: (s: number, w: Seg, k: number) => G | null, group: Parameters<typeof lay>[1], o: { edge?: number; door?: number; sides?: readonly Side[]; yields?: boolean } = {}): void {
  const out: G[] = [];
  let k = 0;
  for (const w of wallsOf(x)) {
    if (o.sides && !o.sides.includes(w.side)) continue;
    for (const s of stops(x, w, step, o.edge, o.door)) {
      const g = fn(s, w, k++);
      if (g) out.push(onSide(g, w.side, w.inner));
    }
  }
  if (out.length) lay(x, group, o.yields ? soft(fuse(out)) : fuse(out));
}
