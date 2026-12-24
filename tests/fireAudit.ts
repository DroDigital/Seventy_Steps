/**
 * Where every flame stands (2026-12-22): for each flame of a light (render/fireSeat.ts), what lies right under its foot and what is drawn across it, by a ray down
 * and a ray up its middle through the triangles about it. A flame that hangs over its bowl, burns under it or inside its stone is a fault, and so is one that is
 * seen from no side: an engine's lamp was an egg of light, solid, with its flame inside (2026-12-23).
 */
import * as THREE from 'three';
import { connected } from '../src/render/cutAway';
import { bedOf, burnsAt, footOf, layFlames } from '../src/render/fireSeat';
import { lightSeed } from '../src/render/stairLights';
import type { LightSpot } from '../src/render/worldLights';
import type { Soup } from './planeAudit';

export interface FireFault { how: 'hangs' | 'covered' | 'buried' | 'shut in'; burns: string; by: number; at: readonly [number, number, number]; light: LightSpot }

/** Of the triangles of `soups` near one of `spots` (within `about` metres of it), looked up by the metre of ground they lie over: the heights at which they cross a vertical, between `lo` and `hi`; and how near one comes to a point. */
function columns(soups: readonly Soup[], spots: readonly { x: number; z: number; about: number }[]): { crossings: (x: number, z: number, lo: number, hi: number) => number[]; nearest: (x: number, y: number, z: number) => number } {
  const key = (i: number, k: number): number => i * 65536 + k;
  const cells = new Map<number, { p: Float64Array; i: number }[]>();
  for (const s of spots) for (let i = -s.about; i <= s.about; i++) for (let k = -s.about; k <= s.about; k++) cells.set(key(Math.floor(s.x) + i, Math.floor(s.z) + k), []);
  const [x0, x1] = [Math.min(...spots.map((s) => s.x - s.about - 1)), Math.max(...spots.map((s) => s.x + s.about + 1))];
  for (const { p } of soups) {
    for (let i = 0; i < p.length; i += 9) {
      const [lx, hx] = [Math.min(p[i]!, p[i + 3]!, p[i + 6]!), Math.max(p[i]!, p[i + 3]!, p[i + 6]!)];
      if (hx < x0 || lx > x1) continue;
      const [lz, hz] = [Math.min(p[i + 2]!, p[i + 5]!, p[i + 8]!), Math.max(p[i + 2]!, p[i + 5]!, p[i + 8]!)];
      for (let a = Math.floor(lx); a <= Math.floor(hx); a++) for (let b = Math.floor(lz); b <= Math.floor(hz); b++) cells.get(key(a, b))?.push({ p, i });
    }
  }
  const nearest = (x: number, y: number, z: number): number => {
    let best = Infinity;
    const tri = new THREE.Triangle();
    const [at, to] = [new THREE.Vector3(x, y, z), new THREE.Vector3()];
    for (const { p, i } of cells.get(key(Math.floor(x), Math.floor(z))) ?? []) {
      tri.a.fromArray(p, i);
      tri.b.fromArray(p, i + 3);
      tri.c.fromArray(p, i + 6);
      best = Math.min(best, tri.closestPointToPoint(at, to).distanceTo(at));
    }
    return best;
  };
  const crossings = (x: number, z: number, lo: number, hi: number): number[] => {
    const out: number[] = [];
    for (const { p, i } of cells.get(key(Math.floor(x), Math.floor(z))) ?? []) {
      const [ax, az, bx, bz, cx, cz] = [p[i]!, p[i + 2]!, p[i + 3]!, p[i + 5]!, p[i + 6]!, p[i + 8]!];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
      const y = u * p[i + 1]! + v * p[i + 4]! + (1 - u - v) * p[i + 7]!;
      if (y >= lo && y <= hi) out.push(y);
    }
    return out;
  };
  return { crossings, nearest };
}

/** What a flame is seen through: the panes and chimneys of lamps. */
const CLEAR = /glass|pane|liquid/;

