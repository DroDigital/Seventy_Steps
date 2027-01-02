/**
 * Round 80, atmosphere: the sky answers the weather and the hours: overcast, the moon behind cloud, dusk, false dawn, wheeling stars, heat lightning, the wrong moon. One of the atmosphere hub's parts (render/atmosphere.ts):
 * made once with the world's life and updated each drawn frame, outside the simulation and read-only on it.
 * It runs after the lightning has added its flash and the night its moon, and dims what they have lit (render/overcast.ts); the debug handle is `window.sky.mesh.userData.atm`.
 */

import * as THREE from 'three';
import { SKY } from '../../data/tuning';
import type { AtmContext, AtmPart } from '../atmosphere';
import { createArrival } from '../arrival';
import { createEclipse } from '../eclipse';
import { createHeatLightning } from '../heatLightning';
import { createOvercast } from '../overcast';
import { createSkyHours } from '../skyHours';
import { newAtm } from '../skyForce';
import { createSkyOmen } from '../skyOmen';
import type { SkyForms } from '../skyForms';

export function createSkyPass({ g, parts }: AtmContext): AtmPart {
  const { sky, post } = parts;
  const atm = newAtm();
  sky.userData.atm = atm; // (the debug handle: force, and what the parts now show)
  const overcast = createOvercast(g, sky, post, atm);
  const hours = createSkyHours(g, sky, post, atm);
  const heat = createHeatLightning(g, sky, atm);
  const omen = createSkyOmen(g, sky, atm);
  const eclipse = createEclipse(g, sky, post);
  const [now, was] = [new THREE.Vector3(), new THREE.Vector3()];
  const arrived = createArrival();
  return {
    update(camera, time, enclosed) {
      const region = g.overworld?.region ?? null;
      was.copy(now);
      camera.getWorldPosition(now);
      overcast.update(time, enclosed, now);
      hours.update(time, region, enclosed, arrived(time, region, was.distanceToSquared(now) > SKY.jump * SKY.jump));
      heat.update(camera, time, region, enclosed);
      omen.update(camera, time, enclosed);
      const own = post.uniforms.uSkyOwn as THREE.IUniform<number> | undefined;
      if (own) own.value = ((sky.userData.forms as SkyForms | undefined)?.own ?? 0) * ((sky.material as THREE.ShaderMaterial).uniforms.uOpen!.value as number); // 2026-12-31: the sky keeps its own colours (shaders/post.ts)
      eclipse.update(time); // last: a blow's dark is laid over whatever the night and the weather have made of it
    },
  };
}
