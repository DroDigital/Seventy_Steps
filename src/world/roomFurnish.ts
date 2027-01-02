/**
 * What stands in a dungeon room (split from placements.ts in playtest round 24): its Elder Sign,
 * gate, tome, Echo cache, box of cartridges, weapon, vial, bosses, ally and spawns, and the dressing
 * of a boss's ground (round 62: and a hall's set, world/hallSet.ts). Pure.
 */

import { yawOf, type XZ } from '../core/geom';
import { reliquaryName, type Dir } from '../data/dungeons';
import type { RegionDef } from '../data/regions';
import { arenaStyle } from '../data/arenaStyles';
import { DUNGEON } from '../data/tuning';
import { isWeapon, WEAPONS } from '../data/weapons';
import { roomProps } from './arenaDecor';
import { floorAt, roomPoint, type RoomLayout } from './dungeonKit';
import { roomSpots, type Part } from './dungeonParts';
import { hallProps, hasHallSet, hasRoomSet, roomSetProps } from './hallSet';
import type { SpawnPoint, WorldLayout } from './placements';
import type { Prop } from './props';
import { DIRS, OPPOSITE, yawOfDir } from './worldMap';

export type SignFn = (region: string, x: number, z: number, y: number, id: string, name: string, face: Dir, dream?: boolean, at?: XZ) => void;
export type GateFn = (region: string, x: number, z: number, y: number, id: string, name: string, to: string, face: Dir) => void;

/**
 * The fight's ring in a boss's room: the room's own circle, moved toward a boss seated off its middle (`bossAt`) just far enough to take
 * it in with DUNGEON.seatRoom of floor to spare (2026-12-14: the Whisperer in the farther corner, where the circle did not reach).
 */
export function bossRing(r: RoomLayout, at: XZ): { x: number; z: number; radius: number } {
  const radius = r.half - DUNGEON.wall;
  const [dx, dz] = [at.x - r.x, at.z - r.z];
  const d = Math.hypot(dx, dz);
  const over = d - (radius - DUNGEON.seatRoom);
  return over <= 0 ? { x: r.x, z: r.z, radius } : { x: r.x + (dx / d) * over, z: r.z + (dz / d) * over, radius };
}