/** From how many of sixteen sides some of a flame `wide` to either side of (x, y, z) is seen from `far` metres (its middle may be the pole a pyre burns about). */
function seenFrom(soups: readonly Soup[], x: number, y: number, z: number, wide: number, far: number): number {
  const [ray, tri, hit] = [new THREE.Ray(new THREE.Vector3(x, y, z)), new THREE.Triangle(), new THREE.Vector3()];
  const near: THREE.Triangle[] = [];
  const reach = far + wide;
  const box = new THREE.Box3(new THREE.Vector3(x - reach, y - 0.01, z - reach), new THREE.Vector3(x + reach, y + 0.01, z + reach));
  for (const { p, tex } of soups) {
    if (CLEAR.test(tex)) continue;
    for (let i = 0; i < p.length; i += 9) {
      if (Math.max(p[i + 1]!, p[i + 4]!, p[i + 7]!) < box.min.y || Math.min(p[i + 1]!, p[i + 4]!, p[i + 7]!) > box.max.y) continue;
      if (Math.max(p[i]!, p[i + 3]!, p[i + 6]!) < box.min.x || Math.min(p[i]!, p[i + 3]!, p[i + 6]!) > box.max.x) continue;
      if (Math.max(p[i + 2]!, p[i + 5]!, p[i + 8]!) < box.min.z || Math.min(p[i + 2]!, p[i + 5]!, p[i + 8]!) > box.max.z) continue;
      tri.a.fromArray(p, i);
      tri.b.fromArray(p, i + 3);
      tri.c.fromArray(p, i + 6);
      near.push(tri.clone());
    }
  }
  return [...Array(16).keys()].filter((k) => {
    const a = (k / 16) * Math.PI * 2 + 0.07;
    ray.direction.set(Math.cos(a), 0, Math.sin(a));
    return [0, -1, 1].some((side) => {
      ray.origin.set(x - Math.sin(a) * side * wide, y, z + Math.cos(a) * side * wide);
      return !near.some((t) => ray.intersectTriangle(t.a, t.b, t.c, false, hit) && hit.distanceTo(ray.origin) < far);
    });
  }).length;
}

