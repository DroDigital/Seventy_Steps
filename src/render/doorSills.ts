/**
 * The thresholds of a dungeon's doorways (2026-12-22, reported: "the transition between floors looks bad"). The floors of two rooms are
 * slabs that meet edge to edge under the middle of the wall between them, so a herringbone floor was cut off in a ruled line against the
 * flags of the next room, and one room's mud against another's. Every doorway has its sill now, as deep as the wall is thick and from
 * jamb to jamb, laid over that seam: dressed stones hollowed by the feet that crossed them; in a house of boards a saddle, two flat
 * boards and a raised one between; and where both floors are earth, or worse, a band of it trodden across with flat stones bedded in it.
 * Where the earth of one room meets the stone of another it is carried over the sill's edge. A sill stops at a stair's first riser, and
 * ends in a nosing over a step or a drop. It stands within the wall's thickness, so a hidden doorway, sealed by a piece of wall as thick,
 * shows nothing of it. Render only: it stands three centimetres proud at most, and a foot is not stopped by it.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import type { DungeonKit } from '../data/kits';
import { DUNGEON } from '../data/tuning';
import type { DoorLayout } from '../world/dungeonKit';
import type { Part } from '../world/dungeonParts';
import { DIRS } from '../world/worldMap';
import { tint, worldUv } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { SITE_SEED, type Group } from './siteMaterials';
import { boardsOf, half } from './trueUv';

/** How a sill is made: dressed stone, a wooden saddle, or trodden earth with stones bedded in it. */
export type SillLook = 'stone' | 'saddle' | 'rough';
export interface Sill { group: Group; geo: THREE.BufferGeometry }

/** Metres: how proud a sill stands at the jambs, how much its middle is worn, the round of its edges, how far it stops short of the wall's faces, a nosing's reach over a step, how far its sides go under the floor and down before a step. */
export const SILL = { proud: 0.03, worn: 0.012, bevel: 0.012, round: 0.03, within: 0.01, nosing: 0.04, under: 0.03, lip: 0.08, least: 0.2 } as const;

const DRESSED = 1.25; // a dressed stone's texture against the flags' it lies among, which is the paler: a sill is as bright as they are
const EARTH: ReadonlySet<string> = new Set(['mud', 'rot', 'flesh', 'dirt', 'sand', 'fungus', 'sinew']);
const HOUSE: ReadonlySet<string> = new Set(['wood', 'panel', 'plaster', 'boards', 'paper']);
const isHouse = (k: DungeonKit): boolean => HOUSE.has(k.wall);

/** What a doorway between two kits is laid with (`b` null: the way out). */
export function sillLook(a: DungeonKit, b: DungeonKit | null): SillLook {
  if (EARTH.has(a.floor) && (!b || EARTH.has(b.floor))) return 'rough';
  if (b && isHouse(a) && isHouse(b) && !EARTH.has(a.floor) && !EARTH.has(b.floor)) return 'saddle';
  return 'stone';
}

/** The top of the floor, the step or the ledge under (x, z), as near `level` as there is one: what a foot finds a pace into a doorway. */
export function floorTop(parts: readonly Part[], x: number, z: number, level: number): number {
  let best = level;
  let near = Infinity;
  for (const p of parts) {
    if (p.shape !== 'box' || !(p.look === 'floor' || p.look === 'step' || p.look === 'deck' || (p.look === 'wall' && !p.solid))) continue;
    if (x < p.min.x || x > p.max.x || z < p.min.z || z > p.max.z) continue;
    const off = Math.abs(p.max.y - level);
    if (off < near) [near, best] = [off, p.max.y];
  }
  return best;
}

/** A doorway's own frame: `x` along its wall, `z` through it (from the room it is a door of), `y` up from its floor. */
interface Frame { put: (x: number, y: number, z: number) => [number, number, number]; seed: number }
type Height = (x: number, z: number) => number;

