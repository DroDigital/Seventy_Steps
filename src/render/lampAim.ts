/**
 * Where a light throws its glow in the mist (round 80). The mist's glow of a light (shaders/fog.ts glowAlong) was a ball, so a lit
 * window glowed as much behind its wall as before its glass and a street lamp as much above itself as below. Now each of the
 * shader's lamp slots is told a direction and how sharply the light holds to it: a lit window's is outward from its glass (the offset
 * houseMesh.ts gives its spot), a street lamp's is down; fires, torches and the rest stay all round. Render only: the world shader's
 * own lamps (lampLight, which the sprites, the sea and the signs share) are not touched.
 */

import * as THREE from 'three';
import { BEAM } from '../data/mistLight';
import type { PostPass } from './postPass';
import { LIGHT_VIEW, type LightSpot } from './worldLights';
import { LAMP_SLOTS } from './shaders/world';

/** The aim of a light: xyz a unit direction, w how sharply it holds to it (0: all round; under 0: all round, and so little of it). */
export function aimOf(s: LightSpot, out: THREE.Vector4 = new THREE.Vector4()): THREE.Vector4 {
  if (s.key) return out.set(0, 0, 0, s.key.edge > 0 ? -1e-6 : -BEAM.key); // (a beam is seen in the air as the shafts laid for it, lightShafts.ts, and not as a ball about where it comes in)
  if (s.pour) return out.set(0, 0, 0, -1e-6); // (nor is the moon through a window: its light in the air is paneShafts.ts's)
  if (s.kind === 'window' && s.glass) {
    const [nx, nz] = [s.x - s.glass.x, s.z - s.glass.z];
    const n = Math.hypot(nx, nz);
    if (n > 1e-4) return out.set(nx / n, 0, nz / n, BEAM.window.sharp);
  }
  if (s.kind === 'lamp' || s.kind === 'moon') return out.set(0, -1, 0, BEAM.lamp.sharp); // (the moon's comes down as a lamp's does)
  if (s.kind === 'ship') return out.set(0, 0, 0, -BEAM.ship); // (under nothing: the share of its glow the mist takes, all round)
  return out.set(0, 0, 0, 0);
}

export interface LampAim {
  /** Each drawn frame, after the lights are chosen (worldLights.ts): `on` is false in the arena, where every light but a stage's great ones is all round, as those of a room under a roof are. */
  update(on: boolean): void;
}

/** `outdoors`: whether a light is under the open sky. */
export function createLampAim(post: PostPass, outdoors: (s: LightSpot) => boolean = () => true): LampAim {
  const aims = post.uniforms.uLampAim.value;
  let kept = 0; // the slots last written, so a frame that has none leaves them all round at once
  return {
    update(on) {
      const seen = LIGHT_VIEW.seen;
      let n = 0;
      const lights = LAMP_SLOTS - LIGHT_VIEW.flashes; // (the farthest slots are a flash's for its moment: worldLights.ts, flashLights.ts)
      for (; n < lights && n < seen.length; n++) { // (a stage's great lights hold to theirs under a roof too)
        const s = seen[n].s;
        if (s.key || s.pour || (on && outdoors(s))) aimOf(s, aims[n]);
        else aims[n].set(0, 0, 0, 0);
      }
      for (let i = n; i < kept; i++) aims[i].set(0, 0, 0, 0);
      kept = n;
    },
  };
}
