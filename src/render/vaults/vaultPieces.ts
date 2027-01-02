/**
 * The raised roof of a boss hall as geometry (2026-12-25; data/hallVaults.ts, render/vaults/shape.ts): its webs and the walls under them in
 * the hall's own stone or in boards, its members, its windows, the piers that carry it up from the hall's pillars, the course that runs
 * round at the tops of its walls, and what has come down from it. Only the faces seen from under it are made. Render only.
 */

import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash2 } from '../../core/rng';
import type { DungeonKit } from '../../data/kits';
import { vaultKey, vaultNamed, type HallVault } from '../../data/hallVaults';
import { DUNGEON } from '../../data/tuning';
import { floorRange, kitOfRoom, roomPoint, type DungeonLayout, type RoomLayout } from '../../world/dungeonKit';
import type { Part } from '../../world/dungeonParts';
import { DIRS } from '../../world/worldMap';
import { tint } from '../meshKit';
import { scaleRgb, type Rgb } from '../palette';
import type { Group } from '../siteMaterials';
import { dripstone } from './cave';
import { memberGeometry } from './member';
import { panesOf } from './panes';
import { vaultShape, type P3, type Rib, type Skin, type VaultShape } from './shape';

/** The raised roof of a room, if it has one. */
export const vaultOf = (d: DungeonLayout, r: RoomLayout): HallVault | undefined => (kitOfRoom(d, r).roof !== 'open' ? vaultNamed(r.def) : undefined);

const PROUD = 0.04; // metres its upper walls stand in from the faces of the walls under them: a storey of the house beside it may go up in the same plane
const shapes = new Map<string, VaultShape>();
/** Its form. */
export function shapeOf(r: RoomLayout, vault: HallVault): VaultShape {
  const key = vaultKey(r.def);
  let s = shapes.get(key);
  if (!s) shapes.set(key, (s = vaultShape(vault, r.half - DUNGEON.wall / 2 - PROUD)));
  return s;
}

const WOOD: Rgb = [0.62, 0.5, 0.38];
const IRON: Rgb = [0.2, 0.21, 0.23];
const ROOT: Rgb = [0.3, 0.25, 0.18];
const FIRE: Rgb = [1, 0.36, 0.09];
const CREASE = 0.62; // radians: a web's faces that turn less than this into one another are one curve

/** The skins of one kind as one body. */
function skinned(skins: readonly Skin[], c: Rgb): THREE.BufferGeometry | null {
  if (!skins.length) return null;
  const [pos, uv, col]: [number[], number[], number[]] = [[], [], []];
  const face = (s: Skin, a: number, b: number, e: number): void => {
    const [p, q, r] = [s.pts[a]!, s.pts[b]!, s.pts[e]!];
    const [u, v] = [[q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]] as const;
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!] as const;
    if (Math.hypot(...n) < 1e-6) return;
    const front = n[0] * s.toward[0] + n[1] * s.toward[1] + n[2] * s.toward[2] > 0;
    for (const i of front ? [a, b, e] : [a, e, b]) {
      pos.push(...s.pts[i]!);
      uv.push(s.uv[i]![0] / 2, s.uv[i]![1] / 2);
      col.push(c[0] * s.k[i]!, c[1] * s.k[i]!, c[2] * s.k[i]!);
    }
  };
  for (const s of skins) for (let i = 1; i + 1 < s.pts.length; i++) face(s, 0, i, i + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return toCreasedNormals(geo, CREASE);
}

/** Every triangle of a body with no index wound the other way. */
function turnOver(geo: THREE.BufferGeometry): void {
  for (const a of Object.values(geo.attributes) as THREE.BufferAttribute[]) {
    const n = a.itemSize;
    for (let i = 0; i + 2 < a.count; i += 3) for (let k = 0; k < n; k++) {
      const [p, q] = [(i + 1) * n + k, (i + 2) * n + k];
      const was = a.array[p]!;
      a.array[p] = a.array[q]!;
      a.array[q] = was;
    }
  }
}

