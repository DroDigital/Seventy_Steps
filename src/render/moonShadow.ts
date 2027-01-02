/**
 * The moon's shadows (round 34): trees, houses, stones and everyone who walks cast the shadow the moon
 * gives them, on the ground, on walls and on one another, as far as the lantern's neighbourhood. One
 * depth map is drawn from the moon over the investigator each frame, of whatever stands on the CASTER
 * layer (terrain does not: it only receives; round 113: and a coarser far map past it, createFarShadow); the world shader (shaders/shadow.ts) takes the moon's
 * share of the light from what lies behind something in it. Under a roof, in a dungeon, or with the
 * setting off, nothing is drawn and the shader skips it. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAND_CAST } from '../data/moonlight';
import { SHADOW } from '../data/tuning';
import { DEPTH_ONLY, LANTERN_CASTER } from './casterScene';
import { box } from './meshKit';
import { moonFrame } from './moonFrame';
import { MOON_OUT } from './moonOut';
import { castSilhouettes } from './silhouetteCasters';
import { castFoliage } from './foliageShadow';
import { castPlants } from './planting/field';
import { castLand } from './landCaster';
import { blankMoonMap, comparisonMap, worldUniforms } from './worldMaterial';

/** The layer a body that casts a shadow is on (the camera sees layer 0, which it keeps). */
export const CASTER = 1;

/** Puts `o` and everything it holds among the bodies that cast shadows: the moon's, the lantern's and the lamps' (2026-12-27: a gate, a door or a sign's stone threw the moon's alone, or none). */
export function casting<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => {
    c.layers.enable(CASTER);
    c.layers.enable(LANTERN_CASTER);
  });
  return o;
}

const HIDDEN = new THREE.MeshBasicMaterial(); // never drawn by the investigator's camera (it is on the CASTER layer alone); the moon's pass draws it with its own

/**
 * One mesh of the shapes of whatever casts in a chunk (their positions only), seen by the moon's camera and
 * not by the investigator's, so a chunk costs the shadow pass one draw and not one for each material its
 * trees and houses are made of. Null when nothing casts. 2026-12-27: the lantern's and the lamps' cameras see it too, which had
 * the plain boxes a body walks into for all of it. `own`: the number of a shape a flame burns within, whose light it does not stop (render/casterScene.ts).
 */
export function shadowMesh(geos: readonly THREE.BufferGeometry[], own?: ReadonlyMap<THREE.BufferGeometry, number>): THREE.Mesh | null {
  if (!geos.length) return null;
  const bare = geos.map((g) => {
    const b = new THREE.BufferGeometry();
    const at = g.getAttribute('position');
    b.setAttribute('position', at);
    if (own?.size) b.setAttribute('aOwn', new THREE.BufferAttribute(new Float32Array(at.count).fill(own.get(g) ?? 0), 1));
    b.setIndex(g.index ?? [...Array(at.count).keys()]);
    return b;
  });
  const mesh = new THREE.Mesh(mergeGeometries(bare), HIDDEN);
  mesh.layers.set(CASTER);
  mesh.layers.enable(LANTERN_CASTER);
  return mesh;
}

const proxies = new Map<number, THREE.BufferGeometry>();
const WHITE: readonly [number, number, number] = [1, 1, 1];

/**
 * A person's shape for the moon (legs, coat, arms, head, a brimmed hat), one mesh in place of the figure's twenty, `hip` metres to the pelvis. Drawn a little within the figure, so its own body never falls in the shadow of it.
 * Round 83: `lantern` puts it among the solids the investigator's lantern casts shadows from too (render/lanternShadow.ts: it is made of closed boxes, wound outward, as it wants); the investigator's own is not, for that lantern hangs at their side.
 */
export function personShadow(hip: number, lantern = false): THREE.Mesh {
  const key = Math.round(hip * 100);
  let geo = proxies.get(key);
  if (!geo) {
    const h = key / 100;
    geo = mergeGeometries([
      box(0.16, h, 0.18, -0.13, h / 2, 0, WHITE), box(0.16, h, 0.18, 0.13, h / 2, 0, WHITE), // legs
      box(0.42, 0.62, 0.24, 0, h + 0.31, 0, WHITE), // coat
      box(0.1, 0.7, 0.12, -0.31, h + 0.3, 0, WHITE), box(0.1, 0.7, 0.12, 0.31, h + 0.3, 0, WHITE), // arms
      box(0.22, 0.26, 0.22, 0, h + 0.78, 0, WHITE), // head
      box(0.54, 0.03, 0.54, 0, h + 0.93, 0, WHITE), box(0.28, 0.14, 0.28, 0, h + 1.02, 0, WHITE), // hat
    ]);
    proxies.set(key, geo);
  }
  const mesh = new THREE.Mesh(geo, HIDDEN);
  mesh.layers.set(CASTER);
  if (lantern) mesh.layers.enable(LANTERN_CASTER);
  return mesh;
}

export interface MoonShadow {
  /** Where the map is centred: the investigator. */
  readonly focus: THREE.Vector3;
  /** Drawn at all: in the open world, and wherever it is to be seen from (world/openings.ts `seesOut`). */
  enabled: boolean;
  /** How far its shadows are laid on what is seen (0..1): under a roof the moon's light is a room's own, that no wall stands before; it comes and goes as the lens crosses a sill (2026-12-30: in one frame it went from every wall, and the land outside lost its shadows). At nothing the map is still drawn, for the mist's shafts out of doors. */
  share: number;
  /** Draws the map (before the world is), and tells the shaders whether to use it. */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void;
}

