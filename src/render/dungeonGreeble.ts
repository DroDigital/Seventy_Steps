/**
 * The small things at a waking-world dungeon room's walls (2026-12-14, asked: "greebling and sparse flora, incorporated cohesively where
 * appropriate", by each dungeon's tale: data/dungeonGreebles.ts). Along each run of wall, clear of its doorways, its torches and what is
 * set in the room: fallen stone in the corners and at the walls' feet, shards of what the walls are faced with, what was left or blew
 * in, roots come down the walls and hanging from the vault where earth is above, moss low on the stone and on the floor before it,
 * fungi, pale weeds in the joint of wall and floor, and ferns where a doorway lets a little air and light in. All of it low, small and
 * lit by the room (never of itself), with no collider: nothing a body is stopped by or must step over. Not in a pit, on a bridge, in a
 * well, in a room a trap or a drop is laid in. Render only.
 */

import * as THREE from 'three';
import { DUNGEON_GREEBLES, type Greebles, type Litter, type Shard } from '../data/dungeonGreebles';
import { DUNGEON_TRAPS } from '../data/dungeonTraps';
import { DUNGEON } from '../data/tuning';
import type { Rgb } from './palette';
import type { RoomCtx } from './roomOwn';
import { wash } from './wallWash';
import { BONE, ball, bar, bx, clear, cy, fuse, hash, lay, rod, type G, type P3 } from './lore/wakingAKit';
import { doorsAlong, floorAt, onSide, sidePoint, stepAt, stops, wallsOf, type Seg } from './lore/wakingARoom';

const MOSS: Rgb = [0.3, 0.36, 0.24];
const ROOT: Rgb = [0.25, 0.19, 0.14];
const FERN: Rgb = [0.27, 0.35, 0.2];
const WEED: Rgb = [0.5, 0.52, 0.36]; // grown in the dark: pale
const FUNGUS: Rgb = [0.76, 0.72, 0.6];
const SHARDS: Readonly<Record<Shard, Rgb>> = { tile: [0.72, 0.7, 0.64], brick: [0.5, 0.31, 0.23], plaster: [0.78, 0.74, 0.66], slate: [0.24, 0.25, 0.28], stone: [0.55, 0.55, 0.52] };
const LITTER: Readonly<Record<Litter, Rgb>> = { paper: [0.78, 0.74, 0.62], straw: [0.62, 0.52, 0.3], bones: BONE, shells: [0.8, 0.76, 0.7], leaves: [0.36, 0.24, 0.14], rags: [0.32, 0.28, 0.24] };
const SKIP = new Set(['pit', 'bridge', 'well']);
const LIFT = 0.004; // clear of the floor's own face
const DOOR_HALF = DUNGEON.door / 2;

type Out = { trim: G[]; wood: G[]; cloth: G[]; wash: G[]; tread: G[] }; // (tread: what a foot presses, moss's cushions: the world shader's TREAD block) // (a wash is merged apart: it carries its weight until the room's stone is known, render/wallWash.ts)

/** The dungeon's greebles, or null where it has none or this room is not to have them. */
function greeblesFor(x: RoomCtx): Greebles | null {
  const g = DUNGEON_GREEBLES[x.d.def.id];
  if (!g || SKIP.has(x.r.def.kind)) return null;
  const id = x.r.def.id;
  if (DUNGEON_TRAPS[x.d.def.id]?.traps.some((t) => t.rooms.includes(id))) return null;
  if (x.d.def.links?.some((l) => l.kind === 'drop' && (l.from === id || l.to === id))) return null;
  return g;
}

/** A few stones fallen at the wall's foot, `s` along it. */
function rubble(s: number, r: (i: number) => number, c: Rgb, o: Out): void {
  const n = 2 + Math.floor(r(1) * 4);
  for (let i = 0; i < n; i++) {
    const rad = 0.04 + 0.11 * r(10 + i) * r(20 + i);
    const [px, pz] = [s + (r(30 + i) - 0.5) * 0.7, 0.06 + 0.4 * r(40 + i) * r(50 + i)];
    const g = ball(rad, 0, rad * 0.45 + LIFT, 0, [c[0] * (0.7 + 0.3 * r(60 + i)), c[1] * (0.7 + 0.3 * r(60 + i)), c[2] * (0.68 + 0.3 * r(60 + i))], 0.7);
    o.trim.push(g.rotateY(r(70 + i) * 6.28).translate(px, 0, pz));
  }
}

