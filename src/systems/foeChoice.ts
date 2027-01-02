/**
 * How a standard enemy with blows of its own chooses (2026-12-02; docs/CREATURE_MODELS.md §10: "its brain uses them sensibly: by distance,
 * never the same twice running, ranged blows taking turns in a pack"; data/foeMoves.ts). By distance: only a blow whose bracket holds the
 * distance is struck, and where a blow at close quarters fits, one from afar weighs less (`RANK.afarLean`): a body that can reach its prey
 * mostly does. Never the same twice running: the blow it struck last is left out (one that cannot move may repeat itself rather than stand
 * mute, and so may a swarm, whose one blow is its many jaws: 2026-12-02, its exception in tests/foeMovesets.test.ts). From afar only
 * in its turn: tactics.ts says, when asked (`shoot`), whether a blow from afar may begin now, which is never into an opening, never while
 * another of the pack's is under way or `RANK.afarGap` behind it, and never without a clear line to its prey; one waiting its turn out of
 * reach (`only`) strikes nothing else. Creatures on the shared blows choose as they did (attackChoice.ts).
 * Pure: no Three.js.
 */

import type { Rng } from '../core/rng';
import type { AttackChoice, BrainDef } from '../data/archetypes';
import { ATTACKS } from '../data/attacks';
import { isFoeBlow } from '../data/bossMoves';
import { fromAfar } from '../data/foePace';
import { RANK } from '../data/tuning';
import { fits } from './attackChoice';

/** Whether `move` is a standard enemy's own blow from afar (a thrown thing, a bolt, a cry): the ones that take turns in a pack. */
export const isAfar = (move: string): boolean => isFoeBlow(move) && fromAfar(ATTACKS[move as keyof typeof ATTACKS]);

/** Whether one of its blows from afar fits `d` metres. */
export const afarFits = (def: BrainDef, d: number): boolean => def.attacks.some((a) => isAfar(a.move) && fits(a, d, def.params.mobile));

/**
 * Whether a creature works from where it stands off (a caster, a Mi-Go, a mind-thief): it strikes from afar, and no blow of its hands reaches out to
 * the ring it keeps. One whose hands do (a skirmisher, a thing that swoops) darts in between its shots.
 */
export const keepsOff = (def: BrainDef): boolean =>
  def.attacks.some((a) => isAfar(a.move)) && def.attacks.every((a) => isAfar(a.move) || a.range[1] < def.params.range[0]);

/** What bears on the choice besides the distance. */
export interface OwnTurn {
  last?: string; // the blow it struck last
  only: boolean; // it waits its turn out of reach of its prey: nothing but a blow from afar
  spared?: boolean; // it may not take hold of its prey now (grabTurns.ts; `def` comes without its grabs)
  shoot: () => boolean; // whether a blow from afar may begin now (asked only if one fits the distance)
}

/** The blow a standard enemy with blows of its own strikes from `d` metres; null when none may be struck now. */
export function chooseOwn(def: BrainDef, d: number, rng: Rng, mobile: boolean, turn: OwnTurn): string | null {
  const fitting = def.attacks.filter((a) => fits(a, d, mobile));
  const reach = fitting.length || !turn.spared ? fitting : def.attacks.filter((a) => d <= a.range[1]); // (2027-01-02: where its hands had nothing but the grab, it strikes from here what it likes from farther)
  const may = reach.some((a) => isAfar(a.move)) && turn.shoot();
  const fit = reach.filter((a) => (isAfar(a.move) ? may : !turn.only));
  const fresh = fit.filter((a) => a.move !== turn.last);
  const again = !mobile || def.archetype === 'swarm'; // (one that cannot move, and a swarm, whose many jaws are one blow, strike again rather than stand mute)
  const pool = fresh.length || !again ? fresh : fit;
  const near = pool.some((a) => !isAfar(a.move));
  const weight = (a: AttackChoice): number => a.weight * (near && isAfar(a.move) ? RANK.afarLean : 1);
  let roll = rng() * pool.reduce((sum, a) => sum + weight(a), 0);
  for (const a of pool) if ((roll -= weight(a)) < 0) return a.move;
  return null;
}
