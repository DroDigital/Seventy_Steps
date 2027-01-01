/**
 * The great adversaries of a game as the player sees them, in a test that draws nothing: the living bodies the picture and the simulation share
 * (render/models/livingBodies.ts), their models read from their files.
 */

import { livingBodies, type LivingBodies } from '../src/render/models/livingBodies';
import type { Game } from '../src/systems/components';
import { holdAsDrawn } from '../src/systems/drawnPose';
import { loadedOf } from './lifeRig';

const played = new WeakMap<Game, LivingBodies>();

/** The bodies of `g` as its picture has them. */
export function picturesOf(g: Game): LivingBodies {
  let p = played.get(g);
  if (!p) played.set(g, (p = livingBodies(g, loadedOf)));
  return p;
}

/** From now on the investigator of `g` is held off where they are drawn, as in the game with its models loaded; without this, by their clips, as where they are not. */
export const asDrawn = (g: Game): void => holdAsDrawn(g, picturesOf(g));
