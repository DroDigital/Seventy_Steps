/**
 * Whatever lives about the investigator while the thing in the night sky comes up (docs/OUTSIDENESS.md 4.3): it stops where it is, and then, each in its own time and none of them in a
 * hurry, it turns to the southeast and stands. Foes, wanderers, the people of a town (brain.ts, npcLife.ts). And nothing speaks: what there is to be found, told or overheard where he
 * stands waits until it has gone, and a little longer (`speechless`). Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { wrapAngle } from '../core/geom';
import { hash2 } from '../core/rng';
import { CLAIM } from '../data/claimScene';
import { SIM } from '../data/tuning';
import type { Game } from './components';

const STILL = { from: 0.5, until: 3.4, turns: 1.9 } as const; // seconds into the silence at which the first and the last of them turn; radians a second
const AFTER = 9; // seconds after it in which there is nothing but the crickets

const gone = new WeakMap<Game, number>(); // the frame from which on all is as it was

/** It has gone: nothing is said for a little longer. */
export const goesStill = (g: Game): void => void gone.set(g, g.frame + AFTER * SIM.hz);

/** Whether it comes, is there or sings now, and nobody has made a noise against it: whatever lives about him holds still. */
export const holdsStill = (g: Game): boolean => !!g.overworld?.claiming || g.overworld?.singing?.drowned === null;

/** Whether nothing is to be said, found or overheard now, because the thing in the night sky comes, is there, or has only just gone; or because it sings (claimSung.ts), and nobody makes a noise against it. */
export const speechless = (g: Game): boolean => holdsStill(g) || g.frame < (gone.get(g) ?? 0);

/** The yaw a body has now of itself, or null while nothing is coming. */
export function gazeOf(g: Game, id: Entity, yaw: number): number | null {
  const now = g.overworld?.claiming;
  if (!now) return null;
  const since = now.stage === 'scene' ? 9 : now.t - STILL.from - (STILL.until - STILL.from) * hash2(id, 7, 0x5717);
  if (since <= 0) return yaw; // (it has stopped, and listens)
  const off = wrapAngle(CLAIM.bearing - yaw);
  const step = (STILL.turns / SIM.hz) * Math.min(1, since * 1.4) * Math.min(1, 0.08 + Math.abs(off) * 1.3);
  return yaw + Math.min(step, Math.max(-step, off));
}
