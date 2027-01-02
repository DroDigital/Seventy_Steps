/**
 * A planted realm with no game about it (2027-01-01; docs/FLORA.md, "Planting a realm"): its land, its trees, stones and houses and all that is planted on it, in the game's own light, mist and moon-shadows,
 * from any place and at any hour, in a row of frames if it is to be seen moving; its animals where they keep among it; or its plants alone, each of its drawings side by side. Development only: driven by
 * tools/plant_studio.mjs.
 */
import * as THREE from 'three';
import { drain } from '../../src/core/slicer';
import { CRITTERS, type CritterId } from '../../src/data/fauna';
import { PLANTINGS } from '../../src/data/plantings';
import { REGIONS } from '../../src/data/regions';
import { CLOCK, LANTERN, RENDER, WORLD } from '../../src/data/tuning';
import { asset } from '../../src/render/assets';
import { createSkyPass } from '../../src/render/atm/sky';
import { startle, type Life } from '../../src/render/critterLife';
import { setThem } from '../../src/render/drinkLife';
import { createNearField } from '../../src/render/displaceField';
import { createFauna } from '../../src/render/fauna';
import { createParticles } from '../../src/render/particles';
import { createSplashFx } from '../../src/render/splashFx';
import { createWonders, type Wonders } from '../../src/render/wonders';
import { buildFigure } from '../../src/render/figures';
import { allEffectsOn, computeFx, type FxState } from '../../src/render/fx';
import { lightNight } from '../../src/render/lantern';
import { loadLifeModels } from '../../src/render/models/lifeLoad';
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
import { layTrails } from '../../src/render/snowTrail';
import { createVolumetricFog } from '../../src/render/volumetricFog';
import { updateWorldUniforms, worldUniforms } from '../../src/render/worldMaterial';
import { createWorldScene } from '../../src/render/worldScene';
import { turnWind } from '../../src/render/windField';
import { teleport } from '../../src/systems/checkpoints';
import { darkOf, NIGHT } from '../../src/systems/clock';
import { createWorldGame } from '../../src/systems/game';
import { nestsOf } from '../../src/world/haunts';
import { drinkPlacesBy } from '../../src/world/drinkPlaces';
import { herdsIn } from '../../src/world/herds';
import { roadsAbout } from '../../src/world/plantSheet';
import { roundsBy } from '../../src/world/rounds';
import type { Level } from '../../src/world/planting';
import { sightClear } from '../../src/world/wayClear';
import { strandAt, surface } from '../../src/world/terrain';
import { chunkOf, realmAt, regionRect } from '../../src/world/worldMap';
import { SCAN_KINDS } from '../../src/data/groundScans';
import { STAND_IDS, standDef, type StandId } from '../../src/data/stands';
import { loadSculpts } from '../../src/render/wonders/sculpts';
import { moveWays } from '../../src/render/planting/ways';
import { readScan } from '../../src/render/groundScans';

await Promise.all((['flora', 'people', 'models'] as const).map((a) => asset(a).catch((e: unknown) => console.warn(String(e)))));
await loadLifeModels();
await Promise.all(SCAN_KINDS.map((kind) => readScan(kind, '/').catch((e: unknown) => console.warn(String(e)))));

// (`?unplanted`: the land as it is strewn where no realm is planted, as all were before: for the picture beside)
if (new URLSearchParams(location.search).has('unplanted')) for (const id of Object.keys(PLANTINGS)) delete (PLANTINGS as Record<string, unknown>)[id];
// (`?way=<name>`: every planted realm moved by one of the strange ways, data/plantWays.ts: to try it)
const tried = new URLSearchParams(location.search).get('way');
if (tried) for (const p of Object.values(PLANTINGS)) Object.assign(p!, { way: tried });

const g = createWorldGame({ demo: false } as never);
const pipeline = createPipeline(document.body);
pipeline.resize(true);
const scene = new THREE.Scene();
const look = createRealmLook(pipeline.post);
const sky = createSky(look);
scene.add(sky.mesh);
const unheard = new Proxy({}, { get: () => () => undefined }); // (a picture makes no sound)
const pass = createSkyPass({ g, parts: { sky: sky.mesh, post: pipeline.post }, scene, audio: unheard } as never);
const nightFx = createNightFx(g, sky.mesh, pipeline.post);
const mist = createVolumetricFog(pipeline.post);
const camera = new THREE.PerspectiveCamera(RENDER.fovDeg, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
lightNight();
setRelief(true);
const near = createNearField(scene, { threaded: false, rows: () => 360 });
pipeline.nearField(near);
const world = createWorldScene(undefined, scene);
const particles = createParticles(scene, (x, z) => strandAt(x, z)?.y ?? surface(x, z));
const splash = createSplashFx(g, particles);
const fauna = createFauna(scene, g, () => {}, splash.plop);
let wonders: Wonders | undefined; // (made once somebody asks for what lives by them: the water of a marsh, a shoal, the lit fish)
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
  /** Whether to measure how long a frame takes. */
  timed?: boolean;
  /** What was sculpted (data/stands.ts), set before him side by side, and each again farther off. */
  stands?: readonly StandId[];
  /** He walks on the way he looks, so many metres a second from picture to picture, and the lens stays behind him (0: he stands). */
  walk?: number;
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
    pipeline.render(from, camera, v.foot, 1);
  }
}

