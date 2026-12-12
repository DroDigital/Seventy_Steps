/**
 * Meshes for the world's sites (spec §3D): a legacy dungeon from its kit parts (stone walls with
 * their plinths, cornices, pilasters, sconces and rubble; blocks, pillars with bases and capitals,
 * and well rims; slab floors and steps; wooden bridge decks; dark pits and chasms seen from
 * inside), and an arena's ring of standing stones (and the well at its heart), or its style's dressing (round 13). Built a few parts at
 * a time (a sliced job). Round 12: each dungeon's kit (data/kits.ts) chooses its walls' and floors'
 * textures and tone, its trim (masonry, timber beams and posts, or none) and how many flames it holds.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { V3 } from '../core/geom';
import type { DungeonKit } from '../data/kits';
import { getRegion } from '../data/regions';
import { DUNGEON } from '../data/tuning';
import { floorRange, kitOfRoom, type RoomLayout } from '../world/dungeonKit';
import { torchStops } from './sconces';
import { markStairLights } from './stairLights';
import { propJob } from './propMeshes';
import type { BoxPart, Part } from '../world/dungeonParts';
import { drawn } from '../world/wallJoins';
import { dressing, kindlesBy } from './dungeonDressing';
import { dungeonShell } from './dungeonShell';
import { pillarFormOf, tinted } from './dungeonLook';
import { pillarPieces } from './pillarForms';
import type { PillarForm } from '../data/dungeonLooks';
import { floorInlay, parquetUv, type InlayKind } from './floorInlay';
import { BARE_REACH, motifPieces, NICHE, nicheCuts, roomShade, wallMotifOf, type WallMotif } from './wallMotifs';
import { piercedBox, type Opening } from './wallOpenings';
import { nicheThing } from './nicheThings';
import { nicheStock, nicheThingOf, type NicheStock } from '../data/nicheThings';
import { createRng } from '../core/rng';
import { roomKitId } from '../data/kits';
import { grateGeometry } from './grateShape';
import type { ArenaPlace, Dungeon } from '../world/placements';
import { box, tileUv, tint, worldUv } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { ruinWall } from './ruinWall';
import type { LightSpot } from './worldLights';
import { hangTorches, wallContext, wallRun, type WallContext } from './wallTorches';
import { crowdedTorch } from './torchSpacing';
import { material, type Group } from './siteMaterials';
export type { Group } from './siteMaterials';

const STONE: Rgb = [0.9, 0.9, 0.88];
const WOOD: Rgb = [0.75, 0.7, 0.62];
const PER_STEP = 12;
const SLAB = 0.3; // a floor slab's depth (world/dungeonParts.ts)

type Kind = 'wall' | 'floor' | 'wood' | 'glow' | 'trim' | 'beam' | 'shine' | 'faint' | InlayKind;
type Built = { kind: Kind; geo?: THREE.BufferGeometry; light?: LightSpot }; // a flame is a light too (worldLights.ts), and a light alone (round 87: the pixel flame, flames.ts, is its picture)
type Origin = { x: number; z: number };
const DARK_WOOD: Rgb = [0.42, 0.36, 0.3];
/** The group of each kind in this kit. */
function textureOf(k: Kind, kit: DungeonKit): Group {
  switch (k) {
    case 'wall': return kit.wall;
    case 'floor': return kit.floor;
    case 'trim': return `${kit.wall}+`;
    case 'inlay': return `${kit.floor}+`;
    case 'beam': return 'wood+';
    case 'shine': return 'glow+';
    case 'cloth':
    case 'libraryCrest':
    case 'libraryRunner': return `${k}+`;
    default: return k;
  }
}

/** Hangs torches at clear, well-spaced stops along a wall (wallTorches.ts). */
function torches(glow: Built[], stone: THREE.BufferGeometry[], stops: number[], w: Parameters<typeof hangTorches>[1], ctx: WallContext, placed: LightSpot[], walls: readonly BoxPart[]): void {
  for (const s of hangTorches(stops, w, ctx)) {
    if (crowdedTorch(s.light, placed, walls)) {
      s.iron.dispose();
      continue;
    }
    placed.push(s.light);
    stone.push(s.iron);
    glow.push({ kind: 'glow', light: s.light });
  }
}

