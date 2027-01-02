/**
 * The light the eyes of a small life give back (2026-12-31): a cat's by the brazier, those of Saturn's cats on their black stair, a rat's in the
 * gutter, the whippoorwills' along every bough, as the eyes of the shapes they replace did (docs/FAUNA_MODELS.md). They are of the one kind with every
 * other lit eye (docs/EYES.md; render/eyeLights.ts): they throw the lantern back as the head turns to it, come through the mist, and blink, each in its
 * own time; and `own` is the little that the night alone shows of them. Render only.
 */

import * as THREE from 'three';
import { blinkOpen, EYE_LIGHT } from '../../data/eyeLights';
import type { EyeShine } from '../../data/lifeModels';
import { LIGHT } from '../../data/tuning';
import { createEyeLights, pixelNow } from '../eyeLights';
import { lanternThrown } from '../eyeShine';
import type { LentKind } from './lentBodies';
import { apart } from './modelEyes';
import { pointOn } from './modelPose';

export interface LifeShine {
  begin(eye: THREE.Vector3): void;
  /** The eyes of the one `kind` has just been given, `seen` (0..1) of it there, of its own `seed` (0..1). */
  put(kind: LentKind, shine: EyeShine, scale: number, seen: number, seed: number, t: number): void;
  end(): void;
}

const smooth = THREE.MathUtils.smoothstep;

/** At most `most` pairs at once. */
export function createLifeShine(scene: THREE.Scene, most: number): LifeShine {
  const lights = createEyeLights(most * 2);
  scene.add(lights.mesh);
  const from = new THREE.Vector3();
  const out = new THREE.Vector3();
  const pair = [1, -1].map((side) => ({ side, at: new THREE.Vector3(), ahead: { x: 0, z: 1 } }));
  return {
    begin(eye) {
      from.copy(eye);
      lights.begin();
    },
    put(kind, shine, scale, seen, seed, t) {
      const open = seen * blinkOpen(seed * 977, t);
      if (open <= 0.02) return;
      for (const { side, at, ahead } of pair) {
        const eye = kind.model.anchors.find((n) => n.name === (side > 0 ? 'eyeL' : 'eyeR'));
        if (!eye) return;
        const [x, y, z] = eye.at;
        pointOn(kind.mats, 0, eye.bone, eye.at, at);
        pointOn(kind.mats, 0, eye.bone, [x + side * Math.sin(shine.aside), y, z + Math.cos(shine.aside)], out);
        out.sub(at);
        const long = Math.hypot(out.x, out.z) || 1;
        [ahead.x, ahead.z] = [out.x / long, out.z / long];
      }
      apart(pair[0]!.at, pair[1]!.at, pixelNow(), from);
      for (const { at, ahead } of pair) {
        const [dx, dz] = [from.x - at.x, from.z - at.z];
        const faces = smooth((ahead.x * dx + ahead.z * dz) / (Math.hypot(dx, dz) || 1), 0, 0.5); // it goes out as it turns away
        const night = 1 - smooth(from.distanceTo(at), LIGHT.eyes[0], LIGHT.eyes[1]);
        const power = (EYE_LIGHT.shine * lanternThrown(at.x, at.y, at.z, ahead, from) + EYE_LIGHT.burn * 0.3 * shine.own * night) * open * faces * shine.power;
        const size = shine.size * scale;
        if (power > 0.01) lights.put(at.x, at.y, at.z, size, shine.rgb, power, LIGHT.eyeGlow.radius * 0.4 + size * 3, Math.min(1, power) * LIGHT.eyeGlow.gain * 0.4);
      }
    },
    end: () => lights.end(),
  };
}
