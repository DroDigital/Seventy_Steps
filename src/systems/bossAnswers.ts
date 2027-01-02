/**
 * A horror answers greed (data/bossAnswers.ts). The blades' blows it takes since its own last are counted, and at its patience's end its wait is
 * over (tactics.ts); so it is, by chance, when a dose is drunk in its reach. What it strikes then is a blow of its own, leaning to the quick
 * (attackChoice.ts), with the whole wind-up shown, and never out of a recovery: that always plays to its end. A stance broken or a wind-up
 * parried is an opening earned, and nothing struck in it counts. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { ANSWER, ANSWERS, type Answers } from '../data/bossAnswers';
import { bandOf } from '../data/bossPunish';
import type { Game } from './components';
import { standingPilots } from './seats';
import { planGap } from '../world/storeys';

const DRINKING: readonly (string | null)[] = ['inject', 'drink'];
const EARNED: readonly (string | null)[] = ['stagger', 'parried'];

const SAME = 12; // frames the beginning of one dose may seem to move by, while a blow's stop holds the hand

const answersOf = (id: string): Answers | undefined => {
  const band = bandOf(id);
  return band && ANSWERS[band];
};

/** A blade's blow has landed on a horror: one more toward its patience, unless its opening was earned. */
export function countBlow(g: Game, target: Entity): void {
  const f = g.ecs.c.fight.get(target);
  if (f?.engaged && !EARNED.includes(g.ecs.c.actor.get(target)!.move)) f.pressed = (f.pressed ?? 0) + 1;
}

/** Whether its patience is out (a companion's blows count with the investigator's, so it is as long again for two). */
export function outOfPatience(g: Game, id: Entity): boolean {
  const f = g.ecs.c.fight.get(id);
  const by = f && answersOf(f.id);
  return !!by && (f.pressed ?? 0) >= by.patience * standingPilots(g).length;
}

/** Whether `target` is drinking a dose that the horror answers: decided once for each, as it is first seen. */
export function answersDose(g: Game, id: Entity, target: Entity): boolean {
  const c = g.ecs.c;
  const f = c.fight.get(id);
  const by = f && answersOf(f.id);
  const a = c.actor.get(target);
  if (!by || !a || !DRINKING.includes(a.move)) return false;
  const began = g.frame - a.frame;
  if (f.dose?.by !== target || began > f.dose.began + SAME) {
    const gap = planGap(g.world, c.transform.get(id)!.pos, c.transform.get(target)!.pos, c.body.get(id)?.height) - (c.body.get(id)?.radius ?? 0);
    f.dose = { by: target, began, answered: gap <= ANSWER.reach && g.rng() < by.dose };
  }
  return f.dose.answered;
}
