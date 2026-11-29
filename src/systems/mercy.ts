/**
 * The mercy after a blow lands (2026-11-29; asked: "ensure encounters remain challenging without becoming excessively frustrating, as
 * human performance typically falls short of the bot's capabilities"). A horror whose blow lands on the investigator waits, once that
 * blow is done, at least its band's longest gap and its band's `mercy` more before it strikes again (data/bossPunish.ts), and so does
 * every other horror fighting them in the same arena (the sea pair): one mistake buys the time to rise, roll clear or take a dose,
 * not the next blow. A blow guarded, parried or slipped earns nothing; the lingering ticks of a pool or the void earn nothing. Pure: no Three.js.
 */
import type { Entity } from '../core/ecs';
import { distXZ } from '../core/geom';
import { bandOf, PUNISH } from '../data/bossPunish';
import { BOSS } from '../data/tuning';
import type { Game } from './components';

/** The frames a horror of roster id `id` holds its next blow for once one of its blows has landed. */
export const mercyFor = (id: string): number => {
  const band = bandOf(id);
  return band ? PUNISH[band].gap[1] + PUNISH[band].mercy : BOSS.gap[1] + BOSS.mercy;
};

/** A blow of `attacker`'s has landed on the investigator: it, and those fighting beside it, give them their breath. */
export function spare(g: Game, attacker: Entity): void {
  const c = g.ecs.c;
  const f = c.fight.get(attacker);
  if (!f?.engaged) return; // a lesser foe, a servant or an unwoken horror owes no one a pause
  const hold = mercyFor(f.id);
  for (const [other, fight] of c.fight) {
    const br = c.brain.get(other);
    if (!br || !fight.engaged || br.target !== g.player.id) continue;
    if (other !== attacker && distXZ(fight.arena, f.arena) > Math.min(fight.arena.radius, f.arena.radius)) continue; // a horror of another fight
    br.cooldown = Math.max(br.cooldown, other === attacker ? hold : mercyFor(fight.id));
  }
}
