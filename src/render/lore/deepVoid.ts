/**
 * The Ultimate Void ("Through the Gates of the Silver Key"; 2026-12-12). The tale's own things: past the First Gate a place without
 * dimension, where Carter found "a series of hexagonal pedestals ... in a vast semicircle", and on them "cloaked shapes" that "held
 * sceptres", the Ancient Ones, whom 'Umr at-Tawil, the Guide, the Most Ancient One, led him before; beyond them the Ultimate Gate, and the
 * formless void past the last of all. So the hall of 'Umr at-Tawil is shut by that semicircle, the colossal cowled shapes on their
 * hexagons hung over the void, rising and sinking out of time with one another, each sceptre's head alight; and at their middle the Gate,
 * a ring of pale light turning slowly on itself. The lesser rooms are what drifts in a place with no up: slabs adrift, a ring about the
 * First Gate's hall, globes, a lattice, splinters that give back light, a slow whorl over the nadir. Render only.
 */

import type { RoomOwnFn, RoomCtx } from '../roomOwn';
import type { Rgb } from '../palette';
import { scaleRgb } from '../palette';
import { ball, cube, cyl, frame, hoop, limb, rnd, stand, type Frame, type G } from './deepKit';
import { cloaked } from './deepFigures';
import { beyond, clearOfWays, crown, freeOf, takeSpot, type Sky } from './deepSkyline';
import { wallFoot } from '../ruinTops';
import { onTop } from '../ruinWay';

const SLATE: Rgb = [0.3, 0.3, 0.38];
const PALE: Rgb = [0.78, 0.84, 1.05];
const SHARDS: Sky = { form: 'shard', stone: SLATE, tall: [3, 9], every: 6, lamp: PALE, lamps: 0.15 };
const FAR: Sky = { ...SHARDS, tall: [14, 30], wide: 2.2, lamps: 0.3 };

/** Slabs of nothing adrift over the room, each rising and sinking and turning on its own clock. */
function adrift(f: Frame, n: number, seed: number, lo = 9, hi = 20): void {
  for (let i = 0; i < n; i++) {
    const k = seed * 17 + i;
    const [u, v, y] = [(rnd(k, 1) * 2 - 1) * (f.half + 6), (rnd(k, 2) * 2 - 1) * (f.half + 6), lo + rnd(k, 3) * (hi - lo)];
    const s = 0.8 + rnd(k, 4) * 2.2;
    const g = ball(1, 0, 0, 0, scaleRgb(SLATE, 0.7 + rnd(k, 5) * 0.4), 0, [s * 0.5, s * 1.6, s * 0.22]).rotateZ(rnd(k, 6) * 3).rotateX(rnd(k, 7)).translate(u, y, v);
    f.put('wall', g, { pivot: [u, y, v], axis: [rnd(k, 8) - 0.5, 1, rnd(k, 9) - 0.5], spin: (rnd(k, 10) - 0.5) * 0.12, bob: 0.4 + rnd(k, 11) * 0.8, bobRate: 0.15 + rnd(k, 12) * 0.2, phase: k });
    if (rnd(k, 13) < 0.25) f.put('glow', ball(0.1, u, y, v, PALE, 0, [1, 3, 1]), { pivot: [u, y, v], bob: 0.4 + rnd(k, 11) * 0.8, bobRate: 0.15 + rnd(k, 12) * 0.2, phase: k });
  }
}

/** A ring of pale stone over the room, standing on edge and turning about the upright: the First Gate's sign. */
function ring(f: Frame, r: number, y: number, rate: number, phase: number): void {
  const g = hoop(r, 0.45, 0, 0, 0, scaleRgb(SLATE, 1.3), 40).rotateX(Math.PI / 2).translate(0, y, 0);
  f.put('wall', g, { pivot: [0, y, 0], spin: rate, phase });
  const seam = hoop(r, 0.08, 0, 0, 0, PALE, 40).rotateX(Math.PI / 2).translate(0, y, -0.42);
  f.put('glow', seam, { pivot: [0, y, 0], spin: rate, phase });
}

