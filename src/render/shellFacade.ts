/**
 * A house-kit dungeon's outer walls as a house of its town (2026-11-29): its walls faced outside with the clapboard, brick or
 * stone the town's own houses wear (inside they keep their kit's), a plinth at their foot and boards at their corners,
 * windows in two rows (framed, a sill under each, some shuttered, some boarded, a few lit) and a hood over its door. Everything
 * stands off the wall's face, so the wall and its collider are as they were. Pure geometry: data/dungeonShells.ts says what.
 */

import type * as THREE from 'three';
import { hash2 } from '../core/rng';
import type { HouseShell } from '../data/dungeonShells';
import { DUNGEON } from '../data/tuning';
import type { BoxPart } from '../world/dungeonParts';
import type { BankEnd } from '../world/moundBanks';
import { outerFace } from '../world/moundBanks';
import { DIRS } from '../world/worldMap';
import { box } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import { twoSided } from './shellRoofs';
import type { ShellPiece } from './dungeonShell';

const CLAD = 0.14; // the facing's distance off the wall's face
const DARK_PANE: Rgb = [0.07, 0.07, 0.08];
const LIT_PANE: Rgb = [0.46, 0.34, 0.18];
const BOARD: Rgb = [0.5, 0.44, 0.36];
const SHUTTER: Rgb = [0.3, 0.33, 0.3];

/** A frame to stand things on an outer wall: `a` along it, `o` out from its face, `y` up. */
export interface WallFrame {
  alongX: boolean;
  face: number;
  sign: number; // the way out
  a0: number;
  a1: number;
  y0: number; // the wall's foot
  y1: number; // its top
}

export function wallFrame(p: BoxPart): WallFrame {
  const n = DIRS[p.outer!];
  const alongX = n.z !== 0;
  return { alongX, face: outerFace(p), sign: alongX ? n.z : n.x, a0: alongX ? p.min.x : p.min.z, a1: alongX ? p.max.x : p.max.z, y0: p.min.y, y1: p.max.y };
}

/** A box on a wall: centred `a` along, `o` out (its middle), `y` up; `la` long, `lo` deep, `h` high. */
export function onWall(f: WallFrame, a: number, o: number, y: number, la: number, lo: number, h: number, c: Rgb): THREE.BufferGeometry {
  const out = f.face + f.sign * o;
  return f.alongX ? box(la, h, lo, a, y, out, c) : box(lo, h, la, out, y, a, c);
}

/** A flat face over a stretch of wall, `o` off it, two-sided. */
function sheet(f: WallFrame, a0: number, a1: number, y0: number, y1: number, o: number, c: Rgb, metres: number): THREE.BufferGeometry {
  const at = (a: number, y: number): number[] => (f.alongX ? [a, y, f.face + f.sign * o] : [f.face + f.sign * o, y, a]);
  return twoSided([...at(a0, y0), ...at(a1, y0), ...at(a1, y1), ...at(a0, y0), ...at(a1, y1), ...at(a0, y1)], c, metres);
}

/** The places for windows along a stretch, `margin` from its ends, about `step` apart. */
export function windowSlots(a0: number, a1: number, margin = 1.5, step = 3.4): number[] {
  const len = a1 - a0 - 2 * margin;
  if (len < 0) return [];
  const n = Math.floor(len / step) + 1;
  const gap = n > 1 ? len / (n - 1) : 0;
  return Array.from({ length: n }, (_, k) => (n > 1 ? a0 + margin + k * gap : (a0 + a1) / 2));
}

