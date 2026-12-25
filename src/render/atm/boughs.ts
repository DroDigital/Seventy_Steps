/**
 * The boughs that move with no wind (data/boughTuning.ts): one of the atmosphere hub's parts (render/atmosphere.ts). Each drawn frame
 * it tells the world shader where the yard of a horror with such trees is and how hard they twitch: a little while it waits, wholly
 * while its fight is on, not at all once it is gone. Reads the simulation, writes one uniform.
 */

import { BOUGHS } from '../../data/boughTuning';
import type { Game } from '../../systems/components';
import type { AtmContext, AtmPart } from '../atmosphere';
import { worldUniforms } from '../worldMaterial';

/** The yard whose boughs move now, and how hard they should (0..1): null where no such horror is in the world. */
export function boughsOf(g: Pick<Game, 'ecs'>): { x: number; z: number; reach: number; want: number } | null {
  for (const [id, f] of g.ecs.c.fight) {
    const reach = BOUGHS.yards[f.id];
    if (reach === undefined || (g.ecs.c.health.get(id)?.hp ?? 0) <= 0) continue;
    return { x: f.arena.x, z: f.arena.z, reach, want: f.engaged ? 1 : BOUGHS.calm };
  }
  return null;
}

export function createBoughs(ctx: AtmContext): AtmPart {
  let [last, now] = [-1, 0];
  return {
    update(_camera, time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const yard = boughsOf(ctx.g);
      const want = yard?.want ?? 0;
      now += Math.sign(want - now) * Math.min(Math.abs(want - now), dt / BOUGHS.ease);
      const u = worldUniforms.uTwitch.value;
      if (yard) u.set(yard.x, yard.z, yard.reach, now);
      else u.w = now;
    },
  };
}
