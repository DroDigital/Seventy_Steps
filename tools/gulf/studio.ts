/**
 * The Stairs of Slumber alone (2027-01-02; docs/SLUMBER.md): their rooms, their lights, their mist and the gulf about them, drawn by the game's own pipeline with nobody on them. A picture takes seconds where the
 * game takes a minute, so the stairs are worked on here and looked at last in the game (tools/room_shots.mjs). Development only: nothing of the game reads it. Driven by tools/gulf_studio.mjs.
 */
import * as THREE from 'three';
import { DUNGEON, RENDER, SANITY, WORLD } from '../../src/data/tuning';
import { asset } from '../../src/render/assets';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { createGulf } from '../../src/render/gulf';
import { lightNight, placeLantern } from '../../src/render/lantern';
import { createDungeonLantern } from '../../src/render/dungeonLantern';
import { createNightFx } from '../../src/render/nightFx';
import { createPipeline } from '../../src/render/pipeline';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook } from '../../src/render/realmLook';
import { createSky } from '../../src/render/sky';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { createWorldLights } from '../../src/render/worldLights';
import { updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { createWorldScene } from '../../src/render/worldScene';
import { createLooseFires } from '../../src/render/looseFires';
import { loadSculpts, GULF_SCULPTS } from '../../src/render/wonders/sculpts';
import { darkOf } from '../../src/systems/clock';
import { teleport } from '../../src/systems/checkpoints';
import { createWorldGame } from '../../src/systems/game';
import { descentAt } from '../../src/world/descent';
import { floorRange, roomPoint } from '../../src/world/dungeonKit';
import { adapted, darkShare, gloomAt } from '../../src/world/gloom';
import { worldLayout } from '../../src/world/placements';
import { roofedAt } from '../../src/world/terrain';
import { lightReality } from '../../src/render/realityFx';
import { readGrounds } from '../ground/flat';

await readGrounds();
Object.assign(WORLD, { load: 1, keep: 2 });
const g = createWorldGame({ demo: false } as never);
const pipeline = createPipeline(document.body);
pipeline.resize(true);
const scene = new THREE.Scene();
const look = createRealmLook(pipeline.post);
const sky = createSky(look);
scene.add(sky.mesh);
const nightFx = createNightFx(g, sky.mesh, pipeline.post);
const mist = createVolumetricFog(pipeline.post);
const dungeonLantern = createDungeonLantern();
const camera = new THREE.PerspectiveCamera(RENDER.fovDeg, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
lightNight();
const lights = createWorldLights(() => g.world);
scene.add(lights.halos, lights.flames);
const fires = createLooseFires(scene);
await Promise.all([asset('flora'), asset('models'), asset('fires'), loadSculpts(GULF_SCULPTS)]);
const world = createWorldScene(lights, scene);
const laughs: string[] = [];
const gulf = createGulf(scene, g, (at, loud) => void laughs.push(`${at.x.toFixed(0)},${at.y.toFixed(0)},${at.z.toFixed(0)} ${loud.toFixed(2)}`));
const layout = worldLayout().dungeons.find((d) => d.layout.def.id === 'slumber')!.layout;
const state: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };
let clock = 40;

export interface StairShot {
  room: string;
  /** The eye and what it looks at, in the room's own frame: u, v, metres over its floor (as tools/room_shots.mjs has them). */
  eye: readonly [u: number, v: number, h: number];
  to: readonly [u: number, v: number, h: number];
  fov?: number;
  scale: number;
  gain?: number;
  /** Seconds that go by first; and how many pictures, so many seconds apart. */
  run: number; frames: number; gap: number;
  /** The winged ones come now. */
  call: boolean;
  /** Nothing but the gulf. */
  bare: boolean;
}

function frame(me: { x: number; y: number; z: number }, dt: number, draw: boolean): void {
  clock += dt;
  camera.updateMatrixWorld();
  const at = camera.position;
  const enclosed = roofedAt(at.x, at.z);
  const gloom = enclosed ? gloomAt(at.x, at.z) : 0;
  worldUniforms.uTime.value = clock;
  lights.update(at, clock, null, { x: me.x, y: me.y + 1.25, z: me.z }, 1, enclosed);
  pipeline.lamps.enabled = true;
  pipeline.lamps.update(lights.casters, dt);
  if (!draw) return void gulf.update(camera, clock);
  look.update(clock, 'slumber_stairs', enclosed, at, true, adapted(darkOf(0.35) * darkShare(gloom), 1), null, null);
  sky.update(camera, clock, 'slumber_stairs', enclosed, false);
  mist.update(camera, clock, { region: 'slumber_stairs', enclosed, hall: null, ground: me.y, at: me, descent: descentAt(me.x, me.y, me.z), stress: 0, setting: 1, wood: 0, court: null, dark: look.dark, night: 0 } as never);
  placeLantern(g, 1);
  const fx = computeFx(state);
  look.apply(fx, state);
  lightReality(g.reality); // (the picture's order, as src/main.ts has it: the night's light, then the life of the world, and the gulf in it)
  nightFx.update(clock, enclosed, gloom, 'land' as never);
  gulf.update(camera, clock);
  dungeonLantern(clock, me as never, false);
  fires.update(at, clock);
  updateWorldUniforms(fx, clock, at, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
  updatePostUniforms(pipeline.post, fx, clock, pipeline.size);
  pipeline.render(scene, camera, me as never, null);
}

async function shoot(s: StairShot): Promise<{ png: string; mean: number; ms: number; draws: number; faces: number }[]> {
  pipeline.resize(true, s.scale);
  const r = layout.rooms.find((q) => q.def.id === s.room)!;
  const floor = floorRange(r)[1];
  const [e, t] = [roomPoint(r, s.eye[0], s.eye[1]), roomPoint(r, s.to[0], s.to[1])];
  const clamp = (v: number): number => Math.max(-r.half + 0.8, Math.min(r.half - 0.8, v));
  const [du, dv] = [s.to[0] - s.eye[0], s.to[1] - s.eye[1]], n = Math.hypot(du, dv) || 1;
  const beside = roomPoint(r, clamp(s.eye[0] + (dv / n) * 1.7 - (du / n) * 0.6), clamp(s.eye[1] - (du / n) * 1.7 - (dv / n) * 0.6));
  teleport(g, { ...beside, yaw: Math.atan2(t.x - beside.x, t.z - beside.z) });
  g.overworld!.region = 'slumber_stairs';
  g.mind.sanity = SANITY.max;
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  camera.position.set(e.x, floor + s.eye[2], e.z);
  camera.fov = s.fov ?? 66;
  camera.updateProjectionMatrix();
  camera.lookAt(t.x, floor + s.to[2], t.z);
  camera.updateMatrixWorld();
  world.ensureNear(me.x, me.z);
  world.update(me.x, me.z, 1e6, camera);
  for (const c of scene.children) if (c !== gulf.group && c.userData.kept === undefined) c.userData.kept = c.visible;
  if (s.bare) for (const c of scene.children) if (c !== gulf.group) c.visible = false;
  mist.snap();
  for (let k = 0; k < 40; k++) frame(me, 0.1, false);
  if (s.call) gulf.call();
  for (let k = 0; k < s.run * 20; k++) frame(me, 0.05, false);
  const out = [];
  for (let f = 0; f < s.frames; f++) {
    if (f) for (let k = 0; k < s.gap * 20; k++) frame(me, 0.05, false);
    frame(me, 1 / 60, true);
    const from = performance.now();
    frame(me, 1 / 60, true);
    const shot = pipeline.shot();
    const ms = performance.now() - from;
    const ctx = shot.getContext('2d')!;
    const img = ctx.getImageData(0, 0, shot.width, shot.height);
    let sum = 0;
    for (let i = 0; i < img.data.length; i += 4) sum += 0.2126 * img.data[i]! + 0.7152 * img.data[i + 1]! + 0.0722 * img.data[i + 2]!;
    if (s.gain && s.gain !== 1) {
      for (let i = 0; i < img.data.length; i++) if (i % 4 !== 3) img.data[i] = Math.min(255, img.data[i]! * s.gain);
      ctx.putImageData(img, 0, 0);
    }
    out.push({ png: shot.toDataURL('image/png'), mean: sum / (img.data.length / 4) / 255, ms, draws: pipeline.renderer.info.render.calls, faces: pipeline.renderer.info.render.triangles });
  }
  if (s.bare) for (const c of scene.children) if (c !== gulf.group) c.visible = (c.userData.kept as boolean | undefined) ?? true;
  return out;
}

/** What stands at a point of the last picture (0..1 from its left and its top): each mesh the line of sight goes through, where, and how large it is. For finding out what a shape in a picture is. */
function pick(x: number, y: number): string[] {
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera);
  ray.far = RENDER.far;
  const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));
  const path = (o: THREE.Object3D | null): string => (o ? `${path(o.parent)}/${o.name || o.type}` : '');
  return ray.intersectObject(scene, true).filter((h) => shown(h.object)).slice(0, 12).map((h) => {
    const geo = (h.object as THREE.Mesh).geometry;
    geo.computeBoundingBox();
    const b = geo.boundingBox!, { point: p } = h;
    return `${h.distance.toFixed(1)} m ${path(h.object)} at ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} box ${b.min.toArray().map((v) => v.toFixed(0)).join(',')}..${b.max.toArray().map((v) => v.toFixed(0)).join(',')}`;
  });
}

Object.assign(window, { studio: { scene, shoot, pick, laughs, gulf, height: DUNGEON.height, halves: Object.fromEntries(layout.rooms.map((r) => [r.def.id, r.half])) }, studioReady: true });
