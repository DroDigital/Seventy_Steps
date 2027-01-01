/** WebGL fixture for softShadowWebGL.test.ts: what a flame of some breadth leaves of its light behind a thin bar, read by the game's own `softLit` from a map with nothing in it but the bar and the ground behind. */
import * as THREE from 'three';
import { LAMP_SHADOWS as L } from '../src/data/fxTuning';
import { FACE_SCALE } from '../src/render/shaders/lampShadow';
import { SOFT_SHADOW_GLSL } from '../src/render/shaders/softShadow';

const SIZE = 160; // pixels a side
const SPAN = [L.near, 40] as const; // the nearest and the farthest the map sees, metres
const FLAME = L.broad.great * FACE_SCALE; // a hall's great window
const GROUND = 10; // metres from it to the ground
/** What stands on that ground: metres from the window, the half of its breadth, and the metres of ground the drawing shows about it. */
export const BARS = { chair: { at: 9.7, half: 0.03, about: 1 }, leg: { at: 9.4, half: 0.07, about: 1.4 }, rail: { at: 7, half: 0.08, about: 3 }, column: { at: 6, half: 0.3, about: 6 } } as const;

export type Soft = Record<keyof typeof BARS, { off: number; most: number; grain: number; deep: number; seen: number }>;

/** The share of a round of radius `r` about `x` that a bar of half-breadth `h` about 0 covers. */
function covered(x: number, h: number, r: number): number {
  const part = (d: number): number => { // the share of it that lies left of `d`
    const k = Math.min(1, Math.max(-1, d / r));
    return 0.5 + (k * Math.sqrt(1 - k * k) + Math.asin(k)) / Math.PI;
  };
  return part(h - x) - part(-h - x);
}

/** For each bar: how far a pixel in its shadow lies from the truth, on average and in the worst hundredth, how far from the four about it, and how much of the light its darkest pixels should keep. */
export function renderSoftShadow(): Soft {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType });
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const [near, far] = SPAN;
  const depth = (metres: number): number => (far / (far - near)) * (1 - near / metres);
  const map = new THREE.DataTexture(new Float32Array(L.size * L.size), L.size, L.size, THREE.RedFormat, THREE.FloatType);
  const edge = [(2 * L.edge[0]) / L.size, L.edge[1]] as const;
  const look = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uAcross: { value: 1 }, uEdge: { value: new THREE.Vector2(...edge) }, uNear1: { value: 1.004 / GROUND }, uSpan: { value: new THREE.Vector2(near, far) }, uFlame: { value: FLAME } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `${SOFT_SHADOW_GLSL}
      varying vec2 vAt;
      uniform highp sampler2D uMap;
      uniform float uAcross, uNear1, uFlame;
      uniform vec2 uSpan, uEdge;
      void main() { gl_FragColor = vec4(softLit(uMap, vec4(0.5), vAt * 0.5 * uAcross, uNear1, vec2(0.0), uSpan, uFlame, uEdge, softTurn()), 0.0, 0.0, 1.0); }`,
  });
  const scene = new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), look));
  const out = {} as Soft;
  for (const [name, bar] of Object.entries(BARS) as [keyof typeof BARS, (typeof BARS)[keyof typeof BARS]][]) {
    const texels = map.image.data as Float32Array;
    const broad = Math.round((bar.half / bar.at) * FACE_SCALE * L.size / 2); // the half of it, in whole texels
    for (let j = 0; j < L.size; j++) for (let i = 0; i < L.size; i++) texels[j * L.size + i] = depth(Math.abs(i + 0.5 - L.size / 2) < broad ? bar.at : GROUND);
    map.needsUpdate = true;
    const across = (bar.about / GROUND) * FACE_SCALE;
    look.uniforms.uAcross!.value = across;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    const raw = new Float32Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, raw);
    const got = (i: number, j: number): number => raw[(j * SIZE + i) * 4]!;
    const wide = Math.max(edge[0], FLAME * (1 / bar.at - 1.004 / GROUND));
    const truth = (i: number): number => 1 - covered(((i + 0.5) / SIZE - 0.5) * across, (2 * broad) / L.size, wide);
    const offs: number[] = [];
    let [grain, deep] = [0, 1];
    for (let j = 1; j < SIZE - 1; j++) for (let i = 1; i < SIZE - 1; i++) {
      if (truth(i) > 0.97) continue; // (the open floor)
      offs.push(Math.abs(got(i, j) - truth(i)));
      grain += Math.abs(got(i, j) - (got(i - 1, j) + got(i + 1, j) + got(i, j - 1) + got(i, j + 1)) / 4);
      deep = Math.min(deep, truth(i));
    }
    offs.sort((a, b) => a - b);
    out[name] = { off: offs.reduce((a, b) => a + b, 0) / offs.length, most: offs[Math.floor(offs.length * 0.99)]!, grain: grain / offs.length, deep, seen: offs.length };
  }
  return out;
}
