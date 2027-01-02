/**
 * Blood on the ground (round 113; render only): the pool that spreads under a body as it dies, a severed piece's, and the spatter a
 * blow throws, as one instanced draw of flat, ragged marks laid along the ground's slope. Each is lit as the ground is (the realm's
 * ambient, the moon where it reaches, the lantern and the lamps), a wet one shining where the lantern's light glances off it; it dries
 * darker and thinner and is gone after its life. Like the creatures, its alpha marks it for the post pass to keep its own colour, so a
 * red stays red in a realm graded lilac. The oldest give way when the batch is full.
 */

import * as THREE from 'three';
import { BLOOD_STEPS, GORE_FX } from '../data/gore';
import { STOREY } from '../data/storeyTuning';
import { LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL } from './shaders/common';
import { SHADOW_GLSL } from './shaders/shadow';
import type { Rgb } from './palette';
import { worldUniforms } from './worldMaterial';

/** How it lies: `rim` texels from its edge to where it stands deep, what is left of its colour there (`deep`), how far a strong light is held back on it, how small a light's glint on it is (`keen`), how bright (`glint`) and how far that is broken up (`stirs`); how many texels in from its edge what is dry lies whole (`strewn`); so many metres its depth is told for (`stands`): of two marks that overlap the deeper is seen, whichever fell first, and they run into one. */
const POOL = { rim: 2.5, deep: 0.42, holds: 0.45, keen: 2600, glint: 0.5, stirs: 0.02, strewn: 9, stands: 0.008 };

export interface BloodMark {
  x: number; z: number;
  /** Metres across when whole. */
  size: number;
  color: Rgb;
  wet: boolean;
  /** 0 a pool, 1 a spatter thrown the way of `yaw`, 2 a ring spreading on water (round 113: render/bodyWeather.ts), 3 the print of a bloody boot that went that way (2026-12-28: render/bloodSteps.ts). */
  kind: 0 | 1 | 2 | 3;
  /** Of a boot's print: how much blood was on the sole (0..1), of the right boot; of the left, less than nothing by as much. */
  sole?: number;
  /** The surface it lies on, if not the ground: a wall's face, on which a spatter runs down (2026-12-28; needs `y`). */
  normal?: { x: number; y: number; z: number };
  /** The height it lies at, if not the ground's (the sea's surface for a ring). */
  y?: number;
  /** The height it is laid from, of whom it came out of: the floor under that is its ground. */
  from?: number;
  yaw: number;
  /** Seconds it takes to spread to its size. */
  grow: number;
  life: number;
}

export interface BloodPools {
  lay(m: BloodMark, time: number): void;
  update(time: number): void;
  /** The blood that lies wet at (x, z), wide enough to be carried on under a boot: its colour, and how fresh it is (0..1). */
  wetAt(x: number, z: number, time: number, y?: number): { color: Rgb; fresh: number } | null;
  /** Takes away the blood already laid (spatter and pools), not the rings on the water: the Gore setting was turned off (round 113). */
  clearBlood(): void;
  readonly count: number;
  readonly mesh: THREE.InstancedMesh;
}

const VERT = /* glsl */ `
uniform float uTime;
attribute vec4 aMark; // born, grow seconds, life seconds, a seed (of a boot's print: how full the sole was, and which)
attribute vec4 aLook; // rgb, wet (1) + spatter (2), ring (4), a wall's (8) or a boot's (16)
varying vec2 vQ;
varying vec4 vLook;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vAge; // 0..1 of its life
varying float vSpread; // 0..1 of its size
varying float vSeed;
varying float vGrain; // texels to half its breadth
varying float vStands; // how much nearer the depth buffer has what stands deep, a metre from the eye
varying float vFog;
uniform float uFogNear;
uniform float uFogFar;
void main() {
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix * instanceMatrix) * vec3(0.0, 1.0, 0.0));
  vQ = uv * 2.0 - 1.0;
  vLook = aLook;
  float age = uTime - aMark.x;
  vAge = clamp(age / max(aMark.z, 0.01), 0.0, 1.0);
  float g = clamp(age / max(aMark.y, 0.01), 0.0, 1.0);
  bool ring = aLook.w > 3.5 && aLook.w < 7.5;
  vSpread = 1.0 - (1.0 - g) * (1.0 - g) * (ring ? 1.0 : 1.0 - g); // (blood runs out fast at first, and creeps on)
  vSeed = aMark.w;
  vGrain = max(3.0, length(instanceMatrix[0].xyz) * 0.5 / ${GORE_FX.grain});
  vec4 vp = viewMatrix * wp;
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = vAge < 1.0 ? projectionMatrix * vp : vec4(2.0, 2.0, 2.0, 1.0); // (what has dried away is not drawn: it cost as much as what lies there, 2026-12-30)
  vStands = -0.5 * projectionMatrix[3][2] * ${POOL.stands.toFixed(4)};
}
`;

