/**
 * A plan laid in the world (2026-12-31, docs/CHAMBERS.md §3): a dungeon of chambers (data/plans) with its entrance's doorway at a place and its floor at a height, made the
 * `DungeonLayout` that everything already asks for its rooms and doorways. Each `RoomLayout` has its chamber's own form beside it, each `DoorLayout` its way's.
 *
 * The order matters, because each thing is cut to what is there before it: the outlines; the ways through the walls between them; the chambers' own floors less their pits; lifts, whose
 * wells go through the decks; ladders; the decks in the order they are written, so that one may stand on another written before it; and last the edges of all of them, which ask what lies
 * beside them. Nothing in a plan depends on the order of its chambers or its ways, but that the first chamber is the entrance.
 *
 * `errors` holds what could not be laid and all that validate.ts finds, worked out when it is first asked for: a game that lays a plan known to be sound does not pay for it. Pure.
 */

import type { XZ } from '../../core/geom';
import { dirOf } from '../../data/chamberRooms';
import { CHAMBER, type ChamberDef, type Deck, type WayDef } from '../../data/chambers';
import type { DungeonDef } from '../../data/dungeons';
import { skinOf } from '../../data/skins';
import type { DoorLayout, DungeonLayout, RoomLayout } from '../dungeonKit';
import type { LinkLayout } from '../dungeonLinks';
import { OPPOSITE, type Rect } from '../worldMap';
import { columnsOf, featuresOf, massesOf } from './features';
import { boxAbout, edgesOf, ladderOf, liftOf, rimOf, surfaceOf } from './decks';
import { boxesMeet, boxOf, frameAt, frameIn, inset, insideRegion, linesOf, nearestOn, outlineOf, within, without, wound, type Poly, type Region } from './outline';
import { biteInto, headFor, landings, lunetteOf, standsBy, withLunettes } from './mason';
import { crownOf, roofOver } from './roofs';
import { floorsIn, highest } from './surfaces';
import type { ChamberCells, ChamberLayout, Chambers, Mouth, PitLayout, Surface, WayLayout } from './types';
import { validate } from './validate';
import { passage, sharedWall } from './ways';

const CELL = 4; // metres of a square of the plan's index

function chamberOf(def: ChamberDef, index: number, door: XZ, base: number, cars: Map<string, number>): ChamberLayout {
  const frame = frameAt(door.x + def.at[0], door.z + def.at[2], def.turn);
  const outline = outlineOf(def.shape, frame);
  const floor = base + def.at[1];
  return {
    def, skin: skinOf(def.skin), index, frame, base, floor, outline, box: boxOf(outline), ground: [], surfaces: [], decks: [], pits: [], ladders: [], lifts: [], mouths: [], lunettes: [], hatches: [],
    columns: [], masses: [], features: [], low: floor, spring: floor + def.high, top: floor + crownOf(def), open: def.roof?.kind === 'sky', roof: roofOver(def), cars,
  };
}

/** The pits of a chamber's own floor, but for their rims. */
function pitsOf(c: ChamberLayout): PitLayout[] {
  return (c.def.pits ?? []).map((def, index) => {
    const floor = def.kind === 'chasm' ? c.floor - (def.deep ?? CHAMBER.chasm) : c.base + def.y;
    const drawn = [outlineOf(def.shape, frameIn(c.frame, def.at, def.turn))];
    const bitten = def.kind === 'chasm' ? [] : biteInto(c, floor).filter((p) => within([p], drawn).length > 0);
    const region = within(linesOf(without([...drawn, ...bitten].map(wound), [])), [c.outline]);
    return { def, index, region, floor, water: def.kind === 'pool' ? c.base + def.water : null, edges: [] };
  });
}

/** Whether a pool is too deep to be waded. */
export const drowns = (p: PitLayout): boolean => p.water !== null && p.water - p.floor > CHAMBER.wade;

