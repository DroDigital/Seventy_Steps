/**
 * What the planted realms' growth is drawn with (2027-01-01; docs/FLORA.md; shaders/planted.ts): the world's own leaf material with the realm's painted sheet in place of the library's, one for each of the
 * three drawings and one for what climbs and hangs (the same program, each with its own edges); what it throws its shadow with; and the numbers they share: where it is laid low, and from where it is seen.
 * Render only.
 */

import * as THREE from 'three';
import { PLANTED } from '../../data/plantings';
import type { Level } from '../../world/planting';
import { CLEARINGS, PLANTED_PLACE } from '../shaders/planted';
import { WIND_GLSL } from '../shaders/wind';
import { createWorldMaterial, worldUniforms } from '../worldMaterial';
import { Brush, type Copy } from './brush';
import { FAMILIES } from './family';

export const plantUniforms = {
  uPlantClear: { value: Array.from({ length: CLEARINGS }, () => new THREE.Vector4(0, 0, 0, 20)) },
  uPlantLens: { value: new THREE.Vector4() },
  uPlantFocus: { value: new THREE.Vector3(0, 0, 1) },
};

/** What was painted on the other thread, until it is worn (render/madeAhead.ts). */
const painted = new Map<string, Copy[]>();
export const keepPlants = (region: string, copies: Copy[]): void => void painted.set(region, copies);
export function paintPlants(region: string): Copy[] {
  const f = FAMILIES[region]!;
  const b = new Brush(f.sheet);
  f.paint(b);
  return b.copies();
}

const sheets = new Map<string, THREE.DataTexture>();
/** A realm's painted sheet. Smooth between its points, since it is a picture and not a pattern: what makes the game's own points of it is the last pass. */
export function plantSheetTexture(region: string): THREE.DataTexture {
  let tex = sheets.get(region);
  if (tex) return tex;
  const copies = painted.get(region) ?? paintPlants(region);
  painted.delete(region);
  const [whole] = copies;
  tex = new THREE.DataTexture(whole!.data as Uint8Array<ArrayBuffer>, whole!.w, whole!.h, THREE.RGBAFormat);
  tex.name = `plants:${region}`;
  tex.mipmaps = copies.map((c) => ({ data: c.data, width: c.w, height: c.h })) as never;
  tex.generateMipmaps = false;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sheets.set(region, tex);
  return tex;
}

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
  Object.assign(m.uniforms, plantUniforms, { uMap: { value: plantSheetTexture(region) }, uUvScale: { value: new THREE.Vector2(1, 1) }, uPlantBand: { value: BANDS[level] } });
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
    uniforms: { ...plantUniforms, uPlantBand: { value: BANDS[level] }, uTime: u.uTime, uWind: u.uWind, uWindDir: u.uWindDir, uMap: { value: plantSheetTexture(region) } },
    vertexShader: /* glsl */ `
uniform float uTime;
uniform float uWind;
attribute float aSway;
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
  vec2 way;
  float stand = clamp(plantCap(root.xz, way) / max(aRoot.w * 0.001, 0.01), 0.03, 1.0);
  float h = wp.y - root.y;
  wp.xz = root.xz + (wp.xz - root.xz) * mix(1.1, 1.0, stand) + way * max(h, 0.0) * sqrt(1.0 - stand * stand) * 0.5;
  wp.y = root.y + h * stand;
  float gust;
  wp += windMove(wp, aSway * stand, vec4(aWind.x, aWind.y * stand, aWind.zw), normalize(mat3(modelMatrix) * normal), uWind, gust);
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
