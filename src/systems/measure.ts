/**
 * What one has past a horror's standing counts less and less in its fight (docs/REBALANCE.md, rule 5; asked, 2026-12-19: one who has levelled or
 * reinforced the cane finds a horror "more manageable", but never so much that it falls to blows struck without dodging). A horror does not grow
 * with the investigator. It is made to be met with the levels, the weapon and the doses of its standing (data/bossStanding.ts); what is past them
 * still adds, the first of it nearly in full, toward a most (`MEASURE`). It is felt in the blows given and taken, in what an act takes of the breath
 * and in how soon that comes back: the bars on the screen are the investigator's own. Outside a horror's fight everything counts in full. (A softer form of 2026-11-29's measure, which cut the levels off.)
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { BOSS_STANDING } from '../data/bossStanding';
import { MEASURE } from '../data/tuning';
import { edgeAt } from './arms';
import type { Game } from './components';
import { gunEdge } from './gun';
import { healthAt, mightAt, staminaAt, staminaRegen } from './levelWorth';
import { metAs } from './threat';

/** What a person has where a horror is met. */
interface Standing {
  health: number;
  might: number; // the weight Might gives a blow...
  edge: number; // ...the weapon's reinforcement one struck with it...
  gun: number; // ...and the revolver's own levels a shot
  stamina: number; // the whole of their breath...
  breath: number; // ...and what of it they regain a second
  doses: number;
}

/** The standing a horror of roster id `id` is made to be met at, on every journey; undefined for one with none. */
function standingOf(id: string): Standing | undefined {
  const s = BOSS_STANDING[metAs(id) ?? ''];
  return s && { health: healthAt(s[0]), might: mightAt(s[1]), edge: edgeAt(s[2]), gun: gunEdge(s[5]), stamina: staminaAt(s[3] - s[0] - s[1]), breath: staminaRegen(s[3] - s[0] - s[1]), doses: s[4] };
}

/** `x` times what the standing has, as it counts: in full up to it, and at a falling rate past it, never `most` more. */
export const counted = (x: number, most: number): number => (x <= 1 ? x : 1 + most * (1 - Math.exp(-(x - 1) / most)));

/**
 * The share of a blow's weight that counts against the horror `target`, or a servant it has called up (1 for anything else). `edge`: what the
 * weapon's reinforcement gave that blow, or the revolver's own levels gave the `shot` it is. One they gave nothing (a flask, a pool that burns, the
 * Alert's ram) is measured by Might alone: a cane made better takes nothing from it, nor from a shot.
 */
export function givenShare(g: Game, target: Entity, edge?: number, shot = false): number {
  const f = g.ecs.c.fight.get(target) ?? g.ecs.c.fight.get(g.ecs.c.minion.get(target) ?? target);
  const s = f && standingOf(f.id);
  if (!s) return 1;
  const x = (mightAt(g.player.levels.might) / s.might) * (edge === undefined ? 1 : edge / (shot ? s.gun : s.edge));
  return counted(x, MEASURE.force) / x;
}

/** The share of `mine` that counts while a horror's fight holds the investigator (1 outside one; the more generous horror's where two do). */
function heldTo(g: Game, mine: number, theirs: (s: Standing) => number, most: number): number {
  let share = 0;
  for (const f of g.ecs.c.fight.values()) {
    const s = f.engaged ? standingOf(f.id) : undefined;
    if (!s) continue;
    const x = mine / theirs(s);
    share = Math.max(share, counted(x, most) / x);
  }
  return share || 1;
}

/** How much more a foe's blow weighs on the investigator in a horror's fight. */
export const takenShare = (g: Game): number => 1 / heldTo(g, healthAt(g.player.levels.vigour), (s) => s.health, MEASURE.health);

/** How much more of their stamina an act of theirs, a run or a blow on their guard takes in a horror's fight: a bar twice as long is not twice the blows struck without a breath. */
export const spentShare = (g: Game): number => 1 / heldTo(g, staminaAt(g.player.levels.endurance), (s) => s.stamina, MEASURE.breath);

/** What the stamina they regain is times in a horror's fight: less, for all their Endurance, but as much more as an act then takes of it. */
export const breathShare = (g: Game): number => heldTo(g, staminaRegen(g.player.levels.endurance), (s) => s.breath, MEASURE.breath) * spentShare(g);

/**
 * A dose is taken: the share of its healing that takes. In a horror's fight, those past its standing's own heal a third as much each time (`MEASURE.dose`):
 * the body grows used to the Reagent.
 */
export function doseShare(g: Game): number {
  let share = 1;
  for (const f of g.ecs.c.fight.values()) {
    const s = f.engaged ? standingOf(f.id) : undefined;
    if (!s) continue;
    const drunk = ((f.drunk ??= {})[g.player.id] = (f.drunk[g.player.id] ?? 0) + 1);
    share = Math.min(share, MEASURE.dose ** Math.max(0, drunk - s.doses));
  }
  return share;
}
