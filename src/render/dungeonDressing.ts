/**
 * A dungeon's dressing (round 30: "improve the dungeon designs drastically"): over the bare rooms,
 * vaulting ribs (or joists) under every roof, furniture of the kit along the halls' walls
 * (dungeonFurniture.ts), things strewn on their floors, and braziers in their far corners. Placed clear
 * of doorways, torches, and what stands in a room (its sign, gate, tomes, pillars, and the corners and
 * bays a plan fills in: world/roomStyle.ts). Round 31: the floors' carpets and inlays are no longer
 * laid here, the same border, runner and three rings in every hall (the playtest's "the same inlay ring
 * in every room"); each room's plan lays its own (world/roomStyle.ts, drawn by siteMeshes.ts).
 * Deterministic from where each room is. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng, hash2, type Rng } from '../core/rng';
import type { DungeonKit, KitId } from '../data/kits';
import { DUNGEON } from '../data/tuning';
import { kitIdOfRoom, kitOfRoom, roomPoint, type DungeonLayout, type RoomLayout } from '../world/dungeonKit';
import { standing } from '../world/dungeonParts';
import { isAbyss } from '../world/abyssStair';
import { clearStanding, tellStanding } from './standing';
import { stairNewels } from './stairNewels';
import { stairPiers } from './stairPiers';
import { baysOf, cornersOf, pillarsOf, roomStyle } from '../world/roomStyle';
import { DIRS } from '../world/worldMap';
import { brazier, DEPTH, ITEMS, place, type Item, type Out } from './dungeonFurniture';
import type { StockThing } from './kitItems';
import { BURNING_ITEMS, BURNING_MODELS, FIRE } from '../data/burns';
import { colliderGap, type Collider } from '../world/colliders';
import { colliderReach as reach, propColliders } from '../world/props';
import { worldUv } from './meshKit';
import type { Rgb } from './palette';
import type { Prop } from '../world/props';
import { roomLook } from './dungeonLook';
import { roofDress } from './dungeonRoofs';
import { frieze } from './dungeonFriezes';
import { beginRoom } from './roomOwn';
import type { Piece, RoomLedger } from './roomLedger';
import { hallLore, loreOf, type Spot } from './hallLore';
import { libraryLamps } from './libraryLamps';
import { doorsOn, local, wallOf } from './roomWalls';
import { roomPassages } from './doorClear';
import { torchesMakeWay } from './torchWay';
import type { Niche } from './siteMeshes';
import type { LightSpot } from './worldLights';
import { vaultOf } from './vaults/vaultPieces';
import { cryptOf } from './yaddithGho/crypt';
import type { Stain } from './wallWash';

export type Dressed = { kind: 'wall' | 'wood' | 'trim' | 'beam' | 'iron' | 'polishedWood' | 'glow' | 'cloth' | 'paper' | 'shine' | 'faint' | 'glassware' | 'pool'; kit: DungeonKit; geo?: THREE.BufferGeometry; light?: LightSpot; stains?: Stain[]; hung?: readonly Piece[] }; // (`hung`: what may hang on its walls, reliefWay.ts) // (a light alone has no geometry: round 87)
type Origin = { x: number; z: number };

const AWAY = { door: 2.8, torch: 1.5, spot: 2.2 }; // metres furniture keeps from a doorway, a torch, and what stands in a room
const INSETS = [1.1, 1.8, 2.5, 3.2]; // metres in from each wall a corner's brazier may stand

const finish = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]);
  return g;
};
const merged = (kind: Dressed['kind'], kit: DungeonKit, geos: THREE.BufferGeometry[]): Dressed[] => (geos.length ? [{ kind, kit, geo: mergeGeometries(geos.map(finish)) }] : []);

/** The geometry of one room's dressing by group, in its kit's textures. What can be broken (kitItems.ts `thing`) is not merged with the rest: each a lot of its own. */
function grouped(kit: DungeonKit, out: Out, at: Origin): Dressed[] {
  const uv = (g: THREE.BufferGeometry): THREE.BufferGeometry => worldUv(g, at);
  const things = new Map<StockThing, Out>();
  const rest = empty();
  for (const key of Object.keys(out) as (keyof Out)[]) for (const g of out[key]) {
    const own = g.userData.thing as StockThing | undefined;
    if (own && !things.has(own)) things.set(own, empty());
    (own ? things.get(own)! : rest)[key].push(g);
  }
  const apart = [...things].flatMap(([own, its]) => lot(kit, its, uv).map((d) => {
    d.geo!.userData.thing = own;
    return d;
  }));
  return [...lot(kit, rest, uv), ...apart];
}

