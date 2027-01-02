/**
 * The ground a fire burns on (2026-12-22): alight while the fire stands, the heat of it crawling over the stone or the grass, then black, its cracks glowing and
 * going out one by one, and gone after a while. Laid over the ground as the ground lies, so it runs down a step and over a root; it was a flat bright disc.
 * Whoever burns the ground says so (`burn`), each with a key of its own while the fire lasts. Render only.
 */

import * as THREE from 'three';
import { HDR } from '../data/fxTuning';
import { BODY_FROM, FLAME_HIDES_GLSL, FLAME_RAMP_GLSL, flameRampValues, HUE_ORDER, type FlameHue } from './flameRamp';
import { FLAME_MARK } from './flames';
import { LAYERS } from './groundLayers';
import { NOISE_GLSL } from './shaders/common';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { worldUniforms } from './worldMaterial';

const RINGS = 9;
const SIDES = 30;
const MOST = 40; // marks at once: the oldest gives way
const LIFT = 0.035; // metres over the ground
const STEP = 0.7; // and how far over or under its middle it follows it: past that it hangs level (a wall's top, the far side of a ledge)

const VERT = /* glsl */ `
attribute vec2 aAt; // from its middle, in shares of its radius
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vAt;
varying float vFog;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  vAt = aAt;
  vFog = clamp((length(mv.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

const HEAT = /* glsl */ `
${NOISE_GLSL}
uniform float uTime;
uniform vec4 uMark; // its seed, its radius (metres), how far it has run out (0..1), its hue
uniform vec3 uHeat; // how much of it burns (0..1), how much heat its cracks keep, how much of the mark is left
varying vec2 vAt;
varying float vFog;
// How hot it is here, how black, and how ragged.
vec3 burnt() {
  float seed = uMark.x * 61.0;
  vec2 q = vAt * uMark.y;
  float ragged = 0.55 * vnoise(q * 1.5 + seed) + 0.3 * vnoise(q * 3.7 + seed * 1.7) + 0.15 * vnoise(q * 8.0 + seed * 0.6);
  float edge = length(vAt) / max(uMark.z, 0.05) + (ragged - 0.5) * 0.5; // (under 1: within it; it is no circle)
  float soot = 1.0 - smoothstep(0.62, 0.98, edge);
  if (soot <= 0.004) return vec3(0.0);
  // Alight: sheets of heat that crawl over it, hottest where the oil lies deepest.
  float crawl = 0.6 * vnoise(q * 2.4 + vec2(0.35, -0.8) * uTime + seed) + 0.4 * vnoise(q * 6.3 - vec2(0.9, 1.3) * uTime);
  float alight = uHeat.x * (1.0 - smoothstep(0.5, 0.94, edge)) * (0.16 + 0.62 * smoothstep(0.25, 0.8, crawl));
  // Then embers along its cracks, each going out in its own time.
  float crack = 1.0 - smoothstep(0.0, 0.13, abs(vnoise(q * 4.6 + seed * 2.3) - 0.5));
  crack = max(crack, 0.8 * (1.0 - smoothstep(0.0, 0.1, abs(vnoise(q * 10.0 + seed) - 0.5))));
  float own = vnoise(q * 2.9 + seed * 3.1);
  float ember = smoothstep(own * 0.85, own * 0.85 + 0.2, uHeat.y) * crack * (0.34 + 0.2 * vnoise(vec2(uTime * 1.7, own * 40.0))) * (1.0 - smoothstep(0.45, 0.9, edge));
  return vec3(max(alight, ember) * (1.0 - 0.85 * vFog), soot, ragged);
}
`;

const FRAG = /* glsl */ `
${HEAT}
${FLAME_RAMP_GLSL}
${FLAME_HIDES_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
void main() {
  vec3 here = burnt();
  if (here.y <= 0.004) discard;
  float heat = here.x;
  vec3 lit = flameRamp(int(uMark.w + 0.5), heat) * mix(1.0, ${(HDR.emit.flame * 0.6).toFixed(2)}, smoothstep(0.55, 1.0, heat));
  // (2026-12-23: what is alight hides the ground as a flame does, and is marked below, and so left its own colours, as a flame is)
  gl_FragColor = vec4(heat < ${BODY_FROM.toFixed(2)} ? keepWhole(vec3(0.0), lit, 0.0) : lit, max((0.5 + 0.38 * here.z) * here.y * uHeat.z, flameHides(heat)) * (1.0 - vFog));
}
`;

const STAMP_FRAG = /* glsl */ `
${HEAT}
void main() {
  if (burnt().x < ${BODY_FROM.toFixed(2)}) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, ${FLAME_MARK.toFixed(1)});
}
`;

interface Mark {
  key: unknown;
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  out: number; // the render second it stopped burning (NaN while it burns)
  said: number; // when it was last said to burn...
  alight: number; // ...and how much of it did
  seconds: number; // how long the mark lasts after that...
  cools: number; // ...and its embers
}

export interface BurntGround {
  /** The fire of `key` burns the ground about (x, z), `run` of the way out to `radius` (0..1), `alight` (0..1): said for each picture it burns in. The mark is left as it is no longer said. */
  burn(key: unknown, at: { x: number; y: number; z: number }, radius: number, run: number, alight: number, time: number, o?: { hue?: FlameHue; seconds?: number; cools?: number; seed?: number }): void;
  /** The ground about `at` catches as a fire goes up from it, burns by itself for `alight` seconds, and is left as `burn` leaves it. */
  scorch(at: { x: number; y: number; z: number }, radius: number, alight: number, time: number, o?: { hue?: FlameHue; seconds?: number; cools?: number }): void;
  update(time: number): void;
  readonly marks: number;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Its net: rings of points about the middle, closer together toward the rim. */
function net(): { at: Float32Array; index: number[] } {
  const at = [0, 0];
  const index: number[] = [];
  for (let r = 1; r <= RINGS; r++) {
    for (let k = 0; k < SIDES; k++) {
      const a = ((k + (r % 2) * 0.5) / SIDES) * Math.PI * 2;
      at.push(Math.sin(a) * (r / RINGS), Math.cos(a) * (r / RINGS));
    }
  }
  const of = (r: number, k: number): number => (r === 0 ? 0 : 1 + (r - 1) * SIDES + (k % SIDES));
  for (let r = 0; r < RINGS; r++) {
    for (let k = 0; k < SIDES; k++) {
      if (r > 0) index.push(of(r, k), of(r + 1, k), of(r, k + 1));
      index.push(of(r, k + 1), of(r + 1, k), of(r + 1, k + 1));
    }
  }
  return { at: new Float32Array(at), index };
}

export function createBurntGround(scene: THREE.Scene, ground: (x: number, z: number, y?: number) => number): BurntGround {
  const { at: net_, index } = net();
  const points = net_.length / 2;
  const marks: Mark[] = [];
  const catching: { at: { x: number; y: number; z: number }; radius: number; from: number; alight: number; o: { hue?: FlameHue; seconds?: number; cools?: number } }[] = [];
  const w = worldUniforms;
  const shared = { uFogNear: w.uFogNear, uFogFar: w.uFogFar, uTime: w.uTime, uSpriteTints: w.uSpriteTints, uGradeShare: w.uGradeShare, uFlameRamp: { value: flameRampValues() } };
  const make = (): Mark['mesh'] => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aAt', new THREE.BufferAttribute(net_, 2));
    geo.setIndex(index);
    const both = {
      uniforms: { ...shared, uMark: { value: new THREE.Vector4() }, uHeat: { value: new THREE.Vector3() } }, vertexShader: VERT,
      transparent: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8,
    } as const;
    // (its light is added, its soot takes from what is under it, and the surface's own tag stays: a wet floor is wet round it; what glows is tagged after it)
    const material = new THREE.ShaderMaterial({ ...both, fragmentShader: FRAG, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    const mark = new THREE.ShaderMaterial({ ...both, fragmentShader: STAMP_FRAG, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor });
    const mesh = new THREE.Mesh(geo, material);
    const stamp = new THREE.Mesh(geo, mark);
    mesh.frustumCulled = stamp.frustumCulled = false;
    mesh.renderOrder = LAYERS.burnt; // (under every flame, and under the marks of coming blows)
    stamp.renderOrder = LAYERS.burning;
    mesh.name = 'burnt';
    mesh.add(stamp);
    return mesh;
  };
  const lay = (m: Mark, at: { x: number; y: number; z: number }, radius: number): void => {
    const p = m.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < points; i++) {
      const [x, z] = [at.x + net_[i * 2] * radius, at.z + net_[i * 2 + 1] * radius];
      const y = ground(x, z, at.y);
      p.setXYZ(i, x, (Math.abs(y - at.y) > STEP ? at.y : y) + LIFT, z);
    }
    p.needsUpdate = true;
  };
  const self: BurntGround = {
    get marks() {
      return marks.length;
    },
    scorch(at, radius, alight, time, o = {}) {
      catching.push({ at: { ...at }, radius, from: time, alight, o });
    },
    burn(key, at, radius, run, alight, time, o = {}) {
      let m = marks.find((x) => x.key === key);
      if (!m) {
        const old = marks.length >= MOST ? marks.shift() : undefined;
        m = { key, mesh: old?.mesh ?? make(), out: NaN, said: time, alight, seconds: o.seconds ?? 10, cools: o.cools ?? 4 };
        if (!old) scene.add(m.mesh);
        marks.push(m);
        lay(m, at, radius);
        const seed = o.seed ?? Math.abs(Math.sin(at.x * 12.9898 + at.z * 78.233)) % 1;
        m.mesh.material.uniforms.uMark.value.set(seed, radius, 1, HUE_ORDER.indexOf(o.hue ?? 'warm'));
      }
      [m.said, m.alight, m.out] = [time, alight, NaN];
      m.mesh.material.uniforms.uMark.value.z = Math.max(0.05, run);
      m.mesh.material.uniforms.uHeat.value.set(alight, 1, smooth(0, 0.5, run));
    },
    update(time) {
      for (let i = catching.length - 1; i >= 0; i--) {
        const f = catching[i];
        const t = (time - f.from) / f.alight;
        if (t >= 1 || t < 0) catching.splice(i, 1);
        else self.burn(f, f.at, f.radius, 0.4 + 0.6 * Math.min(1, t * 6), 1 - smooth(0.35, 1, t), time, f.o);
      }
      for (let i = marks.length - 1; i >= 0; i--) {
        const m = marks[i];
        if (m.said === time) continue;
        if (Number.isNaN(m.out)) m.out = time;
        const t = time - m.out;
        if (t < 0 || t > m.seconds) {
          scene.remove(m.mesh);
          m.mesh.geometry.dispose();
          for (const each of [m.mesh, ...m.mesh.children] as Mark['mesh'][]) each.material.dispose();
          marks.splice(i, 1);
          continue;
        }
        const heat = m.mesh.material.uniforms.uHeat.value as THREE.Vector3;
        heat.set(m.alight * Math.max(0, 1 - t / 0.4), Math.max(0, 1 - t / m.cools), 1 - smooth(m.seconds * 0.45, m.seconds, t));
      }
    },
  };
  return self;
}