/** The flames of `spots` that nothing holds, or that something is drawn across, or that are seen from no side `far` metres off. */
export function fireFaults(spots: readonly LightSpot[], soups: readonly Soup[], far = 0.5): FireFault[] {
  const faults: FireFault[] = [];
  if (!spots.length) return faults;
  const { crossings, nearest } = columns(soups, spots.flatMap((s) => [{ x: s.x, z: s.z, about: Math.ceil(1.4 * bedOf(s).reach) + 1 }, ...(s.wicks ?? []).map(([x, , z]) => ({ x, z, about: 1 }))]));
  for (const light of spots) {
    const bed = bedOf(light);
    if (bed.reach > 0 && light.flame !== 0) { // (2026-12-23) its coals are seen: a solid bowl's own top, drawn over them, hides them all (coals with no flame are a censer's: its lid is over them, and they are seen from the side)
      const top = (r: number): number => footOf(light) - 0.12 * bed.reach + (1 - r * r) * bed.heap * bed.reach + 0.07 * bed.reach; // (as emberBed.ts heaps them, and a lump on that)
      const over = [...Array(16).keys()].map((k) => {
        const [a, r] = [(k / 16) * Math.PI * 2 + 0.05, k % 2 ? 0.35 : 0.7];
        return Math.max(0, ...crossings(light.x + Math.cos(a) * r * bed.reach, light.z + Math.sin(a) * r * bed.reach, top(r) + 0.005, top(r) + 0.12 + 0.3 * bed.reach).map((y) => y - top(r)));
      });
      if (over.filter((d) => d > 0).length > 10) faults.push({ how: 'buried', burns: 'bed', by: Math.max(...over), at: [light.x, footOf(light), light.z], light });
    }
    const burns = burnsAt(light);
    if (!burns) continue;
    let first = true;
    layFlames(light, light.flame ?? 1, lightSeed(light), (x, y, z, h, form) => {
      const main = first;
      first = false;
      if (main && !seenFrom(soups, x, y + 0.45 * h, z, 0.16 * h, far)) faults.push({ how: 'shut in', burns, by: far, at: [x, y, z], light });
      if (burns === 'hearth' && !main && form === 'torch') return true; // (the flames about a hearth's middle lie on its coals)
      if (burns === 'torch' && light.wicks) { // a tongue licks out of what burns, a leaning log's flank as well as a crack in the ground: it is at it, and about it
        const off = nearest(x, y, z);
        if (off > 0.13) faults.push({ how: 'hangs', burns, by: off, at: [x, y, z], light });
        return true;
      }
      const slack = Math.max(0.045, 0.09 * h);
      // (a wick, a crack between two stones or a coal's edge is thinner than a ray: five down, and the best of them)
      const spread = form === 'wick' ? 0.012 : 0.03;
      const under = [[0, 0], [spread, 0], [-spread, 0], [0, spread], [0, -spread]].flatMap(([dx, dz]) => crossings(x + dx!, z + dz!, y - 3, y + slack));
      const foot = bed.reach > 0 ? y - 0.12 * bed.reach : y; // (what a hearth stands on is its coals)
      const gap = foot - Math.max(foot - 3, ...under);
      // coals heaped level with a bowl's rim are held by it, however deep the bowl is under them
      const held = bed.reach > 0 && [...Array(12).keys()].filter((k) => {
        const a = (k / 12) * Math.PI * 2 + 0.05;
        return [0.9, 1.05, 1.2, 1.35].some((r) => crossings(x + Math.cos(a) * bed.reach * r, z + Math.sin(a) * bed.reach * r, foot - 0.05 - 0.15 * bed.reach, foot + 0.6 * bed.reach + 0.1).length > 0);
      }).length >= 9;
      if (gap > slack && !held) faults.push({ how: 'hangs', burns, by: gap, at: [x, y, z], light });
      if (form !== 'wick') {
        const lid = Math.min(...crossings(x + 0.003, z + 0.002, y + slack, y + 0.6 * h));
        if (Number.isFinite(lid)) faults.push({ how: 'covered', burns, by: lid - footOf(light), at: [x, y, z], light });
      }
      return true;
    });
  }
  return faults;
}

/**
 * What hangs from over itself, swings and shines, with no flame in it: a lamp made of a lump of light (Tsath's seven, 2026-12-23). `groups` is a dungeon as it is
 * drawn (`dungeonPieces`): what moves carries its pivot and its swing.
 */
export function unlitLamps(groups: ReadonlyMap<string, readonly THREE.BufferGeometry[]>, spots: readonly LightSpot[]): string[] {
  const out: string[] = [];
  for (const [key, geos] of groups) {
    if (!/^(glow|shine)/.test(key) || !key.endsWith('~')) continue;
    for (const geo of geos) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      const [p, pivot, move] = ['position', 'aPivot', 'aMove'].map((n) => g.getAttribute(n)!);
      const root = connected(p!.count / 3, p!.array);
      const lumps = new Map<number, THREE.Box3>();
      const at = new THREE.Vector3();
      for (let i = 0; i < p!.count; i++) {
        const t = root[Math.floor(i / 3)]!;
        (lumps.get(t) ?? lumps.set(t, new THREE.Box3()).get(t)!).expandByPoint(at.fromBufferAttribute(p!, i));
      }
      for (const [t, box] of lumps) {
        const [size, mid] = [box.getSize(new THREE.Vector3()), box.getCenter(new THREE.Vector3())];
        const [big, thin] = [Math.max(size.x, size.y, size.z), Math.min(size.x, size.y, size.z)];
        if (!move!.getY(t * 3) || pivot!.getY(t * 3) < mid.y + 0.25 || big < 0.12 || thin < 0.2 * big) continue;
        if (!spots.some((s) => (burnsAt(s) || bedOf(s).reach > 0) && Math.hypot(s.x - mid.x, footOf(s) - mid.y, s.z - mid.z) < 0.6 + big)) out.push(`${key} ${big.toFixed(2)} m at ${mid.toArray().map((v) => v.toFixed(1)).join(' ')}`);
      }
    }
  }
  return out;
}
