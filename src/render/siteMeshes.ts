/**
 * Meshes for the world's sites (spec §3D): a legacy dungeon from its kit parts (stone walls with
 * their plinths, cornices, pilasters, sconces and rubble; blocks, pillars with bases and capitals,
 * and well rims; slab floors and steps; wooden bridge decks; dark pits and chasms seen from
 * inside), and an arena's ring of standing stones (and the well at its heart), or its style's dressing (round 13). Built a few parts at
 * a time (a sliced job). Round 12: each dungeon's kit (data/kits.ts) chooses its walls' and floors'
 * textures and tone, its trim (masonry, timber beams and posts, or none) and how many flames it holds.
 */

import { mergeFlat } from './mergeFlat';
import { CRACK, crackLines, crackSkin } from './wallCracks';
import { stainWalls } from './wallStain';
import { washPhase, type Stain, type WashLook } from './wallWash';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { V3 } from '../core/geom';
import { HALL_LOOKS } from '../data/hallLooks';
import type { DungeonKit } from '../data/kits';
import { getRegion } from '../data/regions';
import { DUNGEON } from '../data/tuning';
import { floorRange, kitOfRoom, roomAt, type RoomLayout } from '../world/dungeonKit';
import { torchStops } from './sconces';
import { markStairLights } from './stairLights';
import { propJob, propMaterial } from './propMeshes';
import { DIRS } from '../world/worldMap';
import type { BoxPart, Part } from '../world/dungeonParts';
import { drawn, roofsShort, shiedFrom } from '../world/wallJoins';
import { breakKey } from '../world/breakables';
import { markThings } from './breaks/drawnThings';
import { dressRooms, kindlesBy } from './dungeonDressing';
import type { StockThing } from './kitItems';
import { giveWay, hungOn } from './reliefWay';
import { ruinsOf } from './ruinTops';
import { endAtRuins } from './ruinWay';
import type { Piece } from './roomLedger';
import { dungeonShell } from './dungeonShell';
import { pillarFormOf, tinted } from './dungeonLook';
import { pillarPieces } from './pillarForms';
import type { PillarForm } from '../data/dungeonLooks';
import { doorSill, floorTop } from './doorSills';
import { vaultNamed } from '../data/hallVaults';
import { hillOf } from '../world/moundHill';
import { surface } from '../world/terrain';
import { hillCover } from './hillCover';
import { hillTiles } from './hillMesh';
import { hillGrowth } from './planting/hillGrowth';
import { hillWorks } from './hillWorks';
import { LANTERN_CASTER } from './casterScene';
import { casting, shadowMesh } from './moonShadow';
import { groundMaterial } from './terrainMesh';
import { landFaceOf, patchFaceOf } from './groundFaces';
import { floorInlay, inlayLay, parquetUv, type InlayKind, type Lay } from './floorInlay';
import { BARE_REACH, motifPieces, NICHE, nicheStops, roomShade, wallMotifOf, type WallMotif } from './wallMotifs';
import { piercedBox, type Opening } from './wallOpenings';
import { nicheThing } from './nicheThings';
import { nichedByTale, nicheStock, nicheThingOf, type NicheStock } from '../data/nicheThings';
import { createRng, hash2 } from '../core/rng';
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
import { waterDisc } from './waterSheet';
import { boxSheet, laySheets, type WaterSheet } from './waterSheets';
import { isMoving } from './motion';
import type { KitTexture } from '../data/kits';
import { isTread, SITE_SEED, siteOrigin } from './siteMaterials';
import { trueUv } from './trueUv';
export type { Group } from './siteMaterials';
import { aboutCrypt, cryptOf, isCrypts } from './yaddithGho/crypt';
import { hangAll } from './vaults/hang';
import { shapeOf, vaultOf, vaultPieces } from './vaults/vaultPieces';
import { roofed } from './vaults/vaultView';
import { cryptMeshes } from './yaddithGho/cryptMeshes';

const STONE: Rgb = [0.9, 0.9, 0.88];
const WOOD: Rgb = [0.75, 0.7, 0.62];
const PER_STEP = 12;
const SLAB = 0.3; // a floor slab's depth (world/dungeonParts.ts)
const WELL_WATER = 0.4; // metres of water over a well's floor

type Kind = 'wall' | 'block' | 'blockTrim' | 'floor' | 'wood' | 'glow' | 'trim' | 'beam' | 'iron' | 'polishedWood' | 'shine' | 'faint' | 'glassware' | 'paper' | 'pool' | InlayKind;
type Built = { kind: Kind; geo?: THREE.BufferGeometry; light?: LightSpot }; // a flame is a light too (worldLights.ts), and a light alone (round 87: the pixel flame, flames.ts, is its picture)
type Origin = { x: number; z: number };
const DARK_WOOD: Rgb = [0.42, 0.36, 0.3];
const CORD: Rgb = [0.3, 0.26, 0.2]; // what a swag hangs by from a raised roof
/** What a thing made of stone in a room is cut from, by the room's walls (2026-12-23: a statue wore the wall's courses, and would now wear its wallpaper): dressed stone, but where all the place is of one stuff. */
const OF_ONE_STUFF: ReadonlySet<KitTexture> = new Set<KitTexture>(['onyx', 'marble', 'obsidian', 'drowned', 'mycel', 'cyclops', 'rock', 'flesh', 'rot']);
const blockOf = (wall: KitTexture): KitTexture => (OF_ONE_STUFF.has(wall) ? wall : 'hewn');
/** What a wall's plinth, cornice and pilasters are of, where that is not the wall's own face. */
const TRIM: Partial<Record<KitTexture, KitTexture>> = { rubble: 'stone', frieze: 'stone', basalt: 'stone', elder: 'stone', paper: 'plaster' };
/** The group of each kind in this kit. */
function textureOf(k: Kind, kit: DungeonKit): Group {
  switch (k) {
    case 'wall': return kit.wall;
    case 'floor': return kit.floor;
    case 'block': return blockOf(kit.wall);
    case 'blockTrim': return `${blockOf(kit.wall)}+`;
    case 'trim': return `${TRIM[kit.wall] ?? kit.wall}+`;
    case 'inlay': return `${kit.floor}+`;
    case 'beam': return 'wood+';
    case 'iron': return 'iron+';
    case 'polishedWood': return 'polishedWood+';
    case 'shine': return 'glow+';
    case 'pool': return 'pool+'; // (2026-12-23: water stands a few centimetres over the floor it wets, and is drawn nearer at a depth tie too)
    case 'faint': return 'faint+'; // (2026-12-14: a room's faint light lies on what it lights, nitre, rime, a web: drawn nearer at a depth tie, as relief is; tests/dungeonView)
    case 'cloth':
    case 'paper':
    case 'libraryCrest':
    case 'libraryRunner': return `${k}+`;
    default: return k;
  }
}

