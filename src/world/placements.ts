/**
 * The resolved world (spec §3D): every site of sites.ts and dungeons.ts in world coordinates. Elder
 * Signs and where the investigator rises at them, gates and where they deliver, tomes, arenas with
 * their ring of stones, the fixed spawns (bosses, optional bosses, allies, dungeon rooms), the pads
 * that flatten the ground under sites, and the static colliders, bucketed by chunk. Built once. Pure.
 */

import type { Doing } from '../data/openGround';
import { NOTE_SITES } from '../data/documents';
import { yawOf, type XZ } from '../core/geom';
import type { HiddenPieceDef, Place } from '../data/arena';
import type { AirSpec, CandleLook, GroundSpec } from '../data/arenaSets';
import { leafPlaces, planCourt, type Court } from './discoveryPlan';
import { DUNGEONS, type Dir } from '../data/dungeons';
import { GATE_FRAME, GATE_SOLID } from '../data/gateFrames';
import { REGIONS } from '../data/regions';
import { DREAM_DESCENT, SITES } from '../data/sites';
import { GUN, WORLD } from '../data/tuning';
import type { Enclosure } from './enclosure';
import { placeArena, propCollide } from './arenaPlace';
import { echoCaches, roundCaches, silverRoom } from './caches';
import type { Prop } from './props';
import { applySpawn, editInPlace, siteAt, siteFace } from './edits/editApply';
import { colliderBounds, type Collider } from './colliders';
import { floorAt, layoutDungeon, type DungeonLayout } from './dungeonKit';
import { hillOutside } from './hillOutside';
import { doorwayClear, dungeonParts, partCollider, windowClear, type Part } from './dungeonParts';
import { shortcutsOf, type ShortcutPlace } from './shortcutPlan';
import { landHeight } from './land';
import { restPoint, shrineColliders, standingStones } from './shrine';
import { furnish, type GateFn, type SignFn } from './roomFurnish';
import { padBounds, padGrid, type Pad } from './sitePads';
import { chunkKey, chunkOf, DIRS, toWorld, yawOfDir, type Rect } from './worldMap';

export interface SignPlace {
  id: string;
  name: string;
  region: string;
  x: number;
  z: number;
  y: number;
  face: Dir;
  dream: boolean;
  rest: Place; // where the investigator rises
  stones: readonly number[]; // the lesser stones of its shrine that stand (shrine.ts): a ring the room cannot hold is broken where the walls are
}

export interface GatePlace {
  id: string;
  name: string;
  to: string;
  region: string;
  x: number;
  z: number;
  y: number;
  face: Dir;
  arrive: Place; // where those coming through it stand
}

export interface TomePlace {
  name: string;
  insight: number;
  vial?: boolean; // a Silver Vial, not a tome
  after?: readonly string[]; // the horrors that keep it, by spawn id: it is not in the world until every one is slain (systems/keptVials.ts; 2026-12-28)
  note?: boolean; // a letter, clipping or report (documents.ts)
  echoes?: number; // an Echo cache, not a tome (caches.ts)
  stones?: number; // star-stones lying with the Echoes (a secret room's reliquary: data/dungeons.ts `hoard`; 2026-11-29)
  shard?: boolean; // ...and a shard of the Shining Trapezohedron
  weapon?: string; // a weapon lying where it was left (data/weapons.ts)
  rounds?: number; // a box of cartridges for the revolver (round 22)...
  silver?: boolean; // ...of silver (2026-12-27: caches.ts)
  region: string;
  at: Place;
}

export interface ArenaPlace {
  region: string;
  x: number;
  z: number;
  y: number;
  radius: number;
  well: boolean;
  bosses: readonly string[];
  stones: readonly { x: number; z: number; radius: number; height: number }[]; // when its ring is standing stones
  decor: Prop[]; // its ring of other pieces, its heart and its braziers (arenaDecor.ts; round 13), or its set (arenaSet.ts; round 61)
  front: XZ; // the unit vector toward its realm's nearest Elder Sign: the way in, where its candle burns (arenaFront.ts)
  ground?: GroundSpec; // the floor its set lays (arenaGround.ts)
  air?: AirSpec; // what drifts in it (render/arenaAir.ts)
  candle?: CandleLook; // what its candle stands on (world/candlePlan.ts)
  house?: Enclosure; // what stands about it, closed but for a gate at its front (enclosure.ts; arenaHouse.ts: the ring of wall, round 63)
  court?: Court; // where its discovery's pages, vigils and altars stand in the court before the gate (discoveryPlan.ts)
}

