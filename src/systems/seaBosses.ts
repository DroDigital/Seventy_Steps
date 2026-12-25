/**
 * Dagon and Hydra share Y'ha-nthlei's temple. Their solo scripts must leave a readable opening
 * when played together: the other may begin its wind-up only after the current attack's full
 * recovery and `SEA_BOSSES.rest` more frames of rest. Each boss still keeps its own cooldown, so they take turns
 * without doubling the solo attack rate or taking away the opportunity to counterattack.
 * Lingering pools and marked tentacles keep their own visible warnings during the next turn;
 * removing Dagon's darkness lets those ground patterns remain readable alongside the other boss.
 * 2026-11-29 (asked: the pair was overpowered, "incorporate more mercy periods"): the rest is twice as long, and
 * after every `SEA_BOSSES.breather.after` blows between them both hold back for a breather, `breather.frames`
 * past the last blow's end: the time for a dose, or to come in on one of them.
 */
import type { Entity } from '../core/ecs';
import { distXZ } from '../core/geom';
import { ATTACKS } from '../data/attacks';
import { SEA_BOSSES } from '../data/bossTuning';
import type { AttackId } from '../data/schema';
import { isAbsent, type Actor, type Game } from './components';

const PARTNER: Readonly<Record<string, string>> = { father_dagon: 'mother_hydra', mother_hydra: 'father_dagon' };

/** Whether roster id `id` is one of the sea pair, whose breather is the pair's (2026-12-04: the bands' breath is for the rest, tactics.ts). */
export const seaGod = (id: string): boolean => id in PARTNER;

/** A sea god has begun a blow of its own choosing (tactics.ts; a chain's links are the one blow): it counts toward the pair's breather. */
export function seaStruck(g: Game, id: Entity): void {
  const f = g.ecs.c.fight.get(id);
  if (f && PARTNER[f.id]) f.sig.sea = (f.sig.sea ?? 0) + 1;
}

/** Frames since `actor` finished a blow, or Infinity when what it did last was no blow (a stagger, a parry: an opening). */
const since = (actor: Actor | undefined): number => (actor && actor.move === null && actor.last && ATTACKS[actor.last as AttackId] ? actor.idle : Infinity);

/** Only the living, engaged partner sharing this arena can hold a sea boss's next attack. */
export function seaPartnerBusy(g: Game, id: Entity, target: Entity): boolean {
  const c = g.ecs.c;
  const f = c.fight.get(id);
  const partner = f && PARTNER[f.id];
  if (!f || !partner || target !== g.player.id) return false;
  for (const [other, fight] of c.fight) {
    if (fight.id !== partner || !fight.engaged || isAbsent(g, other) || (c.health.get(other)?.hp ?? 0) <= 0 || c.brain.get(other)?.target !== target) continue;
    const at = c.transform.get(other)?.pos;
    if (!at || distXZ(f.arena, at) > f.arena.radius || distXZ(f.arena, fight.arena) > Math.min(f.arena.radius, fight.arena.radius)) continue;
    const actor = c.actor.get(other);
    if (!actor) continue;
    if (actor.move && ATTACKS[actor.move as AttackId]) return true; // including a vortex and its chained burst
    if (since(actor) < SEA_BOSSES.rest) return true;
    const mine = c.actor.get(id);
    const striking = !!(mine?.move && ATTACKS[mine.move as AttackId]); // a blow of its own begun is the next set's
    const blows = (f.sig.sea ?? 0) + (fight.sig.sea ?? 0); // the breather: a set of blows between them is done, and both rest
    if (!striking && blows > 0 && blows % SEA_BOSSES.breather.after === 0 && Math.min(since(actor), since(mine)) < SEA_BOSSES.breather.frames) return true;
    // A stagger, parry or death is an opening, not an attack. No stored turn survives a reset.
  }
  return false;
}
