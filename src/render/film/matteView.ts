/**
 * What lies beyond the reading room's windows in the dream (2026-12-26, asked for: the opening "should be impressive and awesome looking in every way"): a town photographed in Blender in four layers
 * (tools/film/matte), stood at their distances behind the glass and brought to life by a shader (shaders/filmMatte.ts). A dome that is drawn before everything and keeps no depth. Render only.
 */

import * as THREE from 'three';
import { MATTE_FRAG, MATTE_VERT } from '../shaders/filmMatte';
import { finePicture } from './fine';

/** Each layer as it was taken: metres to where it is stood, the nearest and the farthest in it (tools/film/matte/paint.py `DEPTH`), and how much mist lies before it. */
const LAYERS = { a: [24, 8, 60, 0.5], b: [62, 30, 170, 0.8], c: [160, 90, 420, 0.9], d: [430, 240, 640, 0.62] } as const;
/** Chimneys that smoke: how far across, up and away from where the town was taken from each ends (tools/film/matte/town.py), those of the second layer first. */
const SMOKE = [[-12.8, 14.1, 66.8], [22.6, 8.5, 59.3], [-23, 13.6, 62], [33.9, 10.7, 73.5], [-15.9, 4.3, 30.5], [17.1, 0.2, 29.6]] as const;
const [ACROSS, FOOT, HEAD] = [Math.tan((50 * Math.PI) / 180), -0.7, 0.44]; // paint.py `VIEW`, `SPAN`

export interface MatteView {
  readonly mesh: THREE.Mesh;
  /** `wake`: how much of the town has lit its windows; `stir`: how plainly what stands behind it is seen; `swell`: how far the moon has swollen over all of it (data/film.ts `FilmSwell`). */
  tick(time: number, wake: number, stir: number, swell: number): void;
  dispose(): void;
}

/** `name`'s layers, taken from `from`, looking the way -z goes; `moon`: the way to it, and its radius in radians. */
export function matteView(name: 'town', from: readonly [number, number, number], moon: readonly [number, number, number, number]): MatteView {
  const held = (file: string, blank: readonly [number, number, number]): { value: THREE.Texture } => {
    const t = finePicture(`views/${file}`, blank);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return { value: t };
  };
  const way = new THREE.Vector3(moon[0], moon[1], moon[2]).normalize();
  const uniforms = {
    tLitA: held(`${name}_a`, [0, 0, 0]), tLitB: held(`${name}_b`, [0, 0, 0]), tLitC: held(`${name}_c`, [0, 0, 0]), tLitD: held(`${name}_d`, [0, 0, 0]),
    tDataA: held(`${name}_a.data`, [0, 0, 0]), tDataB: held(`${name}_b.data`, [0, 0, 0]), tDataC: held(`${name}_c.data`, [0, 0, 0]), tDataD: held(`${name}_d.data`, [0, 0, 0]),
    tMoon: held('moon', [0.6, 0.6, 0.55]),
    uLayers: { value: Object.values(LAYERS).map((l) => new THREE.Vector4(...l)) },
    uFrom: { value: new THREE.Vector3(...from) },
    uSpan: { value: new THREE.Vector3(ACROSS, FOOT, HEAD) },
    uMoon: { value: new THREE.Vector4(way.x, way.y, way.z, moon[3]) },
    uTime: { value: 0 },
    uWake: { value: 0 },
    uStir: { value: 0 },
    uSwell: { value: 0 },
    uGain: { value: 5 }, // (it was taken a stop under: paint.py)
    uSmoke: { value: SMOKE.map(([x, up, away], i) => new THREE.Vector4(from[0] + x, from[1] + up, from[2] - away, i + 0.37)) },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: MATTE_VERT, fragmentShader: MATTE_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh,
    tick(time, wake, stir, swell) {
      uniforms.uTime.value = time;
      uniforms.uWake.value = wake;
      uniforms.uStir.value = stir;
      uniforms.uSwell.value = swell;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
