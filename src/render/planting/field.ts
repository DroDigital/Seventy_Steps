/**
 * The growth of a planted realm, laid about the investigator as far as the mist lets one see (2027-01-01; docs/FLORA.md, "Planting a realm"). World/planting.ts says what grows at any point; here it is
 * set down in squares, in three drawings: near, every plant in full, in squares of 8 m; farther, every second one of what is low and all in fewer faces, in squares of 16; and out to where the mist has
 * it, in squares of 32, the masses of it. Each square is one mesh that never changes. One drawing dissolves into the next a plant at a time (shaders/planted.ts), and where a square is still to be laid
 * the farther drawing stands in for it, so that no hole is ever seen. Squares are laid a few milliseconds a frame as one walks, and all at once behind a veil. Render only.
 */

import * as THREE from 'three';
import { isStand } from '../../data/stands';
import { PLANTED } from '../../data/plantings';
import { WORLD } from '../../data/tuning';
import { growIn, planJob, type Growth, type Level, type Plan } from '../../world/planting';
import { plantSheetJob, type Heights, type Opening } from '../../world/plantSheet';
import { chunkKey } from '../../world/worldMap';
import { FAMILIES } from './family';
import { BANDS, GROWTH, PLANT_CASTER, plantDepth, plantMaterial, plantUniforms } from './material';
import { sheetCome } from './sheets';
import { CROWNS, type Crown } from './petals';
import { LAID } from './seats';
import { makeForms, Plot, UNITS, type Cut } from './stamp';
import type { Stands, Stood } from './stands';
import { moveWays, standStill } from './ways';

const SIDE = [8, 16, 32] as const; // metres a square
/** How far each drawing reaches on this machine... */
const near = (): number => PLANTED.near * GROWTH.reach;
const mid = (): number => PLANTED.mid * GROWTH.reach;
const far = (): number => PLANTED.far * (0.5 + 0.5 * GROWTH.reach);
/** ...and where it is wholly gone, and how much farther out its squares are kept. */
const edgeOf = (level: Level): number => [near() + PLANTED.nearFade + 1.6, mid() + PLANTED.midFade + 1.6, far()][level]!;
const AHEAD = [7, 10, 6] as const;
const KEPT = 10; // metres farther before one is let go
const PIECE = [4, 8, 16] as const; // metres a side of what is laid in one go
/** How fast a drawing takes back the ground it had to leave to the farther one (metres a second). */
const SPREADS = 14;

interface Square {
  readonly key: string;
  readonly level: Level;
  readonly x0: number;
  readonly z0: number;
  readonly chunk: number;
  /** Null: nothing grows there. */
  mesh: THREE.Mesh | null;
  shade: THREE.Mesh | null;
  plants: number;
}

export interface PlantField {
  /** Works a chunk's ground out, as the chunk is made. `heights`: its ground's (render/terrainMesh.ts); `open`: what else must be seen in it. */
  chunkJob(cx: number, cz: number, heights?: Heights, open?: readonly Opening[]): Generator<void, void>;
  drop(key: number): void;
  /** Lays what is wanted about (x, z), for at most so many milliseconds. */
  update(x: number, z: number, budgetMs: number): void;
  /** Lays at once all that is wanted within `reach` metres. */
  finish(x: number, z: number, reach: number): void;
  /** Squares still to be laid of what is wanted; and of them within `reach`. */
  readonly pending: number;
  waiting(reach: number): number;
  /** What stands (the measures). */
  info(): { squares: number; drawn: number; plants: number; points: number; faces: number; bytes: number; laidMs: number; worstMs: number };
  readonly group: THREE.Group;
}

const reaches = (x: number, z: number, x0: number, z0: number, side: number): [near: number, far: number] => {
  const [dx, dz] = [Math.max(x0 - x, 0, x - x0 - side), Math.max(z0 - z, 0, z - z0 - side)];
  const [fx, fz] = [Math.max(Math.abs(x - x0), Math.abs(x - x0 - side)), Math.max(Math.abs(z - z0), Math.abs(z - z0 - side))];
  return [Math.hypot(dx, dz), Math.hypot(fx, fz)];
};

