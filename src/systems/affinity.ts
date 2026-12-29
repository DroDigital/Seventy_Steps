/**
 * What a creature is weak to and what it withstands, as the blows and the afflictions ask it (2026-12-29; the table is data/affinities.ts). A
 * body with no entry in the roster (the investigator, a person, a training dummy) is neither. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { AFFINITY } from '../data/affinities';
import type { AfflictionId, Temper } from '../data/afflictions';
import type { DamageType } from '../data/schema';
import type { Game } from './components';
import { defOf } from './creatures';

/** What a blow of these kinds weighs on `target`: the kind that serves it best counts (an axe cuts and crushes). */
export function kindWeight(g: Game, target: Entity, kinds: readonly DamageType[] | undefined): number {
  const def = kinds?.length ? defOf(g, target) : undefined;
  if (!def) return 1;
  return Math.max(...kinds!.map((k) => (def.weak?.includes(k) ? AFFINITY.weak : def.resist?.includes(k) ? AFFINITY.resist : 1)));
}

/** How `target` takes an affliction. */
export function temperOf(g: Game, target: Entity, kind: AfflictionId): Temper | 'immune' {
  const def = defOf(g, target);
  if (def?.immune?.includes(kind)) return 'immune';
  if (def?.frail?.includes(kind)) return 'frail';
  return def?.hardy?.includes(kind) ? 'hardy' : 'plain';
}