/** A slab of the frame from x0 to x1 and z0 to z1, its head at `height` with its edges rounded over, its sides down to `foot0` at z0 and `foot1` at z1 (its ends to the lower). */
function slab(f: Frame, x0: number, x1: number, z0: number, z1: number, height: Height, foot0: number, foot1: number): THREE.BufferGeometry {
  const line = (a: number, b: number, cell: number): number[] => {
    const r = Math.min(SILL.round, (b - a) / 4);
    const n = Math.max(1, Math.round((b - a - 2 * r) / cell));
    return [a, ...Array.from({ length: n + 1 }, (_, i) => a + r + ((b - a - 2 * r) * i) / n), b];
  };
  const [xs, zs] = [line(x0, x1, 0.28), line(z0, z1, 0.28)];
  const y = (i: number, k: number): number => height(xs[i]!, zs[k]!) - (i === 0 || k === 0 || i === xs.length - 1 || k === zs.length - 1 ? SILL.bevel : 0);
  const pos: number[] = [];
  const quad = (...q: readonly (readonly [number, number, number])[]): void => { for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...f.put(...q[i]!)); };
  for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k + 1 < zs.length; k++) quad([xs[i]!, y(i, k), zs[k]!], [xs[i]!, y(i, k + 1), zs[k + 1]!], [xs[i + 1]!, y(i + 1, k + 1), zs[k + 1]!], [xs[i + 1]!, y(i + 1, k), zs[k]!]);
  const low = Math.min(foot0, foot1);
  const [I, K] = [xs.length - 1, zs.length - 1];
  for (let i = 0; i < I; i++) {
    quad([xs[i + 1]!, foot0, z0], [xs[i]!, foot0, z0], [xs[i]!, y(i, 0), z0], [xs[i + 1]!, y(i + 1, 0), z0]);
    quad([xs[i]!, foot1, z1], [xs[i + 1]!, foot1, z1], [xs[i + 1]!, y(i + 1, K), z1], [xs[i]!, y(i, K), z1]);
  }
  for (let k = 0; k < K; k++) {
    quad([x0, low, zs[k]!], [x0, low, zs[k + 1]!], [x0, y(0, k + 1), zs[k + 1]!], [x0, y(0, k), zs[k]!]);
    quad([x1, low, zs[k + 1]!], [x1, low, zs[k]!], [x1, y(I, k), zs[k]!], [x1, y(I, k + 1), zs[k + 1]!]);
  }
  return solid(pos);
}

function solid(pos: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** A skin over an outline of the frame (anticlockwise from above), its middle `h` up, its edge `edge`. */
function skin(f: Frame, outline: readonly (readonly [number, number])[], h: number, edge: number): THREE.BufferGeometry {
  const c = outline.reduce((s, p) => [s[0] + p[0] / outline.length, s[1] + p[1] / outline.length] as [number, number], [0, 0] as [number, number]);
  const pos: number[] = [];
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length]!;
    const [am, bm] = [a, b].map((p) => [c[0] + (p[0] - c[0]) * 0.8, c[1] + (p[1] - c[1]) * 0.8] as const) as [readonly [number, number], readonly [number, number]];
    for (const p of [[c[0], h, c[1]], [am[0], h, am[1]], [bm[0], h, bm[1]], [am[0], h, am[1]], [a[0], edge, a[1]], [b[0], edge, b[1]], [am[0], h, am[1]], [b[0], edge, b[1]], [bm[0], h, bm[1]]] as const) pos.push(...f.put(...p));
  }
  return solid(pos);
}

/** Lays a dressed stone's texture, which has no joint in it, each stone's its own part of it (`k`, 0 to 1 twice). 2026-12-23: it had been the flags' texture, and their joints ran across the stones. */
function ownStone(g: THREE.BufferGeometry, at: { x: number; z: number }, k: readonly [number, number]): THREE.BufferGeometry {
  const [dx, dz] = [k[0] * 4, k[1] * 4];
  worldUv(g.translate(dx, 0, dz), at);
  return g.translate(-dx, 0, -dz);
}

/**
 * Cuts a board out of one board of the texture's planks (render/textureBuilt.ts `plankLay`), its grain along it: out of one that no other's end
 * falls in (trueUv.ts `half`), drawn out to the sill's length. `k`, 0 to 1, says which of them.
 */