/** Hangs torches at clear, well-spaced stops along a wall (wallTorches.ts). */
function torches(out: Built[], stops: number[], w: Parameters<typeof hangTorches>[1], ctx: WallContext, placed: LightSpot[], walls: readonly BoxPart[]): void {
  for (const s of hangTorches(stops, w, ctx)) {
    if (crowdedTorch(s.light, placed, walls)) {
      s.iron.dispose();
      s.brand.dispose();
      continue;
    }
    placed.push(s.light);
    s.iron.userData.by = s.brand.userData.by = 'torch'; // (2026-12-22: a thing of its own, so that a picture hung through one is found: tests/clipping.test.ts)
    out.push({ kind: 'iron', geo: s.iron, light: s.light }, { kind: 'beam', geo: s.brand });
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
 * niches, each niche is a recess cut into a face of the wall, a hand and more deep, its back the wall's own stone in shadow, framed
 * by `wallDetail`. Null for any other wall (one too thin to cut keeps its niches as dark panels); its `geo` is null where no niche
 * found a place. The wall's outline, its collider, is unchanged.
 */
function nichedWall(min: V3, max: V3, c: Rgb, kit: DungeonKit, ctx: Ctx, motif?: WallMotif): Cut | null {
  const [w, h, d] = [max.x - min.x, max.y - min.y, max.z - min.z];
  if (motif !== 'niches' || kit.trim !== 'masonry' || h < 2 || Math.max(w, d) < 2 || Math.min(w, d) / 2 - 0.1 < NICHE.least) return null;
  const spots = nicheSpots(min, max, ctx);
  const [cx, cz] = [(min.x + max.x) / 2, (min.z + max.z) / 2];
  const cuts: Opening[] = spots.map(({ x, z, nx, nz, lo, hi, deep }) => ({ face: nz > 0 ? '+z' : nz < 0 ? '-z' : nx > 0 ? '+x' : '-x', at: nz !== 0 ? x - cx : z - cz, y: (lo + hi) / 2 + 0.02, w: NICHE.half * 2, h: hi - lo + 0.16, deep })); // (its head and foot within the frame's head and sill)
  const geo = cuts.length ? piercedBox(w / 2, d / 2, min.y, h, cx, cz, cuts, c, { cell: 1, behind: 0, back: 0.42, reveals: false }) : null;
  if (geo) geo.userData.niches = spots; // (the audit reads them)
  return { geo, spots };
}

/** A niche of a cut wall: the middle of its sill on the wall's face, the way it looks, its sill and its head, and how deep it is cut. */
export type Niche = { x: number; z: number; nx: number; nz: number; lo: number; hi: number; deep: number };
type Cut = { geo: THREE.BufferGeometry | null; spots: Niche[] };

/**
 * Where a wall's niches are cut (2026-12-12): along each of its faces that looks into a room and is long enough (the inward long face
 * of an outer wall; both long faces of a wall between rooms; any face of a block that fills a cross-shaped room's corner), at
 * `nicheStops`, each standing on the floor before its own face: a wall's foot may lie metres under a raised room's floor, and a
 * stair's flank runs behind its steps, so a niche measured from the wall's foot was buried in the floor or half behind a flight. None
 * where no room is before the face or it is a room of another motif, where the floor is not level across the niche (a stair), over a
 * void, where the wall is not tall enough over that floor, or where something built stands against the face.
 */
export function nicheSpots(min: V3, max: V3, ctx: Ctx): Niche[] {
  const [w, d] = [max.x - min.x, max.z - min.z];
  const [cx, cz] = [(min.x + max.x) / 2, (min.z + max.z) / 2];
  const longX = w >= d;
  const inner = ctx.inner(longX);
  const faces: [number, number][] = inner !== 0 ? [longX ? [0, Math.sign(inner)] : [Math.sign(inner), 0]] : [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const out: Niche[] = [];
  for (const [nx, nz] of faces) {
    const [len, thick] = nz !== 0 ? [w, d] : [d, w];
    const deep = Math.min(NICHE.most, thick / 2 - 0.1);
    if (deep < NICHE.least) continue;
    const at = (t: number, off: number): [number, number] => (nz !== 0 ? [cx + t, cz + nz * (thick / 2 + off)] : [cx + nx * (thick / 2 + off), cz + t]);
    for (const t of nicheStops(len)) {
      const before = [-NICHE.half, 0, NICHE.half].map((dt) => at(t + dt, 0.45));
      if (before.some(([x, z]) => ctx.void?.(x, z) || ctx.niched?.(x, z) === false)) continue;
      const floors = before.map(([x, z]) => ctx.floor(x, z, NaN));
      const floor = Math.max(...floors);
      if (!(floor - Math.min(...floors) < 0.1)) continue; // no room there, or a flight of steps
      const [lo, hi] = [floor + NICHE.sill, Math.min(max.y - 0.4, floor + NICHE.head)];
      if (lo < min.y + 0.3 || hi - lo < NICHE.tall) continue;
      const clear = (y: number, dt: number): boolean => {
        const [x, z] = at(t + dt, 0.2);
        return !ctx.buried(x, y, z);
      };
      if (![lo + 0.2, hi - 0.2].every((y) => [-0.5, 0, 0.5].every((dt) => clear(y, dt)))) continue;
      const [x, z] = at(t, 0);
      out.push({ x, z, nx, nz, lo, hi, deep });
    }
  }
  return out;
}

/** What a wall's builder knows of its place: the torches' context, and what its room's niches hold (data/nicheThings.ts). */
type Ctx = WallContext & { stains: Stain[]; stock?: NicheStock; niched?: (x: number, z: number) => boolean; lay?: Lay }; // (`niched`: whether the room at a point is one of niches: a wall between two rooms is cut only on that room's side; `lay`: where the room's inlays' edges are laid, on its floor's joints, floorInlay.ts inlayLay; `stains`: what the walls are to be stained with, wallStain.ts)

function wallDetail(min: V3, max: V3, c: Rgb, kit: DungeonKit, at: Origin, ctx: Ctx, placed: LightSpot[], walls: readonly BoxPart[], motif?: WallMotif, hang: { min: V3; max: V3 } = { min, max }, cut?: Cut): Built[] {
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
  // (2026-12-22: a wall that runs the other way has its plinth and cornice half a centimetre higher, and the motif stops as much short of their ends: where two kits' walls met at a corner, and at every doorway's jamb, two stones' faces lay in one plane)
  const rise = alongX ? 0 : 0.006;
  if (kit.trim !== 'none') trim.push(trimSlab(len, thick + 0.16, 0.45 + rise, min.y + 0.22 + rise / 2, 0, 0.8), trimSlab(len, thick + 0.12, 0.22 + rise, max.y - 0.11 - rise / 2, 0, 0.85));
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
  const stain = (rx0: number, ry: number, y: number, tt: number, tone: number, s: number, look: WashLook): void => { // (render/wallWash.ts)
    const rx = Math.min(rx0, len / 2 - 0.05); // never past the wall's ends, however short the wall
    if (rx < 0.12) return;
    const t0 = Math.max(-len / 2 + rx, Math.min(len / 2 - rx, tt));
    for (const side of [1, -1] as const) { // worked into both faces, once every room has said what it stained (render/wallStain.ts)
      const [x, z] = along(t0, (side * thick) / 2);
      ctx.stains.push({ x, y, z, rx, ry, out: alongX ? [0, side] : [side, 0], along: alongX ? [side, 0] : [0, -side], phase: washPhase(s + (side > 0 ? 0 : 101)), stain: scaleRgb(c, tone), look });
    }
  };
  const crack = (from: number, to: number, tt: number, s: number): THREE.BufferGeometry[] => {
    const lines = crackLines(tt, from, to, s, kit.wall === 'panel' || kit.wall === 'wood' ? CRACK.grain : CRACK.stone);
    return ([1, -1] as const).map((side) => worldUv(crackSkin(lines, (t, y, off) => { const [x, z] = along(t, side * (thick / 2 + off)); return [x, y, z]; }, alongX ? [0, side] : [side, 0], alongX ? side < 0 : side > 0, c), at));
  };
  const shade = (tone: number): number => Math.max(0.06, 1 - (1 - tone) * 1.8); // (2026-12-23: it ran below nothing, and a colour less than none takes away the light of what glows before it)
  (woody ? wood : stone).push(...motifPieces(m, { len, thick, h: kit.trim === 'none' ? Math.min(h, BARE_REACH) : h, base: min.y, seed, slab: (l, t, hh, y, tt, tone) => tint(slab(l < len ? l : len - 0.012, t, hh, y, tt), scaleRgb(mc, shade(tone))), tilt, stain, crack, cut: !!cut }));
  if (cut) { // 2026-12-12: each niche framed in its own face, its jambs, head and sill the recess's reveals, and what stands in it, wholly within the recess (render/nicheThings.ts)
    const rng = createRng(seed * 17 + 3);
    for (const { x, z, nx, nz, lo, hi, deep } of cut.spots) {
      const piece = (l: number, proud: number, hh: number, y: number, dt: number, tone: number): THREE.BufferGeometry => { // a stone `l` along the face, from 2 cm behind the recess's back to `proud` of the face
        if (m === 'bare') proud = proud > 0.14 ? 0.024 : 0.018; // keep the reveal clear of the lane and just ahead of the plaster and of what stains it; its head and sill over its jambs, which they cross
        const [t, a] = [deep + proud + 0.02, (proud - deep - 0.02) / 2];
        const [px, pz] = [x + nx * a + (nz !== 0 ? dt : 0), z + nz * a + (nz !== 0 ? 0 : dt)];
        return tint(worldUv(box(nz !== 0 ? l : t, hh, nz !== 0 ? t : l, px, y, pz, c), at), scaleRgb(c, shade(tone)));
      };
      stone.push(piece(0.18, 0.13, hi - lo + 0.2, (lo + hi) / 2, -0.62, 0.9), piece(0.18, 0.13, hi - lo + 0.2, (lo + hi) / 2, 0.62, 0.9), piece(1.44, 0.15, 0.2, hi + 0.1, 0, 0.86), piece(1.3, 0.15, 0.12, lo - 0.06, 0, 0.86));
      if (!ctx.stock) continue;
      const turn = nz !== 0 ? (nz > 0 ? 0 : Math.PI) : (nx * Math.PI) / 2;
      for (const g of nicheThing(nicheThingOf(ctx.stock, rng()), rng, c, deep)) stone.push(g.rotateY(turn).translate(x, lo, z));
    }
  } // (the motif's shades drawn out: in the gloom a tenth was not seen)
  const run = wallRun(hang.min, hang.max, min.y + 0.3);
  const byNiche = (x: number, z: number): boolean => !!cut?.spots.some((n) => { // no torch hangs across a niche: it moves aside
    const [out, side] = [(x - n.x) * n.nx + (z - n.z) * n.nz, (x - n.x) * n.nz + (z - n.z) * n.nx];
    return out > -0.2 && out < 1.5 && Math.abs(side) < 1.3;
  });
  torches(glow, torchStops(run.len, kit.flames), run, cut?.spots.length ? { ...ctx, kindles: (x, y, z) => !!ctx.kindles?.(x, y, z) || byNiche(x, z) } : ctx, placed, walls);
  for (let k = 0; k < Math.floor(len / 3); k++) { // rubble fallen from it
    const r = 0.12 + ((seed * (k + 3)) % 7) * 0.03;
    const t = -len / 2 + ((seed * (k + 1) * 37) % 100) / 100 * len;
    const side = (seed + k) % 2 ? 1 : -1;
    const [x, z] = along(t, side * (thick / 2 + 0.35 + r));
    const y = footOf(x, z, r, min.y, ctx);
    if (y !== null) stone.push(tint(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.6, 1).translate(x, y + r * 0.4, z), scaleRgb(c, 0.75)));
  }
  for (const g of [...stone, ...wood]) if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]);
  return [...(stone.length ? [{ kind: 'trim' as const, geo: mergeGeometries(stone) }] : []), ...(wood.length ? [{ kind: 'beam' as const, geo: mergeGeometries(wood) }] : []), ...glow];
}

