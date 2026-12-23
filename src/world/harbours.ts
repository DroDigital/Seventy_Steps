/**
 * The harbours (2026-12-23). A town's plan stands its wharf a few strides from the end of the land (data/townPlans*.ts), which was the water's edge while the
 * land ended along a line; its coast goes on past it now (coast.ts), and the wharves stood forty metres from the sea. Where one stands the sea comes in to
 * it instead: the coast draws back into a haven with a beach at its head, the ground goes down from the wharf to a low quay, and from the quay a pier
 * stands out over the water (world/piers.ts lays its timbers), whose deck is ground to walk on. Pure, and read of the plans alone: the land is laid by it.
 */

import type { XZ } from '../core/geom';
import { HARBOUR } from '../data/coasts';
import { REGION_LAYOUTS } from '../data/regionFeatures';
import { REGIONS } from '../data/regions';
import { WORLD } from '../data/tuning';
import { regionRect, toWorld } from './worldMap';

export interface Harbour extends XZ {
  id: string; // its wharf's
  region: string;
  out: XZ; // the way to the sea, square to the land's border
  edge: number; // metres from the wharf to that border
  stone: boolean; // built of its town's stone, not of timber
  decay: number; // how far gone it is, 0 to 1
}

const QUAY = WORLD.seaLevel + HARBOUR.quay;
export const DECK = QUAY + HARBOUR.deck;
const ALONG = HARBOUR.mouth + HARBOUR.arm; // metres to either side of a pier a harbour is felt

const step = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const HARBOURS: readonly Harbour[] = REGIONS.flatMap((r) =>
  (REGION_LAYOUTS[r.id]?.towns ?? []).flatMap((town) =>
    (town.plan?.civics ?? []).filter((c) => c.kind === 'wharf').map((c): Harbour => {
      const [t, face, rect] = [toWorld(r, town.at), ((c.face ?? 0) * Math.PI) / 180, regionRect(r)];
      const [x, z] = [t.x + c.at[0], t.z + c.at[1]];
      const out = { x: Math.round(Math.sin(face)), z: Math.round(Math.cos(face)) };
      const edge = out.x ? (out.x > 0 ? rect.x1 - x : x - rect.x0) : out.z > 0 ? rect.z1 - z : z - rect.z0;
      return { id: c.id, region: r.id, x, z, out, edge, stone: town.style === 'stone', decay: town.decay ?? 0 };
    }),
  ),
);

/** A point in a harbour's own frame: metres past the land's border (less than none on the land), and metres to the left of its pier. */
export function inHarbour(h: Harbour, x: number, z: number): { past: number; side: number } {
  const [dx, dz] = [x - h.x, z - h.z];
  return { past: dx * h.out.x + dz * h.out.z - h.edge, side: dx * -h.out.z + dz * h.out.x };
}

/** The place at `past` metres past the border and `side` to the left of a harbour's pier. */
export const harbourPoint = (h: Harbour, past: number, side: number): XZ => {
  const a = past + h.edge;
  return { x: h.x + h.out.x * a - h.out.z * side, z: h.z + h.out.z * a + h.out.x * side };
};

/** How much of a harbour the coast is, 0 to 1, at a point of the land's border. */
export function harbourAt(x: number, z: number): number {
  let share = 0;
  for (const h of HARBOURS) {
    if (Math.abs(x - h.x) > 70 || Math.abs(z - h.z) > 70) continue;
    const { past, side } = inHarbour(h, x, z);
    if (Math.abs(past) < 1) share = Math.max(share, 1 - step(HARBOUR.mouth, ALONG, Math.abs(side)));
  }
  return share;
}

/** The land's level at (x, z), let down toward the quay where a harbour is. */
export function letDown(x: number, z: number, level: number): number {
  let y = level;
  for (const h of HARBOURS) {
    if (Math.abs(x - h.x) > 90 || Math.abs(z - h.z) > 90) continue;
    const { past, side } = inHarbour(h, x, z);
    const share = (1 - step(HARBOUR.mouth, ALONG, Math.abs(side))) * (1 - step(1.5, h.edge + HARBOUR.brow, -past));
    y += (QUAY - y) * share;
  }
  return y;
}

/** The harbour whose pier's deck lies over (x, z), if one does. */
export function pierAt(x: number, z: number): Harbour | null {
  for (const h of HARBOURS) {
    if (Math.abs(x - h.x) > 70 || Math.abs(z - h.z) > 70) continue;
    const { past, side } = inHarbour(h, x, z);
    if (past >= -HARBOUR.root && past <= HARBOUR.reach + HARBOUR.pier && Math.abs(side) <= HARBOUR.half) return h;
  }
  return null;
}

/** How high a pier's deck stands at (x, z), where a body walks on it; null off every one. */
export const deckAt = (x: number, z: number): number | null => (pierAt(x, z) ? DECK : null);

/** The nearest place on a pier's deck to a point no more than `reach` metres off it, `clear` metres in from its edges; null where there is none so near. */
export function deckBeside(x: number, z: number, reach: number, clear = 0): XZ | null {
  for (const h of HARBOURS) {
    if (Math.abs(x - h.x) > 70 || Math.abs(z - h.z) > 70) continue;
    const { past, side } = inHarbour(h, x, z);
    const [a, b] = [Math.min(HARBOUR.reach + HARBOUR.pier - clear, Math.max(-HARBOUR.root, past)), Math.min(HARBOUR.half - clear, Math.max(clear - HARBOUR.half, side))];
    if (Math.hypot(past - a, side - b) <= reach + clear) return harbourPoint(h, a, b);
  }
  return null;
}