/** Shards of what the walls are faced with, lying flat and askew. */
function shards(s: number, r: (i: number) => number, c: Rgb, o: Out): void {
  const n = 2 + Math.floor(r(2) * 4);
  for (let i = 0; i < n; i++) {
    const [w, t, d] = [0.06 + 0.14 * r(11 + i), 0.012 + 0.01 * r(21 + i), 0.05 + 0.1 * r(31 + i)];
    const g = bx(w, t, d, 0, 0, 0, [c[0] * (0.85 + 0.2 * r(41 + i)), c[1] * (0.85 + 0.2 * r(41 + i)), c[2] * (0.85 + 0.2 * r(41 + i))]);
    o.trim.push(g.rotateZ((r(51 + i) - 0.5) * 0.25).rotateY(r(61 + i) * 6.28).translate(s + (r(71 + i) - 0.5) * 0.9, LIFT + 0.004, 0.1 + 0.5 * r(81 + i)));
  }
}

/** What was left or blew in: paper, straw, bones, shells, leaves or a rag. */
function litter(kind: Litter, s: number, r: (i: number) => number, o: Out): void {
  const c = LITTER[kind];
  const at = (i: number): [number, number] => [s + (r(90 + i) - 0.5) * 1.1, 0.12 + 0.6 * r(95 + i)];
  if (kind === 'paper' || kind === 'leaves') {
    const n = kind === 'paper' ? 1 + Math.floor(r(3) * 3) : 6 + Math.floor(r(3) * 6);
    for (let i = 0; i < n; i++) {
      const [px, pz] = at(i);
      const [w, d] = kind === 'paper' ? [0.15 + 0.06 * r(i + 5), 0.2 + 0.05 * r(i + 6)] : [0.04 + 0.03 * r(i + 5), 0.06 + 0.03 * r(i + 6)];
      const k = 0.8 + 0.25 * r(i + 7);
      o.cloth.push(bx(w, 0.003, d, 0, 0, 0, [c[0] * k, c[1] * k, c[2] * k]).rotateZ((r(i + 8) - 0.5) * 0.12).rotateY(r(i + 9) * 6.28).translate(px, LIFT + 0.002 * (i % 3), pz));
    }
  } else if (kind === 'straw') {
    for (let i = 0; i < 10 + Math.floor(r(3) * 8); i++) {
      const [px, pz] = at(i % 3);
      const [a, len] = [r(i + 30) * 6.28, 0.18 + 0.2 * r(i + 40)];
      const b: P3 = [px + Math.cos(a) * len, LIFT + 0.006 + 0.01 * r(i + 50), pz + Math.sin(a) * len * 0.5];
      o.wood.push(bar([px + (r(i + 60) - 0.5) * 0.2, LIFT + 0.006, pz], b, 0.008, [c[0] * (0.8 + 0.3 * r(i + 70)), c[1] * (0.8 + 0.3 * r(i + 70)), c[2]]));
    }
  } else if (kind === 'bones') {
    for (let i = 0; i < 1 + Math.floor(r(3) * 3); i++) {
      const [px, pz] = at(i);
      const [a, len] = [r(i + 30) * 6.28, 0.14 + 0.22 * r(i + 40)];
      const [ax, az, bx2, bz] = [px, pz, px + Math.cos(a) * len, pz + Math.sin(a) * len * 0.6];
      o.trim.push(rod([ax, 0.02 + LIFT, az], [bx2, 0.02 + LIFT, bz], 0.016, 0.013, 5, c), ball(0.03, ax, 0.026 + LIFT, az, c, 0.8), ball(0.027, bx2, 0.024 + LIFT, bz, c, 0.8));
    }
  } else if (kind === 'shells') {
    for (let i = 0; i < 3 + Math.floor(r(3) * 5); i++) {
      const [px, pz] = at(i);
      o.trim.push(ball(0.025 + 0.02 * r(i + 30), px, LIFT + 0.006, pz, c, 0.35));
    }
  } else {
    const [px, pz] = at(0);
    o.cloth.push(ball(0.16 + 0.08 * r(30), px, 0.045 + LIFT, pz, c, 0.3, 1).scale(1, 1, 1));
  }
}

/** A root come through the vault and down the wall's face, wandering, with a branch; and one hanging free from the vault before it. */
function root(s: number, top: number, r: (i: number) => number, o: Out): void {
  const pts: P3[] = [[s, top + 0.05, 0.03]];
  const foot = 0.3 + 1.8 * r(5);
  const steps = 5 + Math.floor(r(6) * 3);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    pts.push([s + (r(10 + i) - 0.5) * 0.5 + Math.sin(t * 5 + r(7) * 6) * 0.12, top - (top - foot) * t, 0.03 + 0.06 * r(20 + i)]);
  }
  for (let i = 0; i < steps; i++) o.wood.push(rod(pts[i]!, pts[i + 1]!, 0.045 * (1 - i / steps) + 0.012, 0.045 * (1 - (i + 1) / steps) + 0.01, 5, ROOT));
  const k = 1 + Math.floor(r(8) * (steps - 2));
  const from = pts[k]!;
  o.wood.push(rod(from, [from[0] + (r(9) - 0.5) * 0.9, from[1] - 0.4 - 0.5 * r(4), 0.05], 0.018, 0.006, 4, ROOT));
  const hz = 0.4 + 0.8 * r(3);
  o.wood.push(rod([s + 0.3, top + 0.05, hz], [s + 0.3 + (r(2) - 0.5) * 0.3, top - 0.5 - 0.9 * r(1), hz + 0.1], 0.02, 0.005, 4, ROOT));
}

