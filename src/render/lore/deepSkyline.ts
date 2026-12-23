/**
 * What stands on and beyond the walls of the Deep package's open-roofed dungeons (2026-12-12): Tsath, the way from Ulthar to Kadath,
 * risen R'lyeh, the Mi-Go's cities and the Ultimate Void have no roofs (data/kits.ts), so each room is seen against the sky and the
 * city about it is the room's picture. A room's builder names a form and this stands it along the tops of the room's own walls
 * (`crown`) and, larger, on the ground beyond them wherever no other room of the dungeon lies (`beyond`):
 *
 *  - `spire`: Tsath's, "The Mound"'s city of spires, slender and banded, capped with the gold that was K'n-yan's common metal;
 *  - `fang`: a cavern's teeth, for Yoth and N'kai below;
 *  - `gable`: Ulthar's "old peaked roofs and overhanging upper stories and numberless chimney-pots";
 *  - `basalt`: Dylath-Leen's "thin angular towers" of basalt, and the onyx of Kadath and Leng;
 *  - `round`: the Gugs' "cyclopean round towers";
 *  - `monolith`: R'lyeh's "great stone blocks", green, leaning as no plumb line allows, their tops dripping;
 *  - `terrace`: Yuggoth's "great tiers of terraced towers built of black stone", without a window;
 *  - `shard`: the Void's, a slab of nothing standing on edge.
 *
 * Nothing here is reached by a body: it stands on a wall's top, as high as the ruin still is there (2.8 m at the least: ruinTops.ts `wallFoot`), or outside
 * the walls. Every form is closed solids, set into the wall's top (never laid on it), so no face lies in another's plane. Render only: geometry.
 */

import { DUNGEON } from '../../data/tuning';
import type { RoomCtx } from '../roomOwn';
import { TOP, wallFoot } from '../ruinTops';
import { onTop } from '../ruinWay';
import { scaleRgb, type Rgb } from '../palette';
import { ball, cube, cyl, lathe, limb, rnd, stand, type Frame, type G } from './deepKit';

export type SkyForm = 'spire' | 'fang' | 'gable' | 'basalt' | 'round' | 'monolith' | 'terrace' | 'shard';
export interface Sky {
  form: SkyForm;
  stone: Rgb; // the vertex colour over the kit's own wall texture
  cap?: Rgb; // a cap, band or roof of another colour (gold, slate, slime)
  lamp?: Rgb; // a light that glows on some of them
  tall: readonly [number, number]; // metres over the wall's top (crown) or the floor (beyond)
  every?: number; // metres between them along a wall (6)
  walls?: string; // which of the room's walls: any of l r f n (left, right, far, near); all when absent
  lamps?: number; // the share that bear a lamp (0.3)
  wide?: number; // times as broad
}

interface Built { wall: G[]; glow: G[] }

/** A breadth never the wall's own thickness: what stands on it would have its faces in the wall's planes. */
const offWall = (t: number): number => (Math.abs(t - DUNGEON.wall) < 0.05 ? DUNGEON.wall + 0.06 : t);

/** A crystal that shines: a six-sided spar `len` long and `r` thick with a point on it, leaning out `tip[0]` from the upright and turned by `tip[1]`, its foot at `at`; each of its faces as bright as it is turned, deeper toward its root. */
function spar(r: number, len: number, c: Rgb, tip: readonly [number, number], at: readonly [number, number, number]): G[] {
  const g = lathe([[r * 0.7, 0], [r, len * 0.25], [r * 0.86, len * 0.74], [0.004, len]], 0, 0, 0, c, 6).toNonIndexed();
  g.computeVertexNormals();
  const [p, n, q] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('color')];
  for (let i = 0; i < p.count; i++) {
    const k = (0.66 + 0.4 * n.getX(i) + 0.22 * n.getY(i)) * (0.5 + 0.6 * Math.min(1, Math.max(0, p.getY(i) / len)));
    q.setXYZ(i, c[0] * k, c[1] * k * k, c[2] * k * k);
  }
  return [g.rotateX(tip[0]).rotateY(tip[1]).translate(at[0], at[1], at[2])];
}