const FRAG = /* glsl */ `
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform vec3 uLightDir;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uMarkCharacters;
uniform float uCharacterLight;
varying vec2 vQ;
varying vec4 vLook;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vAge;
varying float vSpread;
varying float vSeed;
varying float vGrain;
varying float vStands;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
${SHADOW_GLSL}
${NOISE_GLSL}
float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}
/** How far in from the edge of the blood q lies (-1..1 across; below 0: there is none): a pool, a spatter flung toward +x, or a burst on a wall with its runs going down. */
float markAt(vec2 q, bool spatter, bool wall) {
  q = (floor(q * vGrain) + 0.5) / vGrain; // by texels of one size in the world, as its own ground is drawn, however large the mark
  if (wall) { // it struck a wall: a burst, thinner outward, and from its larger drops a run going down, slower and slower
    vec2 o = q - vec2(0.0, 0.3);
    float m = 0.17 + 0.2 * vnoise(vec2(atan(o.y, o.x) * 2.2, vSeed * 17.0)) - length(o * vec2(1.0, 1.2));
    float ran = 1.0 - exp(-vAge * 26.0);
    for (int i = 0; i < 22; i++) {
      float k = float(i) + vSeed * 31.0;
      float a = 6.2832 * hash12(vec2(k, 4.0));
      float d = 0.12 + 0.62 * hash12(vec2(k, 5.0));
      vec2 way = vec2(cos(a), sin(a) * 0.72);
      vec2 p = o - way * d;
      float along = dot(p, way); // each drawn out the way it flew
      float r = mix(0.12, 0.03, d) * (0.6 + 0.8 * hash12(vec2(k, 6.0)));
      m = max(m, r - length(vec2(along / (1.0 + 1.6 * d), length(p - way * along))));
      float runs = max(0.0, r - 0.045) * 11.0 * (0.5 + hash12(vec2(k, 7.0))) * ran;
      vec2 c = way * d + vec2(0.0, 0.3);
      if (runs > 0.05) m = max(m, 0.03 * step(abs(q.x - c.x), 0.022) * step(q.y, c.y) * step(c.y - runs, q.y));
    }
    float own = 1.05 * (0.4 + 0.6 * hash12(vec2(vSeed, 8.0))) * ran;
    m = max(m, 0.04 * step(abs(q.x - 0.07), 0.03) * step(q.y, 0.3) * step(0.3 - own, q.y));
    return max(m, 0.03 * step(abs(q.x + 0.12), 0.022) * step(q.y, 0.3) * step(0.3 - own * 0.6, q.y));
  }
  if (!spatter) {
    float a = atan(q.y, q.x);
    vec2 round_ = vec2(cos(a), sin(a));
    if (length(q) > max(1.05 * vSpread, 0.95 * vSpread + 0.08)) return -1.0; // (past all it reaches)
    float small = 1.0 - smoothstep(5.0, 14.0, vGrain); // a drop's own spot is round, with teeth where it burst; what runs together takes the ground's shape
    float r = vSpread * mix(0.42 + 0.42 * vnoise(round_ * 1.7 + vSeed * 9.0) + 0.2 * vnoise(round_ * 5.0 + vSeed * 23.0), 0.48 + 0.24 * vnoise(round_ * 2.6 + vSeed * 9.0) + 0.26 * vnoise(round_ * 8.0 + vSeed * 31.0), small);
    float m = r - length(q);
    for (int i = 0; i < 5; i++) { // a few drops about it
      float k = float(i) + vSeed * 19.0;
      float t = 6.2832 * hash12(vec2(k, 1.0));
      m = max(m, 0.06 * hash12(vec2(k, 3.0)) + 0.015 - length(q - vec2(cos(t), sin(t)) * (0.78 + 0.16 * hash12(vec2(k, 2.0))) * vSpread));
    }
    return m;
  }
  vec2 o = q + vec2(0.45, 0.0);
  float m = 0.2 * vSpread + 0.14 * vnoise(vec2(atan(o.y, o.x) * 1.6, vSeed * 11.0)) - length(o * vec2(1.0, 1.9));
  if (length(o) > 0.25 && (o.x <= 0.0 || abs(o.y) * 0.8893 - o.x * 0.4573 > 0.135)) return m; // (no drop flies out of the fan they are thrown in: more than half of the square is past it)
  for (int i = 0; i < 20; i++) { // the drops, the further out the finer and the longer drawn
    float k = float(i) + vSeed * 13.0;
    float d = 0.1 + 1.3 * pow(hash12(vec2(k, 1.0)), 1.3);
    float t = (hash12(vec2(k, 2.0)) - 0.5) * 0.95;
    vec2 way = vec2(cos(t), sin(t));
    vec2 p = o - way * d * vSpread;
    float along = dot(p, way);
    float r = mix(0.1, 0.028, clamp(d, 0.0, 1.0)) * (0.5 + 0.8 * hash12(vec2(k, 3.0)));
    m = max(m, r - length(vec2(along / (1.0 + 2.6 * d), dot(p, vec2(-way.y, way.x)))));
  }
  return m;
}
float inside(vec2 p, vec2 c, vec2 r) { return 1.0 - length((p - c) / r); }
/** A boot's sole, its toe toward +x, as much of it as there was blood to give: heel and ball first, and in the end only where it presses hardest. */
float soleAt(vec2 q) {
  q = (floor(q * vGrain) + 0.5) / vGrain;
  float full = abs(vSeed);
  vec2 p = vec2(q.y * 2.2 * sign(vSeed), q.x); // (the inner side of either boot at +x)
  float sole = max(max(inside(p, vec2(0.0, -0.6), vec2(0.42, 0.36)), inside(p, vec2(0.05, 0.24), vec2(0.5, 0.74))), inside(p, vec2(-0.12, -0.2), vec2(0.24, 0.3)));
  float worn = 0.6 * vnoise(q * 5.0 + full * 97.0) + 0.4 * vnoise(q * 11.0 + full * 41.0) + 0.12 * inside(p, vec2(0.0, 0.36), vec2(0.5, 0.4));
  return min(sole * 3.0, (worn - mix(0.66, 0.18, full)) * 2.2);
}
void main() {
  bool sole = vLook.w > 15.5;
  bool wall = !sole && vLook.w > 7.5;
  bool ring = !sole && !wall && vLook.w > 3.5;
  bool spatter = !sole && !ring && !wall && vLook.w > 1.5;
  float wet = mod(vLook.w, 2.0);
  float fade = ring ? 1.0 - vAge : 1.0 - smoothstep(0.55, 1.0, vAge);
  if (fade < bayer4(gl_FragCoord.xy)) discard;
  float deep = 0.0; // how thick it lies: at its edge thin, and full within a finger's breadth of that, however wide it is
  if (ring) {
    float d = length(floor(vQ * 20.0) / 20.0);
    if (abs(d - 0.9 * vSpread) > 0.06 + 0.04 * (1.0 - vAge)) discard;
  } else {
    float in_ = sole ? soleAt(vQ) : markAt(vQ, spatter, wall);
    if (in_ <= 0.0) discard;
    deep = sole ? smoothstep(0.0, 0.5, in_) : smoothstep(0.0, ${POOL.rim.toFixed(1)}, in_ * vGrain);
    if (wet < 0.5 && !sole) { // (dust runs together into nothing: it lies strewn, the thinner the further out, and is of one colour)
      if (hash12(floor(vQ * vGrain) + vSeed * 53.0) > 0.08 + 0.92 * smoothstep(0.0, ${POOL.strewn.toFixed(1)}, in_ * vGrain)) discard;
      deep = 0.0;
    }
  }
  gl_FragDepth = gl_FragCoord.z - vStands * deep * gl_FragCoord.w * gl_FragCoord.w;
  vec3 n = normalize(vNormal);
  float moon = mix(1.0, moonLit(vWorld, n, max(dot(n, uLightDir), 0.0)), uShadow.x);
  vec3 toLamp = uLanternPos - vWorld;
  float lantern = lanternAt(toLamp) * lanternReaches(vWorld, n);
  vec3 light = uAmbient + uLightColor * moon * max(dot(n, uLightDir), 0.0) + (uLanternColor * lantern + lampLight(vWorld, n, 1.0)) * uCharacterLight;
  light /= 1.0 + ${POOL.holds.toFixed(2)} * max(light.r, max(light.g, light.b)); // (blood stays dark by a strong light, on the ground as in the air)
  vec3 body = vLook.rgb * mix(1.0, ${POOL.deep.toFixed(2)}, deep); // thin at its edge, dark where it stands deep
  vec3 dried = mix(body, body * (0.5 + 0.25 * (1.0 - deep)), smoothstep(0.2, 0.8, vAge)); // it darkens as it dries, its middle the most
  vec3 col = dried * light;
  vec3 eye = normalize(cameraPosition - vWorld);
  vec2 cell = floor(vQ * vGrain) + vSeed * 61.0;
  vec3 top = normalize(n + ${POOL.stirs.toFixed(3)} * (vec3(hash12(cell), 0.5, hash12(cell + 17.0)) - 0.5)); // (nothing spilt lies quite as flat as glass)
  float gleam = wet * (1.0 - vAge);
  col += uLanternColor * min(lantern, 1.0) * pow(max(dot(top, normalize(normalize(toLamp) + eye)), 0.0), ${POOL.keen.toFixed(1)}) * ${POOL.glint.toFixed(2)} * deep * gleam; // the wet gives back the lantern as one small broken spark, not as a glow
  col += uLightColor * moon * moonDisc() * pow(max(dot(top, normalize(uLightDir + eye)), 0.0), ${POOL.keen.toFixed(1)}) * ${POOL.glint.toFixed(2)} * deep * gleam; // and the moon
  col += uAmbient * 0.22 * deep * gleam * pow(1.0 - max(dot(n, eye), 0.0), 3.0); // and at a low glance the sky
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), uMarkCharacters > 0.5 ? 0.75 : 1.0); // (0.75: keeps its colour through the realm's grade, as a creature does)
}
`;

