/**
 * The hill over a mound-shelled dungeon (2026-12-23, asked: "make those dungeons look way better from the outside, because they look
 * crude"). Every roofed room was heaped over by itself, a dome of turf on a level brim over a bank of one flat grey rock as steep as a
 * wall, so a barrow was a row of boxes with lids. Now a dungeon lies under one hill: a height field on the metre over all its roofed
 * mound rooms together, its crest following the whole of them and not each, its foot run out unevenly to the land, crags breaking its
 * steeper flanks, and a passage cut into it before each way in. render/hillMesh.ts draws it in the realm's own ground, render/hillWorks.ts
 * builds its mouth, dungeonParts.ts takes from it what stops feet and the lens. It depends on the layout alone, so a dungeon's colliders
 * and its picture are one shape. Pure.
 */

import type { XZ } from '../core/geom';
import { fbm } from '../core/noise';
import { DUNGEON } from '../data/tuning';
import { floorRange, kitOfRoom, type DungeonLayout, type RoomLayout } from './dungeonKit';
import { DIRS, rectDistance } from './worldMap';
import type { Dir } from '../data/dungeons';

export const HILL = {
  cover: 0.95, // metres of earth over a room's walls, at the least
  least: 2.4, // and over the entrance's ground: a room sunk deep still lies under a hill no one climbs, never under a hole in the land
  foot: [3.6, 9] as const, // how far a flank runs out, least and most, by how high it stands (`footOf`)
  vary: 0.2, // the share that wanders by
  crown: 7.6, // metres the crest rises over the cover, deep within a wide hall
  ease: 6, // ...reaching two thirds of it this far in
  margin: 17, // metres of the field past the rooms
  brow: 2.6, // metres the hill comes out over a way in, on the porch built under it (render/hillWorks.ts)
  porch: 4.5, // the top of that porch's roof, over the base
  mouth: 3, // half the width of the cut before a way in (its built sides stand within it: `MOUTH_CLEAR`)
  crag: 1.7, // metres between one ledge of a crag and the next
  broken: 1.8, // metres under the walls' whole height the earth about an open room lies: their broken tops stand out of it as crags
  toe: 0.4, // the rise at which the hill stops feet
};
/** Metres either side of a way in that are kept open all the way out. */
export const MOUTH_CLEAR = 2.4;

export interface HillMouth {
  x: number; // the middle of the doorway, on the edge of the room's cell
  z: number;
  side: Dir; // the way out
  level: number; // the floor in the doorway
  room: number;
}

export interface Hill {
  base: number;
  seed: number;
  x0: number; // the field's first point; a point stands on every metre
  z0: number;
  nx: number;
  nz: number;
  rise: Float32Array; // metres over the base (0 where the land is left alone)
  need: Float32Array; // what lies under it: the least it may be there (-Infinity where nothing does)
  roofed: Uint8Array; // per point: 1 over a roofed room or its walls, 0 where it lies against an open one's alone
  shut: Uint8Array; // per cell of the field: 1 where no hill is (another room's ground; the cut before a way in is `inCut`)
  mouths: HillMouth[];
}

/** Whether a room lies under its dungeon's hill. */
export const underHill = (d: DungeonLayout, r: RoomLayout): boolean => {
  const kit = kitOfRoom(d, r);
  return kit.shell === 'mound' && kit.roof !== 'open' && !tooDeep(d, r);
};
/** Whether the hill is heaped about a room open to the sky, up to its walls' broken tops (`DungeonKit.banked`). */
export const banked = (d: DungeonLayout, r: RoomLayout): boolean => !!kitOfRoom(d, r).banked;
/** Whether a dungeon's hill lies against a room's walls: over it, or about it. */
export const inHill = (d: DungeonLayout, r: RoomLayout): boolean => underHill(d, r) || banked(d, r);
/** The Stairs of Slumber go down a hundred metres past their hill: what lies this far under the ground is under no hill but the land. */
const tooDeep = (d: DungeonLayout, r: RoomLayout): boolean => floorRange(r)[1] + DUNGEON.height < d.base - 6;

