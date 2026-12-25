/**
 * How a servant just called up is drawn as it comes (docs/FX_FIDELITY.md, "The other moments"; data/calledTuning.ts has the ways and the
 * times): how much of it is seen, and how far under its place, or over it, it is. It was there from one picture to the next. The simulation
 * has it on its feet from the first: this is the picture's alone. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { CALL, CALLED, type Way } from '../data/calledTuning';
import { FX } from '../data/fxReworked';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';

/** How far it has come: `lift` in its own heights over its place (less than nought: under it), `appear` 0 or 1. */
export interface Rise { lift: number; appear: number }

/** Seconds one `height` metres tall takes to come, once the call has reached its place. */
export const comingSeconds = (height: number): number => Math.min(CALL.comes[2], CALL.comes[0] + CALL.comes[1] * height);

/** One `height` metres tall `since` seconds after it was called, or undefined: it is there. */
export function risenBy(way: Way, since: number, height: number): Rise | undefined {
  const k = (since - CALL.runs) / comingSeconds(height);
  if (k >= 1) return undefined;
  if (k < 0) return { lift: 0, appear: 0 };
  const left = (1 - k) ** 2; // it comes fast, and is slowed as it is out
  if (way === 'ground') return { lift: -CALL.under * left, appear: 1 };
  if (way === 'above') return { lift: ((CALL.over[0] + CALL.over[1] * height) / height) * left, appear: 1 };
  return { lift: 0, appear: k < CALL.dark.opens ? 0 : 1 };
}

/** The way `id` comes when it is called. */
export const wayOf = (id: string | undefined): Way => CALLED[id ?? '']?.way ?? 'ground';

export interface ServantRise {
  /** How far servant `id` has come at `time` (render seconds), or undefined: it is no servant, or it is there. */
  of(id: Entity, time: number): Rise | undefined;
}

export function createServantRise(g: Game): ServantRise {
  const called = new Map<Entity, number>(); // when each was first drawn: -1, not yet
  g.events.on('Summoned', ({ entity }) => void (FX.old || called.set(entity, -1)));
  return {
    of(id, time) {
      const from = called.get(id);
      if (from === undefined) return undefined;
      if (from < 0) called.set(id, time);
      const at = risenBy(wayOf(creatureOf(g, id)?.id), from < 0 ? 0 : time - from, g.ecs.c.body.get(id)?.height ?? 2);
      if (!at || g.ecs.c.dead.has(id)) called.delete(id);
      return at;
    },
  };
}