const picture = (): { png: string; mean: number } => {
  const shot = pipeline.shot();
  const { data } = shot.getContext('2d')!.getImageData(0, 0, shot.width, shot.height);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
  return { png: shot.toDataURL('image/png'), mean: sum / (data.length / 4) / 255 };
};

/** `each`: before each picture, once the land is made: what moves on it is moved on, and the lens goes with it. */
async function shoot(s: PlantShot, each?: (frame: number, v: Seen) => void): Promise<{ shots: { png: string; mean: number }[]; info: unknown }> {
  pipeline.resize(true, s.scale);
  [WORLD.load, WORLD.keep] = [s.near, s.near + 1];
  let [x, z] = s.at;
  const yaw = s.at[2] * D;
  const region = realmAt(x, z)?.id ?? 'dreamlands';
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
  layTrails(x, z, 60, Infinity);
  for (let k = 0; k < 24; k++) snowAbout(x, z, region === 'mountains' || region === 'cloud_summit', 0, 1); // (a few pieces of it are laid at a time)
  snowTick(Infinity);
  snowSend(pipeline.renderer);
  await loadSculpts([...(s.stands ?? []), ...STAND_IDS.filter((id) => standDef(id).realm === region)]); // (or the first picture of a realm is taken before they have come)
  const across = (s.stands?.length ?? 0) - 1;
  world.stands.set('studio', (s.stands ?? []).flatMap((id, i) => [[3.4, 2], [11, 3.4], [26, 7]].map(([ahead, apart], k) => {
    const aside = (i - across / 2) * apart! + (k % 2) * 0.8;
    const [px, pz] = [x + Math.sin(yaw) * ahead! - Math.cos(yaw) * aside, z + Math.cos(yaw) * ahead! + Math.sin(yaw) * aside];
    return { id, x: px, y: ground(px, pz) - 0.03, z: pz, tall: standDef(id).high, yaw: yaw + Math.PI + k * 0.9, seed: (0.13 + i * 0.37 + k * 0.21) % 1 };
  })));
  await near.finish(camera.position, camera, performance.now() / 1000);
  const shots: { png: string; mean: number }[] = [];
  for (let f = 0; f < s.frames; f++) {
    if (f) clock += s.gap / 1000;
    if (f && s.walk) {
      const by = (s.walk * s.gap) / 1000;
      const [nx, nz] = [x + Math.sin(yaw) * by, z + Math.cos(yaw) * by];
      const rise = ground(nx, nz) - v.foot.y;
      camera.position.add(new THREE.Vector3(nx - x, rise, nz - z));
      camera.updateMatrixWorld();
      [x, z] = [nx, nz];
      v.foot.set(x, v.foot.y + rise, z);
      man.position.copy(v.foot);
      man.updateMatrixWorld(true);
      plantUniforms.uPlantFocus.value.set(x, z, 1);
    }
    for (let left = f ? s.gap / 1000 : 0; left > 1e-6; left -= 1 / 60) moveWays(Math.min(left, 1 / 60), x, z);
    const lens = s.back < 12 ? [x, z, camera.position.x, camera.position.z] as const : [x, z, x, z] as const;
    each?.(f, v);
    plantUniforms.uPlantLens.value[0]!.set(...lens);
    const t = s.fight < 0 ? -1 : s.fight + (f * s.gap) / 1000;
    plantUniforms.uPlantClear.value[0]!.set(x, z, t < 0 ? 0 : Math.min(9, 0.5 + 15 * t), 0.17 + 2 * Math.exp(-4.5 * Math.max(0, t)));
    light(s, v, f ? 1 : 3, scene);
    shots.push(picture());
  }
  const r = pipeline.renderer.info.render;
  const info = { calls: r.calls, triangles: r.triangles, plants: world.plants.info() };
  return { shots, info: s.timed ? { ...info, ms: timed(s, v) } : info };
}

