/**
 * How a room's walls are dressed (2026-11-27, asked: "enhance procedural generation of dungeon walls and structures to ensure greater visual
 * diversity, even when constructed from the same material or within the same region"). Every wall of a kit had the one trim: a plinth, a
 * cornice and a pilaster every four metres (masonry), or posts (timber), or nothing. Now each room takes a motif of its own, drawn by its
 * dungeon and its place in it, so two rooms of one stone side by side are built differently: pilasters, a blind arcade, string courses,
 * raised panels, a wainscot, deep buttresses, niches, close ribs or a wall half fallen; posts, a wainscot of boards, braced or banded
 * timber; and on the bare kits a damp line, patched stone or shoring. And each room's floor, roof and pillars are a shade of their own (`roomShade`; not its walls, which meet another room's flush at a corner). All of it is
 * relief laid within the collision allowance on the two wall faces (DUNGEON.relief; a hall's mirror frame, hallWalls.ts, ends 3 cm past it). Render only (geometry by the slab builders it is given).
 */

import type * as THREE from 'three';
import { DUNGEON } from '../data/tuning';
import { hash2 } from '../core/rng';
import type { Rgb } from './palette';
import type { WashLook } from './wallWash';

export type WallMotif =
  | 'pilasters' | 'arcade' | 'courses' | 'panels' | 'dado' | 'buttress' | 'niches' | 'ribs' | 'ruined' // masonry
  | 'posts' | 'wainscot' | 'braced' | 'banded' // timber
  | 'bare' | 'damp' | 'patched' | 'shored'; // no trim

export const MOTIFS: Readonly<Record<'masonry' | 'timber' | 'none', readonly WallMotif[]>> = {
  masonry: ['pilasters', 'arcade', 'courses', 'panels', 'dado', 'buttress', 'niches', 'ribs', 'ruined'],
  timber: ['posts', 'wainscot', 'braced', 'banded'],
  none: ['bare', 'damp', 'patched', 'shored'],
};

/** Metres a bare kit's dressing (shoring, damp, patches) rises: a stair's wall stands above the roof of the room below it, and what rose further showed through that roof (tests/roofView.test.ts). */
export const BARE_REACH = 3.4;

const seedOf = (id: string): number => [...id].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7);

/** The motif of room `room` of dungeon `id`, of a kit trimmed `trim`: by its dungeon and its place, a step along the list from the room before. */
export function wallMotifOf(id: string, room: number, trim: 'masonry' | 'timber' | 'none'): WallMotif {
  const list = MOTIFS[trim];
  const start = Math.floor(hash2(seedOf(id), 0, 41) * list.length);
  const step = 1 + Math.floor(hash2(seedOf(id), room, 43) * (list.length - 1)); // never the motif of the room before it in the list
  return list[(start + room * step) % list.length]!;
}

/** A room's own shade of its kit's stone: a little lighter or darker, warmer or cooler. */
export function roomShade(c: Rgb, id: string, room: number): Rgb {
  const k = 0.84 + 0.28 * hash2(seedOf(id), room, 47);
  const w = (hash2(seedOf(id), room, 53) - 0.5) * 0.12;
  return [Math.min(1, c[0] * k * (1 + w)), Math.min(1, c[1] * k), Math.min(1, c[2] * k * (1 - w))];
}

/** What a motif is laid with: slabs along the wall (`l` long, `t` through, `hh` high, its middle at `y`, `tt` along from the wall's middle, a tone of the trim's colour), and a recess's dark. */
export interface MotifKit {
  len: number;
  thick: number;
  h: number; // the wall's height that is dressed
  base: number; // its foot
  seed: number;
  slab: (l: number, t: number, hh: number, y: number, tt: number, tone: number) => THREE.BufferGeometry;
  tilt?: (l: number, t: number, hh: number, y: number, tt: number, tone: number, angle: number) => THREE.BufferGeometry; // a brace, leaned
  /** A crack down both faces of the wall between two heights, about `tt` along (2026-12-23: render/wallCracks.ts). */
  crack?: (from: number, to: number, tt: number, seed: number) => THREE.BufferGeometry[];
  cut?: boolean; // the wall is truly cut for its niches (2026-12-12: render/wallOpenings.ts), which its builder frames itself
  /** A stain worked into both faces of the wall, `rx` by `ry` (half-sizes) about (`tt`, `y`), toward a tone of its stone (render/wallWash.ts): its builder lays them once all are named, as one. */
  stain?: (rx: number, ry: number, y: number, tt: number, tone: number, seed: number, look: WashLook) => void;
}

