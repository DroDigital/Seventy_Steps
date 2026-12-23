/**
 * The water of a flooded court (2026-12-23, with the Alert: a yacht cannot float on a dim pane). It was the ground's own material at half cover, which
 * read as wet stone. Now it is the sea's water in small (shaders/sea.ts): two sheets of ripple sliding over each other, the haze of the realm mirrored
 * at a glance, the moon and every lamp and lantern broken into glitter on it, the rings a body throws (seaRipples.ts). It stays see-through, by
 * `REALITY.floodOpacity` looked at from above and never past `MOST`, so that a blow's mark on the ground beneath shows. Render only.
 */

import * as THREE from 'three';
import { REALITY } from '../data/tuning';
import { RIPPLES, RIPPLES_GLSL } from './seaRipples';
import { LAMPS_GLSL, LAMP_SLOTS, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './shaders/world';
import { worldUniforms } from './worldMaterial';

const MOST = 0.74; // its cover at the flattest glance

const VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;
varying float vFog;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vec4 vp = viewMatrix * vec4(displace(wp.xyz), 1.0);
  gl_Position = snap(projectionMatrix * vp);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform vec3 uCamPos;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uAmbient;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uTime;
uniform float uOpacity;
varying vec3 vWorld;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
${NOISE_GLSL}
${RIPPLES_GLSL}

vec2 slope(vec2 p, float e) {
  return vec2(vnoise(p + vec2(e, 0.0)) - vnoise(p - vec2(e, 0.0)), vnoise(p + vec2(0.0, e)) - vnoise(p - vec2(0.0, e)));
}

void main() {
  vec3 view = uCamPos - vWorld;
  float dist = length(view);
  vec3 v = view / max(dist, 0.001);
  float near = 1.0 - smoothstep(16.0, 70.0, dist);
  vec2 p = vWorld.xz;
  vec2 r = slope(p * 0.55 + vec2(uTime * 0.22, uTime * 0.13), 0.35) * 0.34 + slope(p * 1.9 + vec2(-uTime * 0.42, uTime * 0.35), 0.35) * 0.24 * near;
  r += slope(p * 5.5 + vec2(uTime * 0.7, -uTime * 0.5), 0.3) * 0.22 * (1.0 - smoothstep(6.0, 22.0, dist)); // close by, a finer chop, so that a lamp lies on it in pieces
  vec3 rings = rippleRings(p, uTime);
  vec3 n = normalize(vec3(r.x + rings.x, 1.0, r.y + rings.y));
  float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 rd = reflect(-v, n);
  vec3 sky = mix(uFogColor * 1.35 + uAmbient * 0.5, uFogColor * 0.2 + uAmbient * 0.4, pow(clamp(rd.y, 0.0, 1.0), 0.45));
  float toMoon = max(dot(rd, normalize(uLightDir)), 0.0);
  sky += uLightColor * (pow(toMoon, 200.0) * 2.0 + pow(toMoon, 18.0) * 0.22);
  float lit = 0.5 + 0.5 * dot(n, normalize(uLightDir));
  vec3 body = vec3(0.02, 0.045, 0.045) + uAmbient * vec3(0.18, 0.34, 0.32) * (0.5 + lit) + uLightColor * vec3(0.03, 0.08, 0.07) * lit * lit;
  vec3 glint = vec3(0.0);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    if (l.w <= 0.0) continue;
    vec3 toL = l.xyz - vWorld;
    float dl = length(toL);
    glint += uLampColors[i] * windowLight(i, vWorld) * pow(max(dot(rd, toL / max(dl, 0.001)), 0.0), 190.0) * 0.9 / (1.0 + 0.03 * dl * dl);
  }
  vec3 toLantern = uLanternPos - vWorld;
  glint += uLanternColor * pow(max(dot(rd, normalize(toLantern)), 0.0), 110.0) * 0.8 / (1.0 + 0.04 * dot(toLantern, toLantern));
  vec3 lamp = lampLight(vWorld, n, 0.0) * 0.3 + uLanternColor * lanternFalloff(length(toLantern)) * 0.25;
  vec3 col = mix(body, sky, fres) + lamp * (0.2 + 0.8 * fres) + glint;
  float foam = clamp(rings.z * 0.8, 0.0, 0.6);
  col = mix(col, (uAmbient * 1.6 + uLightColor * 0.4 + lamp) * vec3(0.7, 0.76, 0.74), foam);
  float bright = clamp(max(max(glint.r, glint.g), glint.b), 0.0, 1.0);
  float a = min(max(mix(uOpacity, 1.0, fres), max(foam, bright)), ${MOST.toFixed(2)});
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), a);
}
`;

export function createFloodMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uRipples: RIPPLES, uOpacity: { value: REALITY.floodOpacity } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
}
