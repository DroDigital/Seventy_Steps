/**
 * The gates alone (2026-12-24; docs/PORTALS.md): each gate's frame and veil on a flat of its realm's own ground, under its realm's sky, mist, moon and
 * grade, drawn by the game's own pipeline, with none of the land about it. It stands in seconds where the game takes a minute, so a frame or the veil's
 * shader is worked on here and looked at last in the game (tools/gate_shots.mjs). Development only: nothing of the game reads it. Driven by tools/gate_studio.mjs.
 */
import * as THREE from 'three';
import { RENDER } from '../../src/data/tuning';
import { GATE_FRAME, gateModel } from '../../src/data/gateFrames';
import { buildFigure } from '../../src/render/figures';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { groundFace } from '../../src/render/groundFaces';
import { fovOf, placeCamera } from '../../src/render/followCamera';
import { lightNight, placeLantern } from '../../src/render/lantern';
import { createLooseFires } from '../../src/render/looseFires';
import { createParticles } from '../../src/render/particles';
import { createActorViews } from '../../src/render/actorViews';
import { lanternGain } from '../../src/render/lanternLife';
import { loadLanternModel } from '../../src/render/lanternModel';
import { createPipeline } from '../../src/render/pipeline';
import { createPortalViews } from '../../src/render/portalViews';
import { createStepThrough } from '../../src/render/stepThrough';
import { portalWindow } from '../../src/render/portalWindow';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook, night } from '../../src/render/realmLook';
import { reliefFinish } from '../../src/render/reliefAtlas';
import { createSky } from '../../src/render/sky';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { createWorldLights } from '../../src/render/worldLights';
import { createWorldMaterial, updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { darkOf } from '../../src/systems/clock';
import { emptyInput } from '../../src/core/input';
import { gatePlace, teleport } from '../../src/systems/checkpoints';
import { createWorldGame, stepGame } from '../../src/systems/game';
import { enterGate } from '../../src/systems/gateWalk';
import { mountBar, toggleMount } from '../../src/systems/mounts';
import { MOUNT_QUEST } from '../../src/data/mounts';
import { worldLayout } from '../../src/world/placements';
import { realmAt, yawOfDir } from '../../src/world/worldMap';

const g = createWorldGame({ demo: false } as never);
const pipeline = createPipeline(document.body);
pipeline.resize(true);
const scene = new THREE.Scene();
const lights = createWorldLights(() => null);
scene.add(lights.halos, lights.flames);
const particles = createParticles(scene, () => floorY);
pipeline.softParticles(particles.mesh);
await loadLanternModel(); // (what hangs at the walker's hip goes through the pane with them)
const actors = createActorViews(scene, g);
const step = createStepThrough(g, actors.walkers, () => !!g.player.mount.active);
pipeline.stepThrough(step);
const portals = createPortalViews(scene, g, particles, step);
let walks = false; // whether the investigator is in the picture
const look = createRealmLook(pipeline.post);
const sky = createSky(look);
scene.add(sky.mesh);
const mist = createVolumetricFog(pipeline.post);
const looseFires = createLooseFires(scene);
const camera = new THREE.PerspectiveCamera(62, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
lightNight();
let floorY = 0;
let stood: THREE.Object3D[] = [];
let clock = 10;

const gates = worldLayout().gates.map((q) => ({ id: q.id, theme: GATE_FRAME[q.id], region: '', x: q.x, y: q.y, z: q.z, yaw: yawOfDir(q.face) }));

function stand(id: string): (typeof gates)[number] {
  const t = gates.find((q) => q.id === id || q.theme === id)!;
  for (const o of stood) scene.remove(o);
  floorY = t.y;
  const realm = realmAt(t.x, t.z)!;
  const region = (t.region = realm.id);
  const fig = buildFigure(gateModel(t.id));
  fig.root.position.set(t.x, t.y, t.z);
  fig.root.rotation.y = t.yaw;
  const geo = new THREE.PlaneGeometry(160, 160, 40, 40).rotateX(-Math.PI / 2);
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 160 / 4, uv.getY(i) * 160 / 4);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(0).map((_, k) => realm.biome.tint[k % 3]!), 3));
  const ground = new THREE.Mesh(geo, createWorldMaterial({ texture: groundFace(region, realm.biome.texture), vertexColors: true, vary: 0.95 }));
  ground.position.set(t.x, t.y, t.z);
  stood = [fig.root, ground];
  scene.add(...stood);
  teleport(g, { x: t.x, z: t.z, yaw: 0 });
  return t;
}

