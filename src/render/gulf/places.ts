/**
 * Where everything in the gulf hangs (2027-01-02; data/gulf.ts; docs/SLUMBER.md): worked out once from the stair itself, so that nothing of it comes near a step, a terrace or the span, wherever the flights
 * are laid. Pure: no drawing.
 */

import type { V3 } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { GULF } from '../../data/gulf';
import { roomPoint, type DungeonLayout, type RoomLayout } from '../../world/dungeonKit';

export interface Hung extends V3 {
  /** Its radius, metres, and a chance of its own. */
  size: number;
  seed: number;
}

export interface GulfPlan {
  /** The line of the stair: the middle of each way in and way out, going down. */
  line: readonly V3[];
  head: V3;
  cavern: RoomLayout;
  gate: RoomLayout;
  /** The hub of the wheel. */
  wheel: V3;
  dreams: readonly Hung[];
  spheres: readonly Hung[];
  roots: readonly (Hung & { yaw: number; lean: number })[];
}

const SEED = 7117;
const chance = (i: number, k: number): number => hash2(i, k, SEED);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The stair's own line, room after room. */
export function stairLine(d: DungeonLayout): V3[] {
  return d.rooms.flatMap((r) => {
    const [a, b] = [roomPoint(r, 0, -r.half), roomPoint(r, 0, r.half)];
    const fall = r.def.kind === 'stair' ? r.rise : 0;
    return [{ x: a.x, y: r.level, z: a.z }, { x: b.x, y: r.level + fall, z: b.z }];
  });
}

/** Metres from p to the nearest point of the line. */
export function offLine(line: readonly V3[], p: V3): number {
  let best = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
    const len = dx * dx + dy * dy + dz * dz;
    const t = len > 0 ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / len)) : 0;
    best = Math.min(best, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t, p.z - a.z - dz * t));
  }
  return best;
}

const HALL = 9; // half a room's breadth and a little: how far what one walks on goes to either side of the line

/** The gulf about a stair. */
export function gulfPlan(d: DungeonLayout): GulfPlan {
  const room = (id: string): RoomLayout => d.rooms.find((r) => r.def.id === id)!;
  const line = stairLine(d);
  const [cavern, gate, threshold] = [room('cavern'), room('deeper'), room('threshold')];
  const top = roomPoint(threshold, 0, threshold.half);
  const head = { x: top.x, y: threshold.level, z: top.z };
  const mid = { x: (head.x + gate.x) / 2, z: (Math.min(...line.map((p) => p.z)) + Math.max(...line.map((p) => p.z))) / 2 };
  const [reachX, reachZ] = [Math.abs(head.x - gate.x) / 2, (Math.max(...line.map((p) => p.z)) - Math.min(...line.map((p) => p.z))) / 2];

  /** Whether something so big may hang there: clear of the stair, of the cavern's rock, of the world's edge, and of what hangs there already. */
  const free = (p: V3, size: number, others: readonly Hung[], apart: number): boolean => {
    if (offLine(line, p) < HALL + GULF.clear + size) return false;
    if (Math.hypot(p.x - cavern.x, p.z - cavern.z) < cavern.half + GULF.crag.beyond + 6 + size && p.y - size < cavern.level + GULF.crag.up + 6 && p.y + size > cavern.level - GULF.crag.down) return false;
    if (p.z - size < head.z + 8) return false; // (the edge of the world goes down behind the head of the stair)
    return others.every((o) => Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) > (o.size + size) * apart);
  };

  /** So many of a kind, strewn about the stair at a distance. */
  const strew = (kind: number, n: number, out: readonly [number, number], size: readonly [number, number], rise: readonly [number, number], apart: number): Hung[] => {
    const found: Hung[] = [];
    for (let i = 0; i < n * 60 && found.length < n; i++) {
      const k = found.length;
      const turn = (k * 0.6180339 + 0.19 * chance(i, kind)) * Math.PI * 2;
      const share = (k + chance(i, kind + 1)) / n;
      const far = mix(out[0], out[1], chance(i, kind + 2) ** 1.4);
      const big = mix(size[0], size[1], chance(k, kind + 3) ** 1.8) * mix(0.75, 1, (far - out[0]) / (out[1] - out[0]));
      // (about the whole of it, as a racecourse goes about its field)
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const p = { x: mid.x + c * (far + reachX) * 0.92, y: mix(rise[1], rise[0], ((share * 7.31) % 1)), z: mid.z + s * far * 0.6 + Math.sign(s) * reachZ * Math.min(1, Math.abs(s) * 1.25) * chance(i, kind + 4) ** 0.5 };
      if (free(p, big, found, apart)) found.push({ ...p, size: big, seed: chance(k, kind + 5) });
    }
    return found;
  };

  const dreams = strew(10, GULF.dreams.of, GULF.dreams.out, GULF.dreams.size, GULF.dreams.rise, 1.15);
  const spheres = strew(40, GULF.spheres.of, GULF.spheres.out, GULF.spheres.size, GULF.spheres.rise, 1.5);

  // The roots come down about the last flights, on both sides of them, and close in toward the gate.
  const roots: (Hung & { yaw: number; lean: number })[] = [];
  const last = line.filter((p) => Math.abs(p.x - gate.x) < 1 && p.y < mix(head.y, gate.level, 0.55));
  for (let i = 0; i < GULF.roots.of * 40 && roots.length < GULF.roots.of && last.length > 1; i++) {
    const k = roots.length;
    const t = (k + 0.5 * chance(i, 70)) / GULF.roots.of;
    const by = last[Math.min(last.length - 1, Math.floor(t * last.length))]!;
    const side = k % 2 ? 1 : -1;
    const far = mix(GULF.roots.out[1], GULF.roots.out[0], t) * mix(0.75, 1.25, chance(i, 71));
    const tall = mix(GULF.roots.tall[0], GULF.roots.tall[1], chance(k, 72));
    const p = { x: gate.x + side * (far + 4), y: by.y - tall * mix(0.35, 0.55, chance(k, 73)), z: by.z + (chance(i, 74) - 0.5) * 16 };
    const thick = tall * 0.13; // (the trunk of it: its own roots spread at its foot, well below the steps)
    if (Math.abs(p.x - gate.x) < HALL + 4 + thick || Math.abs(p.x - head.x) < HALL + thick) continue; // (neither stands in this leg nor goes up through the other)
    if (!roots.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > (o.size + tall) * 0.1)) continue;
    roots.push({ ...p, size: tall, seed: chance(k, 75), yaw: chance(k, 76) * Math.PI * 2, lean: (chance(k, 77) - 0.5) * 0.24 });
  }
  const turn = room('turn_1');
  const wheel = { x: turn.x + GULF.wheel.at[0], y: turn.level + GULF.wheel.at[1], z: turn.z + GULF.wheel.at[2] };
  return { line, head, cavern, gate, wheel, dreams, spheres, roots };
}
