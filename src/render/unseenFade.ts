/**
 * How much of an unseen body shows. Two things are unseen: a horror that is not seen at all (2026-12-12: the Dunwich Horror's `c.unseen`,
 * data/fxTuning.ts UNSEEN_FADE), whole while it is revealed and nothing while it is not, and seen whole as it dies (the simulation forgets
 * it was unseen); and a stalker that is a shimmer in the air until it strikes (render/creatureLook.ts), which the light of the oil of Ibn
 * Ghazi lays bare (2026-12-28: systems/lanternLight.ts `isBared`). Between seen and unseen each goes by the dither, never at once: in as the
 * powder takes, and more slowly out as it wears off. A body with nothing unseen about it shows whole. Render only; read-only on the
 * simulation: each body's last value, kept for its game and stepped on by the render clock (a call for an earlier time, an echo's, steps
 * nothing).
 */

import type { Entity } from '../core/ecs';
import { UNSEEN_FADE } from '../data/fxTuning';
import type { Game } from '../systems/components';
import { isBared } from '../systems/lanternLight';

type Shown = Map<Entity, { v: number; at: number }>;
type Shows = WeakMap<object, Shown>; // (by the game's world: an id is only a body within it)
const [seen, bared]: [Shows, Shows] = [new WeakMap(), new WeakMap()];

/** What a body shows at render second `time`, on its way to `goal`; one not met before is there already. */
function eased(shows: Shows, g: Pick<Game, 'ecs'>, id: Entity, goal: number, time: number): number {
  let of = shows.get(g.ecs);
  if (!of) shows.set(g.ecs, (of = new Map()));
  const was = of.get(id);
  if (!was) {
    of.set(id, { v: goal, at: time });
    return goal;
  }
  const dt = time - was.at;
  if (dt > 0) {
    const step = dt / (goal > was.v ? UNSEEN_FADE.in : UNSEEN_FADE.out);
    was.v = goal > was.v ? Math.min(goal, was.v + step) : Math.max(goal, was.v - step);
    was.at = time;
  }
  return was.v;
}

/** 0..1: how far body `id` is there to be seen at render second `time`. */
export function unseenShown(g: Pick<Game, 'ecs'>, id: Entity, time: number): number {
  const u = g.ecs.c.unseen.get(id);
  if (!u && !seen.get(g.ecs)?.has(id)) return 1;
  const v = eased(seen, g, id, !u || u.revealed > 0 ? 1 : 0, time);
  if (!u && v >= 1) seen.get(g.ecs)!.delete(id);
  return v;
}

/** 0..1: how far the light of the oil of Ibn Ghazi has laid body `id` bare at render second `time`. */
export const baredShown = (g: Pick<Game, 'ecs' | 'frame'>, id: Entity, time: number): number => eased(bared, g, id, isBared(g, id) ? 1 : 0, time);
