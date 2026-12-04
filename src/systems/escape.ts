/**
 * No true combos (2026-12-04; it replaces 2026-11-29's mercy, docs/DECISIONS.md). A foe's blow that staggers the investigator takes
 * their hands for the stagger; until it is over and `ESCAPE.after` frames more, no foe's blow and no pool's tick lands on them: the
 * time to see what comes and begin a roll, whose i-frames begin on its second frame. A blow that only hurts takes nothing from their
 * hands and buys nothing, and a horror goes on with its pattern: the mercy that held every horror of a fight its longest gap and more
 * after any blow landed made a mistake cost nothing but the blow, and left no follow-up to fear. A guard broken is the price of
 * guarding what should have been rolled, and buys nothing either. Pure: no Three.js.
 */
import type { Entity } from '../core/ecs';
import { REACTIONS } from '../data/moves';
import { ESCAPE } from '../data/tuning';
import type { Game } from './components';
import { pilotOf } from './seats';

/** Whether a foe's blow (or a pool's tick) passes `target` by now: they are staggered by one, or just rising from it. */
export const escaping = (g: Game, target: Entity): boolean => (pilotOf(g, target)?.escape ?? 0) > g.frame;

/** A foe's blow has staggered `target` (a hand at the controls), held `hitstop` frames as it lands: they escape what follows it. */
export function ward(g: Game, target: Entity, hitstop: number): void {
  const pilot = pilotOf(g, target);
  if (pilot) pilot.escape = g.frame + hitstop + REACTIONS.stagger.frames + ESCAPE.after;
}
