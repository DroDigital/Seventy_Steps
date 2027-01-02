/**
 * The small lights that are the thing itself (2026-12-31): the cold fires at the ends of a bough, a firefly, a spark in the sea. One instanced batch for all of them: a `pip` is a point with
 * a soft bloom about it; a `brush` is St Elmo's fire as sailors drew it, a little plume of rays from one point; a `sheen` lies flat on the water, torn into threads. None is ever thinner than
 * a pixel of the picture: farther off it grows dimmer, not smaller. Their hue is kept through the realm's grade, and where they shine the mist is laid by their own distance (as the medusae
 * have it: shaders/medusa.ts). Render only.
 */

import * as THREE from 'three';
import { LIGHT_KEEP_GLSL } from '../shaders/lightKeep';
import { TONE_GLSL } from '../shaders/tone';
import { drawnSoftly, SOFT_GLSL } from '../softParticles';
import { worldUniforms } from '../worldMaterial';

export const FLECK = { pip: 0, brush: 1, sheen: 2 } as const;

const VERT = /* glsl */ `
attribute vec4 aSpot; // where it is, and its half width, metres
attribute vec4 aLight; // its colour, by how strong it is
attribute vec4 aForm; // which form it has, a chance of its own, and (a brush) the way it points on the level
uniform vec2 uRes;
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vQ;
varying vec3 vLight;
varying vec2 vForm;
varying float vMetres;
void main() {
  vec4 mv = viewMatrix * vec4(aSpot.xyz, 1.0);
  float r = aSpot.w, least = 1.7 * -mv.z * 2.0 / (projectionMatrix[1][1] * uRes.y);
  float big = max(r, least), dim = clamp(r / big, 0.0, 1.0);
  vQ = position.xy * 2.0;
  if (aForm.x > 1.5) mv = viewMatrix * vec4(aSpot.xyz + vec3(vQ.x * r, 0.0, vQ.y * r), 1.0);
  else if (aForm.x > 0.5) {
    vec2 up = normalize((viewMatrix * vec4(aForm.z, 1.0, aForm.w, 0.0)).xy + vec2(0.0, 1e-4));
    mv.xy += (vec2(up.y, -up.x) * vQ.x + up * (vQ.y + 0.7)) * big;
  } else mv.xy += vQ * big;
  vMetres = -mv.z;
  float fog = clamp((length(mv.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  vLight = aLight.rgb * (1.0 - 0.45 * fog) * mix(dim, 1.0, 0.25) * dim;
  vForm = aForm.xy;
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
#include <packing>
uniform float uTime;
uniform vec2 uProj;
varying vec2 vQ;
varying vec3 vLight;
varying vec2 vForm;
varying float vMetres;
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  float d = dot(vQ, vQ), a;
  if (d >= 1.0) discard;
  if (vForm.x < 0.5) a = exp(-d * 26.0) * 1.3 + 0.3 * (1.0 - d) * (1.0 - d) * (1.0 - d);
  else if (vForm.x < 1.5) { // a tongue of flame upon one point, that lengthens, shortens and licks to one side; thin rays out of its foot, and a breath of light about it
    vec2 q = vQ + vec2(0.0, 0.7);
    float r = length(q), way = atan(q.x, q.y), own = vForm.y * 50.0;
    float high = 0.75 + 0.8 * grain(vec2(own, uTime * 5.0)), up = q.y / high;
    float side = q.x - (0.2 * sin(q.y * 4.5 - uTime * 8.0 + own) + 0.12 * sin(uTime * 2.3 + own * 1.7)) * q.y * q.y;
    float wide = 0.3 * sqrt(max(0.0, 1.0 - up)) * smoothstep(-0.2, 0.25, q.y);
    float tongue = smoothstep(wide, wide * 0.25, abs(side)) * smoothstep(1.0, 0.75, up) * step(-0.2, q.y);
    float ray = pow(0.5 + 0.5 * cos(way * 9.0 + own * 0.4 + 0.6 * sin(uTime * 7.0 + own)), 4.0) * smoothstep(0.85, 0.1, r) * smoothstep(1.7, 0.8, abs(way));
    a = 0.9 * tongue * (1.15 - 0.55 * up) + 0.3 * ray + 0.45 * exp(-r * r * 20.0) + 0.1 * (1.0 - d) * (1.0 - d);
  } else {
    vec2 p = vQ * 3.2 + vForm.y * 40.0;
    float w = grain(p + uTime * 0.25) - grain(p * 1.7 - uTime * 0.2);
    a = (0.16 + 0.95 * smoothstep(0.22, 0.0, abs(w))) * (1.0 - d) * (1.0 - d) * (0.55 + 0.9 * grain(p * 3.0 + vec2(uTime * 0.7, 0.0)));
  }
  vec3 c = vLight * a;
  if (vForm.x > 0.5 && vForm.x < 1.5) { // (its hue is not the same out along it, nor to one side and the other)
    float most = max(vLight.r, max(vLight.g, vLight.b)), out_ = smoothstep(0.1, 1.1, length(vQ + vec2(0.0, 0.7)));
    vec3 turned = mix(vLight.brg, vLight.gbr, 0.5 + 0.5 * sin(vQ.x * 3.0 + uTime * 1.1 + vForm.y * 30.0));
    c = mix(c, a * mix(turned, vec3(most), 0.35), out_ * 0.6);
  }
  float most = max(c.r, max(c.g, c.b));
  if (most < 0.004) discard;
  c = mix(c, vec3(most), 0.35 * smoothstep(0.8, 1.7, most)); // (white where it burns)
  if (vForm.x < 1.5) c *= softShare(vMetres);
  gl_FragColor = vec4(keepWhole(vec3(0.0), c, scenePerson()), 1.0);
  float at = gl_FragCoord.z;
  if (uSoft > 0.0) {
    float m = mix(min(sceneMetres(), 990.0), vMetres, clamp(most * 1.6, 0.0, 1.0));
    at = min(0.5 * (uProj.y - uProj.x * m) / m + 0.5, 0.999999);
  }
  gl_FragDepth = at;
}
`;

