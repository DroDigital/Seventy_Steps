/** WebGL fixture for figuresWebGL.test.ts: the investigator on foot with each weapon and at each distance, and each thing he drives, drawn for real. Gives how many pixels each covers. */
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
  const covered = (what: THREE.Object3D, span: number, height: number, away = 6): number => {
    const scene = new THREE.Scene();
    scene.add(what);
    const camera = new THREE.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.1, 100);
    camera.position.set(away * 0.6, height + 0.5, away * 0.8);
    camera.lookAt(0, height, 0);
    u.uCamPos.value.copy(camera.position);
    renderer.render(scene, camera);
    const data = new Uint8Array(size * size * 4);
    renderer.readRenderTargetPixels(target, 0, 0, size, size, data);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 0) n++;
    return n / (size * size);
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
  }
  for (const id of ['chariot', 'grey', 'automobile'] as MountId[]) {
    const m = createMount(id);
    m.update({ time: 1, dt: 1 / 60, speed: 3, turn: 0, rider: false });
    m.root.updateMatrixWorld(true);
    shares[id] = covered(m.root, 7, 1.2, 14);
  }
  return shares;
}
