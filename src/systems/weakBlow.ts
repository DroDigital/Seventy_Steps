/**
 * The one blow that is nobody's move (2027-01-02; docs/OUTSIDENESS.md 7.3, 8.5): what a limb on the investigator strikes of itself, and what a cat does to somebody's face on the other
 * road. One number for both (data/limbStirs.ts `STIRS.strike`), so that neither road can ever have the better of it: 22 hundredths of a light blow with what he has in his hand, no
 * critical strike, nothing off a stance, nothing stopped or given back. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { STIRS } from '../data/limbStirs';
import type { HitDef } from '../data/moves';
import { WEAPONS } from '../data/weapons';
import { edge } from './arms';
import { strike } from './combat';
import type { Game } from './components';
import { hostId } from './seats';
import { strikeAt } from './stance';
import { walled } from './walled';

/** Strikes `target`, if it is still there and within its reach of him: whether it was hit. */
export function weakBlow(g: Game, target: Entity | null): boolean {
  const id = hostId(g);
  const c = g.ecs.c;
  if (target === null || !c.transform.has(target) || (c.health.get(target)?.hp ?? 0) <= 0) return false;
  const { pos } = c.transform.get(id)!;
  const at = strikeAt(g, target, pos);
  if (!at || at.gap > STIRS.strike.reach || walled(g, id, target, pos.y + 1)) return false;
  const light = (WEAPONS[g.player.weapon].moves.light1 as { hit: HitDef }).hit;
  const sharp = edge(g, id);
  const outcome = strike(g, id, target, { damage: light.damage * sharp * STIRS.strike.share, edge: sharp, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false, limb: true }, pos);
  return outcome !== 'dodged' && outcome !== 'blocked';
}