const empty = (): Out => ({ wall: [], wood: [], beam: [], trim: [], glow: [], shine: [], faint: [] });

function lot(kit: DungeonKit, out: Out, uv: (g: THREE.BufferGeometry) => THREE.BufferGeometry): Dressed[] {
  return [
    ...merged('wall', kit, out.wall.map((g) => uv(g))),
    ...merged('wood', kit, out.wood.map((g) => uv(g))),
    ...merged('trim', kit, out.trim.map((g) => uv(g))),
    ...merged('beam', kit, out.beam.map((g) => uv(g))),
    ...merged('glow', kit, out.glow),
    ...merged('shine', kit, out.shine),
    ...merged('faint', kit, out.faint),
  ];
}

/** A fire in or by a hall (a torch, a brazier, a lit piece of its set): where it burns and how far its iron or stone reaches. */
type Fire = { x: number; z: number; r: number };
/** What a hall's dressing stood (the tests read it): each thing by the wall, the middle of its stretch, and each brazier. */
export type DressLog = { items: { item: Item; x: number; z: number; geos: THREE.BufferGeometry[] }[]; fires: Fire[] };

/** A hall's furniture, debris and braziers (a boss's hall: none; its own style dresses it). */
function hall(d: DungeonLayout, r: RoomLayout, kitId: KitId, kit: DungeonKit, c: Rgb, torches: LightSpot[], decor: readonly Prop[], out: Out, ledger: RoomLedger, log?: DressLog): Dressed[] {
  const rng = createRng((hash2(Math.round(r.x), Math.round(r.z), 31) * 4294967296) >>> 0);
  if (r.def.boss) return []; // a boss's ground is dressed by its own style (arenaDecor.ts)
  const spots = standing(r);
  const plan = roomStyle(d, r);
  const pillars = pillarsOf(plan, r, spots); // what the room's plan stands in it: pillars, the corners filled solid, the bays along its walls
  const blocks = [...cornersOf(plan, r, spots), ...baysOf(plan, r)];
  const a = DIRS[r.axis];
  const stands = spots.map(([u, v]) => roomPoint(r, u, v));
  const doors = [...d.doors, ...d.windows].filter((o) => o.a === r || o.b === r); // (round 127: a window is kept clear as a doorway is)
  const free = (x: number, z: number, margin: number): boolean => {
    const [dx, dz] = [x - r.x, z - r.z];
    const [u, v] = [dx * a.z - dz * a.x, dx * a.x + dz * a.z]; // in the room's own frame
    return (
      doors.every((o) => Math.hypot(o.x - x, o.z - z) > AWAY.door + margin) &&
      torches.every((t) => Math.hypot(t.x - x, t.z - z) > AWAY.torch + margin) &&
      stands.every((p) => Math.hypot(p.x - x, p.z - z) > AWAY.spot + margin) &&
      pillars.every(([pu, pv, rad]) => Math.hypot(pu - u, pv - v) > rad * 1.5 + 0.6 + margin) &&
      blocks.every(([u0, u1, v0, v1]) => !(u > u0 - 1.3 - margin && u < u1 + 1.3 + margin && v > v0 - 1.3 - margin && v < v1 + 1.3 + margin)) // (round 108: clear by the half of the widest thing, 1.2 m, or a face 5 cm into a bay fought it)
    );
  };
  // (2026-11-27: the room's set and its fires are read too. A brazier stood beside a case of books, the set's or the wall's, and the cases stood under the torches.)
  const set = decor.filter((p) => Math.abs(p.x - r.x) < r.half + 1 && Math.abs(p.z - r.z) < r.half + 1 && Math.abs(p.y - r.level) < 2);
  const fires: Fire[] = [...torches.map((t) => ({ x: t.x, z: t.z, r: 0 })), ...set.filter((p) => p.set?.lit).map((p) => ({ x: p.x, z: p.z, r: reach(p) }))];
  const gapToSet = (x: number, z: number, burning: boolean): number => Math.min(Infinity, ...set.filter((p) => !p.set?.lit && (!burning || burnsAsSet(p))).flatMap(burning ? burningShapes : propColliders).map((q) => colliderGap(q, x, z)));
  const inner = r.half - DUNGEON.wall / 2;
  const lit: Dressed[] = [];
  const braziers: Fire[] = [];
  const standsHere = (x: number, z: number): boolean => free(x, z, -1.2) && gapToSet(x, z, false) >= FIRE.brazier + FIRE.clear && gapToSet(x, z, true) >= FIRE.brazier + FIRE.burns;
  const foyer = kitId === 'library' && r.def.id === 'foyer';
  for (const su of kit.flames >= 0.3 ? [-1, 1] : []) { // braziers in the far corners: stood first, so that what burns is set along the walls clear of them
    const candidates = INSETS.map((k) => roomPoint(r, su * (inner - k), inner - k));
    if (foyer) candidates.unshift(roomPoint(r, su * 4.2, inner - 2.2)); // flank the doorway in front of the bays
    const p = candidates.find((q) => standsHere(q.x, q.z) && !ledger.meets(brazier(q.x, q.z, r.level).iron));
    if (!p) continue;
    const b = brazier(p.x, p.z, r.level);
    ledger.add(b.iron, true);
    lit.push({ kind: 'iron', kit, geo: b.iron[0] }, { kind: 'glow', kit, light: { ...b.at, kind: 'fire' } });
    braziers.push({ x: p.x, z: p.z, r: FIRE.brazier });
  }
  fires.push(...braziers);
  log?.fires.push(...braziers);
  /** Whether a thing by the wall, its middle at (x, z), stands clear of every fire (what burns by a metre; anything else out of a brazier's iron) and of the set. */
  const clear = (item: Item, x: number, z: number): boolean =>
    (BURNING_ITEMS.has(item) ? fires.every((f) => Math.hypot(f.x - x, f.z - z) - f.r > FIRE.half + FIRE.burns) : braziers.every((f) => Math.hypot(f.x - x, f.z - z) - f.r > FIRE.half + FIRE.clear)) &&
    gapToSet(x, z, false) > FIRE.half;
  const look = roomLook(d, r);
  const list = look.items ?? ITEMS[kitId]; // (round 108: its dungeon's own things)
  let turn = Math.floor(rng() * 4);
  const passages = roomPassages(d, r);
  for (const side of list.length ? (['u+', 'u-', 'v+', 'v-'] as const) : []) {
    const wall = wallOf(r, side, inner);
    const openings = doorsOn(d, r, side);
    for (let t = -inner + 2; t < inner - 1.5; t += (r.size === 3 ? 3.6 : 2.7) + rng() * 0.6) {
      const p = wall.at(t, DEPTH / 2);
      if (rng() < 0.12 || !free(p.x, p.z, 0)) continue;
      const k = list.findIndex((_, j) => clear(list[(turn + j) % list.length], p.x, p.z)); // the thing whose turn it is, or the next that may stand here (a statue by the fire, the books further on)
      if (k < 0) continue;
      const item = list[(turn + k) % list.length];
      if (!k) turn++;
      // Each is built first and kept only if it stands clear: near an opening, of the opening's passage (a centre can clear the door while a
      // shelf or a branching root crosses the jamb: render/doorClear.ts), and everywhere of what the room's own builder laid, hung or let into
      // that wall (render/roomLedger.ts; 2026-12-22, reported: windows and furniture stood in one another). Built on the same random stream,
      // so that skipping one never reshuffles the room; where it may not stand, the next of the kit's things that may does, on a stream of its own.
      const near = openings.some((s) => Math.abs(t - s) < DUNGEON.door / 2 + 2.3);
      const stands = (what: Item, stream: Rng): Out | null => {
        const candidate = empty();
        place(what, { wall, s: t, y: r.level, c, rng: stream, out: candidate, light: look.grows });
        const geos = Object.values(candidate).flat();
        const crosses = near && geos.some((geo) => {
          geo.computeBoundingBox();
          const { min, max } = geo.boundingBox!;
          return passages.some((p) => min.x < p.max[0] && max.x > p.min[0] && min.y < p.max[1] && max.y > p.min[1] && min.z < p.max[2] && max.z > p.min[2]);
        });
        return crosses || ledger.meets(geos) ? null : candidate;
      };
      let [stood, what] = [stands(item, rng), item];
      for (let j = 1; !stood && j < list.length; j++) {
        what = list[(turn + k + j) % list.length];
        if (clear(what, p.x, p.z)) stood = stands(what, createRng((hash2(Math.round(p.x * 8), Math.round(p.z * 8), 41 + j) * 4294967296) >>> 0));
      }
      if (!stood) continue;
      ledger.add(Object.values(stood).flat(), true);
      for (const key of Object.keys(stood) as (keyof Out)[]) out[key].push(...stood[key]);
      log?.items.push({ item: what, x: p.x, z: p.z, geos: Object.values(stood).flat() });
      tellStanding(d, { item: what, room: r, at: { x: p.x, y: r.level + 1.1, z: p.z } });
    }
  }
  for (let k = 0; k < 5 && list.length; k++) { // small things strewn on the floor
    const [u, v] = [(rng() * 2 - 1) * (inner - 1.5), (rng() * 2 - 1) * (inner - 1.5)];
    const p = roomPoint(r, u, v);
    if (Math.hypot(u, v) < 2 || !free(p.x, p.z, 0) || braziers.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < f.r + FIRE.strewn) || gapToSet(p.x, p.z, false) < FIRE.strewn) continue;
    const frame = { at: (a: number, b: number) => ({ x: p.x + a, z: p.z + b }), alongX: true };
    place(list.includes('bones') && k % 2 ? 'bones' : 'rubble', { wall: frame, s: 0, y: r.level, c, rng, out });
  }
  return lit;
}

