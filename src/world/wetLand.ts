/**
 * Where water can be at all (2027-01-02): the companies of a shore look about for it from hundreds of places in every chunk (herds.ts), and inland there is none to be found. It was asked of the ground
 * two hundred times a place, and the picture stood still for tenths of a second whenever new land came in by Innsmouth. No height is asked for here. A realm's own ground never comes down to the sea (its
 * biome's mean less its swing; the hills only lift it, relief.ts, and a harbour only lets it down to its quay), so on the land water is only where a pool stands (marsh.ts, inlandWater.ts) or a site is
 * levelled under the sea; and past the land's border it may be anywhere. So this is sure of what is dry, and never says it of what is wet. Pure: no Three.js.
 */

import { MARSH } from '../data/marsh';
import { WORLD } from '../data/tuning';
import { watersIn } from './inlandWater';
import { marshIn } from './marsh';
import { worldLayout } from './placements';
import { nearOf } from './regionShares';
import { padBounds } from './sitePads';
import { chunkKey, chunkOf, chunkRect, walkableChunk, type Rect } from './worldMap';

const overlap = (a: Rect, b: Rect): boolean => a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0;
const grown = (r: Rect, by: number): Rect => ({ x0: r.x0 - by, z0: r.z0 - by, x1: r.x1 + by, z1: r.z1 + by });

function piecesOf(cx: number, cz: number): Rect[] {
  const whole = chunkRect(cx, cz);
  if (!walkableChunk(cx, cz) || nearOf(cx, cz).some(({ region: { biome } }) => biome.base - biome.amp <= WORLD.seaLevel)) return [whole];
  const pools = marshIn(cx, cz).map((p) => grown(p.bounds, MARSH.cell)); // (its bounds go to the middles of its outermost cells)
  const low = worldLayout().chunk(cx, cz).pads.filter((p) => p.level <= WORLD.seaLevel).map((p) => padBounds(p));
  return [...pools, ...watersIn(cx, cz).map((w) => w.bounds), ...low].filter((r) => overlap(r, whole));
}

const known = new Map<number, { pads: number; pieces: readonly Rect[] }>();

/** The pieces of chunk (cx, cz) that may have water in them: everywhere else in it is dry. Kept, until another site is laid in it. */
export function wetPieces(cx: number, cz: number): readonly Rect[] {
  const key = chunkKey(cx, cz);
  const pads = worldLayout().chunk(cx, cz).pads.length;
  let own = known.get(key);
  if (own?.pads !== pads) known.set(key, (own = { pads, pieces: piecesOf(cx, cz) }));
  return own.pieces;
}

/** Whether there may be water at (x, z). */
export function mayBeWet(x: number, z: number): boolean {
  for (const r of wetPieces(chunkOf(x), chunkOf(z))) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true;
  return false;
}

/** Whether there may be water anywhere in a piece of the land. */
export function mayHoldWater(piece: Rect): boolean {
  for (let cx = chunkOf(piece.x0); cx <= chunkOf(piece.x1); cx++) for (let cz = chunkOf(piece.z0); cz <= chunkOf(piece.z1); cz++) if (wetPieces(cx, cz).some((r) => overlap(r, piece))) return true;
  return false;
}