/** Globes adrift, iridescent in their own faint light. */
function globes(f: Frame, n: number, seed: number): void {
  for (let i = 0; i < n; i++) {
    const k = seed * 13 + i;
    const [u, v, y] = [(rnd(k, 1) * 2 - 1) * f.half * 0.8, (rnd(k, 2) * 2 - 1) * f.half * 0.8, 7 + rnd(k, 3) * 10];
    const r = 0.5 + rnd(k, 4) * 1.4;
    const tone: Rgb = [0.55 + rnd(k, 5) * 0.3, 0.6 + rnd(k, 6) * 0.25, 0.85 + rnd(k, 7) * 0.2];
    f.put('glow', ball(r, u, y, v, scaleRgb(tone, 0.6), 2), { pivot: [u, y, v], bob: 0.6 + rnd(k, 8), bobRate: 0.2 + rnd(k, 9) * 0.2, phase: k });
  }
}

/** A lattice of thin bars, a cube of them, adrift over the room, turning slowly in itself. */
function lattice(_x: RoomCtx, f: Frame): void {
  const bars: G[] = [];
  const n = 4;
  const s = 3.2;
  for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) {
    const [p, q] = [(a - n / 2) * s, (b - n / 2) * s];
    const e = (n / 2) * s;
    bars.push(limb([p, q, -e], [p, q, e], 0.06, 0.06, scaleRgb(SLATE, 1.2), 4), limb([p, -e, q], [p, e, q], 0.06, 0.06, scaleRgb(SLATE, 1.2), 4), limb([-e, p, q], [e, p, q], 0.06, 0.06, scaleRgb(SLATE, 1.2), 4));
  }
  const y = 15;
  f.put('wall', bars.map((g) => g.rotateX(0.5).rotateZ(0.6).translate(0, y, 0)), { pivot: [0, y, 0], axis: [0.3, 1, 0.2], spin: 0.04 });
  f.put('glow', ball(0.5, 0, y, 0, PALE, 1), { pivot: [0, y, 0], bob: 0.3, bobRate: 0.3 });
}

/** Splinters that give back light, standing about the walls' tops at angles no mirror is hung. */
function splinters(x: RoomCtx, f: Frame): void {
  for (let i = 0; i < 9; i++) {
    const k = 70 + i;
    const side = i % 3 === 0 ? 'f' : i % 2 ? 'l' : 'r';
    const t = (rnd(k, 1) * 2 - 1) * (f.half - 2);
    const [u, v] = side === 'f' ? [t, f.half] : [side === 'l' ? -f.half : f.half, t];
    if (!clearOfWays(x, u, v)) continue;
    const tall = 3 + rnd(k, 2) * 5;
    const y = wallFoot(x, u, v, 0.5) - 0.32; // (tipped: its foot sunk that much deeper)
    takeSpot(x, u, v);
    const turn = (g: G): G => g.rotateZ((rnd(k, 3) - 0.5) * 0.7).rotateY(rnd(k, 4) * 3).translate(u, y + tall / 2, v);
    f.put('wall', onTop(turn(cube(1.6, tall, 0.2, 0, 0, 0, scaleRgb(SLATE, 0.6)))));
    f.put('shine', onTop(turn(cube(1.3, tall - 0.4, 0.06, 0, 0, 0.13, [0.62, 0.68, 0.86]))));
  }
}

/** The whorl over the nadir: rings in rings, each turning its own way. */
function whorl(f: Frame): void {
  for (let i = 0; i < 4; i++) {
    const r = 3 + i * 2.6;
    const y = 10 + i * 2.2;
    f.put('wall', hoop(r, 0.18 + i * 0.05, 0, y, 0, scaleRgb(SLATE, 1.1 - i * 0.1), 36).rotateX(0.2 * (i % 2 ? 1 : -1)), { pivot: [0, y, 0], spin: (i % 2 ? 1 : -1) * (0.1 - i * 0.015) });
  }
  f.put('glow', ball(0.8, 0, 8.5, 0, PALE, 2), { pivot: [0, 8.5, 0], bob: 0.5, bobRate: 0.25 });
}