function wayOf(def: WayDef, index: number, dungeon: string, a: RoomLayout, b: RoomLayout | null, door: XZ, base: number): WayLayout | string {
  const [ca, cb] = [a.chamber!, b?.chamber ?? null];
  const kind = def.kind ?? 'open';
  const wide = def.wide ?? CHAMBER.way.wide;
  const drawn = def.high ?? CHAMBER.way.high;
  const id = def.id ?? `${dungeon}:${def.a}>${def.b ?? 'out'}`;
  const looked = kind === 'window' || kind === 'balcony';
  const at = def.at ? { x: door.x + def.at[0], z: door.z + def.at[1] } : null;
  if (kind === 'hatch') {
    if (!cb || !b) return 'a hatch leads down into a chamber';
    const o = at ?? { x: cb.frame.x, z: cb.frame.z };
    const drawn = outlineOf(def.shape ?? { kind: 'rect', wide, long: def.long ?? wide }, { ...ca.frame, x: o.x, z: o.z });
    const throat = def.shape ? (within(linesOf(within([drawn], linesOf(inset(ca.outline, -0.12)))), linesOf(inset(cb.outline, -0.12)))[0]?.outer ?? drawn) : drawn; // (a hole broken through goes no farther than the two rooms it joins)
    const sill = def.y === undefined ? ca.floor : base + def.y;
    const [u, v] = [cb.frame.cos * (o.x - cb.frame.x) + cb.frame.sin * (o.z - cb.frame.z), cb.frame.sin * (o.x - cb.frame.x) - cb.frame.cos * (o.z - cb.frame.z)];
    const roof = Math.min(cb.floor + cb.roof(u, v), cb.top);
    return {
      def, index, id, kind, head: 'flat', a, b, x: o.x, z: o.z, out: { x: 0, z: 0 }, yaw: 0, sill, wide, high: 0, long: sill - roof, throat, reach: throat, box: boxOf(throat),
      jambs: [[throat[0]!, throat[throat.length - 1]!], [throat[1]!, throat[2]!]], mouths: [NO_MOUTH, null], walked: true, drop: sill - cb.floor,
    };
  }
  if (!at && !cb) return 'a way to the open air must say where it is';
  const p = passage(ca.outline, cb?.outline ?? null, at ?? sharedWall(ca.outline, cb!.outline), wide, ca.def.outside?.thick ?? CHAMBER.outer);
  if (typeof p === 'string') return p;
  const higher = Math.max(ca.floor, cb?.floor ?? -Infinity);
  const sill = def.y === undefined ? higher + (looked ? CHAMBER.way.sill : 0) : base + def.y;
  const mouth = (m: (typeof p.mouths)[1], room: RoomLayout | null): Mouth | null => (m && room ? { way: index, room: room.index, left: m.left, right: m.right, line: m.line, out: m.out, x: m.x, z: m.z } : null);
  const reach = inset(p.throat, 0.01)[0]?.outer ?? p.throat;
  const mouths = [mouth(p.mouths[0], a)!, mouth(p.mouths[1], b)] as const;
  const head = def.head ?? 'flat';
  const high = headFor([[ca, mouths[0]], ...(cb ? [[cb, mouths[1]!] as const] : [])], sill, head, p.wide, drawn, looked ? 0.5 : CHAMBER.way.leastHigh);
  return {
    def, index, id, kind, head, a, b, x: p.x, z: p.z, out: p.out, yaw: Math.atan2(p.out.x, p.out.z), sill, wide: p.wide, high, long: p.long, throat: p.throat, reach, box: boxOf(reach),
    jambs: p.jambs, mouths, walked: !looked, drop: 0,
  };
}

const NO_MOUTH: Mouth = { way: -1, room: -1, left: { edge: 0, s: 0, x: 0, z: 0 }, right: { edge: 0, s: 0, x: 0, z: 0 }, line: [], out: { x: 0, z: 0 }, x: 0, z: 0 };

