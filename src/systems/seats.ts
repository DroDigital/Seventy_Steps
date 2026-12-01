/**
 * The hands at the controls (2026-11-30, local co-op): the investigator's, and a companion's while one has been called (coop.ts).
 * Much of the game reads "the investigator" as `g.player`; the companion's hand is a `Pilot` of its own, and `asSeat` runs a piece of
 * the game with it in the investigator's place (its controls, its blows' weight, its revolver, its lock), so that piece is written once.
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { COOP } from '../data/coopTuning';
import type { Game, Pilot } from './components';

/** The host's body: the investigator's, even while the companion's hand is the game's. */
export const hostId = (g: Pick<Game, 'player' | 'coop'>): Entity => g.coop?.host.id ?? g.player.id;

/** Whether `id` is the companion's body. */
export const isCompanion = (g: Pick<Game, 'coop'>, id: Entity | null | undefined): boolean => !!g.coop && id === g.coop.seat.id;

/** The hand that moves `id`: the host's, the companion's, or none (a creature, a person, a thing). */
export function pilotOf(g: Pick<Game, 'player' | 'coop'>, id: Entity | null | undefined): Pilot | undefined {
  if (id === null || id === undefined) return undefined;
  if (g.coop) return id === g.coop.host.id ? g.coop.host : id === g.coop.seat.id ? g.coop.seat : undefined;
  return id === g.player.id ? g.player : undefined;
}

/** Whether `id` is moved by a hand at the controls. */
export const isPilot = (g: Pick<Game, 'player' | 'coop'>, id: Entity | null | undefined): boolean => pilotOf(g, id) !== undefined;

/** Who is owed for what `id` does: a companion's kill is the host's (its Echoes go to the one purse). */
export const creditOf = (g: Pick<Game, 'player' | 'coop'>, id: Entity | null): Entity | null => (isCompanion(g, id) ? hostId(g) : id);

/** Runs `fn` with the companion's hand as the investigator's, when `id` is the companion's body; else as it is. */
export function asSeat<T>(g: Game, id: Entity | null | undefined, fn: () => T): T {
  const c = g.coop;
  if (!c || id !== c.seat.id || g.player === c.seat) return fn();
  g.player = c.seat;
  g.lock = c.lock;
  try {
    return fn();
  } finally {
    g.player = c.host;
    g.lock = c.hostLock;
  }
}

/** The bodies at the controls that are standing in the world now: the host always, the companion unless it is struck down, away or aboard. */
export function standingPilots(g: Game): Entity[] {
  const out = [hostId(g)];
  const c = g.coop;
  if (c && c.downed <= 0 && c.away <= 0 && !c.aboard) out.push(c.seat.id);
  return out;
}

/** What share of a blow a foe takes while a companion stands with the investigator: a horror's less, a lesser foe's a little less (COOP). */
export function coopTakes(g: Game, target: Entity): number {
  const c = g.coop;
  if (!c || c.away > 0 || g.ecs.c.combatant.get(target)?.faction !== 'enemy') return 1;
  return g.ecs.c.fight.has(target) ? COOP.horrorTakes : COOP.foeTakes;
}
