/** WebGL fixture for haloWebGL.test.ts: a lamp's halo drawn as the pipeline draws it (render/softParticles.ts), alone, against what stands behind it, and with solid things in its glow. */
import * as THREE from 'three';
import { FX } from '../src/data/tuning';
import { createHalos } from '../src/render/halos';
import { createSoftDepth, drawSoft } from '../src/render/softParticles';
import { worldUniforms } from '../src/render/worldMaterial';

const SIZE = 128;
export type Line = number[]; // the red of the middle column of the picture, from its foot to its head

/**
 * 2027-01-02: a lamp's warm glow in a realm all of whose grade is red, over a wall and over a person: what the last pass makes of each, which takes the whole grade from the one and a share of it from the
 * other. Written for a wall alone, the glow on his coat was a vivid green.
 */
export function gradedGlow(): { wall: number[]; person: number[]; lamp: number[] } {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(SIZE, SIZE) });
  const depth = createSoftDepth(target.depthTexture!, target.texture, SIZE, SIZE);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 60);
  camera.position.set(0, 0, 6);
  camera.updateMatrixWorld();
  const red = new THREE.Vector3(2.6, 0.55, 0.9); // (a tint at brightness 1, each of the grade's four)
  for (const t of worldUniforms.uSpriteTints.value as THREE.Vector3[]) t.copy(red);
  const share = 0.7;
  worldUniforms.uGradeShare.value = share;
  const lamp = [0.5, 0.36, 0.2];
  const lum = (c: number[]): number => c[0]! * 0.2126 + c[1]! * 0.7152 + c[2]! * 0.0722;
  const seen = (mark: number, takes: number): number[] => {
    const scene = new THREE.Scene();
    const halos = createHalos(1, 0.5, true);
    halos.begin();
    halos.put(0, 0, 0, 1, lamp, 1);
    halos.end();
    scene.add(halos.mesh, new THREE.Mesh(new THREE.PlaneGeometry(9, 9).translate(0, 0, -0.05), new THREE.ShaderMaterial({
      vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, ${mark.toFixed(2)}); }`,
    })));
    renderer.setRenderTarget(target);
    drawSoft(renderer, target, depth, [halos.mesh], camera, () => {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    });
    const raw = new Uint16Array(4);
    renderer.readRenderTargetPixels(target, SIZE / 2 + 12, SIZE / 2, 1, 1, raw);
    const c = [0, 1, 2].map((i) => THREE.DataUtils.fromHalfFloat(raw[i]!));
    const s = share * takes;
    return c.map((v, i) => v + (lum(c) * red.getComponent(i) - v) * s); // (the grade: shaders/post.ts `isolate`)
  };
  return { wall: seen(1, 1), person: seen(0.75, FX.charShare), lamp };
}

export function renderHalo(): Record<'alone' | 'wall' | 'slope' | 'slab' | 'before', Line> {
  THREE.ColorManagement.enabled = false;
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [40, 120];
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(SIZE, SIZE) });
  const depth = createSoftDepth(target.depthTexture!, target.texture, SIZE, SIZE);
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
