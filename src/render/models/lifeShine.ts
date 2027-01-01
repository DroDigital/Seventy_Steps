/**
 * The light the eyes of a small life give back (2026-12-31): a cat's by the brazier, those of Saturn's cats on their black stair, the whippoorwills'
 * along every bough, as the eyes of the shapes they replace did (docs/FAUNA_MODELS.md). Two points of light ride the posed head. Each is as bright as
 * its eye is turned to whoever looks, for it is their light it sends back: a head that turns to you lights up, and goes out as it turns away. They
 * blink, each in its own time, and far off they stay a pixel or so across, as the eyes in the dark do (render/darkEyes.ts). Near by, where the eye
 * itself is seen, little is left of it. Render only.
 */

import * as THREE from 'three';
import { LIFE_SHINE, type EyeShine } from '../../data/lifeModels';
import { createHalos } from '../halos';
import type { LentKind } from './lentBodies';
import { pointOn } from './modelPose';

export interface LifeShine {
  begin(eye: THREE.Vector3): void;
  /** The eyes of the one `kind` has just been given, `seen` (0..1) of it there, of its own `seed` (0..1). */
  put(kind: LentKind, shine: EyeShine, scale: number, seen: number, seed: number, t: number): void;
  end(): void;
}

const ease = (from: number, to: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

/** Whether one of this seed has its eyes shut at `t`. */
export function shutAt(seed: number, t: number): boolean {
  const every = LIFE_SHINE.blinkEvery[0] + (LIFE_SHINE.blinkEvery[1] - LIFE_SHINE.blinkEvery[0]) * seed;
  return (t + seed * 61.8) % every < LIFE_SHINE.blink;
}

/** At most `most` pairs at once. */
export function createLifeShine(scene: THREE.Scene, most: number): LifeShine {
  const halos = createHalos(most * 2, LIFE_SHINE.fog);
  scene.add(halos.mesh);
  const from = new THREE.Vector3();
  const [at, out, to] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    begin(eye) {
      from.copy(eye);
      halos.begin();
    },
    put(kind, shine, scale, seen, seed, t) {
      if (seen <= 0 || shutAt(seed, t)) return;
      for (const [name, side] of [['eyeL', 1], ['eyeR', -1]] as const) {
        const eye = kind.model.anchors.find((n) => n.name === name);
        if (!eye) return;
        const [x, y, z] = eye.at;
        pointOn(kind.mats, 0, eye.bone, eye.at, at);
        pointOn(kind.mats, 0, eye.bone, [x + side * Math.sin(shine.aside), y, z + Math.cos(shine.aside)], out);
        out.sub(at).normalize();
        const far = to.subVectors(from, at).length();
        const turned = ease(LIFE_SHINE.turned[0], LIFE_SHINE.turned[1], out.dot(to.divideScalar(Math.max(far, 1e-3))));
        const gain = shine.gain * seen * turned * (LIFE_SHINE.near.gain + (1 - LIFE_SHINE.near.gain) * ease(LIFE_SHINE.near.from, LIFE_SHINE.near.to, far));
        if (gain > 0.01) halos.put(at.x, at.y, at.z, shine.radius * scale + far * LIFE_SHINE.grow, shine.rgb, gain);
      }
    },
    end: () => halos.end(),
  };
}