/** What a frame takes here (milliseconds, the middle of nine), with the plants and with them hidden, by turns, so that what else the machine does falls on both alike. */
function timed(s: PlantShot, v: Seen): { whole: number; without: number } {
  const gl = pipeline.renderer.getContext();
  const took: [number[], number[]] = [[], []];
  for (let k = 0; k < 20; k++) {
    world.plants.group.visible = k % 2 === 0;
    const began = performance.now();
    light(s, v, 1, scene);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    if (k > 1) took[k % 2]!.push(performance.now() - began);
  }
  world.plants.group.visible = true;
  const [whole, without] = took.map((t) => t.sort((a, b) => a - b)[4]!) as [number, number];
  return { whole, without };
}

export interface LifeShot {
  region: string; critter: CritterId;
  /** Which of the realm's: its nest or its company, by number. */
  which: number;
  /** Metres the investigator stands from it, and the lens (0: the lens is the game's own, behind him); degrees about it. */
  from: number; away: number; round: number;
  /** He stands on the nearest way it can be seen from (and not `from` metres off); and he looks so many degrees beside it, or the game's own lens has him before it. */
  road: boolean; aside: number;
  /** The picture at which it takes fright, as of somebody coming (below 0: never). */
  fright: number;
  /** Which of a company, from its middle out; metres over it the lens is (below 0: as far off as it is, so high), and how far over it that looks. */
  who: number; over: number; look: number;
  /** He comes up to it from the picture `fright` on, so many metres a second, and it does of itself what it does (0: he stands, and is not minded). */
  comes: number;
  /** The lens stays by the place it set out from (not with it as it goes), or is on the middle of them all. */
  holds: boolean; middle: boolean;
  /** What one that keeps a round or comes to drink is at, in the first picture: a clip of its own, or `comes`, `goes`, `peers`, `kneels`, `drinks`, `rises` (data/rounds.ts, data/drinkers.ts). */
  does: string;
  /** Metres from the water it is then, if it is on its way. */
  along: number;
}

/** The place on the ways about a spot that is nearest to it of those it is in sight from. */
function wayBy(spot: { x: number; z: number }): { x: number; z: number; far: number } | undefined {
  let best: { x: number; z: number; far: number } | undefined;
  const segs = new Set([-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => roadsAbout(chunkOf(spot.x) + i, chunkOf(spot.z) + j))));
  for (const { a, b } of segs) {
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 2));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n];
      const far = Math.hypot(x - spot.x, z - spot.z);
      if (far < (best?.far ?? 110) && sightClear(x, z, spot.x, spot.z)) best = { x, z, far };
    }
  }
  return best;
}

