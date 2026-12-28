/**
 * The floor of a court whose stones are laid one at a time (2026-12-25; data/courtFloors.ts), as pieces of the court: a square of it each, so that a
 * chunk of the land builds and shows its own. Paving: walked on, no collider (world/walkOver.ts). Pure; render/floors/ draws them.
 */

import { BED, COURT_FLOORS } from '../data/courtFloors';
import type { Bed } from './arenaGround';
import type { Court } from './placeKit';
import type { Prop } from './props';

export const PAVED = { id: 'court_paving', square: 9 } as const; // metres a side

/** The floor of `boss`'s court. */
export function courtPaving(c: Court, boss: string): Prop[] {
  const floor = COURT_FLOORS[boss];
  if (!floor) return [];
  const { square } = PAVED;
  const half = square / 2;
  const reach = c.R + floor.reach;
  const n = Math.ceil(reach / square);
  const yaw = Math.atan2(c.f.x, c.f.z);
  const out: Prop[] = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const near = Math.hypot(Math.max(0, Math.abs(i * square) - half), Math.max(0, Math.abs(j * square) - half));
    if (near > reach) continue;
    const at = c.put(j * square, -i * square); // (a plan's x is to the right of the way out)
    out.push({ kind: 'set', x: at.x, y: c.s.y, z: at.z, w: half, d: half, h: 0.03, yaw, seed: 9000 + out.length, laid: true, set: { id: PAVED.id, scale: 1, round: false, walk: true, paves: { boss, ring: c.R, square: [i, j] } } });
  }
  return out;
}

/** What the stones of an arena's court are laid in; null where no floor is laid, or its bed is the land's own turf. */
export function courtBed(a: { x: number; z: number; radius: number; bosses: readonly string[] }): Bed | null {
  const floor = COURT_FLOORS[a.bosses[0] ?? ''];
  const deep = floor?.bed ?? BED;
  if (!floor || deep <= 0) return null;
  const [r, g, b] = floor.tones[0];
  return { x: a.x, z: a.z, radius: a.radius, reach: floor.reach, tint: [r * deep, g * deep, b * deep] };
}
