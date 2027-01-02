/**
 * The windows of the houses one goes into, and the moon in them (2026-12-31, asked: "significantly improve the overall lighting and shadows in every way";
 * docs/ATMOSPHERE.md "The moon as the one light"). A house's rooms had torches, the lantern, and an even grey over the floor that came from nowhere; the few windows
 * they had were pale and threw nothing. Now a room with a wall that no other room stands behind has a window or two in it, of its house's own kind
 * (data/dungeonLooks.ts HouseWindow), where nothing else hangs or stands, and the moon comes in at each (render/worldLights.ts `pour`): its panes lie on
 * the floor, across the furniture and over whoever walks there, and its light stands in the dust of the air (render/paneShafts.ts). A window that looks toward the moon has
 * the whole of it, another the bright sky's share. Built with the room's own things, so that what is laid after keeps clear. Render only.
 */

import * as THREE from 'three';
import type { HouseWindow } from '../data/dungeonLooks';
import { lookOf } from '../data/looks';
import { MOON_KEY, MOON_PANE } from '../data/moonlight';
import { DUNGEON, type Vec3 } from '../data/tuning';
import { roomLook } from './dungeonLook';
import { hangs, onSide, sidePoint, wallsOf, type Side } from './lore/wakingARoom';
import { bx, fuse, hash, lay, moved, turn, type G } from './lore/wakingAKit';
import { tint } from './meshKit';
import type { RoomCtx } from './roomOwn';
import { NICHE } from './wallMotifs';
import type { Pour } from './worldLights';

/** A place for a window: the wall, how far out from the room's middle its glass is set, where along it (in `onSide`'s `s`), and how much higher than its house's windows are. */
interface Place { side: Side; inner: number; s: number; facing: number; up: number }

/** The most windows a room is given: a hall, a passage. */
const MOST = { hall: 3, corridor: 1 } as const;
/** Metres between two windows of one wall, at the least. */
const APART = 2.6;
/** How much higher a window may go, metres, tried in turn. */
const RAISED = [0, 0.7, 1.2] as const;
/** Metres of wall a window keeps to either side of its opening: its casing, and its curtain. */
const CASING = 0.28;

const clamp = (v: number, most: number): number => Math.max(-most, Math.min(most, v));

/** The way a wall looks into its room, in the world, of length 1. */
function inwardOf(x: RoomCtx, side: Side): [number, number] {
  const [u, v] = side === 'u+' ? [-1, 0] : side === 'u-' ? [1, 0] : side === 'v+' ? [0, -1] : [0, 1];
  const [o, p] = [x.at(0, 0), x.at(u, v)];
  return [p.x - o.x, p.z - o.z];
}

/** How a window that looks into its room by `in` takes the moon: the more the moon stands before it, the more; and it comes aside from where that is. */
export function pourOf(into: readonly [number, number], half: readonly [number, number], round: boolean, slats = false, share = 1): Pour {
  const { azimuth } = MOON_KEY.room;
  const [mx, mz] = [-Math.sin(azimuth), -Math.cos(azimuth)]; // the way its light goes over the ground
  const facing = mx * into[0] + mz * into[1];
  const side = mz * into[0] - mx * into[1];
  const t = Math.min(1, Math.max(0, (facing + 0.1) / 0.6));
  return {
    in: into,
    aside: facing > 0.15 ? clamp(side / facing, MOON_PANE.aside) : Math.sign(side) * MOON_PANE.aside * 0.5,
    half, round, slats,
    share: share * (MOON_PANE.away + (1 - MOON_PANE.away) * t * t * (3 - 2 * t)),
  };
}

/** Lets the moon in at a window on a room's wall: its middle at `s` along the wall and `y` over the floor (`facing`: only where it looks toward the moon). */
export function letIn(x: RoomCtx, side: Side, inner: number, s: number, y: number, half: readonly [number, number], o: { round?: boolean; slats?: boolean; share?: number; facing?: boolean } = {}): void {
  const into = inwardOf(x, side);
  const pour = pourOf(into, half, !!o.round, o.slats, o.share);
  if (o.facing && pour.share < 0.99 * (o.share ?? 1)) return;
  const p = x.at(...sidePoint(side, inner, s, 0));
  const [out, over] = [MOON_PANE.out, MOON_PANE.out * pour.aside]; // (its light is told from a little before the glass, on its own way in, so that its own casing throws no shadow of it: render/lampShadows.ts)
  x.light('moon', p.x + into[0] * out - into[1] * over, x.floor + y - MOON_PANE.falls * out, p.z + into[1] * out + into[0] * over, { slight: true, halo: 0, haloGain: 0, walled: true, home: { x: x.r.x, z: x.r.z, y: x.floor, half: x.half }, pour });
}

