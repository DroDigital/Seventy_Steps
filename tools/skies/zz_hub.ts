/**
 * The skies alone (2026-12-31; docs/SKIES.md): each realm's sky, its far silhouettes and its mist over a flat of its own ground, drawn by the game's own pipeline with none of the land
 * about it. A picture takes a second where the game takes a minute, so a sky is worked on here and looked at last in the game (tools/sky_shots.mjs).
 * Development only: nothing of the game reads it. Driven by tools/sky_studio.mjs.
 */
import * as THREE from 'three';
import { CLOCK, RENDER, WORLD } from '../../src/data/tuning';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { createSkyPass } from '../../src/render/atm/sky';
import { landFaceOf } from '../../src/render/groundFaces';
import { lightNight } from '../../src/render/lantern';
import { createNightFx, moonDir } from '../../src/render/nightFx';
import { createPipeline } from '../../src/render/pipeline';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook, night } from '../../src/render/realmLook';
import { createSky } from '../../src/render/sky';
import { createSkyline } from '../../src/render/skyline';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { createWorldMaterial, updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { darkOf, NIGHT } from '../../src/systems/clock';
import { signPlace, teleport } from '../../src/systems/checkpoints';
import { createWorldGame } from '../../src/systems/game';
import { getRegion } from '../../src/data/regions';
import { surface } from '../../src/world/terrain';
import { asset } from '../../src/render/assets';
import { createWading } from '../../src/render/wading';
import { createWonders } from '../../src/render/wonders';
import { createWorldScene, type WorldScene } from '../../src/render/worldScene';
import { loadSculpts } from '../../src/render/wonders/sculpts';

const g = createWorldGame({ demo: false } as never);
const pipeline = createPipeline(document.body);
pipeline.resize(true);
const scene = new THREE.Scene();
const look = createRealmLook(pipeline.post);
const sky = createSky(look);
scene.add(sky.mesh);
const skyline = createSkyline(scene, look, (sky.mesh.material as THREE.ShaderMaterial).uniforms);
const pass = createSkyPass({ g, parts: { sky: sky.mesh, post: pipeline.post }, scene, audio: {} } as never);
const nightFx = createNightFx(g, sky.mesh, pipeline.post);
const mist = createVolumetricFog(pipeline.post);
const camera = new THREE.PerspectiveCamera(RENDER.fovDeg, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
lightNight();
if (!new URLSearchParams(location.search).has('coded')) await loadSculpts();
const wonders = createWonders(scene, g, { sampleAt: () => true, recipe: () => true });
let ground: THREE.Mesh | null = null;
let clock = 0;

export interface SkyShot {
  region: string;
  at: readonly [sign: string, out: number, bear: number] | readonly [x: number, z: number];
  /** Degrees: the way it looks (0 north) and how high; metres over the ground; degrees of the lens. */
  yaw: number; pitch: number; up: number; fov: number;
  phase: number;
  weather: string;
  /** 0..1: how far the mind has gone. */
  mind: number;
  /** Seconds of the sky's own time before the picture. */
  t: number;
  scale: number;
  /** 0..1: a bank of cloud across the moon. */
  veil?: number;
  /** The sky and nothing over it: no mist, no ground. */
  bare: boolean;
  /** One of the realm's wonders is in the picture (`shootWonder`). */
  wonder?: boolean;
  /** Uniforms of the sky set by hand. */
  set?: Record<string, number>;
}

const state: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };

/** Lays the flat on the land as it is there. */
function lie(geo: THREE.BufferGeometry, x: number, z: number): void {
  const [at, y0] = [geo.getAttribute('position'), g.world!.ground(x, z)];
  for (let i = 0; i < at.count; i++) at.setY(i, surface(x + at.getX(i), z + at.getZ(i)) - y0);
  geo.computeVertexNormals();
}

function stand(s: SkyShot): THREE.Vector3 {
  const realm = getRegion(s.region)!;
  let p = { x: s.at[0] as number, z: s.at[1] };
  if (typeof s.at[0] === 'string') {
    const [sign, turn] = [signPlace(s.at[0])!, s.at[2] ?? 0];
    const yaw = Math.atan2(sign.x - sign.rest.x, sign.z - sign.rest.z) + Math.PI + turn;
    p = { x: sign.rest.x + Math.sin(yaw) * s.at[1], z: sign.rest.z + Math.cos(yaw) * s.at[1] };
  }
  if (ground) scene.remove(ground);
  const geo = new THREE.PlaneGeometry(260, 260, 40, 40).rotateX(-Math.PI / 2);
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 65, uv.getY(i) * 65);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).map((_, k) => realm.biome.tint[k % 3]!), 3));
  if (s.wonder) lie(geo, p.x, p.z);
  ground = new THREE.Mesh(geo, createWorldMaterial({ texture: landFaceOf(realm), vertexColors: true, vary: 0.95 }));
  const y = g.world!.ground(p.x, p.z);
  ground.position.set(p.x, y, p.z);
  ground.visible = !s.bare;
  scene.add(ground);
  teleport(g, { ...p, yaw: 0 });
  g.overworld!.region = s.region;
  return new THREE.Vector3(p.x, y, p.z);
}