/** One of a form, its foot at the origin, `h` high, `w` its breadth. */
export function skyForm(s: Sky, h: number, w: number, seed: number): Built {
  const c = scaleRgb(s.stone, 0.85 + rnd(seed, 1) * 0.3);
  const cap = s.cap ?? scaleRgb(c, 1.3);
  const wall: G[] = [];
  const glow: G[] = [];
  const lit = s.lamp && rnd(seed, 2) < (s.lamps ?? 0.3);
  switch (s.form) {
    case 'spire': {
      const r = w * 0.5;
      wall.push(lathe([[r, 0], [r * 0.86, h * 0.22], [r * 1.02, h * 0.24], [r * 0.6, h * 0.55], [r * 0.72, h * 0.57], [r * 0.2, h * 0.9]], 0, 0, 0, c, 8));
      wall.push(lathe([[r * 0.3, 0], [r * 0.42, h * 0.03], [r * 0.05, h * 0.12]], 0, h * 0.88, 0, cap, 8), ball(r * 0.16, 0, h * 1.005, 0, cap, 0)); // its cap of gold, and the ball on it
      wall.push(cyl(r * 1.2, r * 1.2, h * 0.014, 0, h * 0.2, 0, cap, 8)); // a band of it, well proud of the shaft
      if (lit) for (let k = 0; k < 8; k++) { // its windows lit: a slit in each of the shaft's sides, winding up it as they will (2026-12-23: a ball of light hung on either side)
        const up = 0.28 + 0.24 * rnd(seed, 30 + k);
        const [half, lean] = [r * (1.02 - (0.42 * (up - 0.24)) / 0.31) * Math.cos(Math.PI / 8), Math.atan2(0.42 * r, 0.31 * h)];
        const tall = Math.min(1.1, h * (0.045 + 0.03 * rnd(seed, 40 + k)));
        glow.push(cube(Math.min(0.24, half * 0.3), tall, 0.14, 0, 0, 0, scaleRgb(s.lamp!, 0.6 + 0.45 * rnd(seed, 50 + k))).rotateX(-lean).translate(0, h * up, half).rotateY((k + 0.5) * (Math.PI / 4)));
      }
      break;
    }
    case 'fang': {
      const lean: [number, number, number] = [(rnd(seed, 3) - 0.5) * h * 0.3, h, (rnd(seed, 4) - 0.5) * h * 0.3];
      wall.push(limb([0, -0.5, 0], lean, w * 0.6, 0.05, c, 6));
      if (rnd(seed, 5) > 0.5) wall.push(limb([w * 0.5, -0.5, w * 0.3], [w * 0.5 + lean[0] * 0.4, h * 0.45, w * 0.3 + lean[2] * 0.4], w * 0.34, 0.04, scaleRgb(c, 0.85), 5));
      if (lit) for (let k = 0; k < 4; k++) glow.push(...spar(0.075 + 0.05 * rnd(seed, 30 + k), 0.45 + 0.5 * rnd(seed, 40 + k), s.lamp!, [0.5 + 0.35 * rnd(seed, 50 + k), (k - 1.5) * 0.5 + 0.3 * rnd(seed, 60 + k)], [lean[0] * 0.5, h * 0.5 + (k % 2) * 0.12, lean[2] * 0.5 + w * 0.2])); // crystals of the red light, sprung from its flank (2026-12-23: one lump)
      break;
    }
    case 'gable': { // a house front: an upper storey jettied out, a steep roof, a chimney and its pots
      const [bw, bh] = [w * 1.6, h * 0.45];
      const beam = bh * 0.52; // the upper storey hangs out over the lower on it: each ends in it, so none of its faces lies behind the beam's
      wall.push(cube(bw * 0.92, beam - 0.075, w * 0.92, 0, (beam - 0.075) / 2, 0, c), cube(bw, bh - beam - 0.075, w, 0, (bh + beam + 0.075) / 2, 0, c), cube(bw * 1.08, 0.16, w * 1.1, 0, beam, 0, scaleRgb(c, 0.7)));
      const roof = h - bh;
      for (let k = 0; k < 6; k++) { // the roof, stepped in to its ridge
        const t = k / 6;
        wall.push(cube(bw * 1.12 * (1 - t), roof / 6, w * 1.16, 0, bh + roof * (t + 1 / 12), 0, cap)); // (stacked exactly: no two steps' ends overlap in one plane)
      }
      const cx = (rnd(seed, 6) > 0.5 ? 1 : -1) * bw * 0.3;
      wall.push(cube(0.42, roof * 0.9, 0.42, cx, bh + roof * 0.45, 0, scaleRgb(c, 0.8)), cyl(0.1, 0.08, 0.3, cx - 0.1, bh + roof * 0.9, 0, [0.5, 0.3, 0.22], 6), cyl(0.1, 0.08, 0.36, cx + 0.1, bh + roof * 0.9, 0, [0.5, 0.3, 0.22], 6));
      if (lit) glow.push(cube(0.42, 0.56, w + 0.08, bw * 0.2, bh * 0.72, 0, s.lamp!)); // a casement with a candle behind it, seen from either side
      break;
    }
    case 'basalt': { // a thin angular tower: a tall prism, a notched head
      const t = offWall(w * (0.8 + rnd(seed, 7) * 0.4));
      const [under, over] = [h * 0.84 + 0.005, h * 0.88 - 0.005]; // where the shaft goes into the ring about it, and comes out of it
      wall.push(cube(t, under, t, 0, under / 2, 0, c), cube(t, h - over, t, 0, (h + over) / 2, 0, c), cube(t * 1.2, h * 0.04, t * 1.2, 0, h * 0.86, 0, cap), cube(t * 0.62, h * 0.12, t * 0.62, 0, h * 1.05, 0, c));
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) wall.push(cube(t * 0.24, h * 0.07, t * 0.24, sx * t * 0.44, h * 1.035, sz * t * 0.44, cap)); // (standing on its head, not sunk into its faces)
      if (lit) glow.push(cube(t * 0.2, h * 0.035, t + 0.08, 0, h * 0.78, 0, s.lamp!));
      break;
    }
    case 'round': {
      const r = w * 0.6;
      wall.push(cyl(r, r * 0.9, h, 0, 0, 0, c, 10), cyl(r * 1.08, r * 1.08, h * 0.05, 0, h * 0.93, 0, cap, 10), cyl(r * 0.5, r * 0.3, h * 0.08, 0, h, 0, scaleRgb(c, 0.8), 8));
      if (lit) glow.push(cube(r * 0.24, h * 0.05, r * 2 + 0.1, 0, h * 0.7, 0, s.lamp!));
      break;
    }
    case 'monolith': { // a block that leans the wrong way, a lesser one stacked askew on it, slime down its face
      const [tx, tz] = [(rnd(seed, 8) - 0.5) * 0.36, (rnd(seed, 9) - 0.5) * 0.36];
      const b = cube(w, h * 0.7, w * 0.8, 0, h * 0.35 + 0.05, 0, c).rotateZ(tx).rotateX(tz);
      const top = cube(w * 0.8, h * 0.4, w * 0.62, 0, 0, 0, scaleRgb(c, 0.86)).rotateY(rnd(seed, 10) * 1.2).rotateZ(-tx * 1.6).rotateX(-tz * 1.4).translate(-Math.sin(tx) * h * 0.62, h * 0.8, Math.sin(tz) * h * 0.62);
      wall.push(b, top);
      wall.push(cube(w * 0.3, h * 0.5, 0.3, w * 0.1, h * 0.36 + 0.35, w * 0.4 + 0.1, cap).rotateZ(tx).rotateX(tz)); // the ooze, a thick run of it down its face
      const up = h * 0.2 * Math.cos(tx * 1.6); // (2026-12-22: the light stands on the lesser block's own top, tipped as it is; it had hung over it in the air)
      if (lit) glow.push(ball(0.14, -Math.sin(tx) * h * 0.62 + Math.sin(tx * 1.6) * h * 0.2, h * 0.8 + up * Math.cos(tz * 1.4) + 0.06, Math.sin(tz) * h * 0.62 - up * Math.sin(tz * 1.4), s.lamp!, 0));
      break;
    }
    case 'terrace': { // tiers stepping in, each a blind black storey, a mast on the last
      const tiers = 3 + Math.floor(rnd(seed, 11) * 3);
      let y = 0;
      for (let k = 0; k < tiers; k++) {
        const t = k / tiers;
        const [tw, th] = [offWall(w * (1 - t * 0.72)), (h / tiers) * (1.25 - t * 0.5)];
        wall.push(cube(tw, th - 0.295, tw, 0, y + (th - 0.295) / 2, 0, k % 2 ? c : scaleRgb(c, 0.8)), cube(offWall(tw * 1.07), 0.3, offWall(tw * 1.07), 0, y + th - 0.15, 0, cap)); // (the storey ends in its cornice, not behind it)
        y += th;
      }
      wall.push(cyl(0.07, 0.03, h * 0.16, 0, y - 0.05, 0, cap, 5));
      if (lit) glow.push(ball(0.13, 0, y + h * 0.16, 0, s.lamp!, 0));
      break;
    }
    case 'shard': {
      const g = ball(1, 0, 0, 0, c, 0, [w * 0.35, h * 0.5, w * 0.16]);
      wall.push(g.rotateZ((rnd(seed, 12) - 0.5) * 0.5).rotateY(rnd(seed, 13) * 3).translate(0, h * 0.46, 0));
      if (lit) glow.push(ball(0.12, 0, h * 0.5, 0, s.lamp!, 0, [1, 3, 1]));
      break;
    }
  }
  return { wall, glow };
}