/** From the NDC the camera makes to the 0..1 the map is read in. */
const TO_UNIT = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/** What the moon's maps are drawn to. */
export const moonMap = (size: number, depthTexture = comparisonMap(size)): THREE.WebGLRenderTarget =>
  new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, depthTexture });

/** A moon lower than this (its height, of a unit vector) lights nothing the shadows could tell from the dark. */
const LOW = 0.14;

export function createMoonShadow(): MoonShadow {
  const { size, range, depth } = SHADOW;
  const depthTexture = comparisonMap(size);
  const target = moonMap(size, depthTexture);
  const camera = new THREE.OrthographicCamera(-range, range, range, -range, 1, depth);
  camera.layers.set(CASTER);
  const u = worldUniforms;
  u.uShadowMap.value = u.uShadowFarMap.value = blankMoonMap;
  u.uShadow.value.set(0, 1 / size, SHADOW.bias / (depth - 1), SHADOW.offset);
  const [focus, toMoon, aim] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const texel = (2 * range) / size;
  const far = createFarShadow();
  let lit = false; // drawn last frame (a map taken up again is drawn whole at once)
  const shadow: MoonShadow = {
    focus,
    enabled: false,
    share: 1,
    render(renderer, scene) {
      toMoon.copy(u.uLightDir.value).normalize();
      const on = shadow.enabled && toMoon.y > LOW;
      u.uShadow.value.x = on ? SHADOW.strength * Math.max(shadow.share * MOON_OUT.casts, 1e-3) : 0;
      if (u.uShadowFar.value.x > 0) u.uShadowFar.value.x = 1 + THREE.MathUtils.lerp(1, MOON_OUT.casts, shadow.share); // (shaders/shadow.ts moonDisc; a room's light under a roof is not the sky's)
      const wasOn = lit;
      lit = on;
      if (!on) return;
      const f = moonFrame(toMoon, focus, texel, depth);
      camera.position.copy(f.position);
      camera.up.copy(f.up);
      camera.lookAt(aim.copy(f.position).sub(toMoon));
      camera.updateMatrixWorld(true);
      u.uShadowMat.value.multiplyMatrices(TO_UNIT, camera.projectionMatrix).multiply(camera.matrixWorldInverse);
      const [was, material] = [renderer.getRenderTarget(), scene.overrideMaterial];
      scene.overrideMaterial = DEPTH_ONLY;
      renderer.setRenderTarget(target);
      u.uShadowMap.value = depthTexture;
      renderer.render(scene, camera);
      scene.overrideMaterial = material;
      castLand(renderer, scene, camera, toMoon, LAND_CAST.near); // (2026-12-31: a hill's own shadow)
      castPlants(renderer, scene, camera); // (2027-01-01: the tall growth of a planted realm)
      castFoliage(renderer, scene, camera); // (round 125: the leaves, cut out and blown as they are drawn)
      castSilhouettes.draw(renderer, camera, { x: toMoon.x, y: toMoon.y, z: toMoon.z, point: false }); // (round 94: the foes' own shapes, across the moon)
      far(renderer, scene, toMoon, focus, !wasOn);
      renderer.setRenderTarget(was);
    },
  };
  return shadow;
}

/**
 * The far map (round 113): the near one fades out about 30 m off, past which the moon cast no shadow at all, so a hill, a house or a
 * wood across the field stood lit on its dark side. A coarser map over a wider ground is drawn every few frames (its matrix kept with
 * it, so a map a frame or two old is still true of the ground) and read where the near one gives out. 2026-12-27: people, mounts and foes
 * cast into it too, each by its own shape as in every other map (a person across a street threw the shadow of a hat and a cane there, and none of the rest).
 */
function createFarShadow(): (renderer: THREE.WebGLRenderer, scene: THREE.Scene, toMoon: THREE.Vector3, focus: THREE.Vector3, fresh: boolean) => void {
  const { size, range, depth, every, bias, offset } = SHADOW.far;
  const depthTexture = comparisonMap(size);
  const target = moonMap(size, depthTexture);
  const camera = new THREE.OrthographicCamera(-range, range, range, -range, 1, depth);
  camera.layers.set(CASTER);
  const u = worldUniforms;
  u.uShadowFar.value.set(0, 1 / size, bias / (depth - 1), offset);
  const aim = new THREE.Vector3();
  const texel = (2 * range) / size;
  const centre = new THREE.Vector3();
  const direction = new THREE.Vector3();
  let frame = 0;
  return (renderer, scene, toMoon, focus, fresh) => {
    // A gate or a jump of the night invalidates the cached extent immediately.
    if (!fresh && centre.distanceToSquared(focus) < SHADOW.range ** 2 && direction.dot(toMoon) > 0.9999 && ++frame % every !== 0) return;
    centre.copy(focus);
    direction.copy(toMoon);
    const f = moonFrame(toMoon, focus, texel, depth);
    camera.position.copy(f.position);
    camera.up.copy(f.up);
    camera.lookAt(aim.copy(f.position).sub(toMoon));
    camera.updateMatrixWorld(true);
    u.uShadowFarMat.value.multiplyMatrices(TO_UNIT, camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    const material = scene.overrideMaterial;
    scene.overrideMaterial = DEPTH_ONLY;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    scene.overrideMaterial = material;
    castLand(renderer, scene, camera, toMoon, LAND_CAST.far);
    castPlants(renderer, scene, camera);
    castFoliage(renderer, scene, camera);
    castSilhouettes.draw(renderer, camera, { x: toMoon.x, y: toMoon.y, z: toMoon.z, point: false });
    u.uShadowFarMap.value = depthTexture;
    u.uShadowFar.value.x = Math.max(1, u.uShadowFar.value.x); // (and over that, how much of the moon is out: below)
  };
}
