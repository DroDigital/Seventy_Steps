/**
 * What each body in a care's scene is at (2026-12-29; docs/IN_YOUR_CARE.md): a word and the frame it began at, for whoever is in the investigator's
 * care, and for whoever has a part in it with them (the man at the shore end of the planks). The systems say what is so; whoever draws them
 * (render/careActs/) finds the way there from wherever that body is, breaks off, and settles. One shape for all seven, and nothing of it is saved.
 *
 * And the hand (docs/IN_YOUR_CARE.md 2.3): while one is held out to them, whose it is and since when. Both bodies are drawn by it. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { CareBeat, Game } from './components';

/** `e` is at `is` from now on; said again of the same, nothing changes. `again`: it begins anew all the same (they have laid hands on him a second time). `withWhom`: who has hold of them, or whom they have hold of, or the place it is about (the well); `and`: a second who has. */
export function careBeat(g: Game, e: Entity, is: string, withWhom?: Entity | { x: number; z: number }, again = false, and?: Entity): void {
  const care = g.care;
  if (!care) return;
  const beats = (care.beats ??= new Map());
  const now = beats.get(e);
  const same = now?.with === withWhom || (typeof withWhom === 'object' && typeof now?.with === 'object' && now.with.x === withWhom.x && now.with.z === withWhom.z);
  if (!again && now?.is === is && same && now.and === and) return;
  beats.set(e, { is, at: g.frame, ...(withWhom !== undefined && { with: withWhom }), ...(and !== undefined && { and }) });
}

/** They are at nothing in particular: they stand, or go as they go. */
export function endBeat(g: Game, e: Entity): void {
  g.care?.beats?.delete(e);
}

export const beatOf = (g: Game, e: Entity): CareBeat | undefined => g.care?.beats?.get(e);

/** A hand is held out to whoever is in care, by `by`: said at every step while it is. `hand`: it is laid on them and stays there; `arm`: it takes them by the arm, and they come. */
export function holdHand(g: Game, by: Entity, kind: 'hand' | 'arm'): void {
  const care = g.care;
  if (!care) return;
  if (care.held?.by !== by || care.held.kind !== kind) care.held = { by, kind, at: g.frame };
}

/** ...and is drawn back, or was struck away. */
export function dropHand(g: Game): void {
  if (g.care) delete g.care.held;
}
