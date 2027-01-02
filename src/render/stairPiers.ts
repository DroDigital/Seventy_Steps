/**
 * What carries the Stairs of Slumber through the gulf (2027-01-02; docs/SLUMBER.md): they had stood in a shaft on the shaft's own floor, and there is none now. Each flight is a rampant arch sprung from one
 * great pier to the next, as a viaduct goes over a valley, and the piers go down past where any light reaches: nobody has seen what they stand on. The terraces at the turns rest on a drum that widens to them
 * course by course. Over the heads of some flights stands an arch of the stair's own stone; they are whole by the cavern, and the nearer the wood the less is left of them. Nothing here is solid: it is all
 * under the steps, or on the parapets that hold a body already. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../core/rng';
import type { DungeonKit } from '../data/kits';
import { DUNGEON } from '../data/tuning';
import { ABYSS, abyssHalf } from '../world/abyssStair';
import { descentSpan } from '../world/descent';
import { roomPoint, type DungeonLayout, type RoomLayout } from '../world/dungeonKit';
import type { Dressed } from './dungeonDressing';
import { worldUv } from './meshKit';
import type { Rgb } from './palette';

/** A point of a room: across, along, and its height in the world. */
type P = readonly [u: number, v: number, y: number];

const PIER = { half: 2.1, down: 92, batter: 0.045, course: 7.5, proud: 0.22 } as const; // metres: half its length along the stair, how far it goes down, how much it widens a metre, its bands
const ARCH = { crown: 1.05, drop: 6.4, ring: 0.62, proud: 0.14, steps: 18 } as const; // under the steps' mass: the stone over its crown, how far its foot is under it, its voussoirs
const DIM = 15; // metres under the steps at which it has a third of its light

/** Faces laid in a room's frame, each seen from the side it is told. */
class Laid {
  private readonly pos: number[] = [];
  private readonly col: number[] = [];
  constructor(private readonly r: RoomLayout, private readonly c: Rgb, private readonly top: (v: number) => number) {}

  /** A face of four corners, seen from the side `out` (in the room's frame: across, along, up). */
  face(pts: readonly P[], out: P, k = 1): void {
    const w = pts.map(([u, v, y]) => { const p = roomPoint(this.r, u, v); return [p.x, y, p.z] as const; });
    const o = roomPoint(this.r, out[0], out[1]);
    const way = [o.x - this.r.x, out[2], o.z - this.r.z] as const;
    for (const t of pts.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]) {
      const [a, b, c] = t.map((i) => w[i]!) as [readonly number[], readonly number[], readonly number[]];
      const [p, q] = [[b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!]];
      const n = [p[1]! * q[2]! - p[2]! * q[1]!, p[2]! * q[0]! - p[0]! * q[2]!, p[0]! * q[1]! - p[1]! * q[0]!];
      if (Math.hypot(...n) < 1e-5) continue;
      for (const i of n[0]! * way[0] + n[1]! * way[1] + n[2]! * way[2] >= 0 ? t : [t[0]!, t[2]!, t[1]!]) {
        this.pos.push(...w[i]!);
        const under = Math.max(0, this.top(pts[i]![1]) - pts[i]![2]);
        const light = k * (0.12 + 0.88 * Math.exp(-Math.max(0, under - 2) / DIM));
        this.col.push(this.c[0] * light, this.c[1] * light, this.c[2] * light);
      }
    }
  }

  /** A block between two levels, its foot `wide` broader all round than its head. */
  block(u: number, v: number, hu: number, hv: number, y0: number, y1: number, wide = 0, k = 1, lids = true): void {
    const at = (s: number, t: number, low: boolean): P => [u + s * (hu + (low ? wide : 0)), v + t * (hv + (low ? wide : 0)), low ? y0 : y1];
    for (const [s0, t0, s1, t1, out] of [[-1, -1, 1, -1, [0, -1, 0]], [1, 1, -1, 1, [0, 1, 0]], [1, -1, 1, 1, [1, 0, 0]], [-1, 1, -1, -1, [-1, 0, 0]]] as const) this.face([at(s0, t0, true), at(s1, t1, true), at(s1, t1, false), at(s0, t0, false)], out, k);
    if (!lids) return;
    this.face([at(-1, -1, false), at(1, -1, false), at(1, 1, false), at(-1, 1, false)], [0, 0, 1], k * 1.05);
    this.face([at(-1, -1, true), at(1, -1, true), at(1, 1, true), at(-1, 1, true)], [0, 0, -1], k * 0.7);
  }

  geometry(at: { x: number; z: number }): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2));
    geo.computeVertexNormals();
    return worldUv(geo, at);
  }
}

