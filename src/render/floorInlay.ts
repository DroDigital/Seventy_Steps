/**
 * A floor's inlay drawn (playtest round 32; world/roomStyle.ts says where each lies): a flat piece laid
 * over the slabs, drawn nearer than them as a trim is on a wall (the `+` groups of siteMeshes.ts): the
 * floor's own slabs paler or darker (2026-11-27: the wall's had been), a carpet (its kit's own colour, round 30's choices, or its boss's hall's: data/hallLooks.ts `cloth`), or a gilt
 * border. Its top only (it is four centimetres deep), cut into metre cells so that the lamps' light
 * crosses it as it does the floor. Render only.
 */

import * as THREE from 'three';
import { HALL_LOOKS } from '../data/hallLooks';
import { KITS, type DungeonKit } from '../data/kits';
import type { RoomLayout } from '../world/dungeonKit';
import type { BoxPart, Part } from '../world/dungeonParts';
import { DIRS } from '../world/worldMap';
import { tint, worldUv } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import { SITE_SEED } from './siteMaterials';
import { FLAG } from './textureBuilt';
import { startOf } from './builtPaint';
import { TEXTURE_SIZE, texelsOf, UV_PER_TEXTURE, type TextureKind } from './textures';

export type FloorArt = 'libraryCrest' | 'libraryRunner';
export type InlayKind = 'inlay' | 'cloth' | 'iron' | FloorArt;

const RUG: Rgb = [0.5, 0.13, 0.15];
const GILT: Rgb = [0.72, 0.56, 0.24];
/** Old buff paint on a floor's boards, by the boards' own colour: their grain and their seams run on through it (2026-12-28). */
const PAINT: Rgb = [1.26, 1.36, 1.22]; // (a grey buff: with the boards' own red left in it, a farmhouse's grade made it salmon)
const CARPET: Partial<Record<string, Rgb>> = {
  library: [0.5, 0.17, 0.16], church: [0.34, 0.2, 0.44], marble: [0.2, 0.27, 0.5], townhouse: [0.3, 0.42, 0.32], timber: [0.5, 0.36, 0.2], dream: [0.95, 0.78, 0.4],
};

/**
 * A stone inlay's shade of the floor's own (the floor is drawn at 0.9 of the kit's stone). 2026-11-27: it was the wall's texture
 * at half the stone's colour, a smooth dark slab across the flagstones (the Elder Thing City's plaza); now it is the floor's own
 * slabs on the floor's own grid, a shade darker or paler, so it reads as stone laid in the floor.
 */
const STONE_TONE = { dark: 0.62, pale: 1.12 } as const;

/**
 * 2026-12-20 (asked: the crypt's floor lines were "ghosting/doubled"): a stone inlay is the floor's own flags a shade darker or paler, but
 * its outline was the room plan's and the flags' joints the texture's, so an edge would run a hand's breadth from a joint along it, two
 * lines where the eye wants one. So a room's inlays are laid on the flags before they are built (`inlayLay`):
 *  - an edge within `SNAP` of a joint is laid on it, at each joint only the edge nearest it (two as near: neither);
 *  - a strip narrower than `FILLET` (a frame's pale line) is centred on the joint nearest its middle, a band about the joint;
 *  - an edge far from every joint stays where the plan put it.
 * 2026-12-21, after review: laid so edge by edge about the room's centre where the flags fell, a frame's four strips of 0.6 m came out at
 * 1.0, 0.4, 1.0 and 0.47, and a quincunx's gilt spokes 0.2 m into the ring they end on. So first the room's whole composition, its discs
 * with it, is moved (by at most half a flag) to centre on a joint, or on a flag's middle, the same on both axes: the flags are mirrored
 * about that point, so the composition is laid as it was drawn, mirrored strips alike and every square concentric. Of the two, the one
 * that leaves fewer edges a hand's breadth from a joint (`jointFit`), then fewer pieces drawn alike laid unalike (`unalike`), then moves
 * less, is taken. Nothing is laid into a disc it did not
 * touch, and every edge keeps its order along the axis, so no two inlays come to overlap (tests/inlays.test.ts); an edge that would is
 * left where the composition's move put it. The Library's art is never moved.
 */
export const SNAP = 0.4; // metres: the most an edge moves onto a joint (a flag is one, so an edge left where the plan put it is near the middle of one)
export const NEAR = 0.25; // metres: an edge nearer a joint than this, and not on it, reads as a second line beside it
export const FILLET = 0.3; // metres