/** Whether a point of the room's axes lies in no room of the dungeon (with `pad` metres to spare). */
export function freeOf(x: RoomCtx, u: number, v: number, pad = 0): boolean {
  const p = x.at(u, v);
  return !x.d.rooms.some((r) => Math.abs(p.x - r.x) < r.half + pad && Math.abs(p.z - r.z) < r.half + pad);
}

/** The room on the far side of a point of the room's axes, if any. */
export function roomAt(x: RoomCtx, u: number, v: number): RoomCtx['r'] | undefined {
  const p = x.at(u, v);
  return x.d.rooms.find((r) => r !== x.r && Math.abs(p.x - r.x) < r.half && Math.abs(p.z - r.z) < r.half);
}

/** Whether a spot on the room's walls (its axes) stands clear of every doorway and window of the room and every torch and set piece. */
export function clearOfWays(x: RoomCtx, u: number, v: number, r = 3.2): boolean {
  const p = x.at(u, v);
  if ([...x.d.doors, ...x.d.windows].some((d) => (d.a === x.r || d.b === x.r) && Math.hypot(d.x - p.x, d.z - p.z) < r)) return false;
  return !x.avoid.some((a) => Math.hypot(a.x - p.x, a.z - p.z) < a.r + 0.7);
}

/** Whether this room draws what stands on the wall of `side`: a wall it shares with a room is drawn by the one of them first laid out. */
export function ownsWall(x: RoomCtx, side: string): boolean {
  const out = x.half + 1.5;
  const [u, v] = SIDES[side]!(out, 0);
  const other = roomAt(x, u, v);
  return !other || other.index > x.r.index;
}