function ownBoard(g: THREE.BufferGeometry, alongX: boolean, k: number): THREE.BufferGeometry {
  g.computeBoundingBox();
  const [c, size] = [g.boundingBox!.getCenter(new THREE.Vector3()), g.boundingBox!.getSize(new THREE.Vector3())];
  const [wide, long] = [(alongX ? size.z : size.x) / 2, (alongX ? size.x : size.z) / 2]; // (in UV units, two metres to one)
  const all = boardsOf(SITE_SEED);
  const fit = all.filter(half);
  const b = fit[Math.min(fit.length - 1, Math.floor(k * fit.length))]!;
  const [across, along] = [Math.min(1, b.w / wide), Math.min(1, b.h / long)];
  const [pos, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  for (let i = 0; i < uv.count; i++) {
    const [x, z] = [(pos.getX(i) - c.x) / 2, (pos.getZ(i) - c.z) / 2];
    const down = (c.y - pos.getY(i)) / 2; // (a side face carries the grain round the board's edge)
    const [a, s] = alongX ? [z, x] : [x, z];
    uv.setXY(i, b.u + (a + Math.sign(a) * Math.max(0, down)) * across, b.v + s * along);
  }
  return g;
}

/** Shades a sill by where feet have worn it: lighter in the middle of the way, darker into the jambs, where the dirt lies. */
function trodden(g: THREE.BufferGeometry, o: DoorLayout, c: Rgb): THREE.BufferGeometry {
  tint(g, c);
  const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
  const n = DIRS[o.side];
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs((pos.getX(i) - o.x) * n.z - (pos.getZ(i) - o.z) * n.x);
    const k = 0.72 + 0.4 * Math.exp(-((x / 0.8) ** 2)) + (pos.getY(i) < o.level + 0.004 ? -0.22 : 0);
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
  return g;
}

/**
 * A doorway's sill. `kits` and `tones` are the two rooms' (the second null at the way out), `tops` the height of the floor against the
 * doorway's a hand to either side of the wall's middle (`floorTop` less the doorway's level).
 */
export function doorSill(o: DoorLayout, kits: readonly [DungeonKit, DungeonKit | null], tones: readonly [Rgb, Rgb | null], tops: readonly [number, number], at: { x: number; z: number }): Sill[] {
  const n = DIRS[o.side];
  const f: Frame = { put: (x, y, z) => [o.x + n.z * x + n.x * z, o.level + y, o.z - n.x * x + n.z * z], seed: Math.abs(Math.round(o.x * 7 + o.z * 13)) + 1 };
  const rnd = (i: number): number => hash2(f.seed, i, 211);
  const whole = DUNGEON.wall / 2 - SILL.within;
  const reach = tops.map((t) => (Math.abs(t) < 0.03 ? whole : t < 0 ? SILL.nosing : -0.004)); // (a riser stands on that side: the sill ends within the step)
  const [z0, z1] = [-reach[0]!, reach[1]!];
  if (z1 - z0 < SILL.least) return []; // a flight running on through the wall
  const foot = tops.map((t) => (t < -0.03 ? -SILL.lip : -SILL.under)) as [number, number];
  const half = DUNGEON.door / 2;
  const look = sillLook(kits[0], kits[1]);
  const tone = scaleRgb(tones[1] ? mixRgb(tones[0], tones[1], 0.5) : tones[0], 0.96);
  const worn: Height = (x) => SILL.proud - SILL.worn * Math.exp(-((x / 0.7) ** 2));
  const out: Sill[] = [];
  const alongX = n.z !== 0; // the wall runs along x

  if (look === 'stone') {
    const count = 3 + Math.floor(rnd(1) * 2);
    const cuts = [-half, ...Array.from({ length: count - 1 }, (_, i) => -half + (2 * half * (i + 1 + (rnd(2 + i) - 0.5) * 0.3)) / count), half];
    for (let i = 0; i < count; i++) {
      const [a, b] = [cuts[i]! + (i ? 0.006 : -0.02), cuts[i + 1]! - (i + 1 < count ? 0.006 : -0.02)]; // (the ends run in under the jambs)
      const [sunk, tilt] = [rnd(10 + i) * 0.004, (rnd(20 + i) - 0.5) * 0.008];
      const g = slab(f, a, b, z0, z1, (x, z) => worn(x, z) - sunk + tilt * z, foot[0], foot[1]);
      out.push({ group: 'hewn+', geo: trodden(ownStone(g, at, [rnd(50 + i), rnd(60 + i)]), o, scaleRgb(tone, (0.94 + 0.16 * rnd(30 + i)) * DRESSED)) });
    }
    for (const [k, kit] of kits.entries()) if (kit && EARTH.has(kit.floor) && reach[k]! > 0.3) out.push(...carried(f, k ? 1 : -1, reach[k]!, kit, tones[k]!, worn, at)); // the earth of one side trodden over its edge
  } else if (look === 'saddle') {
    const mid = 0.17;
    const boards: [number, number, number][] = [[Math.max(z0, -mid), Math.min(z1, mid), SILL.proud + 0.004]];
    if (z0 < -mid - 0.1) boards.push([z0, -mid + 0.02, SILL.proud - 0.012]); // (each flat board runs a finger under the raised one)
    if (z1 > mid + 0.1) boards.push([mid - 0.02, z1, SILL.proud - 0.012]);
    for (const [i, [a, b, h]] of boards.entries()) {
      const g = slab(f, -half - 0.02, half + 0.02, a, b, (x) => h - 0.4 * SILL.worn * Math.exp(-((x / 0.7) ** 2)), a <= z0 ? foot[0] : -SILL.under, b >= z1 ? foot[1] : -SILL.under);
      out.push({ group: 'wood+', geo: trodden(ownBoard(g, alongX, rnd(40 + i)), o, scaleRgb(tone, i ? 0.8 : 0.68)) });
    }
  } else {
    const flesh = kits[0].wall === 'flesh';
    const edge = (x: number, s: 1 | -1): number => (reach[s < 0 ? 0 : 1]! >= whole ? 0.26 + 0.12 * Math.sin(x * 2.9 + f.seed + s) + 0.09 * Math.sin(x * 7.3 + f.seed * 1.7 * s) : reach[s < 0 ? 0 : 1]!);
    const xs = Array.from({ length: 13 }, (_, i) => -half - 0.02 + ((2 * half + 0.04) * i) / 12);
    const band = skin(f, [...xs.map((x) => [x, Math.min(whole, edge(x, 1))] as const), ...[...xs].reverse().map((x) => [x, -Math.min(whole, edge(x, -1))] as const)], 0.016, 0.003);
    out.push({ group: `${kits[0].floor}+` as Group, geo: tint(worldUv(band, at), scaleRgb(tone, 0.84)) });
    const stones = 5 + Math.floor(rnd(1) * 3);
    for (let i = 0; i < stones; i++) {
      const cx = -half + 0.2 + ((2 * half - 0.4) * (i + 0.5 + (rnd(40 + i) - 0.5) * 0.2)) / stones;
      const r = Math.min(0.34, (half / stones) * (0.7 + 0.13 * rnd(50 + i))); // (no two of them meet: their heads would lie in one plane)
      const cz = Math.min(z1 - r * 0.8, Math.max(z0 + r * 0.8, (i % 2 ? 1 : -1) * (0.05 + 0.13 * rnd(60 + i))));
      const sides = 6 + (i % 2);
      const outline = Array.from({ length: sides }, (_, k) => { const a = -(k / sides) * Math.PI * 2 + rnd(70 + i) * 6; const q = r * (0.78 + 0.3 * rnd(80 + i * 9 + k)); return [cx + Math.cos(a) * q, Math.min(z1, Math.max(z0, cz + Math.sin(a) * q * 0.85))] as const; });
      out.push({ group: flesh ? 'flesh+' : 'rock+', geo: tint(worldUv(skin(f, outline, 0.022 + 0.012 * rnd(90 + i), -0.02), at), scaleRgb(tone, flesh ? 1.1 : 1.05 + 0.2 * rnd(100 + i))) });
    }
  }
  return out;
}

/** Earth carried from the floor on side `s` over a sill's edge and a little way across it, in lobes, thinning to nothing. */
function carried(f: Frame, s: 1 | -1, reach: number, kit: DungeonKit, tone: Rgb, worn: Height, at: { x: number; z: number }): Sill[] {
  const half = DUNGEON.door / 2;
  const n = 16;
  const pos: number[] = [];
  const line = (i: number): [number, number, number][] => {
    const x = -half - 0.02 + ((2 * half + 0.04) * i) / n;
    const over = 0.08 + 0.15 * (0.5 + 0.5 * Math.sin(x * 3.7 + f.seed)) + 0.09 * (0.5 + 0.5 * Math.sin(x * 9.1 + f.seed * 2.3)); // how far across the stone it lies here
    const h = worn(x, 0);
    return [[x, 0.004, s * (reach + 0.0)], [x, h + 0.004, s * (reach - 0.05)], [x, h + 0.007, s * (reach - 0.05 - over * 0.6)], [x, h - 0.002, s * (reach - 0.05 - over)]];
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [line(i), line(i + 1)];
    for (let k = 0; k + 1 < a.length; k++) {
      const q = s > 0 ? [a[k]!, b[k]!, b[k + 1]!, a[k]!, b[k + 1]!, a[k + 1]!] : [a[k]!, b[k + 1]!, b[k]!, a[k]!, a[k + 1]!, b[k + 1]!];
      for (const p of q) pos.push(...f.put(...p));
    }
  }
  return [{ group: `${kit.floor}+` as Group, geo: tint(worldUv(solid(pos), at), scaleRgb(tone, 0.8)) }];
}