/**
 * The floor a stone `r` across lies on at (x, z), at the foot of a wall that stands from `foot` up; null where it has none to lie on
 * (2026-12-22, reported: "a floating stone above the door, and at the door behind it as well"). A stone was laid at its wall's own foot,
 * and the wall over a doorway starts at the lintel, a parapet's or a bridge's over a drop, a raised room's under its floor: three
 * thousand stones hung in the air, or lay in the ground. So: only by a wall that comes down to the floor, on a floor level under the
 * whole stone, over no void, in nothing built.
 */
export function footOf(x: number, z: number, r: number, foot: number, ctx: Pick<WallContext, 'floor' | 'buried' | 'void'>): number | null {
  const under = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dz]) => [x + dx!, z + dz!] as const);
  const floors = under.map(([a, b]) => (ctx.void?.(a, b) ? NaN : ctx.floor(a, b, NaN)));
  const hi = Math.max(...floors);
  if (!(hi - Math.min(...floors) < 0.05) || foot > hi + 0.1 || ctx.buried(x, hi + r * 0.4, z)) return null;
  return under.every(([a, b]) => ctx.buried(a, hi - 0.05, b)) ? hi : null; // (over a pit's mouth or beside a bridge there is no slab)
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
  return tint(trueUv(tileUv(mergeGeometries(faces), Math.max(w, d), h)), scaleRgb(c, 0.22)); // (each face at its own size, 2026-12-23: a narrow pit's ends had the long sides' breadth of stones across them)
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
 * where it stands, round 55): the wall of it darkens as it sinks, band by band, to a black floor under water far below (`wellWater`), so that it reads as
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
  const floor = tint(new THREE.CircleGeometry(r, 10).rotateZ(turn).rotateX(-Math.PI / 2).translate(x, bottom + 0.05, z), scaleRgb(c, 0.02));
  return [rim, lip, ...walls, floor];
}