/** A small life where it keeps, as the game would have it live: `s` says the light and how many pictures, `want` which and from where. */
async function life(s: PlantShot, want: LifeShot): Promise<{ shots: { png: string; mean: number }[]; info: unknown } | { error: string }> {
  const r = regionRect(REGIONS.find((q) => q.id === want.region)!);
  const spots: { x: number; z: number; seed: number }[] = [];
  const coast: typeof spots = []; // (those on its strand, past its own border, have the numbers after them)
  for (let cx = chunkOf(r.x0) - 2; cx < chunkOf(r.x1) + 2; cx++) {
    for (let cz = chunkOf(r.z0) - 2; cz < chunkOf(r.z1) + 2; cz++) {
      const own = cx >= chunkOf(r.x0) && cx < chunkOf(r.x1) && cz >= chunkOf(r.z0) && cz < chunkOf(r.z1);
      (own ? spots : coast).push(...nestsOf(cx, cz).filter((n) => own && n.critter === want.critter), ...herdsIn(cx, cz).filter((h) => h.region === want.region && h.rule.critter === want.critter));
    }
  }
  spots.push(...coast);
  const habit = CRITTERS[want.critter].habit;
  if (habit === 'drinks' || habit === 'round') {
    const all = new Map<string, { x: number; z: number; seed: number }>();
    for (let x = r.x0 + 30; x < r.x1; x += 60) for (let z = r.z0 + 30; z < r.z1; z += 60) {
      for (const p of habit === 'drinks' ? drinkPlacesBy(x, z, 45) : roundsBy(x, z, 45)) all.set(`${p.x},${p.z}`, { x: p.x, z: p.z, seed: p.seed });
      if (all.size > want.which + 6) break;
    }
    spots.push(...all.values());
  }
  const spot = spots[want.which];
  if (!spot) return { error: `${want.region} has ${spots.length} of ${want.critter}` };
  const sun = worldUniforms.uLightDir.value as THREE.Vector3;
  const a = (CRITTERS[want.critter].habit === 'bask' ? Math.atan2(sun.x, sun.z) : (spot.seed % 628) / 100) + want.round * D; // (what lies to the warmth is looked at from there)
  const shy = CRITTERS[want.critter] as { startle: number };
  const was = shy.startle;
  if (!want.comes) shy.startle = 0; // (it is looked at, and does not go until it is told to)
  walk = undefined;
  const about = (): Life[] => fauna.lives().filter((l) => l.nest.critter === want.critter && !l.pass && !l.waiting && (l.rover ? l.rover.round.seed === spot.seed : l.company ? l.company.herd === (spot as unknown) : Math.hypot(l.nest.x - spot.x, l.nest.z - spot.z) < 6))
    .sort((p, q) => Math.hypot(p.nest.x - spot.x, p.nest.z - spot.z) - Math.hypot(q.nest.x - spot.x, q.nest.z - spot.z));
  let seen!: Seen;
  const run = (seconds: number): void => lived(s, seen, seconds);
  let told: unknown;
  let kept: Life | undefined;
  try {
    const by = want.road ? wayBy(spot) : undefined;
    const at = by ? [by.x, by.z, Math.atan2(spot.x - by.x, spot.z - by.z) / D + want.aside] as const : [spot.x + Math.sin(a) * want.from, spot.z + Math.cos(a) * want.from, a / D + 180 + want.aside] as const;
    const got = await shoot({ ...s, at, gap: 0 }, (f, v) => {
      seen = v;
      if (!f) run(3);
      for (let k = 0; !f && k < 40 && !about().length; k++) run(0.5);
      const l = (kept ??= about()[want.who]);
      if (!l) return void (told = 'none is about');
      if (!f && l.drinker) setThem(fauna.lives().filter((o) => o.drinker?.place === l.drinker!.place), (want.does || 'drinks') as 'drinks', want.along);
      if (!f && l.rover && want.does) {
        Object.assign(l, { mode: 'rest', t: 0, act: want.does, wait: 60, seen: 1, gait: undefined });
        const k = l.rover.round.stops.reduce((best, q, i, all) => (Math.hypot(q.x - spot.x, q.z - spot.z) < Math.hypot(all[best]!.x - spot.x, all[best]!.z - spot.z) ? i : best), 0);
        const q = l.rover.round.stops[k]!;
        Object.assign(l, { x: q.x, y: q.y, z: q.z, face: a + 0.9 });
        Object.assign(l.rover, { at: k, from: k, plan: [], todo: [], saw: 1e12 });
      }
      if (!f && (l.drinker || l.rover)) run(0.7);
      if (f === want.fright && want.comes) walk = { to: { x: spot.x, z: spot.z }, pace: want.comes };
      else if (f === want.fright) {
        shy.startle = 6;
        startle(l, { x: at[0], y: l.y, z: at[1] }, clock);
        shy.startle = 0;
      }
      if (f) run(s.gap / 1000);
      told = { x: l.x - r.x0, z: l.z - r.z0, of: spots.length, far: Math.hypot(l.x - at[0], l.z - at[1]), mode: l.mode, company: about().length };
      if (!want.away) return;
      const mid = want.middle ? { x: about().reduce((m, q) => m + q.nest.x, 0) / about().length, y: l.nest.y, z: about().reduce((m, q) => m + q.nest.z, 0) / about().length } : want.holds ? l.nest : l;
      const over = want.over < 0 ? want.away * 0.16 + 0.15 : want.over;
      const tall = CRITTERS[want.critter].size > 0.7 ? CRITTERS[want.critter].size : 0; // (a great beast is looked at higher up)
      camera.position.set(mid.x + Math.sin(a + 0.35) * want.away, mid.y + over + tall * 0.2, mid.z + Math.cos(a + 0.35) * want.away);
      camera.position.y = Math.max(camera.position.y, (strandAt(camera.position.x, camera.position.z)?.y ?? surface(camera.position.x, camera.position.z)) + Math.min(0.35, over));
      camera.lookAt(mid.x, mid.y + (want.over < 0 ? Math.max(0.2, tall * 0.33) : want.look), mid.z);
      camera.updateMatrixWorld();
      run(1 / 30); // (they are laid out for the lens they are seen by)
    });
    return { ...got, info: { ...(got.info as object), life: told } };
  } finally {
    walk = undefined;
    shy.startle = was;
  }
}