/** A pier whose head is at `y`, its middle at `v` along the stair: it goes down in lengths, a band about it between two. */
function pier(l: Laid, r: RoomLayout, v: number, y: number, seed: number): void {
  const a = abyssHalf() - 0.1;
  const own = (k: number): number => hash2(seed, k, 611);
  let top = y;
  for (let k = 0; top > y - PIER.down; k++) {
    const low = Math.max(y - PIER.down, top - PIER.course * (0.85 + 0.3 * own(k)));
    const [w0, w1] = [(y - top) * PIER.batter, (y - low) * PIER.batter];
    l.block(0, v, a + w0, PIER.half + w0 * 0.6, low, top, w1 - w0, 1 - 0.08 * own(k + 20), false);
    l.block(0, v, a + w1 + PIER.proud, PIER.half + w1 * 0.6 + PIER.proud, low - 0.28, low + 0.3, 0, 1.12); // the band it ends on
    for (const s of [-1, 1]) if (k < 3) l.block(s * (a + w0 + 0.3), v, 0.34, 0.62, low + 0.3, top - (k ? 0.28 : 0), 0.05, 0.94, false); // a rib down its side
    top = low;
  }
  void r;
}

/** The arch a flight is, from the pier at its head to the one at its foot. */
function rampant(l: Laid, r: RoomLayout, foot: (v: number) => number, seed: number): void {
  const a = abyssHalf() - 0.1, h = r.half - PIER.half + 0.05;
  const curve = (v: number, more: number): number => { // the line of its underside, `more` metres outside it
    const s = Math.min(1, Math.abs(v) / (h + more));
    return foot(v) - ARCH.crown - ARCH.drop * (1 - Math.sqrt(1 - s * s)) + more * Math.sqrt(1 - s * s);
  };
  const spots = Array.from({ length: ARCH.steps + 1 }, (_, i) => h * Math.sin(((i / ARCH.steps) * 2 - 1) * (Math.PI / 2)));
  for (let i = 0; i < ARCH.steps; i++) {
    const [v0, v1] = [spots[i]!, spots[i + 1]!];
    const k = 0.9 + 0.2 * hash2(seed, i, 613);
    l.face([[-a, v0, curve(v0, 0)], [a, v0, curve(v0, 0)], [a, v1, curve(v1, 0)], [-a, v1, curve(v1, 0)]], [0, 0, -1], 0.72 * k);
    for (const s of [-1, 1]) {
      l.face([[s * a, v0, curve(v0, 0)], [s * a, v1, curve(v1, 0)], [s * a, v1, foot(v1) + 0.05], [s * a, v0, foot(v0) + 0.05]], [s, 0, 0]);
      const b = a + ARCH.proud; // its voussoirs, one stone to a step, a hair apart in tone
      const [i0, i1, o0, o1] = [curve(v0, 0), curve(v1, 0), Math.min(foot(v0) - 0.1, curve(v0, ARCH.ring)), Math.min(foot(v1) - 0.1, curve(v1, ARCH.ring))];
      l.face([[s * b, v0, i0], [s * b, v1, i1], [s * b, v1, o1], [s * b, v0, o0]], [s, 0, 0], 1.16 * k);
      l.face([[s * a, v0, o0], [s * a, v1, o1], [s * b, v1, o1], [s * b, v0, o0]], [0, 0, 1], 1.2 * k);
      l.face([[s * a, v0, i0], [s * a, v1, i1], [s * b, v1, i1], [s * b, v0, i0]], [0, 0, -1], 0.7 * k);
    }
  }
  for (const s of [-1, 1]) for (const [dy, out] of [[0.02, 0.16], [-0.5, 0.08]] as const) { // the mouldings along the foot of its steps
    const b = a + out + 0.1;
    const [y0, y1] = [foot(-r.half) + dy, foot(r.half) + dy];
    l.face([[s * b, -r.half, y0], [s * b, r.half, y1], [s * b, r.half, y1 + 0.3], [s * b, -r.half, y0 + 0.3]], [s, 0, 0], 1.14);
    l.face([[s * a, -r.half, y0], [s * a, r.half, y1], [s * b, r.half, y1], [s * b, -r.half, y0]], [0, 0, -1], 0.75);
    l.face([[s * a, -r.half, y0 + 0.3], [s * a, r.half, y1 + 0.3], [s * b, r.half, y1 + 0.3], [s * b, -r.half, y0 + 0.3]], [0, 0, 1], 1.2);
  }
}

