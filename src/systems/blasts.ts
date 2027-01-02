/**
 * A blow from no one that falls on a ring of ground (round 62; the sky's bolts, systems/skyStrikes.ts, and the wards, vents and waves of
 * the ways, systems/ways.ts): everything with a body in it is struck, the investigator for a fixed measure and the rest for a base and a
 * share of their own health, and staggered. A guard is no use; a roll's i-frames are. Roofed ground and a dungeon's floor are spared, as
 * stepping under a roof is as good as leaving the ring. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import type { Carried } from '../data/afflictions';
import { roofedAt, inDungeon } from '../world/terrain';
import { strike } from './combat';
import { onGround } from './hurtParts';
import { isAbsent, type Game } from './components';

export interface BlastWeight {
  player: number; // damage to the investigator
  foe: readonly [base: number, share: number, cap: number]; // to anything else: a base, and a share of its health, to a cap
  poise: number;
  hitstop?: number;
  carries?: Carried; // what it leaves in who it strikes (data/placeAfflictions.ts)
}

/** Strikes every body in the ring of `radius` about `at`. */
export function blast(g: Game, at: V3, radius: number, w: BlastWeight): void {
  const c = g.ecs.c;
  const sky = g.ecs.spawn(); // a body of no kind that the blow comes from: it is gone with the blow
  c.transform.set(sky, { pos: { ...at }, prev: { ...at }, yaw: 0, prevYaw: 0 });
  const victims: Entity[] = [];
  for (const [id] of c.combatant) {
    const pos = c.transform.get(id)?.pos;
    if (!pos || !c.health.has(id) || !c.actor.has(id) || c.dead.has(id) || isAbsent(g, id)) continue;
    if (!onGround(g, id, at, radius, 4)) continue; // (where its parts stand in the ring, for a body that has them: hurtParts.ts)
    if (roofedAt(pos.x, pos.z, pos.y) || inDungeon(pos.x, pos.z, pos.y)) continue;
    victims.push(id);
  }
  for (const id of victims) {
    const [base, share, cap] = w.foe;
    const damage = id === g.player.id ? w.player : Math.min(cap, base + share * (c.health.get(id)?.max ?? 0));
    strike(g, sky, id, { damage, poise: w.poise, guard: 0, hitstop: w.hitstop ?? 6, parryable: false, interrupts: false, unblockable: true, ...(w.carries && { carries: w.carries }) }, at);
  }
  g.ecs.despawn(sky);
}