const topOf = (r: RoomLayout): number => floorRange(r)[1] + DUNGEON.height;
/** How far a flank `t` metres high runs out. */
export const footOf = (t: number): number => Math.min(HILL.foot[1], Math.max(HILL.foot[0], 1.4 + 0.82 * t));
/** A flank's section: 1 at the wall, a shoulder, then steep, then easing out into the land at 1. */
const flank = (t: number): number => (t >= 1 ? 0 : t <= 0 ? 1 : (1 - t ** 1.15) ** 1.55);

/** Squared distances to the nearest `true` along one line (Felzenszwalb and Huttenlocher's lower envelope). */
function pass(f: Float64Array, n: number, out: Float64Array, v: Int32Array, z: Float64Array): void {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = 0;
    for (;;) {
      const p = v[k];
      s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p);
      if (s > z[k] || k === 0) break;
      k--;
    }
    if (s <= z[k]) k = -1;
    k++;
    v[k] = q;
    z[k] = k === 0 ? -Infinity : s;
    z[k + 1] = Infinity;
  }
  for (let q = 0, i = 0; q < n; q++) {
    while (z[i + 1] < q) i++;
    out[q] = (q - v[i]) ** 2 + f[v[i]];
  }
}

/** Metres from each point of the field to the nearest one outside `within`. */
function depthIn(within: Uint8Array, nx: number, nz: number): Float32Array {
  const far = 1e6;
  const n = Math.max(nx, nz);
  const [f, o, v, z] = [new Float64Array(n), new Float64Array(n), new Int32Array(n), new Float64Array(n + 1)];
  const g = Float64Array.from(within, (w) => (w ? far : 0));
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) f[j] = g[j * nx + i];
    pass(f, nz, o, v, z);
    for (let j = 0; j < nz; j++) g[j * nx + i] = o[j];
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) f[i] = g[j * nx + i];
    pass(f, nx, o, v, z);
    for (let i = 0; i < nx; i++) g[j * nx + i] = o[i];
  }
  return Float32Array.from(g, Math.sqrt);
}

/** Where (x, z) is before a mouth: `a` across it, `o` out from the edge of its room's cell. */
export function beforeMouth(m: Pick<HillMouth, 'x' | 'z' | 'side'>, x: number, z: number): { a: number; o: number } {
  const n = DIRS[m.side];
  const [dx, dz] = [x - m.x, z - m.z];
  return { a: n.x !== 0 ? dz : dx, o: dx * n.x + dz * n.z };
}

const FAR = HILL.foot[1] * 1.4; // metres past a room its flank is spent, however it varies
const hills = new WeakMap<DungeonLayout, Hill | null>();

/** The hill over a dungeon's mound rooms, or null where it has none. */
export function hillOf(d: DungeonLayout): Hill | null {
  let h = hills.get(d);
  if (h === undefined) hills.set(d, (h = makeHill(d)));
  return h;
}