/** Where the floor's joints lie along one axis in the world: metres from `origin` (the site's UV origin), each 4 m of texture alike. */
export interface JointLines { origin: number; metres: number; at: readonly number[] } // metres: one texel; at: the joints, in texels (0..128)

/** The floors laid square, a joint of theirs running the whole tile each way, and how many texels apart: a metre, or two where the flags are great ones (render/textureBuilt.ts, texturePlaces.ts). */
const SQUARE: Partial<Record<TextureKind, number>> = { slab: FLAG, octa: 2 * FLAG, rosette: 2 * FLAG };

/** The joints of `texture` as a site draws it, along x (world x) and z (world z) from `at`; none where its flags are not laid square. */
export function floorJoints(texture: TextureKind, at: { x: number; z: number }): { x: JointLines; z: JointLines } {
  const metres = (2 * UV_PER_TEXTURE) / TEXTURE_SIZE; // (worldUv: a UV unit to 2 m)
  const n = texelsOf(texture);
  const pitch = SQUARE[texture] ?? 0;
  const lines = (start: number): number[] => (pitch ? Array.from({ length: n / pitch }, (_, k) => ((((k * pitch - start) % n) + n) % n) * (TEXTURE_SIZE / n)).sort((a, b) => a - b) : []);
  const [sx, sy] = startOf(SITE_SEED);
  return { x: { origin: at.x, metres, at: lines(sx) }, z: { origin: at.z, metres, at: lines(sy) } };
}

/** The joint nearest `c`, in the world, or null where none runs along this axis. */
export function nearestJoint(c: number, lines: JointLines): number | null {
  if (!lines.at.length) return null;
  const t = (c - lines.origin) / lines.metres;
  const base = Math.floor(t / TEXTURE_SIZE) * TEXTURE_SIZE;
  let best = Infinity;
  for (const repeat of [-TEXTURE_SIZE, 0, TEXTURE_SIZE]) for (const j of lines.at) if (Math.abs(base + repeat + j - t) < Math.abs(best - t)) best = base + repeat + j;
  return lines.origin + best * lines.metres;
}

/** The middle of a flag (between two joints) nearest `c`, or null where no joint runs along this axis. */
export function nearestMiddle(c: number, lines: JointLines): number | null {
  if (!lines.at.length) return null;
  const t = (c - lines.origin) / lines.metres;
  const base = Math.floor(t / TEXTURE_SIZE) * TEXTURE_SIZE;
  const all = [-TEXTURE_SIZE, 0, TEXTURE_SIZE, 2 * TEXTURE_SIZE].flatMap((repeat) => lines.at.map((j) => base + repeat + j));
  let best = Infinity;
  for (let k = 1; k < all.length; k++) if (Math.abs((all[k - 1] + all[k]) / 2 - t) < Math.abs(best - t)) best = (all[k - 1] + all[k]) / 2;
  return lines.origin + best * lines.metres;
}

type Span = readonly [number, number];
const ON = 1e-6; // metres: an edge this near a joint is on it
const key = (c: number): number => Math.round(c * 1e5);

/**
 * How spans lie on one axis's joints: `near`, edges within NEAR of a joint and off it, but where an edge lies on that joint or a band
 * about it has this edge (a fillet holding it, or a strip centred on it: one band, read about its joint); `on`, edges on a joint.
 */
export function jointFit(spans: readonly Span[], lines: JointLines): { near: number; on: number } {
  const ends = [...new Set(spans.flat())];
  const taken = new Set<number>();
  for (const e of ends) {
    const j = nearestJoint(e, lines);
    if (j !== null && Math.abs(e - j) < ON) taken.add(key(j));
  }
  const band = (lo: number, hi: number, j: number): boolean => j > lo - ON && j < hi + ON && (hi - lo < FILLET || Math.abs((lo + hi) / 2 - j) < ON);
  let [near, on] = [0, 0];
  for (const e of ends) {
    const j = nearestJoint(e, lines);
    if (j === null) continue;
    const gap = Math.abs(e - j);
    if (gap < ON) on++;
    else if (gap < NEAR && !taken.has(key(j)) && !spans.some(([lo, hi]) => (lo === e || hi === e) && band(lo, hi, j))) near++;
  }
  return { near, on };
}

