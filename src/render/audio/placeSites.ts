/**
 * Where the places' sounds stand (2026-12-28; docs/PLACE_SOUND.md). The tables (data/places/) say what a dungeon, a hall and an arena
 * sound of; here each thing is given its places in the world: at the set pieces really laid there, or at a spot of its room's or its
 * ring's own frame. Worked out once for each dungeon and arena, when it is first asked for. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { PlaceThing, PlaceZone, StageSound, Where } from '../../data/placeSound';
import { DUNGEON_SOUND, STAGE_SOUND } from '../../data/places';
import { roomPoint, type DoorLayout, type DungeonLayout, type RoomLayout } from '../../world/dungeonKit';
import { worldLayout, type ArenaPlace, type Dungeon } from '../../world/placements';
import type { Prop } from '../../world/props';

/** One place of a thing: `at` where it sounds, `reach` how far its own body stands about that (a wall is not looked for within it), `n` which of its places. */
export interface Sited {
  key: string;
  thing: PlaceThing;
  at: V3;
  floor: number; // the floor it stands on
  reach: number;
}

export interface StageSite {
  id: string; // the horror's id: STAGE_SOUND's
  spawns: readonly string[]; // `boss:<id>`: slain for good
  sound: StageSound;
  x: number;
  z: number;
  y: number;
  radius: number;
  room: RoomLayout | null; // a hall; null: an open arena
  things: Sited[];
}

export interface ZoneSite {
  key: string;
  sound: PlaceZone;
  things: Sited[];
}

export interface DungeonSites {
  layout: DungeonLayout;
  zones: ZoneSite[];
  zoneOf(room: RoomLayout): ZoneSite | null;
  stageOf(room: RoomLayout): StageSite | null;
  stages: StageSite[];
  doorsOf(room: RoomLayout): readonly DoorLayout[];
}

const HEIGHT = 1.1; // metres over the floor a thing sounds from, unless it says
const DEG = Math.PI / 180;

const floorOf = (r: RoomLayout): number => r.level;
const inRoom = (r: RoomLayout, p: { x: number; z: number }): boolean => p.x >= r.rect.x0 && p.x <= r.rect.x1 && p.z >= r.rect.z0 && p.z <= r.rect.z1;
const list = (at: PlaceThing['at']): readonly Where[] => (Array.isArray(at) ? (at as readonly Where[]) : [at as Where]);

/** The set pieces called `id` among `decor`, each a place. */
const pieces = (decor: readonly Prop[], id: string): Prop[] => decor.filter((p) => p.set?.id === id || (!p.set && `prop:${p.kind}` === id));

const atPiece = (key: string, thing: PlaceThing, p: Prop, h: number | undefined): Sited => ({
  key, thing, floor: p.y, reach: Math.max(p.w, p.d) + 0.3, at: { x: p.x, y: p.y + (h ?? Math.min(HEIGHT, p.h * 0.6)), z: p.z },
});

/** The places of `thing` in a dungeon's rooms: `rooms` those it may stand in, `own` the room a frame position is in when it names none. */
function sitedIn(thing: PlaceThing, name: string, decor: readonly Prop[], rooms: readonly RoomLayout[], own: RoomLayout | null): Sited[] {
  const out: Sited[] = [];
  for (const w of list(thing.at)) {
    if ('piece' in w) {
      for (const p of pieces(decor, w.piece)) if (rooms.some((r) => inRoom(r, p))) out.push(atPiece(`${name}:${out.length}`, thing, p, w.h));
    } else if ('u' in w) {
      const r = w.room ? rooms.find((x) => x.def.id === w.room) : own ?? rooms[0];
      if (!r) continue;
      const p = roomPoint(r, w.u, w.v);
      out.push({ key: `${name}:${out.length}`, thing, floor: floorOf(r), reach: 0.3, at: { x: p.x, y: floorOf(r) + (w.h ?? HEIGHT), z: p.z } });
    }
  }
  return out;
}