function makeHill(d: DungeonLayout): Hill | null {
  if (d.rooms.some((r) => r.def.gulf)) return null; // (2027-01-02: the Stairs of Slumber hang in the gulf of sleep: there is no land there to be heaped over them)
  const rooms = d.rooms.filter((r) => inHill(d, r));
  const open = rooms.map((r) => banked(d, r));
  if (!rooms.length) return null;
  const others = d.rooms.filter((r) => banked(d, r) || (!rooms.includes(r) && !(kitOfRoom(d, r).shell === 'mound' && kitOfRoom(d, r).roof !== 'open')));
  const m = HILL.margin;
  const x0 = Math.min(...rooms.map((r) => r.rect.x0)) - m;
  const z0 = Math.min(...rooms.map((r) => r.rect.z0)) - m;
  const nx = Math.max(...rooms.map((r) => r.rect.x1)) + m - x0 + 1;
  const nz = Math.max(...rooms.map((r) => r.rect.z1)) + m - z0 + 1;
  const seed = Math.abs(Math.round(d.origin.x * 3 + d.origin.z * 7)) % 9973;
  const n = nx * nz;
  const need = new Float32Array(n).fill(-Infinity);
  const rise = new Float32Array(n);
  const within = new Uint8Array(n);
  const roofed = new Uint8Array(n);
  const tall = rooms.map((r, q) => (open[q] ? Math.max(0.6, topOf(r) - HILL.broken - d.base) : Math.max(HILL.least, topOf(r) + HILL.cover - d.base)));
  for (let j = 0, k = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++, k++) {
      const x = x0 + i, z = z0 + j;
      let reach = 0; // (drawn only where a room is near: most of the field lies past every flank)
      let most = 0;
      for (let q = 0; q < rooms.length; q++) {
        const r = rooms[q].rect;
        const dx = x < r.x0 ? r.x0 - x : x > r.x1 ? x - r.x1 : 0;
        const dz = z < r.z0 ? r.z0 - z : z > r.z1 ? z - r.z1 : 0;
        if (dx > FAR || dz > FAR) continue;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > FAR) continue;
        reach ||= 1 + HILL.vary * 2 * (fbm(x * 0.09, z * 0.09, seed + 3, 2) - 0.5) * 1.6;
        const h = tall[q] * flank(dist / (footOf(tall[q]) * reach));
        if (h > most) most = h;
        if (dist <= 0 && !open[q]) within[k] = 1;
        // over the room its cover; a metre out (and across its corners), enough that the slope between the two clears the wall's outer face, half a metre out
        if (dist < 1.5 && !open[q]) roofed[k] = 1;
        if (dist < 1.5) need[k] = Math.max(need[k], tall[q] - (dist > 0 ? 1.35 : 0));
      }
      rise[k] = most;
    }
  }
  const mouths: HillMouth[] = d.doors.filter((o) => !o.b).map((o) => ({ x: o.x, z: o.z, side: o.side, level: o.level, room: o.a.index }));
  const own = mouths.filter((o) => rooms.some((r) => r.index === o.room));
  for (const o of own) { // over each way in, the earth lies on its porch
    for (let j = 0, k = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++, k++) {
        const { a, o: out } = beforeMouth(o, x0 + i, z0 + j);
        if (out <= 0 || out > HILL.brow + 0.5 || Math.abs(a) > HILL.mouth + 1) continue;
        need[k] = Math.max(need[k], HILL.porch + 0.15);
        rise[k] = Math.max(rise[k], need[k]);
      }
    }
  }
  // the crest: higher the deeper within the whole of the rooms a point lies, and by a slow roll of the land, not room by room
  const deep = depthIn(within, nx, nz);
  for (let j = 0, k = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++, k++) {
      if (!deep[k]) continue;
      const [x, z] = [x0 + i, z0 + j];
      const roll = 0.1 + 1.8 * fbm(x * 0.045, z * 0.045, seed + 11, 2);
      const low = 0.55 + 0.45 * Math.min(1, need[k] / 6); // (over a cellar the ground only swells)
      rise[k] += HILL.crown * low * roll * (1 - Math.exp(-deep[k] / HILL.ease));
    }
  }
  // one landform of them: each step between rooms of other heights, each valley between two wings eased, and never below what it covers
  const spare = new Float32Array(n);
  for (let round = 0; round < 6; round++) {
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) spare[k] = (rise[i > 0 ? k - 1 : k] + 2 * rise[k] + rise[i < nx - 1 ? k + 1 : k]) / 4;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) rise[k] = (spare[j > 0 ? k - nx : k] + 2 * spare[k] + spare[j < nz - 1 ? k + nx : k]) / 4;
    for (let k = 0; k < n; k++) if (rise[k] < need[k]) rise[k] = need[k];
  }
  // before a house's own door by the hill, no hill: its flank is drawn in to either side
  for (const o of mouths) {
    if (own.includes(o)) continue;
    for (let j = 0, k = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++, k++) {
        const { a, o: out } = beforeMouth(o, x0 + i, z0 + j);
        if (out < -0.5 || need[k] > -Infinity) continue;
        rise[k] *= Math.min(1, Math.max(0, (Math.abs(a) - 4) / 4));
      }
    }
  }
  const shut = new Uint8Array((nx - 1) * (nz - 1));
  for (let j = 0, k = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++, k++) {
      const [x, z] = [x0 + i + 0.5, z0 + j + 0.5];
      if (others.some((r) => rectDistance(r.rect, x, z) <= 0)) shut[k] = 1;
    }
  }
  return { base: d.base, seed, x0, z0, nx, nz, rise, need, roofed, shut, mouths: own };
}

