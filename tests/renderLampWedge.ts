/** WebGL fixture for lampWedgeWebGL.test.ts: what is left of a lamp's glow in the mist along a sight that passes it (shaders/fogLamps.ts), with something standing to the +x side of the lamp in its shadow map, or nothing. */
import * as THREE from 'three';
import { LAMP_SHADOWS as L } from '../src/data/fxTuning';
import { LAMP_SLOTS } from '../src/render/shaders/common';
import { FOG_LAMPS_GLSL } from '../src/render/shaders/fogLamps';
import { LAMP_BLOCKS } from '../src/render/shaders/lampShadow';

export interface Sight { from: [number, number, number]; to: [number, number, number]; length: number }

const FACE = 8; // texels a side
const [NEAR, FAR] = [0.3, 12];

/** The share of the glow each sight keeps. `stands`: metres from the lamp at which something fills its +x side. */
export function renderLampWedge(sights: readonly Sight[], stands: number | null): number[] {
  const renderer = new THREE.WebGLRenderer();
  const [across, down] = [LAMP_BLOCKS[0] * 3 * FACE, LAMP_BLOCKS[1] * 2 * FACE];
  const depths = new Float32Array(across * down).fill(1);
  if (stands !== null) for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) depths[y * across + x] = (FAR / (FAR - NEAR)) * (1 - NEAR / stands); // (the first map's first face)
  const atlas = new THREE.DataTexture(depths, across, down, THREE.RedFormat, THREE.FloatType);
  atlas.needsUpdate = true;
  const n = sights.length;
  const told = (of: (s: Sight) => number[]): THREE.DataTexture => {
    const t = new THREE.DataTexture(new Float32Array(sights.flatMap(of)), n, 1, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  const none = (): THREE.Vector4 => new THREE.Vector4();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uLSAtlas: { value: atlas },
      uLSAt: { value: Array.from({ length: L.count }, (_, k) => (k ? none() : new THREE.Vector4(0, 0, 0, 1))) },
      uLSInfo: { value: Array.from({ length: L.count }, () => new THREE.Vector4(NEAR, FAR, 0.05, 0)) },
      uLSBias: { value: new THREE.Vector4(1, 0.05, 0.02, 0) },
      uLampSlot: { value: Array.from({ length: LAMP_SLOTS }, (_, i) => (i ? -1 : 0)) },
      tFrom: { value: told((s) => [...s.from, s.length]) },
      tWay: { value: told((s) => [...s.to, 0]) },
    },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tFrom, tWay;
      ${FOG_LAMPS_GLSL}
      void main() {
        ivec2 at = ivec2(gl_FragCoord.xy);
        vec4 from = texelFetch(tFrom, at, 0);
        gl_FragColor = vec4(lampShaft(0, from.xyz, normalize(texelFetch(tWay, at, 0).xyz), from.w, vec4(0.0, 0.0, 0.0, 10.0), 0.3, 0.5));
      }`,
  });
  const target = new THREE.WebGLRenderTarget(n, 1, { type: THREE.FloatType, depthBuffer: false });
  renderer.setRenderTarget(target);
  renderer.render(new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)), new THREE.Camera());
  const out = new Float32Array(n * 4);
  renderer.readRenderTargetPixels(target, 0, 0, n, 1, out);
  return sights.map((_, i) => out[i * 4]!);
}