/** Metres from a way's sill down to the floor before its far opening, where that is more than a step. A lift that stops there is a floor. */
function fallInto(w: WayLayout): number {
  const m = w.mouths[1]!;
  const [x, z] = [m.x - m.out.x * 0.3, m.z - m.out.z * 0.3];
  if (liftStops(w.b!.chamber!, x, z, w.sill)) return 0;
  const floors = floorsIn(w.b!.chamber!, x, z);
  const y = highest(floors, w.sill);
  return w.sill - y > CHAMBER.step ? w.sill - y : 0;
}

/** Whether a lift's car stands at a height over a place, or within a hand's breadth of it, when it is at one of its stops. */
export const liftStops = (c: ChamberLayout, x: number, z: number, y: number): boolean =>
  c.lifts.some((l) => l.reach.some((r) => insideRegion(r, x, z)) && l.stops.some((s) => Math.abs(s - y) <= CHAMBER.step));

/** Metres from a hatch down to the highest floor under it. */
function fallUnder(w: WayLayout): number {
  const y = highest(floorsIn(w.b!.chamber!, w.x, w.z), w.sill - w.long - 0.5);
  return w.sill - (Number.isNaN(y) ? w.b!.chamber!.floor : y);
}

/** Everything that stands in a chamber, once its ways are cut. */
function furnish(c: ChamberLayout, ways: readonly WayLayout[]): void {
  const drawn = c.def.decks ?? [];
  c.pits = pitsOf(c);
  const holes = c.hatches.filter((h) => !h.up).map((h) => h.hole);
  const open = without([c.outline], [...linesOf(c.pits.flatMap((p) => p.region)), ...holes]);
  c.surfaces.push({ kind: 'floor', room: c.index, of: -1, region: open, box: c.box, y0: c.floor, y1: c.floor, thick: CHAMBER.over, solid: c.floor });
  for (const p of c.pits) {
    if (!p.region.length) continue;
    c.surfaces.push({ kind: p.def.kind, room: c.index, of: p.index, region: p.region, box: boxAbout(p.region), y0: p.floor, y1: p.floor, thick: CHAMBER.over, solid: p.floor });
    c.low = Math.min(c.low, p.floor);
  }
  drawn.forEach((d, i) => { if (d.kind === 'lift') c.lifts.push(liftOf(c, d, i)); });
  drawn.forEach((d, i) => { if (d.kind === 'ladder') c.ladders.push(ladderOf(c, ways, d, i)); });
  c.masses = massesOf(c);
  const surfaces: (Surface | null)[] = [];
  const stand = (d: Deck): void => {
    const s = surfaceOf(c, d, surfaces.length);
    if (s) c.surfaces.push(s);
    surfaces.push(s);
  };
  drawn.forEach(stand);
  const laid = landings(c, ways); // (they follow the decks that were drawn, and are of the chamber's own from here on)
  laid.forEach(stand);
  const decks = [...drawn, ...laid];
  if (laid.length) c.def = { ...c.def, decks };
  c.decks = decks.map((def, index) => ({ def, index, ...(index >= drawn.length && { laid: true as const }), surface: surfaces[index]!, edges: surfaces[index] ? edgesOf(c, ways, def, surfaces[index]!) : [] }));
  for (const p of c.pits) p.edges = rimOf(c, ways, p.region, p.def.rail === undefined ? (drowns(p) ? 'kerb' : null) : p.def.rail);
  const buried = c.surfaces.filter((s) => s.kind !== 'floor' && s.solid !== undefined && Math.abs(s.solid - c.floor) < 0.02 && s.kind !== 'basin' && s.kind !== 'pool' && s.kind !== 'chasm');
  c.ground = without(linesOf(open), linesOf(buried.flatMap((s) => (s.closed === undefined ? s.region : closedPlan(s)))));
  c.columns = columnsOf(c);
  c.features = featuresOf(c, ways);
}