/** Where a room's inlays are laid, along world x and z: each straight edge, and the move of its discs (`dx`, `dz`). */
export interface Lay { x: (c: number) => number; z: (c: number) => number; dx: number; dz: number }
export const UNLAID: Lay = { x: (c) => c, z: (c) => c, dx: 0, dz: 0 };

const isArt = (tone: string | undefined): tone is FloorArt => tone === 'libraryCrest' || tone === 'libraryRunner';

interface Rect { x0: number; x1: number; z0: number; z1: number }
type Fixed = { ring: { x: number; z: number; outer: number; inner: number } } | { box: Rect };

/** Whether a rectangle covers some of a fixed inlay (more than its rim). */
function covers(r: Rect, f: Fixed): boolean {
  if ('box' in f) return Math.min(r.x1, f.box.x1) - Math.max(r.x0, f.box.x0) > ON && Math.min(r.z1, f.box.z1) - Math.max(r.z0, f.box.z0) > ON;
  const { x, z, outer, inner } = f.ring;
  const nearest = Math.hypot(Math.min(Math.max(x, r.x0), r.x1) - x, Math.min(Math.max(z, r.z0), r.z1) - z);
  const farthest = Math.hypot(Math.max(Math.abs(r.x0 - x), Math.abs(r.x1 - x)), Math.max(Math.abs(r.z0 - z), Math.abs(r.z1 - z)));
  return nearest < outer - ON && farthest > inner + ON;
}

/**
 * The lay of a room's inlays on its floor of `texture` (UVs from `at`), the room's composition drawn about `centre`: every box inlay's
 * edges, the carpets' with the stone's (a carpet may end on a stone frame's edge, and must keep to it), and its discs' move.
 */
export function inlayLay(parts: readonly Part[], texture: TextureKind, at: { x: number; z: number }, centre: { x: number; z: number }): Lay {
  const boxes = parts.flatMap((p) => (p.look === 'inlay' && p.shape === 'box' && !isArt(p.tone) ? [p] : []));
  if (!boxes.some((p) => p.tone !== 'rug' && p.tone !== 'gilt')) return UNLAID;
  const joints = floorJoints(texture, at);
  const art = parts.some((p) => p.look === 'inlay' && isArt(p.tone)); // (the Library's art keeps its place, and so its room's composition)
  const ways = (['joint', 'middle'] as const).map((to) => {
    const move = (c: number, lines: JointLines): number => (art ? 0 : ((to === 'joint' ? nearestJoint(c, lines) : nearestMiddle(c, lines)) ?? c) - c);
    return layWith(parts, boxes, joints, move(centre.x, joints.x), move(centre.z, joints.z));
  });
  const fit = (lay: Lay): number[] => {
    const f = (['x', 'z'] as const).map((a) => jointFit(boxes.map((p) => [lay[a](p.min[a]), lay[a](p.max[a])] as const), joints[a]));
    return [f[0].near + f[1].near, unalike(boxes, lay), Math.abs(lay.dx) + Math.abs(lay.dz)];
  };
  const [a, b] = ways.map(fit);
  const k = a.findIndex((v, i) => Math.abs(v - b[i]) > ON);
  return k < 0 || a[k] < b[k] ? ways[0] : ways[1];
}

/** How many pairs of pieces of one tone, drawn as wide (along either axis), are laid unalike: two frames of one design, a frame's strips. */
export function unalike(boxes: readonly BoxPart[], lay: Lay): number {
  const widths = boxes.map((p) => (['x', 'z'] as const).map((a) => [p.max[a] - p.min[a], lay[a](p.max[a]) - lay[a](p.min[a])] as const));
  let n = 0;
  for (let i = 0; i < boxes.length; i++) {
    for (let k = i; k < boxes.length; k++) {
      if (boxes[i].tone !== boxes[k].tone) continue;
      for (const [a, [drawn, laid]] of widths[i].entries()) for (const [b, [drawn2, laid2]] of widths[k].entries()) if ((i !== k || a < b) && Math.abs(drawn - drawn2) < ON && Math.abs(laid - laid2) > ON) n++;
    }
  }
  return n;
}

