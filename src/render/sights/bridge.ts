/**
 * The bridge of moonbeams (2026-12-31; "One night I espied upon the deck a man... and I walked out over the waters to the White Ship on a bridge of moonbeams"):
 * a way of light laid over the sea from the ship to the shore, broad as a road, barred like planks, the light always running along it. It goes
 * from before one's feet out past where the world is drawn, so it is drawn twice: with the far land beyond, and with the world before it. Render only.
 */

import * as THREE from 'three';
import { ADDED } from '../blend';
import { FAR_ORDER } from '../far/curtain';
import { OVER_SKY } from '../far/farLights';
import { farShared } from '../far/farShared';
import { FAR_PLACE_GLSL } from '../shaders/farPlace';

const [LONG, WIDE] = [72, 6];

const VERT = /* glsl */ `
uniform vec3 uFrom; uniform vec3 uTo; // the shore's end of it, and the ship's
varying vec2 vWay; // metres along it from the shore, -1..1 across
varying float vShare; // 0 at the shore, 1 at the ship
varying float vDist;
${FAR_PLACE_GLSL}
void main() {
  float s = position.x * position.x * 0.6 + position.x * 0.4; // (finer near by)
  vec3 along = uTo - uFrom;
  vec2 across = normalize(vec2(along.z, -along.x));
  float wide = mix(2.1, 1.5, s);
  vec3 p = uFrom + along * s + vec3(across.x, 0.0, across.y) * position.y * wide;
  p.y = mix(uFrom.y, uTo.y, s * s) + 0.5 * sin(3.14159 * s);
  vWay = vec2(length(along.xz) * s, position.y);
  vShare = s;
  vDist = length(p.xz - cameraPosition.xz);
#ifdef FAR_WAY
  gl_Position = farClip(vec4(p, 1.0));
#else
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
#endif
}`;

const FRAG = /* glsl */ `
uniform float uLaid; // 0..1: how far it has come from the ship to the shore
uniform float uWink; uniform vec3 uMoonColor;
varying vec2 vWay; varying float vShare; varying float vDist;
float h1(float n) { return fract(sin(n * 91.3) * 43758.5453); }
void main() {
  float px = max(fwidth(vWay.x), 1e-3);
  float edge = 1.0 - smoothstep(0.55, 1.0, abs(vWay.y) + 0.12 * sin(vWay.x * 1.7 + uWink * 0.8) * sin(vWay.x * 0.61 - uWink * 0.5));
  float plank = vWay.x / 1.25;
  float each = mix(0.5, h1(floor(plank)), 1.0 - smoothstep(0.4, 1.0, px / 1.25)); // each beam its own light
  float joint = 1.0 - 0.6 * smoothstep(0.78, 0.95, fract(plank)) * (1.0 - smoothstep(0.3, 0.9, px / 1.25));
  float run = 0.7 + 0.5 * pow(0.5 + 0.5 * sin(vWay.x * 0.16 + uWink * 1.7), 4.0); // light running in from the ship
  float glint = step(0.93, h1(floor(plank * 3.0) + floor(vWay.y * 5.0 + 5.0) * 17.0 + floor(uWink * 5.0) * 3.7)) * (1.0 - smoothstep(0.3, 0.9, px));
  float laid = smoothstep(1.0 - uLaid * 1.12, 1.12 - uLaid * 1.12, vShare); // it comes from the ship
  float front = exp(-pow((vShare - (1.05 - uLaid * 1.12)) * 14.0, 2.0)) * step(uLaid, 0.98);
  float a = edge * joint * (0.42 + 0.4 * each) * run * laid + edge * (0.7 * glint * laid + front);
  a *= smoothstep(0.0, 0.05, vShare) * exp(-vDist * 0.0022);
  vec3 pale = mix(vec3(1.0), uMoonColor / max(max(uMoonColor.r, uMoonColor.g), max(uMoonColor.b, 1e-3)), 0.45) * vec3(0.92, 0.97, 1.0);
#ifdef FAR_WAY
  gl_FragColor = vec4(pale * a * 0.62, 0.0);
#else
  gl_FragColor = vec4(pale * 0.62, a);
#endif
}`;

export interface MoonBridge {
  readonly group: THREE.Group;
  set(from: THREE.Vector3, to: THREE.Vector3, laid: number, time: number): void;
}

export function createMoonBridge(): MoonBridge {
  const geo = new THREE.PlaneGeometry(1, 2, LONG, WIDE).translate(0.5, 0, 0);
  const u = { uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uLaid: { value: 0 }, uWink: { value: 0 }, uMoonColor: farShared.uMoonColor };
  const near = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, ...ADDED, transparent: true, depthTest: true, depthWrite: false, side: THREE.DoubleSide }));
  const far = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, defines: { FAR_WAY: '' }, vertexShader: VERT, fragmentShader: FRAG, ...OVER_SKY, depthTest: true, depthWrite: false, side: THREE.DoubleSide }));
  near.renderOrder = 3; // (after the near sea)
  far.renderOrder = FAR_ORDER.light - 2;
  near.frustumCulled = far.frustumCulled = false;
  const group = new THREE.Group();
  group.add(near, far);
  group.visible = false;
  return {
    group,
    set(from, to, laid, time) {
      group.visible = laid > 0.002;
      u.uFrom.value.copy(from);
      u.uTo.value.copy(to);
      u.uLaid.value = laid;
      u.uWink.value = time;
    },
  };
}
