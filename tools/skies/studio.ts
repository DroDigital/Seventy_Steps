/**
 * The skies alone (2026-12-31; docs/SKIES.md): each realm's sky, its far silhouettes and its mist over a flat of its own ground, drawn by the game's own pipeline with none of the land
 * about it. A picture takes a second where the game takes a minute, so a sky is worked on here and looked at last in the game (tools/sky_shots.mjs).
 * Development only: nothing of the game reads it. Driven by tools/sky_studio.mjs.
 */
import * as THREE from 'three';
import { CLOCK, RENDER, SANITY, WORLD } from '../../src/data/tuning';
import { CITY_MEMORY, DISPERSED } from '../../src/data/wondersFar';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { createSkyPass } from '../../src/render/atm/sky';
import { lightNight } from '../../src/render/lantern';
import { loadLifeModels } from '../../src/render/models/lifeLoad';
import { loadCreatureModels } from '../../src/render/models/modelLoad';
import { createNightFx, moonDir } from '../../src/render/nightFx';
import { createPipeline } from '../../src/render/pipeline';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook, night } from '../../src/render/realmLook';
import { createSky } from '../../src/render/sky';
import { createSkyline } from '../../src/render/skyline';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { darkOf, NIGHT } from '../../src/systems/clock';
import { signPlace, teleport } from '../../src/systems/checkpoints';
import { createWorldGame } from '../../src/systems/game';
import { getRegion } from '../../src/data/regions';
import { CLEAR_PANE } from '../../src/data/skies';
import { STAND_IDS } from '../../src/data/stands';
import { surface } from '../../src/world/terrain';
import { asset } from '../../src/render/assets';
import { createWading } from '../../src/render/wading';
import { createWonders } from '../../src/render/wonders';
import { propJob } from '../../src/render/propMeshes';
import { chunkContent } from '../../src/world/chunks';
import { chunksWithin } from '../../src/render/wonders/beds';
import { createWorldScene, type WorldScene } from '../../src/render/worldScene';
import { loadSculpts } from '../../src/render/wonders/sculpts';
import { landFlat, readGrounds, snowFor } from '../ground/flat';

await readGrounds();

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
const wonders = createWonders(scene, g, { sampleAt: () => true, recipe: () => true, beast: () => undefined }, { plop: () => {}, seethe: () => {} });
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
  /** ...and what stands about it on the land: the trees, the stones, the houses. */
  props?: boolean;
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
  const y = g.world!.ground(p.x, p.z);
  ground = landFlat(realm, { ...p, y }, 260, 40);
  if (s.wonder) lie(ground.geometry, p.x, p.z);
  snowFor(pipeline.renderer, realm, p);
  ground.visible = !s.bare;
  scene.add(ground);
  teleport(g, { ...p, yaw: 0 });
  g.overworld!.region = s.region;
  return new THREE.Vector3(p.x, y, p.z);
}

const things = new THREE.Group();
scene.add(things);
let thingsAt = '';
/** Stands the land's own things about (x, z), as the game does. */
function standThings(s: SkyShot, x: number, z: number): void {
  const key = s.props ? `${s.region},${Math.round(x / 8)},${Math.round(z / 8)}` : '';
  if (key === thingsAt) return;
  thingsAt = key;
  for (const m of things.children as THREE.Mesh[]) m.geometry.dispose();
  things.clear();
  if (!key) return;
  for (const [cx, cz] of chunksWithin(x, z, 46)) {
    const near = chunkContent(cx, cz).props.filter((p) => Math.hypot(p.x - x, p.z - z) < 64);
    const job = propJob(near, getRegion(s.region)!, (meshes) => {
      for (const m of meshes) if (!(m.material as THREE.Material).name.includes('cast')) things.add(m);
    });
    while (!job.next().done);
  }
}
/** What a mind so far gone does to the sky (render/fx.ts). */
const madOf = (mind: number): { strange: number; spin: number } => computeFx({ ...state, sanity: 100 * (1 - mind), cap: 1 });