/** The plan of the part of a stair that is closed beneath. */
export function closedPlan(s: Surface): Region[] {
  const shut = s.closed ?? 0;
  if (shut <= 0) return [];
  if (s.climb) {
    const { x, z, dx, dz, long } = s.climb;
    if (shut >= long) return s.region;
    const w = 50;
    return within(linesOf(s.region), [[{ x: x + dz * w, z: z - dx * w }, { x: x + dx * shut + dz * w, z: z + dz * shut - dx * w }, { x: x + dx * shut - dz * w, z: z + dz * shut + dx * w }, { x: x - dz * w, z: z + dx * w }]]);
  }
  const p = s.spiral!;
  const by = Math.sign(p.sweep);
  const n = Math.max(3, Math.ceil(shut / 0.13));
  const arc = Array.from({ length: n + 1 }, (_, i) => p.from + (by * shut * i) / n).map((a) => ({ x: p.x + (p.r1 + 0.5) * Math.sin(a), z: p.z - (p.r1 + 0.5) * Math.cos(a) }));
  return within(linesOf(s.region), [by > 0 ? [{ x: p.x, z: p.z }, ...arc] : [{ x: p.x, z: p.z }, ...arc].reverse()]);
}

/** The index of the plan: which chambers and ways touch each square of it. */
function indexed(list: readonly ChamberLayout[], ways: readonly WayLayout[], rect: Rect): ChamberCells {
  const [x0, z0] = [rect.x0 - 1, rect.z0 - 1];
  const [nx, nz] = [Math.max(1, Math.ceil((rect.x1 + 1 - x0) / CELL)), Math.max(1, Math.ceil((rect.z1 + 1 - z0) / CELL))];
  const fill = (boxes: readonly Rect[]): number[][] => {
    const cells: number[][] = Array.from({ length: nx * nz }, () => []);
    boxes.forEach((b, i) => {
      for (let p = Math.max(0, Math.floor((b.x0 - x0) / CELL)); p <= Math.min(nx - 1, Math.floor((b.x1 - x0) / CELL)); p++) {
        for (let q = Math.max(0, Math.floor((b.z0 - z0) / CELL)); q <= Math.min(nz - 1, Math.floor((b.z1 - z0) / CELL)); q++) cells[p * nz + q]!.push(i);
      }
    });
    return cells;
  };
  return { size: CELL, x0, z0, nx, nz, rooms: fill(list.map((c) => c.box)), ways: fill(ways.map((w) => w.box)) };
}