export interface SpawnPoint {
  id: string;
  entity: string;
  variant?: 'boss';
  region: string;
  at: Place;
  unique: boolean; // bosses and optional bosses stay slain
  arena?: { x: number; z: number; y?: number; tall?: number; radius: number; gap?: (p: XZ) => number }; // a boss's: its ring, and the walls of its court or its room (systems/fightTypes.ts `ArenaCircle`)
  lurk?: boolean; // round 127: it lies in wait, hidden, until it springs (systems/ambush.ts)
  does?: Doing; // what one of the open ground is about at its post (data/openGround.ts `STRAYS`; 2026-12-29)
}

export type { Pad };

export interface Dungeon {
  layout: DungeonLayout;
  parts: Part[];
  decor: Prop[]; // its boss rooms' hearts and braziers (arenaDecor.ts; round 13)
  outside: Prop[]; // what stands on its hill and about its foot (hillOutside.ts; 2026-12-23)
}

export interface ChunkStatics {
  colliders: Collider[];
  pads: Pad[];
  dungeons: DungeonLayout[];
  spawns: SpawnPoint[];
}

export interface WorldLayout {
  signs: SignPlace[];
  gates: GatePlace[];
  tomes: TomePlace[];
  arenas: ArenaPlace[];
  dungeons: Dungeon[];
  spawns: SpawnPoint[]; // the fixed ones; open ground adds more per chunk (chunks.ts)
  pads: Pad[];
  /** Those of `pads` that can lie within `m` metres of a point (sitePads.ts `padGrid`). */
  padsNear(x: number, z: number, m: number): readonly Pad[];
  pieces: HiddenPieceDef[];
  shortcuts: ShortcutPlace[]; // round 127: the dungeons' barred doors (shortcutPlan.ts)
  dream: Place | null; // where a dreamer arrives: the first room of the Stairs of Slumber
  errors: string[];
  chunk(cx: number, cz: number): ChunkStatics;
  /** Lays a pad a region's plan asks for once it is laid (a monument's level ground: world/monumentPlan.ts): the terrain flattens to it from then on. */
  lay(p: Pad): void;
}

const EMPTY: ChunkStatics = { colliders: [], pads: [], dungeons: [], spawns: [] };
const PAD = { sign: [4, 6], gate: [5, 6], tome: [2.5, 4], ally: [3, 4], dungeon: 12, skirt: 4 } as const; // (2026-11-29: a dungeon's ground is held level `skirt` past its rooms, under its banks, then eases out by `dungeon`: the land's hills rose over a sunk room's bank)

