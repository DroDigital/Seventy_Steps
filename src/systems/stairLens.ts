/**
 * The lens on the Stairs of Slumber (2027-01-02, asked: that the descent be "an immersive, cinematic journey"; docs/SLUMBER.md): out on the open flights, where nothing is left about them but the gulf, it draws back and
 * up a little by degrees, so that whoever goes down grows small in it; and comes in again, sooner than it went, for a foe, for the priests, and where a roof is. It is the boom alone: the hand turns it as ever. Pure.
 */

import { SLUMBER } from '../data/tuning';
import { descentAt } from '../world/descent';
import { dungeonRoomAt } from '../world/terrain';
import { hunted } from './checkpoints';
import type { Game } from './components';

/** How many metres longer the boom is for it, now. */
export function stairLens(g: Game, dt: number): number {
  const rig = g.camera, { lens } = SLUMBER.gulf;
  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  let want = 0;
  const share = descentAt(at.x, at.y, at.z);
  if (share !== null && g.lock.target === null && g.player.listening === null && !g.player.falling && dungeonRoomAt(at.x, at.z)?.room.def.gulf && !hunted(g)) {
    want = lens.back * Math.min(1, Math.max(0, (share - lens.from) / (lens.whole - lens.from)));
  }
  const now = rig.stairs ?? 0;
  rig.prevStairs = now;
  rig.stairs = Math.abs(want - now) < 1e-4 ? want : now + (want - now) * Math.min(1, dt * (want > now ? lens.out : lens.in));
  return rig.stairs;
}
