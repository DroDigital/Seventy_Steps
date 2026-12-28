/** WebGL fixture for beamWebGL.test.ts: what the world's own shader makes of a great light's beam (shaders/windowLight.ts), at one point of one beam a texel. */
import * as THREE from 'three';
import type { V3 } from '../src/core/geom';
import { WINDOW_LIGHT_GLSL } from '../src/render/shaders/windowLight';

export interface BeamPoint {
  p: V3;
  source: V3;
  beam: V3; // as the lamp's slot holds it: the way it points along the ground (x, y), and the cosine at its edge (z)
}

export function renderBeams(points: readonly BeamPoint[]): number[] {
  const n = points.length;
  const renderer = new THREE.WebGLRenderer();
  const told = (of: (b: BeamPoint) => V3): THREE.DataTexture => {
    const t = new THREE.DataTexture(new Float32Array(points.flatMap((b) => [of(b).x, of(b).y, of(b).z, 0])), n, 1, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  const material = new THREE.ShaderMaterial({
    uniforms: { tPoint: { value: told((b) => b.p) }, tSource: { value: told((b) => b.source) }, tBeam: { value: told((b) => b.beam) } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tPoint, tSource, tBeam;
      ${WINDOW_LIGHT_GLSL}
      void main() {
        ivec2 at = ivec2(gl_FragCoord.xy);
        gl_FragColor = vec4(windowLightAt(texelFetch(tPoint, at, 0).xyz, texelFetch(tSource, at, 0).xyz, vec4(texelFetch(tBeam, at, 0).xyz, 0.0)));
      }`,
  });
  const target = new THREE.WebGLRenderTarget(n, 1, { type: THREE.FloatType, depthBuffer: false });
  renderer.setRenderTarget(target);
  renderer.render(new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)), new THREE.Camera());
  const out = new Float32Array(n * 4);
  renderer.readRenderTargetPixels(target, 0, 0, n, 1, out);
  return points.map((_, i) => out[i * 4]!);
}