/** The land's sites, a piece at a time: it rests after every arena and every dungeon. */
function* build(): Generator<void, WorldLayout> {
  const w: WorldLayout = { signs: [], gates: [], tomes: [], arenas: [], dungeons: [], spawns: [], pads: [], padsNear: () => [], pieces: [], shortcuts: [], dream: null, errors: [], chunk: () => EMPTY, lay: () => undefined };
  const buckets = new Map<number, ChunkStatics>();
  const doorways: Collider[] = []; // what the dungeons' doors keep open: no collision, but nothing is set in them
  const bucket = (r: Rect, add: (b: ChunkStatics) => void): void => {
    for (let cx = chunkOf(r.x0); cx <= chunkOf(r.x1); cx++) {
      for (let cz = chunkOf(r.z0); cz <= chunkOf(r.z1); cz++) {
        const k = chunkKey(cx, cz);
        let b = buckets.get(k);
        if (!b) buckets.set(k, (b = { colliders: [], pads: [], dungeons: [], spawns: [] }));
        add(b);
      }
    }
  };
  const collide = (c: Collider): void => bucket(colliderBounds(c), (b) => b.colliders.push(c));
  const addPad = (p: Pad): void => {
    w.pads.push(p);
    bucket(padBounds(p), (b) => b.pads.push(p));
  };
  const pad = (x: number, z: number, [radius, blend]: readonly [number, number]): number => {
    const level = landHeight(x, z);
    addPad({ kind: 'circle', x, z, radius, blend, level });
    return level;
  };
  const spawn = (s0: SpawnPoint): void => {
    const s = applySpawn(s0); // (the world editor's edits: round 110)
    if (!s) return;
    w.spawns.push(s);
    bucket({ x0: s.at.x, z0: s.at.z, x1: s.at.x, z1: s.at.z }, (b) => b.spawns.push(s));
  };
  const side = (d: Dir): { x: number; z: number } => ({ x: DIRS[d].z, z: -DIRS[d].x });
  /** The colliders placed so far within `r` of a point. */
  const around = (x: number, z: number, r: number): Collider[] => {
    const found = new Set<Collider>();
    for (let cx = chunkOf(x - r); cx <= chunkOf(x + r); cx++) {
      for (let cz = chunkOf(z - r); cz <= chunkOf(z + r); cz++) for (const c of buckets.get(chunkKey(cx, cz))?.colliders ?? []) found.add(c);
    }
    return [...found, ...doorways.filter((c) => c.kind === 'box' && c.max.x >= x - r && c.min.x <= x + r && c.max.z >= z - r && c.min.z <= z + r)];
  };

  /** An Elder Sign; the investigator rises well in front of it and to one side, so the camera behind them clears the slab, or at `at`. */
  const sign: SignFn = (region, x, z, y, id, name, face, dream = false, at) => {
    const rest = { ...(at ?? restPoint(x, z, face)), yaw: yawOfDir(face) };
    const stones = standingStones(x, y, z, yawOfDir(face), around(x, z, 5));
    w.signs.push({ id, name, region, x, z, y, face, dream, rest, stones });
    for (const c of shrineColliders(x, y, z, yawOfDir(face), stones)) collide(c); // its shrine (shrine.ts)
  };
  const gate: GateFn = (region, x, z, y, id, name, to, face) => {
    const f = DIRS[face];
    w.gates.push({ id, name, to, region, x, z, y, face, arrive: { x: x + f.x * WORLD.gateArrive, y, z: z + f.z * WORLD.gateArrive, yaw: yawOfDir(face) } });
    const s = side(face);
    for (const [a0, a1, o0, o1] of GATE_SOLID[GATE_FRAME[id] ?? 'miskatonic']) for (const k of [-1, 1]) { // its frame, to either side of the way through
      const [xs, zs] = [[a0, a1].flatMap((a) => [o0, o1].map((o) => x + s.x * k * a + f.x * o)), [a0, a1].flatMap((a) => [o0, o1].map((o) => z + s.z * k * a + f.z * o))];
      collide({ kind: 'box', min: { x: Math.min(...xs), y: y - 0.3, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: y + 3.8, z: Math.max(...zs) }, stands: true });
    }
  };

  for (const region of REGIONS) {
    const sites = SITES[region.id];
    if (!sites) {
      w.errors.push(`region ${region.id}: has no sites`);
      continue;
    }
    const at = (p: readonly [number, number]) => toWorld(region, p);
    for (const s of sites.signs) {
      const p = at(siteAt('sign', region.id, s.id, s.at));
      sign(region.id, p.x, p.z, pad(p.x, p.z, PAD.sign), s.id, s.name, siteFace('sign', region.id, s.id, s.face), s.dream);
    }
    for (const g of sites.gates) {
      const p = at(siteAt('gate', region.id, g.id, g.at));
      gate(region.id, p.x, p.z, pad(p.x, p.z, PAD.gate), g.id, g.name, g.to, siteFace('gate', region.id, g.id, g.face));
    }
    for (const t of sites.tomes) {
      const p = at(siteAt('tome', region.id, t.name, t.at));
      pad(p.x, p.z, PAD.tome);
      w.tomes.push({ name: t.name, insight: t.insight, region: region.id, at: { x: p.x, z: p.z, yaw: 0 } });
    }
    const notes = (NOTE_SITES[region.id] ?? []).map(([name, x, z]) => [name, ...siteAt('tome', region.id, name, [x, z])] as const);
    for (const [name, x, z] of notes) {
      const p = at([x, z]);
      pad(p.x, p.z, PAD.tome);
      w.tomes.push({ name, insight: 0, note: true, region: region.id, at: { x: p.x, z: p.z, yaw: 0 } });
    }
    // Boxes of cartridges lie about the open world (round 22): one beside each note, and in a region with none by its first Elder Sign.
    const boxes = notes.map(([, x, z]) => at([x + 4, z - 3]));
    if (!boxes.length && sites.signs.length) {
      const [s, f] = [sites.signs[0], DIRS[sites.signs[0].face]];
      const [p, sd] = [at(s.at), side(s.face)];
      boxes.push({ x: p.x + f.x * 9 + sd.x * 3, z: p.z + f.z * 9 + sd.z * 3 });
    }
    boxes.forEach((p, k) => {
      pad(p.x, p.z, PAD.tome);
      w.tomes.push({ name: `Cartridges: ${region.id} ${k + 1}`, insight: 0, rounds: GUN.find, region: region.id, at: { x: p.x, z: p.z, yaw: 0 } });
    });
    for (const a of sites.allies) {
      const p = at(siteAt('ally', region.id, a.id, a.at));
      pad(p.x, p.z, PAD.ally);
      spawn({ id: `ally:${a.id}`, entity: a.id, region: region.id, at: { x: p.x, z: p.z, yaw: Math.PI }, unique: false });
    }
    for (const a of sites.arenas) {
      const p = at(siteAt('arena', region.id, a.bosses[0]!, a.at));
      placeArena(w, region, p, a, collide, spawn, addPad);
      const placed = w.arenas[w.arenas.length - 1]!;
      placed.court = planCourt(placed, (x, z) => around(x, z, 6).every((c) => { const b = colliderBounds(c); return x < b.x0 - 2.4 || x > b.x1 + 2.4 || z < b.z0 - 2.4 || z > b.z1 + 2.4; })); // round 63: clear of a sign's shrine, a stone, a door
      for (const l of leafPlaces(placed)) { // the pages of its discovery lie in the court before its gate
        pad(l.x, l.z, PAD.tome);
        w.tomes.push({ name: l.doc, insight: 0, note: true, region: region.id, at: { x: l.x, z: l.z, yaw: 0 } });
      }
      yield;
    }
    for (const d of sites.dungeons) {
      const def = DUNGEONS.find((x) => x.id === d.id);
      if (!def) {
        w.errors.push(`region ${region.id}: unknown dungeon ${d.id}`);
        continue;
      }
      const door = at(siteAt('dungeon', region.id, d.id, d.at));
      const layout = layoutDungeon(def, door, landHeight(door.x, door.z));
      const { parts, pieces } = dungeonParts(layout);
      w.errors.push(...layout.errors.map((e) => `dungeon ${def.id}: ${e}`));
      if (def.region !== region.id) w.errors.push(`dungeon ${def.id}: placed in ${region.id} but belongs to ${def.region}`);
      const decor: Prop[] = [];
      const outside = hillOutside(layout, region);
      w.dungeons.push({ layout, parts, decor, outside });
      for (const o of layout.doors) doorways.push(doorwayClear(o));
      for (const o of layout.windows) doorways.push(windowClear(o)); // (round 127: nothing is set before a window)
      w.shortcuts.push(...shortcutsOf(layout)); // round 127
      w.pieces.push(...pieces);
      for (const p of parts) if (p.solid) collide(partCollider(p));
      addPad({ kind: 'rect', rect: layout.rect, blend: PAD.dungeon, level: layout.base, hold: PAD.skirt });
      bucket(layout.rect, (k) => k.dungeons.push(layout));
      const [caches, boxed] = [echoCaches(def), roundCaches(def)];
      for (const r of layout.rooms) decor.push(...furnish(w, region, def.id, r, sign, gate, spawn, parts, caches.get(r.def.id), boxed.get(r.def.id), silverRoom(def) === r.def.id));
      editInPlace(`dungeon:${def.id}`, decor); // (the world editor's edits: round 110)
      for (const d of decor) d.built = true; // (2026-12-22: on a floor, not in the ground: world/propDrop.ts)
      for (const d of decor) propCollide(d, (c) => collide({ ...c, stands: true })); // (nothing stood in a room parts it from another)
      for (const d of outside) propCollide(d, collide);
      const first = layout.rooms[0];
      const on = first && layout.rooms.find((r) => r.def.from === first.def.id); // the way on: a sealed entrance's own axis faced its back wall (round 12)
      if (def.id === DREAM_DESCENT && first) w.dream = { x: first.x, y: floorAt(first, first.x, first.z), z: first.z, yaw: on ? yawOf(on.x - first.x, on.z - first.z) : yawOfDir(first.axis) };
      yield;
    }
  }
  w.lay = (p) => bucket(padBounds(p), (b) => b.pads.push(p)); // (not among `w.pads`, which the regions' plans keep off: a monument finds its ground last of all in its region, so nothing laid before it moves)
  w.chunk = (cx, cz) => buckets.get(chunkKey(cx, cz)) ?? EMPTY;
  w.padsNear = padGrid(w.pads);
  return w;
}

/** Whether a spawn point's creature stays slain once killed: bosses and optional bosses. */
export const isUnique = (spawnId: string): boolean => spawnId.startsWith('boss:');

let cached: WorldLayout | undefined;
let making: Generator<void, WorldLayout> | undefined;

/**
 * Makes one more piece of the world's sites; true once they are whole. All of them take most of a second in one go, and on a slow machine minutes
 * (2026-12-30): what makes them ahead rests between the pieces (ui/ready.ts).
 */
export function layoutStep(): boolean {
  if (cached) return true;
  try {
    const step = (making ??= build()).next();
    if (step.done) [cached, making] = [step.value, undefined];
  } catch (error) { // (begun anew by whoever asks next)
    making = undefined;
    throw error;
  }
  return cached !== undefined;
}

/** What is left of them, all at once. */
function whole(): WorldLayout {
  while (!layoutStep());
  return cached!;
}

/** The world's sites, resolved once. */
export const worldLayout = (): WorldLayout => cached ?? whole();