/** The water at the foot of a dungeon's well (2026-12-23; it was the black floor alone): a hand over it, for what light falls down the shaft to tremble on. */
export const wellWater = (x: number, z: number, radius: number, bottom: number): THREE.BufferGeometry => waterDisc(radius - 0.33, x, bottom + WELL_WATER, z, [0.05, 0.075, 0.08], 2);

/**
 * The bridge in the gulf (2027-01-02; docs/SLUMBER.md): where a house has planks, the stair has slabs of its own stone, as broad as the way, that have come a hand's breadth apart and stay where they were: one sees the
 * stars through the joints. All their tops lie at the height one walks on.
 */
function adriftSlabs(p: BoxPart, c: Rgb): THREE.BufferGeometry[] {
  const along = p.max.x - p.min.x > p.max.z - p.min.z;
  const [from, to, side0, side1] = along ? [p.min.x, p.max.x, p.min.z, p.max.z] : [p.min.z, p.max.z, p.min.x, p.max.x];
  const n = Math.max(3, Math.round((to - from) / 1.35)), step = (to - from) / n;
  return Array.from({ length: n }, (_, i) => {
    const own = (k: number): number => hash2(i, k, 733);
    const [gap0, gap1] = [i ? 0.03 + 0.05 * own(1) : 0, i < n - 1 ? 0.03 + 0.05 * own(2) : 0];
    const [a, b] = [from + i * step + gap0, from + (i + 1) * step - gap1];
    const [s0, s1] = [side0 + 0.16 * own(3), side1 - 0.16 * own(4)];
    const deep = p.max.y - p.min.y + 0.1 + 0.5 * own(5);
    const [w, d] = along ? [b - a, s1 - s0] : [s1 - s0, b - a];
    const [x, z] = along ? [(a + b) / 2, (s0 + s1) / 2] : [(s0 + s1) / 2, (a + b) / 2];
    return box(w, deep, d, x, p.max.y - deep / 2, z, scaleRgb(c, 0.84 + 0.2 * own(6)), 1);
  });
}

