/** WebGL fixture for warmWebGL.test.ts: a wall a torch and a monument's moon light at once, graded as a cold realm is, by the game's own world shader. */
import * as THREE from 'three';
import { createWorldMaterial, worldUniforms as u } from '../src/render/worldMaterial';

const SIZE = 32;

/** The wall's colour (0..255) at its middle: its paint `drawn` in its picture and `painted` on its corners, which come to one thing where their product does. */
export function renderWarm(drawn: number, painted: number, moon: boolean): number[] {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE);
  renderer.setRenderTarget(target);
  for (const light of u.uLamps.value) light.setScalar(0);
  for (const w of u.uLampWindows.value) w.setScalar(0);
  for (const c of [u.uGlowColor, u.uAmbient, u.uFill, u.uLightColor, u.uLanternColor, u.uFogColor]) c.value.setScalar(0);
  [u.uFogNear.value, u.uFogFar.value] = [400, 800];
  u.uGradeShare.value = 0.7;
  for (const t of u.uSpriteTints.value) t.set(0.8, 1.02, 1.3);
  u.uLamps.value[0].set(0.5, 0.5, 3, 9);
  u.uLampColors.value[0].set(0.5, 0.32, 0.18);
  if (moon) {
    u.uLamps.value[1].set(0, 4, 13, 60);
    u.uLampColors.value[1].set(5, 5, 5);
    u.uLampWindows.value[1].w = -1; // (the moon's: render/worldLights.ts `moonlit`)
  }
  const wall = new THREE.PlaneGeometry(6, 6);
  wall.setAttribute('color', new THREE.BufferAttribute(new Float32Array(wall.attributes.position!.count * 3).fill(painted), 3));
  const material = createWorldMaterial({ texture: 'cloth', neutralCloth: true, vertexColors: true });
  const paint = new THREE.DataTexture(new Uint8Array([1, 1, 1, 255].map((v) => (v === 1 ? Math.round(drawn * 255) : v))), 1, 1);
  paint.needsUpdate = true;
  material.uniforms.uMap!.value = paint;
  const camera = new THREE.PerspectiveCamera(10, 1, 0.1, 50);
  camera.position.set(0, 0, 6);
  camera.updateMatrixWorld();
  u.uCamPos.value.copy(camera.position);
  renderer.render(new THREE.Scene().add(new THREE.Mesh(wall, material)), camera);
  const raw = new Uint8Array(SIZE * SIZE * 4);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, raw);
  const mid = (SIZE / 2) * SIZE + SIZE / 2;
  return [...raw.slice(mid * 4, mid * 4 + 3)];
}