/** The piers from the hall's own pillars to its roof, and the course round the tops of its walls. */
function carried(d: DungeonLayout, r: RoomLayout, parts: readonly Part[], vault: HallVault, s: VaultShape): Rib[] {
  const ribs: Rib[] = [];
  const of = kitOfRoom(d, r).roof === 'beams' && !s.nave && !s.drum ? 'timber' : 'stone';
  const wooden = kitOfRoom(d, r).roof === 'beams';
  const a = DIRS[r.axis];
  for (const p of parts) {
    if (p.room !== r.index || p.shape !== 'cyl' || p.look !== 'pillar') continue;
    const [dx, dz] = [p.x - r.x, p.z - r.z];
    const [u, v] = [dx * a.z - dz * a.x, dx * a.x + dz * a.z];
    const reach = s.nave || s.drum ? (vault.aisle?.[0] ?? 6.2) + 0.35 : s.heightAt(u, v) + 0.1;
    if (reach < 5.6) continue;
    const wide = s.nave || s.drum ? 1.35 : of === 'timber' ? 0.62 : 1.1;
    ribs.push({ pts: [[u, v - wide / 2, 5.35], [u, v - wide / 2, reach]], wide, deep: wide, of, over: [0, -1, 0], k: 0.95 });
    if (of === 'timber' && reach > 8) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { // its braces
      const top = Math.min(reach, s.heightAt(u + x * 2.2, v + y * 2.2)) - 0.2;
      if (top > 7.4 && Math.max(Math.abs(u + x * 2.2), Math.abs(v + y * 2.2)) < s.half) ribs.push({ pts: [[u + x * 0.25, v + y * 0.25, top - 2.2], [u + x * 2.2, v + y * 2.2, top]], wide: 0.24, deep: 0.26, of, k: 0.88 });
    }
  }
  const e = s.half;
  for (const [p, q, over] of [[[-e, e], [e, e], [0, 1, 0]], [[-e, -e], [e, -e], [0, -1, 0]], [[e, -e], [e, e], [1, 0, 0]], [[-e, -e], [-e, e], [-1, 0, 0]]] as const) {
    if (vault.form === 'garret' && over[1] === 1) continue; // (her slanting wall is there)
    ribs.push({ pts: [[p[0], p[1], 6.02], [q[0], q[1], 6.02]], wide: 0.3, deep: 0.34, of: wooden ? 'timber' : 'stone', over: over as P3, k: 1.05 });
  }
  return ribs;
}

/** What has come down from it: a swamp's roots, the drip of a cave, or its spiders' work. */
function comeDown(vault: HallVault, s: VaultShape): { roots: Rib[]; webs: Skin[] } {
  const [roots, webs]: [Rib[], Skin[]] = [[], []];
  if (vault.hung === 'roots') for (let i = 0; i < 90; i++) {
    const [t, r0] = [hash2(i, 1, 77) * Math.PI * 2, i < 34 ? (vault.eye?.wide ?? 2) * (0.9 + 0.4 * hash2(i, 2, 77)) : 3 + 19 * Math.sqrt(hash2(i, 3, 77))];
    const [u, v] = [Math.sin(t) * r0, Math.cos(t) * r0];
    if (Math.max(Math.abs(u), Math.abs(v)) > s.half - 0.6) continue;
    const top = s.heightAt(u, v) + 0.1;
    const len = Math.min(top - 4.2, (i < 34 ? 3 : 1) + 3.4 * hash2(i, 4, 77));
    if (len < 0.5) continue;
    const pts = Array.from({ length: 6 }, (_, k): P3 => [u + 0.5 * (hash2(i, k, 78) - 0.5) * (k > 0 ? 1 : 0), v + 0.5 * (hash2(i, k, 79) - 0.5) * (k > 0 ? 1 : 0), top - (len * k) / 5]);
    for (let k = 0; k < 5; k++) roots.push({ pts: [pts[k]!, pts[k + 1]!], wide: 0.15 * (1 - k / 5.5), deep: 0.13 * (1 - k / 5.5), of: 'timber' });
  }
  return { roots, webs };
}