/** Whether the land lies behind a stretch of wall, and not another room. */
function outer(x: RoomCtx, side: Side, s: number): boolean {
  return [x.half + 1.5, x.half + 5].every((out) => {
    const p = x.at(...sidePoint(side, out, s, 0));
    return !x.d.rooms.some((r) => r !== x.r && Math.abs(p.x - r.x) < r.half && Math.abs(p.z - r.z) < r.half);
  });
}

/** Metres over the floor that a torch's flame reaches on its wall, and blackens. */
const TORCH_TOP = 3.3;
/** What only dresses the wall behind a window (panelling, a string course) and stands out no farther than this, metres: the window is set on it. What stands out farther has the wall for itself. */
const DRESSING = 0.19;

/** How far the wall's own dressing stands out where a window is to go; or nothing, where something hangs, stands or burns there already. */
function proud(x: RoomCtx, w: HouseWindow, side: Side, inner: number, s: number, up: number): number | undefined {
  const reach = w.wide / 2 + CASING;
  const [a, b] = [x.at(...sidePoint(side, inner, s - reach, 0)), x.at(...sidePoint(side, inner, s + reach, 0.6))];
  const [x0, x1, z0, z1] = [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)];
  const [y0, y1] = [x.floor + w.sill + up - 0.2, x.floor + headOf(w) + up + 0.2];
  const off = (t: { x: number; z: number }): number => Math.hypot(Math.max(x0 - t.x, 0, t.x - x1), Math.max(z0 - t.z, 0, t.z - z1));
  if (x.avoid.some((t) => (t.prop ? t.prop.y < y1 && t.prop.y + t.prop.h > y0 && off(t) < 0.05 : y0 < x.floor + TORCH_TOP && off(t) < 0.35))) return undefined;
  const [nx, nz] = inwardOf(x, side);
  const clear = w.wide / 2 + CASING + NICHE.half;
  if (x.niches.some((n) => n.nx * nx + n.nz * nz > 0.9 && n.lo < y1 && n.hi > y0 && Math.hypot(n.x - (a.x + b.x) / 2, n.z - (a.z + b.z) / 2) < clear)) return undefined; // (2026-12-31: one stood across a niche in the library's catalogue)
  const face = nx * a.x + nz * a.z;
  let out = 0;
  for (const { box: [px0, py0, pz0, px1, py1, pz1] } of x.ledger.pieces) {
    if (px0 >= x1 || px1 <= x0 || pz0 >= z1 || pz1 <= z0 || py0 >= y1 || py1 <= y0) continue;
    const deep = Math.max(nx * px0 + nz * pz0, nx * px1 + nz * pz1) - face;
    if (deep > DRESSING) return undefined;
    out = Math.max(out, deep);
  }
  return out;
}

/** How high over the floor the top of its opening is. */
const headOf = (w: HouseWindow): number => w.head + (w.form === 'round' ? w.wide / 2 : 0);

/** Where the room's windows go: on its outer walls, those before which the moon stands first. */
function places(x: RoomCtx, w: HouseWindow): Place[] {
  const { kind } = x.r.def;
  if (kind !== 'hall' && kind !== 'corridor') return [];
  const { azimuth } = MOON_KEY.room;
  const all: Place[] = [];
  // First where the wall itself would have them, and only then about what is set there: the demo's rooms have not all that the whole game's have (a boss's own lamps),
  // and a window that made way for it stood elsewhere there, and with it the crates and casks under it, which are written down once for both (data/breakableStock.ts).
  const bare: RoomCtx = { ...x, avoid: x.avoid.filter((t) => !t.prop) };
  const add = (side: Side, inner: number, at: (room: RoomCtx, up: number) => readonly number[]): void => {
    const [nx, nz] = inwardOf(x, side);
    const facing = -Math.sin(azimuth) * nx - Math.cos(azimuth) * nz;
    for (const up of RAISED) { // (over a case or a chest, where the wall is free only there)
      if (x.floor + headOf(w) + up + 0.45 > x.top) break;
      const clear = (along: readonly number[]): Place[] => along.flatMap((s) => {
        const out = outer(x, side, s) ? proud(x, w, side, inner, s, up) : undefined;
        return out === undefined ? [] : [{ side, inner: inner - out, s, facing, up }];
      });
      const first = clear(at(bare, up));
      const found = first.length ? first : clear(at(x, up));
      all.push(...found);
      if (found.length) break;
    }
  };
  if (kind === 'hall') for (const side of ['u+', 'u-', 'v+', 'v-'] as const) add(side, x.half - DUNGEON.wall / 2, (room, up) => hangs(room, side, w.wide + 2 * CASING, w.sill + up - 0.2, headOf(w) + up + 0.2, 0.5, 0.6));
  else for (const wall of wallsOf(x)) if (wall.s1 - wall.s0 > w.wide + 2 * CASING + 0.4) add(wall.side, wall.inner, () => [(wall.s0 + wall.s1) / 2]);
  all.sort((a, b) => b.facing - a.facing || Math.abs(a.s) - Math.abs(b.s));
  const kept: Place[] = [];
  for (const p of all) {
    const same = kept.filter((q) => q.side === p.side);
    if (same.length < 2 && same.every((q) => Math.abs(q.s - p.s) > w.wide + APART)) kept.push(p);
    if (kept.length >= MOST[kind]) break;
  }
  return kept;
}

