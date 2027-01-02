/**
 * Light in the air of the place a boss is fought in (2026-12-25; data/keyLights.ts Shaft): down from a pane, a gap in a roof or a grate to
 * where it falls. Each is a body of light, a cone cut off at both ends, not a card: a pixel has as much of it as the eye looks through,
 * to where the world stands behind it (render/softParticles.ts gives the depth), so one may walk into a shaft, round it, and stand a
 * horror in it. The dust in it drifts, and what it falls on is brighter there. Drawn after the world with the halos, in the game's own
 * picture alone. Render only.
 *
 * 2026-12-28: a cone ends square to its own way, and nearly every one of these comes down aslant, so it ended with half its foot still in the
 * air: the pool it throws was cut in two along a hard edge on the floor, and the light over the far half was not there. It runs on
 * (`runsPast`) until the whole of it has met the floor, and the world's own depth ends it.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { KEY, STAGE_LIGHTS, type Shaft } from '../data/keyLights';
import { stageAbout, type BossStage } from '../world/bossStages';
import { softBatch } from './halos';
import { stageLit } from './keyLights';
import { hexToRgb } from './palette';
import { CONE_SPAN_GLSL } from './shaders/coneSpan';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { SOFT_GLSL } from './softParticles';
import { worldUniforms } from './worldMaterial';

const MOST = 12;

const VERT = /* glsl */ `
attribute vec4 aFrom; // where it comes in, and its radius there
attribute vec4 aTo; // where it falls, and its radius there
attribute vec4 aTone; // its light, and the metres it runs on past its foot
uniform float uSoft;
varying vec3 vAt;
varying vec4 vFrom;
varying vec4 vTo;
varying vec4 vTone;
void main() {
  vec3 axis = aTo.xyz - aFrom.xyz;
  float len = length(axis);
  axis /= len;
  vec3 side = normalize(cross(axis, abs(axis.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(side, axis);
  float s = position.y * (1.0 + aTone.w / len);
  float r = mix(aFrom.w, aTo.w, s) * 1.06;
  vec3 at = mix(aFrom.xyz, aTo.xyz, s) + (side * position.x + up * position.z) * r + axis * (position.y - 0.5) * 0.3;
  vAt = at;
  vFrom = aFrom;
  vTo = aTo;
  vTone = aTone;
  gl_Position = uSoft > 0.0 ? projectionMatrix * viewMatrix * vec4(at, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); // (no depth to end it by: not drawn)
}
`;

const FRAG = /* glsl */ `
#include <packing>
varying vec3 vAt;
varying vec4 vFrom;
varying vec4 vTo;
varying vec4 vTone;
uniform float uTime;
uniform float uShare;
uniform float uPool; // how much brighter what it falls on is
uniform vec3 uAhead; // the way the lens looks
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${CONE_SPAN_GLSL}
float grain(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 h = i.x + i.y * 57.0 + i.z * 113.0 + vec4(0.0, 1.0, 57.0, 58.0);
  vec4 low = fract(sin(h) * 43758.5453);
  vec4 high = fract(sin(h + 113.0) * 43758.5453);
  vec4 z = mix(low, high, f.z);
  vec2 y = mix(z.xy, z.zw, f.y);
  return mix(y.x, y.y, f.x);
}
void main() {
  vec3 way = normalize(vAt - cameraPosition);
  vec3 axis = vTo.xyz - vFrom.xyz;
  float len = length(axis);
  axis /= len;
  vec3 w = cameraPosition - vFrom.xyz;
  float along = dot(way, axis);
  float off = dot(w, axis);
  vec3 wp = w - axis * off;
  vec3 dp = way - axis * along;
  float end = len + vTone.w;
  float k = (vTo.w - vFrom.w) / len;
  float r0 = vFrom.w + k * off;
  float wall = sceneMetres() / max(dot(way, uAhead), 0.05);
  vec2 ends = vec2(0.0, wall);
  if (abs(along) > 1e-4) { // between its ends
    float e0 = -off / along;
    float e1 = (end - off) / along;
    ends = vec2(max(0.0, min(e0, e1)), min(wall, max(e0, e1)));
  } else if (off < 0.0 || off > end) discard;
  vec2 span = coneSpan(dot(dp, dp) - k * k * along * along, dot(wp, dp) - k * along * r0, dot(wp, wp) - r0 * r0, k * along, ends.x, ends.y);
  float t0 = span.x;
  float t1 = span.y;
  vec3 side = normalize(cross(axis, abs(axis.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(side, axis);
  float lit = 0.0;
  if (t1 > t0) {
    const int STEPS = 9;
    float step1 = (t1 - t0) / float(STEPS);
    for (int i = 0; i < STEPS; i++) {
      vec3 p = w + way * (t0 + (float(i) + 0.5) * step1);
      float y = dot(p, axis);
      vec3 q = p - axis * y;
      float r = vFrom.w + k * y;
      float body = max(1.0 - dot(q, q) / (r * r), 0.0);
      vec2 across = vec2(dot(q, side), dot(q, up)) / r;
      float ray = grain(vec3(across * 3.4, uTime * 0.03 + vFrom.x)); // streaked along its length
      float dust = grain((p + vFrom.xyz) * 0.55 + vec3(uTime * 0.05, uTime * 0.03, uTime * 0.04));
      lit += body * sqrt(body) * (0.45 + 0.75 * ray) * (0.55 + 0.9 * dust) * mix(1.15, 0.6, min(y / len, 1.0));
    }
    lit *= step1;
  }
  vec3 there = w + way * wall; // where the world stands behind it: brighter, where it falls
  float ty = dot(there, axis);
  vec3 tq = there - axis * ty;
  float tr = vFrom.w + k * ty;
  float pool = ty > 0.0 ? smoothstep(1.0, 0.3, length(tq) / tr) * smoothstep(0.3, 0.8, ty / len) * (1.0 - smoothstep(end - 0.3, end, ty)) : 0.0;
  vec3 air = vTone.rgb * (1.0 - exp(-lit * 0.5)) * uShare;
  gl_FragColor = vec4(keepWhole(vec3(0.0), air, scenePerson()), 1.0 + pool * uPool * uShare);
}
`;

