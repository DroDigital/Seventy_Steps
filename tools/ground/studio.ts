/**
 * The open land's ground alone (2026-12-31; docs/GROUNDS.md): the game's own terrain about a place, with its roads, borders and strand, its own near field, lantern, moon, mist and
 * sky, and nothing that stands or grows on it. A picture takes a second or two where the game takes a minute. Development only: driven by tools/ground_studio.mjs.
 */
import * as THREE from 'three';
import { drain } from '../../src/core/slicer';
import { REGIONS } from '../../src/data/regions';
import { standDef, type StandId } from '../../src/data/stands';
import { CLOCK, LANTERN, RENDER, WORLD } from '../../src/data/tuning';
import { createSkyPass } from '../../src/render/atm/sky';
import { createNearField } from '../../src/render/displaceField';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { lightNight } from '../../src/render/lantern';
import { createNightFx } from '../../src/render/nightFx';
import { createPipeline } from '../../src/render/pipeline';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook, night } from '../../src/render/realmLook';
import { reliefFinish, setRelief } from '../../src/render/reliefAtlas';
import { createStands, type Stood } from '../../src/render/planting/stands';
import { createSky } from '../../src/render/sky';
import { snowAbout, snowSend, snowTick } from '../../src/render/snow';
import { layTrails } from '../../src/render/snowTrail';
import { terrainJob } from '../../src/render/terrainMesh';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { teleport } from '../../src/systems/checkpoints';
import { darkOf, NIGHT } from '../../src/systems/clock';
import { createWorldGame } from '../../src/systems/game';
import { chunkContent } from '../../src/world/chunks';
import { roadShare } from '../../src/world/regionPlan';
import { loadSculpts } from '../../src/render/wonders/sculpts';
import { strandAt, surface } from '../../src/world/terrain';
import { chunkOf, regionAt, regionRect } from '../../src/world/worldMap';

// (the game as it was has no photographed grounds: tools/ground_studio.mjs --url)
const [reader, names] = await Promise.all([
  ...Object.values(import.meta.glob<{ readScan(kind: string, base: string): Promise<void> }>('../../src/render/groundScans.ts')),
  ...Object.values(import.meta.glob<{ SCAN_KINDS: readonly string[] }>('../../src/data/groundScans.ts')),
].map((load) => load())) as [{ readScan(kind: string, base: string): Promise<void> } | undefined, { SCAN_KINDS: readonly string[] } | undefined];
await Promise.all((names?.SCAN_KINDS ?? []).map((kind) => reader!.readScan(kind, '/').catch((e: unknown) => console.warn(String(e)))));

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
const land = new THREE.Group();
scene.add(land);
const stands = createStands(scene);
const chunks = new Map<string, THREE.Mesh[]>();
const state: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };
let clock = 0;

/** What a place is sought for. */
type Kind = 'open' | 'slope' | 'road' | 'shore' | 'border';
const slopeAt = (x: number, z: number): number => Math.hypot(surface(x + 1, z) - surface(x - 1, z), surface(x, z + 1) - surface(x, z - 1)) / 2;
const roadAt = (x: number, z: number): number => roadShare(chunkContent(chunkOf(x), chunkOf(z)).roads, x, z);