/** A cushion's points carry their height over the floor (`aTread.x`, `w` 2: moss, the only kind), by which a foot presses it down (the world shader's TREAD block). */
function cushion(g: G): G {
  const p = g.getAttribute('position');
  const a = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) a.set([Math.max(0, p.getY(i)), 0, 0, 2], i * 4);
  g.setAttribute('aTread', new THREE.BufferAttribute(a, 4));
  return g;
}

/** Moss on the wall's foot (worked into its stone) and in cushions on the floor before it: a foot presses them (2026-12-15). */
function moss(s: number, y: number, run: number, r: (i: number) => number, o: Out): void {
  const rx = Math.min(0.5 + 0.7 * r(1), run - 0.1); // never past the wall's end or a doorway's jamb, where it would hang in the air
  o.wash.push(wash(rx, 0.35 + 0.3 * r(2), s, y + 0.18, 0.012, MOSS, Math.round(s * 13 + r(3) * 100), { strength: 0.55, foot: 0.9, rough: 0.7 }));
  for (let i = 0; i < 2 + Math.floor(r(4) * 3); i++) {
    const rad = 0.05 + 0.1 * r(10 + i);
    o.tread.push(cushion(ball(rad, s + (r(20 + i) - 0.5) * rx * 1.4, rad * 0.22 + LIFT, 0.05 + 0.25 * r(30 + i), [MOSS[0] * (0.85 + 0.3 * r(40 + i)), MOSS[1] * (0.85 + 0.3 * r(40 + i)), MOSS[2]], 0.32, 1)));
  }
}

/** A cluster of small pale fungi in the joint of wall and floor. */
function fungi(s: number, r: (i: number) => number, o: Out): void {
  for (let i = 0; i < 3 + Math.floor(r(1) * 5); i++) {
    const [px, pz, h] = [s + (r(10 + i) - 0.5) * 0.35, 0.04 + 0.14 * r(20 + i), 0.03 + 0.08 * r(30 + i)];
    const k = 0.85 + 0.2 * r(40 + i);
    o.cloth.push(cy(0.01, 0.008, h, 5, px, LIFT, pz, [FUNGUS[0] * k, FUNGUS[1] * k, FUNGUS[2] * k]), ball(0.02 + 0.03 * r(50 + i), px, h + LIFT, pz, [FUNGUS[0] * k * 0.9, FUNGUS[1] * k * 0.88, FUNGUS[2] * k * 0.84], 0.45));
  }
}

/** A tuft of pale weed blades where the floor meets the wall. */
function weeds(s: number, r: (i: number) => number, o: Out): void {
  const [bx0, bz] = [s + (r(1) - 0.5) * 0.6, 0.04 + 0.08 * r(2)];
  for (let i = 0; i < 6 + Math.floor(r(3) * 6); i++) {
    const [a, len] = [r(10 + i) * 6.28, 0.12 + 0.24 * r(20 + i)];
    const lean = 0.15 + 0.35 * r(30 + i);
    const k = 0.8 + 0.3 * r(40 + i);
    o.cloth.push(bar([bx0 + (r(50 + i) - 0.5) * 0.08, LIFT, bz], [bx0 + Math.cos(a) * len * lean, len, bz + Math.abs(Math.sin(a)) * len * lean], 0.012, [WEED[0] * k, WEED[1] * k, WEED[2] * k], 0.004));
  }
}

