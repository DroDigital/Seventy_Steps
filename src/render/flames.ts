/**
 * One upright, depth-tested batch for fires, torches, lamps and burning paper. Each tongue has its own
 * rising flow and a hotter, steadier root. The same material handles a wick and a several-metre plume.
 */

import * as THREE from 'three';
import { FLAME_ATLAS } from '../data/flameAtlas';
import { HDR } from '../data/fxTuning';
import { NOISE_GLSL } from './shaders/common';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { worldUniforms } from './worldMaterial';

/** What a flame burns as: the colour of its rim, its body and its core. */
export const FLAME_HUES = {
  // Enough amber at the rim to stay clear of Eldritch Magenta in the night palettes.
  warm: [[0.62, 0.18, 0.025], [1, 0.43, 0.045], [1, 0.9, 0.56]],
  cold: [[0.08, 0.2, 0.75], [0.25, 0.55, 1], [0.85, 0.95, 1]],
  sickly: [[0.12, 0.45, 0.1], [0.45, 0.9, 0.3], [0.92, 1, 0.8]],
  violet: [[0.4, 0.1, 0.7], [0.72, 0.35, 1], [0.95, 0.88, 1]],
} as const;
export type FlameHue = keyof typeof FLAME_HUES;
const HUE_ORDER = Object.keys(FLAME_HUES) as FlameHue[];

const VERT = /* glsl */ `
attribute vec4 aFlame; // base centre, height
attribute vec4 aBeat; // phase, mirror (+1/-1), hue, gain
uniform float uFogNear;
uniform float uFogFar;
uniform float uTime;
uniform float uWind;
uniform vec2 uWindDir;
uniform vec2 uRes;
uniform float uSnap;
varying vec2 vUv;
varying float vFlow;
varying float vHue;
varying float vGain;
varying float vPhase;
void main() {
  vec3 base = aFlame.xyz;
  vec3 toEye = cameraPosition - base;
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toEye) + vec3(1e-5, 0.0, 0.0));
  // Buoyant plumes take longer to rise through a taller fire.
  float h = aFlame.w;
  vFlow = uTime * (0.95 + 0.3 * aBeat.x) * inversesqrt(max(h, 0.32));
  float tip = position.y + 0.5;
  float sway = sin(vFlow * 4.7 + aBeat.x * 19.0) * 0.065 * tip;
  vec3 wp = base + right * h * (position.x * 0.77 * aBeat.y + sway);
  wp.y += tip * h;
  wp.xz += uWindDir * tip * h * clamp((uWind - 1.0) * 0.13, 0.0, 0.38);
  wp += normalize(toEye) * min(0.08, h * 0.12);
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  float d = length(mv.xyz);
  vec4 clip = projectionMatrix * mv;
  if (uSnap > 0.0 && clip.w > 0.0) {
    vec2 grid = uRes * 0.5 / uSnap;
    clip.xy = floor(clip.xy / clip.w * grid + 0.5) / grid * clip.w;
  }
  gl_Position = clip;
  vUv = vec2(position.x + 0.5, position.y + 0.5);
  vHue = aBeat.z;
  vPhase = aBeat.x;
  float fog = clamp((d - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  // Only fade when the camera actually enters the plume. A tall fire must still burn up close.
  float near = smoothstep(0.08, min(1.1, h * 0.4) + 0.15, length(toEye.xz));
  vGain = aBeat.w * (1.0 - 0.9 * fog) * near;
}
`;