export interface Flecks {
  readonly mesh: THREE.Mesh;
  begin(): void;
  /** One of `form` at (x, y, z), `half` metres to its edge, of a colour `strong` times as bright as it is written; `lx`, `lz`: how far a brush leans over. */
  put(form: number, x: number, y: number, z: number, half: number, rgb: ArrayLike<number>, strong: number, seed: number, lx?: number, lz?: number): void;
  end(): void;
}

export function createFlecks(capacity: number): Flecks {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.PlaneGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry);
  const [spot, light, own] = ['aSpot', 'aLight', 'aForm'].map((name) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  }) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: worldUniforms.uTime, uRes: worldUniforms.uRes, uFogNear: worldUniforms.uFogNear, uFogFar: worldUniforms.uFogFar, uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare,
      uSoftDepth: { value: null }, uSoft: { value: 0 }, uProj: { value: new THREE.Vector2() },
    },
    vertexShader: VERT, fragmentShader: FRAG,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    transparent: true, depthWrite: true, side: THREE.DoubleSide,
  });
  const mesh = drawnSoftly(new THREE.Mesh(geo, material));
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  mesh.onBeforeRender = (_r, _s, camera) => {
    const e = (camera as THREE.PerspectiveCamera).projectionMatrix.elements;
    (material.uniforms.uProj!.value as THREE.Vector2).set(e[10]!, e[14]!);
    material.uniformsNeedUpdate = true;
  };
  let n = 0;
  return {
    mesh,
    begin() {
      n = 0;
    },
    put(form, x, y, z, half, rgb, strong, seed, lx = 0, lz = 0) {
      if (n >= capacity || strong <= 0.01) return;
      spot.setXYZW(n, x, y, z, half);
      light.setXYZW(n, rgb[0]! * strong, rgb[1]! * strong, rgb[2]! * strong, 1);
      own.setXYZW(n, form, seed, lx, lz);
      n++;
    },
    end() {
      geo.instanceCount = n;
      mesh.visible = n > 0;
      if (n) spot.needsUpdate = light.needsUpdate = own.needsUpdate = true;
    },
  };
}