export const SIDES: Readonly<Record<string, (h: number, t: number) => [number, number]>> = {
  l: (h, t) => [-h, t], r: (h, t) => [h, t], f: (h, t) => [t, h], n: (h, t) => [t, -h],
};

/** The walls stand on the rooms' bounds, a metre thick (world/dungeonWalls.ts): their middle is at `half`, their inner face half a metre in. */
export const FACE = 0.5;
/** What stands on the walls' tops already, by room and build (a builder's and the crown's must not stand in one another). */
const stands = new WeakMap<object, { u: number; v: number }[]>();
const standsOf = (x: RoomCtx): { u: number; v: number }[] => stands.get(x.out) ?? (stands.set(x.out, []), stands.get(x.out)!);
/** Whether something stands on the wall within `r` of a spot of the room. */
export const nearStand = (x: RoomCtx, u: number, v: number, r = 1.4): boolean => standsOf(x).some((p) => Math.hypot(p.u - u, p.v - v) < r);
/** Writes a spot of the walls' tops down as taken. */
export const takeSpot = (x: RoomCtx, u: number, v: number): void => void standsOf(x).push({ u, v });

/** Radians a thing on a ruin's wall is turned from the wall's own lines at the least: none of its faces lies close along one of the wall's, where the two would fight (tests/dungeonView.test.ts: 8 degrees). */
export const ASKEW = 0.15;

