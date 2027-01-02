/**
 * The open world's scene (spec §3D): terrain and props stream in with the 5 × 5 chunks around the
 * investigator and out beyond the 7 × 7, built a slice at a time (at most WORLD.sliceMs a frame);
 * legacy dungeons and boss arenas stand while any chunk they touch is loaded; a sea plane follows.
 * After a long jump (fast travel, a gate, a respawn) the veil hides the world (ui/journeys.ts) while
 * its chunks are built, nearest first, at a larger budget a frame, so the veil keeps drawing; a jump
 * made in sight builds the chunks under the investigator at once, so they never stand over nothing.
 * The lamps, fires, torches and lit windows they hold light the world while they stand (worldLights.ts).
 */

import * as THREE from 'three';
import { createSlicer } from '../core/slicer';
import { PLANTED } from '../data/plantings';
import { REGIONS } from '../data/regions';
import { WORLD } from '../data/tuning';
import { solidsOf } from '../systems/breakables';
import { breakablesIn } from '../world/breakables';
import { chunkContent } from '../world/chunks';
import { coastOf } from '../world/coast';
import { worldLayout } from '../world/placements';
import { chunkSpan, streamDiff } from '../world/streaming';
import { chunkKey, chunkOf, keyChunk, type Rect } from '../world/worldMap';
import { chimneyTops } from './chimneys';
import { colliderMesh } from './colliderMesh';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { baseCoverJob, mergeCover } from './baseCover';
import { dungeonContactsNear } from '../world/dungeonContacts';
import { groundCoverJob } from './groundCover';
import { climbersJob } from './planting/climbers';
import { createPlantField, type PlantField } from './planting/field';
import { grazedJob } from '../world/herds';
import { troddenJob } from '../world/drinkPlaces';
import { wornJob } from '../world/rounds';
import { wondersIn } from './planting/openings';
import { createStands, standsOf, type Stands } from './planting/stands';
import { landFaceOf, strandFace } from './groundFaces';
import { propJob } from './propMeshes';
import type { PropMat } from './propShapes';
import { markCourt } from './courtsBuilt';
import { arenaJob, dungeonJob } from './siteMeshes';
import { groundMaterial, laidMaterial, landFace, terrainJob } from './terrainMesh';
import type { LightSpot, WorldLights } from './worldLights';
import { createSea } from './sea';
import { createRoofMap } from './roofMap';
import { createWaterMap } from './waterMap';
import { streamCulling } from './streamCulling';
import { thingGone, thingStood } from './breaks/drawnThings';

export interface WorldScene {
  scene: THREE.Scene;
  /** World-space terrain and closed solids of the current chunks, for cosmetic debris only. */
  readonly debrisSurfaces: ReadonlySet<THREE.BufferGeometry>;
  /** Streams around the investigator at (x, z) and spends this frame's generation budget (ms; more while the veil hides the world). */
  update(x: number, z: number, budgetMs?: number, lens?: THREE.Camera): void;
  /** What was sculpted among the plants and stones (render/planting/stands.ts). */
  readonly stands: Stands;
  /** What a planted realm is grown over with (render/planting/field.ts). */
  readonly plants: PlantField;
  /** Synchronously finishes the 3 × 3 chunks and sites about (x, z) so the veil never lifts onto a missing chunk edge. */
  ensureNear(x: number, z: number): void;
  /** Builds again the loaded chunks of `keys` (all, unsaid) and the sites that touch them: the world editor's edits shown (round 110). */
  rebuild(keys?: readonly number[]): void;
  readonly loaded: number; // chunks
  readonly pending: number; // jobs not finished
  /** How many of them are of what stands about (x, z): the 3 × 3 chunks and the sites `ensureNear` would finish. */
  waiting(x: number, z: number): number;
  /** And how many are of sites that touch none of those chunks: more than a chunk away, in the mist (journeys.ts waits less long for them). */
  farther(x: number, z: number): number;
}

interface Site {
  chunks: readonly number[]; // keys of the chunks its footprint touches
  job: (done: (meshes: THREE.Mesh[], lights?: LightSpot[]) => void) => Generator<void, void>;
  meshes: THREE.Mesh[] | null; // null while not loaded
  arena?: string; // an open arena's first horror: its gate waits for this court (courtsBuilt.ts)
}