/** What stands in a dungeon room: its Elder Sign, gate, tome or Echo cache, a weapon, bosses, allies and spawns. */
export function furnish(w: WorldLayout, region: RegionDef, dungeon: string, r: RoomLayout, sign: SignFn, gate: GateFn, spawn: (s: SpawnPoint) => void, parts: readonly Part[], cache?: number, boxed?: number, silver = false): Prop[] {
  const s = roomSpots(r);
  const pt = ([u, v]: readonly [number, number]) => {
    const p = roomPoint(r, u, v);
    return { ...p, y: floorAt(r, p.x, p.z) };
  };
  const face = yawOfDir(r.entry); // things in a room turn toward whoever comes in
  const d = r.def;
  if (d.sign) {
    const p = pt(s.sign);
    sign(region.id, p.x, p.z, p.y, d.sign.id, d.sign.name, r.axis, false, roomPoint(r, ...(d.sign.rest ?? s.rest)));
  }
  if (d.gate) {
    const p = pt(s.gate);
    gate(region.id, p.x, p.z, p.y, d.gate.id, d.gate.name, d.gate.to, OPPOSITE[r.axis]);
  }
  if (d.tome) {
    const p = pt(s.tome);
    w.tomes.push({ name: d.tome.name, insight: d.tome.insight, region: region.id, at: { x: p.x, z: p.z, yaw: face } });
  }
  if (d.paper) {
    const p = pt(d.paper.at);
    w.tomes.push({ name: d.paper.name, insight: 0, note: true, region: region.id, at: { x: p.x, z: p.z, yaw: face } });
  }
  if (d.hoard) { // a secret room's reliquary (2026-11-29): beside its tome, or where a dead end's casket would lie, which it replaces
    const beside: readonly [number, number] = d.kind === 'corridor' ? [s.tome[0], s.tome[1] - 3] : d.kind === 'hall' || d.kind === 'stair' ? [s.tome[0], -s.tome[1]] : [-s.tome[0], s.tome[1]]; // back along a corridor's lane, toward its door (a dead end's wall stands close behind its tome); across a hall; the other side of a pit's ledge
    const p = pt(d.tome ? beside : s.tome);
    w.tomes.push({ name: reliquaryName(dungeon, d.id), insight: 0, echoes: d.hoard.echoes, stones: d.hoard.stones, shard: d.hoard.shard, region: region.id, at: { x: p.x, z: p.z, yaw: face } });
  } else if (cache) {
    const p = pt(s.tome);
    w.tomes.push({ name: `Echoes: ${dungeon}/${d.id}`, insight: 0, echoes: cache, region: region.id, at: { x: p.x, z: p.z, yaw: face } });
  }
  if (boxed) {
    const p = pt([s.tome[0], -s.tome[1]]);
    w.tomes.push({ name: `Cartridges: ${dungeon}/${d.id}`, insight: 0, rounds: boxed, ...(silver && { silver }), region: region.id, at: { x: p.x, z: p.z, yaw: face } });
  }
  if (d.weapon && isWeapon(d.weapon)) {
    const p = pt([s.tome[0], -s.tome[1]]);
    w.tomes.push({ name: WEAPONS[d.weapon].name, insight: 0, weapon: d.weapon, region: region.id, at: { x: p.x, z: p.z, yaw: face } });
  }
  if (d.vial) {
    const p = pt(d.boss ? d.bossAt ?? s.centre : d.tome ? [s.tome[0], -s.tome[1]] : s.tome); // a horror's comes once it is slain, where it first stood: floor known to be clear, in the middle of the hall (2026-12-28; it lay off by a wall from the first)
    w.tomes.push({ name: d.vial, insight: 0, vial: true, ...(d.boss && { after: d.boss.map((id) => `boss:${id}`) }), region: region.id, at: { x: p.x, z: p.z, yaw: face } });
  }
  const spread = r.size === 3 ? 6 : 2.5;
  (d.boss ?? []).forEach((id, k) => {
    const [u, v] = d.bossAt ?? s.centre;
    const p = pt([u + (k - ((d.boss?.length ?? 1) - 1) / 2) * spread, v]);
    const gap = (q: XZ): number => Math.max(Math.abs(q.x - r.x), Math.abs(q.z - r.z)) - (r.half - DUNGEON.wall / 2); // its floor the whole room, corners and all, to its walls' inner face: the doorways' mouths hold a held fight
    const yaw = d.bossAt ? yawOf(r.x - p.x, r.z - p.z) : face; // (seated off the middle: turned to it, its back to the walls)
    spawn({ id: `boss:${id}`, entity: id, variant: d.variant, region: region.id, at: { x: p.x, z: p.z, yaw }, unique: true, arena: { ...(d.bossAt ? bossRing(r, p) : { x: r.x, z: r.z, radius: r.half - DUNGEON.wall }), gap } }); // (a pit's or a well's boss stands off its middle in a ring of the room's own, as ever)
  });
  const ring = [...s.ring];
  const next = (): XZ => roomPoint(r, ...(ring.shift() ?? [0, 0]));
  if (d.ally) spawn({ id: `ally:${d.ally}`, entity: d.ally, region: region.id, at: { ...(d.allyAt ? roomPoint(r, ...d.allyAt) : next()), yaw: face }, unique: false }); // (round 123: at a place of its own, if it has one)
  (d.spawns ?? []).forEach((id, k) => spawn({ id: `room:${dungeon}:${d.id}:${k}`, entity: id, region: region.id, at: { ...next(), yaw: face }, unique: false }));
  (d.lurk ?? []).forEach((id, k) => spawn({ id: `room:${dungeon}:${d.id}:lurk:${k}`, entity: id, region: region.id, at: { ...roomPoint(r, ...(s.lurk[k] ?? s.centre)), yaw: face }, unique: false, lurk: true })); // round 127: lying in wait, aside from the way in
  if (!d.boss) return hasRoomSet(`${dungeon}/${d.id}`) ? roomSetProps(`${dungeon}/${d.id}`, r, parts) : []; // (round 79: a room with a set of its own, data/roomSets.ts)
  const ax = DIRS[r.axis];
  const away = d.gate ? { x: ax.z, z: -ax.x } : ax; // the far side, or beside it when a gate stands there
  const style = arenaStyle(d.boss[0]);
  const set = hasHallSet(d.boss[0]); // a hall with a set of its own (round 62) has it in place of the style's two rows of one piece
  const dressing = roomProps(set ? { ...style, hall: undefined } : style, r.x, r.z, r.level, r.half - DUNGEON.wall, away);
  return set ? [...dressing, ...hallProps(d.boss[0], r, parts, dressing)] : dressing;
}
