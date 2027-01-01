/**
 * The far land alone (2026-12-31; docs/HORIZON.md): what stands at a realm's horizon and in its sea, under its own sky, mist, moon and grade, drawn by
 * the game's own pipeline over the bare lie of the land, with nothing on it. It stands in seconds where the game takes a minute, so a form or a shader is
 * worked on here and looked at last in the game (tools/horizon_shots.mjs). Development only. Driven by tools/far_studio.mjs.
 */
import * as THREE from 'three';
import { FOGS } from '../../src/data/fogs';
import { getRegion } from '../../src/data/regions';
import { RENDER, WORLD } from '../../src/data/tuning';
import { farShape } from '../../src/render/far/farLibrary';
import { farShared } from '../../src/render/far/farShared';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { groundFace } from '../../src/render/groundFaces';
import { lightNight } from '../../src/render/lantern';
import { createNightFx } from '../../src/render/nightFx';
import { adapted } from '../../src/world/gloom';
import { createPipeline } from '../../src/render/pipeline';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook } from '../../src/render/realmLook';
import { applyReality, lightReality } from '../../src/render/realityFx';
import { createSea } from '../../src/render/sea';
import { createParticles } from '../../src/render/particles';
import { createSeaSights, type SeaSights } from '../../src/render/seaSights';
import type { SightId } from '../../src/data/seaSights';
import { createSky } from '../../src/render/sky';
import { createWaterMap } from '../../src/render/waterMap';
import { createSkyline } from '../../src/render/skyline';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { createWorldMaterial, updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { CLOCK } from '../../src/data/tuning';
import { NIGHT, darkOf } from '../../src/systems/clock';
import { carriedBy } from '../../src/systems/lanternLight';
import { createWorldGame } from '../../src/systems/game';
import { surface } from '../../src/world/terrain';
import { regionRect } from '../../src/world/worldMap';

const pipeline = createPipeline(document.body);
pipeline.resize(true);
const scene = new THREE.Scene();
const look = createRealmLook(pipeline.post);
const sky = createSky(look);
scene.add(sky.mesh);
const skyline = createSkyline(scene, look, (sky.mesh.material as THREE.ShaderMaterial).uniforms);
const sea = createSea();
sea.group.name = 'sea';
scene.add(sea.group);
const waters = createWaterMap(sea);
const mist = createVolumetricFog(pipeline.post);
const camera = new THREE.PerspectiveCamera(58, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
lightNight();
const ground = (x: number, z: number): number => surface(x, z);
const dust = createParticles(scene);
const sights: SeaSights = createSeaSights(scene, { ground, stands: () => false, spawn: (p) => dust.spawn(p), sound: () => undefined });
Object.assign(window, { pipeline, THREE, scene, skyline, farShape, farShared, sights });

const g = createWorldGame({ demo: false } as never);
const nightFx = createNightFx(g, sky.mesh, pipeline.post);
const feet = new THREE.Vector3(); // where the investigator stands: on the land, as near the lens as it goes

const SPAN = 280;
const CELLS = 112;
let stood: THREE.Object3D[] = [];
let place = '';

/** The bare lie of the land about (x, z). */
function land(region: string, x: number, z: number): void {
  const key = `${region}:${Math.round(x / 20)}:${Math.round(z / 20)}`;
  if (key === place) return;
  place = key;
  scene.remove(...stood);
  const biome = getRegion(region)!.biome;
  const geo = new THREE.PlaneGeometry(SPAN, SPAN, CELLS, CELLS).rotateX(-Math.PI / 2);
  const [pos, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, surface(x + pos.getX(i), z + pos.getZ(i)));
    uv.setXY(i, (x + pos.getX(i)) / 4, (z + pos.getZ(i)) / 4);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).map((_, k) => biome.tint[k % 3]!), 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, createWorldMaterial({ texture: groundFace(region, biome.texture), vertexColors: true, vary: 0.95 }));
  ground.position.set(x, 0, z);
  stood = [ground];
  scene.add(ground);
}

const state: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };

export interface Shot { realm: string; from: number[]; look: number; up: number; h?: number; fov?: number; phase?: number; gain?: number; time?: number; frames?: number; gap?: number; flash?: number; overcast?: number; sanity?: number; show?: string; at?: number; scale?: number; mirror?: boolean; mist?: number; before?: number[] }

