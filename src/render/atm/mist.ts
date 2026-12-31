/**
 * Round 80, atmosphere: light in the mist: moonlight shafts, window spill and lamp beams, a living mist. One of the atmosphere hub's parts (render/atmosphere.ts):
 * made once with the world's life and updated each drawn frame, outside the simulation and read-only on it. The moon's shafts are the post pass's
 * (moonShafts.ts, shaders/fogShaft.ts), each light's aim for the mist's glow (lampAim.ts) and the windows' light on the ground (windowSpill.ts) follow the lights the
 * world chose this frame (worldLights.ts LIGHT_VIEW), and the mist's own life (a sheared fine layer, rolling banks, the gale's drift, the rise after rain) is
 * in volumetricFog.ts, which reads the weather itself.
 */

import { roofedAt } from '../../world/terrain';
import { seesOut } from '../../world/openings';
import type { AtmContext, AtmPart } from '../atmosphere';
import { createLampAim } from '../lampAim';
import { createMoonShafts } from '../moonShafts';
import { MIST } from '../volumetricFog';
import { createWindowSpill } from '../windowSpill';
import { worldUniforms } from '../worldMaterial';

export function createMistLight(ctx: AtmContext): AtmPart {
  const shafts = createMoonShafts(ctx.parts.post);
  const outdoors = (s: { x: number; y: number; z: number }): boolean => !roofedAt(s.x, s.z, s.y); // (2026-12-30: by where each light is, and not the lens: the street's lamps all let go of their aim as one stepped in at a door)
  const aims = createLampAim(ctx.parts.post, outdoors);
  const spill = createWindowSpill(ctx.g, outdoors);
  return {
    update(camera, time) {
      const world = !!ctx.g.overworld; // the arena keeps its own light, and so does a room under a roof
      shafts.update(time, worldUniforms.uLightDir.value.y, MIST.open, ctx.g.overworld?.weather, world && seesOut(camera.position.x, camera.position.z, camera.position.y));
      aims.update(world);
      spill.update(time, world);
    },
  };
}