function partGeometry(p: Part, c: Rgb, kit: DungeonKit, at: Origin, ctx: Ctx, placed: LightSpot[], walls: readonly BoxPart[], form: PillarForm, room: RoomLayout, motif?: WallMotif, hang: Part = p): Built[] { // (hang: the same part as the torches see it, wallDetail)
  if (p.look === 'inlay') return [floorInlay(p, c, kit, at, room, ctx.lay)];
  if (p.shape === 'cyl') {
    if (p.look === 'none') return []; // the foot of the hill over it (world/hillParts.ts)
    if (p.look === 'rim') return [...well(p.x, p.z, p.radius, p.y1, c, p.y0).map((geo): Built => ({ kind: 'wall', geo })), { kind: 'pool', geo: wellWater(p.x, p.z, p.radius, p.y0) }];
    if (vaultNamed(room.def)?.form === 'cave') return []; // (a cavern's grew there: render/vaults/cave.ts)
    return pillarPieces(form, p, c).map((q) => ({ ...q, kind: q.kind === 'wall' ? (kit.wall === 'brick' ? 'wall' : 'block') : q.kind === 'trim' ? 'blockTrim' : q.kind })); // (round 108: each dungeon's, or its boss hall's, own form)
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
      if (room.def.gulf) return adriftSlabs(p, c).map((geo) => ({ kind: 'floor', geo: worldUv(geo, at) })); // (nothing holds it up, and it is the stair's own stone)
      return [{ kind: 'beam', geo: worldUv(box(w, h, d, x, y, z, WOOD, 1), at) }]; // laid on the stone: relief, drawn nearer than what it rests on
    case 'none':
      return [];
    case 'grate':
      return [{ kind: 'trim', geo: grateGeometry(p.min, p.max) }]; // round 127: a window's bars, the room beyond seen between them
    case 'ceiling':
      if (p.vaulted) return []; // (its raised roof is drawn: render/vaults/)
      return [{ kind: kit.roof === 'beams' ? 'wood' : 'wall', geo: worldUv(box(w, h, d, x, y, z, scaleRgb(c, 0.6), 2), at) }];
    case 'wall':
      if (p.finish === 'ruin') return [
        { kind: 'wall', geo: ruinWall(p.min, p.max, c, at) },
        ...wallDetail(p.min, { ...p.max, y: p.min.y + Math.min(h, 3.4) }, c, { ...kit, trim: 'none' }, at, ctx, placed, walls, undefined, hang as BoxPart),
      ];
      {
        // Recesses still fit inside a flush corridor wall. Only projecting trim goes.
        const niched = nichedWall(p.min, p.max, c, kit, ctx, motif);
        if (p.finish === 'flush') {
          motif = 'bare';
          kit = { ...kit, trim: 'none' };
        }
        return [{ kind: 'wall', geo: worldUv(niched?.geo ?? box(w, h, d, x, y, z, c, 1), at) }, ...wallDetail(p.min, p.max, c, kit, at, ctx, placed, walls, motif, hang as BoxPart, niched ?? undefined)];
      }
    default:
      return [{ kind: 'wall', geo: worldUv(box(w, h, d, x, y, z, c, 1), at) }];
  }
}

/** A room's water as the mist and the mirror know it (render/waterSheets.ts): the box of its geometry. A well's foot is too far down for either. */
function standing(geo: THREE.BufferGeometry): WaterSheet {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  return boxSheet({ x0: min.x, z0: min.z, x1: max.x, z1: max.z }, max.y, Math.min(max.x - min.x, max.z - min.z) > DUNGEON.well * 2 + 0.5);
}

/** Which groups of a dungeon stand in a flame's way (2026-12-27: the plain boxes of its walls and pillars did, and none of what was built on them): all but what is light, clear, water, or a sheet laid flat. What moves of itself (`~`) casts as it moves. */
const STOPS_LIGHT = (t: Group): boolean => !/^(glow|faint|glassware|pool|paper|libraryRunner)|\^$/.test(t);

/** Which of the crates, casks and coffins along the walls a piece is of (render/kitItems.ts `thing`; 2026-12-28, docs/IMPACT.md §5), if it is. */
function stockKey(g: THREE.BufferGeometry): string | undefined {
  const t = g.userData.thing as StockThing | undefined;
  return t && breakKey(`stock:${t.form}`, t.x, t.y, t.z);
}

/** Merges geometry by material into meshes, one a step; those that are standing water go on `waters`, with where they lie. */
function* meshes(groups: Map<Group, THREE.BufferGeometry[]>, waters: Map<THREE.Mesh, WaterSheet[]>): Generator<void, THREE.Mesh[]> {
  const out: THREE.Mesh[] = [];
  for (const [t, g] of groups) {
    if (!g.length) continue;
    if (/^(polishedWood|wood)/.test(t)) for (const geo of g) if (geo.userData.by !== 'sill' && geo.userData.by !== 'paint') trueUv(geo, SITE_SEED); // a beam's grain along it, cut from one board (a sill's are laid by doorSills.ts, and paint is on the floor's own)
    const mesh = new THREE.Mesh(g.some((x) => !x.index) ? mergeFlat(g) : mergeGeometries(g), material(t)); // the shell's pieces carry no index
    if (t.startsWith('glassware')) mesh.renderOrder = 2; // (what is clear over what is solid, as a set piece's: propMeshes.ts)
    if (t === 'pool+') waters.set(mesh, g.map(standing));
    if (t.endsWith('~')) mesh.frustumCulled = false; // (a moving mesh's points are not where its box says)
    if (STOPS_LIGHT(t)) mesh.layers.enable(LANTERN_CASTER);
    markThings(mesh, t, g, stockKey);
    out.push(mesh);
    yield;
  }
  return out;
}

