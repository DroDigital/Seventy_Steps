/**
 * The lantern burns (2026-12-28; docs/LANTERN.md): each step the oil in it goes down a little, and its light mends, sears, inspires or lays bare those who
 * stand in it (data/lanternOils.ts; who stands in it is lanternLight.ts's). What only weighs on something else's rule is asked for there: the foes' senses,
 * their wait between blows, the mind's losses, the breath. The hand's two works at it, a flask tipped in and the hood, land on their moves' own frame. While the
 * world waits (a talk, a trade, a scene) nothing burns away, and nor does it under the hood or for an Unmoored mind, where there is no flame; and the
 * lantern of a dead man does nothing to anyone, and keeps its oil. Pure.
 */

import { LANTERN_WORK, type LanternOilDef } from '../data/lanternOils';
import { FLAME_WEAK } from '../data/salts';
import { moveDef } from './actions';
import { strike } from './combat';
import { isAbsent, isSheltered, type Game } from './components';
import { defOf } from './creatures';
import { burning, inLight, lanternOf } from './lanternLight';
import { burnsFor, emptyLantern, learnLanternOil, pourLantern, workHood } from './lanternOil';
import { callPack, rouse } from './perception';
import { restoreSanity } from './sanity';
import { hostId } from './seats';
import { hostiles, live, targetsOf } from './targets';

/** The investigator, a companion and allies in the light grow whole, slowly. */
function mend(g: Game, share: number, dt: number): void {
  const { combatant, health } = g.ecs.c;
  const side = combatant.get(hostId(g))?.faction;
  for (const [id, c] of combatant) {
    const h = health.get(id);
    if (c.faction !== side || !h || h.hp <= 0 || h.hp >= h.max || isAbsent(g, id) || !inLight(g, id)) continue;
    h.hp = Math.min(h.max, h.hp + h.max * share * dt);
  }
}

/** Every foe in the light is burnt a little, and is that much nearer to taking fire: one that fire hurts more, a horror seldomer; and one that had not noticed him has now. */
function sear(g: Game, def: NonNullable<LanternOilDef['sear']>): void {
  const me = hostId(g);
  const turn = Math.floor(g.frame / def.every);
  for (const t of live(g, hostiles(g, g.ecs.c.combatant.get(me)?.faction, false, false))) {
    if ((g.ecs.c.fight.has(t) && turn % LANTERN_WORK.horror !== 0) || !inLight(g, t)) continue;
    const weak = defOf(g, t)?.weak?.includes('fire') ? FLAME_WEAK.fire : 1;
    strike(g, me, t, { damage: def.damage * weak, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false, unblockable: true, lingering: true, light: true, carries: def.carries });
    const state = g.ecs.c.brain.get(t)?.state;
    if (state !== undefined && state !== 'engage' && targetsOf(g, t).includes(me) && rouse(g, t, me)) callPack(g, t, me);
  }
}

/** Whoever stands in the light is laid bare: the unseen is seen, and what lay in wait is turned out of it with its surprise gone. */
function bare(g: Game, linger: number): void {
  const c = g.ecs.c;
  const me = hostId(g);
  for (const [id, who] of c.combatant) {
    if (who.faction !== 'enemy' || isAbsent(g, id) || (c.health.get(id)?.hp ?? 0) <= 0 || !inLight(g, id)) continue;
    const first = !c.bared.has(id) || c.bared.get(id)! < g.frame;
    c.bared.set(id, g.frame + linger);
    const u = c.unseen.get(id);
    if (u) u.revealed = Math.max(u.revealed, linger);
    const br = c.brain.get(id);
    const flushed = br?.state === 'hidden' && !c.fight.has(id) && targetsOf(g, id).includes(me); // (a horror that waits to join another is not in the room yet: brain.ts `waitsToJoin`)
    if (flushed) {
      delete br.lurk;
      rouse(g, id, me);
      br.cooldown = LANTERN_WORK.flushed;
    }
    if (first && (flushed || u || br?.def.params.hide === 'invisible')) g.events.emit('Bared', { entity: id, flushed });
  }
}

/** What the hand is doing at the lantern: the flask goes in, or the hood goes over, on its move's own frame. */
function workLantern(g: Game): void {
  const a = g.ecs.c.actor.get(g.player.id);
  const def = a && moveDef(a);
  if (!a || a.frozen || def?.item === undefined || a.frame !== def.item) return;
  if (def.use === 'lantern') pourLantern(g);
  else if (def.use === 'hood') workHood(g);
}

export function lanternSystem(g: Game, dt: number): void {
  workLantern(g);
  const l = lanternOf(g);
  const def = burning(g);
  if (def === null || l.oil === null || g.cutscene || isSheltered(g) || (g.ecs.c.health.get(hostId(g))?.hp ?? 0) <= 0) return;
  if (burnsFor(l.oil) - l.left >= LANTERN_WORK.learn) learnLanternOil(g, l.oil);
  if (def.mend) mend(g, def.mend, dt);
  if (def.sear && g.frame % def.sear.every === 0) sear(g, def.sear);
  if (def.bare && g.frame % LANTERN_WORK.look === 0) bare(g, def.bare.linger);
  if (def.mind && 'gains' in def.mind) restoreSanity(g, def.mind.gains * dt);
  if (--l.left <= 0) emptyLantern(g);
}
