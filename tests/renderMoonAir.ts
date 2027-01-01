/** WebGL fixture for moonAirWebGL.test.ts: the moon's beam from a window as the game draws it (render/paneShafts.ts), looked at from any place; and what the sky draws before the moon (shaders/clouds.ts). */
import * as THREE from 'three';
import type { V3 } from '../src/core/geom';
import { createPaneShafts } from '../src/render/paneShafts';
import { mistNoise } from '../src/render/mistNoise';
import { CLOUDS_GLSL } from '../src/render/shaders/clouds';
import { worldUniforms } from '../src/render/worldMaterial';

/** How much of the picture (32 x 18) has the beam of a window at (0, 3, 0) in it, that looks into its room by `into`, from `eye` toward `to`: the mean light in it. */
export function renderBeam(into: readonly [number, number], looks: readonly { eye: V3; to: V3 }[]): number[] {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const u = worldUniforms;
  for (const l of u.uLamps.value) l.w = 0;
  u.uLamps.value[0].set(0, 3, 0, 17);
  u.uLampColors.value[0].set(1, 1, 1);
  u.uLampPlane.value[0].set(into[0], 1, into[1], 0.34);
  u.uLampWindows.value[0].set(0.3, 0.56, 0.8, -2 - 1.9);
  u.uLampSlot.value[0] = -1;
  const shafts = createPaneShafts();
  const m = shafts.mesh.material as THREE.ShaderMaterial;
  const far = new THREE.DataTexture(new Uint8Array([255, 255, 255, 5]), 1, 1); // (metres from the lens, of a thousand, packed: some twenty)
  far.needsUpdate = true;
  const target = new THREE.WebGLRenderTarget(32, 18, { type: THREE.FloatType, depthBuffer: false });
  const camera = new THREE.PerspectiveCamera(60, 32 / 18, 0.1, 200);
  const scene = new THREE.Scene().add(shafts.mesh);
  return looks.map(({ eye, to }) => {
    camera.position.set(eye.x, eye.y, eye.z);
    camera.lookAt(to.x, to.y, to.z);
    camera.updateMatrixWorld(true);
    shafts.update(1, camera);
    m.uniforms.uSoftDepth!.value = far;
    m.uniforms.uSoft!.value = 0.5;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 1);
    renderer.clear();
    renderer.render(scene, camera);
    const out = new Float32Array(32 * 18 * 4);
    renderer.readRenderTargetPixels(target, 0, 0, 32, 18, out);
    let sum = 0;
    for (let i = 0; i < out.length; i += 4) sum += out[i]!;
    return sum / (32 * 18);
  });
}

export interface Seen { at: readonly [number, number]; to: V3; cover: number; over: number; time: number }

/** The share of what stands beyond the clouds that the sky's own picture lets through along each of `sights`. */
export function renderClouds(sights: readonly Seen[]): number[] {
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, depthBuffer: false });
  const uniforms = {
    uTime: { value: 0 }, uClouds: { value: 0 }, uHaze: { value: 1 }, uMoon: { value: 0.034 }, uFlash: { value: 0 }, tMist: { value: mistNoise() },
    uZenith: { value: new THREE.Vector3() }, uHorizon: { value: new THREE.Vector3() }, uMoonColor: { value: new THREE.Vector3(1, 1, 1) },
    uTo: { value: new THREE.Vector3() }, uOver: { value: 0 },
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform float uTime, uClouds, uHaze, uMoon, uFlash, uOver; uniform vec3 uZenith, uHorizon, uMoonColor, uTo;
${CLOUDS_GLSL}
void main() { gl_FragColor = vec4(1.0 - cloudsAlong(uTo, uTo, airDistance(uTo.y, baseHeight), uOver, uClouds, 1.0, vec3(0.0)).a); }`,
  }));
  mesh.frustumCulled = false;
  const scene = new THREE.Scene().add(mesh);
  const camera = new THREE.PerspectiveCamera();
  return sights.map((s) => {
    camera.position.set(s.at[0], 1.7, s.at[1]);
    camera.updateMatrixWorld(true);
    uniforms.uTime.value = s.time;
    uniforms.uClouds.value = s.cover;
    uniforms.uOver.value = s.over;
    uniforms.uTo.value.set(s.to.x, s.to.y, s.to.z);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    const out = new Float32Array(4);
    renderer.readRenderTargetPixels(target, 0, 0, 1, 1, out);
    return out[0]!;
  });
}
