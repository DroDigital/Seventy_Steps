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
import { JOURNEY_REFERENCE } from '../data/ngPlusTuning';
import { MEASURE, REAGENT } from '../data/tuning';
import { edgeAt, STONE_LEVELS } from './arms';
import type { Game } from './components';
import { healthAt, mightAt, staminaAt, staminaRegen } from './levelWorth';
import { metAs } from './threat';

/** What a person has where a horror is met. */
interface Standing {
  health: number;
  force: number; // the weight Might and the weapon's reinforcement give a blow
  stamina: number; // the whole of their breath...
  breath: number; // ...and what of it they regain a second
  doses: number;
}

/** The standing a horror of roster id `id` is made to be met at, on this journey; undefined for one with none. */
function standingOf(g: Pick<Game, 'player'>, id: string): Standing | undefined {
  if (g.player.cycle > 0) return { health: healthAt(JOURNEY_REFERENCE.vigour), force: mightAt(JOURNEY_REFERENCE.might) * edgeAt(STONE_LEVELS), stamina: staminaAt(JOURNEY_REFERENCE.endurance), breath: staminaRegen(JOURNEY_REFERENCE.endurance), doses: REAGENT.maxDoses };
  const s = BOSS_STANDING[metAs(id) ?? ''];
  return s && { health: healthAt(s[0]), force: mightAt(s[1]) * edgeAt(s[2]), stamina: staminaAt(s[3] - s[0] - s[1]), breath: staminaRegen(s[3] - s[0] - s[1]), doses: s[4] };
}

/** `x` times what the standing has, as it counts: in full up to it, and at a falling rate past it, never `most` more. */
export const counted = (x: number, most: number): number => (x <= 1 ? x : 1 + most * (1 - Math.exp(-(x - 1) / most)));

/** The share of their blows' weight that counts against the horror `target`, or a servant it has called up (1 for anything else). */
export function givenShare(g: Game, target: Entity): number {
  const f = g.ecs.c.fight.get(target) ?? g.ecs.c.fight.get(g.ecs.c.minion.get(target) ?? target);
  const s = f && standingOf(g, f.id);
  if (!s) return 1;
  const x = (mightAt(g.player.levels.might) * edgeAt(g.player.reinforced[g.player.weapon])) / s.force;
  return counted(x, MEASURE.force) / x;
}

/** The share of `mine` that counts while a horror's fight holds the investigator (1 outside one; the more generous horror's where two do). */
function heldTo(g: Game, mine: number, theirs: (s: Standing) => number, most: number): number {
  let share = 0;
  for (const f of g.ecs.c.fight.values()) {
    const s = f.engaged ? standingOf(g, f.id) : undefined;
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
    const s = f.engaged ? standingOf(g, f.id) : undefined;
    if (!s) continue;
    const drunk = ((f.drunk ??= {})[g.player.id] = (f.drunk[g.player.id] ?? 0) + 1);
    share = Math.min(share, MEASURE.dose ** Math.max(0, drunk - s.doses));
  }
  return share;
}
