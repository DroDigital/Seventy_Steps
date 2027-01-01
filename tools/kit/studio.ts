/**
 * The kit's parts (src/render/chambers/kit) set up as small scenes (scenes.ts) and drawn as the game draws them: the world's own materials, the investigator's lantern,
 * fires, the moon, the shadows of all three, the grounding and the last pass. Nothing of the game runs. Development only. Driven by tools/kit_studio.mjs.
 */
import * as THREE from 'three';
import { MOON_KEY } from '../../src/data/moonlight';
import { RENDER } from '../../src/data/tuning';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { lightNight } from '../../src/render/lantern';
import { shadowMesh } from '../../src/render/moonShadow';
import { moonDir } from '../../src/render/nightFx';
import { createPipeline } from '../../src/render/pipeline';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook, night } from '../../src/render/realmLook';
import { reliefFinish } from '../../src/render/reliefAtlas';
import { createSky } from '../../src/render/sky';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { createWorldLights, type LightSpot } from '../../src/render/worldLights';
import { updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { darkOf } from '../../src/systems/clock';
import { moonShare } from '../../src/world/gloom';
import { Parts, type Slot, type V3 } from '../../src/render/chambers/kit/mesh';
import { SCENES, type KitScene } from './scenes';
import './scenesOpenings';
import './scenesVaults';
import './scenesStairs';
import './scenesTimber';
import './scenesOutside';
import './scenesStrange';
import { skinOf } from './skins';

const pipeline = createPipeline(document.body);
pipeline.resize(true);
const lights = createWorldLights();
const scene = new THREE.Scene();
scene.add(lights.halos, lights.flames);
const look = createRealmLook(pipeline.post);
const sky = createSky(look);
scene.add(sky.mesh);
const mist = createVolumetricFog(pipeline.post);
const camera = new THREE.PerspectiveCamera(60, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
lightNight();
const lanternColor = worldUniforms.uLanternColor.value.clone();
const state: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };
let clock = 10;

const FIRES = Symbol('fires');
const built = new Map<string, { group: THREE.Group; info: KitScene; triangles: number; ms: number; bySlot: Record<string, number> }>();
let shown: THREE.Group | null = null;

function meshesOf(parts: Parts, skin: string): THREE.Group {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  for (const [slot, geo] of parts.geometries()) {
    const mesh = new THREE.Mesh(geo, skinOf(skin, slot as Slot));
    mesh.frustumCulled = false;
    group.add(mesh);
    if (slot !== 'glass') geos.push(geo);
  }
  const caster = shadowMesh(geos);
  if (caster) group.add(caster);
  return group;
}

function setUp(id: string, skin?: string): NonNullable<ReturnType<typeof built.get>> {
  const key = `${id}/${skin ?? ''}`;
  let b = built.get(key);
  if (!b) {
    const make = SCENES[id];
    if (!make) throw new Error(`no scene ${id}`);
    const t = performance.now();
    const info = make();
    const ms = performance.now() - t;
    const bySlot = Object.fromEntries([...info.parts.sheets].map(([s, m]) => [s, m.idx.length / 3]));
    built.set(key, (b = { group: meshesOf(info.parts, skin ?? info.skin ?? 'abbey'), info, triangles: info.parts.triangles, ms, bySlot }));
  }
  if (shown !== b.group) {
    if (shown) scene.remove(shown);
    scene.add((shown = b.group));
    lights.remove(FIRES);
    lights.add(FIRES, (b.info.fires ?? []) as LightSpot[]);
  }
  return b;
}

function frame(info: KitScene, at: V3 | null, bright: number, enclosed: boolean): void {
  clock += 0.016;
  camera.updateMatrixWorld();
  const region = info.region ?? 'arkham';
  look.update(clock, region, enclosed, camera.position, true, enclosed ? 1 : darkOf(0.42));
  sky.mesh.visible = info.sky ?? !enclosed;
  sky.update(camera, clock, region, false);
  const who = at ? new THREE.Vector3(...at) : new THREE.Vector3(0, -500, 0);
  mist.snap();
  mist.update(camera, clock, { region, enclosed, ground: 0, at: { x: who.x, y: who.y, z: who.z }, descent: null, stress: 0, setting: 1, wood: 0, court: null, dark: look.dark } as never);
  worldUniforms.uLanternPos.value.copy(who);
  worldUniforms.uLanternColor.value.copy(at ? lanternColor : new THREE.Vector3());
  const fx = computeFx(state);
  look.apply(fx, state);
  const gloom = info.gloom ?? 0.7;
  if (enclosed && !info.moon) {
    const [az, el] = [MOON_KEY.room.azimuth, MOON_KEY.room.height];
    worldUniforms.uLightDir.value.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize();
    worldUniforms.uLightColor.value.copy(night.moon).multiplyScalar(moonShare(gloom, 1));
  } else {
    if (info.moon) worldUniforms.uLightDir.value.set(...info.moon).normalize();
    else moonDir(0.42, worldUniforms.uLightDir.value, 1);
    worldUniforms.uLightColor.value.copy(night.moon).multiplyScalar(MOON_KEY.gain);
  }
  worldUniforms.uFill.value.x = enclosed && !info.moon ? 0 : MOON_KEY.fill;
  worldUniforms.uAmbient.value.copy(night.ambient).multiplyScalar(enclosed ? 1 - gloom * 0.5 : 1);
  if (bright) worldUniforms.uAmbient.value.addScalar(bright);
  lights.update(camera.position, clock, at ? who : null, at ? who : camera.position, 0, enclosed);
  pipeline.lamps.enabled = true;
  pipeline.lamps.update(lights.casters, 0.016);
  updateWorldUniforms(fx, clock, camera.position, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
  updatePostUniforms(pipeline.post, fx, clock, pipeline.size);
  pipeline.render(scene, camera, who, enclosed && !info.moon ? null : 1);
}

export interface Shot { id: string; view: string; bright?: number; scale?: number; skin?: string; lamp?: boolean; flat?: boolean }

function shoot(s: Shot): string {
  const { info } = setUp(s.id, s.skin);
  const v = info.views[s.view] ?? (s.view.includes(':') ? (() => {
    const [a, b, c, d, e, f, g] = s.view.split(':').map(Number);
    return { eye: [a, b, c] as V3, to: [d, e, f] as V3, fov: g || 62 };
  })() : Object.values(info.views)[0]!);
  camera.position.set(...v.eye);
  camera.fov = v.fov ?? 62;
  camera.updateProjectionMatrix();
  camera.lookAt(...v.to);
  const lamp: V3 | null = s.lamp === false || v.lamp === null ? null : v.lamp ?? [v.eye[0] + (v.to[0] - v.eye[0]) * 0.12, Math.min(v.eye[1], (info.floor ?? 0) + 1.15), v.eye[2] + (v.to[2] - v.eye[2]) * 0.12];
  pipeline.resize(true, s.scale ?? 1);
  const enclosed = v.outside ? false : info.enclosed ?? true;
  for (let i = 0; i < 2; i++) frame(info, lamp, s.bright ?? 0, enclosed);
  reliefFinish();
  frame(info, lamp, s.bright ?? 0, enclosed);
  return pipeline.shot().toDataURL('image/png');
}

const count = (id: string): { triangles: number; ms: number; bySlot: Record<string, number>; views: string[] } => {
  const b = setUp(id);
  return { triangles: b.triangles, ms: b.ms, bySlot: b.bySlot, views: Object.keys(b.info.views) };
};

Object.assign(window, { kit: { shoot, count, scenes: Object.keys(SCENES), scene, camera, pipeline }, kitReady: true });
