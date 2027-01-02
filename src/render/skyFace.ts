/**
 * The face in R'lyeh's stars (asked: "make cthulu way more subtle and maybe not even modeled but rather in the distant stars as a faintly dithered face"; the
 * tale: "When the stars were right, They could plunge from world to world through the sky"). Nothing stands on that horizon but his house: he is over
 * it, in the grain of the sky, and nobody could swear to it. It comes and goes as slowly as breath, hides behind the cloud like any stars, is least
 * there when looked straight at, and the further the mind has failed the surer one is of it. Drawn by shaders/skyFace.ts; the numbers are STAR_FACE (data/skyAir.ts).
 */

import * as THREE from 'three';
import { STAR_FACE, STAR_FACES } from '../data/skyAir';
import { smooth } from './skyForce';

/** What the sky's shader reads of it. */
export const faceUniforms = (): Record<string, THREE.IUniform> => ({
  uFace: { value: null },
  uFaceIn: { value: 0 },
  uFaceAt: { value: new THREE.Vector3(0, 1, 0) },
  uFaceSize: { value: 0.3 },
});

/** How much of it there is at `time`, to an eye that looks `off` radians past it and a mind gone `wrong` (0..1): 0..1. */
export function faceThere(time: number, off: number, wrong: number): number {
  const breath = 0.5 - 0.5 * Math.cos((time / STAR_FACE.breath) * 2 * Math.PI);
  const shy = STAR_FACE.straight + (1 - STAR_FACE.straight) * smooth(STAR_FACE.aside[0], STAR_FACE.aside[1], off);
  return (STAR_FACE.there[0] + (STAR_FACE.there[1] - STAR_FACE.there[0]) * wrong) * (STAR_FACE.least + (1 - STAR_FACE.least) * breath) * shy;
}

export interface StarFace {
  /** `k`: the share of a realm's change that this frame makes (sky.ts). */
  update(camera: THREE.Camera, time: number, region: string | null, k: number): void;
}

export function createStarFace(u: Record<string, THREE.IUniform>): StarFace {
  const [dir, at] = [new THREE.Vector3(), u.uFaceAt!.value as THREE.Vector3];
  let [asked, here, shy] = [false, 0, 0];
  let last = 0;
  return {
    update(camera, time, region, k) {
      const own = region ? STAR_FACES[region] : undefined;
      if (own) {
        at.set(Math.cos(own.up) * Math.sin(own.bearing), Math.sin(own.up), Math.cos(own.up) * Math.cos(own.bearing));
        u.uFaceSize!.value = own.size;
        if (!asked && typeof document !== 'undefined') {
          asked = true;
          new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}far/star_face.webp`, (t) => {
            t.colorSpace = THREE.NoColorSpace;
            t.flipY = false;
            t.generateMipmaps = false;
            t.minFilter = THREE.LinearFilter;
            t.needsUpdate = true;
            u.uFace!.value = t;
          });
        }
      }
      here += ((own ? 1 : 0) - here) * k;
      const dt = Math.min(0.5, Math.max(0, time - last));
      last = time;
      const want = faceThere(time, camera.getWorldDirection(dir).angleTo(at), u.uWrong!.value as number);
      shy += (want - shy) * (k >= 1 ? 1 : 1 - Math.exp(-dt / STAR_FACE.slow)); // it is never seen to go
      u.uFaceIn!.value = u.uFace!.value ? here * shy : 0;
    },
  };
}
