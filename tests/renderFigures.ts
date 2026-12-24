/**
 * WebGL fixture for figuresWebGL.test.ts: the investigator on foot with each weapon and at each distance, and each thing he drives, drawn for real. Gives how much of the picture
 * each covers, how bright the two halves of him are with his flame to either side of him, and how many textures the hungriest of his materials reads.
 */
import * as THREE from 'three';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure } from '../src/render/figures';
import { createMount, type MountId } from '../src/render/mounts';
import { createPlayerCloth } from '../src/render/playerCloth';
import { pose } from '../src/render/poses';
import { worldUniforms as u } from '../src/render/worldMaterial';

export async function renderFigures(model: string) {
  THREE.ColorManagement.enabled = false;
  const bytes = Uint8Array.from(atob(model), (c) => c.charCodeAt(0));
  globalThis.fetch = (async () => new Response(bytes)) as typeof fetch;
  await loadFigureModels(['investigator']);
  const renderer = new THREE.WebGLRenderer();
  const size = 160;
  const target = new THREE.WebGLRenderTarget(size, size);
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x000000, 0);
  u.uAmbient.value.setScalar(0.8);
  u.uLightDir.value.set(-0.35, 0.67, 1).normalize();
  u.uLightColor.value.set(0.8, 0.76, 0.64);
  const picture = (what: THREE.Object3D, span: number, height: number, from: THREE.Vector3): Uint8Array => {
    const scene = new THREE.Scene();
    scene.add(what);
    const camera = new THREE.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.1, 100);
    camera.position.copy(from);
    camera.lookAt(0, height, 0);
    u.uCamPos.value.copy(camera.position);
    renderer.render(scene, camera);
    const data = new Uint8Array(size * size * 4);
    renderer.readRenderTargetPixels(target, 0, 0, size, size, data);
    return data;
  };
  const covered = (what: THREE.Object3D, span: number, height: number, away = 6): number => {
    const data = picture(what, span, height, new THREE.Vector3(away * 0.6, height + 0.5, away * 0.8));
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 0) n++;
    return n / (size * size);
  };
  // his flame at his left, then at his right, no other light but a little of the sky's: how bright each half of him is (his left is the picture's right)
  const flame: Record<'left' | 'right', [his_right: number, his_left: number]> = { left: [0, 0], right: [0, 0] };
  const lit = (what: THREE.Object3D): void => {
    const kept = [u.uAmbient.value.clone(), u.uLightColor.value.clone(), u.uLanternColor.value.clone(), u.uFlamePos.value] as const;
    u.uAmbient.value.setScalar(0.1);
    u.uLightColor.value.setScalar(0);
    u.uLanternColor.value.set(1, 0.8, 0.6);
    for (const [side, x] of [['left', 0.7], ['right', -0.7]] as const) {
      u.uFlamePos.value = new THREE.Vector3(x, 1.1, 0.5);
      const data = picture(what, 2.4, 0.95, new THREE.Vector3(0, 0.95, 6));
      const n = [0, 0];
      for (let i = 0; i < data.length; i += 4) {
        const sum = data[i] + data[i + 1] + data[i + 2], half = (i / 4) % size < size / 2 ? 0 : 1;
        if (!sum) continue;
        n[half]++;
        flame[side][half] += sum / 3;
      }
      flame[side] = [flame[side][0] / n[0], flame[side][1] / n[1]];
    }
    u.uAmbient.value.copy(kept[0]);
    u.uLightColor.value.copy(kept[1]);
    u.uLanternColor.value.copy(kept[2]);
    u.uFlamePos.value = kept[3];
  };
  const shares: Record<string, number> = {};
  for (const weapon of ['cane', 'axe', 'razor', 'cutlass', 'rapier'] as const) {
    const f = buildFigure('player');
    pose(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, flinch: 0, rollYaw: 0, time: 1, weapon });
    for (const [id, mesh] of Object.entries(f.arms ?? {})) mesh.visible = id === weapon;
    f.root.updateMatrixWorld(true);
    createPlayerCloth(f)?.(1);
    shares[weapon] = covered(f.root, 2.4, 0.95);
    if (weapon === 'cane') for (const away of [20, 40]) shares[`${weapon} at ${away} m`] = covered(f.root, 2.4, 0.95, away);
    if (weapon === 'cane') lit(f.root);
  }
  for (const id of ['chariot', 'grey', 'automobile'] as MountId[]) {
    const m = createMount(id);
    m.update({ time: 1, dt: 1 / 60, speed: 3, turn: 0, rider: false });
    m.root.updateMatrixWorld(true);
    shares[id] = covered(m.root, 7, 1.2, 14);
  }
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const samplers = new Set<number>([gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_ARRAY_SHADOW, gl.INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D_ARRAY]);
  const units = Math.max(...renderer.info.programs!.map((p) => {
    const program = (p as unknown as { program: WebGLProgram }).program;
    let n = 0;
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const at = gl.getActiveUniform(program, i)!;
      if (samplers.has(at.type)) n += at.size;
    }
    return n;
  }));
  return { shares, flame, units };
}
