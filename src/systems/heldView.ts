/**
 * Where the camera goes while something has the investigator in its hands (2027-01-02, docs/AFFLICTIONS.md §5). Three metres behind him, his own back hides one of his height that has him by the throat; and
 * three metres behind one whom Cthulhu has picked up is the inside of Cthulhu. So the lens steps to the side of the two of them, and from one far taller it draws back and swings round until it looks past
 * him at what has him. Within that the hand still turns it. A lock on another of them does not
 * hold the lens meanwhile, or it would look away from what has him, from within it where that is a giant (systems/game.ts `cameraSystem`).
 * When he is out of its grip the boom comes in, and a lock turns the lens back onto its foe; without one it stays as it is, with that foe in the picture.
 */

import { clamp, yawOf } from '../core/geom';
import { GRIPS, HOLD } from '../data/grips';
import type { Swing } from './camera';
import type { Game } from './components';

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** How far one `height` metres tall stands over him: 0..1. */
export const looms = (height: number): number => smooth(clamp((height - HOLD.view.tall[0]) / (HOLD.view.tall[1] - HOLD.view.tall[0]), 0, 1));

/** The camera's part in a hold, this step: how much longer its boom is, and the way it is to look. */
export function heldView(g: Game, dt: number): { longer: number; swing: Swing | null } {
  const { beside, back, aside, swings, eases } = HOLD.view;
  const { transform, body } = g.ecs.c;
  const held = g.player.held;
  const by = held?.by;
  const round = (held && GRIPS[held.move]?.beside) ?? beside[1];
  const [me, it] = [transform.get(g.player.id)!.pos, by === undefined ? undefined : transform.get(by)?.pos];
  const k = it ? looms(body.get(by!)?.height ?? 0) : 0;
  const was = g.camera.drawn ?? 0;
  g.camera.drawn = was + (back * k - was) * Math.min(1, eases * dt);
  if (g.camera.drawn < 0.001) g.camera.drawn = 0;
  const swing = it ? { toward: yawOf(it.x - me.x, it.z - me.z), least: beside[0] * (1 - k), most: aside + (round - aside) * (1 - k), rate: swings } : null;
  return { longer: g.camera.drawn, swing };
}
