/**
 * Where a dungeon meets the land (2026-11-29, asked: "the buildings doesnt seem connected to the ground properly and the edge is really
 * sharp"): the foot of each outer wall a house-kit dungeon stands on the ground with, and the foot of each bank a barrow is heaped to, as
 * footprints of the kind a prop leaves (groundContact.ts): the terrain under them is darkened and turned to earth, and the plants of the
 * ground stand thicker along them (render/baseCover.ts), so a wall rises out of trodden earth and weeds and not off a clean line. Pure.
 */

import { WORLD } from '../data/tuning';
import { floorRange, kitOfRoom } from './dungeonKit';
import { MOUND_FOOT } from './dungeonParts';
import type { Contact } from './groundContact';
import { grounded } from './moundBanks';
import { worldLayout, type Dungeon } from './placements';
import { DIRS } from './worldMap';

const REACH = 3.2; // metres from a wall's (or a bank's) foot that the ground is marked
const CLAD = 0.2; // a house's facing and plinth stand this far off its wall

const all = new WeakMap<object, Contact[]>();

/** A dungeon's footprints on the land: its house walls' feet and its banks' feet. */
export function dungeonContacts(d: Dungeon): Contact[] {
  let out = all.get(d);
  if (out) return out;
  out = [];
  const L = d.layout;
  for (const p of d.parts) {
    if (p.shape !== 'box' || !p.outer || !grounded(L, p)) continue;
    const r = L.rooms[p.room];
    const kit = kitOfRoom(L, r);
    const n = DIRS[p.outer];
    if (kit.shell === 'building' && floorRange(r)[0] >= L.base - 1.5) {
      const [x0, x1, z0, z1] = [p.min.x - (n.x < 0 ? CLAD : 0), p.max.x + (n.x > 0 ? CLAD : 0), p.min.z - (n.z < 0 ? CLAD : 0), p.max.z + (n.z > 0 ? CLAD : 0)];
      out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, yaw: 0, round: false, reach: REACH });
    } else if (kit.shell === 'mound' && kit.roof !== 'open' && floorRange(r)[1] + 6 > L.base) {
      const foot = MOUND_FOOT + 0.6; // the bank's toe, where it goes into the ground
      const [x0, x1, z0, z1] = [n.x < 0 ? p.min.x - foot : p.min.x, n.x > 0 ? p.max.x + foot : p.max.x, n.z < 0 ? p.min.z - foot : p.min.z, n.z > 0 ? p.max.z + foot : p.max.z];
      out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, yaw: 0, round: false, reach: REACH * 0.8 });
    }
  }
  all.set(d, out);
  return out;
}

/** The dungeons' footprints that reach the chunk (cx, cz); `own` keeps only those whose middle lies in it (each laid once, for the plants). */
export function dungeonContactsNear(cx: number, cz: number, own = false): Contact[] {
  const [x0, z0, s] = [cx * WORLD.chunk, cz * WORLD.chunk, WORLD.chunk];
  const out: Contact[] = [];
  for (const d of worldLayout().dungeons) {
    const r = d.layout.rect;
    if (r.x1 + 12 < x0 || r.x0 - 12 > x0 + s || r.z1 + 12 < z0 || r.z0 - 12 > z0 + s) continue;
    for (const c of dungeonContacts(d)) {
      if (own ? c.x >= x0 && c.x < x0 + s && c.z >= z0 && c.z < z0 + s : c.x + c.hx + c.reach > x0 && c.x - c.hx - c.reach < x0 + s && c.z + c.hz + c.reach > z0 && c.z - c.hz - c.reach < z0 + s) out.push(c);
    }
  }
  return out;
}
