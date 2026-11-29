/**
 * The horror's measure (2026-11-29; asked: every boss, early optional ones too, "calibrated to provide a consistent challenge without becoming unfair":
 * "high-level players who encounter previously missed optional bosses later in the game tend to defeat them effortlessly ... usually soulslike games don't
 * scale their bosses ever, please find the best solution no matter how drastic"). The horrors do not grow: the investigator is held to the measure of the place a
 * horror waits in. While a horror's fight holds them, the levels they have bought count only to `MEASURE.levels` an attribute more, in all, than one who came
 * there by the road has (data/bossStanding.ts; a later journey, `JOURNEY_REFERENCE`), however they were spent: past that, a level is taken from the attribute
 * furthest past the road's, so a build keeps its shape (2026-11-29, later: each attribute was held on its own, and a build of more Might than the road's was
 * weaker in every horror's fight than an even one of as many levels). Their weapon's star-stones count to `MEASURE.edge` past its standing's reinforcement,
 * and a shard of the Shining Trapezohedron's level counts in full where the road's own weapon has its five star-stones (on the first journey from the
 * tenth horror on; on a later journey always): it is the land's secrets' reward, the step past the road's +5, not a way for one who comes late past the
 * first horrors, before whom the weapon it is set on could not yet be had (2026-11-29, last). So a horror met late is met as it was made to be, a little
 * more easily for the one who came prepared, and one met early is as hard as it is. Outside a horror's fight every level counts in full. Where two horrors hold
 * them at once, the more generous measure is theirs. Pure: no Three.js.
 */
import type { Entity } from '../core/ecs';
import { story, t } from '../core/i18n';
import { BOSS_STANDING } from '../data/bossStanding';
import { JOURNEY_REFERENCE } from '../data/ngPlusTuning';
import { LEVELS, MEASURE, REINFORCE, type LevelId } from '../data/tuning';
import { isAbsent, type Game } from './components';

const IDS = Object.keys(LEVELS) as LevelId[];
const STONES = REINFORCE.cost.length; // the levels set with star-stones (arms.ts STONE_LEVELS); a later journey's horrors are made for a weapon at them

/** The most levels past the road's that count in a horror's fight, however they are spent. */
export const MEASURE_LEVELS = MEASURE.levels * IDS.length;

/** What the investigator is held to in the horror's fight they stand in. */
export interface Measure {
  standing: Readonly<Record<LevelId, number>>; // what one who came there by the road has
  levels: number; // the most levels bought that count, however spent: the standing's and `MEASURE_LEVELS` more
  stones: number; // the most of the weapon's star-stone levels that count
  shards: boolean; // whether its shards' levels count, in full: where the road's own weapon has its five star-stones
  by: Entity; // the horror whose measure it is (the more generous, where two hold them)
}

const total = (levels: Readonly<Record<LevelId, number>>): number => IDS.reduce((n, id) => n + levels[id], 0);

/** The standing a horror of roster id `id` is made to be met at, on this journey; undefined for a form with none (an unscripted horror's variant). */
function standingOf(g: Pick<Game, 'player'>, id: string): Omit<Measure, 'levels' | 'by'> | undefined {
  if (g.player.cycle > 0) return { standing: JOURNEY_REFERENCE, stones: STONES, shards: true };
  const s = BOSS_STANDING[id];
  return s && { standing: { vigour: s[0], might: s[1], endurance: Math.max(0, s[3] - s[0] - s[1]) }, stones: Math.min(STONES, s[2] + MEASURE.edge), shards: s[2] >= STONES };
}

/** The measure the investigator is held to now, or null outside a horror's fight. */
export function measureOf(g: Game): Measure | null {
  const c = g.ecs.c;
  let held: Measure | null = null;
  for (const [e, f] of c.fight) {
    if (!f.engaged || c.brain.get(e)?.target !== g.player.id || (c.health.get(e)?.hp ?? 0) <= 0 || isAbsent(g, e)) continue;
    const s = standingOf(g, f.id);
    if (!s) continue;
    const m: Measure = { ...s, levels: total(s.standing) + MEASURE_LEVELS, by: e };
    held = !held ? m : { ...(m.levels > held.levels ? m : held), stones: Math.max(held.stones, m.stones), shards: held.shards || m.shards };
  }
  return held;
}

/**
 * Levels bought `own`, held to `most` in all: while they are over it, a level is taken from the attribute furthest past `standing` (the first in the
 * attributes' order where two are as far), so a build keeps its shape, and no attribute is taken below the road's.
 */
export function heldTo(own: Readonly<Record<LevelId, number>>, standing: Readonly<Record<LevelId, number>>, most: number): Record<LevelId, number> {
  const held = { ...own };
  for (let over = total(held) - most; over > 0; over--) {
    let at: LevelId | undefined, far = 0;
    for (const id of IDS) if (held[id] - standing[id] > far) [at, far] = [id, held[id] - standing[id]];
    if (!at) break; // nothing is past the road's (most is never below the road's own total)
    held[at]--;
  }
  return held;
}

/** The levels that count now: the investigator's own, held to the measure in a horror's fight. */
export function heldLevels(g: Game): Record<LevelId, number> {
  const own = g.player.levels, m = measureOf(g);
  return m ? heldTo(own, m.standing, m.levels) : own;
}

/** The reinforcement of the weapon in hand that counts now: its star-stones' levels, held to the measure in a horror's fight, and its shards', in full where the measure lets them count. */
export function heldReinforcement(g: Game): { stones: number; shards: number } {
  const own = g.player.reinforced[g.player.weapon], m = measureOf(g);
  const stones = Math.min(own, STONES);
  return { stones: m ? Math.min(stones, m.stones) : stones, shards: m && !m.shards ? 0 : Math.max(0, own - STONES) };
}

const last = new WeakMap<Game, string>(); // what the measure was at the last step: the vitals are set again when it changes

/**
 * Each step: when the measure the investigator is held to changes (a horror's fight begins or ends), their most health and stamina are set again, a wound
 * and a debt kept as shares (levels.ts `refreshVitals`); the first step a horror's measure holds them below their own, it says so.
 */
export function measureSystem(g: Game, refresh: (g: Game) => void): void {
  const m = measureOf(g);
  const held = heldLevels(g), own = g.player.levels, edge = heldReinforcement(g);
  const below = !!m && (IDS.some((id) => held[id] < own[id]) || edge.stones + edge.shards < g.player.reinforced[g.player.weapon]);
  const key = m && below ? `${held.vigour}/${held.endurance}/${held.might}/${edge.stones}/${edge.shards}` : '';
  if (key === (last.get(g) ?? '')) return;
  const was = last.get(g) ?? '';
  last.set(g, key);
  refresh(g);
  if (key && !was) g.events.emit('Notice', { text: t('n.measure', { name: story(g.ecs.c.combatant.get(m!.by)?.name ?? '').toUpperCase() }) });
}