/** A dungeon's geometry by texture (no materials: the tests read it too), its sconces' flames pushed on `lights`; sliced, yielding between parts. `lost`: the stains that lay on no wall (the tests read them). */
export function* dungeonPieces(d: Dungeon, lights: LightSpot[], lost?: Stain[]): Generator<void, Map<Group, THREE.BufferGeometry[]>> {
  const ground = getRegion(d.layout.region)?.biome.tint ?? STONE;
  const colour = tinted(d.layout, (kit: DungeonKit): Rgb => mixRgb(STONE, kit.tone ?? ground, kit.mix)); // (round 108: its own kit's stone in its own tint)
  const groups = new Map<Group, THREE.BufferGeometry[]>();
  const add = (t: Group, geo: THREE.BufferGeometry): void => void (groups.get(t)?.push(geo) ?? groups.set(t, [geo]));
  const at: Origin = siteOrigin(d.layout.origin); // on the texture's grid, so the bricks keep their places
  const skyward = (x: number, z: number): boolean => { const r = roomAt(d.layout, x, z); return !!r && kitOfRoom(d.layout, r).roof === 'open'; };
  const crypt = __DEMO__ ? undefined : cryptOf(d.layout); // (2026-12-22: Ghatanothoa's hall is drawn by its own hand, render/yaddithGho/)
  const whole = roofsShort(shiedFrom(drawn(d.parts)), skyward); // the walls' overlapping ends are cut back for rendering, no floor's edge lies in a wall's face, and no roof's in the hill's
  const seen = crypt ? aboutCrypt(crypt, whole) : whole;
  const ruins = ruinsOf(d.layout, d.parts);
  const kits = d.layout.rooms.map((r) => kitOfRoom(d.layout, r));
  const lays = d.layout.rooms.map((r, i) => inlayLay(d.parts.filter((q) => q.room === i), kits[i].floor, at, r)); // (2026-12-20: each room's inlays laid on its floor's joints)
  const hung = drawn(d.parts, (i, j) => kits[d.parts[i].room] !== kits[d.parts[j].room]); // what the torches hang along: their places as they were
  const motifs = d.layout.rooms.map((r, i): WallMotif => (nichedByTale(d.layout.def.id, r.def.id) && kits[i].trim === 'masonry' ? 'niches' : wallMotifOf(d.layout.def.id, i, kits[i].trim))); // (2026-11-27: each room its own; 2026-12-12: some niched by their tale, data/nicheThings.ts)
  const niched = (x: number, z: number): boolean => {
    const r = roomAt(d.layout, x, z);
    return !!r && motifs[r.index] === 'niches' && kits[r.index].trim === 'masonry';
  };
  const paleness = (r: RoomLayout): number => HALL_LOOKS[r.def.boss?.[0] ?? '']?.floor ?? 1; // (2026-12-27: a horror's hall whose floor is too pale for the light it is fought in: data/hallLooks.ts)
  const solids = d.parts.filter((q) => q.solid && q.look !== 'ceiling'); // what a torch must not hang inside
  const walls = d.parts.filter((q): q is BoxPart => q.shape === 'box' && q.solid && (q.look === 'wall' || q.look === 'ceiling'));
  const placed: LightSpot[] = []; // shared across wall sections, not the decorative fires in rooms
  const kindles = kindlesBy(d.decor); // (2026-11-27: no torch by a case of books of a room's set)
  const stains: Stain[] = []; // (2026-12-22: worked into the walls' own faces once every room has said its own)
  const stained = new Set<Group>(); // the groups the walls are in
  const reliefs: { list: THREE.BufferGeometry[]; geo: THREE.BufferGeometry; wall?: number }[] = []; // the walls' own relief, by wall, and the friezes on them
  const groupOf = (kind: Kind, kit: DungeonKit, geo: THREE.BufferGeometry): Group => (isMoving(geo) ? `${textureOf(kind, kit)}~` : isTread(geo) ? `${textureOf(kind, kit)}^` : textureOf(kind, kit)) as Group; // (what moves of itself, or is pressed by a foot, moss, is a mesh of its own: render/motion.ts, the world shader's TREAD block)
  for (let k = 0; k < seen.length; k++) {
    const { part, index } = seen[k];
    const room = d.layout.rooms[part.room];
    const kit = kitOfRoom(d.layout, room); // each room its own kit (round 13)
    const ctx: Ctx = { ...wallContext(d.layout, hung[index].part, solids, kindles), stains, stock: nicheStock(roomKitId(d.layout.def.id, { kit: room.def.kit, sunk: floorRange(room)[0] < d.layout.base - 1.5 })), niched, lay: lays[part.room] };
    const lying = part.look === 'floor' || part.look === 'step' || part.look === 'inlay';
    const shade = part.look === 'wall' ? colour(kit) : scaleRgb(roomShade(colour(kit), d.layout.def.id, part.room), lying ? paleness(room) : 1); // (2026-11-27: each room's floor, roof and pillars its own shade of its stone, and its walls their own dressing; a wall keeps the kit's: two rooms' walls meet flush at a corner, and two shades there flickered)
    for (const { kind, geo: made, light } of partGeometry(part, shade, kit, at, ctx, placed, walls, part.shape === 'cyl' ? pillarFormOf(d.layout, room) : 'round', room, motifs[part.room], hung[index].part)) {
      const geo = made && kind !== 'wall' && part.look === 'wall' ? endAtRuins(made, ruins) : made;
      if (geo) {
        geo.userData.part = index; // which of the dungeon's parts it is (the depth audit names its finds by it)
        const group = groupOf(kind, kit, geo);
        if (kind === 'wall' && part.look === 'wall') stained.add(group);
        add(group, geo);
        if (kind !== 'wall' && part.look === 'wall' && geo.userData.by !== 'torch') reliefs.push({ list: groups.get(group)!, geo, wall: k });
      }
      if (light) lights.push(light);
    }
    if (k % PER_STEP === PER_STEP - 1) yield;
  }
  const floorOf = (r: RoomLayout): Rgb => scaleRgb(roomShade(colour(kits[r.index]), d.layout.def.id, r.index), 0.9 * paleness(r));
  for (const o of d.layout.doors) { // (2026-12-22: where two rooms' floors meet, a sill: doorSills.ts)
    if (crypt && (o.a === crypt || o.b === crypt)) continue; // (its own, in the thickness of its wall: yaddithGho/doorway.ts)
    const [n, off] = [DIRS[o.side], 0.25];
    const tops = [-1, 1].map((s) => floorTop(d.parts, o.x + n.x * s * off, o.z + n.z * s * off, o.level) - o.level) as [number, number];
    for (const s of doorSill(o, [kits[o.a.index], o.b && kits[o.b.index]], [floorOf(o.a), o.b && floorOf(o.b)], tops, at)) {
      s.geo.userData.by = 'sill';
      add(s.group, s.geo);
    }
  }
  const hangings: Piece[] = [];
  const niches = [...groups.values()].flat().flatMap((g): Niche[] => g.userData.niches ?? []); // (2026-12-31: a house's windows keep clear of them: roomWindows.ts)
  for (const room of dressRooms(d.layout, colour, at, lights, d.decor, undefined, niches)) {
    for (const { kind, kit, geo: made, light, stains: own, hung: things } of room) {
      const geo = made && endAtRuins(made, ruins); // (2026-12-22: a carved band ran on through the air where the wall had fallen)
      if (geo) {
        const group = groupOf(kind === 'wall' ? 'block' : kind === 'trim' ? 'blockTrim' : kind as Kind, kit, geo);
        add(group, kind === 'wall' || kind === 'trim' ? trueUv(geo) : geo);
        if (geo.userData.by === 'roof') reliefs.push({ list: groups.get(group)!, geo });
      }
      if (things) hangings.push(...things);
      if (light) lights.push(light);
      if (own) stains.push(...own);
    }
    yield;
  }
  for (const [group, list] of groups) if (list.some((g) => g.userData.out)) { // (2026-12-23: the brackets of the torches that had no clear place: torchWay.ts)
    const left = list.filter((g) => !g.userData.out);
    list.length = 0;
    list.push(...left);
    if (!left.length) groups.delete(group);
  }
  const hangs = hungOn(hangings, seen.map(({ part }) => (part.shape === 'box' && part.look === 'wall' ? part : null))); // (2026-12-22: a pilaster stood through a portrait, a frieze's band before a window: reliefWay.ts)
  for (const { list, geo, wall } of reliefs) {
    const by = wall === undefined ? [...hangs] : hangs.has(wall) ? [[wall, hangs.get(wall)!] as const] : [];
    let now = geo;
    for (const [w, things] of by) now = giveWay(now, seen[w]!.part as BoxPart, things, wall === undefined);
    if (now !== geo) list[list.indexOf(geo)] = now;
  }
  lost?.push(...(yield* stainWalls([...stained].map((t) => groups.get(t)!), stains)));
  let laid = 0;
  for (const s of dungeonShell(d.layout, d.parts)) {
    const geo = /^(glow|faint|cloth|pool)/.test(s.texture) ? s.geo : trueUv(s.geo, s.texture === 'wood+' || s.texture === 'wood' ? SITE_SEED : undefined);
    if (!s.within) geo.userData.shell = true;
    add(s.texture, geo);
    if (++laid % PER_STEP === 0) yield;
  }
  const vaulted = d.layout.rooms.filter((r) => vaultOf(d.layout, r)); // 2026-12-25: the boss halls' raised roofs (render/vaults/), and what hung from their ceilings hung from them
  for (const r of vaulted) {
    const s = shapeOf(r, vaultOf(d.layout, r)!);
    const hung: THREE.BufferGeometry[] = [];
    for (const list of groups.values()) for (const geo of list) {
      if (/^(lore|own|soft|kit|top)$/.test((geo.userData.by as string | undefined) ?? '')) hung.push(geo);
      else if (geo.userData.shell) geo.userData.over ||= isOver(geo, r);
    }
    for (const c of hangAll(hung, r, s)) add('wood', tint(new THREE.BoxGeometry(0.05, c.to - c.from, 0.05).translate(c.x, (c.from + c.to) / 2, c.z), CORD));
    yield;
    for (const { group, geo } of yield* vaultPieces(d.layout, r, d.parts, kits[r.index]!, roomShade(colour(kits[r.index]!), d.layout.def.id, r.index))) add(group, geo);
    yield;
  }
  const [hill, region] = [hillOf(d.layout), getRegion(d.layout.region)];
  if (hill && region) for (const geo of yield* hillTiles(hill, region, surface)) add('hill', geo); // 2026-12-23: one hill over its mound rooms
  for (const l of lights) if (l.kind === 'lamp') l.walled = true;
  return groups;
}

