/**
 * Where the camera goes while something far taller than he is has the investigator in its hands (2027-01-02, docs/AFFLICTIONS.md §5). The lens hangs a few metres behind him, and a few metres behind one
 * whom Cthulhu has picked up is the inside of Cthulhu. So it draws back by how tall that one is, and swings round until it looks past him at what has him; a lock looks along that line already. One of a man's
 * height changes nothing: the lens stays in the hand of whoever plays.
 */

import { clamp, yawOf } from '../core/geom';
import { HOLD } from '../data/grips';
import type { CameraInput } from './camera';
import type { Game } from './components';

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** How much of it there is for one `height` metres tall: 0..1. */
export const looms = (height: number): number => smooth(clamp((height - HOLD.view.tall[0]) / (HOLD.view.tall[1] - HOLD.view.tall[0]), 0, 1));

/** The camera's part in a hold, this step: how much longer its boom is, and the way it is to look. */
export function heldView(g: Game, dt: number): { longer: number; swing: CameraInput['swing'] } {
  const { back, aside, swings, eases } = HOLD.view;
  const { transform, body } = g.ecs.c;
  const by = g.player.held?.by;
  const [me, it] = [transform.get(g.player.id)!.pos, by === undefined ? undefined : transform.get(by)?.pos];
  const k = it ? looms(body.get(by!)?.height ?? 0) : 0;
  const was = g.camera.drawn ?? 0;
  g.camera.drawn = was + (back * k - was) * Math.min(1, eases * dt);
  if (g.camera.drawn < 0.001) g.camera.drawn = 0;
  const swing = it && k > 0 ? { toward: yawOf(it.x - me.x, it.z - me.z), most: aside + (Math.PI - aside) * (1 - k), rate: swings } : null;
  return { longer: g.camera.drawn, swing };
}