/** A small fern: fronds arching up and out from its crown, each in three tapering lengths. */
function fern(s: number, r: (i: number) => number, o: Out): void {
  const [cx, cz] = [s + (r(1) - 0.5) * 0.4, 0.18 + 0.12 * r(2)];
  const n = 5 + Math.floor(r(3) * 4);
  const fronds: G[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + r(10 + i) * 0.6;
    const len = 0.22 + 0.2 * r(20 + i);
    let [px, py, pz] = [cx, LIFT + 0.01, cz];
    let rise = 1.1 - 0.3 * r(30 + i);
    for (let j = 0; j < 3; j++) {
      const l = len / 3;
      const [nx, ny, nz] = [px + Math.cos(a) * l * Math.cos(rise), py + l * Math.sin(rise), pz + Math.sin(a) * l * Math.cos(rise)];
      const k = 0.8 + 0.3 * r(40 + i) - j * 0.06;
      fronds.push(bar([px, py, pz], [nx, ny, nz], 0.05 * (1 - j * 0.3), [FERN[0] * k, FERN[1] * k, FERN[2] * k], 0.006));
      [px, py, pz] = [nx, ny, nz];
      rise -= 0.55;
    }
  }
  o.cloth.push(fuse(fronds)); // (one thing: on a stair it is seated on a step, or left out, whole)
}

/** Sets a thing of a wall's frame down on the step of the stair it lies over; false for one that lies across the edge of a step, where part of it would hang (2026-12-22: they had been laid along the stair's slope, over and in its steps). */
function seat(x: RoomCtx, w: Seg, g: G): boolean {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const step = stepAt(x, sidePoint(w.side, w.inner, (min.x + max.x) / 2, 0)[1]);
  if (max.x - min.x > 0.12) for (const s of [min.x, max.x]) {
    const v = sidePoint(w.side, w.inner, s, 0)[1];
    if (v < step.v0 || v > step.v1) return false;
  }
  g.translate(0, step.y, 0);
  return true;
}

/** Lays the room's greebles, if its dungeon has any. */
export function greeble(x: RoomCtx, hasOwn: boolean): void {
  const g = greeblesFor(x);
  if (!g) return;
  const boss = !!x.r.def.boss;
  const stair = x.r.def.kind === 'stair';
  const room = Math.round(x.r.x * 7 + x.r.z * 13);
  const top = x.top - x.floor;
  const o: Out = { trim: [], wood: [], cloth: [], wash: [], tread: [] };
  let k = 0;
  for (const w of wallsOf(x)) {
    const doors = w.inner > x.half - 1 ? doorsAlong(x, w.side, w.inner) : [];
    for (const s of stops(x, w, 1.2, 0.35, 1.7)) {
      const r = (i: number): number => hash(k, i, room);
      k++;
      const [u, v] = sidePoint(w.side, w.inner, s, 0.35);
      if (!clear(x, u, v, 0.35)) continue;
      const near = doors.some((d) => Math.abs(d - s) < 3.2); // where the air and a little light come in
      const run = Math.min(s - w.s0, w.s1 - s, ...doors.map((d) => Math.abs(d - s) - DOOR_HALF)); // the wall clear on either side
      const thin = (boss ? 0.5 : 1) * (hasOwn ? 0.6 : 1);
      const parts: Out = { trim: [], wood: [], cloth: [], wash: [], tread: [] };
      const p = r(200);
      if (r(201) < g.rubble * 0.45 * thin) rubble(s, r, x.c, parts);
      if (g.shards && r(202) < g.rubble * 0.3 * thin) shards(s, (i) => r(i + 300), SHARDS[g.shards], parts);
      if (g.litter && r(203) < 0.16 * thin) litter(g.litter, s, (i) => r(i + 400), parts);
      if (g.moss && p < g.moss * 0.35 && run > 0.45) moss(s, stair ? floorAt(x, v) : 0, run, (i) => r(i + 500), parts);
      if (g.fungi && r(204) < g.fungi * 0.3 * thin) fungi(s, (i) => r(i + 600), parts);
      if (g.weeds && r(205) < g.weeds * (near || x.open ? 0.5 : 0.15)) weeds(s, (i) => r(i + 700), parts);
      if (g.ferns && !hasOwn && r(206) < g.ferns * (near || x.open ? 0.4 : 0.06)) fern(s, (i) => r(i + 800), parts);
      if (g.roots && !hasOwn && !stair && !x.open && run > 1 && r(207) < g.roots * 0.22) root(s, top, (i) => r(i + 900), parts);
      for (const key of ['trim', 'wood', 'cloth', 'tread'] as const) for (const geo of parts[key]) if (!stair || seat(x, w, geo)) {
        const laid = onSide(geo, w.side, w.inner);
        if (!x.ledger.under(laid)) o[key].push(laid); // (2026-12-22: none lies half under a chest or grows through its side)
      }
      for (const geo of parts.wash) o.wash.push(onSide(geo, w.side, w.inner));
    }
  }
  for (const key of ['trim', 'wood', 'cloth'] as const) if (o[key].length) lay(x, key, fuse(o[key]));
  if (o.wash.length) lay(x, 'trim', fuse(o.wash));
  if (o.tread.length) lay(x, 'cloth', fuse(o.tread)); // (a mesh of their own: render/hallLore.ts dressGroups)
}