/** One window on a wall, its middle at `a` along and `y` up, `w` wide and `h` high. */
export function windowAt(f: WallFrame, a: number, y: number, w: number, h: number, look: HouseShell, seed: number, out: ShellPiece[], base = CLAD): void {
  const trim = look.trim;
  const roll = hash2(seed, Math.round(a * 7), Math.round(y * 5));
  const boarded = roll < look.boarded;
  const lit = !boarded && hash2(seed, Math.round(a * 3), 71 + Math.round(y)) < look.lit;
  const t = 0.15; // the frame's width
  out.push({ texture: lit ? 'glow+' : 'cloth+', geo: onWall(f, a, base + 0.03, y, w, 0.04, h, lit ? LIT_PANE : DARK_PANE) });
  for (const geo of [
    onWall(f, a - (w + t) / 2, base + 0.08, y, t, 0.14, h + 2 * t, trim),
    onWall(f, a + (w + t) / 2, base + 0.08, y, t, 0.14, h + 2 * t, trim),
    onWall(f, a, base + 0.08, y + (h + t) / 2, w + 2 * t, 0.16, t, trim),
    onWall(f, a, base + 0.12, y - (h + t) / 2, w + 3 * t, 0.24, t * 0.9, scaleRgb(trim, 0.9)), // the sill
    onWall(f, a, base + 0.06, y, 0.07, 0.08, h, trim), // the sash's middle bar
  ]) out.push({ texture: 'wood+', geo });
  if (boarded) {
    for (let k = 0; k < 3; k++) out.push({ texture: 'wood+', geo: onWall(f, a, base + 0.2, y - h * 0.32 + k * h * 0.32, w + 0.5, 0.05, 0.26, scaleRgb(BOARD, 0.85 + 0.25 * hash2(seed, k, Math.round(a * 11)))) });
  } else if (hash2(seed, Math.round(a * 13), Math.round(y * 3)) < look.shutters) {
    for (const s of [-1, 1]) out.push({ texture: 'wood+', geo: onWall(f, a + s * (w / 2 + t + 0.32), base + 0.05, y, 0.58, 0.06, h + 0.2, scaleRgb(SHUTTER, 0.8 + 0.3 * hash2(seed, s, 5))) });
  }
}

/** A house room's outer wall dressed: its facing, its plinth, a board at each corner it turns, and its windows in two rows. */
export function dressWall(p: BoxPart, ends: readonly [BankEnd, BankEnd], look: HouseShell, seed: number): ShellPiece[] {
  const f = wallFrame(p);
  const out: ShellPiece[] = [];
  const corner = (e: BankEnd): number => (e === 'corner' ? CLAD : 0);
  const [a0, a1] = [f.a0 - corner(ends[0]), f.a1 + corner(ends[1])];
  const cladTex = look.clad === 'stone' ? 'stone' : look.clad;
  out.push({ texture: cladTex, geo: sheet(f, a0, a1, f.y0 - 0.3, f.y1, CLAD, look.cladTint, look.clad === 'clapboard' ? 2 : look.clad === 'wood' ? 3 : 2) });
  if (look.clad !== 'stone') out.push({ texture: 'stone+', geo: onWall(f, (a0 + a1) / 2, CLAD + 0.08, f.y0 + 0.15, a1 - a0 + 0.3, 0.2, 1.1, [0.5, 0.5, 0.5]) });
  for (const [e, a] of [[ends[0], f.a0], [ends[1], f.a1]] as const) {
    if (e !== 'corner') continue;
    out.push({ texture: look.clad === 'stone' || look.clad === 'brick' ? 'stone+' : 'wood+', geo: onWall(f, a, CLAD + 0.05, (f.y0 + f.y1) / 2, 0.42, 0.3, f.y1 - f.y0 + 0.2, look.clad === 'brick' ? [0.7, 0.68, 0.64] : look.trim) });
  }
  if (f.y1 - f.y0 < 3.5) return out;
  const rows = f.y1 - f.y0 >= DUNGEON.height - 0.5 ? [f.y0 + 2.2, f.y0 + 4.55] : [f.y0 + 2.2];
  for (const a of windowSlots(f.a0, f.a1)) {
    for (const y of rows) if (hash2(seed, Math.round(a * 5), Math.round(y * 9)) < look.windows) windowAt(f, a, y, 1.05, y < f.y0 + 3 ? 1.7 : 1.45, look, seed, out);
  }
  return out;
}

/** Over a house's way in (a lintel over its outer doorway): the facing over the lintel, pilasters either side and a hood. */
export function dressDoor(p: BoxPart, look: HouseShell, floor: number): ShellPiece[] {
  const f = wallFrame(p);
  const out: ShellPiece[] = [];
  const mid = (f.a0 + f.a1) / 2;
  const w = f.a1 - f.a0;
  const cladTex = look.clad === 'stone' ? 'stone' : look.clad;
  out.push({ texture: cladTex, geo: sheet(f, f.a0, f.a1, f.y0, f.y1, CLAD, look.cladTint, 2) });
  for (const s of [-1, 1]) out.push({ texture: 'wood+', geo: onWall(f, mid + s * (w / 2 + 0.28), CLAD + 0.12, (floor + f.y0) / 2 + 0.2, 0.42, 0.24, f.y0 - floor + 0.4, look.trim) });
  out.push({ texture: 'wood+', geo: onWall(f, mid, CLAD + 0.45, f.y0 + 0.45, w + 1.5, 0.9, 0.28, scaleRgb(look.trim, 0.9)) });
  out.push({ texture: 'shingle+', geo: onWall(f, mid, CLAD + 0.5, f.y0 + 0.72, w + 1.7, 1.05, 0.22, look.roof) });
  return out;
}