/** Takes the geometries that answer `which` out of a dungeon's groups, as groups of their own. */
function takeOut(groups: Map<Group, THREE.BufferGeometry[]>, which: (g: THREE.BufferGeometry) => boolean): Map<Group, THREE.BufferGeometry[]> {
  const out = new Map<Group, THREE.BufferGeometry[]>();
  for (const [group, list] of groups) {
    const taken = list.filter(which);
    if (!taken.length) continue;
    out.set(group, taken);
    const left = list.filter((g) => !which(g));
    if (left.length) groups.set(group, left);
    else groups.delete(group);
  }
  return out;
}

/** Whether a piece of a dungeon's outside is over a room, or over its walls and shows a face within them. */
function isOver(geo: THREE.BufferGeometry, r: RoomLayout): boolean {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const half = r.half - DUNGEON.wall / 2 + 0.05;
  return max.y > floorRange(r)[1] + DUNGEON.height && min.x < r.x + half && max.x > r.x - half && min.z < r.z + half && max.z > r.z - half;
}

/** Builds a legacy dungeon; `done` receives its meshes and its sconces' flames as lights. */
export function* dungeonJob(d: Dungeon, done: (meshes: THREE.Mesh[], lights: LightSpot[]) => void): Generator<void, void> {
  const lights: LightSpot[] = [];
  const groups = yield* dungeonPieces(d, lights);
  const hill = groups.get('hill') ?? [];
  groups.delete('hill');
  const halls = new Map<number, THREE.Mesh[]>(); // the boss halls' raised roofs, by their rooms, each its own meshes: they are seen from within alone (render/vaults/vaultView.ts)
  const over: THREE.Mesh[] = []; // and what is over them outside
  const waters = new Map<THREE.Mesh, WaterSheet[]>();
  for (const r of d.layout.rooms) {
    const own = takeOut(groups, (g) => g.userData.vault === r.index);
    if (own.size) halls.set(r.index, yield* meshes(own, waters));
  }
  if (halls.size) over.push(...(yield* meshes(takeOut(groups, (g) => !!g.userData.over), waters)));
  const built = yield* meshes(groups, waters);
  const inHand = built.length;
  const region = getRegion(d.layout.region);
  if (region && hill.length) {
    const ground = groundMaterial(landFaceOf(region), 'rock', patchFaceOf(region)); // (the very ground of the land about it: render/groundFaces.ts)
    for (const geo of hill) built.push(new THREE.Mesh(geo, ground)); // (its tiles each a mesh of their own: hillMesh.ts)
    const { groups: works, hung, lights: lamps } = hillWorks(d.layout, hillOf(d.layout)!);
    yield;
    lights.push(...lamps);
    const shade = shadowMesh([...hill, ...[...works.values()].flat()]);
    if (shade) built.push(shade);
    for (const [mat, geos] of works) built.push(new THREE.Mesh(mergeGeometries(geos), propMaterial(mat, true))); // its way in and its crown
    for (const { mat, geo } of hung) {
      const mesh = new THREE.Mesh(geo, propMaterial(mat, false, true));
      if (mat === 'glassware') mesh.renderOrder = 2; // (as a set piece's: propMeshes.ts)
      built.push(mesh);
    }
    yield;
    built.push(...(yield* hillGrowth(d, region.id))); // 2027-01-01: where its realm is planted
    const cover = yield* hillCover(d, region);
    yield* propJob(d.outside, region, (m, l) => void (built.push(...m), lights.push(...l)), cover); // and what grows and lies on it
  }
  if (halls.size) {
    over.push(...built.slice(inHand)); // the hill, its works and all that grows on it
    built.push(...[...halls.values()].flat(), ...over.filter((m) => !built.includes(m)));
  }
  const crypt = __DEMO__ ? undefined : cryptOf(d.layout);
  const decor = crypt ? d.decor.filter((p) => !isCrypts(crypt, p)) : d.decor;
  if (decor.length && region) yield* propJob(decor, region, (m, l) => void (built.push(...m), lights.push(...l))); // the boss room's heart and braziers (round 13)
  if (!__DEMO__ && crypt) built.push(...(yield* cryptMeshes(crypt, d.parts, d.decor)));
  for (const l of lights) if (l.kind === 'lamp') l.walled = true; // (its set's lamps too)
  markStairLights(d.layout, lights); // (round 105, after the decorative lights too: the Stairs of Slumber's braziers in its cavern and at its gate are dimmed, and gutter as the mind fails)
  // Told of only now, with no step left to be cut short at (2026-12-25: its chunks gone before it stood, they were never let go of).
  for (const [mesh, sheets] of waters) laySheets(mesh, sheets);
  if (halls.size) roofed(d.layout, halls, over);
  done(built, lights);
}

