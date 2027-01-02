/**
 * The lights of eyes, laid over the mist (2027-01-01; docs/EYES.md, shaders/eyeLight.ts). Batches of them hang in the world's scene, where a mirror and
 * still water show them; the world's own draw leaves them out, and they are drawn after it against its depth into the picture the rain has
 * (rainPass.ts), which the post pass lays over the mist. One instanced batch each: fill it with `put` between `begin` and `end` every frame.
 * Whatever shines through the mist from a known place may use it: the creatures' eyes (creatureGlow.ts), the pairs in the dark (darkEyes.ts) and
 * the carriage horse's (draftEyes.ts) do.
 */

import * as THREE from 'three';
import { EYE_LIGHT_FRAG, EYE_LIGHT_VERT } from './shaders/eyeLight';

type Uniforms = Record<string, THREE.IUniform>;

export interface EyeLights {
  readonly mesh: THREE.Mesh;
  begin(): void;
  /**
   * A light at (x, y, z): an eye `size` metres in radius of colour `rgb`, `power` whites bright, with a soft glow of `glow` metres at `gain` about it
   * (either may be none), standing `tall` open against its width. False once the batch is full.
   */
  put(x: number, y: number, z: number, size: number, rgb: ArrayLike<number>, power: number, glow?: number, gain?: number, tall?: number): boolean;
  end(): void;
}

// What every batch reads: the mist as the post pass has it (given by the pipeline once it is made), and how it is being drawn now.
const shared: Uniforms = {
  uPixel: { value: 0.003 },
  uLaid: { value: 0 },
  tDepth: { value: null },
  uProjInv: { value: new THREE.Matrix4() },
};
const batches = new Set<WeakRef<THREE.Mesh>>();
const defines = { FOG_STEPS: 1, FOG_TAIL_STEPS: 1, SHAFT_STEPS: 1, SHAFT_LOOKS: 1, LANTERN_SHAFT_STEPS: 1, LANTERN_SHAFT_LEAST: '1.0' }; // (the chunk of the mist has the post pass's march in it too, which is not asked here)

const meshes = (): THREE.Mesh[] => {
  const out: THREE.Mesh[] = [];
  for (const ref of batches) {
    const mesh = ref.deref();
    if (mesh) out.push(mesh);
    else batches.delete(ref);
  }
  return out;
};

/** The batches that are seen in `scene` and have any light in them. */
export function eyeLightsIn(scene: THREE.Object3D): THREE.Mesh[] {
  return meshes().filter((mesh) => {
    if (!(mesh.geometry as THREE.InstancedBufferGeometry).instanceCount) return false;
    let [top, seen]: [THREE.Object3D, boolean] = [mesh, mesh.visible];
    while (seen && top.parent) seen = (top = top.parent).visible;
    return seen && top === scene;
  });
}

/** Gives the lights the mist they shine through: the post pass's own uniforms, shared. */
export function lightsInMist(post: Uniforms): void {
  for (const [name, uniform] of Object.entries(post)) if (!(name in shared)) shared[name] = uniform;
  shared.tDepth = post.tDepth!;
  shared.uProjInv = post.uProjInv!;
  for (const mesh of meshes()) Object.assign((mesh.material as THREE.ShaderMaterial).uniforms, shared);
}

/** How large a pixel a metre off is, for a picture so many pixels high. */
export const pixelAt = (camera: THREE.Camera, height: number): number => 2 / (height * camera.projectionMatrix.elements[5]!);

/** That of the picture last drawn. */
export const pixelNow = (): number => shared.uPixel!.value as number;

const stage = new THREE.Scene(); // holds them for their own draw alone: each keeps its place in the world's scene
stage.matrixWorldAutoUpdate = false;

/** Draws the lights into the target that is set, over what it holds, against the world's depth. */
export function drawEyeLights(renderer: THREE.WebGLRenderer, lights: readonly THREE.Mesh[], camera: THREE.Camera): void {
  const clear = renderer.autoClear;
  renderer.autoClear = false;
  shared.uLaid!.value = 1;
  stage.children = lights as THREE.Mesh[];
  renderer.render(stage, camera);
  stage.children = [];
  shared.uLaid!.value = 0;
  renderer.autoClear = clear;
}

/** Says for this frame how large its pixels are. */
export function sizeEyeLights(camera: THREE.Camera, height: number): void {
  shared.uPixel!.value = pixelAt(camera, height);
}

export function createEyeLights(capacity: number): EyeLights {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.PlaneGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry);
  const attribute = (name: string, width: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * width), width);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [eye, light, glow] = [attribute('aEye', 4), attribute('aLight', 4), attribute('aGlow', 3)];
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    defines,
    uniforms: { ...shared },
    vertexShader: EYE_LIGHT_VERT,
    fragmentShader: EYE_LIGHT_FRAG,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'eye lights';
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  batches.add(new WeakRef(mesh));
  let count = 0;
  return {
    mesh,
    begin() {
      count = 0;
    },
    put(x, y, z, size, rgb, power, wide = 0, gain = 0, tall = 1) {
      if (count >= capacity) return false;
      eye.setXYZW(count, x, y, z, size);
      light.setXYZW(count, rgb[0]!, rgb[1]!, rgb[2]!, power);
      glow.setXYZ(count, wide, gain, tall);
      count++;
      return true;
    },
    end() {
      geo.instanceCount = count;
      if (count) eye.needsUpdate = light.needsUpdate = glow.needsUpdate = true;
    },
  };
}