const mul = (c: Vec3, k: number): Vec3 => [c[0] * k, c[1] * k, c[2] * k];

/** One window, in its wall's own frame about s = 0. */
function windowOf(w: HouseWindow, seed: number, night: Vec3): { frame: G[]; glass: G[]; boards: G[] } {
  const [half, tall] = [w.wide / 2, w.head - w.sill];
  const round = w.form === 'round';
  const dark = mul(w.frame, 0.72);
  const frame: G[] = [
    bx(w.wide + 0.5, 0.1, 0.3, 0, w.sill - 0.1, 0.13, w.frame), // the sill
    bx(w.wide + 0.36, 0.16, 0.08, 0, w.sill - 0.26, 0.05, dark),
    ...[-1, 1].map((e) => bx(0.17, tall, 0.15, e * (half + 0.085), w.sill, 0.065, w.frame)),
  ];
  if (round) for (let k = 0; k <= 10; k++) {
    const a = (k / 10) * Math.PI;
    const [cx, cy] = [Math.cos(a) * (half + 0.09), w.head + Math.sin(a) * (half + 0.09)];
    const out = 0.071 + 0.006 * (k % 2); // (each stone of the arch a little before the next, and all before the jambs they stand on: no two faces in one plane)
    frame.push(turn(bx(0.2, 0.28, 0.15, cx, cy - 0.14, out, k % 2 ? w.frame : mul(w.frame, 0.93)), [cx, cy, out], 0, 0, a - Math.PI / 2));
  } else frame.push(bx(w.wide + 0.44, 0.2, 0.17, 0, w.head, 0.075, w.frame), bx(w.wide + 0.56, 0.05, 0.22, 0, w.head + 0.2, 0.1, w.frame));
  const glass: G[] = [];
  const boards: G[] = [];
  if (w.form === 'boards' || w.form === 'blinds') {
    const blinds = w.form === 'blinds';
    const step = MOON_PANE.slat[0];
    glass.push(tint(new THREE.BoxGeometry(w.wide, tall, 0.01).translate(0, w.sill + tall / 2, 0.02), mul(night, 0.75)));
    const n = Math.floor(tall / step);
    for (let k = 0; k < n; k++) {
      const y = w.sill + (k + 0.5) * (tall / n);
      const high = step - MOON_PANE.slat[1] - (blinds ? 0 : hash(seed, k, 3) * 0.06);
      const tone = mul(w.frame, blinds ? 0.9 + 0.12 * (k % 2) : 0.7 + 0.5 * hash(seed, k));
      if (!blinds && hash(seed, k, 5) < (w.gone ?? 0) * 0.25) continue; // (one is down)
      const b = bx(w.wide + (blinds ? -0.04 : 0.16 + 0.16 * hash(seed, k, 1)), high, blinds ? 0.03 : 0.04, blinds ? 0 : (hash(seed, k, 2) - 0.5) * 0.1, y - high / 2, blinds ? 0.09 : 0.17, tone);
      boards.push(turn(b, [0, y, 0.09], blinds ? 0.5 : 0, 0, blinds ? 0 : (hash(seed, k, 4) - 0.5) * 0.07));
    }
    if (blinds) for (const e of [-0.32, 0.32]) boards.push(bx(0.03, tall, 0.012, e * w.wide, w.sill, 0.115, mul(w.frame, 0.6)));
    return { frame, glass, boards };
  }
  const high = round ? tall + half : tall;
  const rows = Math.max(1, Math.round(high / MOON_PANE.pane));
  const pitch = high / rows;
  const bar = MOON_PANE.bar * 0.7;
  frame.push(bx(bar, high - (round ? 0.02 : 0), 0.05, 0, w.sill, 0.06, dark));
  for (let k = 0; k < rows; k++) {
    const y0 = w.sill + k * pitch;
    const wide = round && y0 > w.head ? 2 * Math.sqrt(Math.max(0, half * half - (y0 - w.head) ** 2)) : w.wide; // (what of the round head is left at that height)
    if (k) frame.push(bx(wide, bar, 0.05, 0, y0 - bar / 2, 0.06, dark));
    if (round && y0 + pitch > w.head) continue;
    for (const e of [-1, 1]) {
      const out = hash(seed, k * 2 + (e > 0 ? 1 : 0), 7) < (w.gone ?? 0);
      const tone = mul(night, (out ? 0.34 : 0.82 + 0.3 * hash(seed, k * 2 + e, 9)) * (0.74 + (0.34 * (k + 0.5)) / rows)); // (a pane that is out shows the night itself, and not the moon in the glass)
      glass.push(tint(new THREE.BoxGeometry(half - bar * 0.6, pitch - bar * 0.6, 0.01).translate((e * half) / 2, y0 + pitch / 2, 0.03), tone));
    }
  }
  if (round) {
    const from = w.sill + Math.floor((w.head - w.sill) / pitch) * pitch;
    if (w.head - from > 0.01) glass.push(tint(new THREE.BoxGeometry(w.wide, w.head - from, 0.01).translate(0, (w.head + from) / 2, 0.03), night));
    glass.push(tint(new THREE.CircleGeometry(half, 16, 0, Math.PI).translate(0, w.head, 0.035), night));
  } else frame.push(bx(w.wide, 0.075, 0.075, 0, w.sill + Math.round(rows / 2) * pitch - 0.037, 0.075, w.frame)); // where the two sashes meet
  return { frame, glass, boards };
}

