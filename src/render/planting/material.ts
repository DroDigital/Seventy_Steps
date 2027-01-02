/**
 * What the planted realms' growth is drawn with (2027-01-01; docs/FLORA.md; shaders/planted.ts): the world's own leaf material with the realm's painted sheet in place of the library's, one for each of the
 * three drawings and one for what climbs and hangs (the same program, each with its own edges); what it throws its shadow with; and the numbers they share: where it is laid low, and from where it is seen.
 * Render only.
 */

import * as THREE from 'three';
import { PLANTED, PLANTINGS, type Planting } from '../../data/plantings';
import type { Level } from '../../world/planting';
import { CLEARINGS, PLANTED_PLACE } from '../shaders/planted';
import { WAYS_HEAD } from '../shaders/ways';
import { WIND_GLSL } from '../shaders/wind';
import { createWorldMaterial, worldUniforms } from '../worldMaterial';
import { sheetOf } from './sheets';
import { wayUniforms } from './ways';

export const plantUniforms = {
  uPlantClear: { value: Array.from({ length: CLEARINGS }, () => new THREE.Vector4(0, 0, 0, 20)) },
  uPlantLens: { value: [new THREE.Vector4(), new THREE.Vector4()] },
  uPlantFocus: { value: new THREE.Vector3(0, 0, 1) },
};

/** How it is drawn on this machine (render/autoQuality.ts `PLANT_RUNGS`): how far its nearer drawings reach, and whether it throws the moon's shadow. */
export const GROWTH = { reach: 1, shadows: true };

/** The edges of the drawings (metres from where it is seen): 3 is what climbs and hangs, which has one drawing. */
export const BANDS: readonly THREE.Vector4[] = [
  new THREE.Vector4(-99, 0, PLANTED.near, PLANTED.nearFade),
  new THREE.Vector4(PLANTED.near, PLANTED.nearFade, PLANTED.mid, PLANTED.midFade),
  new THREE.Vector4(PLANTED.mid, PLANTED.midFade, PLANTED.far - PLANTED.farFade, PLANTED.farFade - 2),
  new THREE.Vector4(-99, 0, PLANTED.far - PLANTED.farFade, PLANTED.farFade - 2),
];

const materials = new Map<string, THREE.ShaderMaterial>();
export function plantMaterial(region: string, level: Level | 3): THREE.ShaderMaterial {
  const key = `${region}:${level}`;
  let m = materials.get(key);
  if (m) return m;
  m = createWorldMaterial({ texture: 'grass', foliage: true, sway: true, vertexColors: true, vertexSnap: false });
  m.defines = { ...m.defines, PLANTED: '' };
  const lamp: NonNullable<Planting['lamp']> = PLANTINGS[region]?.lamp ?? PLANTED.lamp;
  Object.assign(m.uniforms, plantUniforms, wayUniforms(region), { uPlantLamp: { value: new THREE.Vector4(...lamp.hue, lamp.share, lamp.silver ?? 0) }, uMap: { value: sheetOf(region) }, uUvScale: { value: new THREE.Vector2(1, 1) }, uPlantBand: { value: BANDS[level] } });
  m.name = `plants:${key}`;
  materials.set(key, m);
  return m;
}

/** The layer the tall ones are on whose shadows the moon throws: no camera of the eye's looks at it. */
export const PLANT_CASTER = 6;
const casters = new Map<string, THREE.ShaderMaterial>();
/** What they are drawn into the moon's maps with. */
export function plantDepth(region: string, level: Level | 3): THREE.ShaderMaterial {
  const key = `${region}:${level}`;
  let m = casters.get(key);
  if (m) return m;
  const u = worldUniforms;
  m = new THREE.ShaderMaterial({
    name: `plants:depth:${key}`,
    uniforms: { ...plantUniforms, uTime: u.uTime, uWind: u.uWind, uWindDir: u.uWindDir, ...wayUniforms(region), uPlantBand: { value: BANDS[level] }, uMap: { value: sheetOf(region) } },
    vertexShader: /* glsl */ `
uniform float uTime;
uniform float uWind;
attribute float aSway;
${WAYS_HEAD}
${WIND_GLSL}
${PLANTED_PLACE}
varying vec2 vUv;
void main() {
  vec3 root = (modelMatrix * vec4(aRoot.xyz, 1.0)).xyz;
  vec2 kept = plantKept(root.xz, aWind.x);
  if (kept.y < 0.5 || kept.x > 0.5) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    return;
  }
  vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 facing = normalize(mat3(modelMatrix) * normal);
  wayTurn(wp, facing, root, abs(aRoot.w) * 0.001);
  vec2 way;
  float stand = clamp(plantCap(root.xz, way) / max(abs(aRoot.w) * 0.001, 0.01), 0.03, 1.0);
  wp = plantLow(wp, root, way, stand);
  float gust;
  vec4 own = vec4(aWind.x, aWind.y * stand, aWind.zw);
  vec3 swung = plantWind(wp, aSway * stand, own, facing, gust);
  wp += swung + wayMove(wp, root, aSway * stand, own, facing) * stand;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`,
    fragmentShader: /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv;
void main() {
  if (texture2D(uMap, vUv).a < 0.5) discard;
  gl_FragColor = vec4(1.0);
}`,
    side: THREE.DoubleSide,
    colorWrite: false,
  });
  casters.set(key, m);
  return m;
}
