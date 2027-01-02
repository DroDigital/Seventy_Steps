/**
 * What stands about a place, as it is seen in brass, in glass and in anything smooth there (2026-12-26, asked for: "real reflections"; read by `FINE` in shaders/world.ts and by filmGlass.ts): the set
 * drawn from that place to all six sides, small, and smaller for what is less smooth. All of it when a shot begins, and a side of it each frame after that. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import { worldUniforms } from '../worldMaterial';

const SIZE = 128;
const NEAR = 0.16; // metres: the thing that is looked at is not seen in itself

export interface FilmAround {
  /** `whole`: all six sides, or else the next one. */
  draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, at: V3, whole: boolean): void;
  dispose(): void;
}

export function createFilmAround(): FilmAround {
  const target = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  const eyes = new THREE.CubeCamera(NEAR, 200, target);
  let next = 0;
  return {
    draw(renderer, scene, at, whole) {
      const u = worldUniforms;
      const auto = renderer.info.autoReset;
      u.uAround.value = null; // (nothing is seen in what is seen there)
      u.uDepthOnly.value = -1;
      if (whole) eyes.position.set(...at);
      if (eyes.coordinateSystem !== renderer.coordinateSystem) {
        eyes.coordinateSystem = renderer.coordinateSystem;
        eyes.updateCoordinateSystem();
      }
      eyes.updateMatrixWorld();
      const sides = eyes.children as THREE.PerspectiveCamera[];
      const from = whole ? 0 : next;
      const to = whole ? sides.length : next + 1;
      for (let i = from; i < to; i++) {
        target.texture.generateMipmaps = i === to - 1;
        renderer.setRenderTarget(target, i);
        renderer.render(scene, sides[i]);
      }
      next = to % sides.length;
      renderer.setRenderTarget(null);
      renderer.info.autoReset = auto;
      u.uDepthOnly.value = 0;
      u.uAround.value = target.texture;
    },
    dispose() {
      worldUniforms.uAround.value = null;
      target.dispose();
    },
  };
}