/** Metres a shaft runs on past the middle of its foot before the whole of it has met a level floor there: the more aslant it comes and the wider it is, the farther. */
export function runsPast(s: Shaft): number {
  const [x, z, y] = [s.to[0] - s.from[0], s.to[1] - s.from[1], s.to[2] - s.from[2]];
  const aslant = Math.hypot(x, z) / Math.max(Math.abs(y), 0.5);
  const grows = (s.ends - s.wide) / 2 / Math.hypot(x, z, y); // by how much a metre of it widens
  return Math.min(((s.ends / 2) * aslant) / Math.max(1 - grows * aslant, 0.3), 14) + 0.3;
}

export interface LightShafts {
  readonly mesh: THREE.Mesh;
  /** Those of the stage about `at`, each frame. */
  update(at: V3, time: number, camera: THREE.Camera): void;
}

export function createLightShafts(): LightShafts {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.CylinderGeometry(1, 1, 1, 16).translate(0, 0.5, 0) as unknown as THREE.InstancedBufferGeometry);
  const [from, to, tone] = [4, 4, 4].map((n) => new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n)) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  geo.setAttribute('aFrom', from);
  geo.setAttribute('aTo', to);
  geo.setAttribute('aTone', tone);
  geo.instanceCount = 0;
  const uniforms = {
    uSoftDepth: { value: null as THREE.Texture | null }, uSoft: { value: 0 }, uTime: { value: 0 }, uShare: { value: 0 }, uPool: { value: KEY.pool }, uAhead: { value: new THREE.Vector3(0, 0, -1) },
    uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare,
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: VERT, fragmentShader: FRAG,
    side: THREE.BackSide, // (one may stand in it)
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.SrcAlphaFactor, // over one: what it falls on is that much brighter (a target of half floats takes it)
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    transparent: true, depthWrite: false, depthTest: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3; // under the halos
  softBatch(mesh);
  let shown: BossStage | null = null;

  const lay = (stage: BossStage | null): void => {
    shown = stage;
    const list = (stage && STAGE_LIGHTS[stage.boss]?.shafts) ?? [];
    list.slice(0, MOST).forEach((s, i) => {
      const [p, q] = [stage!.at(...s.from), stage!.at(...s.to)];
      from.setXYZW(i, p.x, p.y, p.z, s.wide / 2);
      to.setXYZW(i, q.x, q.y, q.z, s.ends / 2);
      const [r, g, b] = hexToRgb(s.tone);
      tone.setXYZW(i, r * s.gain, g * s.gain, b * s.gain, runsPast(s));
    });
    geo.instanceCount = Math.min(list.length, MOST);
    for (const a of [from, to, tone]) a.needsUpdate = true;
  };

  return {
    mesh,
    update(at, time, camera) {
      const stage = stageAbout(at, Math.max(KEY.door[0], KEY.court[0]));
      const over = stage && at.y < stage.mid.y + 30 && at.y > stage.mid.y - 10 ? stage : null;
      if (over !== shown) lay(over);
      uniforms.uShare.value = over ? stageLit(over, at) : 0;
      mesh.visible = uniforms.uShare.value > 0.01 && geo.instanceCount > 0;
      uniforms.uTime.value = time;
      camera.getWorldDirection(uniforms.uAhead.value);
    },
  };
}