export function geometryOf(c: Cut, radius: number): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const places = new THREE.InterleavedBuffer(c.place, 4);
  geo.setAttribute('position', new THREE.InterleavedBufferAttribute(places, 3, 0));
  geo.setAttribute('aSway', new THREE.InterleavedBufferAttribute(places, 1, 3, true));
  geo.setAttribute('aRoot', new THREE.BufferAttribute(c.root, 4));
  geo.setAttribute('uv', new THREE.BufferAttribute(c.uv, 2, true));
  geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(c.normal, 4), 3, 0, true));
  const tints = new THREE.InterleavedBuffer(c.tint, 4);
  geo.setAttribute('color', new THREE.InterleavedBufferAttribute(tints, 3, 0, true));
  geo.setAttribute('aHeart', new THREE.InterleavedBufferAttribute(tints, 1, 3, true));
  geo.setAttribute('aWind', new THREE.BufferAttribute(c.wind, 4, true));
  geo.setIndex(new THREE.BufferAttribute(c.index, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, ((c.low + c.high) / 2) * UNITS, 0), Math.hypot(radius, (c.high - c.low) / 2) * UNITS);
  return geo;
}

/** What of some plants' points throws the moon's shadow (`casts`; all, when it is not said): the same points, by the numbers that shadow's shader reads. */
export function thrownOf(geo: THREE.BufferGeometry, casts?: Cut['casts']): THREE.BufferGeometry {
  const thrown = new THREE.BufferGeometry();
  for (const name of ['position', 'aSway', 'aRoot', 'uv', 'normal', 'aWind'] as const) thrown.setAttribute(name, geo.attributes[name]!);
  thrown.setIndex(casts ? new THREE.BufferAttribute(casts, 1) : geo.index);
  thrown.boundingSphere = geo.boundingSphere;
  return thrown;
}

/** A plant's points as the builders lay them, for the program that is asked for ahead (render/kindsAhead.ts). */
export const plantPoints = (): THREE.BufferGeometry => geometryOf({ place: new Int16Array(12), root: new Int16Array(12), uv: new Uint16Array(6), normal: new Int8Array(12), tint: new Uint8Array(12), wind: new Uint8Array(12), index: new Uint16Array(3), casts: new Uint16Array(3), count: 3, plants: 1, low: 0, high: 1 }, 1);
/** And three that lie as its shadow's do. */
export const plantShadowPoints = (): THREE.BufferGeometry => thrownOf(plantPoints(), new Uint16Array(3));