/** A square post of the wall's stone in the wall at (u, v), from `y0` to `y1`: at most 0.88 wide, or its corners come out of the wall's faces. */
export const post = (w: number, y0: number, y1: number, u: number, v: number, c: Rgb): G => cube(w, y1 - y0, w, 0, (y0 + y1) / 2, 0, c).rotateY(ASKEW).translate(u, 0, v);

/** A pier of the wall's own stone, `w` square, from the wall as it stands there up to the whole wall's height: under what must lie level from wall to wall (an arch's feet, a beam's ends, a chain's). None where the wall is whole. */
export function pier(x: RoomCtx, u: number, v: number, c: Rgb, w = 0.84): G[] {
  if (nearStand(x, u, v, 0.75)) return []; // (what stands there bears it)
  takeSpot(x, u, v);
  const foot = wallFoot(x, u, v, w / 2);
  if (foot > TOP - 0.05) return [];
  return [onTop(post(w, foot - 0.2, TOP + 0.1, u, v, scaleRgb(c, 0.9)))];
}

/** Spots along the middle of the room's walls named in `walls`, `step` apart, clear of its ways: (u, v, the wall's side, whether a corner). */
export function wallSpots(x: RoomCtx, f: Frame, walls: string, step: number, seed: number): { u: number; v: number; side: string; corner: boolean; k: number }[] {
  const at = f.half;
  const out: { u: number; v: number; side: string; corner: boolean; k: number }[] = [];
  let k = seed * 31;
  for (const side of walls) {
    if (!ownsWall(x, side)) continue;
    const n = Math.max(1, Math.round((2 * f.half) / step));
    for (let i = 0; i <= n; i++) {
      k++;
      if ((side === 'f' || side === 'n') && (i === 0 || i === n)) continue; // a corner is its side wall's
      const t = -at + ((2 * at) / n) * i + (i > 0 && i < n ? (rnd(k, 20) - 0.5) * step * 0.3 : 0);
      const [u, v] = SIDES[side]!(at, t);
      if (!clearOfWays(x, u, v) || nearStand(x, u, v)) continue;
      if ((i === 0 || i === n) && (side === 'l' || side === 'r')) { // a corner another room's wall runs on from is drawn by the first laid out of them
        const on = roomAt(x, u - Math.sign(u) * 1.5, t + Math.sign(t) * 1.5); // (off the wall's line, so the room beyond is found)
        if (on && on.index < x.r.index) continue;
      }
      out.push({ u, v, side, corner: i === 0 || i === n, k });
    }
  }
  return out;
}