const FRAG = /* glsl */ `
${NOISE_GLSL}
uniform vec3 uRamp[12]; // four hues of three
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
varying vec2 vUv;
varying float vFlow;
varying float vHue;
varying float vGain;
varying float vPhase;
void main() {
  if (vGain <= 0.003) discard;
  float y = vUv.y;
  float x = 2.0 * vUv.x - 1.0;
  // Advect two scales of turbulence upward. Bend the hot column first, then tear its
  // cooling edges into finer filaments. Anchor the foot even as the top breaks away.
  vec2 flow = vec2(x, y - vFlow) + vPhase * vec2(47.0, 29.0);
  float curl = vnoise(flow * vec2(1.6, 3.1)) - 0.5;
  float bend = vnoise(flow * vec2(3.2, 5.3) + curl + vec2(0.0, vFlow * 0.7)) - 0.5;
  float axis = x + (curl + 0.43 * bend) * (0.09 + y * 0.73);
  vec2 plume = vec2(axis * 5.3, flow.y * 4.0);
  float fold = vnoise(plume + 0.9 * bend + vPhase * 13.0) - 0.5;
  float lace = vnoise(plume * 2.3 + fold + vFlow * 0.4) - 0.5;
  // Only resolve the finest eddies on a plume wide enough to show them.
  float detail = 1.0 - smoothstep(0.025, 0.11, fwidth(x));
  float fray = detail * (vnoise(plume * vec2(5.2, 4.2) + 1.7 * lace) - 0.5);
  float turbulence = (fold + 0.61 * lace + 0.32 * fray + 0.45 * curl) * (0.34 + 0.34 * y);
  float heat = 1.0 - y * 1.28 - abs(axis + (lace + fray) * (0.04 + 0.16 * y)) * 1.53 + turbulence;
  heat -= 0.22 * (1.0 - smoothstep(0.0, 0.13, y));
  float edge = smoothstep(-0.08, 0.13, heat) * (1.0 - smoothstep(0.83, 1.0, max(y, abs(x))));
  if (edge * vGain < 0.07) discard;
  int hue = int(vHue + 0.5) * 3;
  vec3 rim = uRamp[hue];
  vec3 body = uRamp[hue + 1];
  vec3 core = uRamp[hue + 2];
  float t = clamp(heat + 0.18 * fold + 0.12 * lace + 0.10 * fray, 0.0, 1.0);
  vec3 c = mix(mix(rim, body, smoothstep(0.0, 0.37, t)), core, smoothstep(0.29, 0.79, t));
  // Reserve HDR bloom for the incandescent interior. The cooler veil stays translucent.
  vec3 lit = c * vGain * edge * (0.37 + 0.69 * t) * ${HDR.emit.flame.toFixed(2)};
  gl_FragColor = vec4(keepWhole(vec3(0.0), lit, 0.0), 1.0);
}
`;

export interface Flames {
  readonly mesh: THREE.Mesh;
  /** Starts this frame's flames. */
  begin(): void;
  /** A flame `height` metres tall standing on (x, y, z), at its own beat (`phase`, 0..1), turned `mirror` (+1 or −1), `hue`, `gain` bright; false once the batch is full. */
  put(x: number, y: number, z: number, height: number, phase: number, mirror: number, hue: FlameHue, gain: number): boolean;
  /** Shows this frame's flames. */
  end(): void;
}

let atlas: THREE.DataTexture | null = null;

/** The flipbook as a texture: heat in red, coverage in green, hard edged (the smoke puffs in particles.ts use its second row). */
export function flameAtlasTexture(): THREE.DataTexture {
  if (atlas) return atlas;
  const raw = atob(FLAME_ATLAS.data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const tex = new THREE.DataTexture(bytes, FLAME_ATLAS.width, FLAME_ATLAS.height, THREE.RGFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  atlas = tex;
  return tex;
}

export function createFlames(capacity: number): Flames {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.PlaneGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry);
  const flame = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const beat = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  flame.setUsage(THREE.DynamicDrawUsage);
  beat.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aFlame', flame);
  geo.setAttribute('aBeat', beat);
  geo.instanceCount = 0;
  const ramp = HUE_ORDER.flatMap((h) => FLAME_HUES[h].map((c) => new THREE.Vector3(c[0], c[1], c[2])));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uFogNear: worldUniforms.uFogNear, uFogFar: worldUniforms.uFogFar, uTime: worldUniforms.uTime, uRes: worldUniforms.uRes, uSnap: worldUniforms.uSnap,
      uWind: worldUniforms.uWind, uWindDir: worldUniforms.uWindDir,
      uRamp: { value: ramp }, uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare,
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    // Keep the hottest visible tongue in each channel. Summing several
    // white-hot sheets turned the whole fire into bloom. The flame writes its own
    // depth, so it writes its own surface tag too (alpha 1: dry, not a person, in the
    // palette): kept, the tag beneath would have the post pass mirror wet ground or
    // grade a character into the flame (shaders/post.ts).
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendEquationAlpha: THREE.AddEquation,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.ZeroFactor,
    forceSinglePass: true,
    transparent: true,
    depthWrite: true, // fog and bloom need the distance to the flame instead of the wall behind it
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  let count = 0;
  return {
    mesh,
    begin() {
      count = 0;
    },
    put(x, y, z, height, phase, mirror, hue, gain) {
      if (count >= capacity) return false;
      flame.setXYZW(count, x, y, z, height);
      beat.setXYZW(count, phase, mirror, HUE_ORDER.indexOf(hue), gain);
      count++;
      return true;
    },
    end() {
      geo.instanceCount = count;
      flame.needsUpdate = true;
      beat.needsUpdate = true;
    },
  };
}
