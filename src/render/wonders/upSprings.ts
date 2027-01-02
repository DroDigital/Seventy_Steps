/**
 * Where R'lyeh's water leaves the ground (2027-01-01; data/wondersDeep.ts UP_WATER, upWater.ts). It is an eave turned over: water under an eave runs down to its lowest edge and hangs there; here
 * it runs up a stone to its crest, gathers and lets go upward. So the crests are read off every stone as it is drawn: those points of it with nothing of it higher beside them. Some stones run
 * with water: they have threads standing on their crests and a sheet of it going up their faces. It leaves the bare ground too, a drop here and there, and wherever water stands on it, and the
 * sea along the shore. Always the same places: they are worked out from the land.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { createRng, type Rng } from '../../core/rng';
import { MATERIAL } from '../../data/fxTuning';
import { isStand } from '../../data/stands';
import { WORLD } from '../../data/tuning';
import { UP_WATER } from '../../data/wondersDeep';
import type { Prop } from '../../world/chunks';
import { chunkContent } from '../../world/chunks';
import { contactsOf, edgeDistance } from '../../world/groundContact';
import { inlandWater } from '../../world/inlandWater';
import { propDrop } from '../../world/propDrop';
import { puddleLevel, uprightAt } from '../../world/puddles';
import { cellNoise } from '../../world/shaderNoise';
import { inDungeon, surface } from '../../world/terrain';
import { chunkOf, regionAt } from '../../world/worldMap';
import { isMoving } from '../motion';
import { propPieces, type PropMat } from '../propShapes';
import { settleOnLand } from '../propSettle';

/** What a drop leaves: dry stone or ground (it gathers on it), water that stands (it rings), or the sea (and rides its waves); or it is a thread that stands there. */
export const FROM = { stone: 0, pool: 1, sea: 2, thread: 3 } as const;
export interface Spring extends V3 { from: number; seed: number }

const U = UP_WATER;
const CELL = 0.24; // metres a side of the cells a stone's height is read in
const NO_STONE: ReadonlySet<PropMat> = new Set<PropMat>(['glow', 'pane', 'glass', 'glassware', 'liquid', 'mirror', 'leaf', 'foliage', 'rune']);

/** Which way is up at (x, z), as two slopes off ours: it turns from place to place. */
export function leanAt(x: number, z: number): [number, number] {
  const k = 1 / U.leanOver;
  return [(cellNoise(x * k + 31.7, z * k) - 0.5) * 2 * U.leans, (cellNoise(x * k, z * k + 77.1) - 0.5) * 2 * U.leans];
}

export interface Stone {
  springs: Spring[]; // where drops leave it
  threads: Spring[]; // where threads stand on it
  film: THREE.BufferGeometry | null; // its faces, a finger's breadth off them, for the sheet that runs up them
  top: V3;
}

/** Whether a thing of the land's plan is one whose crests are read: no lamp and no house, nor (2027-01-02) what was sculpted, which the plan calls a rock: the sheet and the threads were of a boulder nobody saw. The ground about those drips all the same. */
export const dripsUp = (p: Prop): boolean => p.kind !== 'lamp' && p.kind !== 'house' && !isStand(p.form);

