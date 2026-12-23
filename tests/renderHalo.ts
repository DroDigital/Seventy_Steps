/** WebGL fixture for haloWebGL.test.ts: a lamp's halo drawn as the pipeline draws it (render/softParticles.ts), alone, against what stands behind it, and with solid things in its glow. */
import * as THREE from 'three';
import { createHalos } from '../src/render/halos';
import { createSoftDepth, drawSoft } from '../src/render/softParticles';
import { worldUniforms } from '../src/render/worldMaterial';

const SIZE = 128;
export type Line = number[]; // the red of the middle column of the picture, from its foot to its head

export function renderHalo(): Record<'alone' | 'wall' | 'slope' | 'slab' | 'before', Line> {
  THREE.ColorManagement.enabled = false;
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [40, 120];
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(SIZE, SIZE) });
  const depth = createSoftDepth(target.depthTexture!, SIZE, SIZE);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 60);
  camera.position.set(0, 0, 6);
  camera.updateMatrixWorld();
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  const line = (...solids: THREE.BufferGeometry[]): Line => {
    const scene = new THREE.Scene();
    const halos = createHalos(1, 0.5);
    halos.begin();
    halos.put(0, 0, 0, 1, [1, 1, 1], 1); // a metre about the origin
    halos.end();
    scene.add(halos.mesh, ...solids.map((g) => new THREE.Mesh(g, black)));
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    drawSoft(renderer, target, depth, [halos.mesh], camera, () => {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    });
    const raw = new Uint16Array(4 * SIZE);
    renderer.readRenderTargetPixels(target, SIZE / 2, 0, 1, SIZE, raw);
    return Array.from({ length: SIZE }, (_, i) => THREE.DataUtils.fromHalfFloat(raw[i * 4]!));
  };
  return {
    alone: line(),
    wall: line(new THREE.PlaneGeometry(9, 9).translate(0, 0, -0.05)), // (the wall a lamp hangs on)
    slope: line(new THREE.PlaneGeometry(9, 9).rotateX(-0.95).translate(0, 0, 0.35)), // (a roof that runs up through its glow, away from the eye)
    slab: line(new THREE.BoxGeometry(3, 0.24, 1.7).translate(0, -0.42, 0)), // (a gallery's floor under it: its near edge stands farther out than the disc a halo is)
    before: line(new THREE.PlaneGeometry(9, 9).translate(0, 0, 1.6)), // (a wall between it and the eye)
  };
}
