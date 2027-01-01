/**
 * A light that lies on wood (2026-12-31): foxfire in a dead trunk, the phosphorescence on an old oak. It is not a thing set beside the bark, but the bark itself that shines: each stretch of a
 * limb is given as a line with a thickness at either end, a box is drawn round it, and every pixel in the box is asked from the picture's depth where it lies; if that is on the wood, it is
 * given the light that grows there. So it follows whatever is really standing, flare and fork, and whatever grows before it hides it. The pattern is in the wood: threads that run along the
 * grain and meet, in patches, as the fungus runs under the bark; farther off than they can be seen apart they are one dim glow. Render only.
 */

import * as THREE from 'three';
import { LIGHT_KEEP_GLSL } from '../shaders/lightKeep';
import { TONE_GLSL } from '../shaders/tone';
import { drawnSoftly, SOFT_GLSL } from '../softParticles';
import { worldUniforms } from '../worldMaterial';

const VERT = /* glsl */ `
attribute vec4 aFrom; // where the stretch begins, and how thick it is there, metres
attribute vec4 aTo; // where it ends, and how thick
attribute vec4 aShine; // its light, by how strong it is; how much of the wood has it
attribute vec3 aMoved; // how far the wind has it from where it stands still
varying vec3 vEye;
varying vec4 vFrom;
varying vec4 vTo;
varying vec4 vShine;
varying vec3 vMoved;
void main() {
  vec3 w = aTo.xyz - aFrom.xyz;
  float l = max(length(w), 1e-4);
  w /= l;
  vec3 u = normalize(abs(w.y) > 0.9 ? cross(w, vec3(1.0, 0.0, 0.0)) : cross(w, vec3(0.0, 1.0, 0.0)));
  vec3 v = cross(w, u);
  float r = max(aFrom.w, aTo.w) * 1.7 + 0.08;
  vec3 at = aFrom.xyz + w * (position.y + 0.5) * l + (u * position.x + v * position.z) * 2.0 * r;
  vec4 mv = viewMatrix * vec4(at, 1.0);
  vEye = mv.xyz;
  vFrom = aFrom;
  vTo = aTo;
  vShine = aShine;
  vMoved = aMoved;
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
#include <packing>
uniform float uTime;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vEye;
varying vec4 vFrom;
varying vec4 vTo;
varying vec4 vShine;
varying vec3 vMoved;
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
float lot(vec3 p) { return fract(sin(dot(p, vec3(41.3, 289.1, 113.7))) * 43758.5453); }
float cloud(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(lot(i), lot(i + e.yxx), f.x), mix(lot(i + e.xyx), lot(i + e.yyx), f.x), f.y),
             mix(mix(lot(i + e.xxy), lot(i + e.yxy), f.x), mix(lot(i + e.xyy), lot(i + e.yyy), f.x), f.y), f.z);
}
void main() {
  if (uSoft <= 0.0) discard; // (a mirror's picture has no such depth)
  float metres = sceneMetres();
  if (metres > 900.0) discard;
  vec3 at = cameraPosition + transpose(mat3(viewMatrix)) * (vEye * (metres / max(-vEye.z, 1e-4)));
  vec3 w = vTo.xyz - vFrom.xyz, to = at - vFrom.xyz;
  float t = dot(to, w) / max(dot(w, w), 1e-6);
  if (t < 0.0 || t >= 1.0) discard;
  float r = mix(vFrom.w, vTo.w, t), off = length(to - w * t);
  float on = 1.0 - smoothstep(r * 1.3 + 0.02, r * 1.6 + 0.06, off);
  if (on <= 0.0) discard;
  vec3 p = at - vMoved, g = normalize(w);
  vec3 q = p - g * dot(p, g) * 0.72; // (drawn out along the grain)
  float foot = metres * 0.0036; // what one pixel covers, metres
  float patches = cloud(p * 1.9 + 7.0) * 0.65 + cloud(p * 4.3) * 0.35;
  float held = smoothstep(0.78 - 0.5 * vShine.w, 1.02 - 0.5 * vShine.w, patches);
  if (held <= 0.0) discard;
  float a = abs(cloud(q * 11.0) - 0.5), b = abs(cloud(q * 23.0 + 3.0) - 0.5);
  float threads = max(1.0 - smoothstep(0.0, 0.11, a), 0.7 - 0.7 * smoothstep(0.0, 0.13, b));
  threads = mix(threads, 0.42, smoothstep(0.018, 0.06, foot)) * (0.72 + 0.56 * cloud(p * 31.0));
  float breath = 0.86 + 0.14 * sin(uTime * 0.7 + p.y * 2.0 + p.x);
  vec3 c = vShine.rgb * on * held * (0.24 + 0.95 * threads) * breath;
  float fog = clamp((metres - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  c *= 1.0 - 0.4 * fog;
  if (max(c.r, max(c.g, c.b)) < 0.004) discard;
  gl_FragColor = vec4(keepWhole(vec3(0.0), c, 0.0), 1.0);
}
`;

/** One end of a stretch: where it is now, how thick, and how far that is from where it stands in still air. */
export interface WoodEnd { x: number; y: number; z: number; r: number }

export interface WoodGlow {
  readonly mesh: THREE.Mesh;
  begin(): void;
  /** The stretch from `a` to `b` shines in `rgb`, `strong` times as bright as that is written, over `share` of it (0..1); `moved`: how far the wind has it from where it stands still. */
  put(a: WoodEnd, b: WoodEnd, rgb: ArrayLike<number>, strong: number, share: number, mx?: number, my?: number, mz?: number): void;
  end(): void;
}

export function createWoodGlow(capacity: number): WoodGlow {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.BoxGeometry(1, 1, 1) as unknown as THREE.InstancedBufferGeometry);
  const [from, to, shine, moved] = ([['aFrom', 4], ['aTo', 4], ['aShine', 4], ['aMoved', 3]] as const).map(([name, size]) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  }) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: worldUniforms.uTime, uFogNear: worldUniforms.uFogNear, uFogFar: worldUniforms.uFogFar, uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare,
      uSoftDepth: { value: null }, uSoft: { value: 0 },
    },
    vertexShader: VERT, fragmentShader: FRAG,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide,
  });
  const mesh = drawnSoftly(new THREE.Mesh(geo, material));
  mesh.frustumCulled = false;
  mesh.renderOrder = 4; // (over what the small lights lit: render/wonders/glowLights.ts)
  mesh.visible = false;
  let n = 0;
  return {
    mesh,
    begin() {
      n = 0;
    },
    put(a, b, rgb, strong, share, mx = 0, my = 0, mz = 0) {
      if (n >= capacity || strong <= 0.006) return;
      from.setXYZW(n, a.x, a.y, a.z, a.r);
      to.setXYZW(n, b.x, b.y, b.z, b.r);
      shine.setXYZW(n, rgb[0]! * strong, rgb[1]! * strong, rgb[2]! * strong, share);
      moved.setXYZ(n, mx, my, mz);
      n++;
    },
    end() {
      geo.instanceCount = n;
      mesh.visible = n > 0;
      if (n) from.needsUpdate = to.needsUpdate = shine.needsUpdate = moved.needsUpdate = true;
    },
  };
}