/** The crests of a stone as it is drawn in `region`, and whether it runs with water. */
export function stoneOf(p: Prop, region: string, seed: number): Stone {
  const rng = createRng(seed);
  rng();
  const faces: THREE.BufferGeometry[] = [];
  for (const q of propPieces(p, [0.5, 0.5, 0.5], region)) {
    if (!q.geo) continue;
    if (NO_STONE.has(q.mat) || isMoving(q.geo)) q.geo.dispose();
    else faces.push(q.geo.rotateY(p.yaw).translate(p.x, p.y - propDrop(p), p.z));
  }
  settleOnLand(faces, p, surface);
  const high = new Map<string, V3>();
  const see = (x: number, y: number, z: number): void => {
    const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    const had = high.get(key);
    if (!had || had.y < y) high.set(key, { x, y, z });
  };
  const runs = rng() < U.stone.runs && p.h > U.stone.high;
  const film: number[] = [];
  const normals: number[] = [];
  const foot = surface(p.x, p.z);
  const [a, b, c, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const geo of faces) {
    const pos = geo.getAttribute('position');
    const nor = geo.getAttribute('normal');
    const index = geo.getIndex();
    const count = index ? index.count : pos.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const v = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));
      a.fromBufferAttribute(pos, v[0]!);
      b.fromBufferAttribute(pos, v[1]!);
      c.fromBufferAttribute(pos, v[2]!);
      const many = Math.min(24, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELL * 0.8))));
      for (let s = 0; s <= many; s++) for (let t = 0; t <= many - s; t++) {
        const [u, w] = [s / many, t / many];
        see(a.x + (b.x - a.x) * u + (c.x - a.x) * w, a.y + (b.y - a.y) * u + (c.y - a.y) * w, a.z + (b.z - a.z) * u + (c.z - a.z) * w);
      }
      if (!runs) continue;
      n.subVectors(b, a).cross(c.clone().sub(a));
      const size = n.length();
      if (size < 1e-7 || Math.abs(n.y / size) > 0.85) continue;
      for (const k of v) {
        if (nor) n.fromBufferAttribute(nor, k).normalize();
        film.push(pos.getX(k) + n.x * U.film.off, pos.getY(k) + n.y * U.film.off, pos.getZ(k) + n.z * U.film.off);
        normals.push(n.x, n.y, n.z);
      }
    }
    geo.dispose();
  }
  const crests = [...high.entries()].filter(([key, at]) => {
    if (at.y < foot + 0.22) return false;
    const [i, j] = key.split(',').map(Number) as [number, number];
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if ((high.get(`${i + x},${j + z}`)?.y ?? -Infinity) > at.y + 0.1) return false;
    return true;
  }).map(([, at]) => at);
  shuffle(crests, rng);
  const apartFrom = (out: readonly V3[], at: V3, apart: number): boolean => out.every((q) => Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z) > apart);
  const threads: Spring[] = [];
  const springs: Spring[] = [];
  if (runs) {
    const many = Math.round(U.stone.threads[0] + (U.stone.threads[1] - U.stone.threads[0]) * rng() * Math.min(1, crests.length / 12));
    for (const at of crests) if (threads.length < many && apartFrom(threads, at, 0.2)) threads.push({ ...at, from: FROM.stone, seed: rng() });
  }
  for (const at of crests) if (springs.length < U.stone.drops && apartFrom(springs, at, U.stone.apart) && apartFrom(threads, at, 0.15)) springs.push({ ...at, from: FROM.stone, seed: rng() });
  let sheet: THREE.BufferGeometry | null = null;
  if (film.length) {
    sheet = new THREE.BufferGeometry();
    sheet.setAttribute('position', new THREE.Float32BufferAttribute(film, 3));
    sheet.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    sheet.computeBoundingSphere();
  }
  const top = crests.reduce<V3>((best, q) => (q.y > best.y ? q : best), { x: p.x, y: foot, z: p.z });
  return { springs, threads, film: sheet, top: { ...top } };
}

function shuffle<T>(all: T[], rng: Rng): void {
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j]!, all[i]!];
  }
}

/** Metres a side of the squares the ground is read in. */
export const SQUARE = 12;