/** Lays a dungeon of chambers with its entrance's doorway at `door`, its floor at `base`. */
export function layChambers(def: DungeonDef, door: XZ, base: number): DungeonLayout {
  const defs = def.chambers ?? [];
  const faults: string[] = [];
  const cars = new Map<string, number>();
  const list = defs.map((c, i) => chamberOf(c, i, door, base, cars));
  const rooms = list.map((c, index): RoomLayout => {
    const r = def.rooms[index]!;
    const [w, l] = [c.box.x1 - c.box.x0, c.box.z1 - c.box.z0];
    return { def: r, index, size: r.wide ? 3 : 1, i: Math.round((c.frame.x - door.x) / 16), j: Math.round((c.frame.z - door.z) / 16), x: c.frame.x, z: c.frame.z, half: Math.max(w, l) / 2, rect: c.box, level: c.floor, rise: 0, entry: r.dir, axis: OPPOSITE[r.dir], doors: [], windows: [], chamber: c };
  });
  const byId = new Map(rooms.map((r) => [r.def.id, r]));
  const ways: WayLayout[] = [];
  for (const w of def.ways ?? []) {
    const [a, b] = [byId.get(w.a), w.b === null ? null : byId.get(w.b)];
    const tag = `${w.a}>${w.b ?? 'the open air'}`;
    if (!a || b === undefined || a === b) {
      faults.push(`${tag}: joins ${a && a === b ? 'a chamber to itself' : `an unknown chamber (${a ? w.b : w.a})`}`);
      continue;
    }
    const laid = wayOf(w, ways.length, def.id, a, b, door, base);
    if (typeof laid === 'string') {
      faults.push(`${tag}: ${laid}`);
      continue;
    }
    ways.push(laid);
    if (laid.kind === 'hatch') {
      a.chamber!.hatches.push({ way: laid.index, up: false, hole: laid.throat });
      b!.chamber!.hatches.push({ way: laid.index, up: true, hole: laid.throat });
    } else {
      a.chamber!.mouths.push(laid.mouths[0]);
      if (b) b.chamber!.mouths.push(laid.mouths[1]!);
    }
  }
  for (const w of ways) {
    for (const m of w.kind === 'hatch' ? [] : w.mouths) {
      const c = m && list[m.room]!;
      const cut = c && lunetteOf(c, m, w.index, w.sill, w.head, w.wide, w.high);
      if (cut) c.lunettes.push(cut);
    }
  }
  for (const c of list) if (c.lunettes.length) c.roof = withLunettes(c, ways);
  for (const c of list) furnish(c, ways);
  for (const c of list) {
    for (const l of c.ladders) {
      const up = c.hatches.find((h) => h.up && Math.abs(ways[h.way]!.sill - l.y1) <= CHAMBER.step && nearestOn(h.hole, l.x, l.z).d < 1);
      const over = up && ways[up.way]!.a.chamber!;
      l.foot = standsBy(l, false, (x, z) => floorsIn(c, x, z));
      l.head = standsBy(l, true, (x, z) => floorsIn(over ?? c, x, z));
    }
  }
  for (const w of ways) w.drop = w.kind === 'hatch' ? fallUnder(w) : w.b && w.walked ? fallInto(w) : 0;
  for (const c of list) for (const l of c.lifts) cars.set(l.id, l.stops[0]!);

  const doors: DoorLayout[] = [];
  const windows: DoorLayout[] = [];
  for (const w of ways) {
    const { a, b } = w;
    const side = w.kind === 'hatch' ? a.entry : dirOf(w.out.x, w.out.z);
    const link: LinkLayout | undefined = b && w.kind !== 'open' ? { kind: w.kind === 'shortcut' ? 'shortcut' : w.kind === 'drop' || w.kind === 'hatch' ? 'drop' : 'window', id: w.id, from: a, to: b, side, drop: w.sill - b.level } : undefined;
    const o: DoorLayout = { x: w.x, z: w.z, side, a, b, level: w.sill, way: w, ...(w.def.hidden && { hidden: w.def.hidden }), ...(link && { link }) };
    (w.walked ? doors : windows).push(o);
    const told = w.walked ? 'doors' : 'windows';
    if (!a[told].includes(side)) a[told].push(side);
    if (b && !b[told].includes(OPPOSITE[side])) b[told].push(OPPOSITE[side]);
  }
  for (const r of rooms) { // it is entered by the way that the tree of rooms comes in by; the entrance from outside
    const came = r.def.from === undefined ? doors.find((o) => o.a === r && !o.b) : doors.find((o) => (o.a === r && o.b?.def.id === r.def.from) || (o.b === r && o.a.def.id === r.def.from));
    if (came) [r.entry, r.axis] = came.a === r ? [came.side, OPPOSITE[came.side]] : [OPPOSITE[came.side], came.side];
  }
  const rect: Rect = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
  for (const b of [...list.map((c) => c.box), ...ways.map((w) => w.box)]) {
    rect.x0 = Math.min(rect.x0, b.x0);
    rect.z0 = Math.min(rect.z0, b.z0);
    rect.x1 = Math.max(rect.x1, b.x1);
    rect.z1 = Math.max(rect.z1, b.z1);
  }
  const chambers: Chambers = { list, ways, cars, cells: indexed(list, ways, rect) };
  let told: string[] | null = null;
  return {
    def, region: def.region, base, origin: { x: door.x, z: door.z }, rooms, doors, windows, rect, chambers,
    get errors() {
      return (told ??= [...faults, ...validate(this)]);
    },
  };
}

/** Whether two chambers' plans come near enough for their heights to matter. */
export const overlap = (a: ChamberLayout, b: ChamberLayout, by: number): boolean => boxesMeet(a.box, b.box, by);

export const outlineIn = (c: ChamberLayout): Poly => c.outline;