export function createPlantField(scene: THREE.Object3D, stands: Pick<Stands, 'set'>): PlantField {
  const group = new THREE.Group();
  group.name = 'plants';
  group.matrixAutoUpdate = false;
  scene.add(group);
  const plans = new Map<number, Plan>();
  const squares = new Map<string, Square>();
  const plot = new Plot();
  const ready = new Set<string>(); // the realms whose forms have been put together
  let wanted: Square[] = []; // still to be laid, the most wanted last
  let job: { square: Square; steps: Generator<void, void> } | null = null;
  let stale = true;
  const at = { x: NaN, z: NaN };
  let drawn = { ...GROWTH };
  const edge = [near(), mid()]; // how far the first two drawings reach now
  let last = 0;
  const spent = { all: 0, worst: 0 };

  const letGo = (s: Square): void => {
    squares.delete(s.key);
    LAID.delete(s.key);
    if (job?.square === s) job = null;
    if (s.mesh) {
      group.remove(s.mesh);
      s.mesh.geometry.dispose();
    }
    if (s.shade) {
      group.remove(s.shade);
      s.shade.geometry.dispose();
    }
  };

  function* lay(s: Square, plan: Plan): Generator<void, void> {
    const { planting } = plan.sheet;
    const family = FAMILIES[planting.region]!;
    if (!ready.has(planting.region)) {
      yield* makeForms(family);
      ready.add(planting.region);
    }
    const side = SIDE[s.level];
    const [x, z] = [s.x0 + side / 2, s.z0 + side / 2];
    const sheet = plan.sheet;
    const y = sheet.y[Math.round(z - sheet.z0) * Math.round(Math.sqrt(sheet.y.length)) + Math.round(x - sheet.x0)]!;
    plot.begin(family, s.level, x, y, z);
    const see = (g: Growth): void => void (isStand(g.form) || plot.set(g));
    const piece = PIECE[s.level];
    for (let j = 0; j < side; j += piece) for (let i = 0; i < side; i += piece) {
      growIn(plan, { x0: s.x0 + i, z0: s.z0 + j, x1: s.x0 + i + piece, z1: s.z0 + j + piece }, s.level, see);
      yield;
    }
    const cut = plot.cut();
    squares.set(s.key, s);
    if (!cut) return;
    yield;
    const place = (m: THREE.Mesh): THREE.Mesh => {
      m.position.set(x, y, z);
      m.scale.setScalar(1 / UNITS);
      m.updateMatrix();
      m.matrixAutoUpdate = false;
      m.matrixWorldNeedsUpdate = true;
      group.add(m);
      return m;
    };
    const geo = geometryOf(cut, side * 0.7072 + 1.5);
    s.plants = cut.plants;
    s.mesh = place(new THREE.Mesh(geo, plantMaterial(planting.region, s.level)));
    standStill(s.mesh, planting.region, s.x0, s.z0, true);
    if (s.level < 2) LAID.set(s.key, { x0: s.x0, z0: s.z0, side, region: planting.region, mesh: s.mesh }); // (something may sit on it: seats.ts)
    if (s.level < 2 && cut.casts.length) {
      s.shade = place(new THREE.Mesh(thrownOf(geo, cut.casts), plantDepth(planting.region, s.level)));
      s.shade.layers.set(PLANT_CASTER);
      standStill(s.shade, planting.region, s.x0, s.z0, false);
    }
    show(s);
  }

  /** Whether any of a square is to be seen in its own drawing. */
  function show(s: Square): void {
    if (!s.mesh) return;
    const [nearest, farthest] = reaches(at.x, at.z, s.x0, s.z0, SIDE[s.level]);
    const from = s.level === 0 ? -1 : edge[s.level - 1]! - 1;
    const to = s.level === 2 ? far() : edge[s.level]! + (s.level ? PLANTED.midFade : PLANTED.nearFade) + 1.6;
    s.mesh.visible = farthest > from && nearest < to;
    if (s.shade) s.shade.visible = s.mesh.visible && GROWTH.shadows;
  }

  /** What is wanted about where one stands, and what has been left behind. */
  function look(): void {
    stale = false;
    wanted = [];
    for (const s of [...squares.values()]) if (!plans.has(s.chunk) || reaches(at.x, at.z, s.x0, s.z0, SIDE[s.level])[0] > edgeOf(s.level) + AHEAD[s.level] + KEPT) letGo(s);
    for (const level of [0, 1, 2] as const) {
      const side = SIDE[level];
      const reach = edgeOf(level) + AHEAD[level];
      for (let j = Math.floor((at.z - reach) / side); j <= Math.floor((at.z + reach) / side); j++) for (let i = Math.floor((at.x - reach) / side); i <= Math.floor((at.x + reach) / side); i++) {
        const key = `${level}:${i},${j}`;
        if (squares.has(key) || job?.square.key === key) continue;
        const [x0, z0] = [i * side, j * side];
        const chunk = chunkKey(Math.floor(x0 / WORLD.chunk), Math.floor(z0 / WORLD.chunk));
        if (!plans.has(chunk) || reaches(at.x, at.z, x0, z0, side)[0] > reach) continue;
        wanted.push({ key, level, x0, z0, chunk, mesh: null, shade: null, plants: 0 });
      }
    }
    const want = (s: Square): number => reaches(at.x, at.z, s.x0, s.z0, SIDE[s.level])[0] / edgeOf(s.level) - s.level * 0.01;
    wanted.sort((a, b) => want(b) - want(a));
  }

  /** One step of the work; false when there is none to do. */
  function step(among?: (s: Square) => boolean): boolean {
    if (!job) {
      let k = wanted.length - 1;
      while (k >= 0 && !((among?.(wanted[k]!) ?? true) && sheetCome(plans.get(wanted[k]!.chunk)!.sheet.planting.region, !!among))) k--;
      if (k < 0) return false;
      const [square] = wanted.splice(k, 1);
      job = { square: square!, steps: lay(square!, plans.get(square!.chunk)!) };
    }
    if (job.steps.next().done) job = null;
    return true;
  }

  return {
    group,
    *chunkJob(cx, cz, heights, open) {
      const sheet = yield* plantSheetJob(cx, cz, open, heights);
      if (!sheet || !FAMILIES[sheet.planting.region]) return;
      const plan = yield* planJob(sheet);
      const key = chunkKey(cx, cz);
      plans.set(key, plan);
      stale = true;
      // What was sculpted stands by itself, in its own three drawings (stands.ts).
      const stood: Stood[] = [];
      const crowns: Crown[] = [];
      const sheds = sheet.planting.sheds?.form;
      const [x0, z0] = [cx * WORLD.chunk, cz * WORLD.chunk];
      growIn(plan, { x0, z0, x1: x0 + WORLD.chunk, z1: z0 + WORLD.chunk }, 2, (g) => {
        if (isStand(g.form)) stood.push({ id: g.form, x: g.x, y: g.y - 0.04 * g.tall, z: g.z, tall: g.tall, yaw: g.yaw, seed: g.seed });
        else if (g.form === sheds) crowns.push({ x: g.x, y: g.y, z: g.z, tall: g.tall });
      });
      stands.set(`plants:${key}`, stood);
      CROWNS.set(key, crowns);
    },
    drop(key) {
      if (!plans.delete(key)) return;
      stands.set(`plants:${key}`, []);
      CROWNS.delete(key);
      if (job?.square.chunk === key) job = null;
      for (const s of [...squares.values()]) if (s.chunk === key) letGo(s);
      stale = true;
    },
    update(x, z, budgetMs) {
      const began = performance.now();
      const dt = Math.min(0.1, (began - last) / 1000);
      last = began;
      plantUniforms.uPlantFocus.value.set(x, z, 1);
      moveWays(dt, x, z);
      if (drawn.reach !== GROWTH.reach || drawn.shadows !== GROWTH.shadows) [drawn, stale] = [{ ...GROWTH }, true]; // (the picture's size was changed)
      if (stale || Math.hypot(x - at.x, z - at.z) > 2) {
        [at.x, at.z] = [x, z];
        look();
        for (const s of squares.values()) show(s);
      }
      // (what is missing where it would be seen is laid with more haste)
      const behind = wanted.some((s) => reaches(x, z, s.x0, s.z0, SIDE[s.level])[0] < edgeOf(s.level) * 0.9);
      const most = behind ? Math.max(budgetMs, PLANTED.sliceMs * 2.5) : budgetMs;
      if (wanted.length || job) {
        while (performance.now() - began < most && step());
        const ms = performance.now() - began;
        spent.all += ms;
        spent.worst = Math.max(spent.worst, ms);
      }
      // Where a nearer drawing has a hole, the farther one comes in as far as that.
      let moved = false;
      for (const level of [0, 1] as const) {
        const fade = level ? PLANTED.midFade : PLANTED.nearFade;
        let whole = level ? mid() : near();
        for (const s of job ? [...wanted, job.square] : wanted) if (s.level === level) whole = Math.min(whole, reaches(x, z, s.x0, s.z0, SIDE[level])[0] - fade - 1.6);
        if (whole < 2) whole = -fade - 9; // (none of it at all)
        const was = edge[level]!;
        edge[level] = whole <= was ? whole : was < 0 ? Math.min(whole, 2) : Math.min(whole, was + SPREADS * dt);
        moved ||= Math.abs(edge[level]! - was) > 0.01;
      }
      BANDS[0]!.z = edge[0]!;
      BANDS[1]!.x = edge[0]!;
      BANDS[1]!.z = edge[1]!;
      BANDS[2]!.x = edge[1]!;
      BANDS[2]!.z = BANDS[3]!.z = far() - PLANTED.farFade;
      if (moved) for (const s of squares.values()) show(s);
    },
    finish(x, z, reach) {
      [at.x, at.z] = [x, z];
      look();
      while (step((s) => reaches(x, z, s.x0, s.z0, SIDE[s.level])[0] < reach));
      [edge[0], edge[1]] = [near(), mid()];
      for (const s of squares.values()) show(s);
    },
    get pending() {
      if (stale) look();
      return wanted.length + (job ? 1 : 0);
    },
    waiting: (reach) => (stale && look(), wanted.filter((s) => reaches(at.x, at.z, s.x0, s.z0, SIDE[s.level])[0] < reach).length + (job ? 1 : 0)),
    info() {
      const out = { squares: squares.size, drawn: 0, plants: 0, points: 0, faces: 0, bytes: 0, laidMs: spent.all, worstMs: spent.worst };
      for (const s of squares.values()) if (s.mesh) {
        const [points, corners] = [s.mesh.geometry.attributes.position!.count, s.mesh.geometry.index!.count];
        out.bytes += points * 32 + corners * 2;
        if (!s.mesh.visible) continue;
        out.drawn++;
        out.plants += s.plants;
        out.points += points;
        out.faces += corners / 3;
      }
      return out;
    },
  };
}

/** Draws the shadows of the tall ones into the map `camera` is drawing (after its solids: nothing is cleared), as render/foliageShadow.ts does the leaves'. */
export function castPlants(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
  const [mask, clears, over] = [camera.layers.mask, renderer.autoClear, scene.overrideMaterial];
  camera.layers.set(PLANT_CASTER);
  scene.overrideMaterial = null;
  renderer.autoClear = false;
  renderer.render(scene, camera);
  renderer.autoClear = clears;
  scene.overrideMaterial = over;
  camera.layers.mask = mask;
}
