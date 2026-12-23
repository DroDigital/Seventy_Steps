/**
 * WebGL fixture for nearPlaceWebGL.test.ts (2026-12-23, docs/SURFACE_MAPS.md): where on its wall the near field (render/displaceField.ts) has
 * each pixel it lights. The wall's form sinks it nowhere, so drawn by the field it is the very picture its flat face is; no two texels of its
 * colour that lie side by side are alike, and each says by its colour where it lies.
 *  - `right`: the pixels of the wall that show what the flat wall shows there; `wall`: all of them.
 *  - `field`: those of them the field draws (hidden, the sky is seen there).
 * `macs`: on a card such as some Macs have, whose fragment shaders cannot unpack sixteen-bit shares (WebKit bug 237600, Chromium bug 449576833).
 */
import * as THREE from 'three';
import { createNearField, nearStats } from '../src/render/displaceField';
import { reliefFinish, reliefLayerFrom, setRelief } from '../src/render/reliefAtlas';
import { deriveRelief } from '../src/render/reliefMaps';
import { TEXTURE_SIZE } from '../src/render/textures';
import { createWorldMaterial, worldUniforms as u } from '../src/render/worldMaterial';

const N = TEXTURE_SIZE;
const SIZE = 256;

/** `gl` made to give nothing where such a card does: the two built-in functions Apple's own shader library answers for there. */
function withoutUnpacking(gl: WebGL2RenderingContext): void {
  const source = gl.shaderSource.bind(gl);
  gl.shaderSource = (shader, text) => {
    const faulty = text.replace(/^#version 300 es\n/, '$&#define unpackUnorm2x16(w) vec2(0.0)\n#define unpackSnorm2x16(w) vec2(0.0)\n');
    if (faulty === text) throw new Error('A shader begins otherwise than this expects: the fault was not put in it');
    source(shader, faulty);
  };
}

function wallOn(macs: boolean) {
  const renderer = new THREE.WebGLRenderer();
  if (macs) withoutUnpacking(renderer.getContext() as WebGL2RenderingContext);
  renderer.setClearColor(0xff00ff, 1);
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE);
  renderer.setRenderTarget(target);

  const pixels = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) pixels.set([40 + x, 40 + y, (x + y) % 2 ? 200 : 40, 255], (y * N + x) * 4);
  const colour = new THREE.DataTexture(pixels, N, N);
  colour.magFilter = THREE.NearestFilter;
  colour.minFilter = THREE.NearestMipmapNearestFilter;
  colour.wrapS = colour.wrapT = THREE.RepeatWrapping;
  colour.generateMipmaps = true;
  colour.needsUpdate = true;
  const level = deriveRelief(new Float32Array(N * N).fill(1), N, { strength: 1, depth: 8, range: 1, cavity: 0, floor: 1, bevel: 1, scales: [1, 0, 0], invert: false, deep: 0.04 });
  const material = createWorldMaterial({ texture: 'stone', uvScale: [0.25, 0.25] }); // (four metres to a tile: a texel is three centimetres, four pixels and more)
  material.uniforms.uMap.value = colour;
  material.uniforms.uRelief.value.set(0, 0);
  const slots = new Float32Array(20).map((_, i) => (i % 4 ? 0 : -1));
  slots.set(reliefLayerFrom('test:level', level.data, level.scale, 0.04), 0);
  material.uniforms.uReliefSlot.value = slots;
  material.uniforms.uNearReach.value = 1;

  const face = new THREE.PlaneGeometry(3, 2.4);
  for (let i = 0; i < 4; i++) face.attributes.uv.setXY(i, face.attributes.position.getX(i) + 1.5, face.attributes.position.getY(i) + 1.2);
  const scene = new THREE.Scene().add(new THREE.Mesh(face, material));
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 100);
  camera.position.set(0.7, 0.4, 2.2);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  u.uCamPos.value.copy(camera.position);
  reliefFinish();

  const field = createNearField(scene, { threaded: false });
  const grab = (): Uint8Array => {
    field.draw(renderer, camera, SIZE, SIZE);
    renderer.render(scene, camera);
    const data = new Uint8Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, data);
    return data;
  };
  const flat = grab();
  void field.finish(camera.position, camera, 100);
  const near = grab();
  field.group.visible = false;
  renderer.render(scene, camera);
  const without = new Uint8Array(SIZE * SIZE * 4);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, without);

  const sky = (d: Uint8Array, i: number): boolean => d[i] > 250 && d[i + 1] < 5 && d[i + 2] > 250;
  const count = { wall: 0, field: 0, right: 0, patches: nearStats.patches };
  for (let i = 0; i < flat.length; i += 4) {
    if (sky(flat, i)) continue;
    count.wall++;
    if (sky(without, i)) count.field++;
    if (Math.max(...[0, 1, 2].map((k) => Math.abs(near[i + k] - flat[i + k]))) <= 2) count.right++;
  }
  renderer.dispose();
  return count;
}

export function renderNearPlace() {
  THREE.ColorManagement.enabled = false;
  for (const light of u.uLamps.value) light.setScalar(0);
  for (const w of u.uLampWindows.value) w.setScalar(0);
  for (const none of [u.uGlowColor, u.uFill, u.uLightColor, u.uLanternColor]) none.value.setScalar(0);
  u.uAmbient.value.setScalar(0.8);
  u.uFogNear.value = 200;
  u.uFogFar.value = 300;
  u.uRes.value.set(SIZE, SIZE);
  setRelief(true);
  return { sound: wallOn(false), macs: wallOn(true) };
}
