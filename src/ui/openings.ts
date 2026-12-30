/**
 * What the fight is about to do, as the HUD reads it (2026-12-29): how long a foe still stands open to a riposte, by the clock the slivers in the world hang by (render/stanceFx.ts), and how far a blow is wound up.
 */

import type { Entity } from '../core/ecs';
import { STANCE } from '../data/stanceTuning';
import { releaseFrame } from '../render/windup';
import { moveDef } from '../systems/actions';
import type { Game } from '../systems/components';

/** 1 as it is thrown open .. 0 (it is not): a parry has thrown it back, a bullet has broken its wind-up, or its stance has given way. */
export function opening(g: Game, id: Entity): number {
  const a = g.ecs.c.actor.get(id);
  if (a?.move !== 'parried' || g.ecs.c.dead.has(id)) return 0;
  return Math.max(0, 1 - a.frame / ((moveDef(a)?.frames ?? 1) * STANCE.open.spare));
}

/** How far the blow it is winding up has come: 0 just begun .. 1 as it falls; null when it winds up nothing. */
export function woundUp(g: Game, id: Entity): number | null {
  const a = g.ecs.c.actor.get(id);
  const def = a && moveDef(a);
  const falls = def && (def.hit?.window[0] ?? releaseFrame(def));
  return falls && a.frame < falls ? a.frame / falls : null;
}
