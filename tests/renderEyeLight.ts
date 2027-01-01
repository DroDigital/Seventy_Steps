/** WebGL fixture for eyeLightWebGL.test.ts: an eye's light laid over the mist as the pipeline lays it (render/eyeLights.ts, rainPass.ts, postPass.ts), before the open sky, before a wall and behind one, in clear air and in mists. */
import * as THREE from 'three';
import { createEyeLights, drawEyeLights, eyeLightsIn, lightsInMist, sizeEyeLights } from '../src/render/eyeLights';
import { createPostPass } from '../src/render/postPass';
import { createRainPass } from '../src/render/rainPass';

const [W, H] = [320, 180];
export interface Seen {
  eye: number[]; // the colour (0..1) the light adds at its own pixel, against the same picture without it
  near: number; // the brightest channel it adds 2.5 to 5 pixels off, on average
  all: number; // and over the whole picture, summed
}
interface Case { metres: number; mist: number; wall?: number; quantize?: boolean }

export function renderEyeLight(cases: Record<string, Case>): Record<string, Seen> {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const world = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(W, H) });
  const picture = new THREE.WebGLRenderTarget(W, H);
  const post = createPostPass(world.texture, world.depthTexture);
  const rain = createRainPass(world.depthTexture!, post.uniforms, W, H);
  const u = post.uniforms;
  u.tRain.value = rain.texture;
  lightsInMist(u);
  const camera = new THREE.PerspectiveCamera(62, W / H, 0.05, 140);
  camera.position.set(0, 1.7, 0);
  camera.updateMatrixWorld();
  u.uRes.value.set(W, H);
  u.uProjInv.value.copy(camera.projectionMatrixInverse);
  u.uCamWorld.value.copy(camera.matrixWorld);
  u.uCamPos.value.copy(camera.position);
  u.uBloom.value.x = 0;
  u.uVig.value = 0;
  u.uGamma.value = 1;
  u.uFogColor.value.set(0.05, 0.055, 0.06);
  const look = (c: Case, lit: boolean): Uint8Array => {
    const scene = new THREE.Scene();
    const lights = createEyeLights(1);
    lights.begin();
    if (lit) lights.put(0, 1.7, -c.metres, 0.05, [1, 0.2, 0.08], 3.4);
    lights.end();
    scene.add(lights.mesh);
    if (c.wall) scene.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).translate(0, 0, -c.wall), new THREE.MeshBasicMaterial({ color: 0x000000 })));
    u.uFog.value.set(c.mist, 40, 0, 0);
    u.uFogAir.value.set(c.mist * 0.1, 40, 0, 0);
    u.uQuantize.value = c.quantize ? 1 : 0;
    const eyes = eyeLightsIn(scene);
    sizeEyeLights(camera, H);
    for (const m of eyes) m.visible = false;
    renderer.setClearColor(0x000000, 1);
    renderer.setRenderTarget(world);
    renderer.clear();
    renderer.render(scene, camera);
    for (const m of eyes) m.visible = true;
    rain.draw(renderer, camera, eyes.length ? () => drawEyeLights(renderer, eyes, camera) : null);
    renderer.setRenderTarget(picture);
    renderer.render(post.scene, post.camera);
    const raw = new Uint8Array(W * H * 4);
    renderer.readRenderTargetPixels(picture, 0, 0, W, H, raw);
    return raw;
  };
  return Object.fromEntries(Object.entries(cases).map(([name, c]) => {
    const [on, off] = [look(c, true), look(c, false)];
    const added = (x: number, y: number): number[] => [0, 1, 2].map((k) => (on[(y * W + x) * 4 + k]! - off[(y * W + x) * 4 + k]!) / 255);
    let [near, count, all] = [0, 0, 0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const [far, most] = [Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2), Math.max(...added(x, y))];
      all += most;
      if (far >= 2.5 && far <= 5) [near, count] = [near + most, count + 1];
    }
    return [name, { eye: added(W / 2, H / 2), near: near / count, all }];
  }));
}