/**
 * A wall's trim: a plinth and a cornice along it and pilasters every few metres (masonry), or a
 * skirting, a beam and posts of dark wood (timber), or none; on some of them an iron sconce with its
 * flame (the kit's share); and rubble at its foot. Drawn between `min` and `max`; the sconces hang along
 * `hang`, the wall cut back only where two kits meet (wallJoins.ts `drawn`), so they keep their places.
 */
/**
 * A wall of niches, truly cut (2026-12-12, asked for: "authentic wall recesses"; render/wallOpenings.ts): where a room's motif is
 * niches and its wall is thick enough, each niche is a recess cut into both the wall's long faces, a hand and more deep, its back the
 * wall's own stone in shadow; the motif's frame (wallMotifs.ts) stands through the wall about it and is its reveal. Null for any other
 * wall (and for one too thin: its niches stay dark panels). The wall's outline, its collider, is unchanged.
 */
function nichedWall(min: V3, max: V3, c: Rgb, kit: DungeonKit, ctx: Ctx, motif?: WallMotif): { geo: THREE.BufferGeometry; deep: number } | null {
  const [w, h, d] = [max.x - min.x, max.y - min.y, max.z - min.z];
  if (motif !== 'niches' || kit.trim !== 'masonry' || h < 2 || Math.max(w, d) < 2) return null;
  const alongX = w >= d;
  const [len, thick] = alongX ? [w, d] : [d, w];
  const deep = Math.min(NICHE.most, thick / 2 - 0.1);
  if (deep < NICHE.least) return null;
  const faces = nicheFaces(ctx, alongX);
  const cuts: Opening[] = nicheCuts(len, h, min.y).flatMap(({ t, lo, hi }) =>
    faces.map((s) => (alongX ? (s > 0 ? '+z' : '-z') : s > 0 ? '+x' : '-x')).map((face) => ({ face, at: t, y: (lo + hi) / 2 + 0.02, w: NICHE.half * 2, h: hi - lo + 0.16, deep }))); // (its head and foot within the frame's head and sill)
  if (!cuts.length) return null;
  return { geo: piercedBox(w / 2, d / 2, min.y, h, (min.x + max.x) / 2, (min.z + max.z) / 2, cuts, c, { cell: 1, behind: 0, back: 0.42, reveals: false }), deep };
}

/** The faces of a wall that are cut for niches: both of a wall between two rooms, the one that looks into the room of an outer wall. */
const nicheFaces = (ctx: Ctx, alongX: boolean): number[] => (ctx.inner(alongX) !== 0 ? [Math.sign(ctx.inner(alongX))] : [1, -1]);

/** What a wall's builder knows of its place: the torches' context, and what its room's niches hold (data/nicheThings.ts). */
type Ctx = WallContext & { stock?: NicheStock };