/** Whether a piece of a room's set is of what burns. */
export const burnsAsSet = (p: Prop): boolean => !!p.set && BURNING_MODELS.has(p.set.id);

/** What a piece that burns takes up: its colliders, or a piece walked over (a pile of books) the round of its breadth. */
const burningShapes = (p: Prop): Collider[] => {
  const cs = propColliders(p);
  return cs.length ? cs : [{ kind: 'cylinder', x: p.x, z: p.z, radius: Math.max(p.w, p.d), y0: p.y, y1: p.y + p.h }];
};

/** Whether a flame at (x, y, z) would stand within a metre of a piece of a dungeon's set that burns (its torches ask: siteMeshes.ts, wallTorches.ts). */
export function kindlesBy(decor: readonly Prop[]): (x: number, y: number, z: number) => boolean {
  const cs = decor.filter(burnsAsSet).flatMap(burningShapes);
  return (x, y, z) =>
    cs.some((c) => {
      const [y0, y1] = c.kind === 'box' ? [c.min.y, c.max.y] : [c.y0, c.y1];
      return y > y0 - FIRE.burns && y < y1 + FIRE.falls && colliderGap(c, x, z) < FIRE.burns;
    });
}

/** What a room's own builder and a boss hall's lore keep clear of: its torches and the pieces of its set, each as far as it reaches (its width and depth are halves: 2026-12-22, they were halved again, and a window was hung behind a case of books). */
export function avoidIn(r: RoomLayout, torches: readonly LightSpot[], decor: readonly Prop[]): Spot[] {
  const near = (x: number, z: number): boolean => Math.abs(x - r.x) < r.half + 1 && Math.abs(z - r.z) < r.half + 1;
  return [
    ...torches.filter((t) => near(t.x, t.z)).map((t) => ({ x: t.x, z: t.z, r: 0.6 })),
    ...decor.filter((p) => near(p.x, p.z)).map((p) => ({ x: p.x, z: p.z, r: Math.max(p.w, p.d), prop: p })),
  ];
}

