/** The crypt's floor as it is drawn (floorPlan.ts plans it): the flags, their joints down to the dark, and the fire in the joints that burn. */

import * as THREE from 'three';
import type { Rng } from '../../core/rng';
import { finish } from '../../core/slicer';
import type { Vec3 } from '../../data/tuning';
import { CRYPT } from '../../data/yaddithGho';
import { DUNGEON } from '../../data/tuning';
import type { RoomLayout } from '../../world/dungeonKit';
import { planFloor, type Flag, type FloorPlan, type Seam } from './floorPlan';
import { blend, times, toneOf, v, type Burner, type Stonework } from './mason';
import { middle, type XZ } from './voronoi';

const { floor, ember, stone } = CRYPT;
const BLACK: Vec3 = [0.3, 0.27, 0.27];

/** `p` drawn in toward `c` by `by` metres. */
const drawnIn = (p: XZ, c: XZ, by: number): XZ => {
  const d = Math.hypot(p[0] - c[0], p[1] - c[1]);
  const k = Math.min(0.85, by / Math.max(d, 1e-6));
  return [p[0] + (c[0] - p[0]) * k, p[1] + (c[1] - p[1]) * k];
};

function flag(w: Stonework, f: Flag, mid: { x: number; z: number; y: number }, rng: Rng): void {
  const c = middle(f.poly);
  const crust = f.kind === 'crust';
  const tone = crust ? times(BLACK, 0.85 + 0.4 * rng()) : blend(times(toneOf(rng), 0.98), stone.ash, 0.1 + 0.16 * rng());
  const lean = crust ? 0.02 : 0.007;
  const [gx, gz] = [(rng() * 2 - 1) * lean, (rng() * 2 - 1) * lean];
  const base = floor.top * (crust ? 0.45 : f.kind === 'kerb' ? 0.8 : 0.3 + 0.45 * rng());
  const top = ([x, z]: XZ): number => Math.min(floor.top, Math.max(0.003, base + gx * (x - c[0]) + gz * (z - c[1])));
  const at = (p: XZ, y: number) => v(mid.x + p[0], mid.y + y, mid.z + p[1]);
  const n = f.poly.length;
  const rim = f.poly.map((p) => drawnIn(p, c, floor.bevel * (0.8 + 0.5 * rng())));
  const inner = f.poly.map((p) => drawnIn(p, c, crust ? 0.24 : 0.52));
  const worn = times(tone, 1.12);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [a, b] = [f.poly[i], f.poly[j]];
    const drop = floor.bevel * 0.7;
    w.face([at(a, -floor.deep), at(b, -floor.deep), at(b, top(b) - drop), at(a, top(a) - drop)].reverse(), times(tone, 0.55));
    w.face([at(a, top(a) - drop), at(b, top(b) - drop), at(rim[j], top(rim[j])), at(rim[i], top(rim[i]))].reverse(), worn);
    w.face([at(rim[i], top(rim[i])), at(rim[j], top(rim[j])), at(inner[j], top(inner[j])), at(inner[i], top(inner[i]))].reverse(), tone);
  }
  w.face(inner.map((p) => at(p, top(p))).reverse(), tone);
}

/** The flags, and the dark under them, some at a time. */
export function* layFlags(w: Stonework, plan: FloorPlan, half: number, mid: { x: number; y: number; z: number }, rng: Rng): Generator<void, void> {
  for (const [i, f] of plan.flags.entries()) {
    if (i % 90 === 89) yield;
    flag(w, f, mid, rng);
  }
  const y = mid.y - floor.deep;
  w.face([v(mid.x - half, y, mid.z - half), v(mid.x - half, y, mid.z + half), v(mid.x + half, y, mid.z + half), v(mid.x + half, y, mid.z - half)], [0.05, 0.045, 0.045]);
}

/** The fire seen down the joints. */
export function seamsOf(plan: FloorPlan, mid: { x: number; y: number; z: number }): THREE.BufferGeometry {
  const [pos, heat, index]: number[][] = [[], [], []];
  const y = mid.y - floor.deep * 0.55;
  for (const s of plan.seams) {
    const d = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    if (d < 0.02) continue;
    const [ux, uz] = [(s.b[0] - s.a[0]) / d, (s.b[1] - s.a[1]) / d];
    const wide = s.wide / 2 + 0.05;
    const from = pos.length / 3;
    for (const [p, k, h] of [[s.a, -1, s.heat[0]], [s.b, 1, s.heat[1]]] as const) {
      for (const side of [-1, 1]) {
        pos.push(mid.x + p[0] + ux * k * 0.05 + uz * side * wide, y, mid.z + p[1] + uz * k * 0.05 - ux * side * wide);
        heat.push(h, side);
      }
    }
    index.push(from, from + 2, from + 1, from + 1, from + 2, from + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aHeat', new THREE.Float32BufferAttribute(heat, 2));
  g.setIndex(index);
  return g;
}

/** The joints as places that give light (mason.ts `bakeGlow`). */
export function burnersOf(plan: FloorPlan, mid: { x: number; y: number; z: number }): Burner[] {
  const out: Burner[] = [];
  const each = (s: Seam): void => {
    const d = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    const n = Math.max(1, Math.round(d / 0.8));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const h = s.heat[0] + (s.heat[1] - s.heat[0]) * t;
      if (h < 0.12) continue;
      out.push({ x: mid.x + s.a[0] + (s.b[0] - s.a[0]) * t, y: mid.y - ember.lift, z: mid.z + s.a[1] + (s.b[1] - s.a[1]) * t, power: h * h * (0.35 + 3 * s.wide) * (d / n), reach: ember.reach * Math.sqrt(h) });
    }
  };
  plan.seams.forEach(each);
  const { pit } = ember;
  for (let k = 0; k < 6; k++) out.push({ x: mid.x + Math.sin((k * Math.PI) / 3) * pit.out, y: mid.y - ember.lift, z: mid.z + Math.cos((k * Math.PI) / 3) * pit.out, power: pit.power / 6, reach: pit.reach }); // the ring of the door, as all the hall sees it
  return out;
}

export interface Under {
  plan: FloorPlan;
  burners: readonly Burner[];
}
const planned = new WeakMap<RoomLayout, Under>();

/** What burns under a room's floor, planned once, a few flags at a time: its stones are lit by it, the standing ones when the fight raises them, and its embers rise from it. */
export function* kindle(room: RoomLayout): Generator<void, Under> {
  let u = planned.get(room);
  if (!u) {
    const plan = yield* planFloor(room.half - DUNGEON.wall / 2, CRYPT.seed);
    planned.set(room, (u = { plan, burners: burnersOf(plan, { x: room.x, y: room.level, z: room.z }) }));
  }
  return u;
}

/** The same, at once: for whoever comes to it when it has been planned. */
export const fireUnder = (room: RoomLayout): Under => planned.get(room) ?? finish(kindle(room));