/** How much is left of the arch over a flight's head, and whether there is one: by its place in the descent (0..1). Whole at first; then its crown is gone, then all but one haunch of it, then two stumps. */
export function archOver(share: number, index: number): { left: number; right: number } | null {
  if (index % 2 === 0) return null;
  const gone = Math.max(0, (share - 0.3) / 0.7);
  const own = (k: number): number => hash2(index, k, 617);
  const keep = (k: number): number => Math.min(1, Math.max(0.12, 1.25 - gone * (1.2 + 0.7 * own(k))));
  return { left: keep(1), right: keep(2) };
}

/** The arch over a flight's head, its feet on the parapets. */
function over(l: Laid, r: RoomLayout, y: number, is: { left: number; right: number }, seed: number): void {
  const v = -r.half + 0.62, u = DUNGEON.stairLane / 2 + ABYSS.rail / 2;
  const [spring, thick, deep] = [y + 4.1, 0.56, 0.5];
  for (const [s, keep] of [[-1, is.left], [1, is.right]] as const) {
    const post = keep > 0.45 ? 1 : keep / 0.45;
    const head = y + 0.9 + (spring - y - 0.9) * post;
    l.block(s * u, v, 0.36, 0.46, y - 0.1, head, 0.06, 0.98);
    if (post < 1) continue;
    l.block(s * u, v, 0.48, 0.58, spring, spring + 0.26, -0.08, 1.14);
    const n = 9, upTo = Math.round(n * Math.min(1, (keep - 0.45) / 0.55));
    for (let i = 0; i < upTo; i++) { // half a round arch, stone by stone, from its spring to its key
      const [a0, a1] = [(i / n) * (Math.PI / 2), ((i + 1) / n) * (Math.PI / 2)];
      const [ri, ro] = [u - thick / 2, u + thick / 2 + (i === n - 1 ? 0.2 : 0)];
      const at = (a: number, q: number, t: number): P => [s * Math.cos(a) * q, v + t * deep, spring + 0.26 + Math.sin(a) * q];
      const k = 0.9 + 0.22 * hash2(seed + i, s + 5, 619);
      const m = (a0 + a1) / 2;
      for (const t of [-1, 1]) l.face([at(a0, ri, t), at(a1, ri, t), at(a1, ro, t), at(a0, ro, t)], [0, t, 0], k);
      l.face([at(a0, ro, -1), at(a1, ro, -1), at(a1, ro, 1), at(a0, ro, 1)], [s * Math.cos(m), 0, Math.sin(m)], 1.1 * k);
      l.face([at(a0, ri, -1), at(a1, ri, -1), at(a1, ri, 1), at(a0, ri, 1)], [-s * Math.cos(m), 0, -Math.sin(m)], 0.8 * k);
      if (i === upTo - 1 && upTo < n) l.face([at(a1, ri, -1), at(a1, ro, -1), at(a1, ro, 1), at(a1, ri, 1)], [-s * Math.sin(m), 0, Math.cos(m)], 1.15 * k); // where it has broken off
    }
  }
}

