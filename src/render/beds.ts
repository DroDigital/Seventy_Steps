/**
 * Where a cat has room, and where a scene's small lives truly sit (2026-12-31, reported: the new cats were suspended in the air). A bird needs a point
 * to sit on (render/perches.ts); a cat needs level ground, or as good as level, under its fore feet and its hind, and lies along a wall, not over it.
 * And what a scene has on a mound, a pillar or a rail is planned at a height of its own (world/scenes), over or under what is drawn there: here it is
 * set down on the highest thing drawn under it, whatever that is, or on the ground.
 */

import type { Nest } from '../world/haunts';
import type { Prop } from '../world/props';
import { propsUnder } from '../world/sceneLives';
import { surface } from '../world/terrain';
import { drawnOf, open, PERCH, perchOf, roomFor, seatsNear, under, type Drawn } from './perches';

const REACH = 0.13; // metres before and behind its middle that a cat's feet are, sat down
const SIDE = 0.05; // ...and to either side
const STEEP = 0.5; // the most it slopes up or down along the cat, metres a metre
/** How uneven its bed may be, metres: along it, and to its sides; the first that some place about answers to. */
const LEVELS = [{ along: 0.018, side: 0.045 }, { along: 0.04, side: 0.09 }] as const;
const TRIES = 90; // places tried, nearest first
const NEAR = 2.4; // metres from where it was planned
const SCENE = { below: 0.7, above: 0.4 }; // metres under and over its plan that the seat of a scene's own may be
const STRAY = 0.6; // metres a scene's bird that has nothing under it is moved to what is beside it

type Top = (x: number, z: number) => number | null;

/** The height a cat facing `yaw` has under it at (x, z), and how it slopes up before it; none if there is no room for it. */
function lies(top: Top, x: number, z: number, yaw: number, level: { along: number; side: number }): { y: number; slope: number } | null {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const at = (ahead: number, across: number): number | null => top(x + s * ahead + c * across, z + c * ahead - s * across);
  const [mid, fore, hind] = [at(0, 0), at(REACH, 0), at(-REACH, 0)];
  if (mid === null || fore === null || hind === null) return null;
  const slope = (fore - hind) / (2 * REACH);
  if (Math.abs(slope) > STEEP || Math.abs((fore + hind) / 2 - mid) > level.along) return null;
  for (const [ahead, own] of [[REACH, fore], [-REACH, hind]] as const) for (const side of [-SIDE, SIDE]) {
    const h = at(ahead, side);
    if (h === null || Math.abs(h - own) > level.side) return null;
  }
  return { y: mid, slope: Math.atan(slope) };
}

/** Which ways it may lie on a prop: along it, and across it. */
const waysOf = (p: Prop, seed: number): number[] => {
  const along = p.yaw + Math.PI / 2 + (seed & 1 ? Math.PI : 0);
  const across = p.yaw + (seed & 2 ? Math.PI : 0);
  return p.d < p.w * 0.6 ? [along, along + Math.PI, across] : [across, along, across + Math.PI];
};

/** Where a cat that has a prop to itself lies on it as it is drawn in `region`'s forms; on the nearest seat of any kind if there is room for it nowhere. */
function bedOn(n: Nest, p: Prop, region: string | undefined, taken: readonly Nest[]): Nest | null {
  const d = drawnOf(p, region);
  const top: Top = (x, z) => under(d, x, z, n.y, false);
  const spots = [n, ...seatsNear(d, n, NEAR, false).slice(0, TRIES)];
  for (const level of LEVELS) for (const yaw of waysOf(p, n.seed)) for (const { x, z } of spots) {
    const bed = lies(top, x, z, yaw, level);
    if (bed && roomFor(n, { x, y: bed.y, z }, taken) && open(d, x, bed.y, z)) return { ...n, x, y: bed.y, z, yaw, slope: bed.slope };
  }
  const perch = perchOf(n, region, taken);
  return perch && { ...perch, yaw: waysOf(p, n.seed)[0], slope: 0 };
}

/** One of a scene's own, set down on what is drawn under it; none if there is nothing there to bear it. */
function setDown(n: Nest, region: string | undefined): Nest | null {
  const bearers = propsUnder(n.x, n.z).map((p) => ({ p, d: drawnOf(p, region) }));
  let on: Prop | undefined;
  const topOf = (list: readonly { p: Prop; d: Drawn }[], x: number, z: number): number => {
    let best = surface(x, z);
    on = undefined;
    for (const { p, d } of list) {
      const h = under(d, x, z, n.y, false, SCENE);
      if (h !== null && h > best) [best, on] = [h, p];
    }
    return best;
  };
  if (n.critter === 'cat') {
    const top: Top = (x, z) => topOf(bearers, x, z);
    const bed = lies(top, n.x, n.z, n.yaw ?? 0, { along: 0.12, side: 1 });
    const y = topOf(bearers, n.x, n.z);
    return { ...n, y, on, slope: bed?.slope ?? 0 };
  }
  const y = topOf(bearers, n.x, n.z);
  if (on || n.y - y < SCENE.below) return { ...n, y, on };
  for (const { p, d } of bearers) { // a stone's cap of moss, which is drawn as leaves are
    const moss = under(d, n.x, n.z, n.y, true, SCENE);
    if (moss !== null) return { ...n, y: moss, on: p };
  }
  for (const { p, d } of bearers) { // nothing under it: what is beside it
    const seat = seatsNear(d, n, STRAY, false).find((s) => s.y <= n.y + SCENE.above && open(d, s.x, s.y, s.z));
    if (seat) return { ...n, ...seat, on: p };
  }
  return null;
}

/** Where one that sits on something truly sits, that thing drawn in `region`'s forms and `taken` being those that sit on it already; none if there is nothing to bear it, or no room. */
export function seatOf(n: Nest, region: string | undefined, taken: readonly Nest[] = []): Nest | null {
  if (n.set) return n.set.exact ? n : setDown(n, region);
  if (n.critter === 'cat' && n.on) return bedOn(n, n.on, region, taken);
  return perchOf(n, region, taken);
}

export const BEDS = { reach: REACH, side: SIDE, up: PERCH.up };
