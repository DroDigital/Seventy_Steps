/**
 * The lantern alone (2026-12-28; docs/LANTERN.md): the investigator with it at his belt, on a flat of a realm's own ground before a wall, under that realm's sky, mist, moon
 * and grade, drawn by the game's own pipeline with none of the land about him. It stands in seconds where the game takes a minute and a half, so its brass, its glass, its
 * flame and its light are worked on here and looked at last in the game (tools/lantern_shots.mjs). Development only: nothing of the game reads it. Driven by
 * tools/lantern_studio.mjs.
 */
import * as THREE from 'three';
import type { LanternOilId } from '../../src/data/lanternOils';
import { RENDER } from '../../src/data/tuning';
import { loadFigureModels } from '../../src/render/figureModels';
import { buildFigure } from '../../src/render/figures';
import { loadFireBook } from '../../src/render/fireBook';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { groundFace } from '../../src/render/groundFaces';
import { lightNight, throwLight } from '../../src/render/lantern';
import { loadLanternModel } from '../../src/render/lanternModel';
import { newSwing, swingLantern } from '../../src/render/lanternSwing';
import { driveLantern, newLanternState } from '../../src/render/lanternView';
import { createLooseFires } from '../../src/render/looseFires';
import { createParticles } from '../../src/render/particles';
import { createPipeline } from '../../src/render/pipeline';
import { createPlayerCloth } from '../../src/render/playerCloth';
import { pose } from '../../src/render/poses';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook, night } from '../../src/render/realmLook';
import { reliefFinish } from '../../src/render/reliefAtlas';
import { lanternAlone, standing } from '../../src/render/showpieces';
import { paint } from '../../src/render/showcase';
import { createSky } from '../../src/render/sky';
import { cadence } from '../../src/render/stridePhase';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { createWorldLights } from '../../src/render/worldLights';
import { createWorldMaterial, updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { darkOf } from '../../src/systems/clock';
import { teleport } from '../../src/systems/checkpoints';
import { createWorldGame } from '../../src/systems/game';
import { worldLayout } from '../../src/world/placements';
import { realmAt } from '../../src/world/worldMap';

const g = createWorldGame({ demo: false } as never);
await Promise.all([loadFigureModels(['investigator', 'companion'] as never), loadLanternModel(), loadFireBook()]);
const pipeline = createPipeline(document.body);
pipeline.resize(true);
const scene = new THREE.Scene();
const lights = createWorldLights(() => null);
scene.add(lights.halos, lights.flames);
const particles = createParticles(scene, () => floorY);
pipeline.softParticles(particles.mesh);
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

export interface Shot {
  region?: string;
  who?: 'player' | 'companion';
  oil?: LanternOilId | null;
  left?: number; hood?: number; gain?: number;
  /** m/s of wind from his front (`wind`) and how hard it rains. */
  wind?: number; rain?: number;
  /** m/s he goes ahead, and radians a second he turns. */
  speed?: number; turn?: number;
  /** Seconds gone by before the first picture; how many pictures, and ticks between them; whether he stops at the first. */
  warm?: number; frames?: number; every?: number; stops?: boolean;
  /** The eye about his flame: radians round from his front to his left, metres off, metres over it, degrees; and what it looks at, metres over the flame. */
  view: [turn: number, off: number, up: number, fov: number, at?: number];
  /** The eye about him, not his flame. */
  man?: boolean;
  scale?: number;
  /** Light added, to read form. */
  bright?: number;
  /** Where in the night. */
  hour?: number;
  /** As the menus draw him: no ground, no night. */
  page?: boolean;
  alone?: boolean;
}

const calm: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };

/** The ground of a realm and a wall behind him, at a place of it that is on foot. */
function stage(region: string): { x: number; y: number; z: number } {
  const sign = worldLayout().signs.find((q) => realmAt(q.x, q.z)?.id === region) ?? worldLayout().signs[0]!;
  const realm = realmAt(sign.x, sign.z)!;
  for (const o of stood) scene.remove(o);
  const at = { x: sign.x, y: sign.y ?? g.world.ground(sign.x, sign.z), z: sign.z };
  floorY = at.y;
  const geo = new THREE.PlaneGeometry(60, 60, 60, 60).rotateX(-Math.PI / 2);
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 60 / 4, uv.getY(i) * 60 / 4);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).map((_, k) => realm.biome.tint[k % 3]!), 3));
  const ground = new THREE.Mesh(geo, createWorldMaterial({ texture: groundFace(realm.id, realm.biome.texture), vertexColors: true, vary: 0.95 }));
  ground.position.set(at.x, at.y, at.z);
  const wallGeo = new THREE.BoxGeometry(9, 3, 0.4, 18, 6, 1);
  wallGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(wallGeo.getAttribute('position').count * 3).fill(0.62), 3));
  const wall = new THREE.Mesh(wallGeo, createWorldMaterial({ texture: 'hewn', vertexColors: true, vary: 0.4 }));
  wall.position.set(at.x, at.y + 1.5, at.z + 3.4);
  stood = [ground, wall];
  scene.add(...stood);
  teleport(g, { x: at.x, z: at.z, yaw: 0 });
  return at;
}

const men = new Map<string, ReturnType<typeof buildFigure>>();
function man(who: string): ReturnType<typeof buildFigure> {
  let f = men.get(who);
  if (!f) men.set(who, (f = buildFigure(who)));
  for (const [id, m] of men) (id === who ? scene.add(m.root) : scene.remove(m.root));
  for (const [w, m] of Object.entries(f.arms ?? {})) m.visible = w === 'cane';
  for (const m of Object.values(f.props ?? {})) m.visible = false;
  return f;
}

/** Pictures of him as asked, one after another. */
async function shoot(s: Shot): Promise<string[]> {
  if (s.alone) return shootAlone(s);
  if (s.page) return shootPage(s);
  const region = s.region ?? 'hub';
  const at = stage(region);
  const f = man(s.who ?? 'player');
  const [swing, lamp, cloth] = [newSwing(), newLanternState(0.37, s.oil ?? null), createPlayerCloth(f)];
  let [stride, yaw, speed, x, z] = [0, 0, s.speed ?? 0, at.x, at.z];
  const dt = 1 / 60;
  const step = (): void => {
    clock += dt;
    yaw += (s.turn ?? 0) * dt;
    x += Math.sin(yaw) * speed * dt;
    z += Math.cos(yaw) * speed * dt;
    if (speed > 0.1) stride += 2 * Math.PI * cadence(speed) * dt;
    f.root.position.set(x, at.y, z);
    f.root.rotation.set(0, yaw, 0);
    pose(f, { move: null, def: undefined, frame: 0, speed, stride, guard: false, flinch: 0, rollYaw: 0, time: clock, weapon: 'cane', travelX: 0, travelZ: 1 } as never);
    swingLantern(f, swing, clock, false, at.y);
    cloth?.(clock, false, !s.wind);
    driveLantern(f, lamp, clock, { wind: { x: 0, z: -(s.wind ?? 0) }, rain: s.rain ?? 0, gain: s.gain ?? 1, hood: s.hood ?? 0, oil: s.oil ?? null, left: s.left ?? 1, floor: at.y });
  };
  pipeline.resize(true, s.scale ?? 1.6);
  for (let k = 0; k < (s.warm ?? 3) * 60; k++) step();
  const got: string[] = [];
  for (let n = 0; n < (s.frames ?? 1); n++) {
    if (s.stops && n === 0) speed = 0;
    for (let k = 0; k < (n ? s.every ?? 4 : 1); k++) step();
    const [turn, off, up, fov, to = 0.02] = s.view;
    const eye = s.man ? new THREE.Vector3(x, at.y + 0.85, z) : lamp.flame;
    camera.position.set(eye.x + Math.sin(yaw + turn) * off, eye.y + up, eye.z + Math.cos(yaw + turn) * off);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(eye.x, eye.y + to, eye.z);
    draw(region, lamp, { x, y: at.y, z }, s);
    if (n === 0) {
      reliefFinish();
      draw(region, lamp, { x, y: at.y, z }, s);
    }
    got.push(pipeline.shot().toDataURL('image/png'));
  }
  return got;
}