/** What a terrace rests on: courses that draw in under it to a drum, and the drum goes down. */
function drum(l: Laid, r: RoomLayout, y: number, seed: number): void {
  let [half, top] = [r.half + 0.28, y];
  for (const [inward, deep] of [[0, 0.5], [0.55, 0.9], [1.3, 1.3], [2.3, 1.8]] as const) {
    l.block(0, 0, half - inward, half - inward, top - deep, top, -0.2, 1.06 - inward * 0.05);
    top -= deep;
  }
  const at = (k: number, q: number, yy: number): P => [Math.sin((k / 16) * Math.PI * 2) * q, Math.cos((k / 16) * Math.PI * 2) * q, yy];
  half = r.half - 3;
  for (let c = 0; top > y - PIER.down; c++) {
    const low = top - PIER.course * (0.9 + 0.3 * hash2(seed, c, 621));
    const [q0, q1] = [half + (y - top) * 0.02, half + (y - low) * 0.02];
    for (let k = 0; k < 16; k++) {
      const m = ((k + 0.5) / 16) * Math.PI * 2;
      l.face([at(k, q1, low), at(k + 1, q1, low), at(k + 1, q0, top), at(k, q0, top)], [Math.sin(m), Math.cos(m), 0], 0.94 + 0.1 * hash2(k, c, 623));
      const b = q1 + 0.26;
      l.face([at(k, b, low - 0.25), at(k + 1, b, low - 0.25), at(k + 1, b, low + 0.3), at(k, b, low + 0.3)], [Math.sin(m), Math.cos(m), 0], 1.12);
      l.face([at(k, q1 - 0.1, low + 0.3), at(k + 1, q1 - 0.1, low + 0.3), at(k + 1, b, low + 0.3), at(k, b, low + 0.3)], [0, 0, 1], 1.16);
      l.face([at(k, q1 - 0.1, low - 0.25), at(k + 1, q1 - 0.1, low - 0.25), at(k + 1, b, low - 0.25), at(k, b, low - 0.25)], [0, 0, -1], 0.7);
    }
    top = low;
  }
}

/** What is under a room of the gulf, and over the head of a flight. */
export function stairPiers(d: DungeonLayout, r: RoomLayout, kit: DungeonKit, c: Rgb, at: { x: number; z: number }): Dressed[] {
  if (!r.def.gulf) return [];
  const flight = r.def.kind === 'stair';
  const foot = (v: number): number => (flight ? r.level + (r.rise * (v + r.half)) / (2 * r.half) - ABYSS.foot * 0.75 : r.level - 0.4);
  const l = new Laid(r, c, foot);
  const seed = r.index * 37 + 5;
  if (flight) {
    rampant(l, r, foot, seed);
    pier(l, r, r.half, foot(r.half), seed); // (each flight brings the pier at its own foot; what is at its head is the one before's, or the rock)
    const { top, bottom } = descentSpan(d);
    const is = archOver(Math.min(1, Math.max(0, (top - r.level) / Math.max(1e-6, top - bottom))), r.index);
    if (is) over(l, r, r.level + ABYSS.railHeight, is, seed);
  } else if (r.def.kind === 'hall') drum(l, r, foot(0), seed);
  else {
    rampant(l, r, foot, seed);
    pier(l, r, r.half, foot(r.half), seed);
  }
  return [{ kind: 'wall', kit, geo: mergeGeometries([l.geometry(at)]) }];
}
