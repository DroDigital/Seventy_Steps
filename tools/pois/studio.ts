/**
 * The points of interest alone (docs/POI_SCENES.md): the land about one (its own chunks, laid as the game lays them, with every prop, light
 * and flame on them), under its realm's sky, mist, moon and grade, drawn by the game's own pipeline a frame a picture. None of the game runs
 * (no foes, no HUD, no near field), so a place takes seconds where the game takes minutes. Development only: nothing of the game reads it.
 * Driven by tools/poi_studio.mjs.
 */
import * as THREE from 'three';
import { RENDER, WORLD } from '../../src/data/tuning';
import { REGIONS } from '../../src/data/regions';
import { createFauna } from '../../src/render/fauna';
import { loadFlora } from '../../src/render/floraData';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { lightNight } from '../../src/render/lantern';
import { loadModels } from '../../src/render/modelKit';
import { createCourtLife } from '../../src/render/courtLife';
import { loadLifeModels } from '../../src/render/models/lifeLoad';
import { loadCreatureModels } from '../../src/render/models/modelLoad';
import { createParticles } from '../../src/render/particles';
import { createPipeline } from '../../src/render/pipeline';
import { createPoiFx } from '../../src/render/poiFx';
import { updatePostUniforms } from '../../src/render/postPass';
import { createRealmLook, night } from '../../src/render/realmLook';
import { reliefFinish } from '../../src/render/reliefAtlas';
import { createSky } from '../../src/render/sky';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { createWorldLights } from '../../src/render/worldLights';
import { updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { createWorldScene } from '../../src/render/worldScene';
import { teleport } from '../../src/systems/checkpoints';
import { darkOf } from '../../src/systems/clock';
import { createWorldGame } from '../../src/systems/game';
import { monumentPlaces } from '../../src/world/monumentPlan';
import { allPoiSites } from '../../src/world/poiSites';
import { regionPlan } from '../../src/world/regionPlan';
import type { Prop } from '../../src/world/props';
import type { Glow } from '../../src/data/arenaSets';
import { MODEL_INFO } from '../../src/data/models/index';
import { SET_KITS } from '../../src/data/setKits';
import { propJob } from '../../src/render/propMeshes';
import { SHUT_INS } from '../../src/data/shutIns';
import { SHUT_PANE, shutInNumber } from '../../src/render/shutPane';
import { shutInSpot } from '../../src/world/shutInAt';
import { houseHalf } from '../../src/world/houseAddons';

const PIECE = Symbol('piece'); // the lights of the piece on the stand

await Promise.all([loadModels(), loadFlora(), loadLifeModels(), loadCreatureModels(['cat_from_saturn'])]);
(WORLD as { load: number }).load = 1; // the nine chunks about a place, and no more
(WORLD as { keep: number }).keep = 1;
const g = createWorldGame({ demo: false } as never);
const pipeline = createPipeline(document.body);
pipeline.resize(true);
const lights = createWorldLights(() => g.world);
const world = createWorldScene(lights);
const scene = world.scene;
scene.add(lights.halos, lights.flames);
const look = createRealmLook(pipeline.post);
const sky = createSky(look);
scene.add(sky.mesh);
const mist = createVolumetricFog(pipeline.post);
const poiFx = createPoiFx(scene, g);
const particles = createParticles(scene, (x, z) => g.world!.ground(x, z));
pipeline.softParticles(particles.mesh);
const life = createCourtLife(scene, g, particles); // the pools of the places, and what they breathe
const fauna = createFauna(scene, g, () => {}); // the small lives of the scene, and those about it (2026-12-31)
const SEATING = 600; // frames they are given at the most to be set down on what is drawn
const BREATH = 6; // seconds of it let go before a picture
const camera = new THREE.PerspectiveCamera(60, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
lightNight();
let clock = 10;

export interface Place { id: string; region: string; x: number; z: number; y: number; r: number; fx: number; fz: number; top: number; chest: number[] | null }

const works = new Map(monumentPlaces().map((m) => [m.def.id, m]));
const places: Place[] = allPoiSites().map((s) => {
  const m = works.get(s.def.id);
  const chest = s.chest ? [s.chest.x, s.chest.z] : null;
  if (m) return { id: s.def.id, region: s.def.region, x: m.x, z: m.z, y: m.y, r: m.radius, fx: m.front.x, fz: m.front.z, top: Math.max(...m.props.map((p) => p.y - m.y + p.h)), chest };
  const plan = regionPlan(REGIONS.find((r) => r.id === s.def.region)!);
  const f = plan.features.find((q) => Math.hypot(q.x - s.x, q.z - s.z) < 0.5) ?? plan.civics.find((q) => Math.hypot(q.x - s.x, q.z - s.z) < q.r);
  const yaw = (s as { yaw?: number }).yaw ?? f?.yaw ?? 0;
  let top = 5;
  for (const ps of plan.props.values()) for (const p of ps) if (p.kind !== 'tree' && p.kind !== 'pine' && Math.hypot(p.x - s.x, p.z - s.z) < s.r * 0.7) top = Math.max(top, p.h);
  return { id: s.def.id, region: s.def.region, x: s.x, z: s.z, y: g.world!.ground(s.x, s.z), r: s.r, fx: Math.sin(yaw), fz: Math.cos(yaw), top: Math.min(top, 16), chest };
});

/** The lit doors (2026-12-27; data/shutIns.ts, docs/SIDE_QUESTS.md), each a place about the foot of its own door, its front the way the house looks. */
const doors: Place[] = SHUT_INS.map(({ id, region }) => {
  const p = shutInSpot(id)!.house;
  const [fx, fz, d] = [Math.sin(p.yaw), Math.cos(p.yaw), houseHalf(p)[1]];
  return { id, region, x: p.x + fx * d, z: p.z + fz * d, y: p.y, r: 4, fx, fz, top: p.h, chest: null };
});
/** The towns' own houses and steeples (2026-12-31), each a place about the foot of its own door: `region:style:n`, the nth of its style in the realm's plan (`steeple` is a style here). Made as they are asked for. */
const facades = new Map<string, Place>();
function facade(id: string): Place | undefined {
  const [region, style, n] = id.split(':') as [string, string, string?];
  const realm = REGIONS.find((r) => r.id === region);
  if (!realm || !style) return undefined;
  const all = [...regionPlan(realm).props.values()].flat().filter((p) => (p.kind === 'house' && !p.shutIn && (p.style ?? 'clapboard') === style) || (p.kind === style && style === 'steeple'));
  const p = all[Number(n ?? 0) % Math.max(1, all.length)];
  if (!p) return undefined;
  const [fx, fz, d] = [Math.sin(p.yaw), Math.cos(p.yaw), p.kind === 'house' ? houseHalf(p)[1] : p.d];
  const t: Place = { id, region, x: p.x + fx * d, z: p.z + fz * d, y: p.y, r: 4, fx, fz, top: p.h, chest: null };
  facades.set(id, t);
  return t;
}
const DOOR_VIEWS: Readonly<Record<string, string>> = { leaf: '2.1:0:1.75:0:0:1.5', side: '1.9:-1.3:1.8:0:0:1.5', near: '4.2:0:1.6:0:0:1.75', mid: '10:-4:1.7:0:0:2.2', far: '24:7:1.8:0:0:2.6', window: '1.9:W:1.75:0:W:1.95' }; // (W: across from the door to their window)

const state: FxState = { sanity: 100, cap: 0, anomalyProximity: 0, enabled: allEffectsOn() };

function frame(dt: number, t: Place, bright: number): void {
  clock += dt;
  camera.updateMatrixWorld();
  look.update(clock, t.region, false, camera.position, true, darkOf(0.42));
  sky.update(camera, clock, t.region, false);
  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  mist.snap();
  mist.update(camera, clock, { region: t.region, enclosed: false, ground: t.y, at, descent: null, stress: 0, setting: 1, wood: 0, court: null, dark: look.dark } as never);
  worldUniforms.uLanternPos.value.set(at.x, at.y + 0.9, at.z);
  lights.update(camera.position, clock, null, { x: at.x, y: at.y + 1.25, z: at.z }, 0);
  pipeline.lamps.enabled = true;
  pipeline.lamps.update(lights.casters, dt);
  poiFx.update(camera, clock, false);
  const fx = computeFx(state);
  look.apply(fx, state);
  worldUniforms.uLightColor.value.copy(night.moon);
  worldUniforms.uAmbient.value.copy(night.ambient);
  if (bright) worldUniforms.uAmbient.value.addScalar(bright);
  updateWorldUniforms(fx, clock, camera.position, new THREE.Vector3(1e6, 0, 1e6), pipeline.size);
  updatePostUniforms(pipeline.post, fx, clock, pipeline.size);
  pipeline.render(scene, camera, at, true);
}

export interface Shot { id: string; view: string; bright?: number; scale?: number; lamp?: boolean; knock?: number }

/** One picture of a place: `front`, `back`, `high`, `near`, or `a:c:h:ta:tc:th` in its own frame (metres out of its front, to its left, and up). `lamp`: the investigator stands by the eye with the lantern; else well off. `knock`: how near their curtains someone shut in has come (0..1). */
async function shoot(s: Shot): Promise<string> {
  const door = doors.find((q) => q.id === s.id);
  const front = door ?? facades.get(s.id) ?? facade(s.id);
  const t = front ?? places.find((q) => q.id === s.id)!;
  if (door) {
    const across = String(-shutInSpot(door.id)!.side * 1.7);
    s = { ...s, view: (DOOR_VIEWS[s.view] ?? s.view).replaceAll('W', across) };
    worldUniforms.uShutIn.value.set(s.knock === undefined ? -1 : shutInNumber(door.id), Math.sign(Number(across)) * SHUT_PANE.stand, s.knock ?? 0, 0);
  } else if (front) s = { ...s, view: DOOR_VIEWS[s.view] ?? s.view };
  const at = (a: number, c: number): [number, number] => [t.x + t.fx * a - t.fz * c, t.z + t.fz * a + t.fx * c];
  const ground = (p: [number, number]): number => g.world!.ground(p[0], p[1]);
  const tall = Math.max(5, t.top);
  const put = (e: [number, number], h: number, l: [number, number], lh: number, fov: number): void => {
    camera.position.set(e[0], h, e[1]);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(l[0], lh, l[1]);
  };
  const away = at(t.r + 50, 34);
  teleport(g, { x: away[0], z: away[1], yaw: 0 });
  g.overworld!.region = t.region;
  world.ensureNear(t.x, t.z);
  if (s.view === 'high') put(at(t.r * 0.95 + tall * 0.7, t.r * 0.7), t.y + t.r * 0.55 + tall * 0.5, [t.x, t.z], t.y + tall * 0.35, 55);
  else if (s.view === 'near') { const e = at(t.r * 0.5, 2); put(e, ground(e) + 1.7, at(-1, 0), t.y + 1.3, 66); }
  else if (s.view === 'back') { const e = at(-t.r - 3 - tall * 0.3, t.r * 0.3); put(e, ground(e) + 1.8, [t.x, t.z], t.y + tall * 0.35, 62); }
  else if (s.view === 'front') { const e = at(t.r + 2 + tall * 0.45, -t.r * 0.25); put(e, Math.max(ground(e), t.y - 1.5) + 1.8, [t.x, t.z], t.y + tall * 0.34, 60); }
  else {
    const [a, c, h, ta, tc, th] = s.view.split(':').map(Number) as [number, number, number, number, number, number];
    const e = at(a, c);
    put(e, ground(e) + h, at(ta, tc), t.y + th, 62);
  }
  if (s.lamp) {
    const p = g.ecs.c.transform.get(g.player.id)!.pos;
    Object.assign(p, { x: camera.position.x, z: camera.position.z, y: ground([camera.position.x, camera.position.z]) });
  }
  world.update(t.x, t.z, 1e6);
  pipeline.resize(true, s.scale ?? 1);
  for (let k = 0; k < BREATH * 10; k++) {
    clock += 0.1;
    life.update(camera.position, clock, false);
    particles.update(clock, camera);
    poiFx.update(camera, clock, false); // (a phenomenon comes up over a second or two)
  }
  for (let k = 0; k < SEATING; k++) {
    fauna.update(camera, (clock += 1 / 30), false);
    if (k > 60 && !fauna.lives().some((l) => l.waiting && Math.hypot(l.x - t.x, l.z - t.z) < t.r + 6)) break;
  }
  frame(0.016, t, s.bright ?? 0);
  reliefFinish();
  frame(0.016, t, s.bright ?? 0);
  return pipeline.shot().toDataURL('image/png');
}

/** One built or baked piece alone, on a bare floor in a middling light, seen from its front quarter: `id[:v[:glow[:stuff[:w,d,h]]]]` (tools/poi_studio.mjs --pieces). */
async function piece(spec: string, side = 1): Promise<string> {
  const [id, v, glow, stuff, size] = spec.split(':') as [string, string?, string?, string?, string?];
  const kit = SET_KITS[id!];
  const info = MODEL_INFO[id!];
  const [w, d, h] = size ? (size.split(',').map(Number) as [number, number, number]) : kit ? [kit.w, kit.d, kit.h] : [(info!.x1 - info!.x0) / 2, (info!.z1 - info!.z0) / 2, info!.y1];
  const t = places[0]!;
  const y = t.y + 200;
  const p: Prop = { kind: 'set', x: t.x, y, z: t.z, w, d, h, yaw: 0, seed: 11, built: true, set: { id: id!, v: Number(v || 0), ...(glow && { glow: glow as Glow }), ...(stuff && { stuff: stuff as never }) } };
  const stand = new THREE.Group();
  const floor: Prop = { kind: 'wall', x: t.x, y: y - 0.3, z: t.z, w: 30, d: 30, h: 0.3, yaw: 0, seed: 1, built: true } as Prop;
  const region = REGIONS.find((r) => r.id === t.region)!;
  for (const _ of propJob([p, floor], region, (meshes, lamps) => {
    stand.add(...meshes);
    lights.add(PIECE, lamps);
  })) void _;
  scene.add(stand);
  const far = Math.max(1.1, w * 1.25, d * 1.1, h * 0.62) * 2.1;
  camera.fov = 50;
  camera.position.set(t.x + far * 0.55 * side, y + h * 0.62 + far * 0.24, t.z + far * 0.84);
  camera.updateProjectionMatrix();
  camera.lookAt(t.x, y + h * 0.45, t.z);
  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  Object.assign(at, { x: camera.position.x, y: camera.position.y, z: camera.position.z });
  pipeline.resize(true, 1);
  frame(3, t, 1);
  reliefFinish();
  frame(0.016, t, 1);
  const url = pipeline.shot().toDataURL('image/png');
  scene.remove(stand);
  lights.remove(PIECE);
  return url;
}

Object.assign(window, { studio: { shoot, piece, places, doors, facade, g, world, pipeline, scene, camera }, studioReady: true });