/**
 * Where a wall `len` long, dressed `h` high from `y0`, has its niches: each one's middle along the wall, and the foot and head of one
 * that is only a dark panel (a wall too thin to cut). A cut niche stands on the floor before its own face, its sill `NICHE.sill` over
 * it and its head `NICHE.head` (siteMeshes.ts `nicheSpots`: a wall's foot may lie metres under a raised room's floor); its opening is
 * `NICHE.half` to either side of its middle, wider than its frame's inner faces, so the cut's edges lie within the frame's stone and
 * the frame is the niche's reveal.
 */
export const NICHE = { gap: 4.2, half: 0.6, least: 0.15, most: 0.3, sill: 0.9, head: 2.35, tall: 1.2, short: 3.2 } as const;
/** Where along a cut wall's face `len` long its niches stand, from the face's middle: one in a short face, else one every `NICHE.gap` or so. */
export function nicheStops(len: number): number[] {
  if (len < NICHE.short) return [];
  const n = Math.max(2, Math.round(len / NICHE.gap));
  return Array.from({ length: n - 1 }, (_, i) => -len / 2 + ((i + 1) * len) / n);
}
export function nicheCuts(len: number, h: number, y0: number): { t: number; lo: number; hi: number }[] {
  const n = Math.max(1, Math.round(len / NICHE.gap));
  const out: { t: number; lo: number; hi: number }[] = [];
  for (let i = 1; i < n; i++) out.push({ t: -len / 2 + (i * len) / n, lo: y0 + 0.9, hi: y0 + Math.min(h - 0.4, 2.8) });
  return out;
}