/** How far before the wall the cloth hangs, metres: its folds clear of the sill, which stands out 0.28. */
const HANG = 0.3;

/** What hangs to either side of it: gathered cloth, stirring in the draught. */
function curtains(x: RoomCtx, w: HouseWindow, p: Place, cloth: Vec3, seed: number): void {
  const top = headOf(w) + 0.12;
  lay(x, 'trim', onSide(fuse([bx(w.wide + 0.9, 0.045, 0.045, p.s, top, HANG, mul(w.frame, 0.8))]), p.side, p.inner));
  for (const e of [-1, 1]) {
    const folds = Array.from({ length: 4 }, (_, k) => bx(0.105, top - 0.3, 0.06, p.s + e * (w.wide / 2 + 0.16) + (k - 1.5) * 0.09, 0.3, HANG + (k % 2 ? 0.03 : -0.02), mul(cloth, k % 2 ? 1 : 0.78)));
    const [u, v] = sidePoint(p.side, p.inner, p.s + e * (w.wide / 2 + 0.16), HANG);
    const along = p.side[0] === 'v' ? ([1, 0, 0] as const) : ([0, 0, 1] as const);
    lay(x, 'cloth', moved(onSide(fuse(folds), p.side, p.inner), { pivot: [u, top, v], axis: along, swing: 0.012 + 0.02 * hash(seed, e + 2), rate: 0.4 + 0.3 * hash(seed, e + 5), phase: seed + e }));
  }
}

/** Puts a house's windows into one of its rooms (after its own builder's things, before all else). */
export function roomWindows(x: RoomCtx): void {
  const w = roomLook(x.d, x.r).windows;
  if (!w || x.r.def.boss || x.open || x.kit.shell !== 'building') return;
  const moon = lookOf(x.d.region).moonColor;
  const night: Vec3 = [0.4 * moon[0], 0.4 * moon[1], 0.43 * moon[2]];
  places(x, w).forEach((p, k) => {
    const seed = Math.round(x.r.x * 3 + x.r.z * 7) + k * 13;
    const { frame, glass, boards } = windowOf(w, seed, night);
    const put = (g: G[]): G => onSide(fuse(g).translate(p.s, p.up, 0), p.side, p.inner);
    lay(x, 'trim', put(frame));
    if (glass.length) lay(x, 'shine', put(glass));
    if (boards.length) lay(x, 'beam', put(boards));
    if (w.curtain && !p.up) curtains(x, w, p, w.curtain, seed);
    const high = headOf(w) - w.sill;
    letIn(x, p.side, p.inner, p.s, w.sill + p.up + high / 2, [w.wide / 2, high / 2], { round: w.form === 'round', slats: w.form === 'boards' || w.form === 'blinds' });
  });
}