/** Where drops leave the ground, the pools and the sea in the square (i, j). `holdAt`: how much standing water the ground holds at a place (world/puddles.ts), so that they leave the puddles that are seen. */
export function groundSprings(i: number, j: number, holdAt: (x: number, y: number, z: number) => number): Spring[] {
  const [x0, z0] = [i * SQUARE, j * SQUARE];
  if (regionAt(x0 + SQUARE / 2, z0 + SQUARE / 2)?.id !== U.region) return seaSprings(i, j);
  const rng = createRng(((i + 4096) * 8192 + (j + 4096)) ^ 0x757077);
  rng();
  const out: Spring[] = [];
  const solid = contactsOf([...new Set([chunkOf(x0), chunkOf(x0 + SQUARE)])].flatMap((cx) => [...new Set([chunkOf(z0), chunkOf(z0 + SQUARE)])].flatMap((cz) => chunkContent(cx, cz).props))).filter((c) => Math.hypot(c.x - x0 - SQUARE / 2, c.z - z0 - SQUARE / 2) < SQUARE + c.hx + c.hz);
  const open = (x: number, z: number): boolean => !inDungeon(x, z) && solid.every((c) => edgeDistance(c, x, z) > 0.12);
  const each = (cell: number, at: (x: number, z: number) => void): void => {
    const many = Math.ceil(SQUARE / cell);
    for (let a = 0; a < many; a++) for (let b = 0; b < many; b++) at(x0 + ((a + rng()) / many) * SQUARE, z0 + ((b + rng()) / many) * SQUARE);
  };
  const soaked = MATERIAL.soak[U.region] ?? 0;
  each(U.pool.cell, (x, z) => { // where water stands
    const seed = rng();
    const y = surface(x, z);
    const pool = inlandWater(x, z);
    if (pool !== null && y < pool - 0.06) return void (!inDungeon(x, z) && out.push({ x, y: pool, z, from: FROM.pool, seed }));
    if (y < WORLD.seaLevel + 0.25) return;
    const level = puddleLevel(x, z, soaked, holdAt(x, y, z), uprightAt(surface, x, z));
    if (level > U.pool.full && open(x, z)) out.push({ x, y: y + 0.005, z, from: FROM.pool, seed });
  });
  each(U.ground.cell, (x, z) => { // and off the bare stones, more sparsely
    const seed = rng();
    if (rng() > U.ground.dry) return;
    const y = surface(x, z);
    if (y > WORLD.seaLevel + 0.25 && inlandWater(x, z) === null && open(x, z)) out.push({ x, y, z, from: FROM.stone, seed });
  });
  each(U.eaves.cell, (x, z) => { // here and there a few threads stand together, as from an eave
    const [share, many] = [rng(), Math.round(U.eaves.threads[0] + (U.eaves.threads[1] - U.eaves.threads[0]) * rng())];
    const way = rng() * Math.PI;
    for (let k = 0; k < many; k++) {
      const off = (k - (many - 1) / 2) * (U.eaves.wide / many) * (0.7 + 0.6 * rng());
      const [a, b, seed] = [x + Math.sin(way) * off, z + Math.cos(way) * off, rng()];
      if (share > U.eaves.share || !open(a, b)) continue;
      const [y, pool] = [surface(a, b), inlandWater(a, b)];
      if (y > WORLD.seaLevel + 0.25) out.push({ x: a, y: Math.max(y, pool ?? y), z: b, from: FROM.thread, seed });
    }
  });
  return [...out, ...seaSprings(i, j)];
}

/** ...and off the sea in the same square, where it is no deeper than along a shore. */
function seaSprings(i: number, j: number): Spring[] {
  const rng = createRng(((i + 4096) * 8192 + (j + 4096)) ^ 0x736561);
  rng();
  const out: Spring[] = [];
  const many = Math.ceil(SQUARE / U.sea.cell);
  for (let a = 0; a < many; a++) for (let b = 0; b < many; b++) {
    const [x, z] = [(i + (a + rng()) / many) * SQUARE, (j + (b + rng()) / many) * SQUARE];
    const seed = rng();
    const deep = WORLD.seaLevel - surface(x, z);
    if (deep > 0.35 && deep < U.sea.deep && !inDungeon(x, z)) out.push({ x, y: WORLD.seaLevel, z, from: FROM.sea, seed });
  }
  return out;
}
