/** WebGL fixture for mountWebGL.test.ts: each mount drawn by the game's own shaders, whole, and a horse's legs alone. */
import * as THREE from 'three';
import { MOUNTS, OFFERED_MOUNT_IDS, type MountId } from '../src/data/mounts';
import { forgetMountModels, loadMountModels, MOUNT_MODELS } from '../src/render/mountModels';
import { createMount } from '../src/render/mounts';
import { worldUniforms } from '../src/render/worldMaterial';

const SIZE = 256;

export interface MountDrawn {
  whole: number; // the pixels it is drawn on, standing alone...
  legs: { pixels: number; low: number; high: number } | null; // ...and of its instanced limbs alone, with the least and the greatest height drawn (null: it has none)
  glass: { pixels: number; through: number }; // its lamps' glass alone, and how much of a white ground is seen through it (the middle of its pixels)
}

/** `files`: the baked models (public/mounts), base64 by name: the mounts are drawn as they are built in code, and then again on their models. */
export async function renderMounts(files: Record<string, string>): Promise<Record<string, MountDrawn>> {
  THREE.ColorManagement.enabled = false;
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [40, 120];
  worldUniforms.uAmbient.value.set(1, 1, 1);
  worldUniforms.uMarkCharacters.value = 1; // as the game draws them (render/pipeline.ts)
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  renderer.setClearColor(0x0000ff, 1);
  const camera = new THREE.OrthographicCamera(-4, 4, 5, -3, 0.1, 60); // from its side, eight metres of it, level with the ground's own height
  camera.position.set(30, 0, 1);
  camera.lookAt(0, 0, 1);
  const pixels = (scene: THREE.Scene): { pixels: number; low: number; high: number } => {
    renderer.render(scene, camera);
    const raw = new Uint8Array(SIZE * SIZE * 4);
    const gl = renderer.getContext();
    gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    const out = { pixels: 0, low: Infinity, high: -Infinity };
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      if (raw[i] === 0 && raw[i + 1] === 0 && raw[i + 2] === 255) continue;
      const up = -3 + ((y + 0.5) / SIZE) * 8;
      out.pixels++;
      out.low = Math.min(out.low, up);
      out.high = Math.max(out.high, up);
    }
    return out;
  };
  /** What is seen through the glass of `root`, drawn alone: what a white ground behind it adds to a black one. */
  const through = (root: THREE.Object3D): { pixels: number; through: number } => {
    const scene = new THREE.Scene();
    scene.add(root);
    root.traverse((o) => { if (o instanceof THREE.Mesh) o.visible = (o.material as THREE.Material).transparent && (o.material as THREE.ShaderMaterial).defines?.SURF_GLASS !== undefined; });
    const near = new THREE.OrthographicCamera(-4, 4, 5, -3, 0.1, 60);
    near.position.set(20, 3, 20);
    near.lookAt(0, 1, 0);
    const [black, white] = [0x000000, 0xffffff].map((ground) => {
      renderer.setClearColor(ground, 1);
      renderer.render(scene, near);
      const raw = new Uint8Array(SIZE * SIZE * 4);
      const gl = renderer.getContext();
      gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, raw);
      return raw;
    }) as [Uint8Array, Uint8Array];
    renderer.setClearColor(0x0000ff, 1);
    const seen: number[] = [];
    for (let i = 0; i < black.length; i += 4) if (white[i]! - black[i]! < 250) seen.push((white[i]! - black[i]!) / 255);
    seen.sort((a, b) => a - b);
    return { pixels: seen.length, through: seen[seen.length >> 1] ?? 1 };
  };
  const drawn: Record<string, MountDrawn> = {};
  const ids = Object.keys(MOUNTS) as MountId[];
  const draw = (id: MountId, name: string): void => {
    const mount = createMount(id);
    const scene = new THREE.Scene();
    scene.add(mount.root);
    mount.update({ time: 0.4, dt: 0.016, speed: 0 });
    const whole = pixels(scene).pixels;
    mount.root.traverse((o) => { if (o instanceof THREE.LOD) o.autoUpdate = false; }); // (or a level hidden below is shown again as it is drawn)
    const limbs: THREE.Object3D[] = [];
    mount.root.traverse((o) => { if (o instanceof THREE.InstancedMesh) limbs.push(o); });
    mount.root.traverse((o) => { if (o instanceof THREE.Mesh && !limbs.includes(o)) o.visible = false; });
    const legs = limbs.length ? pixels(scene) : null;
    worldUniforms.uAmbient.value.setScalar(0.1); // (no light to wash either ground out)
    drawn[name] = { whole, legs, glass: through(mount.root) };
    worldUniforms.uAmbient.value.setScalar(1);
    mount.dispose();
  };
  for (const id of ids) draw(id, id);
  window.fetch = async (url) => new Response(Uint8Array.from(atob(files[/(\w+)\.s7m/.exec(String(url))![1]!]!), (c) => c.charCodeAt(0)));
  await loadMountModels(MOUNT_MODELS);
  for (const id of OFFERED_MOUNT_IDS) draw(id, `${id}, modelled`);
  forgetMountModels();
  renderer.dispose();
  return drawn;
}
