/**
 * What stands open (2027-01-02; docs/OUTSIDENESS.md 7.3): a foe that a limb of the investigator's has drawn to him, or broken, for the moment in
 * which the next blow of the weapon finds its mark for certain. The limb opens and the weapon kills: nothing but the weapon spends it
 * (keen.ts). Without a limb nothing is ever in here. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { Game } from './components';

const opened = new WeakMap<Game, Map<Entity, number>>();

/** Stands `target` open for `frames` from now. */
export function open(g: Game, target: Entity, frames: number): void {
  let m = opened.get(g);
  if (!m) opened.set(g, (m = new Map()));
  m.set(target, g.frame + frames);
}

/** Whether it stands open now. */
export const isOpen = (g: Game, target: Entity): boolean => (opened.get(g)?.get(target) ?? 0) > g.frame;

/** Spends the opening, if there is one. */
export function takeOpening(g: Game, target: Entity): boolean {
  const was = isOpen(g, target);
  opened.get(g)?.delete(target);
  return was;
}