export interface VaultPiece { group: Group; geo: THREE.BufferGeometry }

/** The roof over `r`, in the world's frame. `shade`: the hall's own stone. */
export function* vaultPieces(d: DungeonLayout, r: RoomLayout, parts: readonly Part[], kit: DungeonKit, shade: Rgb): Generator<void, VaultPiece[]> {
  const vault = vaultOf(d, r);
  if (!vault) return [];
  const s = shapeOf(r, vault);
  yield;
  const own = vault.tint ? ([shade[0] * vault.tint[0], shade[1] * vault.tint[1], shade[2] * vault.tint[2]] as Rgb) : shade;
  const wooden = kit.roof === 'beams' && !s.drum;
  const web: Group = vault.web ?? (wooden ? 'wood' : kit.wall);
  const out: VaultPiece[] = [];
  const put = (group: Group, geo: THREE.BufferGeometry | null): void => void (geo && out.push({ group, geo }));
  const frosted = vault.form === 'glass';
  put(frosted ? 'faint' : web, skinned(s.skins.filter((k) => k.of === 'web'), frosted ? [0.62, 0.76, 0.86] : scaleRgb(web === 'wood' ? WOOD : own, 0.86)));
  put(kit.wall, skinned(s.skins.filter((k) => k.of === 'wall'), scaleRgb(own, 0.95)));
  if (vault.form === 'cave') for (const [i, p] of parts.entries()) if (p.room === r.index && p.shape === 'cyl' && p.look === 'pillar') { // its pillars grew there
    const [dx, dz, a] = [p.x - r.x, p.z - r.z, DIRS[r.axis]];
    const [u, v] = [dx * a.z - dz * a.x, dx * a.x + dz * a.z];
    put(web, skinned(dripstone(u, v, p.radius, s.heightAt(u, v), i), scaleRgb(own, 0.92)));
  }
  put('glow', skinned(s.skins.filter((k) => k.of === 'fire'), FIRE));
  yield;
  const panes = panesOf(vault, s);
  const { roots } = comeDown(vault, s);
  const stone: Group = kit.wall === 'marble' ? 'marble' : 'hewn';
  const tones: Record<Rib['of'], [Group, Rgb]> = { stone: [stone, own], timber: ['wood', WOOD], iron: ['iron+', IRON] };
  const lay = (ribs: readonly Rib[], tone?: Rgb): void => {
    for (const of of ['stone', 'timber', 'iron'] as const) {
      const [group, c] = tones[of];
      for (const rib of ribs) if (rib.of === of) {
        const g = memberGeometry(rib);
        const y = rib.pts.reduce((sum, p) => sum + p[2], 0) / rib.pts.length;
        put(group, tint(g, scaleRgb(tone ?? c, (rib.k ?? 1) * (1 - 0.25 * Math.min(1, Math.max(0, (y - 6) / 14))))));
      }
    }
  };
  lay(s.ribs);
  yield;
  if (vault.form !== 'cave') lay(carried(d, r, parts, vault, s)); // (nobody built that one)
  lay(panes.ribs);
  lay(roots, ROOT);
  for (const g of panes.glass) {
    const uv = g.pts.map((p) => [p[0] + p[1], p[2]] as const);
    put('glow', skinned([{ pts: g.pts, toward: g.toward, uv, k: g.pts.map(() => 1), of: 'web' }], [...g.tone]));
  }
  yield;
  const [ahead, floor] = [DIRS[r.axis], floorRange(r)[1]];
  const mid = roomPoint(r, 0, 0);
  const stand = new THREE.Matrix4().set(ahead.z, ahead.x, 0, mid.x, 0, 0, 1, floor, -ahead.x, ahead.z, 0, mid.z, 0, 0, 0, 1); // (u, v, h) to the world, as roomPoint
  for (const { geo } of out) {
    turnOver(geo.applyMatrix4(stand)); // (the hall's frame is left-handed to the world's)
    geo.userData.vault = r.index;
  }
  return out;
}

