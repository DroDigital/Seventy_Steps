/**
 * What a realm or a horror asks, against what the investigator has (2026-11-28; asked: a player "potentially entering areas that
 * exceed their skill level"). The balance model already knows the Vigour and Might a person has when each horror is met
 * (data/bossStanding.ts, written by the audit): nothing ever said so to the player. A standing is those two together; the
 * investigator's is what they have bought. A horror is read against its own; a realm against the weakest horror that holds its seal
 * (data/regions.ts `bosses`), or, where none has a standing, the first horror of its ring (data/journey.ts `REALM_RING`).
 * The grades are `within`, `hard` and `beyond` (`THREAT`); the words for them are the interface's (`threat.*`). Pure: no Three.js.
 */

import { BOSS_STANDING } from '../data/bossStanding';
import { REALM_RING } from '../data/journey';
import { getEntity } from '../data/registry';
import { getRegion } from '../data/regions';
import { THREAT } from '../data/tuning';
import type { Game } from './components';
import { sealBroken } from './sealCount';

export type Grade = 'within' | 'hard' | 'beyond';
const RANK: Readonly<Record<Grade, number>> = { within: 0, hard: 1, beyond: 2 };

const told = (id: string): number | null => {
  const s = BOSS_STANDING[id];
  return s ? s[0] + s[1] : null;
};

/** The ring a horror belongs to: the first its realms are met in (as the balance model has it). */
const ringOf = (id: string): number => Math.min(...(getEntity(id)?.regions ?? []).map((r) => REALM_RING[r] ?? Infinity));

let rings: Map<number, string> | null = null;

/** The first horror of a ring, or null where the ring has none. */
function ringFirst(ring: number): string | null {
  if (!rings) {
    rings = new Map();
    for (const id of Object.keys(BOSS_STANDING)) {
      const k = ringOf(id);
      if (Number.isFinite(k) && told(id)! < (told(rings.get(k) ?? '') ?? Infinity)) rings.set(k, id);
    }
  }
  return rings.get(ring) ?? null;
}

/** The horror whose standing `id` is met at: its own, else its ring's first (a boss form of an ordinary creature has none of its own). */
export const metAs = (id: string): string | null => (BOSS_STANDING[id] ? id : ringFirst(ringOf(id)));

/** The standing the first horror of a ring is met at, or null where the ring has none. */
const ringDepth = (ring: number): number | null => told(ringFirst(ring) ?? '');

/** The investigator's standing: the Vigour and Might they have bought. */
export const standing = (g: Pick<Game, 'player'>): number => g.player.levels.vigour + g.player.levels.might;

/** The standing a horror is met at: its own, else its ring's (a boss form of an ordinary creature has none of its own). */
export const horrorStanding = (id: string): number | null => told(metAs(id) ?? '');

const depths = new Map<string, number | null>();

/** A realm's depth: the standing of the weakest horror that holds its seal; else of the weakest that haunts it; else its ring's. Null for a realm with no horror and no ring (the Stairs of Slumber). */
export function realmDepth(region: string): number | null {
  if (!depths.has(region)) depths.set(region, depthOf(region));
  return depths.get(region)!;
}

function depthOf(region: string): number | null {
  const seal = (getRegion(region)?.bosses ?? []).map(told).filter((s): s is number => s !== null);
  if (seal.length) return Math.min(...seal);
  const haunts = Object.keys(BOSS_STANDING).filter((id) => getEntity(id)?.regions.includes(region)).map((id) => told(id)!);
  if (haunts.length) return Math.min(...haunts);
  return region in REALM_RING ? ringDepth(REALM_RING[region]) : null;
}

const gradeOf = (gap: number, band: { hard: number; beyond: number }): Grade => (gap > band.beyond ? 'beyond' : gap > band.hard ? 'hard' : 'within');

/** How a horror stands to the investigator now (null: it has no standing to read). */
export function horrorGrade(g: Pick<Game, 'player'>, id: string): Grade | null {
  const s = horrorStanding(id);
  return s === null ? null : gradeOf(s - standing(g), THREAT.horror);
}

/** How a realm stands to the investigator now: null where it has no depth, or once its seal is broken (they have met what it asks). */
export function landGrade(g: Pick<Game, 'player' | 'overworld'>, region: string): Grade | null {
  const d = realmDepth(region);
  return d === null || sealBroken(g, region) ? null : gradeOf(d - standing(g), THREAT.land);
}

/** The gravest of some grades (null: none to read). */
export const gravest = (grades: readonly (Grade | null)[]): Grade | null =>
  grades.reduce<Grade | null>((a, b) => (b && (!a || RANK[b] > RANK[a]) ? b : a), null);

/** How the horrors behind a fog stand to the investigator: the gravest of those not yet slain (a fog's `spawns` are `boss:<id>`). */
export const fogGrade = (g: Pick<Game, 'player' | 'overworld'>, spawns: readonly string[]): Grade | null =>
  gravest(spawns.filter((s) => !g.overworld?.slain.has(s)).map((s) => horrorGrade(g, s.replace(/^boss:/, ''))));

/** Whether a grade is worth saying (one within their strength is not). */
export const grave = (grade: Grade | null): grade is 'hard' | 'beyond' => grade === 'hard' || grade === 'beyond';