function draw(region: string, lamp: ReturnType<typeof newLanternState>, me: { x: number; y: number; z: number }, s: Shot): void {
  camera.updateMatrixWorld();
  look.update(clock, region, false, camera.position, true, darkOf(s.hour ?? 0.42));
  sky.update(camera, clock, region, false);
  Object.assign(g.ecs.c.transform.get(g.player.id)!.pos, me);
  mist.snap();
  mist.update(camera, clock, { region, enclosed: false, ground: floorY, at: me, descent: null, stress: 0, setting: 1, wood: 0, court: null, dark: look.dark } as never);
  throwLight(lamp);
  lights.update(camera.position, clock, lamp.flame, { x: me.x, y: floorY + 1.25, z: me.z }, 1 - lamp.shows);
  pipeline.lamps.enabled = true;
  pipeline.lamps.update(lights.casters, 1 / 60);
  particles.update(clock, camera);
  const fx = computeFx(calm);
  look.apply(fx, calm);
  worldUniforms.uLightColor.value.copy(night.moon);
  worldUniforms.uAmbient.value.copy(night.ambient).addScalar(s.bright ?? 0);
  looseFires.update(camera.position, clock);
  updateWorldUniforms(fx, clock, camera.position, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
  updatePostUniforms(pipeline.post, fx, clock, pipeline.size);
  pipeline.render(scene, camera, me, true);
}

/** As a page of the menus shows the lantern by itself: burning `oil`, or, with `hood`, at that second of its hood's coming down and going up. */
function shootAlone(s: Shot): string[] {
  const [w, h] = [495, 240].map((n) => n * (s.scale ?? 2)) as [number, number]; // (the field guide's picture)
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const x = lanternAlone(s.hood !== undefined ? 'hood' : 'oils', s.oil ? [s.oil] : [])!;
  const got: string[] = [];
  for (let n = 0; n < (s.frames ?? 1); n++) {
    const until = (s.hood ?? (1 - (s.left ?? 1)) * 7) + (n * (s.every ?? 30)) / 60;
    for (let t = Math.max(0, until - 1.5); t <= until; t += 1 / 60) x.tick?.(t);
    paint(cv.getContext('2d')!, x, w, h, s.view[0], until, standing('investigator', 'cane').lit);
    const [cw, ch] = [h * 0.8, h];
    const page = Object.assign(document.createElement('canvas'), { width: cw, height: ch });
    const ctx = page.getContext('2d')!;
    ctx.fillStyle = '#04040a';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(cv, (cw - w) / 2, 0);
    got.push(page.toDataURL('image/png'));
  }
  return got;
}

/** As a page of the menus shows him. */
function shootPage(s: Shot): string[] {
  const cv = Object.assign(document.createElement('canvas'), { width: 720, height: 900 });
  const got: string[] = [];
  const { x, lit } = standing(s.who === 'companion' ? 'companion' : 'investigator', 'cane', 'whole', { oil: s.oil ?? null, left: s.left ?? 1, hood: s.hood ?? 0, gain: s.gain ?? 1 });
  for (let n = 0; n < (s.frames ?? 1); n++) {
    const by = s.turn ? (s.every ?? 4) : 60; // sixtieths of a second between two pictures; `turn`: as the reader drags him round
    for (let k = 0; k < by; k++) {
      x.tick?.((clock += 1 / 60));
      if (k < by - 1) x.hang?.(clock);
    }
    paint(cv.getContext('2d')!, x, cv.width, cv.height, s.view[0] + ((s.turn ?? 0) * n * by) / 60, clock, lit);
    const zoom = s.view[1] ?? 1; // (the page's own ground behind him; `zoom` times nearer about his lantern)
    const page = Object.assign(document.createElement('canvas'), { width: 720, height: 900 });
    const ctx = page.getContext('2d')!;
    ctx.fillStyle = '#15121a';
    ctx.fillRect(0, 0, page.width, page.height);
    ctx.drawImage(cv, page.width * (0.5 - 0.735 * zoom), page.height * (0.5 - 0.625 * zoom), page.width * zoom, page.height * zoom);
    got.push(page.toDataURL('image/png'));
  }
  return got;
}

Object.assign(window, { studio: { shoot, pipeline, scene, camera, g, look, worldUniforms }, studioReady: true });