function wallDetail(min: V3, max: V3, c: Rgb, kit: DungeonKit, at: Origin, ctx: Ctx, placed: LightSpot[], walls: readonly BoxPart[], motif?: WallMotif, hang: { min: V3; max: V3 } = { min, max }, cut = 0): Built[] {
  const [w, h, d] = [max.x - min.x, max.y - min.y, max.z - min.z];
  if (h < 2 || Math.max(w, d) < 2) return [];
  const alongX = w >= d;
  const [len, thick] = alongX ? [w, d] : [d, w];
  const [cx, cz] = [(min.x + max.x) / 2, (min.z + max.z) / 2];
  const along = (t: number, across: number): [number, number] => (alongX ? [cx + t, cz + across] : [cx + across, cz + t]);
  const slab = (l: number, t: number, hh: number, y: number, tt: number, a = 0, tone = 1): THREE.BufferGeometry => {
    const [x, z] = along(tt, a);
    return worldUv(box(alongX ? l : t, hh, alongX ? t : l, x, y, z, scaleRgb(c, tone)), at);
  };
  const stone: THREE.BufferGeometry[] = [];
  const wood: THREE.BufferGeometry[] = [];
  const trim = kit.trim === 'timber' ? wood : stone;
  const tc = kit.trim === 'timber' ? DARK_WOOD : c;
  const trimSlab = (l: number, t: number, hh: number, y: number, tt: number, tone: number): THREE.BufferGeometry => tint(slab(l, t, hh, y, tt), scaleRgb(tc, tone));
  if (kit.trim !== 'none') trim.push(trimSlab(len, thick + 0.16, 0.45, min.y + 0.22, 0, 0.8), trimSlab(len, thick + 0.12, 0.22, max.y - 0.11, 0, 0.85));
  const glow: Built[] = [];
  const seed = Math.abs(Math.round(cx * 7 + cz * 13));
  const m = motif ?? (kit.trim === 'timber' ? 'posts' : kit.trim === 'masonry' ? 'pilasters' : 'bare'); // (2026-11-27: each room its own, render/wallMotifs.ts)
  const woody = kit.trim === 'timber' || m === 'shored';
  const mc = woody ? DARK_WOOD : c;
  const tilt = (l: number, t: number, hh: number, y: number, tt: number, tone: number, angle: number): THREE.BufferGeometry => {
    const [x, z] = along(tt, 0);
    const g = box(alongX ? l : t, hh, alongX ? t : l, 0, 0, 0, scaleRgb(mc, tone));
    return worldUv((alongX ? g.rotateZ(angle) : g.rotateX(angle)).translate(x, y, z), at);
  };
  (woody ? wood : stone).push(...motifPieces(m, { len, thick, h: kit.trim === 'none' ? Math.min(h, BARE_REACH) : h, base: min.y, seed, slab: (l, t, hh, y, tt, tone) => tint(slab(l, t, hh, y, tt), scaleRgb(mc, 1 - (1 - tone) * 1.8)), tilt, cut: cut > 0 }));
  if (cut > 0 && ctx.stock) { // 2026-12-12: what stands in its niches, each wholly within its recess (render/nicheThings.ts)
    const rng = createRng(seed * 17 + 3);
    for (const { t, lo } of nicheCuts(len, h, min.y)) for (const s of nicheFaces(ctx, alongX)) {
      const [x, z] = along(t, s * (thick / 2));
      const turn = alongX ? (s > 0 ? 0 : Math.PI) : (s * Math.PI) / 2;
      for (const g of nicheThing(nicheThingOf(ctx.stock, rng()), rng, c, cut)) stone.push(g.rotateY(turn).translate(x, lo, z));
    }
  } // (the motif's shades drawn out: in the gloom a tenth was not seen)
  const run = wallRun(hang.min, hang.max, min.y + 0.3);
  torches(glow, stone, torchStops(run.len, kit.flames), run, ctx, placed, walls);
  for (let k = 0; k < Math.floor(len / 3); k++) { // rubble fallen from it
    const r = 0.12 + ((seed * (k + 3)) % 7) * 0.03;
    const t = -len / 2 + ((seed * (k + 1) * 37) % 100) / 100 * len;
    const side = (seed + k) % 2 ? 1 : -1;
    const [x, z] = along(t, side * (thick / 2 + 0.35 + r));
    stone.push(tint(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.6, 1).translate(x, min.y + r * 0.4, z), scaleRgb(c, 0.75)));
  }
  for (const g of [...stone, ...wood]) if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]);
  return [...(stone.length ? [{ kind: 'trim' as const, geo: mergeGeometries(stone) }] : []), ...(wood.length ? [{ kind: 'beam' as const, geo: mergeGeometries(wood) }] : []), ...glow];
}

/**
 * An open-topped box seen from inside: a pit's four walls and its floor, in shadow. Its walls stop
 * under the floor slabs about it, whose own faces make its brim (round 19: they rose flush with
 * those faces, and the two fought, dark and pale, all along the rim).
 */