const LIFT = 0.025; // metres above the ground

export function createBloodPools(scene: THREE.Scene, ground: (x: number, z: number, y?: number) => number): BloodPools {
  const capacity = GORE_FX.pools;
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mark = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const look = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aMark', mark);
  geo.setAttribute('aLook', look);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uTime: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  const mesh = new THREE.InstancedMesh(geo, material, capacity);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.name = 'blood';
  scene.add(mesh);
  const deaths = new Float32Array(capacity); // when each slot is gone
  let next = 0; // when all are taken: the oldest
  let used = 0;
  let soonest = Infinity; // no mark is gone before this
  /** The first slot whose mark is gone, then one never used, then the oldest. */
  const slotAt = (time: number): number => {
    if (soonest <= time) {
      soonest = Infinity;
      for (let i = 0; i < used; i++) {
        if (deaths[i] <= time) {
          soonest = time; // (there may be more)
          return i;
        }
        soonest = Math.min(soonest, deaths[i]);
      }
    }
    if (used < capacity) return used++;
    const slot = next;
    next = (next + 1) % capacity;
    return slot;
  };
  const m4 = new THREE.Matrix4();
  const up = new THREE.Vector3();
  const down = new THREE.Vector3();
  const side = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);

  return {
    mesh,
    get count() { return used; },
    lay(m, time) {
      const slot = slotAt(time);
      deaths[slot] = time + m.life;
      soonest = Math.min(soonest, deaths[slot]);
      const e = 0.35 * Math.max(0.3, m.size); // the slope, read over the mark's own breadth
      const y = m.y ?? ground(m.x, m.z, m.from);
      if (m.normal) { // (a wall's: its picture's foot is down)
        const { x, y: ny, z } = m.normal;
        up.set(x, ny, z);
        down.set(0, -1, 0).addScaledVector(up, ny).normalize();
        side.crossVectors(up, down);
        m4.makeBasis(side.multiplyScalar(m.size), up, down.multiplyScalar(m.size)).setPosition(m.x + x * LIFT * 0.6, y + ny * LIFT, m.z + z * LIFT * 0.6);
      } else if (m.y !== undefined) up.set(0, 1, 0); // (on water: level)
      else up.set(ground(m.x - e, m.z, y) - ground(m.x + e, m.z, y), 2 * e, ground(m.x, m.z - e, y) - ground(m.x, m.z + e, y)).normalize();
      if (!m.normal) {
        q.setFromUnitVectors(Y, up).multiply(turn.setFromAxisAngle(Y, m.yaw - Math.PI / 2));
        m4.compose(new THREE.Vector3(m.x, y + LIFT, m.z), q, new THREE.Vector3(m.size, 1, m.size));
      }
      mesh.setMatrixAt(slot, m4);
      mark.setXYZW(slot, time, m.grow, m.life, m.kind === 3 ? m.sole ?? 1 : Math.random());
      look.setXYZW(slot, m.color[0], m.color[1], m.color[2], (m.wet ? 1 : 0) + (m.normal ? 8 : [0, 2, 4, 16][m.kind]));
      for (const a of [mesh.instanceMatrix, mark, look]) { // (only what is new goes to the card: a cut lays a hundred of these, and thousands lie)
        a.addUpdateRange(slot * a.itemSize, a.itemSize);
        a.needsUpdate = true;
      }
      mesh.count = used;
    },
    wetAt(x, z, time, y) {
      let best: { color: Rgb; fresh: number } | null = null;
      const at = mesh.instanceMatrix.array;
      for (let i = 0; i < used; i++) {
        const w = look.getW(i);
        if ((w !== 1 && w !== 3) || deaths[i] <= time) continue; // (wet, and lying on the ground)
        const o = i * 16;
        if (y !== undefined && Math.abs(at[o + 13] - y) > STOREY.apart) continue; // (on another floor)
        const size = Math.hypot(at[o], at[o + 1], at[o + 2]);
        if (size < BLOOD_STEPS.least) continue;
        const age = time - mark.getX(i);
        const spread = 1 - (1 - Math.min(1, age / Math.max(0.01, mark.getY(i)))) ** 3;
        if (Math.hypot(at[o + 12] - x, at[o + 14] - z) > size * 0.5 * (w === 1 ? 0.7 * spread : 0.35)) continue; // (a pool to its ragged edge, a spatter's heart)
        const fresh = 1 - age / (mark.getZ(i) * BLOOD_STEPS.wet);
        if (fresh > (best?.fresh ?? 0)) best = { color: [look.getX(i), look.getY(i), look.getZ(i)], fresh };
      }
      return best;
    },
    clearBlood() {
      for (let i = 0; i < used; i++) {
        if (look.getW(i) >= 4 && look.getW(i) < 8) continue; // kind 2 (a ring on the water) keeps its place
        deaths[i] = soonest = 0; // the slot is free again
        mark.setX(i, -1e9); // born long ago: past its life, the shader's fade drops it
      }
      mark.addUpdateRange(0, used * 4);
      mark.needsUpdate = true;
    },
    update(time) {
      material.uniforms.uTime.value = time;
      while (used && deaths[used - 1] <= time) used--; // (what has dried away at the end of the batch is not even sent)
      mesh.count = used;
    },
  };
}