function frame(time: number, region: string, s: Shot): void {
  camera.updateMatrixWorld();
  look.update(time, region, false, camera.position, true, adapted(darkOf(s.phase ?? 0.35), 1));
  sky.update(camera, time, region, false);
  const over = s.overcast ?? 0;
  const u = (sky.mesh.material as THREE.ShaderMaterial).uniforms;
  u.uFlash!.value = s.flash ?? 0;
  if (over) u.uOver!.value = over;
  state.sanity = s.sanity ?? 100;
  state.cap = state.sanity < 100 ? 1 : 0;
  const at = feet;
  mist.update(camera, time, { region, enclosed: false, ground: at.y, at, descent: null, stress: 0, setting: s.mist ?? 1, wood: 0, court: null, dark: look.dark, night: adapted(darkOf(s.phase ?? 0.35), 1) } as never);
  worldUniforms.uLanternPos.value.set(at.x, at.y + 1, at.z);
  const fx = computeFx(state);
  look.apply(fx, state);
  applyReality(fx, g.reality);
  lightReality(g.reality, carriedBy(g));
  nightFx.update(time);
  updateWorldUniforms(fx, time, camera.position, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
  updatePostUniforms(pipeline.post, fx, time, pipeline.size);
  skyline.air(over, 1 - state.sanity / 100);
  skyline.update(camera, time, region, false);
  for (let k = 0; k < 40; k++) sea.update(camera.position.x, camera.position.z);
  waters.update(feet.x, feet.z);
live(time, s);
  pipeline.reflection.enabled = s.mirror !== false;
  skyline.shade(pipeline.renderer);
  pipeline.render(scene, camera, at, true);
}

/** What goes by on the sea, carried on to `time`. */
function live(time: number, s: Shot): void {
  worldUniforms.uTime.value = time;
  sights.update(time, { region: s.realm, camera, hidden: false, calm: false, madness: 0, overcast: s.overcast ?? 0, phase: s.phase ?? 0.35 });
  dust.update(time, camera);
}

/** One picture (or a few, `gap` seconds apart): from `from` metres from the realm's corner, `h` over the ground or the sea there, along the bearing `look` (0 north, 90 east), `up` degrees. */
async function shoot(s: Shot): Promise<string[]> {
  const region = getRegion(s.realm)!;
  const rc = regionRect(region);
  const [x, z] = [rc.x0 + s.from[0]!, rc.z0 + s.from[1]!];
  land(s.realm, x, z);
  const time = s.time ?? 600;
  NIGHT.hurried = (((((s.phase ?? 0.35) - CLOCK.start) * CLOCK.night - time) % CLOCK.night) + CLOCK.night) % CLOCK.night; // the night held at the hour asked
  camera.position.set(x, Math.max(surface(x, z), WORLD.seaLevel) + (s.h ?? 3.2), z);
  const [yaw, up] = [(s.look * Math.PI) / 180, (s.up * Math.PI) / 180];
  camera.lookAt(x + Math.sin(yaw) * Math.cos(up), camera.position.y + Math.sin(up), z + Math.cos(yaw) * Math.cos(up));
  camera.fov = s.fov ?? 58;
  camera.updateProjectionMatrix();
  pipeline.resize(true, s.scale ?? 1);
  feet.set(Math.min(rc.x1 - 6, Math.max(rc.x0 + 6, x)), 0, Math.min(rc.z1 - 6, Math.max(rc.z0 + 6, z)));
  feet.y = Math.max(surface(feet.x, feet.z), WORLD.seaLevel);
  g.overworld!.region = s.realm;
  mist.snap();
  frame(time - 1, s.realm, s);
  for (let k = 0; k < 400 && !skyline.stands(s.realm); k++) {
    await new Promise((r) => setTimeout(r, 25));
    frame(time - 1, s.realm, s);
  }
  for (let k = 0; k < 120; k++) skyline.update(camera, time - 14 + k * 0.1, s.realm, false); // (what came late has come in)
  const lead = Math.min(4, s.at ?? 0); // what it throws up as it comes is in the air already
  if (s.show) {
    sights.call(s.show as SightId, (s.at ?? 0) - lead);
    for (let k = 0; k < 400; k++) {
      live(time - lead, s);
      if (sights.now.includes(s.show as SightId)) break;
      await new Promise((r) => setTimeout(r, 25));
    }
  }
  let lived = time - lead;
  if (s.before) { // seen from elsewhere first, looking away: what moves unseen has moved
    for (let k = 0; k < 3; k++) frame(time - 1 + k * 0.1, s.realm, s);
  }
  const out: string[] = [];
  for (let k = 0; k < (s.frames ?? 1); k++) {
    if (s.show) for (const to = time + k * (s.gap ?? 1); lived < to; lived += 0.05) live(lived, s);
    frame(time + k * (s.gap ?? 1), s.realm, s);
    frame(time + k * (s.gap ?? 1) + 0.01, s.realm, s);
    const from = pipeline.renderer.domElement;
    const c = Object.assign(document.createElement('canvas'), { width: from.width, height: from.height });
    const ctx = c.getContext('2d')!;
    ctx.filter = s.gain && s.gain !== 1 ? `brightness(${s.gain})` : 'none';
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(from, 0, 0);
    out.push(c.toDataURL('image/png'));
  }
  return out;
}

Object.assign(window, { studio: { shoot }, studioReady: true, FOGS });
