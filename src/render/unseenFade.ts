/**
 * How much of an unseen body shows (2026-12-12: the Dunwich Horror's `c.unseen`, data/fxTuning.ts UNSEEN_FADE): whole while it is
 * revealed, nothing while it is not, and between the two by the dither as it is dusted, as the dose wears off and as it dies (seen whole
 * as it dies: the simulation forgets it was unseen). A body with nothing unseen about it shows whole. Render only; read-only on the
 * simulation: each body's last value, kept for its game and stepped on by the render clock (a call for an earlier time, an echo's, steps
 * nothing).
 */

import type { Entity } from '../core/ecs';
import { UNSEEN_FADE } from '../data/fxTuning';
import type { Game } from '../systems/components';

const games = new WeakMap<object, Map<Entity, { v: number; at: number }>>(); // (by the game's world: an id is only a body within it)

/** 0..1: how far body `id` is there to be seen at render second `time`. */
export function unseenShown(g: Pick<Game, 'ecs'>, id: Entity, time: number): number {
  const u = g.ecs.c.unseen.get(id);
  let shown = games.get(g.ecs);
  if (!shown) games.set(g.ecs, (shown = new Map()));
  const was = shown.get(id);
  if (!u && !was) return 1;
  const goal = !u || u.revealed > 0 ? 1 : 0;
  if (!was) {
    shown.set(id, { v: goal, at: time });
    return goal;
  }
  const dt = time - was.at;
  if (dt > 0) {
    const step = dt / (goal > was.v ? UNSEEN_FADE.in : UNSEEN_FADE.out);
    was.v = goal > was.v ? Math.min(goal, was.v + step) : Math.max(goal, was.v - step);
    was.at = time;
  }
  if (!u && was.v >= 1) shown.delete(id);
  return was.v;
}
