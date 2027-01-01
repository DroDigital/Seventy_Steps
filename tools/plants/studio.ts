/**
 * A planted realm with no game about it (2027-01-01; docs/FLORA.md, "Planting a realm"): its land, its trees, stones and houses and all that is planted on it, in the game's own light, mist and moon-shadows,
 * from any place and at any hour, in a row of frames if it is to be seen moving; or its plants alone, each of its drawings side by side. Development only: driven by tools/plant_studio.mjs.
 */
import * as THREE from 'three';
import { drain } from '../../src/core/slicer';
import { PLANTINGS } from '../../src/data/plantings';
import { CLOCK, LANTERN, RENDER, WORLD } from '../../src/data/tuning';
import { asset } from '../../src/render/assets';
import { createSkyPass } from '../../src/render/atm/sky';
import { createNearField } from '../../src/render/displaceField';
import { buildFigure } from '../../src/render/figures';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { lightNight } from '../../src/render/lantern';
import { createMoonShadow } from '../../src/render/moonShadow';
import { createNightFx } from '../../src/render/nightFx';
import { createPipeline } from '../../src/render/pipeline';
import { FAMILIES } from '../../src/render/planting/family';
import { geometryOf } from '../../src/render/planting/field';
import { BANDS, plantMaterial, plantUniforms } from '../../src/render/planting/material';
import { sheetCome } from '../../src/render/planting/sheets';
import { makeForms, Plot, UNITS } from '../../src/render/planting/stamp';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook, night } from '../../src/render/realmLook';
import { reliefFinish, setRelief } from '../../src/render/reliefAtlas';
import { createSky } from '../../src/render/sky';
import { snowAbout, snowSend, snowTick } from '../../src/render/snow';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { createWorldScene } from '../../src/render/worldScene';
import { turnWind } from '../../src/render/windField';
import { teleport } from '../../src/systems/checkpoints';
import { darkOf, NIGHT } from '../../src/systems/clock';
import { createWorldGame } from '../../src/systems/game';
import type { Level } from '../../src/world/planting';
import { strandAt, surface } from '../../src/world/terrain';
import { regionAt } from '../../src/world/worldMap';
import { SCAN_KINDS } from '../../src/data/groundScans';
import { readScan } from '../../src/render/groundScans';

await Promise.all((['flora', 'people', 'models'] as const).map((a) => asset(a).catch((e: unknown) => console.warn(String(e)))));
await Promise.all(SCAN_KINDS.map((kind) => readScan(kind, '/').catch((e: unknown) => console.warn(String(e)))));

// (`?unplanted`: the land as it is strewn where no realm is planted, as all were before: for the picture beside)
if (new URLSearchParams(location.search).has('unplanted')) for (const id of Object.keys(PLANTINGS)) delete (PLANTINGS as Record<string, unknown>)[id];

const g = createWorldGame({ demo: false } as never);
const pipeline = createPipeline(document.body);
pipeline.resize(true);
const scene = new THREE.Scene();
const look = createRealmLook(pipeline.post);
const sky = createSky(look);
scene.add(sky.mesh);
const pass = createSkyPass({ g, parts: { sky: sky.mesh, post: pipeline.post }, scene, audio: {} } as never);
const nightFx = createNightFx(g, sky.mesh, pipeline.post);
const mist = createVolumetricFog(pipeline.post);
const camera = new THREE.PerspectiveCamera(RENDER.fovDeg, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
lightNight();
setRelief(true);
const near = createNearField(scene, { threaded: false, rows: () => 360 });
pipeline.nearField(near);
const world = createWorldScene(undefined, scene);
const man = buildFigure('player').root; // (he stands as he was built: for his height, and for what he hides)
scene.add(man);
const state: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };
let clock = 0;

export interface PlantShot {
  /** Where the investigator stands, who carries the light, and the way he looks (degrees). */
  at: readonly [x: number, z: number, yaw: number];
  /** The lens: metres behind him, over the ground, and degrees down. */
  back: number; up: number; down: number; fov: number;
  phase: number; wet: number; lantern: number; wind: number; scale: number;
  /** Added to the sky's light: to see form by, never how it looks. */
  bright: number;
  /** A fight where he stands, so many seconds on (none: below 0). */
  fight: number;
  frames: number; gap: number;
  /** Chunks about him that are made. */
  near: number;
}

const D = Math.PI / 180;
interface Seen { eye: THREE.Vector3; to: THREE.Vector3; foot: THREE.Vector3; region: string; yaw: number }