const state: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };

function frame(dt: number, region: string): void {
  clock += dt;
  camera.updateMatrixWorld();
  look.update(clock, region, false, camera.position, true, darkOf(0.42));
  sky.update(camera, clock, region, false);
  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  for (const o of actors.walkers()) o.visible = walks;
  mist.snap();
  mist.update(camera, clock, { region, enclosed: false, ground: floorY, at, descent: null, stress: 0, setting: 1, wood: 0, court: null, dark: look.dark } as never);
  if (walks) {
    placeLantern(g, 1);
    if (g.player.mount.active && actors.flame) worldUniforms.uLanternPos.value.copy(actors.flame);
    worldUniforms.uFlamePos.value = actors.flame ?? worldUniforms.uLanternPos.value;
    step.update(camera.position, actors.flame, lanternGain(g, 1));
  } else worldUniforms.uLanternPos.value.set(at.x, floorY + 0.9, at.z);
  portals.update(clock, camera.position, false);
  lights.update(camera.position, clock, walks ? actors.flame : null, { x: at.x, y: floorY + 1.25, z: at.z }, walks ? actors.flameCover(camera.position) : 0);
  pipeline.lamps.enabled = true;
  pipeline.lamps.update(lights.casters, dt);
  particles.update(clock, camera);
  const fx = computeFx(state);
  look.apply(fx, state);
  worldUniforms.uLightColor.value.copy(night.moon);
  worldUniforms.uAmbient.value.copy(night.ambient);
  looseFires.update(camera.position, clock);
  updateWorldUniforms(fx, clock, camera.position, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
  updatePostUniforms(pipeline.post, fx, clock, pipeline.size);
  pipeline.render(scene, camera, at, true);
}

export interface Shot { gate: string; view: number[] | null; me?: number[]; flare?: string; walk?: string; frames?: number; dt?: number; gain?: number; warm?: number; scale?: number }

/**
 * The investigator walks up to the gate and in, as in the game, on the game's own steps: `how` is seconds since the step into it (below 0: before it), then, after a colon each, what they ride, `back` for from behind it,
 * and how far across its opening they go.
 */
function walkIn(id: string, how: string): void {
  const [seconds, ...rest] = how.split(':');
  const rides = rest.find((r) => ['grey', 'automobile', 'chariot'].includes(r));
  const [side, across] = [rest.includes('back') ? -1 : 1, Number(rest.find((r) => /^-?[.\d]+$/.test(r)) ?? 0)];
  const gate = gatePlace(id)!;
  const yaw = yawOfDir(gate.face);
  const pace = rides ? 7 : 4.2;
  const far = 0.6 + pace * Math.max(1.2, 0.6 - Number(seconds)); // so much of a run-up that their stride is what it is there
  const [fx, fz] = [Math.sin(yaw) * side, Math.cos(yaw) * side];
  g.player.gatePass = null;
  if (g.player.mount.active) toggleMount(g);
  for (const s of worldLayout().gates) g.overworld!.told.add(`deep:${realmAt(s.x, s.z)?.id}`); // (none of them holds a newcomer at its veil)
  teleport(g, { x: gate.x + fx * far + Math.cos(yaw) * across, z: gate.z + fz * far - Math.sin(yaw) * across, yaw: Math.atan2(-fx, -fz) });
  g.camera.yaw = g.camera.prevYaw = Math.atan2(-fx, -fz);
  for (let k = 0; k < 40; k++) stepGame(g, emptyInput());
  if (rides) {
    Object.assign(g.player.mount, { selected: rides, automobileOwned: true, chariotOwned: true });
    g.overworld!.quests.set(MOUNT_QUEST, 99);
    if (!toggleMount(g)) console.error(`no room for ${rides}: ${mountBar(g)}`);
  }
  let [since, left] = [NaN, 900];
  while (left-- > 0) {
    const input = emptyInput();
    input.moveY = 1;
    const to = (gate.x + Math.cos(yaw) * across - g.ecs.c.transform.get(g.player.id)!.pos.x) * -fx + (gate.z - Math.sin(yaw) * across - g.ecs.c.transform.get(g.player.id)!.pos.z) * -fz; // metres to the pane
    if (Number.isNaN(since) && Number(seconds) < 0 && to <= 0.6 - pace * Number(seconds)) break;
    stepGame(g, input);
    clock += 1 / 60;
    actors.update(1, g.frame / 60, false);
    step.update(camera.position, actors.flame, lanternGain(g, 1));
    portals.update(clock, camera.position, false);
    particles.update(clock, camera);
    if (g.player.gatePass) since = Number.isNaN(since) ? 0 : since + 1 / 60;
    if (since >= Number(seconds) - 1e-6) break;
  }
}

/** One picture: `view` a:c:h:ta:tc:th as tools/gate_shots.mjs has it (none: the game's own camera, behind the investigator); `me`, where the investigator stands (a, c); `warm` how many seconds go by first; `walk`: `walkIn`. */
async function shoot(s: Shot): Promise<string> {
  const t = stand(s.gate);
  walks = !!s.walk;
  if (s.walk) {
    for (let k = 0; k < 40 && !portalWindow(t.id); k++) await new Promise((r) => setTimeout(r, 50));
    camera.position.set(t.x, t.y + 2, t.z);
    walkIn(t.id, s.walk);
    s = { ...s, me: undefined, warm: 0 };
    if (!s.view) {
      placeCamera(camera, g, 1);
      camera.fov = fovOf(g, 1);
      camera.updateProjectionMatrix();
      return picture(s, t);
    }
  }
  s = { ...s, view: s.view ?? [4.6, -0.9, 1.75, 0, 0, 2.15] };
  const [fx, fz] = [Math.sin(t.yaw), Math.cos(t.yaw)];
  const at = (a: number, c: number): [number, number] => [t.x + fx * a + fz * c, t.z + fz * a - fx * c];
  const [a, c, h, ta, tc, th] = s.view as [number, number, number, number, number, number];
  const [ex, ez] = at(a, c);
  const [lx, lz] = at(ta, tc);
  camera.position.set(ex, t.y + h, ez);
  camera.lookAt(lx, t.y + th, lz);
  camera.fov = 62;
  camera.updateProjectionMatrix();
  if (!s.walk) {
    const [mx, mz] = at(...((s.me ?? [a + Math.sign(a || 1) * 1.2, c + 1]) as [number, number]));
    const tr = g.ecs.c.transform.get(g.player.id)!;
    Object.assign(tr.pos, { x: mx, y: t.y, z: mz });
  }
  for (let k = 0; k < 40 && !portalWindow(t.id); k++) await new Promise((r) => setTimeout(r, 50)); // the land beyond, if it has its picture
  return picture(s, t);
}

function picture(s: Shot, t: (typeof gates)[number]): string {
  pipeline.resize(true, s.scale ?? 1.6);
  (window as { __region?: string }).__region = t.region;
  // the mind of it goes by unseen: only the last frame is drawn
  for (let k = 0; k < (s.warm ?? 3) * 20; k++) { clock += 0.05; portals.update(clock, camera.position, false); particles.update(clock, camera); }
  const [flare, into] = (s.flare ?? '').split(':');
  if (flare === 'in') g.events.emit('GateEntering', { gate: t.id, x: 0, z: 0, frames: 72 } as never);
  if (flare === 'out') g.events.emit('Travelled', { via: 'gate', to: t.id, name: t.id } as never);
  if (flare) for (let k = 0; k < Number(into ?? 0.45) * 20; k++) { clock += 0.05; portals.update(clock, camera.position, false); particles.update(clock, camera); }
  frame(0.016, t.region);
  reliefFinish();
  frame(0.016, t.region);
  const shot = pipeline.shot();
  if (s.gain && s.gain !== 1) {
    const ctx = shot.getContext('2d')!;
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 1; k < s.gain; k++) ctx.drawImage(shot, 0, 0);
  }
  return shot.toDataURL('image/png');
}

Object.assign(window, { studio: { shoot, gates, pipeline, scene, camera, g, look }, studioReady: true });