/** The places of `thing` in an open arena. */
function sitedAbout(thing: PlaceThing, name: string, a: ArenaPlace): Sited[] {
  const out: Sited[] = [];
  const base = Math.atan2(a.front.z, a.front.x);
  for (const w of list(thing.at)) {
    if ('piece' in w) for (const p of pieces(a.decor, w.piece)) out.push(atPiece(`${name}:${out.length}`, thing, p, w.h));
    else if ('deg' in w) {
      const th = base + w.deg * DEG;
      out.push({ key: `${name}:${out.length}`, thing, floor: a.y, reach: 0.3, at: { x: a.x + Math.cos(th) * w.m, y: a.y + (w.h ?? HEIGHT), z: a.z + Math.sin(th) * w.m } });
    }
  }
  return out;
}

function stageIn(d: Dungeon, room: RoomLayout): StageSite | null {
  const bosses = room.def.boss ?? [];
  const id = bosses.find((b) => STAGE_SOUND[b]);
  if (!id) return null;
  const sound = STAGE_SOUND[id]!;
  return {
    id, sound, room, spawns: bosses.map((b) => `boss:${b}`), x: room.x, z: room.z, y: floorOf(room), radius: room.half,
    things: (sound.things ?? []).flatMap((t, i) => sitedIn(t, `${id}#${i}`, d.decor, [room], room)),
  };
}

const kept = new WeakMap<DungeonLayout, DungeonSites>();

/** What sounds in the dungeon of `layout`, and where; null for one the world does not hold. */
export function dungeonSites(layout: DungeonLayout): DungeonSites | null {
  const had = kept.get(layout);
  if (had) return had;
  const d = worldLayout().dungeons.find((x) => x.layout === layout);
  if (!d) return null;
  const id = layout.def.id;
  const defs = DUNGEON_SOUND[id] ?? [];
  const named = new Set(defs.flatMap((z) => z.rooms ?? []));
  const of = new Map<string, ZoneSite>();
  const zones = defs.map((sound, i): ZoneSite => {
    const rooms = layout.rooms.filter((r) => (sound.rooms ? sound.rooms.includes(r.def.id) : !named.has(r.def.id)));
    const zone: ZoneSite = { key: `${id}/${i}`, sound, things: (sound.things ?? []).flatMap((t, k) => sitedIn(t, `${id}/${i}#${k}`, d.decor, rooms.filter((r) => !r.def.boss), null)) };
    for (const r of rooms) of.set(r.def.id, zone);
    return zone;
  });
  const stages = new Map<string, StageSite>();
  for (const r of layout.rooms) {
    const s = r.def.boss ? stageIn(d, r) : null;
    if (s) stages.set(r.def.id, s);
  }
  const doors = new Map<RoomLayout, DoorLayout[]>();
  for (const door of layout.doors) for (const r of [door.a, door.b]) if (r) doors.set(r, [...(doors.get(r) ?? []), door]);
  const sites: DungeonSites = {
    layout, zones, stages: [...stages.values()],
    zoneOf: (r) => of.get(r.def.id) ?? null,
    stageOf: (r) => stages.get(r.def.id) ?? null,
    doorsOf: (r) => doors.get(r) ?? [],
  };
  kept.set(layout, sites);
  return sites;
}

let arenas: StageSite[] | null = null;

/** Every open arena that has a sound of its own. */
export function arenaSites(): readonly StageSite[] {
  if (arenas) return arenas;
  arenas = [];
  for (const a of worldLayout().arenas) {
    const id = a.bosses.find((b) => STAGE_SOUND[b]);
    if (!id) continue;
    const sound = STAGE_SOUND[id]!;
    arenas.push({
      id, sound, room: null, spawns: a.bosses.map((b) => `boss:${b}`), x: a.x, z: a.z, y: a.y, radius: a.radius,
      things: (sound.things ?? []).flatMap((t, i) => sitedAbout(t, `${id}#${i}`, a)),
    });
  }
  return arenas;
}

export interface EntranceSite {
  sites: DungeonSites;
  x: number;
  y: number;
  z: number;
}

let ways: EntranceSite[] | null = null;

/** The doorways the dungeons are entered by from the open. */
export function entranceSites(): readonly EntranceSite[] {
  if (ways) return ways;
  ways = [];
  for (const { layout } of worldLayout().dungeons) {
    const door = layout.doors.find((d) => d.b === null);
    const sites = door ? dungeonSites(layout) : null;
    if (door && sites) ways.push({ sites, x: door.x, y: door.level, z: door.z });
  }
  return ways;
}
