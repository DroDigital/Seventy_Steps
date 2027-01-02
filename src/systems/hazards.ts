/**
 * Pools (spec §3E): what the pool attack spreads and lobbed spit leaves where it lands. Each one
 * hurts every hostile standing in it once a tick until it dries up; a guard is no use, a roll's
 * i-frames are. What burns on the ground burns whoever threw it as well (2027-01-02, asked: "stepping into your own thrown oil puddle will also does the same now
 * to the investigator too"): it takes no health of theirs by itself, but fills their gauge of burning as it does a foe's. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, type V3, type XZ } from '../core/geom';
import type { PoolDef } from '../data/moves';
import type { SaltId } from '../data/salts';
import { inWindow, moveDef } from './actions';
import { load } from './afflictions';
import { drift } from './clouds';
import { hostiles, strike } from './combat';
import { live } from './targets';
import { onGround } from './hurtParts';
import { foeDamage } from './cycles';
import { escaping } from './escape';
import type { Combatant, Game, Hazard } from './components';
import { flameWeight } from './saltedFire';
import { isPilot, pilotOf, standingPilots } from './seats';

export function spawnPool(g: Game, owner: Entity, faction: Combatant['faction'], at: XZ, pool: PoolDef, capturedScale?: number, salt?: SaltId, move = g.ecs.c.actor.get(owner)?.move): Entity {
  const e = g.ecs.spawn();
  const pos = { x: at.x, y: g.world.ground(at.x, at.z, at.y), z: at.z };
  g.ecs.c.transform.set(e, { pos, prev: { ...pos }, yaw: 0, prevYaw: 0 });
  g.ecs.c.hazard.set(e, { owner, faction, enemyScale: faction === 'enemy' ? capturedScale ?? (g.ecs.c.phantom.has(owner) ? 0 : foeDamage(g, owner)) : undefined, radius: pool.radius, damage: pool.damage, tick: pool.tick, life: pool.life, next: 0, ...(pool.fire && { fire: true }), ...(salt && { salt }), ...(pool.carries && { carries: pool.carries }), ...(move && { move }) });
  g.ecs.c.model.set(e, 'fx:pool');
  return e;
}

/** What spares one at the controls a tick of their own fire, as it spares them a foe's: a roll's i-frames, the Reagent, something's hold, and the breath after a stagger. */
function spared(g: Game, id: Entity): boolean {
  const pilot = pilotOf(g, id)!;
  const act = g.ecs.c.actor.get(id);
  return pilot.mended > 0 || !!pilot.held || escaping(g, id) || (!!act && inWindow(moveDef(act)?.iframes, act.frame));
}

/** Oil burns whoever stands in it, and asks nobody who threw it: at the controls, with their feet inside its edge, their gauge of burning fills. */
function burnsItsOwn(g: Game, h: Hazard, at: V3): void {
  if (!h.fire || !h.carries || !isPilot(g, h.owner)) return;
  const { transform } = g.ecs.c;
  for (const me of standingPilots(g)) {
    const p = transform.get(me)!.pos;
    if (distXZ(p, at) > h.radius || Math.abs(p.y - at.y) > DEEP || spared(g, me)) continue;
    load(g, me, h.owner, h.carries, 1, true);
  }
}
const DEEP = 1.5; // metres over or under a pool within which it reaches a body

export function hazardSystem(g: Game): void {
  const { hazard, transform } = g.ecs.c;
  for (const [id, h] of hazard) {
    if (--h.life <= 0) {
      g.ecs.despawn(id);
      continue;
    }
    if (h.drift) drift(g, id);
    if (--h.next > 0 || (h.damage <= 0 && !h.carries)) continue;
    h.next = h.tick;
    const at = transform.get(id)!.pos;
    burnsItsOwn(g, h, at);
    for (const t of live(g, hostiles(g, h.faction, false, false))) {
      if (!onGround(g, t, at, h.radius, DEEP)) continue; // (where its parts stand over the pool, for a body that has them: hurtParts.ts)
      if (h.damage <= 0) { // a dreaming cloud hurts no body: it works on the mind alone (sanity.ts), and may turn it
        if (h.enemyScale !== 0) load(g, t, h.owner, h.carries!, 1, true);
        continue;
      }
      strike(g, h.owner, t, { damage: h.damage * flameWeight(g, h, t), enemyScale: h.enemyScale, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false, unblockable: true, lingering: true, ...(h.carries && { carries: h.carries }), move: h.move }, at);
    }
  }
}