/** The hall of 'Umr at-Tawil: the Ancient Ones in their semicircle over the void beyond the far wall, the Ultimate Gate among them. */
function ultimate(x: RoomCtx): void {
  const f = frame(x);
  const h = f.half;
  const [cz, R] = [h + 10, 26];
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.06 + (0.88 * i) / 8); // a semicircle open toward the hall
    const [u, v] = [Math.cos(a) * R, cz + Math.sin(a) * R * 0.75 - 6];
    if (v < h + 3 || !freeOf(x, u, v, 4)) continue;
    const y = 9 + Math.sin(a) * 6;
    const yaw = Math.atan2(-u, cz - 8 - v); // facing the gate's middle and the hall before it
    const m = { pivot: [u, y, v] as const, bob: 0.7, bobRate: 0.11 + i * 0.013, phase: i * 1.9 };
    const ped: G[] = [cyl(2.6, 2.6, 2.4, u, y - 2.4, v, scaleRgb(SLATE, 0.8), 6), cyl(2.9, 2.9, 0.5, u, y - 0.5, v, scaleRgb(SLATE, 1.1), 6), cyl(1.6, 0.2, 3.4, u, y - 5.8, v, scaleRgb(SLATE, 0.6), 6)]; // the hexagon, its keel hanging under it
    const one = cloaked(scaleRgb(SLATE, 0.9 + rnd(i, 1) * 0.15), PALE);
    f.put('wall', [...ped, ...one.stone.map((g) => stand(g, u, y, v, yaw, 4.6))], m);
    f.put('glow', [...one.glow.map((g) => stand(g, u, y, v, yaw, 4.6)), cyl(2.62, 2.62, 0.12, u, y - 1.3, v, PALE, 6)], m);
  }
  // the Ultimate Gate: a ring of pale light on edge at the semicircle's middle, turning slowly, its frame of the old slate about it
  const [gy, gz] = [15, cz + 4];
  const gate = hoop(8, 0.6, 0, 0, 0, scaleRgb(SLATE, 1.2), 48).rotateX(Math.PI / 2).translate(0, gy, gz);
  f.put('wall', gate, { pivot: [0, gy, gz], axis: [0, 0, 1], spin: 0.05 });
  f.put('glow', hoop(7.2, 0.22, 0, 0, 0, PALE, 48).rotateX(Math.PI / 2).translate(0, gy, gz - 0.1), { pivot: [0, gy, gz], axis: [0, 0, 1], spin: -0.07 });
  for (let i = 0; i < 12; i++) { // its rays: shards about the ring, pointing out
    const a = (i / 12) * Math.PI * 2;
    const g = ball(1, 0, 0, 0, scaleRgb(SLATE, 0.9), 0, [0.5, 2.4, 0.3]).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 11, gy + Math.sin(a) * 11, gz + 0.5);
    f.put('wall', g, { pivot: [0, gy, gz], axis: [0, 0, 1], spin: 0.05 });
  }
  crown(x, f, { ...SHARDS, walls: 'lrn', tall: [4, 10] }, 41);
  beyond(x, f, { ...FAR, walls: 'lr' }, 8, 5, 26, 43);
  adrift(f, 10, 44, 14, 28);
}

const drift = (o: Partial<Sky> = {}, far = 3, extra?: (x: RoomCtx, f: Frame) => void): RoomOwnFn => (x) => {
  const f = frame(x);
  extra?.(x, f);
  crown(x, f, { ...SHARDS, ...o }, x.r.index * 7 + 9);
  beyond(x, f, { ...FAR, ...o, tall: FAR.tall, wide: FAR.wide }, far, 4, 24, x.r.index * 5 + 3);
};

export const VOID_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'ultimate_void/first_gate': drift({ tall: [2, 7] }, 3, (x, f) => adrift(f, 5, x.r.index)),
  'ultimate_void/antechamber': drift({ tall: [3, 9] }, 2, (x, f) => { ring(f, 8.5, 17, 0.06, 0); adrift(f, 6, x.r.index + 1); }),
  'ultimate_void/drift': drift({ tall: [2, 8] }, 3, (x, f) => adrift(f, 12, x.r.index + 2, 7, 18)),
  'ultimate_void/spheres': drift({ tall: [2, 7] }, 2, (x, f) => globes(f, 9, x.r.index)),
  'ultimate_void/eddies': drift({ tall: [2, 8] }, 2, (x, f) => adrift(f, 6, x.r.index + 3, 6, 14)),
  'ultimate_void/nadir': drift({ tall: [3, 10] }, 3, (_x, f) => whorl(f)),
  'ultimate_void/lattice': drift({ tall: [2, 7] }, 2, lattice),
  'ultimate_void/mirrors': drift({ tall: [2, 6], walls: 'n' }, 2, splinters),
  'ultimate_void/span': drift({ tall: [2, 8] }, 6, (x, f) => adrift(f, 8, x.r.index + 4, 4, 16)),
  'ultimate_void/ultimate': ultimate,
};