/** A place of the kind in a realm, the `nth` found, always the same one; and the way to look from it. */
function find(region: string, kind: Kind, nth: number): { x: number; z: number; yaw: number } {
  const def = REGIONS.find((r) => r.id === region)!;
  const r = regionRect(def);
  let seed = 7;
  const rnd = (): number => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  let left = nth;
  for (let k = 0; k < 60_000; k++) {
    const out = kind === 'shore' ? 40 : -24;
    const [x, z] = [r.x0 - out + rnd() * (r.x1 - r.x0 + 2 * out), r.z0 - out + rnd() * (r.z1 - r.z0 + 2 * out)];
    const [turn, y] = [rnd() * Math.PI * 2, surface(x, z)];
    if (kind === 'shore') {
      const st = strandAt(x, z);
      if (!st || st.beach < 0.9 || st.face || st.foot || st.y < WORLD.seaLevel + 0.35 || st.y > WORLD.seaLevel + 1.6) continue;
      const down = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ a: (i * Math.PI) / 4, h: strandAt(x + Math.sin((i * Math.PI) / 4) * 5, z + Math.cos((i * Math.PI) / 4) * 5)?.y ?? 99 })).sort((a, b) => a.h - b.h)[0]!;
      if (left-- <= 0) return { x, z, yaw: down.a + 0.9 };
      continue;
    }
    if (regionAt(x, z)?.id !== region || y < WORLD.seaLevel + 0.8) continue;
    const [slope, road] = [slopeAt(x, z), roadAt(x, z)];
    if (kind === 'road' ? road < 0.98 || slope > 0.25 : road > 0) continue;
    if (kind === 'open' && slope > 0.22) continue;
    if (kind === 'slope' && slope < 0.42) continue;
    if (kind === 'open' && [6, 12].some((d) => surface(x + Math.sin(turn) * d, z + Math.cos(turn) * d) > y + 1.2)) continue;
    if (left-- > 0) continue;
    if (kind === 'slope') return { x, z, yaw: Math.atan2(surface(x + 1, z) - surface(x - 1, z), surface(x, z + 1) - surface(x, z - 1)) + 0.5 };
    if (kind === 'road') { // along it
      const along = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).map((a) => ({ a, s: roadAt(x + Math.sin(a) * 9, z + Math.cos(a) * 9) + roadAt(x + Math.sin(a) * 5, z + Math.cos(a) * 5) })).sort((a, b) => b.s - a.s)[0]!;
      return { x, z, yaw: along.a };
    }
    return { x, z, yaw: turn };
  }
  throw new Error(`${region}: no ${kind}`);
}

function lay(x: number, z: number, reach: number): void {
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  const want = new Set<string>();
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
    const key = `${cx + i},${cz + j}`;
    want.add(key);
    if (chunks.has(key)) continue;
    const made: THREE.Mesh[] = [];
    drain(terrainJob(cx + i, cz + j, (mesh) => mesh && made.push(mesh)));
    chunks.set(key, made);
  }
  for (const [key, made] of chunks) for (const m of made) want.has(key) ? land.add(m) : land.remove(m);
  land.updateMatrixWorld(true);
  reliefFinish();
}

export interface GroundShot {
  region: string;
  kind: Kind; nth: number;
  at?: readonly [number, number, number];
  /** Metres over the ground, degrees down, of the lens and round from the place's own way. */
  up: number; down: number; fov: number; round: number;
  phase: number;
  wet: number;
  /** Seconds past the studio's own moment, for a row of frames; left out, each picture is five seconds after the last. */
  time?: number;
  lantern: number;
  /** Metres the investigator, who carries the light, stands before the eye. */
  out: number;
  scale: number;
  reach: number;
  /** Added to the sky's light: to see form by, never how it looks. */
  bright: number;
  /** What was sculpted for the plantings (data/stands.ts), so many in a row, as far before the eye as it says. */
  stand?: { id: string; many: number; away: number };
}

