/**
 * Where the two bodies of a hold meet in the picture (2026-12-29, docs/AFFLICTIONS.md §5): the one who is held leaves here where a grip lies on them as they are drawn on this frame
 * (render/heldTie.ts), and what has them brings its hands there (render/models/modelGrip.ts); it leaves in turn where its own wrists are, and on the next frame their free hand
 * is at one of them (render/heldTie.ts). By who is held: there may be two of them (co-op).
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import type { HoldPoint } from '../data/holdStyles';

export interface Meeting {
  on: Readonly<Record<HoldPoint, V3>> | null; // the places on the one who is held
  out?: Readonly<Record<HoldPoint, V3>>; // and the way out of their body at each
  wrists: Partial<Record<HoldPoint, V3>>; // what has hold of each of them: a wrist, a pincer's shank, the end of a coil
}

const meetings = new Map<Entity, Meeting>();

/** The hold `held` is in, as it is drawn. */
export function meeting(held: Entity): Meeting {
  let m = meetings.get(held);
  if (!m) meetings.set(held, (m = { on: null, wrists: {} }));
  return m;
}

/** Nothing has hold of `held` any more. */
export const part = (held: Entity): void => void meetings.delete(held);
