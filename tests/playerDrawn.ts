/** The investigator as the game draws him (render/actorViews.ts), moved on a frame at a time by hand: for the tests that read off his figure what he has, and where. */

import * as THREE from 'three';
import { SIM } from '../src/data/tuning';
import { armedMoves, type WeaponId } from '../src/data/weapons';
import { createActorViews } from '../src/render/actorViews';
import type { Figure } from '../src/render/figures';
import { place, scriptedGame } from './helpers';

/** He stands with the weapon, `fresh` from a blow with it (and so still on his guard, the sword-cane's blade drawn) or at his ease. */
export function drawn(weapon: WeaponId, fresh = false): { f: Figure; step: (move: string | null, frame?: number) => void } {
  const { g, player } = scriptedGame();
  for (const id of g.ecs.c.model.keys()) if (id !== player) g.ecs.c.model.delete(id);
  place(g, player, 0, 0, 0);
  const a = g.ecs.c.actor.get(player)!;
  g.player.weapon = weapon;
  a.moves = armedMoves(weapon);
  const views = createActorViews(new THREE.Scene(), g);
  let time = 0;
  const step = (move: string | null, frame = 0): void => {
    [a.move, a.frame] = [move, frame];
    views.update(0, (time += 1 / SIM.hz));
  };
  if (fresh) for (let i = 0; i < a.moves.light1.frames; i++) step('light1', i);
  for (let i = 0; i < 30; i++) step(null);
  const f = new Map(views.figures()).get(player)!;
  return { f, step };
}