/** Whether (x, z) is in the cut before a way in, out from under the brow over its porch; `wide` more to each side (the picture's, whose steps end within the walls built along it). */
export function inCut(m: HillMouth, x: number, z: number, wide = 0): boolean {
  const { a, o } = beforeMouth(m, x, z);
  return o > HILL.brow && o < HILL.foot[1] * 1.5 && Math.abs(a) < cutAt(o) + wide;
}

/** Half the cut's width `o` metres out from a way in: it splays from the porch's front, so what is built there is seen. */
export const cutAt = (o: number): number => HILL.mouth + 0.45 * Math.max(0, o - HILL.brow);

/** Whether the hill is drawn, and stands, at (x, z). */
export function hillAt(h: Hill, x: number, z: number): boolean {
  const [i, j] = [Math.floor(x - h.x0), Math.floor(z - h.z0)];
  return i >= 0 && j >= 0 && i < h.nx - 1 && j < h.nz - 1 && !h.shut[j * (h.nx - 1) + i] && !h.mouths.some((m) => inCut(m, x, z));
}

/** A field's value between its points. */
function between(h: Hill, f: Float32Array, x: number, z: number): number {
  const [u, v] = [Math.min(h.nx - 1.001, Math.max(0, x - h.x0)), Math.min(h.nz - 1.001, Math.max(0, z - h.z0))];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [s, t] = [u - i, v - j];
  const k = j * h.nx + i;
  return (f[k] * (1 - s) + f[k + 1] * s) * (1 - t) + (f[k + h.nx] * (1 - s) + f[k + h.nx + 1] * s) * t;
}

/** The hill's smooth rise over its base at (x, z): what the colliders keep to. */
export const smoothRise = (h: Hill, x: number, z: number): number => between(h, h.rise, x, z);

/** Metres the hills of `dungeons` stand over their land at (x, z): 0 off every one of them. */
export function hillOver(dungeons: readonly { layout: DungeonLayout }[], x: number, z: number): number {
  for (const { layout } of dungeons) {
    const r = layout.rect;
    if (x < r.x0 - HILL.margin || x > r.x1 + HILL.margin || z < r.z0 - HILL.margin || z > r.z1 + HILL.margin) continue;
    const h = hillOf(layout);
    if (h && x >= h.x0 && z >= h.z0 && x <= h.x0 + h.nx - 1 && z <= h.z0 + h.nz - 1 && hillAt(h, x, z)) return smoothRise(h, x, z);
  }
  return 0;
}

/** The hill's rise as it is drawn: the smooth form with its lumps, and its flanks broken into ledges where the rock comes through; never below what it covers, and at the foot as smooth as the land it meets. */
export function riseAt(h: Hill, x: number, z: number): number {
  const y = smoothRise(h, x, z);
  if (y <= 0) return 0;
  const firm = Math.min(1, y / 1.6); // nothing at the toe
  let out = y + firm * ((fbm(x * 0.23, z * 0.23, h.seed + 21, 3) - 0.5) * 1.5);
  const crag = cragAt(h, x, z);
  if (crag > 0) {
    const s = HILL.crag;
    const u = out / s + fbm(x * 0.05, z * 0.05, h.seed + 31, 2) * 2; // the ledges wander up and down
    const f = u - Math.floor(u);
    const step = f < 0.45 ? 0.16 * (f / 0.45) : f < 0.8 ? 0.16 + 0.8 * ((f - 0.45) / 0.35) : 0.96 + 0.04 * ((f - 0.8) / 0.2);
    out += crag * firm * (step - f) * s;
  }
  return Math.max(out, needAt(h, x, z) ?? y * 0.55);
}

/** The least the hill may rise at (x, z), over a room and its walls' faces; undefined out on its flanks. */
function needAt(h: Hill, x: number, z: number): number | undefined {
  const [i, j] = [Math.min(h.nx - 2, Math.max(0, Math.floor(x - h.x0))), Math.min(h.nz - 2, Math.max(0, Math.floor(z - h.z0)))];
  const k = j * h.nx + i;
  for (const q of [k, k + 1, k + h.nx, k + h.nx + 1]) if (h.need[q] === -Infinity) return undefined;
  return between(h, h.need, x, z);
}