/** A row of the form along the tops of the room's own walls as they stand, each foot sunk a little into the wall. */
export function crown(x: RoomCtx, f: Frame, s: Sky, seed = 1): void {
  for (const { u, v, side, corner, k } of wallSpots(x, f, s.walls ?? 'lrfn', s.every ?? 6, seed)) {
    const h = s.tall[0] + (s.tall[1] - s.tall[0]) * (corner ? 0.7 + rnd(k, 21) * 0.3 : rnd(k, 21) * rnd(k, 22));
    const w = (s.wide ?? 1) * (corner ? 1.5 : 1.1 + rnd(k, 23) * 0.3);
    const b = skyForm(s, h, w, k);
    const yaw = (side === 'l' || side === 'r' ? Math.PI / 2 : 0) + (ASKEW + rnd(k, 24) * 0.06) * (rnd(k, 25) < 0.5 ? -1 : 1);
    const top = wallFoot(x, u, v, w * 0.4);
    takeSpot(x, u, v);
    f.put('wall', b.wall.map((g) => onTop(stand(g, u, top, v, yaw))));
    f.put('glow', b.glow.map((g) => onTop(stand(g, u, top, v, yaw))));
  }
}

const fars = new WeakMap<object, { u: number; v: number; w: number }[]>();
const farOf = (x: RoomCtx): { u: number; v: number; w: number }[] => fars.get(x.out) ?? (fars.set(x.out, []), fars.get(x.out)!);

/** The form at a greater size on the ground beyond the room's walls, wherever no room of the dungeon lies: `n` of them, `near` to `far` metres out. */
export function beyond(x: RoomCtx, f: Frame, s: Sky, n: number, near: number, far: number, seed = 2): void {
  let left = n;
  for (let i = 0; i < n * 4 && left > 0; i++) {
    const k = seed * 53 + i;
    const side = (s.walls ?? 'lrfn')[Math.floor(rnd(k, 30) * (s.walls ?? 'lrfn').length)]!;
    const out = f.half + near + rnd(k, 31) * (far - near);
    const t = (rnd(k, 32) * 2 - 1) * (f.half + near);
    const [u, v] = SIDES[side]!(out, t);
    const w = (s.wide ?? 1) * (2.2 + rnd(k, 33) * 2.6);
    if (!freeOf(x, u, v, w * 0.8 + 1)) continue;
    const mine = farOf(x);
    if (mine.some((p) => Math.hypot(p.u - u, p.v - v) < (p.w + w) * 0.6)) continue; // (not in another of the room's)
    mine.push({ u, v, w });
    const h = s.tall[0] + (s.tall[1] - s.tall[0]) * rnd(k, 34);
    const b = skyForm(s, h + 14, w, k); // its foot far under the ground, whatever the land does there
    const yaw = rnd(k, 35) * Math.PI;
    f.put('wall', b.wall.map((g) => stand(g, u, -14, v, yaw)));
    f.put('glow', b.glow.map((g) => stand(g, u, -14, v, yaw)));
    left--;
  }
}

/**
 * A stepped plinth beyond the far wall for a great image to stand on, `w` broad and `deep` from the wall: it takes the wall's top into
 * itself (its lip 0.4 m proud of the wall's inner face and 0.3 m into its top), so its top, at 6.6 m, is where the image's feet go.
 */
export function plinth(f: Frame, w: number, deep: number, c: Rgb): void {
  const h = f.half;
  f.put('wall', [cube(w, 20.6, deep + 0.4, 0, -3.7, h - 0.1 + (deep + 0.4) / 2, c), cube(w + 1.2, 0.9, deep + 1.7, 0, 6.15, h + deep / 2 - 0.05, scaleRgb(c, 1.2))]); // (its face within the wall's thickness: where the ruin has fallen, the plinth stands behind the gap)
}
