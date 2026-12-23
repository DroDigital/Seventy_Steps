/**
 * Torches step aside (2026-12-22, found with "windows are clipping into furniture and doorway"). A dungeon's torches are hung as its walls
 * are built, evenly, before any room is dressed, and a room's own builder hangs its portraits, doors and tablets by the tale, often in the
 * middle of a wall: where a torch had been hung there too, its bracket stood through the painting. So once a room's builder is done, each
 * torch that stands in or before what it laid is moved along its wall to the nearest place that is free; and where the whole wall is taken, a
 * case of books or a great window from end to end, it is not hung (2026-12-23: ten had stayed where they were, one of them alight in a
 * bookcase). Render only.
 */

import type * as THREE from 'three';
import type { Prop } from '../world/props';
import type { RoomLayout } from '../world/dungeonKit';
import type { Piece } from './roomLedger';
import { bracketOf } from './sconces';
import { eachPoint, type Box6 } from './surfacePoints';
import type { LightSpot } from './worldLights';

/** The room a torch takes, from its flame's foot: metres either way along the wall, under it (its plate and arm), over it (its flame, and a hand's breadth of air; `tip`: the flame alone, where there is no better place), and out from the wall's face: from beyond any panelling to a little before its cup. */
const TAKES = { along: 0.14, under: 0.42, over: 0.6, tip: 0.45, from: 0.075, to: 0.42 } as const;
/** Metres out from its wall a torch may be set, on what the whole wall is faced with (a street's house fronts), where no bare wall is left. */
const PROUD = [0, 0.1, 0.16] as const;
/** Metres two torches of one room keep between them. */
const APART = 2.6;
/** What hangs flat on a wall to be seen: its foot over this (a dado's rail is no picture), and at least and at most this wide and high. */
const PICTURE = { foot: 0.9, least: 0.12, most: 4.2 } as const;

const meet = (a: Box6, b: Box6, gap = 0): boolean => [0, 1, 2].every((k) => a[k]! < b[k + 3]! + gap && b[k]! < a[k + 3]! + gap);

/** Whether a point of any of `laid` lies in the box. */
function filled(box: Box6, laid: readonly THREE.BufferGeometry[]): boolean {
  let met = false;
  for (const g of laid) {
    if (met) return true;
    if (!g.boundingBox) g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    if (!meet(box, [min.x, min.y, min.z, max.x, max.y, max.z])) continue;
    eachPoint(g, 0.06, (at, n) => {
      for (let i = 0; i < n && !met; i += 3) met = at[i]! > box[0] && at[i]! < box[3] && at[i + 1]! > box[1] && at[i + 1]! < box[4] && at[i + 2]! > box[2] && at[i + 2]! < box[5];
      return met;
    }, box);
  }
  return met;
}

/**
 * Moves the torches of room `r` off what its builder laid (`laid`, its pieces `pieces`, both in the world's frame) and its set stands. Those with nowhere to go are given back, their
 * brackets' geometry marked `userData.out`: whoever has them takes them down (dungeonDressing.ts their lights, siteMeshes.ts their brackets).
 */
export function torchesMakeWay(r: RoomLayout, torches: readonly LightSpot[], laid: readonly THREE.BufferGeometry[], pieces: readonly Piece[], decor: readonly Prop[]): LightSpot[] {
  const down: LightSpot[] = [];
  if (!laid.length) return down;
  const solid = laid.filter((g) => !g.userData.soft);
  const mine = torches.filter((t) => Math.abs(t.x - r.x) < r.half && Math.abs(t.z - r.z) < r.half);
  for (const t of mine) {
    const b = bracketOf(t);
    if (!b) continue;
    const [nx, nz] = b.out; // which way its wall's face looks
    const [ax, az] = [Math.abs(nz), Math.abs(nx)]; // along the wall
    const box = (dx: number, dy: number, dz: number, from: number, to: number, up: number = TAKES.over): Box6 => {
      const [fx, fz] = [b.face[0] + dx, b.face[1] + dz]; // on the wall's face, behind the flame
      const xs = [fx + nx * from - ax * TAKES.along, fx + nx * to + ax * TAKES.along, fx + nx * from + ax * TAKES.along, fx + nx * to - ax * TAKES.along];
      const zs = [fz + nz * from - az * TAKES.along, fz + nz * to + az * TAKES.along, fz + nz * from + az * TAKES.along, fz + nz * to - az * TAKES.along];
      return [Math.min(...xs), t.y + dy - TAKES.under, Math.min(...zs), Math.max(...xs), t.y + dy + up, Math.max(...zs)];
    };
    const free = (dx: number, dy: number, dz: number, proud = 0, over: number = TAKES.over): boolean => {
      const plate = box(dx, dy, dz, 0, proud + TAKES.from, 0);
      if (pieces.some((p) => { // a picture, a window, a door behind it
        const [w, h] = [ax ? p.box[3] - p.box[0] : p.box[5] - p.box[2], p.box[4] - p.box[1]];
        return p.box[1] > p.floor + PICTURE.foot && Math.min(w, h) >= PICTURE.least && w <= PICTURE.most && meet(plate, p.box);
      })) return false;
      if (filled(box(dx, dy, dz, proud + TAKES.from, proud + TAKES.to, over), solid)) return false;
      if (proud && !filled(box(dx, dy, dz, proud - 0.05, proud + 0.01, 0), solid)) return false; // (its plate on something)
      const [x, y, z] = [t.x + dx, t.y + dy, t.z + dz];
      return !decor.some((q) => Math.hypot(q.x - x, q.z - z) < Math.max(q.w, q.d) + 0.25 && q.y + q.h > y - 0.5 && q.y < y + TAKES.over);
    };
    if (free(0, 0, 0)) continue;
    const others = b.others().filter(([dx, , dz]) => mine.every((o) => o === t || Math.hypot(o.x - t.x - dx, o.z - t.z - dz) > APART));
    const to = PROUD.flatMap((proud) => {
      const m = (proud ? [[0, 0, 0] as const, ...others] : others).find(([dx, dy, dz]) => free(dx, dy, dz, proud));
      return m ? [[m[0] + nx * proud, m[1], m[2] + nz * proud] as const] : [];
    })[0];
    if (!to) {
      if (free(0, 0, 0, 0, TAKES.tip)) continue;
      for (const g of b.parts) g.userData = { ...g.userData, out: true }; // (its own: a copied geometry shares its form's userData with every other copy, and all the torches of that form went)
      down.push(t);
      continue;
    }
    for (const g of b.parts) g.translate(...to);
    [t.x, t.y, t.z] = [t.x + to[0], t.y + to[1], t.z + to[2]];
  }
  return down;
}