/** The room's composition moved by `dx`, `dz`, then its edges laid on the joints near them. */
function layWith(parts: readonly Part[], boxes: readonly BoxPart[], joints: { x: JointLines; z: JointLines }, dx: number, dz: number): Lay {
  const fixed: Fixed[] = parts.flatMap((p): Fixed[] => {
    if (p.look !== 'inlay') return [];
    if (p.shape === 'cyl') return [{ ring: { x: p.x + dx, z: p.z + dz, outer: p.radius, inner: p.inner ?? 0 } }];
    return isArt(p.tone) ? [{ box: { x0: p.min.x, x1: p.max.x, z0: p.min.z, z1: p.max.z } }] : [];
  });
  const moved: Rect[] = boxes.map((p) => ({ x0: p.min.x + dx, x1: p.max.x + dx, z0: p.min.z + dz, z1: p.max.z + dz }));
  const touched = moved.map((r) => fixed.map((f) => covers(r, f))); // (a piece drawn over one may stay so; none is)
  type Axis = 'x' | 'z';
  const shift = { x: dx, z: dz };
  const laid: Record<Axis, Map<number, number>> = { x: new Map(), z: new Map() };
  const put = (a: Axis, c: number): number => laid[a].get(c) ?? c + shift[a];
  const span = (p: BoxPart, a: Axis): Span => [p.min[a], p.max[a]];
  const centred: Record<Axis, Map<number, number>> = { x: new Map(), z: new Map() }; // a fillet's edge, and the other edge it was centred with

  for (const a of ['x', 'z'] as const) {
    const lines = joints[a];
    if (!lines.at.length) continue;
    const s = shift[a];
    const held = new Set<number>(); // the joints a fillet is centred on: no edge is laid on them
    for (const p of boxes) {
      const [lo, hi] = span(p, a);
      if (hi - lo >= FILLET) continue;
      const j = nearestJoint((lo + hi) / 2 + s, lines);
      if (j === null || Math.abs(j - (lo + hi) / 2 - s) >= SNAP - ON) continue; // (ON: a strip as far as SNAP from its joint stays, on either axis alike)
      const [l, h] = [j - (hi - lo) / 2, j + (hi - lo) / 2];
      if ((laid[a].has(lo) && laid[a].get(lo) !== l) || (laid[a].has(hi) && laid[a].get(hi) !== h)) continue; // (two strips that would lay one edge in two places)
      laid[a].set(lo, l).set(hi, h);
      centred[a].set(lo, hi).set(hi, lo);
      held.add(key(j));
    }
    const nearest = new Map<number, { j: number; c: number; gap: number; tie: boolean }>(); // a joint, and the edge nearest it within SNAP
    for (const c of new Set(boxes.flatMap((p) => span(p, a)))) {
      if (laid[a].has(c)) continue;
      const j = nearestJoint(c + s, lines);
      if (j === null || Math.abs(j - c - s) >= SNAP - ON || held.has(key(j))) continue;
      const gap = Math.abs(j - c - s);
      const was = nearest.get(key(j));
      if (!was || gap < was.gap - ON) nearest.set(key(j), { j, c, gap, tie: false });
      else if (gap < was.gap + ON) was.tie = true; // (two as near, a strip or a gap astride the joint: neither moves, so a mirrored pair stays one)
    }
    for (const { j, c, tie } of nearest.values()) if (!tie) laid[a].set(c, j);
  }

  // an edge that breaks its axis's order, or lays a piece into a disc, goes back to where the composition's move put it (a fillet's both)
  const unlay = (a: Axis, c: number): boolean => {
    if (!laid[a].has(c)) return false;
    laid[a].delete(c);
    const other = centred[a].get(c);
    if (other !== undefined) laid[a].delete(other);
    return true;
  };
  for (let changed = true; changed; ) {
    changed = false;
    for (const a of ['x', 'z'] as const) {
      const edges = [...new Set(boxes.flatMap((p) => span(p, a)))].sort((p, q) => p - q);
      for (let k = 1; k < edges.length; k++) {
        if (put(a, edges[k]) > put(a, edges[k - 1])) continue;
        changed = unlay(a, edges[k]) || changed;
        changed = unlay(a, edges[k - 1]) || changed;
      }
    }
    for (const [i, p] of boxes.entries()) {
      const r: Rect = { x0: put('x', p.min.x), x1: put('x', p.max.x), z0: put('z', p.min.z), z1: put('z', p.max.z) };
      if (!fixed.some((f, k) => !touched[i][k] && covers(r, f))) continue;
      for (const c of [p.min.x, p.max.x]) changed = unlay('x', c) || changed;
      for (const c of [p.min.z, p.max.z]) changed = unlay('z', c) || changed;
    }
  }
  return { x: (c) => put('x', c), z: (c) => put('z', c), dx, dz };
}

