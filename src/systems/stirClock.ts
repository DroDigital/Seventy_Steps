/**
 * The one clock of both roads (2027-01-02; docs/OUTSIDENESS.md 7.3, 8.5): when something comes to the investigator of itself, every few minutes of play, never twice within a minute, and at
 * no time anybody could name beforehand. On the Tall Man's path it is a limb of his that stirs (limbs.ts); on the other, where he is counted in those he stood by, it is a small black
 * kitten and what comes with it (company.ts). Nobody is on both so far at once (data/standing.ts `most`), so there is one clock, kept in the save, and one rule for how it goes:
 * what the two have apart is their list and their minutes. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, wrapAngle, yawOf, type V3, type XZ } from '../core/geom';
import { COMPANY_KINDS } from '../data/companyStirs';
import { STIR_KINDS, STIRS } from '../data/limbStirs';
import { SIM } from '../data/tuning';
import type { Game } from './components';
import { outsideStage } from './outsideness';
import { hostId } from './seats';
import { standingAt } from './standing';

/** The clock, as the save has it: seconds since the last, and how far on the next is, of how far it is to come. */
export interface Stirring<K extends string = string> { since: number; gone: number; due: number; last: K | null }

/** Begun anew; `chance` (0 to 1) says how long it is to the next, which is the mean of it at a half. */
export const freshClock = <K extends string>(chance: number, last: K | null = null): Stirring<K> => ({ since: 0, gone: 0, due: chance * 2, last });

/** The clock out of a save; undefined where there was none, or it does not read (it begins anew). */
export function stirringFrom(kept: unknown): Stirring | undefined {
  const k = kept as Partial<Stirring> | null | undefined;
  if (!k || ![k.since, k.gone, k.due].every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0)) return undefined;
  const known = ([...STIR_KINDS, ...COMPANY_KINDS] as readonly string[]).includes(k.last!);
  return { since: k.since!, gone: Math.min(2, k.gone!), due: Math.min(2, k.due!), last: known ? k.last! : null };
}

/** The clock a step of play on, at so many minutes to the next in the mean: whether the next is due. */
export function runClock(clock: Stirring, minutes: number): boolean {
  clock.since += 1 / SIM.hz;
  if (clock.since < STIRS.least) return false;
  clock.gone += 1 / (SIM.hz * (minutes * 60 - STIRS.least)); // (the mean less the minute that is always kept; `due` is 1 in the mean)
  return clock.gone >= clock.due;
}

/** Nobody on either road has one: it is put away, and the next time it begins anew. */
export function stopClock(g: Game): void {
  if (g.overworld?.stirring && outsideStage(g) < 3 && standingAt(g) < 2) delete g.overworld.stirring;
}

/** He is in play and his own master, on his feet or in the saddle. */
export function awake(g: Game): boolean {
  const p = g.player;
  const a = g.ecs.c.actor.get(hostId(g));
  return !g.cutscene && p.listening === null && !p.kneeling && !p.falling && !p.knock && !p.helm && !p.fogPass && !p.gatePass && !!a && a.move !== 'death' && (g.ecs.c.health.get(hostId(g))?.hp ?? 0) > 0;
}
/** Time that counts: ...and on his own feet, and nothing in the sky holds its breath (claim.ts). */
export const inPlay = (g: Game): boolean => awake(g) && !g.player.mount.active && !g.overworld?.claiming;

/** Whether anything hunts him near by. */
export function fighting(g: Game, me: V3): boolean {
  const c = g.ecs.c;
  for (const [e, f] of c.fight) if (f.engaged && (c.health.get(e)?.hp ?? 0) > 0) return true;
  for (const [e, br] of c.brain) if (br.state === 'engage' && br.def.archetype !== 'ally' && distXZ(c.transform.get(e)!.pos, me) < STIRS.fight && (c.health.get(e)?.hp ?? 0) > 0) return true;
  return false;
}

/** Degrees to the left of where he faces at which `at` lies, -180 to 180. */
export const leftOf = (me: V3, yaw: number, at: XZ): number => (wrapAngle(yawOf(at.x - me.x, at.z - me.z) - yaw) * 180) / Math.PI;
/** His left, and behind him: where a limb strikes, and where the cat does. */
export const blindSide = (deg: number): boolean => deg >= STIRS.strike.from || deg <= -140;

/** The nearest of a list. */
export function nearestOf(list: Iterable<readonly [Entity, number]>): Entity | null {
  let [best, far]: [Entity | null, number] = [null, Infinity];
  for (const [e, d] of list) if (d < far) [best, far] = [e, d];
  return best;
}
