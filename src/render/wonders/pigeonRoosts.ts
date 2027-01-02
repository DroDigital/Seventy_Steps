/**
 * Where the pigeons of Providence sit (2027-01-01; data/wondersFaunaWing.ts PIGEONS): along the ridges of its roofs, the ledges of its steeples and whatever else of them lies level and open, found
 * on the building as it is drawn (render/perches.ts), one roof at a time. None on the black church of Federal Hill, nor anywhere near it. Render only.
 */

import type { V3 } from '../../core/geom';
import { createRng, hash2, type Rng } from '../../core/rng';
import { PIGEONS } from '../../data/wondersFaunaWing';
import { chunkContent } from '../../world/chunks';
import { worldLayout } from '../../world/placements';
import type { Prop } from '../../world/props';
import { surface } from '../../world/terrain';
import { chunkOf } from '../../world/worldMap';
import { drawnOf, topsOver, type Drawn } from '../perches';
import { between, bird, type Roost, type Seat } from './pigeonLife';

const P = PIGEONS;
const [STEP, LEVEL] = [0.11, 0.035]; // metres from one place tried to the next; and how far two of a row may be apart in height

/** The church that is shunned: its steeple, over the room it is entered by, and every part of it. */
export function shunnedChurch(): { at: V3; rooms: readonly V3[] } | null {
  const d = worldLayout().dungeons.find(({ layout }) => layout.def.id === P.shunned.house)?.layout;
  const rooms = d?.rooms.filter((r) => r.level > d.base - 1).map((r) => ({ x: r.x, y: d.base, z: r.z }));
  return d && rooms?.length ? { at: rooms[0]!, rooms } : null;
}

/** The roofs of chunk (cx, cz) that have pigeons. */
export function roofsIn(cx: number, cz: number, rooms: readonly V3[]): Prop[] {
  const content = chunkContent(cx, cz);
  if (content.region?.id !== P.region) return [];
  return content.props.filter((p) => {
    if (p.kind !== 'steeple' && !(p.kind === 'house' && hash2(Math.round(p.x * 4), Math.round(p.z * 4), 611) < P.houses)) return false;
    return rooms.every((r) => Math.hypot(r.x - p.x, r.z - p.z) > P.shunned.keeps);
  });
}

/** Every place on it that one could sit, in lines: along its ridges and its ledges. */
function lines(p: Prop, d: Drawn): Seat[][] {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const at = (x: number, z: number): { x: number; z: number } => ({ x: p.x + x * c + z * s, z: p.z - x * s + z * c });
  const [w, h] = [p.w / 2 + 0.5, p.d / 2 + 0.5];
  const out: Seat[][] = [];
  const floor = surface(p.x, p.z);
  for (const lengthwise of [true, false]) {
    const [long, wide] = lengthwise ? [w, h] : [h, w];
    const going: { u: number; y: number; row: Seat[] }[] = []; // the lines that are still being followed
    for (let v = -long; v <= long; v += STEP) {
      // across it here: where it is highest, and where it is level
      const found: { u: number; y: number }[] = [];
      let [before, last] = [-Infinity, -Infinity];
      const across: { u: number; y: number; up: number }[] = [];
      for (let u = -wide; u <= wide; u += STEP) {
        const q = lengthwise ? at(v, u) : at(u, v);
        const top = topsOver(d, q.x, q.z);
        across.push({ u, y: top?.y ?? -Infinity, up: top?.up ?? 0 });
      }
      across.forEach((a, i) => {
        const next = across[i + 1]?.y ?? -Infinity;
        const crest = a.y > last - 1e-4 && a.y >= next && a.y > before && Number.isFinite(a.y) && Number.isFinite(last) && Number.isFinite(next);
        const brink = a.up > 0.9 && (last < a.y - 0.4 || next < a.y - 0.4); // (the edge of something level)
        if ((crest || brink) && a.y > floor + P.least) found.push({ u: a.u, y: a.y });
        [before, last] = [last, a.y];
      });
      for (const f of found) {
        const line = going.find((g) => g.row.length && Math.abs(g.y - f.y) < LEVEL && Math.abs(g.u - f.u) < STEP * 1.5);
        const q = lengthwise ? at(v, f.u) : at(f.u, v);
        const aside = lengthwise ? at(0, f.u < 0 ? -1 : 1) : at(f.u < 0 ? -1 : 1, 0);
        const seat: Seat = { ...q, y: f.y, yaw: Math.atan2(aside.x - p.x, aside.z - p.z) };
        if (line) {
          line.row.push(seat);
          [line.u, line.y] = [f.u, f.y];
        } else {
          const row = [seat];
          going.push({ u: f.u, y: f.y, row });
          out.push(row);
        }
      }
      for (const g of going) {
        const end = g.row[g.row.length - 1]!;
        const q = lengthwise ? at(v, g.u) : at(g.u, v);
        if (Math.hypot(end.x - q.x, end.z - q.z) > STEP * 2.5) g.y = NaN; // (it has come to its end)
      }
    }
  }
  return out.filter((row) => row.length * STEP > 0.8);
}

/** The row on `p`, and who sits in it; null where nothing of it will bear one. */
export function roostOn(p: Prop): Roost | null {
  const rng = createRng(Math.round(p.x * 16) * 7349 + Math.round(p.z * 16) * 131 + 17);
  const all = lines(p, drawnOf(p, P.region)).sort((a, b) => b.length * (b[0]!.y - p.y + 2) - a.length * (a[0]!.y - p.y + 2));
  const seats: Seat[] = [];
  for (const row of all.slice(0, 3)) {
    let gap = between(rng, P.apart) * 0.5;
    const side = rng() < 0.7 ? 0 : Math.PI;
    row.forEach((s, i) => {
      gap -= i ? Math.hypot(s.x - row[i - 1]!.x, s.z - row[i - 1]!.z) : 0;
      if (gap > 0 || seats.length >= P.seats || seats.some((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) < P.apart[0])) return;
      gap = between(rng, P.apart) * (rng() < P.gap ? 2.4 : 1);
      seats.push({ ...s, yaw: s.yaw + (rng() < 0.86 ? side : side + Math.PI) + (rng() - 0.5) * 0.7 });
    });
    if (seats.length >= P.row[1] + 4) break;
  }
  if (seats.length < P.row[0]) return null;
  const at = seats.reduce((m, s) => ({ x: m.x + s.x / seats.length, y: m.y + s.y / seats.length, z: m.z + s.z / seats.length }), { x: 0, y: 0, z: 0 });
  const roost: Roost = { seats, birds: [], at, bows: between(rng, P.bows) * rng() };
  settle(roost, Math.min(seats.length - 2, Math.round(between(rng, P.row))), rng);
  return roost;
}

/** So many come to sit on it, side by side from somewhere along it. */
export function settle(roost: Roost, n: number, rng: Rng): void {
  const from = Math.floor(rng() * Math.max(1, roost.seats.length - n));
  for (const seat of roost.seats.slice(from, from + n)) roost.birds.push(bird(seat, seat, rng));
}

/** The chunks within `reach` metres of a point. */
export function* chunksNear(at: V3, reach: number): Generator<readonly [number, number]> {
  for (let cx = chunkOf(at.x - reach); cx <= chunkOf(at.x + reach); cx++) for (let cz = chunkOf(at.z - reach); cz <= chunkOf(at.z + reach); cz++) yield [cx, cz];
}