export interface WonderShot {
  /** What `wonders.places()` names, and which of them, the nearest first. */
  name: string; which: number;
  /** The lens: metres from it, over it, and degrees about it from where the investigator stands; how far over its place it looks. */
  away: number; over: number; bear: number; look: number;
  /** The one of them nearest to this place, and not to him. */
  by?: readonly [x: number, z: number];
  /** Seconds that go by before the first picture; m/s he comes up to it at while they are taken. */
  run: number; comes: number;
}

/** Where the investigator goes meanwhile, and how fast (m/s): up to somebody, to see what they do. */
let walk: { to: { x: number; z: number }; pace: number } | undefined;

/** Seconds of the world's lives and wonders with nothing drawn: `s` says what light he carries. */
function lived(s: PlantShot, v: Seen, seconds: number): void {
  wonders ??= createWonders(scene, g, unheard as never, splash);
  worldUniforms.uLanternPos.value.set(v.foot.x + Math.cos(v.yaw) * LANTERN.side, v.foot.y + LANTERN.height, v.foot.z - Math.sin(v.yaw) * LANTERN.side);
  worldUniforms.uLanternColor.value.set(...LANTERN.color).multiplyScalar(LANTERN.intensity * s.lantern);
  for (let t = 0; t < seconds - 1e-6; t += 1 / 30) {
    clock += 1 / 30;
    worldUniforms.uTime.value = clock;
    if (walk) {
      const [dx, dz] = [walk.to.x - v.foot.x, walk.to.z - v.foot.z];
      const on = Math.min(1, walk.pace / 30 / Math.max(0.01, Math.hypot(dx, dz)));
      const [x, z] = [v.foot.x + dx * on, v.foot.z + dz * on];
      v.foot.set(x, strandAt(x, z)?.y ?? surface(x, z), z);
      man.position.copy(v.foot);
      man.updateMatrixWorld(true);
      Object.assign(g.ecs.c.transform.get(g.player.id)!.pos, { x, y: v.foot.y, z });
      worldUniforms.uLanternPos.value.set(x + Math.cos(v.yaw) * LANTERN.side, v.foot.y + LANTERN.height, z - Math.sin(v.yaw) * LANTERN.side);
    }
    fauna.update(camera, clock, false);
    wonders.update(camera, clock, false);
    particles.update(clock, camera);
  }
}

/** A wonder where it is (render/wonders/), from an eye of its own: `s` says where the investigator stands, and the light. */
async function wonder(s: PlantShot, want: WonderShot): Promise<{ shots: { png: string; mean: number }[]; info: unknown }> {
  let told: unknown = 'it is not about';
  walk = undefined;
  let spot: { x: number; y: number; z: number } | undefined;
  let way: number | undefined;
  const got = await shoot({ ...s, gap: 0 }, (f, v) => {
    if (!f) lived(s, v, want.run);
    for (let k = 0; !f && k < 60 && !spot; k++) {
      const all = wonders!.places()[want.name] ?? [];
      const far = (p: { x: number; z: number }): number => Math.hypot(p.x - want.by![0], p.z - want.by![1]);
      spot = want.by ? all.reduce((a, b) => (a && far(a) < far(b) ? a : b), all[0]!) : all[want.which];
      if (spot) spot = { ...spot };
      else {
        wonders!.call(want.name);
        lived(s, v, 0.5);
      }
    }
    if (!f && want.name === 'shoal') wonders!.call(want.name), lived(s, v, 2.2);
    if (spot && want.comes) walk = { to: spot, pace: want.comes };
    if (f) lived(s, v, s.gap / 1000);
    if (!spot) return;
    const a = way ??= Math.atan2(v.foot.x - spot.x, v.foot.z - spot.z) + want.bear * D;
    told = { at: spot, off: Math.hypot(v.foot.x - spot.x, v.foot.z - spot.z), all: wonders!.places()[want.name]?.length };
    if (!want.away) return;
    camera.position.set(spot.x + Math.sin(a) * want.away, spot.y + want.over, spot.z + Math.cos(a) * want.away);
    camera.position.y = Math.max(camera.position.y, (strandAt(camera.position.x, camera.position.z)?.y ?? surface(camera.position.x, camera.position.z)) + 0.25);
    camera.lookAt(spot.x, spot.y + want.look, spot.z);
    camera.updateMatrixWorld();
    lived(s, v, 1 / 30); // (laid out for the lens they are seen by)
  });
  return { ...got, info: { ...(got.info as object), wonder: told } };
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
  for (const v of plantUniforms.uPlantLens.value) v.set(0, 0, 0, 0);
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

Object.assign(window, { plants: { shoot, life, wonder, row, world, fauna, camera, pipeline, worldUniforms, plantUniforms }, plantsReady: true });
