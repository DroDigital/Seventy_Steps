/**
 * The glass of the ward's tall windows (2027-01-02; the review: panes duller than the floor they light). A window by moonlight is the brightest thing in a dark room: old glass is never quite flat nor quite
 * clean, and every pane of it takes the light a little its own way, most of all the one the moon stands behind; round its edges lies the soot of a town and, on a cold night, frost. So each window is a sheet
 * of light behind its bars, which stand dark before it. It casts no shadow and stops no light: what falls through on the floor comes from the same moon (setWard.ts). Render only.
 */

import * as THREE from 'three';
import { NOISE_GLSL } from '../shaders/common';
import { worldUniforms } from '../worldMaterial';
import type { Opening } from './setKit';

const VERT = /* glsl */ `
attribute vec2 aOn;
varying vec2 vOn;
varying vec3 vAt;
void main() {
  vOn = aOn;
  vec4 at = modelMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}
`;
const FRAG = /* glsl */ `
${NOISE_GLSL}
uniform float uDepthOnly;
uniform vec3 uGlass; // what a clean pane shows where the light is not straight behind it
uniform vec4 uShines; // the way to the moon, and how much brighter it is there
uniform vec4 uSash; // a window's width and height to where its arch springs, and its panes across and up
uniform float uFrost;
varying vec2 vOn; // metres from the middle of its sill
varying vec3 vAt;
float chance(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
void main() {
  if (uDepthOnly > 0.5) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec2 size = uSash.xy / uSash.zw;
  vec2 cell = (vOn + vec2(uSash.x * 0.5, 0.0)) / size;
  vec2 which = floor(cell) + floor(vAt.z) * 7.0;
  vec2 to = abs(fract(cell) - 0.5) * size;
  float rim = min(0.5 * size.x - to.x, 0.5 * size.y - to.y); // metres to the nearest bar
  float arch = step(uSash.y, vOn.y);
  if (arch > 0.5) { // in the arch they stand like a fan's sticks, about a half ring
    vec2 p = vOn - vec2(0.0, uSash.y);
    float r = length(p), a = atan(p.y, p.x) / 3.14159;
    float half_ = uSash.x * 0.5;
    which = vec2(floor(a * 4.0), step(0.45 * half_, r)) + 31.0 + floor(vAt.z) * 7.0;
    rim = min(min(abs(r - 0.45 * half_), half_ - r), r > 0.45 * half_ ? abs(fract(a * 4.0 + 0.5) - 0.5) / 4.0 * 3.14159 * r : 1.0);
  }
  float its = chance(which), turned = chance(which + 5.0);
  // blown glass: long soft waves, and the light in them
  float wave = vnoise(vec2(vOn.x * 5.0 + its * 40.0 + 0.7 * vnoise(vOn * 6.0), vOn.y * 1.6 + turned * 30.0));
  float fine = vnoise(vec2(vOn.x * 23.0 + 2.0 * wave, vOn.y * 7.0) + its * 9.0);
  float soot = 1.0 - 0.62 * exp(-rim / (0.018 + 0.03 * vnoise(vOn * 9.0 + its * 20.0))) - 0.22 * smoothstep(0.55, 0.9, vnoise(vOn * vec2(4.0, 2.2) + its * 13.0));
  float ferns = smoothstep(0.35, 0.95, vnoise(vOn * vec2(34.0, 21.0) + 3.0 * vnoise(vOn * 12.0)) * 0.6 + 0.55 * exp(-rim / 0.07)) * smoothstep(1.3, 0.0, vOn.y) * uFrost;
  vec3 way = normalize(vAt - cameraPosition);
  way = normalize(way + vec3(0.0, (turned - 0.5) * 0.09 + 0.05 * (wave - 0.5), (its - 0.5) * 0.12 + 0.06 * (fine - 0.5)));
  float to_ = max(dot(way, normalize(uShines.xyz)), 0.0);
  float glow = 0.35 * pow(to_, 3.0) + 0.55 * pow(to_, 16.0) + 1.1 * pow(to_, 160.0);
  float lit = (0.82 + 0.3 * its) * (0.84 + 0.3 * wave + 0.08 * fine) * soot + 0.16 * ferns;
  vec3 c = uGlass * lit * (1.0 + uShines.w * glow);
  gl_FragColor = vec4(c, 1.0);
}
`;

export interface Panes {
  /** `tone`: what they show; `to`: where the light stands; `more`: how much brighter they are before it; `frost`: how much of that there is on them. */
  lit(tone: readonly [number, number, number], to: readonly [number, number, number], more: number, frost: number): void;
}

/** A sheet of glass in each of `windows`, in the plane of its bars: `deep` metres into the wall whose near face stands at x `wall` and looks to +x. */
export function panes(root: THREE.Object3D, windows: readonly Opening[], wall: number, deep: number, cols: number, rows: number): Panes {
  const [pos, on, index] = [[] as number[], [] as number[], [] as number[]];
  const ROUND = 20;
  for (const o of windows) {
    const first = pos.length / 3;
    const half = o.wide / 2;
    const rim: [number, number][] = [[-half, o.sill], [half, o.sill]];
    for (let i = 0; i <= ROUND; i++) rim.push([half * Math.cos((i / ROUND) * Math.PI), o.head + (o.arch ? half : 0) * Math.sin((i / ROUND) * Math.PI)]);
    for (const [x, y] of [[0, (o.sill + o.head) / 2] as const, ...rim]) {
      pos.push(wall - deep, y, o.x + x);
      on.push(x, y - o.sill);
    }
    for (let i = 0; i < rim.length; i++) index.push(first, first + 1 + i, first + 1 + ((i + 1) % rim.length));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aOn', new THREE.Float32BufferAttribute(on, 2));
  g.setIndex(index);
  const [{ wide, sill, head }] = windows;
  const own = {
    uDepthOnly: worldUniforms.uDepthOnly,
    uGlass: { value: new THREE.Vector3() },
    uShines: { value: new THREE.Vector4(-1, 0.3, 0, 1) },
    uSash: { value: new THREE.Vector4(wide, head - sill, cols, rows) },
    uFrost: { value: 0 },
  };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: own, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }));
  mesh.name = 'panes';
  root.add(mesh);
  return {
    lit(tone, to, more, frost) {
      own.uGlass.value.set(...tone);
      own.uShines.value.set(...to, more);
      own.uFrost.value = frost;
    },
  };
}