/** The pieces of a motif along one wall (its plinth and cornice are the kit's, laid apart). */
export function motifPieces(m: WallMotif, k: MotifKit): THREE.BufferGeometry[] {
  const { len, thick: T, h, base: y0, seed, slab } = k;
  const out: THREE.BufferGeometry[] = [];
  const every = (gap: number, f: (t: number, i: number) => void): void => {
    const n = Math.max(1, Math.round(len / gap));
    for (let i = 1; i < n; i++) f(-len / 2 + (i * len) / n, i);
  };
  const rnd = (i: number, salt: number): number => hash2(seed, i, salt);
  switch (m) {
    case 'pilasters':
      every(4, (t) => out.push(slab(0.5, T + 0.3, h - 0.3, y0 + (h - 0.3) / 2, t, 0.92)));
      break;
    case 'arcade': // pilasters, a band over them, and the arches' heads stepped between
      every(4.6, (t) => out.push(slab(0.6, T + 0.34, h * 0.62, y0 + h * 0.31, t, 0.9)));
      out.push(slab(len, T + 0.3, 0.3, y0 + h * 0.62 + 0.15, 0, 0.86));
      every(2.3, (t, i) => i % 2 === 1 && out.push(slab(1.8, T + 0.22, 0.22, y0 + h * 0.62 - 0.11, t, 0.82), slab(1.1, T + 0.22, 0.2, y0 + h * 0.62 - 0.32, t, 0.82)));
      break;
    case 'courses': // two string courses, the lower a little deeper
      out.push(slab(len, T + 0.22, 0.18, y0 + 1.25, 0, 0.84), slab(len, T + 0.16, 0.14, y0 + h * 0.74, 0, 0.88));
      break;
    case 'panels': // a raised frame between thin pilasters
      every(3.6, (t) => out.push(slab(0.36, T + 0.24, h - 0.3, y0 + (h - 0.3) / 2, t, 0.92)));
      every(1.8, (t, i) => {
        if (i % 2 === 0) return;
        const [lo, hi] = [y0 + 0.8, y0 + Math.min(h - 0.5, 3)];
        out.push(slab(2.4, T + 0.14, 0.1, lo, t, 0.8), slab(2.4, T + 0.14, 0.1, hi, t, 0.8), slab(0.1, T + 0.14, hi - lo, (lo + hi) / 2, t - 1.15, 0.8), slab(0.1, T + 0.14, hi - lo, (lo + hi) / 2, t + 1.15, 0.8));
      });
      break;
    case 'dado': // a wainscot of darker stone to the hip, and a rail on it
      out.push(slab(len, T + 0.12, 1.1, y0 + 0.55, 0, 0.72), slab(len, T + 0.24, 0.12, y0 + 1.16, 0, 0.9));
      break;
    case 'buttress': // few, deep, stepped
      every(6, (t) => out.push(slab(0.9, T + 2 * DUNGEON.relief, h * 0.45, y0 + h * 0.225, t, 0.88), slab(0.75, T + 0.26, h * 0.4, y0 + h * 0.65, t, 0.9)));
      break;
    case 'niches': // a framed niche, its back dark
      if (k.cut) break; // (2026-12-12: a cut wall's niches are framed face by face where they stand, siteMeshes.ts)
      for (const { t, lo, hi } of nicheCuts(len, h, y0)) {
        out.push(slab(1.1, T + 0.06, hi - lo, (lo + hi) / 2, t, 0.35)); // (a wall too thin to cut: its niche's back is a dark panel, as all were)
        out.push(slab(0.18, T + 0.26, hi - lo + 0.2, (lo + hi) / 2, t - 0.62, 0.9), slab(0.18, T + 0.26, hi - lo + 0.2, (lo + hi) / 2, t + 0.62, 0.9), slab(1.44, T + 0.3, 0.2, hi + 0.1, t, 0.86), slab(1.3, T + 0.3, 0.12, lo - 0.06, t, 0.86));
      }
      break;
    case 'ribs':
      every(1.6, (t) => out.push(slab(0.16, T + 0.18, h - 0.3, y0 + (h - 0.3) / 2, t, 0.94)));
      break;
    case 'ruined': // pilasters broken off at their own heights, and cracks down the face
      every(4, (t, i) => {
        const hh = (h - 0.3) * (0.35 + 0.65 * rnd(i, 3));
        out.push(slab(0.5, T + 0.3, hh, y0 + hh / 2, t, 0.92));
      });
      every(2.7, (t, i) => {
        const [half, mid] = [(h * (0.3 + 0.4 * rnd(i, 7))) / 2, y0 + h * (0.45 + 0.2 * rnd(i, 9))];
        if (rnd(i, 5) < 0.6 && k.crack) out.push(...k.crack(mid - half, mid + half, t + 0.6, seed + i));
      });
      break;
    case 'posts':
      every(4, (t) => out.push(slab(0.3, T + 0.3, h - 0.3, y0 + (h - 0.3) / 2, t, 0.92)));
      break;
    case 'wainscot': // boards to the hip, a rail and a few posts
      every(0.55, (t) => out.push(slab(0.5, T + 0.08, 1.05, y0 + 0.53, t, rnd(Math.round(t * 10), 11) < 0.5 ? 0.86 : 0.94)));
      out.push(slab(len, T + 0.18, 0.1, y0 + 1.1, 0, 0.8));
      every(5, (t) => out.push(slab(0.26, T + 0.26, h - 0.3, y0 + (h - 0.3) / 2, t, 0.9)));
      break;
    case 'braced': // posts with a brace leaned between each pair
      every(3.4, (t, i) => {
        out.push(slab(0.3, T + 0.3, h - 0.3, y0 + (h - 0.3) / 2, t, 0.92));
        if (k.tilt && i % 2 === 1) out.push(k.tilt(2.4, T + 0.22, 0.16, y0 + h * 0.45, t + 1.7, 0.86, (i % 4 === 1 ? 1 : -1) * 0.75));
      });
      break;
    case 'banded': // posts and two rails across them
      every(3.2, (t) => out.push(slab(0.28, T + 0.3, h - 0.3, y0 + (h - 0.3) / 2, t, 0.92)));
      out.push(slab(len, T + 0.2, 0.16, y0 + 1.2, 0, 0.86), slab(len, T + 0.2, 0.16, y0 + h * 0.7, 0, 0.86));
      break;
    case 'bare':
      break;
    case 'damp': // the tide line of the damp, and runs of it down the face (2026-12-14: worked into the stone, no longer a darker slab laid on it)
      if (!k.stain) break;
      every(1.4, (t, i) => k.stain!(0.9 + 0.5 * rnd(i, 31), 0.55 + 0.3 * rnd(i, 37), y0 + 0.45, t + (rnd(i, 41) - 0.5) * 0.6, 0.58, seed + i, { strength: 0.6, foot: 0.7, rough: 0.6 }));
      every(2.2, (t, i) => rnd(i, 13) < 0.5 && k.stain!(0.16 + 0.1 * rnd(i, 43), h * 0.25, y0 + h * 0.25 + 0.6, t, 0.66, seed + i * 7, { strength: 0.45, foot: -0.5, rough: 0.3 }));
      break;
    case 'patched': // stone of another shade where it was mended (2026-12-14: in the stone's own face, no longer a slab of another tone laid on it)
      if (!k.stain) break;
      every(2.6, (t, i) => {
        const [w, hh] = [0.8 + 1.2 * rnd(i, 17), 0.6 + 1 * rnd(i, 19)];
        k.stain!(w / 2, hh / 2, y0 + 0.4 + (h - 1.2) * rnd(i, 23), t, rnd(i, 29) < 0.5 ? 0.74 : 1.16, seed + i * 3, { strength: 0.55, rough: 0.35 });
      });
      break;
    case 'shored': // props of timber set against the wall, a beam over them
      every(3, (t) => out.push(slab(0.24, T + 0.34, h - 0.4, y0 + (h - 0.4) / 2, t, 0.6)));
      out.push(slab(len, T + 0.3, 0.22, y0 + h - 0.5, 0, 0.6));
      break;
  }
  return out;
}
