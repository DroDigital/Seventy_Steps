/**
 * Echo caches (playtest round 4): a casket of Echoes waits in each of a dungeon's dead ends — a
 * room nothing opens off, holding no Elder Sign, gate, boss, tome, vial, weapon or ally — so searching a
 * dungeon to its corners pays; a dungeon without such a room keeps one in its deepest free room
 * (a lair: the room before its master). It holds a few times the richest bounty among the
 * dungeon's creatures, so deeper places pay more. Round 22: a box of cartridges lies in each of those
 * rooms too, beside the casket (the revolver's rounds are few). 2026-12-27: where silver hurts what the dungeon is about, the last of
 * those boxes that lies before its master is of silver, so one who searches the place on the way finds the thing for it. Pure data math.
 */

import type { DungeonDef, RoomDef } from '../data/dungeons';
import { getEntity } from '../data/registry';
import { CACHE, GUN } from '../data/tuning';

/** The rooms of `def` that a cache may lie in. */
const freeRooms = (def: DungeonDef): RoomDef[] => def.rooms.filter((r) => r.from && !r.sign && !r.gate && !r.boss && !r.tome && !r.vial && !r.ally && !r.weapon);

/** The rooms gone through on the way to room `id`, itself the first. */
function wayTo(def: DungeonDef, id: string | undefined): string[] {
  const r = def.rooms.find((x) => x.id === id);
  return r ? [r.id, ...wayTo(def, r.from)] : [];
}

const depth = (def: DungeonDef, id: string): number => wayTo(def, id).length;
const deepestOf = (def: DungeonDef, rooms: readonly RoomDef[]): RoomDef | undefined => [...rooms].sort((a, b) => depth(def, b.id) - depth(def, a.id))[0];

/** The rooms of `def` that keep a cache: its dead ends, or its deepest free room when it has none. */
function cacheRooms(def: DungeonDef): string[] {
  const opened = new Set(def.rooms.map((r) => r.from));
  const through = new Set((def.links ?? []).filter((l) => l.kind !== 'window').flatMap((l) => [l.from, l.to])); // (round 127: a room a loop passes through is no dead end)
  const free = freeRooms(def);
  const ends = free.filter((r) => !opened.has(r.id) && !through.has(r.id));
  const deepest = deepestOf(def, free);
  return (ends.length ? ends : deepest ? [deepest] : []).map((r) => r.id);
}

/** The Echoes cached in `def`, by room id. */
export function echoCaches(def: DungeonDef): Map<string, number> {
  const bounty = Math.max(0, ...def.rooms.flatMap((r) => r.spawns ?? []).map((id) => getEntity(id)?.drops.echoes ?? 0));
  const amount = Math.min(CACHE.most, Math.max(CACHE.least, Math.round((bounty * CACHE.bounties) / 10) * 10));
  return new Map(cacheRooms(def).map((id) => [id, amount]));
}

/**
 * The room of `def` whose box is of silver, where a horror that waits there is hurt by it: the last room with a cache that is come to before
 * the last such horror; where every one of them lies past its lair (the Shunned House keeps its only one there), the deepest free room before it.
 */
export function silverRoom(def: DungeonDef): string | undefined {
  const lair = def.rooms.filter((r) => r.boss?.some((id) => getEntity(id)?.weak?.includes('silver'))).at(-1);
  if (!lair) return undefined;
  const before = (id: string): boolean => !wayTo(def, id).includes(lair.id);
  return cacheRooms(def).filter(before).at(-1) ?? deepestOf(def, freeRooms(def).filter((r) => r.kind !== 'stair' && before(r.id)))?.id;
}

/** The rounds boxed in `def`, by room id: a few in each room that keeps a cache, and those of silver. */
export function roundCaches(def: DungeonDef): Map<string, number> {
  const silver = silverRoom(def);
  return new Map([...cacheRooms(def), ...(silver ? [silver] : [])].map((id) => [id, GUN.cache]));
}