/** Builds an arena's ring of standing stones (and its well) and its dressing; `done` receives the meshes and the braziers' lights. */
export function* arenaJob(a: ArenaPlace, done: (meshes: THREE.Mesh[], lights: LightSpot[]) => void): Generator<void, void> {
  const c = mixRgb(STONE, getRegion(a.region)?.biome.tint ?? STONE, 0.5);
  const parts = a.stones.map((s, k) => {
    const lean = ((k * 37) % 11) / 11 - 0.5;
    return tint(trueUv(tileUv(new THREE.CylinderGeometry(s.radius * 0.7, s.radius, s.height, 6, Math.ceil(s.height)).translate(0, s.height / 2 - 0.2, 0), 4, s.height)), scaleRgb(c, 0.75 + 0.1 * lean))
      .rotateZ(lean * 0.12)
      .translate(s.x, a.y, s.z);
  });
  yield;
  if (a.well) parts.push(...well(a.x, a.z, DUNGEON.well + 0.35, a.y + 0.9, c));
  const out: THREE.Mesh[] = parts.length ? [casting(new THREE.Mesh(mergeGeometries(parts), material('stone')))] : [];
  const lights: LightSpot[] = [];
  const region = getRegion(a.region);
  if (a.decor.length && region) yield* propJob(a.decor, region, (m, l) => void (out.push(...m), lights.push(...l))); // its style's ring, heart and braziers (round 13)
  done(out, lights);
}