/** Turns the herringbone onto the diagonal while keeping the walls of each floor slab square. */
export function parquetUv(g: THREE.BufferGeometry): void {
  const [uv, normal] = [g.getAttribute('uv'), g.getAttribute('normal')];
  for (let i = 0; i < uv.count; i++) {
    if (normal.getY(i) === 0) continue;
    const [u, v] = [uv.getX(i), uv.getY(i)];
    uv.setXY(i, (u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2);
  }
}

/** Fit a whole motif to its piece, facing the doorway even in east- or west-facing rooms. */
function artworkUv(g: THREE.BufferGeometry, r: RoomLayout, x: number, z: number, width: number, depth: number): void {
  const axis = DIRS[r.axis];
  const [uv, pos] = [g.getAttribute('uv'), g.getAttribute('position')];
  for (let i = 0; i < uv.count; i++) {
    const [dx, dz] = [pos.getX(i) - x, pos.getZ(i) - z];
    const [u, v] = [dx * axis.z - dz * axis.x, dx * axis.x + dz * axis.z];
    uv.setXY(i, (0.5 + u / width) * UV_PER_TEXTURE, (0.5 + v / depth) * UV_PER_TEXTURE);
  }
}

/** How far a rug or a gilt band lies over the stone inlays it crosses: level with them, the two fought (2026-12-22). */
const CLOTH_OVER = 0.005;

/** The inlay `p` in the colours of its kit, or in the Library's own patterned materials. */
export function floorInlay(p: Part, c: Rgb, kit: DungeonKit, at: { x: number; z: number }, room: RoomLayout, lay: Lay = UNLAID): { kind: InlayKind; geo: THREE.BufferGeometry } {
  const tone = p.tone ?? 'dark';
  const art = isArt(tone);
  const laid = isArt(tone) ? UNLAID : lay; // (2026-12-20: its edges on the floor's joints, inlayLay)
  const [x0, x1] = p.shape === 'cyl' ? [0, 0] : [laid.x(p.min.x), laid.x(p.max.x)];
  const [z0, z1] = p.shape === 'cyl' ? [0, 0] : [laid.z(p.min.z), laid.z(p.max.z)];
  const [x, z] = p.shape === 'cyl' ? [p.x + laid.dx, p.z + laid.dz] : [(x0 + x1) / 2, (z0 + z1) / 2]; // (a disc moves with its room's composition)
  const [w, d] = p.shape === 'cyl' ? [2 * p.radius, 2 * p.radius] : [x1 - x0, z1 - z0];
  const inner = p.shape === 'cyl' ? p.inner ?? (art ? 0 : 0.05) : 0;
  const top = (p.shape === 'cyl' ? p.y1 : p.max.y) + (tone === 'rug' || tone === 'gilt' ? CLOTH_OVER : 0);
  const flat = (p.shape === 'cyl'
    ? new THREE.RingGeometry(inner, p.radius, Math.max(16, Math.round(p.radius * (art ? 12 : 6))), Math.max(1, Math.ceil(p.radius - inner))).translate(x, -z, top)
    : new THREE.PlaneGeometry(w, d, Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(d))).translate(x, -z, top)).rotateX(-Math.PI / 2);
  if (art) {
    const alongX = DIRS[room.axis].x !== 0;
    artworkUv(flat, room, x, z, alongX ? d : w, alongX ? w : d);
    return { kind: tone, geo: tint(flat, [1, 1, 1]) };
  }
  const carpet = HALL_LOOKS[room.def.boss?.[0] ?? '']?.cloth ?? CARPET[Object.entries(KITS).find(([, k]) => k === kit)?.[0] ?? ''] ?? RUG;
  const colour: Rgb = tone === 'rug' ? carpet : tone === 'gilt' ? GILT : tone === 'paint' ? [c[0] * PAINT[0], c[1] * PAINT[1], c[2] * PAINT[2]] : scaleRgb(c, tone === 'pale' ? STONE_TONE.pale : STONE_TONE.dark);
  if (tone === 'paint') flat.userData.by = 'paint';
  return { kind: tone === 'rug' ? 'cloth' : tone === 'gilt' ? 'iron' : 'inlay', geo: tint(worldUv(flat, at), colour) }; // (2026-12-28: gilt is metal, and gleams; it was of the carpets' wool)
}