function light(s: PlantShot, v: Seen, steps: number, from: THREE.Scene): void {
  for (let k = 0; k < steps; k++) {
    clock += 1 / 60;
    NIGHT.hurried = ((((s.phase - CLOCK.start) * CLOCK.night - clock) % CLOCK.night) + CLOCK.night) % CLOCK.night;
    look.update(clock, v.region, false, camera.position, true, darkOf(s.phase));
    sky.update(camera, clock, v.region, false);
    mist.snap();
    mist.update(camera, clock, { region: v.region, enclosed: false, ground: v.foot.y, at: v.foot, descent: null, stress: 0, setting: 1, wood: 0, court: null, dark: look.dark } as never);
    worldUniforms.uLanternPos.value.set(v.foot.x + Math.cos(v.yaw) * LANTERN.side, v.foot.y + LANTERN.height, v.foot.z - Math.sin(v.yaw) * LANTERN.side);
    const fx = computeFx(state);
    look.apply(fx, state);
    worldUniforms.uLightColor.value.copy(night.moon);
    worldUniforms.uAmbient.value.copy(night.ambient).addScalar(s.bright);
    worldUniforms.uLanternColor.value.set(...LANTERN.color).multiplyScalar(LANTERN.intensity * s.lantern);
    worldUniforms.uWet.value = s.wet;
    worldUniforms.uWind.value = s.wind;
    turnWind(v.region, 10, worldUniforms.uWindDir.value);
    worldUniforms.uBodies.value[0]!.set(v.foot.x, v.foot.y, v.foot.z, 0.32);
    nightFx.update(clock);
    (sky.mesh.userData.atm as { force: Record<string, unknown> }).force = { snap: true, phase: s.phase, veil: 0 };
    pass.update(camera, clock, false, 1);
    updateWorldUniforms(fx, clock, camera.position, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
    updatePostUniforms(pipeline.post, fx, clock, pipeline.size);
    near.tick(camera.position, camera, performance.now() / 1000);
    world.stands.update(camera.position, camera);
    pipeline.render(from, camera, v.foot, true);
  }
}

const picture = (): { png: string; mean: number } => {
  const shot = pipeline.shot();
  const { data } = shot.getContext('2d')!.getImageData(0, 0, shot.width, shot.height);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
  return { png: shot.toDataURL('image/png'), mean: sum / (data.length / 4) / 255 };
};

async function shoot(s: PlantShot): Promise<{ shots: { png: string; mean: number }[]; info: unknown }> {
  pipeline.resize(true, s.scale);
  [WORLD.load, WORLD.keep] = [s.near, s.near + 1];
  const [x, z, turn] = s.at;
  const yaw = turn * D;
  const region = regionAt(x, z)?.id ?? 'dreamlands';
  while (!sheetCome(region) && FAMILIES[region]) await new Promise((r) => setTimeout(r, 100));
  do {
    world.update(x, z, 60);
    await new Promise((r) => setTimeout(r, 0));
  } while (world.pending);
  world.scene.updateMatrixWorld(true);
  reliefFinish();
  const ground = (px: number, pz: number): number => strandAt(px, pz)?.y ?? surface(px, pz);
  const v: Seen = { eye: new THREE.Vector3(), to: new THREE.Vector3(), foot: new THREE.Vector3(x, ground(x, z), z), region, yaw };
  camera.position.set(x - Math.sin(yaw) * s.back, 0, z - Math.cos(yaw) * s.back);
  camera.position.y = Math.max(v.foot.y + s.up, ground(camera.position.x, camera.position.z) + 0.4);
  camera.fov = s.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(camera.position.x + Math.sin(yaw), camera.position.y - Math.tan(s.down * D), camera.position.z + Math.cos(yaw));
  camera.updateMatrixWorld();
  man.visible = s.back > 1;
  man.position.set(x, v.foot.y, z);
  man.rotation.y = yaw;
  man.updateMatrixWorld(true);
  teleport(g, { x, z, yaw });
  g.overworld!.region = region;
  clock += 5;
  snowAbout(x, z, region === 'mountains' || region === 'cloud_summit', 0, 1);
  snowTick(Infinity);
  snowSend(pipeline.renderer);
  await near.finish(camera.position, camera, performance.now() / 1000);
  const shots: { png: string; mean: number }[] = [];
  const lens = s.back < 12 ? [x, z, camera.position.x, camera.position.z] as const : [x, z, x, z] as const;
  for (let f = 0; f < s.frames; f++) {
    if (f) clock += s.gap / 1000;
    plantUniforms.uPlantLens.value.set(...lens);
    const t = s.fight < 0 ? -1 : s.fight + (f * s.gap) / 1000;
    plantUniforms.uPlantClear.value[0]!.set(x, z, t < 0 ? 0 : Math.min(9, 0.5 + 15 * t), 0.17 + 2 * Math.exp(-4.5 * Math.max(0, t)));
    light(s, v, f ? 1 : 3, scene);
    shots.push(picture());
  }
  const r = pipeline.renderer.info.render;
  return { shots, info: { calls: r.calls, triangles: r.triangles, plants: world.plants.info() } };
}

/** The plants of a realm by themselves, on bare ground: each of `forms` in its three drawings and its variants, `tall` metres high. */
async function row(s: { region: string; forms: readonly string[]; tall: number; levels: readonly Level[]; phase: number; bright: number; up: number; down: number; away: number; fov: number; scale: number; many: number; gap: number; lantern: number; round: number }): Promise<{ png: string; mean: number; told: string }> {
  pipeline.resize(true, s.scale);
  const family = FAMILIES[s.region]!;
  while (!sheetCome(s.region)) await new Promise((r) => setTimeout(r, 50));
  drain(makeForms(family));
  const bench = new THREE.Scene();
  const [x, z] = [288, 3764]; // (the sky and the light are a place's)
  const y = 60;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a2226 }));
  ground.position.set(x, y, z);
  bench.add(ground, sky.mesh);
  const told: string[] = [];
  const all = s.forms.flatMap((form) => s.levels.flatMap((level) => Array.from({ length: Math.min(s.many, family.forms[form]!.variants[level]) }, (_, n) => ({ form, level, n }))));
  const row: { mesh: THREE.Mesh; half: number }[] = [];
  for (const { form, level, n } of all) {
    const plot = new Plot();
    const at = { x, z };
    plot.begin(family, level, at.x, y, at.z);
    const own = (n + 0.5) / family.forms[form]!.variants[level];
    let seed = 0.001;
    while (Math.abs(((seed * 13.37) % 1) - own) > 0.01) seed += 0.001;
    plot.set({ form, x: at.x, y, z: at.z, tall: s.tall, yaw: 0.4 + s.round * D, lean: 0.9 + s.round * D, gx: 0, gz: 0, seed, tone: 0.5 });
    const cut = plot.cut()!;
    const mesh = new THREE.Mesh(geometryOf(cut, 4), plantMaterial(s.region, 3));
    mesh.scale.setScalar(1 / UNITS);
    mesh.frustumCulled = false;
    bench.add(mesh);
    let half = 0;
    for (let i = 0; i < cut.count; i++) half = Math.max(half, Math.abs(cut.place[i * 4]!) / UNITS, Math.abs(cut.place[i * 4 + 2]!) / UNITS);
    row.push({ mesh, half });
    told.push(`${form} ${level}.${n}: ${cut.count} points, ${cut.index.length / 3} faces`);
  }
  // Side by side with a hand between them, and the lens as far off as sees them all.
  const wide = row.reduce((sum, r) => sum + 2 * r.half + s.gap, -s.gap);
  let side = x + wide / 2;
  for (const { mesh, half } of row) {
    mesh.position.set(side - half, y, z);
    side -= 2 * half + s.gap;
  }
  const away = s.away || Math.max(wide / 2 / Math.tan((s.fov / 2) * D) / (16 / 9), s.tall * 1.2) * 1.06 + Math.max(...row.map((r) => r.half));
  plantUniforms.uPlantFocus.value.set(x, z, 1);
  plantUniforms.uPlantLens.value.set(0, 0, 0, 0);
  for (const c of plantUniforms.uPlantClear.value) c.z = 0;
  void BANDS;
  const mid = s.up || s.tall * 0.45; // (what the lens looks at, and from how far above it)
  camera.position.set(x, y + mid + Math.tan(s.down * D) * away, z - away);
  camera.fov = s.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(x, y + mid, z);
  camera.updateMatrixWorld();
  bench.updateMatrixWorld(true);
  const shot: PlantShot = { at: [x, z, 0], back: 0, up: 0, down: 0, fov: s.fov, phase: s.phase, wet: 0, lantern: s.lantern, wind: 1, scale: s.scale, bright: s.bright, fight: -1, frames: 1, gap: 0, near: 1 };
  light(shot, { eye: camera.position, to: camera.position, foot: new THREE.Vector3(x, y, z - 2.2), region: s.region, yaw: 0 }, 3, bench);
  const p = picture();
  scene.add(sky.mesh);
  return { ...p, told: told.join('\n') };
}

Object.assign(window, { plants: { shoot, row, world, camera, pipeline, worldUniforms, plantUniforms }, plantsReady: true });
