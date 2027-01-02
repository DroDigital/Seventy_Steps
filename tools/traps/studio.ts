/**
 * The dungeons' traps alone (2026-12-31): one dungeon at a time, built as the game builds it, under its own light, with the investigator and his lantern in it, its traps
 * played by the game's own steps (systems/dungeonTraps.ts) and drawn by its own pipeline; none of the land, the foes or the HUD. A trap stands in seconds where the
 * game takes minutes, so a model or an effect is worked on here and looked at last in the game (tools/trap_shots.mjs). Development only. Driven by tools/trap_studio.mjs.
 */
import * as THREE from 'three';
import { emptyInput } from '../../src/core/input';
import { CLOCK, RENDER, TRAP } from '../../src/data/tuning';
import { createActorViews } from '../../src/render/actorViews';
import { everyAsset } from '../../src/render/assets';
import { createDecals } from '../../src/render/decals';
import { createDungeonLantern } from '../../src/render/dungeonLantern';
import { fovOf, placeCamera } from '../../src/render/followCamera';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { createGroundFx } from '../../src/render/groundFx';
import { createIndoors } from '../../src/render/indoors';
import { haloOf, lightNight, placeLantern, throwLight } from '../../src/render/lantern';
import { lanternGain } from '../../src/render/lanternLife';
import { createLooseFires } from '../../src/render/looseFires';
import { makeAhead } from '../../src/render/madeAhead';
import { createNightFx } from '../../src/render/nightFx';
import { createParticles } from '../../src/render/particles';
import { createPipeline } from '../../src/render/pipeline';
import { updatePostUniforms } from '../../src/render/postPass';
import { lightReality } from '../../src/render/realityFx';
import { createRealmLook } from '../../src/render/realmLook';
import { reliefFinish } from '../../src/render/reliefAtlas';
import { dungeonJob } from '../../src/render/siteMeshes';
import { createSky } from '../../src/render/sky';
import { createTrapViews } from '../../src/render/trapViews';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { createWayFx } from '../../src/render/wayFx';
import { createWorldLights } from '../../src/render/worldLights';
import { updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { teleport } from '../../src/systems/checkpoints';
import { darkOf } from '../../src/systems/clock';
import { trapRun, type LiveTrap } from '../../src/systems/dungeonTraps';
import { createWorldGame, stepGame } from '../../src/systems/game';
import { raycast } from '../../src/world/colliders';
import { adapted, darkShare, gloomAt } from '../../src/world/gloom';
import { worldLayout } from '../../src/world/placements';
import { roofedAt } from '../../src/world/terrain';
import { trapPlan, type TrapPiece } from '../../src/world/trapPlan';
import { DIRS } from '../../src/world/worldMap';

const ahead = makeAhead(); // (the surfaces painted off the page's thread, as at the game's own start)
const g = createWorldGame({ demo: false } as never);
await Promise.all([everyAsset(), ahead.surfaces()]);
const pipeline = createPipeline(document.body);
pipeline.resize(true);
const scene = new THREE.Scene();
const lights = createWorldLights(() => g.world);
scene.add(lights.halos, lights.flames);
const particles = createParticles(scene, (x, z) => g.world.ground(x, z));
pipeline.softParticles(particles.mesh);
const actors = createActorViews(scene, g);
const look = createRealmLook(pipeline.post);
const sky = createSky(look);
scene.add(sky.mesh);
const mist = createVolumetricFog(pipeline.post);
const ground = createGroundFx();
const decals = createDecals(scene);
const wayFx = createWayFx(g, particles, ground);
const night = createNightFx(g, sky.mesh, pipeline.post);
const looseFires = createLooseFires(scene);
let jolts = 0; // the strongest the camera was shaken by, since it was last asked
type Make = (...a: unknown[]) => ReturnType<typeof createTrapViews>;
const make = (create: unknown): ReturnType<Make> => (create as Make)(scene, g, particles, { ground, felt: (_: unknown, s: number) => void (jolts = Math.max(jolts, s)) });
let traps = make(createTrapViews);
import.meta.hot?.accept('../../src/render/trapViews', (m) => { // (a model worked on stands anew with none of the rest made again)
  traps.update(camera.position, clock, true);
  if (m) traps = make(m.createTrapViews);
});
const indoors = createIndoors();
const lanternLight = createDungeonLantern();
const camera = new THREE.PerspectiveCamera(62, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
lightNight();
const c = g.ecs.c;
const state: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };
let clock = 10;
let stood: { id: string; meshes: THREE.Mesh[] } | null = null;
let chosen: { p: TrapPiece; way: number[]; far: number; floor: number } | null = null;

function stand(id: string): void {
  if (stood?.id === id) return;
  if (stood) {
    for (const m of stood.meshes) (scene.remove(m), m.geometry.dispose());
    lights.remove(-1);
  }
  const d = worldLayout().dungeons.find((x) => x.layout.def.id === id)!;
  const now = { id, meshes: [] as THREE.Mesh[] };
  for (const _ of dungeonJob(d, (meshes, spots) => {
    now.meshes = meshes;
    lights.add(-1, spots);
  }));
  scene.add(...now.meshes);
  stood = now;
}

export interface Found { dungeon: string; room: string; kind: string; indices: number[] }
function pieces(want: string): Found[] {
  const [place, kind] = want.split(':') as [string, string?];
  const [dungeon, room] = place.split('/');
  return worldLayout().dungeons.filter((d) => dungeon === 'all' || d.layout.def.id === dungeon).flatMap((d) => {
    const plan = trapPlan(d);
    if (!plan) return [];
    const first = new Set<number>(); // (`all`, or no room named: each mechanism once)
    return plan.rooms.flatMap(({ room: r, trap }) => {
      const name = d.layout.rooms[r]!.def.id;
      if (room ? name !== room : first.has(trap)) return [];
      const list = plan.pieces.map((p, i) => ({ p, i })).filter(({ p }) => p.room === r && p.trap === trap && (!kind || p.kind === kind));
      if (list.length) first.add(trap);
      return list.length ? [{ dungeon: d.layout.def.id, room: name, kind: list[0]!.p.kind, indices: list.map((x) => x.i) }] : [];
    });
  });
}

const live = (): LiveTrap => trapRun(g)!.live.find((l) => l.p === chosen!.p)!;
const alone = (): void => { for (const [id] of [...c.combatant]) if (id !== g.player.id) g.ecs.despawn(id); };
function hush(): void { // the other traps asleep, the foes away
  alone();
  g.player.peace = null;
  for (const l of trapRun(g)?.live ?? []) if (l.p !== chosen!.p && l.p.kind !== 'blades') Object.assign(l, { state: 'rest', left: 1e7 });
}

function choose(f: Found, index: number): void {
  stand(f.dungeon);
  const d = worldLayout().dungeons.find((x) => x.layout.def.id === f.dungeon)!;
  const p = trapPlan(d)!.pieces[index]!;
  const r = d.layout.rooms[p.room]!;
  const a = DIRS[r.axis];
  const eye = { x: p.at.x, y: r.level + 1.6, z: p.at.z };
  const ways = [[a.x, a.z], [-a.x, -a.z], [a.z, -a.x], [-a.z, a.x]];
  const clear = ([x, z]: number[]): number => 7 * raycast(g.world, eye, { x: eye.x + x! * 7, y: eye.y, z: eye.z + z! * 7 }, (k) => !k.fall);
  const way = ways.map((w, i) => ({ w, far: clear(w) - i * 0.01 })).sort((m, n) => n.far - m.far)[0]!;
  chosen = { p, way: way.w, far: way.far, floor: r.level };
  const [wx, wz] = way.w as [number, number];
  const back = p.kind === 'tide' ? 0.5 : Math.min(2.5, way.far - 0.8);
  teleport(g, { x: p.at.x + wx * back - wz * 0.95, z: p.at.z + wz * back + wx * 0.95, yaw: Math.atan2(-wx, -wz) });
  g.camera.yaw = g.camera.prevYaw = Math.atan2(-wx, -wz);
  c.health.get(g.player.id)!.immortal = true;
  for (let k = 0; k < 4; k++) (alone(), stepGame(g, emptyInput()));
  hush();
  if (chosen.p.kind !== 'blades') Object.assign(live(), { state: 'idle', left: 1e7, t: 0, darts: [] });
  step(20);
}

/** The game's steps, and what is drawn of them, so many: only the last is in the picture. */
function step(n: number): void {
  for (let k = 0; k < n; k++) {
    hush();
    stepGame(g, emptyInput());
    clock += 1 / 60;
    traps.update(camera.position, clock, false);
    wayFx.update(clock, camera.position);
    particles.update(clock, camera);
  }
}

function begin(): void {
  const l = live();
  const p = l.p;
  if (p.kind === 'spikes' || p.kind === 'darts' || p.kind === 'boulder') {
    const n = TRAP[p.kind].warn;
    Object.assign(l, { state: 'warn', left: n, t: 0 });
    g.events.emit('TrapWarned', { kind: p.kind, at: { ...(p.from ?? p.at) }, look: p.look, frames: n, ...(p.to && { to: { ...p.to } }) } as never);
  } else if (p.kind !== 'blades') Object.assign(l, { state: 'rest', left: 1, t: 0 });
}

function eyeAt(view: string): void {
  const { p, way, far, floor } = chosen!;
  const [wx, wz] = way as [number, number];
  const wall = p.from && (p.kind === 'darts' || p.kind === 'flames') ? p.from : null;
  const tall = ({ crusher: 1.8, blades: 1.9, watcher: 2.6, tide: 0.9, flames: 0.7, boulder: 0.5 } as Record<string, number>)[p.kind] ?? 0.25;
  const put = (pos: number[], at: number[], fov: number): void => {
    camera.position.set(pos[0]!, pos[1]!, pos[2]!);
    camera.up.set(0, 1, 0);
    camera.lookAt(at[0]!, at[1]!, at[2]!);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };
  const set = (back: number, up: number, aim: number, side = 0, fov = 58): void => put([p.at.x + wx * back - wz * side, floor + up, p.at.z + wz * back + wx * side], [p.at.x, floor + aim, p.at.z], fov);
  const own = /^c:/.test(view) ? view.slice(2).split(':').map(Number) : null; // c:back:up:side:aim:fov
  if (own) set(own[0]!, own[1]!, own[3] ?? tall, own[2] ?? 0, own[4] ?? 55);
  else if (view === 'game') {
    placeCamera(camera, g, 1);
    camera.fov = fovOf(g, 1);
    camera.updateProjectionMatrix();
  } else if (view === 'play') set(Math.min(5.6, far - 0.3), 2.3, tall, 0.35);
  else if (view === 'top') set(0.35, 2.7, 0, 0, 50);
  else if (view === 'mouth' && wall) {
    const [dx, dz] = [p.to!.x - wall.x, p.to!.z - wall.z];
    const n = Math.hypot(dx, dz);
    put([wall.x + (dx / n) * 1.7 + wx * 0.9, wall.y + 0.35, wall.z + (dz / n) * 1.7 + wz * 0.9], [wall.x, wall.y, wall.z], 46);
  } else if (view === 'mouth') {
    const y = p.kind === 'crusher' || p.kind === 'blades' ? 3.4 : p.kind === 'watcher' ? p.at.y - floor : p.kind === 'boulder' ? 0.8 : 0.4;
    if (p.kind === 'boulder') put([p.from!.x + (p.to!.x - p.from!.x) * 0.35, floor + 1.7, p.from!.z + (p.to!.z - p.from!.z) * 0.35], [p.from!.x, floor + 0.8, p.from!.z], 58);
    else set(Math.min(3.2, far - 0.3), Math.max(1.2, y - 1.2), y, 0.5, 52);
  } else set(Math.min(2.6, far - 0.3), 1.5, tall * 0.6, 0.6, 55);
}

function draw(bright: number): string {
  camera.updateMatrixWorld();
  const time = clock;
  const at = c.transform.get(g.player.id)!.pos;
  const region = g.overworld?.region ?? null;
  const enclosed = roofedAt(camera.position.x, camera.position.z);
  const under = indoors(time, enclosed);
  const lantern = lanternGain(g, 1);
  const gloom = enclosed ? gloomAt(camera.position.x, camera.position.z) : 0;
  look.update(time, region, enclosed, camera.position, true, adapted(enclosed ? darkOf(CLOCK.start) * darkShare(gloom) : darkOf(0.42), lantern), null, null);
  sky.update(camera, time, region, enclosed, !enclosed);
  mist.snap();
  mist.update(camera, time, { region, enclosed, hall: null, ground: at.y, at, descent: null, stress: 0, setting: 1, wood: 0, court: null, dark: look.dark, night: 0 } as never);
  actors.update(1, time, enclosed);
  const lamp = actors.lamp;
  if (lamp) throwLight(lamp, true);
  else placeLantern(g, 1);
  worldUniforms.uFlamePos.value = actors.flame ?? worldUniforms.uLanternPos.value;
  lights.update(camera.position, time, actors.flame, { x: at.x, y: at.y + 1.25, z: at.z }, actors.flameCover(camera.position), enclosed, lamp ? haloOf(lamp) : undefined);
  pipeline.lamps.enabled = true;
  pipeline.lamps.update(lights.casters, 1 / 60);
  decals.begin();
  ground.draw(decals, time);
  decals.end();
  const fx = computeFx(state);
  look.apply(fx, state);
  lightReality(g.reality); // (the lantern's reach and the night as they are of themselves: what follows scales them)
  lanternLight(time, at, false);
  night.update(time, enclosed, gloom, 'land');
  if (bright) worldUniforms.uAmbient.value.addScalar(bright);
  looseFires.update(camera.position, time);
  updateWorldUniforms(fx, time, camera.position, new THREE.Vector3(0, -1e4, 0), pipeline.size);
  updatePostUniforms(pipeline.post, fx, time, pipeline.size);
  pipeline.render(scene, camera, at, enclosed ? 0 : 1 - under);
  return pipeline.shot().toDataURL('image/png');
}

export interface Shot { view: string; bright?: number; scale?: number; begin?: boolean; step?: number; bare?: boolean }

/** One picture of the trap chosen, `step` frames on from the last, its warning set off first if `begin`. */
function shoot(s: Shot): { url: string; label: string } {
  pipeline.resize(true, s.scale ?? 1);
  eyeAt(s.view);
  traps.update(camera.position, clock, false);
  if (s.bare) traps.update(camera.position, clock, true); // (no trap drawn: the floor as it is laid)
  if (s.begin) begin();
  if (s.step) step(s.step);
  if (!s.step) for (let k = 0; k < 2; k++) draw(s.bright ?? 0);
  if (reliefFinish()) draw(0);
  const url = draw(s.bright ?? 0);
  const l = live();
  const label = `${l.p.kind} ${l.state} ${l.t}${jolts ? ` jolt ${jolts.toFixed(2)}` : ''}`;
  jolts = 0;
  return { url, label };
}

Object.assign(window, { studio: { pieces, choose, shoot, step, live, pipeline, scene, camera, g, look, particles, done: () => { const l = live(); return l.state === 'rest' && l.t > 20; } }, studioReady: true });
