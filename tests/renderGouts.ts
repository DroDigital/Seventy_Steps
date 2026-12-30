/** WebGL fixture for goutWebGL.test.ts: strands of blood as the particles' shader draws them (render/shaders/particleMasks.ts `goutMask`), each alone on a black square, and how broad each stands from its tail to its head. */
import * as THREE from 'three';
import { PARTICLE_SHAPES } from '../src/render/particles';
import { particleMasksGlsl } from '../src/render/shaders/particleMasks';

const WIDE = 24; // pixels to a strand's breadth

export interface Gout { len: number; thick: number; /** Of its quad's breadth, how much is blood at each step from its tail to its head. */ broad: number[]; /** Whether any of it lies on the rim of the quad, where it would be cut off. */ rim: boolean }

export function renderGouts(of: readonly { len: number; thick: number }[]): Gout[] {
  const renderer = new THREE.WebGLRenderer();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const material = new THREE.ShaderMaterial({
    uniforms: { uPuffs: { value: null }, uMarks: { value: null }, uSheets: { value: null }, uThick: { value: 0 }, uLen: { value: 1 } },
    vertexShader: 'varying vec2 vQ; void main() { vQ = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vQ; uniform float uThick; uniform float uLen;\n${particleMasksGlsl(PARTICLE_SHAPES)}\nvoid main() { gl_FragColor = vec4(vec3(mask(vQ, SH_GOUT, uThick, uLen)), 1.0); }`,
  });
  const scene = new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return of.map(({ len, thick }) => {
    const long = Math.round(WIDE * len);
    const target = new THREE.WebGLRenderTarget(long, WIDE);
    [material.uniforms.uThick.value, material.uniforms.uLen.value] = [thick, len];
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    const px = new Uint8Array(long * WIDE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, long, WIDE, px);
    target.dispose();
    const on = (x: number, y: number): boolean => px[(y * long + x) * 4] > 127;
    const broad = Array.from({ length: long }, (_, x) => Array.from({ length: WIDE }, (__, y) => on(x, y)).filter(Boolean).length / WIDE);
    return { len, thick, broad, rim: broad.some((_, x) => on(x, 0) || on(x, WIDE - 1)) || Math.max(broad[0], broad[long - 1]) > 0.4 };
  });
}