async function shoot(s: GroundShot): Promise<{ png: string; mean: number; at: string }> {
  pipeline.resize(true, s.scale);
  const p = s.at ? { x: s.at[0], z: s.at[1], yaw: s.at[2] } : find(s.region, s.kind, s.nth);
  lay(p.x, p.z, s.reach);
  const D = Math.PI / 180;
  const yaw = p.yaw + s.round * D;
  const y = strandAt(p.x, p.z)?.y ?? surface(p.x, p.z);
  camera.position.set(p.x, y + s.up, p.z);
  camera.fov = s.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(p.x + Math.sin(yaw), y + s.up - Math.tan(s.down * D), p.z + Math.cos(yaw));
  camera.updateMatrixWorld();
  if (s.stand) {
    const { id, many, away } = s.stand, tall = standDef(id as StandId).high;
    const row: Stood[] = Array.from({ length: many }, (_, k) => {
      const [across, on] = [(k - (many - 1) / 2) * tall * 1.15, away + (k % 2) * tall * 0.3];
      const [x, z] = [p.x + Math.sin(yaw) * on - Math.cos(yaw) * across, p.z + Math.cos(yaw) * on + Math.sin(yaw) * across];
      return { id: id as StandId, x, y: surface(x, z) - 0.03 * tall, z, tall: tall * (1 - 0.14 * (k % 3)), yaw: yaw + Math.PI + k * 1.7, seed: (k * 0.37) % 1 };
    });
    await loadSculpts([id as StandId]); // (the game reads each as the first of its kind is placed)
    stands.set('studio', row);
    const mid = row[many >> 1]!;
    camera.lookAt(mid.x, mid.y + tall * 0.42, mid.z);
    camera.updateMatrixWorld();
  } else stands.set('studio', []);
  const me = { x: p.x + Math.sin(yaw) * s.out, z: p.z + Math.cos(yaw) * s.out };
  const foot = new THREE.Vector3(me.x, surface(me.x, me.z), me.z);
  teleport(g, { ...me, yaw });
  g.overworld!.region = s.region;
  clock = s.time === undefined ? clock + 5 : 600 + s.time;
  NIGHT.hurried = ((((s.phase - CLOCK.start) * CLOCK.night - clock) % CLOCK.night) + CLOCK.night) % CLOCK.night;
  layTrails(p.x, p.z, 60, Infinity);
  for (let k = 0; k < 24; k++) snowAbout(p.x, p.z, s.region === 'mountains' || s.region === 'cloud_summit', 0, 1);
  snowTick(Infinity);
  snowSend(pipeline.renderer);
  await near.finish(camera.position, camera, performance.now() / 1000);
  for (let k = 0; k < 3; k++) {
    clock += 1 / 60;
    look.update(clock, s.region, false, camera.position, true, darkOf(s.phase));
    sky.update(camera, clock, s.region, false);
    mist.snap();
    mist.update(camera, clock, { region: s.region, enclosed: false, ground: foot.y, at: foot, descent: null, stress: 0, setting: 1, wood: 0, court: null, dark: look.dark } as never);
    worldUniforms.uLanternPos.value.set(foot.x + Math.cos(yaw) * LANTERN.side, foot.y + LANTERN.height, foot.z - Math.sin(yaw) * LANTERN.side);
    const fx = computeFx(state);
    look.apply(fx, state);
    worldUniforms.uLightColor.value.copy(night.moon);
    worldUniforms.uAmbient.value.copy(night.ambient).addScalar(s.bright);
    worldUniforms.uLanternColor.value.set(...LANTERN.color).multiplyScalar(LANTERN.intensity * s.lantern);
    worldUniforms.uWet.value = s.wet;
    nightFx.update(clock);
    (sky.mesh.userData.atm as { force: Record<string, unknown> }).force = { snap: true, phase: s.phase, veil: 0 };
    pass.update(camera, clock, false, 1);
    updateWorldUniforms(fx, clock, camera.position, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
    updatePostUniforms(pipeline.post, fx, clock, pipeline.size);
    near.tick(camera.position, camera, performance.now() / 1000);
    stands.update(camera.position, camera);
    pipeline.render(scene, camera, foot, 1);
  }
  const shot = pipeline.shot();
  const { data } = shot.getContext('2d')!.getImageData(0, 0, shot.width, shot.height);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
  return { png: shot.toDataURL('image/png'), mean: sum / (data.length / 4) / 255, at: `${p.x.toFixed(0)},${p.z.toFixed(0)}` };
}

Object.assign(window, { ground: { shoot, find, land, scene, camera, pipeline, worldUniforms }, groundReady: true });