function frame(s: SkyShot, foot: THREE.Vector3, dt: number): void {
  clock += dt;
  camera.updateMatrixWorld();
  const time = clock;
  look.update(time, s.region, false, camera.position, true, darkOf(s.phase));
  sky.update(camera, time, s.region, false);
  const mad = madOf(s.mind);
  sky.strange(mad.strange, mad.spin);
  g.mind.sanity = s.mind > 0 ? SANITY.bands[1] * (1 - s.mind) : SANITY.max; // (what the wonders go by)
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
  for (const [k, v] of Object.entries(s.set ?? {})) {
    const [name, part] = k.split('.'); // (`uRays.x`: one number of a vector)
    if (!u[name!]) continue;
    if (part) (u[name!]!.value as Record<string, number>)[part] = v;
    else u[name!]!.value = v;
  }
  updateWorldUniforms(fx, time, camera.position, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
  updatePostUniforms(pipeline.post, fx, time, pipeline.size);
  if (s.bare) (pipeline.post.uniforms.uFogAir!.value as THREE.Vector4).x = 0;
  pipeline.render(scene, camera, foot, 1);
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
  if (s.wonder) {
    standThings(s, foot.x, foot.z);
    g.mind.sanity = s.mind > 0 ? SANITY.bands[1] * (1 - s.mind) : SANITY.max;
    for (let k = 0; k < 300; k++) wonders.update(camera, (clock += 1 / 30), false);
  }
  clock += 5;
  if (s.mind > 0) { // (the stars take their time to come up to their pace)
    const mad = madOf(s.mind);
    sky.strange(mad.strange, mad.spin);
    for (let k = 0; k < 60; k++) sky.update(camera, (clock += 0.05), s.region, false);
  }
  for (let k = 0; k < 40; k++) { // (a moon that comes back after a sky without one sinks to its place: nightFx.ts)
    sky.update(camera, (clock += 0.1), s.region, false);
    nightFx.update(clock);
  }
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
export interface WonderShot { name: string; out: number; bear: number; up: number; fov: number; nth: number; run: number; frames: number; gap: number; land: boolean; walk: number; follow?: boolean; rise?: number; behind?: number }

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
  await loadCreatureModels([CITY_MEMORY, DISPERSED].filter((d) => d.region === s.region).map((d) => d.asset)); // (the game has read them at its start)
  await loadLifeModels(); // (and the small lives that some wonders are companies of)
  pipeline.resize(true, s.scale);
  s = { ...s, wonder: true };
  let foot = stand(s);
  camera.position.set(foot.x, foot.y + 2, foot.z);
  camera.updateMatrixWorld();
  g.mind.sanity = s.mind > 0 ? SANITY.bands[1] * (1 - s.mind) : SANITY.max;
  Object.assign(g.overworld!.weather, { kind: s.weather, want: s.weather, amount: s.weather === 'clear' ? 0 : 1 });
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
  if (w.land) raise(me.x, me.z); // (what sits on the leaves is not there before they are)
  for (let k = 0; k < 40 && !wonders.places()[w.name]?.[w.nth]; k++) {
    if (w.land) land!.update(me.x, me.z, 1, camera);
    run(0.5);
  }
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
  const look = { x: it.x - me.x, y: it.y + (w.rise ?? 0) - y, z: it.z - me.z };
  aim = (): void => {
    const at = surface(me.x, me.z) + over;
    const back = w.behind ?? 0;
    const [x, z] = [me.x - Math.sin(way) * back, me.z - Math.cos(way) * back];
    camera.position.set(x, at, z);
    camera.lookAt(me.x + look.x, at + look.y, me.z + look.z);
    camera.updateMatrixWorld();
  };
  aim();
  const follow = (): void => { // the eye stays, and looks after it
    const now = w.follow ? [...(wonders.places()[w.name] ?? [])].sort((p, q) => Math.hypot(p.x - it.x, p.z - it.z) - Math.hypot(q.x - it.x, q.z - it.z))[0] : undefined;
    if (now) Object.assign(it, now);
  };
  if (ground) { // the land under it
    scene.remove(ground);
    const geo = ground.geometry;
    lie(geo, it.x, it.z);
    ground.position.set(it.x, g.world!.ground(it.x, it.z), it.z);
    scene.add(ground);
  }
  wonders.call(w.name); // (one that comes but now and then comes now)
  standThings(s, me.x, me.z);
  if (w.land) { // (and what was sculpted among its plants, each in its file until somebody asks for it)
    raise(me.x, me.z);
    await loadSculpts(STAND_IDS.filter((id) => land!.stands.places(id).length));
  }
  if (ground) ground.visible = !w.land;
  run(w.run);
  pace = w.walk;
  const out: { png: string; mean: number; ms: number }[] = [];
  for (let f = 0; f < w.frames; f++) {
    if (f) run(w.gap);
    follow();
    NIGHT.hurried = ((((s.phase - CLOCK.start) * CLOCK.night - clock) % CLOCK.night) + CLOCK.night) % CLOCK.night;
    aim();
    if (w.land) land!.update(me.x, me.z, 1, camera);
    for (let k = 0; k < (f ? 1 : 3); k++) frame(s, foot, 1 / 60);
    const shot = pipeline.shot();
    const { data } = shot.getContext('2d')!.getImageData(0, 0, shot.width, shot.height);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
    out.push({ png: shot.toDataURL('image/png'), mean: sum / (data.length / 4) / 255, ms: 0 });
  }
  return out;
}

/** The way to where the sky's form stands, and how high, in degrees. */
function place(s: Pick<SkyShot, 'region' | 'at'>): [number, number] {
  const foot = stand({ ...s, bare: false } as SkyShot);
  camera.position.set(foot.x, foot.y + 3.2, foot.z);
  camera.updateMatrixWorld();
  sky.update(camera, clock, s.region, false);
  const forms = sky.mesh.userData.forms as { place: THREE.Vector3; now: { miasma: number } };
  if (forms.now.miasma) return [(CLEAR_PANE.bearing * 180) / Math.PI, (CLEAR_PANE.up * 180) / Math.PI]; // (what its form turns about)
  const at = forms.place;
  return [(Math.atan2(at.x, at.z) * 180) / Math.PI, Math.min(38, (Math.atan2(at.y, Math.hypot(at.x, at.z)) * 180) / Math.PI)];
}

Object.assign(window, { studio: { shoot, shootWonder, wonders, place, moon: (phase: number) => { const m = moonDir(phase); return Math.atan2(m.x, m.z); }, pipeline, scene, camera, g, look, sky }, studioReady: true });