/** 0..1: how far the rock comes through the turf of the hill about (x, z), in stretches some ten metres long. */
export function cragAt(h: Hill, x: number, z: number): number {
  const t = fbm(x * 0.075, z * 0.075, h.seed + 41, 2);
  return Math.min(1, Math.max(0, (t - 0.42) / 0.16));
}

/** The point of the hill its crown stands at: high, and in sight of the way in. */
export function crestOf(h: Hill): { x: number; z: number } | null {
  const m = h.mouths[0];
  if (!m) return null;
  const n = DIRS[m.side];
  let best: { x: number; z: number } | null = null;
  let most = -Infinity;
  for (let j = 6; j < h.nz - 6; j++) {
    for (let i = 6; i < h.nx - 6; i++) {
      const [x, z] = [h.x0 + i, h.z0 + j];
      const [o, a] = [(x - m.x) * n.x + (z - m.z) * n.z, Math.abs((x - m.x) * n.z - (z - m.z) * n.x)];
      if (o > -8) continue;
      const k = j * h.nx + i;
      const low = Math.min(h.rise[k - 5]!, h.rise[k + 5]!, h.rise[k - 5 * h.nx]!, h.rise[k + 5 * h.nx]!); // level enough to stand on, all about
      const score = low - 0.12 * Math.abs(-o - 13) - 0.09 * a;
      if (h.need[k]! > 5 && score > most) [most, best] = [score, { x, z }];
    }
  }
  return best;
}

export interface HillStone extends XZ { radius: number; top: number }

/**
 * What stops feet, eyes and the lens at the hill's foot: upright drums set in from the line where it has risen to `HILL.toe`, close
 * enough that a body slides along them, each as high as the hill stands over its middle; none reaches into a room, or a way in.
 */
export function hillStones(d: DungeonLayout, h: Hill): HillStone[] {
  const out: HillStone[] = [];
  const [gx, gz] = [(x: number, z: number) => smoothRise(h, x + 0.5, z) - smoothRise(h, x - 0.5, z), (x: number, z: number) => smoothRise(h, x, z + 0.5) - smoothRise(h, x, z - 0.5)];
  for (let j = 0; j < h.nz - 1; j++) {
    for (let i = 0; i < h.nx - 1; i++) {
      const k = j * h.nx + i;
      const [a, b, c] = [h.rise[k], h.rise[k + 1], h.rise[k + h.nx]];
      for (const [e, dx, dz] of [[b, 1, 0], [c, 0, 1]] as const) {
        if (a >= HILL.toe === e >= HILL.toe) continue;
        const t = (HILL.toe - a) / (e - a);
        const [x, z] = [h.x0 + i + dx * t, h.z0 + j + dz * t];
        if (!hillAt(h, x + 0.01, z + 0.01) && !hillAt(h, x - 0.01, z - 0.01)) continue;
        const [sx, sz] = [gx(x, z), gz(x, z)];
        const s = Math.hypot(sx, sz);
        if (s < 1e-4) continue;
        for (let r = 2.2; r >= 0.45; r -= 0.25) {
          const at = { x: x + (sx / s) * r, z: z + (sz / s) * r };
          if (drumFits(d, at.x, at.z, r) !== r) continue;
          if (out.some((q) => Math.hypot(q.x - at.x, q.z - at.z) < Math.min(1.1, r * 0.55) && Math.abs(q.radius - r) < 0.3)) break;
          out.push({ ...at, radius: r, top: Math.max(2.2, smoothRise(h, at.x, at.z) - 0.2) });
          break;
        }
      }
    }
  }
  return out;
}

/** The widest drum up to `most` that stands at (x, z) reaching into no room and no way in; 0 where none does. */
export function drumFits(d: DungeonLayout, x: number, z: number, most: number): number {
  let r = most;
  for (const q of d.rooms) r = Math.min(r, rectDistance({ x0: q.rect.x0 + 0.5, z0: q.rect.z0 + 0.5, x1: q.rect.x1 - 0.5, z1: q.rect.z1 - 0.5 }, x, z) - 0.05);
  for (const o of d.doors) {
    if (o.b) continue;
    const w = beforeMouth(o, x, z);
    if (w.o > -r && w.o < 14) r = Math.min(r, Math.abs(w.a) - (cutAt(w.o) - HILL.mouth + MOUTH_CLEAR));
  }
  return r < 0.4 ? 0 : r;
}
