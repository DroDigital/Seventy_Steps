/**
 * What a flask's fire does (2026-12-23; data/salts.ts): the volley a salt makes of the plain flask's, the weight of its flame on those it
 * hurts most (the bestiary's "hurt by fire" and "hurt by light", which no flask heeded before), and the violet one's going up all at once.
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, type V3 } from '../core/geom';
import type { VolleyDef } from '../data/moves';
import { AFFINITY } from '../data/affinities';
import { FLAME_WEAK, SALTS, type SaltId } from '../data/salts';
import { hasLineOfSight } from '../world/colliders';
import { strike } from './combat';
import type { Bolt, Game } from './components';
import { defOf } from './creatures';
import { isPilot } from './seats';
import { hostiles, live } from './targets';

/** The plain flask's volley as it is with `salt` in it. */
export const saltedVolley = (v: VolleyDef, salt: SaltId | null): VolleyDef => (salt === null ? v : { ...v, pool: SALTS[salt].pool ?? v.pool, salt });

/** What a flask's fire weighs on `target`: more where the bestiary says its kind hurts it. 1 for any fire but a pilot's own. */
export function flameWeight(g: Game, fire: { owner: Entity; fire?: boolean; salt?: SaltId }, target: Entity): number {
  if (!fire.fire || !isPilot(g, fire.owner)) return 1;
  const kind = fire.salt ? SALTS[fire.salt].kind : 'fire';
  const def = defOf(g, target);
  return def?.weak?.includes(kind) ? FLAME_WEAK[kind] : def?.resist?.includes(kind) ? AFFINITY.resist : 1;
}

/** A salted flask breaks at `at`: where its salt goes up all at once, every foe near it that no wall shields takes the blow. */
export function flareUp(g: Game, b: Bolt, at: V3): void {
  const burst = b.salt && SALTS[b.salt].burst;
  if (!burst) return;
  const { transform, body } = g.ecs.c;
  const speed = Math.hypot(b.vel.x, b.vel.y, b.vel.z) || 1;
  const heart = { x: at.x - (b.vel.x / speed) * 0.2, y: at.y + 0.4, z: at.z - (b.vel.z / speed) * 0.2 }; // (drawn back off the wall or the ground it broke on)
  for (const t of live(g, hostiles(g, b.faction, false, false))) {
    const [p, round] = [transform.get(t)!.pos, body.get(t)!];
    if (distXZ(p, at) > burst.radius + round.radius || at.y < p.y - burst.radius || at.y > p.y + round.height + burst.radius) continue;
    if (!hasLineOfSight(g.world, heart, { x: p.x, y: p.y + Math.min(round.height * 0.6, 1.5), z: p.z })) continue;
    strike(g, b.owner, t, { damage: burst.damage * flameWeight(g, { owner: b.owner, fire: true, salt: b.salt }, t), poise: burst.poise, guard: burst.damage, hitstop: 3, parryable: false, interrupts: false, thrown: true, carries: burst.carries }, at);
  }
}
