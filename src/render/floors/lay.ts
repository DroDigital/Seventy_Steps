/**
 * The stones of a court's floor built (2026-12-25; plans.ts lays them out, data/courtFloors.ts says of what): each a slab with its edge worn round, its
 * own tone, height and lean, its foot under the land, so the joints between are the ground itself. A court's floor is stood in it as pieces, a square of
 * it each (world/courtPaving.ts), and is planned once for all of them. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../../core/rng';
import { COURT_FLOORS, type CourtFloor } from '../../data/courtFloors';
import { PAVED } from '../../world/courtPaving';
import type { Prop } from '../../world/props';
import { surface } from '../../world/terrain';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import type { XZ } from '../yaddithGho/voronoi';
import { floorStones, type Stone } from './plans';

const FOOT = 0.05; // metres a stone's edge goes under the land
const WORN = 0.035; // metres its edge is worn round
const TEXTURE = 0.5; // UV to the metre (render/textures.ts)
const LEVEL = 0.25; // metres off the court's own level that the land may be, for a stone to lie on it
const STEP = 0.15; // metres the land may rise or fall under a stone from its middle to a corner: over more it would jut from a bank, or run into it
const TILT = 0.01; // metres its lean may take off a corner, however broad it is
const LEAST = 0.004; // and its face is never less than this out of the land
const FACE = 0.03; // metres a stone's face stands out of the land: under the paving of the places' own models (world/walkOver.ts)

/** What a floor's stones are drawn with. */
export const pavingOf = (boss: string): NonNullable<CourtFloor['stone']> => COURT_FLOORS[boss]?.stone ?? 'hewn';

/** The floors planned, each stone under the square it is in; the last few only. */
const planned = new Map<string, Map<string, (Stone & { mid: XZ })[]>>();
const squareOf = ([x, z]: XZ): string => `${Math.round(x / PAVED.square)},${Math.round(z / PAVED.square)}`;

function floorOf(boss: string, ring: number): Map<string, (Stone & { mid: XZ })[]> {
  const key = `${boss}:${ring}`;
  let squares = planned.get(key);
  if (!squares) {
    squares = new Map();
    for (const s of floorStones(COURT_FLOORS[boss], ring, 71)) squares.get(squareOf(s.mid))?.push(s) ?? squares.set(squareOf(s.mid), [s]);
    if (planned.size > 3) planned.delete(planned.keys().next().value!);
    planned.set(key, squares);
  }
  return squares;
}

/** The stones of one square of a court's floor, in its own frame. */
export function paving(p: Prop): Piece[] {
  const { boss, ring, square } = p.set!.paves!;
  const f = COURT_FLOORS[boss];
  const stones = f && floorOf(boss, ring).get(square.join(','));
  if (!stones) return [];
  const [pos, nor, uv, col, index]: number[][] = [[], [], [], [], []];
  const [ox, oz] = [square[0] * PAVED.square, square[1] * PAVED.square];
  const { joint = 0.05, lift = 0.012, lean = 0.008 } = f;
  const [yc, ys] = [Math.cos(p.yaw), Math.sin(p.yaw)];
  for (const s of stones) {
    const landAt = ([x, z]: XZ): number => surface(p.x + (x - ox) * yc + (z - oz) * ys, p.z - (x - ox) * ys + (z - oz) * yc) - p.y;
    const land = landAt(s.mid); // a little off the court's level, or a pool's bed, or a platform's bank
    if (Math.abs(land) > LEVEL) continue;
    const own = (k: number): number => hash2(Math.round(s.mid[0] * 97), Math.round(s.mid[1] * 89), k);
    const slope = Math.min(lean, TILT / Math.max(...s.poly.map((q) => Math.hypot(q[0] - s.mid[0], q[1] - s.mid[1])))); // (a slab four metres broad had a side of it under the ground)
    const [gx, gz] = [(own(1) - 0.5) * 2 * slope, (own(2) - 0.5) * 2 * slope];
    const up = FACE - lift * own(3);
    const top = ([x, z]: XZ): number => Math.max(LEAST, Math.min(FACE + 0.004, up + gx * (x - s.mid[0]) + gz * (z - s.mid[1])));
    const inward = (q: XZ, by: number): XZ => {
      const [dx, dz] = [s.mid[0] - q[0], s.mid[1] - q[1]];
      const k = Math.min(0.6, by / Math.max(Math.hypot(dx, dz), 1e-6));
      return [q[0] + dx * k, q[1] + dz * k];
    };
    const rim = s.poly.map((q) => inward(q, joint / 2 + WORN));
    const under = rim.map(landAt); // it follows the land from corner to corner: level with its middle, one at a bank jutted half a metre out of it
    if (under.some((y) => Math.abs(y - land) > STEP)) continue;
    const tone: Rgb = s.other && f.accent ? scaleRgb(f.accent, 0.8 + 0.3 * s.pale) : mixRgb(f.tones[0], f.tones[1], s.pale);
    const [turn, su, sv] = [own(4) * Math.PI * 2, own(5) * 8, own(6) * 8]; // each is a stone of its own: its own piece of the rock
    const [c, n] = [Math.cos(turn) * TEXTURE, Math.sin(turn) * TEXTURE];
    const point = (q: XZ, y: number, normal: readonly [number, number, number], k: number): number => {
      pos.push(q[0] - ox, y, q[1] - oz);
      nor.push(normal[0], normal[1], normal[2]);
      uv.push(su + q[0] * c + q[1] * n, sv - q[0] * n + q[1] * c);
      col.push(tone[0] * k, tone[1] * k, tone[2] * k);
      return pos.length / 3 - 1;
    };
    const foot = s.poly.map((q) => inward(q, joint / 2));
    const flat = [-gx, 1, -gz] as const;
    const face = rim.map((q, i) => point(q, under[i] + top(q), flat, 0.94));
    const heart = point(s.mid, land + top(s.mid), flat, 1.06);
    for (let i = 0; i < foot.length; i++) {
      const j = (i + 1) % foot.length;
      index.push(heart, face[i], face[j]);
      const [ex, ez] = [foot[j][0] - foot[i][0], foot[j][1] - foot[i][1]];
      const l = Math.hypot(ex, ez) || 1;
      const side = Math.sign(ex * (s.mid[1] - foot[i][1]) - ez * (s.mid[0] - foot[i][0])) || 1; // which way round its corners go
      const out = [(side * ez * 0.8) / l, 0.6, (-side * ex * 0.8) / l] as const;
      const [a, b] = [point(rim[i], under[i] + top(rim[i]), out, 0.86), point(rim[j], under[j] + top(rim[j]), out, 0.86)];
      const [d, e] = [point(foot[i], under[i] - FOOT, out, 0.34), point(foot[j], under[j] - FOOT, out, 0.34)];
      index.push(a, d, b, b, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(facingUp(pos, index));
  return [{ mat: 'stone', geo }];
}

/** The triangles, each turned to be seen from above: a plan's stones go round either way. */
function facingUp(pos: readonly number[], index: number[]): number[] {
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const y = (pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]);
    if (y < 0) [index[t + 1], index[t + 2]] = [index[t + 2], index[t + 1]];
  }
  return index;
}