function footprint(r: Rect): number[] {
  const keys: number[] = [];
  for (let cx = chunkOf(r.x0); cx <= chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz <= chunkOf(r.z1); cz++) keys.push(chunkKey(cx, cz));
  return keys;
}

function sites(): Site[] {
  const w = worldLayout();
  const out: Site[] = w.dungeons.map((d) => ({ chunks: footprint(d.layout.rect), job: (done) => dungeonJob(d, done), meshes: null }));
  for (const a of w.arenas) {
    const r = a.radius + 12; // its dressing's ring stands outside it (round 13)
    const wall = a.house?.rect; // and its house's wall, whatever its outline (round 67: a keep stands behind the wall's line)
    const [x0, z0, x1, z1] = [a.x - r, a.z - r, a.x + r, a.z + r];
    out.push({ chunks: footprint({ x0: Math.min(x0, wall ? wall.x0 - 4 : x0), z0: Math.min(z0, wall ? wall.z0 - 4 : z0), x1: Math.max(x1, wall ? wall.x1 + 4 : x1), z1: Math.max(z1, wall ? wall.z1 + 4 : z1) }), job: (done) => arenaJob(a, done), meshes: null, arena: a.bosses[0] });
  }
  return out;
}

/** `scene`: where it is raised, if anything stands there already (render/stage.ts). */
export function createWorldScene(lights?: WorldLights, scene = new THREE.Scene()): WorldScene {
  const culling = streamCulling(scene);
  const stands = createStands(scene); // 2027-01-01: what was sculpted of what stands on the land (docs/FLORA.md), whoever placed it
  const plants = createPlantField(scene, stands);
  const debrisSurfaces = new Set<THREE.BufferGeometry>();
  const slicer = createSlicer(() => performance.now());
  const chunks = new Map<number, THREE.Mesh[]>(); // loaded chunks and the meshes built for them so far
  const all = sites();
  const sea = createSea(worldLayout().dungeons.flatMap((d) => d.layout.rooms.map((r) => r.rect))); // waves stop at each room's walls
  sea.group.name = 'sea'; // the mirrored scene leaves it out (reflection.ts)
  scene.add(sea.group);
  const waters = createWaterMap(sea); // where water lies, for the mist
  const roofs = createRoofMap(); // and what is under a roof, whose mist is its own
  // The ground a coast is laid with has a shader of its own (LAID_GROUND), and no coast is near where a game begins: one face of it stands far under the world,
  // never drawn, so that it is compiled with all the rest behind the veil and not at the first sight of the sea (2026-12-23). And so have the lands of snow, theirs
  // and their coasts', where they are nothing but snow and where they are not (render/shaders/snow.ts). 2026-12-28: its points lie as the land's do; they had
  // their places alone, and since three.js makes another program for points with no normal, what was compiled here was never what a coast was drawn with.
  // 2027-01-01: each of them in grounds the land does wear (render/groundFaces.ts): a painted rock and a painted sand were made for these faces and for nothing else.
  const [home, snow] = [REGIONS[0]!, REGIONS.find((r) => r.biome.texture === 'snow')];
  const [turf, beach] = [landFaceOf(home), strandFace(home.id, coastOf(home.id).beach)];
  const snowy = snow ? [
    groundMaterial('snow', 'snow'), groundMaterial('snow', 'snow', undefined, { texture: turf, road: 'snow' }), laidMaterial({ texture: 'snow', over: 'snow', patches: 0 }), laidMaterial({ texture: 'scarp', over: 'snow', patches: 0 }),
  ] : [];
  for (const material of [laidMaterial({ texture: 'scarp', over: beach, patches: 0 }), ...snowy]) {
    const ahead = new THREE.Mesh(landFace(), material);
    ahead.position.y = -1e4;
    ahead.visible = false;
    scene.add(ahead);
  }
  let at = -1; // the investigator's chunk key

  const add = (list: THREE.Mesh[], m: THREE.Mesh): void => {
    list.push(m);
    culling.add(m);
    scene.add(m);
    thingStood(m);
  };
  const drop = (list: readonly THREE.Mesh[]): void => {
    for (const m of list) {
      scene.remove(m);
      culling.remove(m);
      thingGone(m);
      debrisSurfaces.delete(m.geometry);
      m.geometry.dispose(); // materials are shared
    }
  };

  function* chunkJob(cx: number, cz: number, list: THREE.Mesh[]): Generator<void, void> {
    const content = chunkContent(cx, cz);
    yield;
    const solid = (mesh: THREE.Mesh | null): void => {
      if (!mesh) return;
      debrisSurfaces.add(mesh.geometry);
      add(list, mesh);
    };
    let heights: ArrayLike<number> | undefined; // (the ground's, as it is drawn: what is planted stands on it)
    yield* terrainJob(cx, cz, (mesh) => {
      const at = mesh?.geometry.attributes.position;
      if (!heights && at?.count === (WORLD.chunk / WORLD.meshCell + 1) ** 2) heights = Float32Array.from({ length: at.count }, (_, k) => at.getY(k));
      solid(mesh);
    });
    const breaks = new Set(breakablesIn(cx, cz).flatMap((b) => solidsOf(b))); // (what may be broken away is no place to rest on: the mesh is made once)
    const plain = colliderMesh(content.colliders.filter((c) => !breaks.has(c))); // never drawn, and nothing's shadow since 2026-12-27: what a fallen thing comes to rest on (render/debris.ts)
    if (plain) {
      debrisSurfaces.add(plain.geometry);
      list.push(plain);
    }
    yield;
    const realm = content.region ?? content.coast; // (2026-12-22: what grows and lies on the land goes on over its coast)
    if (!realm) return;
    yield* plants.chunkJob(cx, cz, heights, [...wondersIn(cx, cz), ...(yield* grazedJob(cx, cz)), ...(yield* wornJob(cx, cz)), ...(yield* troddenJob(cx, cz))]); // 2027-01-01: where the realm is planted (data/plantings.ts), its growth; the strewn cover below keeps to stones and roots there
    let base: Partial<Record<PropMat, THREE.BufferGeometry>> = {};
    yield* baseCoverJob(content.props, realm, content.roads, (b) => (base = b), dungeonContactsNear(content.cx, content.cz, true)); // the plants and roots where things meet the ground (round 54), and along a dungeon's walls (2026-11-29)
    let ground: Partial<Record<PropMat, THREE.BufferGeometry>> = {};
    yield* groundCoverJob(content.cx, content.cz, realm, content.roads, content.props, (c) => (ground = c)); // (round 116: as thick as the realm grows it, a slice at a time)
    const cover = mergeCover(ground, base, (g) => mergeGeometries(g));
    const [sculpted, built] = standsOf(content.props);
    stands.set(`chunk:${chunkKey(cx, cz)}`, sculpted);
    yield* propJob(built, realm, (ms, spots, tops) => (ms.forEach((m) => add(list, m)), lights?.add(chunkKey(cx, cz), spots), chimneyTops.add(chunkKey(cx, cz), tops)), cover);
    yield* climbersJob(cx, cz, (ms) => ms.forEach((m) => add(list, m))); // 2027-01-01: what climbs its walls and hangs from its boughs, where the realm is planted
  }

  const load = (cx: number, cz: number, key: number): void => {
    const list: THREE.Mesh[] = [];
    chunks.set(key, list);
    slicer.add(key, chunkJob(cx, cz, list));
  };
  const unload = (key: number): void => {
    slicer.cancel(key);
    stands.set(`chunk:${key}`, []);
    plants.drop(key);
    drop(chunks.get(key) ?? []);
    chunks.delete(key);
    lights?.remove(key);
    chimneyTops.remove(key);
  };

  /** Sites stand while any chunk they touch is loaded. Their jobs use negative keys. */
  const syncSites = (): void => {
    all.forEach((s, k) => {
      const wanted = s.chunks.some((c) => chunks.has(c));
      if (wanted && !s.meshes) {
        const list: THREE.Mesh[] = [];
        s.meshes = list;
        slicer.add(-1 - k, s.job((ms, spots) => (ms.forEach((m) => add(list, m)), lights?.add(-1 - k, spots ?? []), s.arena && markCourt(s.arena, true))));
      } else if (!wanted && s.meshes) {
        slicer.cancel(-1 - k);
        drop(s.meshes);
        s.meshes = null;
        lights?.remove(-1 - k);
        if (s.arena) markCourt(s.arena, false);
      }
    });
  };

  const about = (cx: number, cz: number): number[] => {
    const near: number[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) near.push(chunkKey(cx + dx, cz + dz));
    return near;
  };
  /** The jobs not finished of what stands about a chunk: the 3 × 3 chunks, then the sites that touch them. */
  const nearJobs = (cx: number, cz: number): number[] => {
    if (slicer.pending === 0) return [];
    const near = about(cx, cz);
    const touching = all.flatMap((s, k) => (s.chunks.some((c) => near.includes(c)) ? [-1 - k] : []));
    return [...near, ...touching].filter((k) => slicer.has(k));
  };

  return {
    scene,
    debrisSurfaces,
    rebuild(keys) {
      const these = (keys ?? [...chunks.keys()]).filter((k) => chunks.has(k));
      for (const k of these) {
        unload(k);
        load(...keyChunk(k), k);
        slicer.finish(k); // (built at once: no hole shows where it stood)
      }
      const again: number[] = [];
      all.forEach((s, k) => {
        if (!s.meshes || !s.chunks.some((c) => these.includes(c))) return;
        slicer.cancel(-1 - k);
        drop(s.meshes);
        s.meshes = null;
        lights?.remove(-1 - k);
        if (s.arena) markCourt(s.arena, false);
        again.push(-1 - k);
      });
      syncSites();
      for (const k of again) slicer.finish(k);
    },
    ensureNear(x, z) {
      const [cx, cz] = [chunkOf(x), chunkOf(z)];
      const key = chunkKey(cx, cz);
      if (key !== at) {
        at = key;
        const diff = streamDiff(new Set(chunks.keys()), cx, cz);
        for (const k of diff.unload) unload(k);
        for (const c of diff.load) load(c.cx, c.cz, c.key);
        syncSites();
      }
      for (const k of nearJobs(cx, cz)) slicer.finish(k);
      plants.finish(x, z, 30);
    },
    stands,
    plants,
    update(x, z, budgetMs = WORLD.sliceMs, lens) {
      const [cx, cz] = [chunkOf(x), chunkOf(z)];
      const key = chunkKey(cx, cz);
      if (key !== at) {
        const jumped = at < 0 || chunkSpan(cx, cz, ...keyChunk(at)) > 1;
        at = key;
        const diff = streamDiff(new Set(chunks.keys()), cx, cz);
        for (const k of diff.unload) unload(k);
        for (const c of diff.load) load(c.cx, c.cz, c.key);
        syncSites();
        if (jumped && budgetMs <= WORLD.sliceMs) {
          // Just arrived in sight: build what stands under and beside the investigator now (under the veil, its larger budget builds them while it waits).
          for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) slicer.finish(chunkKey(cx + dx, cz + dz));
          all.forEach((s, k) => s.chunks.includes(key) && slicer.finish(-1 - k));
        }
      }
      if (lens) stands.update(lens.position, lens);
      sea.update(x, z);
      waters.update(x, z);
      roofs.update(x, z, worldLayout().dungeons);
      slicer.run(budgetMs, nearJobs(cx, cz)); // (2026-12-28: the sites about one too before the chunks farther out: a dungeon waited for them all, and was made in one piece as the veil lifted)
      plants.update(x, z, budgetMs > WORLD.sliceMs ? budgetMs : PLANTED.sliceMs);
    },
    get loaded() {
      return chunks.size;
    },
    get pending() {
      return slicer.pending + plants.pending;
    },
    waiting: (x, z) => nearJobs(chunkOf(x), chunkOf(z)).length + plants.waiting(60),
    farther(x, z) {
      if (slicer.pending === 0) return 0;
      const near = about(chunkOf(x), chunkOf(z));
      return all.filter((s, k) => slicer.has(-1 - k) && !s.chunks.some((c) => near.includes(c))).length;
    },
  };
}