function frame(s: SkyShot, foot: THREE.Vector3, dt: number): void {
  clock += dt;
  camera.updateMatrixWorld();
  const time = clock;
  look.update(time, s.region, false, camera.position, true, darkOf(s.phase));
  sky.update(camera, time, s.region, false);
  const spin = 0;
  sky.strange(s.mind, spin);
  skyline.update(camera, time, s.region, false);
  if (s.wonder) wonders.update(camera, time, false);
  mist.snap();
  mist.update(camera, time, { region: s.region, enclosed: false, ground: foot.y, at: foot, descent: null, stress: 0, setting: 1, wood: 0, court: null, dark: look.dark } as never);
  worldUniforms.uLanternPos.value.set(foot.x, foot.y + 0.9, foot.z);
  const fx = computeFx(state);
  look.apply(fx, state);
  worldUniforms.uLightColor.value.copy(night.moon);
  worldUniforms.uAmbient.value.copy(night.ambient);
  worldUniforms.uLanternColor.value.set(0, 0, 0);
  nightFx.update(time);
  (sky.mesh.userData.atm as { force: Record<string, unknown> }).force = { snap: true, phase: s.phase, veil: s.veil ?? 0 };
  pass.update(camera, time, false, 1);
  const u = (sky.mesh.material as THREE.ShaderMaterial).uniforms;
  for (const [k, v] of Object.entries(s.set ?? {})) if (u[k]) u[k]!.value = v;
  updateWorldUniforms(fx, time, camera.position, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
  updatePostUniforms(pipeline.post, fx, time, pipeline.size);
  if (s.bare) (pipeline.post.uniforms.uFogAir!.value as THREE.Vector4).x = 0;
  pipeline.render(scene, camera, foot, true);
}

function shoot(s: SkyShot): { png: string; mean: number; ms: number } {
  pipeline.resize(true, s.scale);
  const foot = stand(s);
  const D = Math.PI / 180;
  camera.position.set(foot.x, foot.y + s.up, foot.z);
  camera.fov = s.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(camera.position.x + Math.sin(s.yaw * D) * Math.cos(s.pitch * D), camera.position.y + Math.sin(s.pitch * D), camera.position.z + Math.cos(s.yaw * D) * Math.cos(s.pitch * D));
  Object.assign(g.overworld!.weather, { kind: s.weather, want: s.weather, amount: s.weather === 'clear' ? 0 : 1 });
  // the game's clock is held at the hour asked, and the pictures follow one another in its own seconds
  clock += 5;
  const at = clock;
  NIGHT.hurried = ((((s.phase - CLOCK.start) * CLOCK.night - at) % CLOCK.night) + CLOCK.night) % CLOCK.night;
  for (let k = 0; k < 2; k++) frame(s, foot, 1 / 60);
  const from = performance.now();
  frame({ ...s, set: { uTime: s.t, ...s.set } }, foot, 1 / 60); // (its clouds, curtains and falling stars as they are so many seconds in)
  const shot = pipeline.shot();
  const ms = performance.now() - from;
  const { data } = shot.getContext('2d')!.getImageData(0, 0, shot.width, shot.height);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
  return { png: shot.toDataURL('image/png'), mean: sum / (data.length / 4) / 255, ms };
}

/** How one of the wonders is looked at: how far off, from which way round (degrees), how much higher than it, through what lens, which of them (0 the nearest), and how many pictures so many seconds apart. */
export interface WonderShot { name: string; out: number; bear: number; up: number; fov: number; nth: number; run: number; frames: number; gap: number; land: boolean; walk: number }

const wading = createWading(g); // (a body in the water rings it)
let land: WorldScene | null = null;
/** The land itself about (x, z), as the game raises it: what stands and grows there, and the sea (the nine squares about it; nothing farther, no lamps, nobody). */
function raise(x: number, z: number): void {
  Object.assign(WORLD, { load: 1, keep: 2 }); // (the streaming reads these as it goes)
  land ??= createWorldScene(undefined, scene);
  land.ensureNear(x, z);
  land.update(x, z, 1);
}

async function shootWonder(s: SkyShot, w: WonderShot): Promise<{ png: string; mean: number; ms: number }[]> {
  if (w.land) await Promise.all([asset('flora'), asset('models'), asset('fires')]);
  pipeline.resize(true, s.scale);
  s = { ...s, wonder: true };
  let foot = stand(s);
  camera.position.set(foot.x, foot.y + 2, foot.z);
  camera.updateMatrixWorld();
  const me = { x: foot.x, z: foot.z };
  let pace = 0; // m/s he goes toward it
  let aim = (): void => undefined;
  const run = (seconds: number): void => {
    for (let k = 0; k < seconds * 30; k++) {
      if (pace) {
        const [dx, dz] = [Math.sin(way) * (pace / 30), Math.cos(way) * (pace / 30)];
        [me.x, me.z] = [me.x + dx, me.z + dz];
        const at = g.ecs.c.transform.get(g.player.id)!.pos;
        [at.x, at.y, at.z] = [me.x, surface(me.x, me.z), me.z];
        aim();
      }
      worldUniforms.uTime.value = clock;
      if (w.land) wading.update(camera.position, clock, clock);
      wonders.update(camera, (clock += 1 / 30), false);
    }
  };
  let way = 0;
  worldUniforms.uTime.value = clock;
  for (let k = 0; k < 40 && !wonders.places()[w.name]?.[w.nth]; k++) run(0.5);
  const found = wonders.places()[w.name]?.[w.nth];
  if (!found) return [];
  const [it, D] = [{ ...found }, Math.PI / 180];
  [me.x, me.z] = [it.x + Math.sin(w.bear * D) * w.out, it.z + Math.cos(w.bear * D) * w.out];
  way = (w.bear + 180) * D;
  teleport(g, { ...me, yaw: 0 });
  g.overworld!.region = s.region;
  foot = new THREE.Vector3(me.x, surface(me.x, me.z), me.z);
  const y = Math.max(foot.y + 0.4, it.y + w.up);
  camera.fov = w.fov;
  camera.updateProjectionMatrix();
  const over = y - foot.y;
  const look = { x: it.x - me.x, y: it.y - y, z: it.z - me.z };
  aim = (): void => {
    const at = surface(me.x, me.z) + over;
    camera.position.set(me.x, at, me.z);
    camera.lookAt(me.x + look.x, at + look.y, me.z + look.z);
    camera.updateMatrixWorld();
  };
  aim();
  if (ground) { // the land under it
    scene.remove(ground);
    const geo = ground.geometry;
    lie(geo, it.x, it.z);
    ground.position.set(it.x, g.world!.ground(it.x, it.z), it.z);
    scene.add(ground);
  }
  if (w.land) raise(me.x, me.z);
  if (ground) ground.visible = !w.land;
  run(w.run);
  pace = w.walk;
  const out: { png: string; mean: number; ms: number }[] = [];
  for (let f = 0; f < w.frames; f++) {
    if (f) run(w.gap);
    NIGHT.hurried = ((((s.phase - CLOCK.start) * CLOCK.night - clock) % CLOCK.night) + CLOCK.night) % CLOCK.night;
    aim();
    for (let k = 0; k < (f ? 1 : 3); k++) frame(s, foot, 1 / 60);
    const shot = pipeline.shot();
    const { data } = shot.getContext('2d')!.getImageData(0, 0, shot.width, shot.height);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
    out.push({ png: shot.toDataURL('image/png'), mean: sum / (data.length / 4) / 255, ms: 0 });
  }
  return out;
}

interface Film { region: string; phase: number; weather: string; eye: readonly number[]; to: readonly number[]; fov: number; me: readonly number[]; run: number; frames: number; gap: number; call: string; scale: number; load: number; peace?: number }
let raised = '';
async function film(f: Film): Promise<string[]> {
  const began = performance.now();
  const say = (what: string): void => console.info(`lap ${((performance.now() - began) / 1000).toFixed(0)}s ${what}`);
  const keep = (window as unknown as { keep(k: number, url: string): Promise<void> }).keep;
  await Promise.all([asset('flora'), asset('models'), asset('fires')]);
  pipeline.resize(true, f.scale);
  const s = { region: f.region, at: [f.me[0]!, f.me[1]!], yaw: 0, pitch: 0, up: 2, fov: f.fov, phase: f.phase, weather: f.weather, mind: 0, t: 30, scale: f.scale, bare: false, wonder: true } as SkyShot;
  let foot = stand(s);
  if (ground) ground.visible = false;
  const key = `${Math.round(f.to[0]! / 32)}:${Math.round(f.to[2]! / 32)}:${f.load}`;
  if (raised !== key) {
    Object.assign(WORLD, { load: f.load, keep: f.load + 1 });
    land ??= createWorldScene(undefined, scene);
    land.ensureNear(f.to[0]!, f.to[2]!);
    say('near');
    for (let k = 0; k < 6; k++) land.update(f.to[0]!, f.to[2]!, 1);
    say('land');
    raised = key;
  }
  Object.assign(g.overworld!.weather, { kind: f.weather, want: f.weather, amount: f.weather === 'clear' ? 0 : 1 });
  foot = new THREE.Vector3(f.me[0]!, surface(f.me[0]!, f.me[1]!), f.me[1]!);
  camera.fov = f.fov;
  camera.updateProjectionMatrix();
  const aim = (): void => {
    camera.position.set(f.eye[0]!, surface(f.eye[0]!, f.eye[2]!) + f.eye[1]!, f.eye[2]!);
    camera.lookAt(f.to[0]!, surface(f.to[0]!, f.to[2]!) + f.to[1]!, f.to[2]!);
    g.camera.yaw = Math.atan2(f.to[0]! - f.eye[0]!, f.to[2]! - f.eye[2]!);
    camera.updateMatrixWorld();
  };
  const night = (): void => void (NIGHT.hurried = ((((f.phase - CLOCK.start) * CLOCK.night - clock) % CLOCK.night) + CLOCK.night) % CLOCK.night);
  const run = (seconds: number): void => {
    for (let k = 0; k < seconds * 30; k++) {
      night();
      worldUniforms.uTime.value = clock;
      wonders.update(camera, (clock += 1 / 30), false);
    }
  };
  aim();
  for (let k = 0; k < 400; k++) wonders.update(camera, (clock += 1 / 200), false); // (its ways are worked out)
  say('ways');
  if (f.call) wonders.call(f.call);
  run(f.run);
  const out: string[] = [];
  for (let k = 0; k < f.frames; k++) {
    if (k) run(f.gap);
    night();
    aim();
    for (let q = 0; q < (k ? 1 : 3); q++) frame(s, foot, 1 / 60);
    await keep(k, pipeline.shot().toDataURL('image/png'));
    say(`picture ${k}`);
  }
  return out;
}

/** The way to where the sky's form stands, and how high, in degrees. */
function place(s: Pick<SkyShot, 'region' | 'at'>): [number, number] {
  const foot = stand({ ...s, bare: false } as SkyShot);
  camera.position.set(foot.x, foot.y + 3.2, foot.z);
  camera.updateMatrixWorld();
  sky.update(camera, clock, s.region, false);
  const at = (sky.mesh.userData.forms as { place: THREE.Vector3 }).place;
  return [(Math.atan2(at.x, at.z) * 180) / Math.PI, Math.min(38, (Math.atan2(at.y, Math.hypot(at.x, at.z)) * 180) / Math.PI)];
}

Object.assign(window, { studio: { film, shoot, shootWonder, wonders, place, moon: (phase: number) => { const m = moonDir(phase); return Math.atan2(m.x, m.z); }, pipeline, scene, camera, g, look, sky }, studioReady: true });
