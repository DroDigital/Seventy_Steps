/**
 * A mound-shelled dungeon as a barrow of its realm (2026-11-29: every mound was one grey heap of the same rock, a blob on any
 * land): its crown and the foot of its banks grown over with the realm's own ground, in the ground's own colour; at its mouth
 * a dolmen's two stones and their capstone; on its crown, by its dungeon (data/dungeonShells.ts `BARROW_CROWNS`), standing
 * stones, a ring of them about a great hall, or a cairn. Pure geometry.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import type { KitTexture } from '../data/kits';
import type { RegionDef } from '../data/regions';
import { DUNGEON } from '../data/tuning';
import type { RoomLayout } from '../world/dungeonKit';
import type { BoxPart } from '../world/dungeonParts';
import { tint } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import type { ShellPiece } from './dungeonShell';
import { onWall, wallFrame } from './shellFacade';

const OWN: readonly string[] = ['grass', 'sand', 'snow', 'dirt', 'gravel', 'leaves', 'rot', 'flesh'];

/** What a realm's barrow is grown over with: its ground's own texture and colour (stone and slab lands give bare rock; 2026-12-23: mud and water give earth, for the mud's pools do not stand on a slope). */
export function turfOf(region: RegionDef | undefined): { texture: KitTexture; tint: Rgb } {
  const b = region?.biome;
  if (!b) return { texture: 'rock', tint: [0.6, 0.6, 0.58] };
  const texture = (b.texture === 'mud' || b.texture === 'water' ? 'dirt' : OWN.includes(b.texture) ? b.texture : 'rock') as KitTexture;
  return { texture, tint: scaleRgb(b.tint as Rgb, 1.05) };
}

/** Roughens a stone: every corner pushed a little by where it is, so a box reads as a hewn block (its faces' shared corners move as one). */
function rough(g: THREE.BufferGeometry, amount: number, seed: number): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = Math.round(x * 10) * 7 + Math.round(y * 10) * 13 + Math.round(z * 10) * 29;
    p.setXYZ(i, x + (hash2(seed, k, 1) - 0.5) * amount, y + (hash2(seed, k, 2) - 0.5) * amount * 0.6, z + (hash2(seed, k, 3) - 0.5) * amount);
  }
  g.computeVertexNormals();
  return g;
}

/** A hewn stone `w` × `h` × `d`, its foot at (x, y, z), turned `turn` about the upright and leaning `lean`. */
function stone(w: number, h: number, d: number, x: number, y: number, z: number, turn: number, lean: number, c: Rgb, seed: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 1, 2, 1).translate(0, h / 2, 0);
  rough(g, Math.min(w, d) * 0.35, seed);
  g.rotateZ(lean).rotateY(turn).translate(x, y, z);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 0.5, uv.getY(i) * h * 0.5);
  return tint(g, c);
}

/** The dolmen at a barrow's mouth: two stones either side of the way in and a capstone over its lintel. */
export function portal(p: BoxPart, floor: number, c: Rgb, seed: number): ShellPiece[] {
  const f = wallFrame(p);
  const [a0, a1] = [f.a0, f.a1];
  const lintel = p.min.y;
  const jamb = lintel - floor + 0.5;
  const out: ShellPiece[] = [];
  for (const [a, k] of [[a0 - 0.6, 1], [a1 + 0.6, 2]] as const) {
    out.push({ texture: 'rock', geo: rough(onWall(f, a, 0.5, floor - 0.3 + jamb / 2, 1, 1.1, jamb, scaleRgb(c, 0.9 + 0.1 * hash2(seed, k, 9))), 0.18, seed + k) });
  }
  out.push({ texture: 'rock', geo: rough(onWall(f, (a0 + a1) / 2, 0.5, lintel + 0.2 + 0.5, a1 - a0 + 2.8, 1.5, 1, scaleRgb(c, 0.82)), 0.22, seed + 5) });
  return out;
}

/** What stands on a room's barrow: a few standing stones, a ring of them on a great hall's, or a cairn. */
export function crownStones(r: RoomLayout, top: number, height: (x: number, z: number) => number, c: Rgb, kind: 'stones' | 'cairn' | 'both' | 'none', seed: number): ShellPiece[] {
  if (kind === 'none') return [];
  const roll = (k: number): number => hash2(seed + r.i * 37, r.j * 11 + k, 97);
  if (roll(0) > (r.half > DUNGEON.cell ? 0.9 : 0.45)) return [];
  const out: ShellPiece[] = [];
  const stoneKind = kind === 'both' ? (roll(1) < 0.5 ? 'stones' : 'cairn') : kind;
  const at = (x: number, z: number): [number, number, number] => [r.x + x, top + height(x, z) - 0.5, r.z + z];
  if (stoneKind === 'cairn') {
    const [cx, cz] = [(roll(2) - 0.5) * r.half * 0.5, (roll(3) - 0.5) * r.half * 0.5];
    const [x, y, z] = at(cx, cz);
    for (let k = 0; k < 7; k++) {
      const ring = k < 4 ? 1 : k < 6 ? 0.55 : 0;
      const ang = k * 1.7 + roll(4) * 6;
      const s = 1.3 - ring * 0.2 - (k >= 6 ? 0.3 : 0);
      const g = new THREE.IcosahedronGeometry(s, 0).scale(1, 0.7, 1);
      rough(g, 0.3, seed + k);
      g.translate(x + Math.cos(ang) * ring * 1.2, y + 0.3 + (k >= 4 ? 0.8 : 0) + (k >= 6 ? 0.7 : 0), z + Math.sin(ang) * ring * 1.2);
      const uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i));
      out.push({ texture: 'rock', geo: tint(g, scaleRgb(c, 0.8 + 0.2 * hash2(seed, k, 13))) });
    }
    return out;
  }
  const ring = r.half > DUNGEON.cell; // a great hall's crown bears a ring
  const n = ring ? 7 + Math.floor(roll(5) * 4) : 1 + Math.floor(roll(5) * 3);
  const radius = ring ? r.half * 0.45 : r.half * 0.3;
  const [ox, oz] = ring ? [0, 0] : [(roll(6) - 0.5) * r.half * 0.4, (roll(7) - 0.5) * r.half * 0.4];
  for (let k = 0; k < n; k++) {
    const ang = (k / n) * Math.PI * 2 + roll(8) * 3;
    const d = ring ? radius : radius * hash2(seed, k, 17);
    const [x, y, z] = at(ox + Math.cos(ang) * d, oz + Math.sin(ang) * d);
    const h = (ring ? 3 : 2.4) + 1.6 * hash2(seed, k, 19);
    const fallen = hash2(seed, k, 23) < 0.15;
    out.push({ texture: 'rock', geo: stone(1 + 0.4 * hash2(seed, k, 29), h, 0.6 + 0.3 * hash2(seed, k, 31), x, y, z, ang + 1.57, fallen ? 1.35 : (hash2(seed, k, 37) - 0.5) * 0.3, scaleRgb(c, 0.75 + 0.25 * hash2(seed, k, 41)), seed + k) });
  }
  return out;
}