export function pit(min: V3, max: V3, c: Rgb): THREE.BufferGeometry {
  const top = max.y - SLAB;
  const [w, h, d] = [max.x - min.x, top - min.y, max.z - min.z];
  const [cx, cy, cz] = [(min.x + max.x) / 2, (min.y + top) / 2, (min.z + max.z) / 2];
  const faces = [
    new THREE.PlaneGeometry(w, h).translate(cx, cy, min.z),
    new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(cx, cy, max.z),
    new THREE.PlaneGeometry(d, h).rotateY(Math.PI / 2).translate(min.x, cy, cz),
    new THREE.PlaneGeometry(d, h).rotateY(-Math.PI / 2).translate(max.x, cy, cz),
    new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(cx, min.y, cz),
  ];
  return tint(tileUv(mergeGeometries(faces), Math.max(w, d), h), scaleRgb(c, 0.22));
}

/** Turns a geometry's faces to look the other way (its winding and normals reversed). */
function inward(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const index = g.getIndex()!;
  for (let i = 0; i < index.count; i += 3) {
    const b = index.getX(i + 1);
    index.setX(i + 1, index.getX(i + 2));
    index.setX(i + 2, b);
  }
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

/**
 * A well: a stone curb knee-high above its floor, and the shaft. With a `bottom` the shaft goes down to it (a dungeon's well: its floor is cut away
 * where it stands, round 55): the wall of it darkens as it sinks, band by band, to a floor of black water far below, so that it reads as
 * a hole and not a bowl of stone. Without one (the open world's, on the ground) it is a pan a hand's breadth deep. The curb has its inner face
 * all the way down (round 19: without it, the floor beyond and whatever stood there showed through the far side of the rim).
 */
export function well(x: number, z: number, radius: number, top: number, c: Rgb, bottom?: number): THREE.BufferGeometry[] {
  const rim = tint(tileUv(new THREE.CylinderGeometry(radius, radius, 0.9, 10, 1, true).translate(x, top - 0.45, z), Math.PI * 2 * radius, 0.9), c);
  const turn = Math.PI / 10; // a ring's ten corners start a half step from a cylinder's (round 21: the lip stood off the walls it joins, in ten slivers of open air about the well)
  const lip = tint(new THREE.RingGeometry(radius - 0.35, radius, 10).rotateZ(turn).rotateX(-Math.PI / 2).translate(x, top, z), c);
  const r = radius - 0.35;
  if (bottom === undefined) {
    const inner = tint(tileUv(inward(new THREE.CylinderGeometry(r, r, 0.6, 10, 1, true)).translate(x, top - 0.3, z), Math.PI * 2 * radius, 0.6), scaleRgb(c, 0.6));
    const shaft = tint(new THREE.CircleGeometry(r, 10).rotateZ(turn).rotateX(-Math.PI / 2).translate(x, top - 0.6, z), scaleRgb(c, 0.08));
    return [rim, inner, lip, shaft];
  }
  const depth = top - bottom;
  const bands: [from: number, to: number, light: number][] = [[0, 0.9, 0.6], [0.9, 2.2, 0.34], [2.2, 4, 0.16], [4, 6.5, 0.07], [6.5, 9.5, 0.03], [9.5, depth, 0.012]];
  const walls = bands.filter(([a, b]) => b > a).map(([a, b, light]) => {
    const to = Math.min(b, depth);
    return tint(tileUv(inward(new THREE.CylinderGeometry(r, r, to - a, 10, 1, true)).translate(x, top - (a + to) / 2, z), Math.PI * 2 * radius, to - a), scaleRgb(c, light));
  });
  const water = tint(new THREE.CircleGeometry(r, 10).rotateZ(turn).rotateX(-Math.PI / 2).translate(x, bottom + 0.05, z), scaleRgb(c, 0.02));
  return [rim, lip, ...walls, water];
}

function partGeometry(p: Part, c: Rgb, kit: DungeonKit, at: Origin, ctx: Ctx, placed: LightSpot[], walls: readonly BoxPart[], form: PillarForm, room: RoomLayout, motif?: WallMotif, hang: Part = p): Built[] { // (hang: the same part as the torches see it, wallDetail)
  if (p.look === 'inlay') return [floorInlay(p, c, kit, at, room)];
  if (p.shape === 'cyl') {
    if (p.look === 'rim') return well(p.x, p.z, p.radius, p.y1, c, p.y0).map((geo) => ({ kind: 'wall', geo }));
    return pillarPieces(form, p, c); // (round 108: each dungeon's, or its boss hall's, own form)
  }
  const [w, h, d] = [p.max.x - p.min.x, p.max.y - p.min.y, p.max.z - p.min.z];
  const [x, y, z] = [(p.min.x + p.max.x) / 2, (p.min.y + p.max.y) / 2, (p.min.z + p.max.z) / 2];
  switch (p.look) {
    case 'chasm':
      return [{ kind: 'wall', geo: pit(p.min, p.max, c) }];
    case 'floor':
    case 'step': {
      const geo = worldUv(box(w, h, d, x, y, z, scaleRgb(c, 0.9), 1), at);
      if (kit.floor === 'parquet') parquetUv(geo);
      return [{ kind: 'floor', geo }];
    }
    case 'deck':
      return [{ kind: 'beam', geo: worldUv(box(w, h, d, x, y, z, WOOD, 1), at, 4) }]; // laid on the stone: relief, drawn nearer than what it rests on
    case 'none':
      return [];
    case 'grate':
      return [{ kind: 'trim', geo: grateGeometry(p.min, p.max) }]; // round 127: a window's bars, the room beyond seen between them
    case 'ceiling':
      return [{ kind: kit.roof === 'beams' ? 'wood' : 'wall', geo: worldUv(box(w, h, d, x, y, z, scaleRgb(c, 0.6), 2), at, kit.roof === 'beams' ? 4 : 2) }];
    case 'wall':
      if (kit.roof === 'open' && h > 3) return [
        { kind: 'wall', geo: ruinWall(p.min, p.max, c, at) },
        ...wallDetail(p.min, { ...p.max, y: p.min.y + Math.min(h, 3.4) }, c, { ...kit, trim: 'none' }, at, ctx, placed, walls, undefined, hang as BoxPart),
      ];
      {
        const niched = nichedWall(p.min, p.max, c, kit, ctx, motif);
        return [{ kind: 'wall', geo: worldUv(niched?.geo ?? box(w, h, d, x, y, z, c, 1), at) }, ...wallDetail(p.min, p.max, c, kit, at, ctx, placed, walls, motif, hang as BoxPart, niched?.deep ?? 0)];
      }
    default:
      return [{ kind: 'wall', geo: worldUv(box(w, h, d, x, y, z, c, 1), at) }];
  }
}

/** Merges geometry by material into meshes. */
function meshes(groups: Map<Group, THREE.BufferGeometry[]>): THREE.Mesh[] {
  const merge = (g: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(g.some((x) => !x.index) ? g.map((x) => (x.index ? x.toNonIndexed() : x)) : g); // the shell's pieces carry no index
  return [...groups].filter(([, g]) => g.length).map(([t, g]) => new THREE.Mesh(merge(g), material(t)));
}

/** A dungeon's geometry by texture (no materials: the tests read it too), its sconces' flames pushed on `lights`; sliced, yielding between parts. */
export function* dungeonPieces(d: Dungeon, lights: LightSpot[]): Generator<void, Map<Group, THREE.BufferGeometry[]>> {
  const ground = getRegion(d.layout.region)?.biome.tint ?? STONE;
  const colour = tinted(d.layout, (kit: DungeonKit): Rgb => mixRgb(STONE, kit.tone ?? ground, kit.mix)); // (round 108: its own kit's stone in its own tint)
  const groups = new Map<Group, THREE.BufferGeometry[]>();
  const add = (t: Group, geo: THREE.BufferGeometry): void => void (groups.get(t)?.push(geo) ?? groups.set(t, [geo]));
  const at: Origin = { x: Math.round(d.layout.origin.x / 2) * 2, z: Math.round(d.layout.origin.z / 2) * 2 }; // on the texture's grid, so the bricks keep their places
  const seen = drawn(d.parts); // the walls' overlapping ends are cut back for rendering
  const kits = d.layout.rooms.map((r) => kitOfRoom(d.layout, r));
  const hung = drawn(d.parts, (i, j) => kits[d.parts[i].room] !== kits[d.parts[j].room]); // what the torches hang along: their places as they were
  const solids = d.parts.filter((q) => q.solid && q.look !== 'ceiling'); // what a torch must not hang inside
  const walls = d.parts.filter((q): q is BoxPart => q.shape === 'box' && q.solid && (q.look === 'wall' || q.look === 'ceiling'));
  const placed: LightSpot[] = []; // shared across wall sections, not the decorative fires in rooms
  const kindles = kindlesBy(d.decor); // (2026-11-27: no torch by a case of books of a room's set)
  for (let k = 0; k < seen.length; k++) {
    const { part, index } = seen[k];
    const room = d.layout.rooms[part.room];
    const kit = kitOfRoom(d.layout, room); // each room its own kit (round 13)
    const ctx: Ctx = { ...wallContext(d.layout, hung[k].part, solids, kindles), stock: nicheStock(roomKitId(d.layout.def.id, { kit: room.def.kit, sunk: floorRange(room)[0] < d.layout.base - 1.5 })) };
    const shade = part.look === 'wall' ? colour(kit) : roomShade(colour(kit), d.layout.def.id, part.room); // (2026-11-27: each room's floor, roof and pillars its own shade of its stone, and its walls their own dressing; a wall keeps the kit's: two rooms' walls meet flush at a corner, and two shades there flickered)
    for (const { kind, geo, light } of partGeometry(part, shade, kit, at, ctx, placed, walls, part.shape === 'cyl' ? pillarFormOf(d.layout, room) : 'round', room, wallMotifOf(d.layout.def.id, part.room, kit.trim), hung[k].part)) {
      if (geo) {
        geo.userData.part = index; // which of the dungeon's parts it is (the depth audit names its finds by it)
        add(textureOf(kind, kit), geo);
      }
      if (light) lights.push(light);
    }
    if (k % PER_STEP === PER_STEP - 1) yield;
  }
  for (const { kind, kit, geo, light } of dressing(d.layout, colour, at, lights, d.decor)) {
    if (geo) add(textureOf(kind, kit), geo);
    if (light) lights.push(light);
  }
  for (const s of dungeonShell(d.layout, d.parts, colour)) add(s.texture, s.geo);
  return groups;
}

/** Builds a legacy dungeon; `done` receives its meshes and its sconces' flames as lights. */
export function* dungeonJob(d: Dungeon, done: (meshes: THREE.Mesh[], lights: LightSpot[]) => void): Generator<void, void> {
  const lights: LightSpot[] = [];
  const built = meshes(yield* dungeonPieces(d, lights));
  const region = getRegion(d.layout.region);
  if (d.decor.length && region) yield* propJob(d.decor, region, (m, l) => void (built.push(...m), lights.push(...l))); // the boss room's heart and braziers (round 13)
  markStairLights(d.layout, lights); // (round 105, after the decorative lights too: the Stairs of Slumber's braziers in its cavern and at its gate are dimmed, and gutter as the mind fails)
  done(built, lights);
}

/** Builds an arena's ring of standing stones (and its well) and its dressing; `done` receives the meshes and the braziers' lights. */
export function* arenaJob(a: ArenaPlace, done: (meshes: THREE.Mesh[], lights: LightSpot[]) => void): Generator<void, void> {
  const c = mixRgb(STONE, getRegion(a.region)?.biome.tint ?? STONE, 0.5);
  const parts = a.stones.map((s, k) => {
    const lean = ((k * 37) % 11) / 11 - 0.5;
    return tint(tileUv(new THREE.CylinderGeometry(s.radius * 0.7, s.radius, s.height, 6, Math.ceil(s.height)).translate(0, s.height / 2 - 0.2, 0), 4, s.height), scaleRgb(c, 0.75 + 0.1 * lean))
      .rotateZ(lean * 0.12)
      .translate(s.x, a.y, s.z);
  });
  yield;
  if (a.well) parts.push(...well(a.x, a.z, DUNGEON.well + 0.35, a.y + 0.9, c));
  const out: THREE.Mesh[] = parts.length ? [new THREE.Mesh(mergeGeometries(parts), material('stone'))] : [];
  const lights: LightSpot[] = [];
  const region = getRegion(a.region);
  if (a.decor.length && region) yield* propJob(a.decor, region, (m, l) => void (out.push(...m), lights.push(...l))); // its style's ring, heart and braziers (round 13)
  done(out, lights);
}