/** The same pieces, each marked with what laid it: the roof's dressing and its frieze, the kit's furniture, a boss hall's lore, the room's own builder (tests/clipAudit.ts asks). */
function laidBy(by: 'roof' | 'kit' | 'lore' | 'own' | 'piers', list: Dressed[]): Dressed[] { // (what is soft is told apart: roomLedger.ts)
  for (const { geo } of list) if (geo) geo.userData.by = geo.userData.soft ? 'soft' : geo.userData.onTop ? 'top' : by;
  return list;
}

/** The dressing of every room of a dungeon (halls: furniture, debris, braziers, friezes; every roofed room: its ceiling's dressing; a boss hall: its lore). */
export const dressing = (d: DungeonLayout, colour: (kit: DungeonKit) => Rgb, at: Origin, lights: LightSpot[], decor: readonly Prop[] = [], log?: DressLog): Dressed[] => [...dressRooms(d, colour, at, lights, decor, log)].flat();

/** The same a room at a time (2026-12-22: it was one step, however many rooms: a frame that stood still as a dungeon came near). */
export function* dressRooms(d: DungeonLayout, colour: (kit: DungeonKit) => Rgb, at: Origin, lights: LightSpot[], decor: readonly Prop[] = [], log?: DressLog, niches: readonly Niche[] = []): Generator<Dressed[], void> {
  clearStanding(d);
  const torches = lights.filter((l) => l.kind === 'torch');
  const crypt = __DEMO__ ? undefined : cryptOf(d);
  for (const r of d.rooms) {
    if (r === crypt) continue; // (2026-12-22: drawn by its own hand, render/yaddithGho/)
    const result: Dressed[] = [];
    const out = empty();
    const kitId = kitIdOfRoom(d, r);
    const kit = kitOfRoom(d, r); // (2026-12-23: in the dungeon's own skin, as its walls are: the bare kit gave its stains, friezes and trim another wall's tint)
    const c = colour(kit);
    const look = roomLook(d, r);
    const lore = loreOf(r);
    const rng = createRng((hash2(Math.round(r.x), Math.round(r.z), 1080) * 4294967296) >>> 0);
    const roof = empty();
    if (kit.roof !== 'open' && !r.def.gulf && !lore?.roof.includes('dome') && !vaultOf(d, r)) roofDress(look.roof, r, kit, c, at, roof, rng, [...d.doors, ...d.windows].filter((o) => (o.a === r || o.b === r) && o.level - r.level > 1.2).map((o) => local(r, o))); // (round 108: as its dungeon dresses it; a domed hall's ribs are its dome's)
    if (r.def.kind === 'hall' && !r.def.boss && !r.def.gulf && kit.roof !== 'open') frieze(look.frieze, d, r, c, roof, rng);
    const own = beginRoom(d, r, kit, c, at, avoidIn(r, torches, decor), undefined, niches); // 2026-12-12: what is built into this one room (render/lore/rooms*.ts): laid first, and all that follows keeps clear of it
    for (const t of torchesMakeWay(r, torches, own.laid, own.ledger.pieces, decor)) for (const list of [torches, lights]) list.splice(list.indexOf(t), 1); // (2026-12-22: a torch hung through a portrait: it steps aside, or is taken down)
    yield [];
    const laid = lore ? hallLore(d, r, kit, c, at, avoidIn(r, torches, decor), own.ledger) : [];
    const lit = r.def.kind === 'hall' ? hall(d, r, kitId, kit, c, torches, decor, out, own.ledger, log) : isAbyss(r) ? stairNewels(d, r, kit, c, at) : []; // (round 104: a flight over the void, its newels and their fires)
    yield [];
    if (!__DEMO__ && r.def.gulf) result.push(...laidBy('piers', stairPiers(d, r, kit, c, at)));
    result.push(...laidBy('roof', grouped(kit, roof, at)), ...laidBy('kit', [...grouped(kit, out, at), ...lit]), ...laidBy('lore', laid), ...laidBy('own', own.done()));
    if (own.ledger.pieces.length) result.push({ kind: 'wall', kit, hung: own.ledger.pieces });
    if (kitId === 'library') result.push(...libraryLamps(r, kit));
    yield result;
  }
}
