/**
 * The horror's measure (2026-11-29; asked: every boss, early optional ones too, "calibrated to provide a consistent challenge without becoming unfair":
 * "high-level players who encounter previously missed optional bosses later in the game tend to defeat them effortlessly ... usually soulslike games don't
 * scale their bosses ever, please find the best solution no matter how drastic"). The horrors do not grow: the investigator is held to the measure of the place a
 * horror waits in. While a horror's fight holds them, their Vigour, Endurance and Might count only to `MEASURE.levels` past what one who came there by the road
 * has (data/bossStanding.ts; a later journey, `JOURNEY_REFERENCE`), and their weapon's reinforcement to `MEASURE.edge` past its standing's: so a horror met late
 * is met as it was made to be, a little more easily for the one who came prepared, and one met early is as hard as it is. Outside a horror's fight every level
 * counts in full. Where two horrors hold them at once, the more generous measure is theirs. Pure: no Three.js.
 */
import type { Entity } from '../core/ecs';
import { story, t } from '../core/i18n';
import { BOSS_STANDING } from '../data/bossStanding';
import { JOURNEY_REFERENCE } from '../data/ngPlusTuning';
import { MEASURE, type LevelId } from '../data/tuning';
import { isAbsent, type Game } from './components';

/** The most each level counts for, and the weapon's reinforcement, in the horror's fight the investigator stands in. */
export interface Measure {
  vigour: number;
  endurance: number;
  might: number;
  edge: number;
  by: Entity; // the horror whose measure it is (the more generous, where two hold them)
}

const STONE_EDGE = 5; // the reinforcement the star-stones alone set: a later journey's horrors are made for a weapon at it (arms.ts STONE_LEVELS)

/** The standing a horror of roster id `id` is made to be met at, on this journey; undefined for a form with none (an unscripted horror's variant). */
function standingOf(g: Pick<Game, 'player'>, id: string): Omit<Measure, 'by'> | undefined {
  if (g.player.cycle > 0) return { ...JOURNEY_REFERENCE, edge: STONE_EDGE };
  const s = BOSS_STANDING[id];
  return s && { vigour: s[0], might: s[1], edge: s[2], endurance: Math.max(0, s[3] - s[0] - s[1]) };
}

/** The measure the investigator is held to now, or null outside a horror's fight. */
export function measureOf(g: Game): Measure | null {
  const c = g.ecs.c;
  let held: Measure | null = null;
  for (const [e, f] of c.fight) {
    if (!f.engaged || c.brain.get(e)?.target !== g.player.id || (c.health.get(e)?.hp ?? 0) <= 0 || isAbsent(g, e)) continue;
    const s = standingOf(g, f.id);
    if (!s) continue;
    const m = { vigour: s.vigour + MEASURE.levels, endurance: s.endurance + MEASURE.levels, might: s.might + MEASURE.levels, edge: s.edge + MEASURE.edge, by: e };
    held = held ? { vigour: Math.max(held.vigour, m.vigour), endurance: Math.max(held.endurance, m.endurance), might: Math.max(held.might, m.might), edge: Math.max(held.edge, m.edge), by: m.might + m.vigour > held.might + held.vigour ? e : held.by } : m;
  }
  return held;
}

/** The levels that count now: the investigator's own, held to the measure in a horror's fight. */
export function heldLevels(g: Game): Record<LevelId, number> {
  const own = g.player.levels, m = measureOf(g);
  return m ? { vigour: Math.min(own.vigour, m.vigour), endurance: Math.min(own.endurance, m.endurance), might: Math.min(own.might, m.might) } : own;
}

/** The reinforcement of the weapon in hand that counts now. */
export function heldEdge(g: Game): number {
  const own = g.player.reinforced[g.player.weapon], m = measureOf(g);
  return m ? Math.min(own, m.edge) : own;
}

const last = new WeakMap<Game, string>(); // what the measure was at the last step: the vitals are set again when it changes

/**
 * Each step: when the measure the investigator is held to changes (a horror's fight begins or ends), their most health and stamina are set again, a wound
 * and a debt kept as shares (levels.ts `refreshVitals`); the first step a horror's measure holds them below their own, it says so.
 */
export function measureSystem(g: Game, refresh: (g: Game) => void): void {
  const m = measureOf(g);
  const held = heldLevels(g), own = g.player.levels;
  const below = !!m && (held.vigour < own.vigour || held.endurance < own.endurance || held.might < own.might || heldEdge(g) < g.player.reinforced[g.player.weapon]);
  const key = m && below ? `${held.vigour}/${held.endurance}/${held.might}/${heldEdge(g)}` : '';
  if (key === (last.get(g) ?? '')) return;
  const was = last.get(g) ?? '';
  last.set(g, key);
  refresh(g);
  if (key && !was) g.events.emit('Notice', { text: t('n.measure', { name: story(g.ecs.c.combatant.get(m!.by)?.name ?? '').toUpperCase() }) });
}
