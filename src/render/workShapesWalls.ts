/**
 * The monuments' walls and what spans them (world/monumentKit.ts stands them; render/setShapes.ts holds them with the built pieces): a
 * length of wall in the stuff it is built of (stone, brick, boards), plain, buttressed, windowed, embattled or fallen; a roof over a
 * hall, gabled, hipped or broken to its rafters; a gable's triangle; a lintel; the span of an arch over two piers; and a flight of
 * steps up a mound, its treads laid along the very slope the land takes. In the piece's own frame, feet at the origin, its length
 * along x, its front toward +z. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../world/props';
import { surface } from '../world/terrain';
import { regionAt } from '../world/worldMap';
import { at, engrave, faceZ, glyph, run, scriptOf } from './inscribe';
import { mergeFlat } from './mergeFlat';
import { box } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import type { Piece } from './propShapes';
import { bx, placed, shaken, sheet, sp } from './scenes/kit';
import { block, body, glowOf, IRON, lightAt, rnd, stone, stuffOf, TIMBER, WARM } from './workKit';
import { archOutline, boarded, dentils, finial, finished, framed, madeOf, offLevel, pastEnd, pierced, proudStones, quoins, slates, tiers, tracery, type Groups } from './workMasonry';

const ss = (t: number): number => t * t * (3 - 2 * t);
const PROUD = 0.05; // metres a tread stands over the highest of the land under it

const COPING = 0.26;
const LAP = 0.03;

/** A lump of what has fallen from a wall, at its foot. */
const fallen = (p: Prop, x: number, z: number, i: number): THREE.BufferGeometry => {
  const s = 0.2 + rnd(p.seed, i) * 0.34;
  return placed(shaken(bx(s * 1.5, s, s * 1.1, 0, 0, 0, stone(p, 0.8 + rnd(p.seed, i + 1) * 0.3)), s * 0.1, i), x, s * 0.36, z, i * 1.7, 0.2 * rnd(p.seed, i + 2), 0.25 * rnd(p.seed, i + 3));
};

/** What is left of a wall: its courses broken down in steps to either end, stones loose along the break, the rest at its foot. */
function fallenWall(p: Prop, L: number, T: number, H: number, foot: number, main: THREE.BufferGeometry[], stones: THREE.BufferGeometry[]): void {
  const n = Math.max(3, Math.round(L / 0.72));
  const step = 0.42;
  const tops = Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    const wave = 0.62 + 0.3 * Math.sin(u * 5.1 + p.seed) + 0.16 * Math.sin(u * 13 + p.seed * 2.3) + 0.14 * (rnd(p.seed, i) - 0.5);
    return Math.max(foot + step, Math.round((H * Math.min(1, Math.max(0.24, wave))) / step) * step + offLevel(p));
  });
  const half = L / 2 + pastEnd(p) * 0.6; // (past the face of the wall it meets)
  const outline: [number, number][] = [[half, foot], [-half, foot]];
  for (let i = 0; i < n; i++) for (const e of [0, 1]) outline.push([i + e === 0 ? -half : i + e === n ? half : -L / 2 + ((i + e) * L) / n, tops[i]!]);
  const line = outline.filter((q, i) => i === 0 || Math.hypot(q[0] - outline[i - 1]![0], q[1] - outline[i - 1]![1]) > 1e-4);
  main.push(pierced(line, [], T, body(p)));
  const topAt = (x: number): number => tops[Math.min(n - 1, Math.max(0, Math.floor(((x + L / 2) / L) * n)))]!;
  stones.push(...proudStones(p, L, foot, H, T, 0.4, { clear: (x, y, wide) => y + 0.24 > Math.min(topAt(x - wide - 0.04), topAt(x), topAt(x + wide + 0.04)) }));
  for (let i = 0; i < n; i++) if (rnd(p.seed, i + 40) < 0.6) stones.push(placed(shaken(bx(0.5, 0.26, T * 0.7, 0, 0, 0, stone(p, 0.9 + rnd(p.seed, i + 41) * 0.3)), 0.03, i), -L / 2 + ((i + 0.5) * L) / n, tops[i]! + 0.11, 0, (rnd(p.seed, i + 42) - 0.5) * 0.7, 0, (rnd(p.seed, i + 43) - 0.5) * 0.12)); // loose on the break
  for (let i = 0; i < Math.round(L * 1.1); i++) stones.push(fallen(p, (rnd(p.seed, i * 3 + 90) - 0.5) * L, (i % 2 ? 1 : -1) * (T * 0.62 + rnd(p.seed, i * 3 + 91) * 0.34), i * 5 + 100));
}

/** A wall: `v` 0 plain, 1 buttressed, 2 with arched windows (a few lit), 3 embattled, 4 fallen to broken lengths. */
export function workWall(p: Prop): Piece[] {
  const off = offLevel(p);
  const [L, T, H, v] = [p.w * 2, p.d * 2 - (p.seed % 7) * 0.01 - (p.set?.walk ? 0.075 : 0), p.h + off, p.set?.v ?? 0]; // (what is over a doorway stands a finger behind the wall either side of it)
  const kind = madeOf(p);
  const g: Groups = { stone: [], metal: [], wood: [] };
  const main = (g[stuffOf(p)] ??= []);
  const stones = g.stone!;
  const extra: Piece[] = [];
  const foot = Math.min(0.9, p.h * 0.14) + off;
  // (2026-12-22: what is laid about the body runs a finger past its ends, and the body stops inside its coping: their tops lay in one plane, a whole wall's length of it, and flickered)
  const lap = (p.seed % 7) * 0.006;
  if (p.set?.walk) stones.push(block(L + 0.27 + lap * 2, foot, T + 0.46, 0, foot / 2, 0, stone(p, 0.86))); // (over a doorway: the beam it stands on)
  else stones.push(block(L + 0.27 + lap * 2, foot * 0.62, T + 0.24, 0, foot * 0.31, 0, stone(p, 0.7)), block(L + 0.14 + (p.seed % 7) * 0.01, foot * 0.4, T + 0.12, 0, foot * 0.8, 0, stone(p, 0.8)));
  if (v === 4) {
    fallenWall(p, L, T, H, foot, main, stones);
    return finished(p, g);
  }
  const under = H - COPING + 0.02;
  const n = v === 2 && L > 2.4 ? Math.max(1, Math.round(L / 3.4)) : 0;
  const bay = n ? (L - T) / n : 0; // (between the walls it meets at either end: a window by the corner opened on the end of one)
  const [w, rise] = [Math.min(0.72, bay * 0.22), kind === 'wood' ? 0.4 : 1.5];
  const [sill, spring] = [foot + (under - foot) * 0.24, foot + (under - foot) * 0.72 - w * (rise - 0.4)];
  const windows = Array.from({ length: n }, (_, i) => (i + 0.5 - n / 2) * bay);
  const holes = windows.map((x) => archOutline(x, sill, spring, w, rise));
  const clear = (x: number, y: number, half: number): boolean => y > sill - 0.4 && y < spring + w * rise + 0.4 && windows.some((q) => Math.abs(q - x) < w + half + 0.22);
  const core = kind === 'wood' ? T * 0.72 : T;
  if (n) main.push(pierced([[-L / 2, foot], [L / 2, foot], [L / 2, under], [-L / 2, under]], holes, core, body(p)));
  else main.push(block(L + (H > 2 ? 0 : 0.1), under - foot, core, 0, (foot + under) / 2, 0, body(p)));
  dressWall(p, kind, g, { L, T, H, foot, under, clear, plain: !n });
  copeWall(p, kind, stones, { L, T, H, under, embattled: v === 3 });
  if (v === 3) embattle(p, main, stones, L, T, H);
  if (v === 1) for (let x = -L / 2 + 0.5; x <= L / 2 - 0.3; x += Math.max(2.6, (L - 1) / Math.max(1, Math.round((L - 1) / 3.4)))) buttress(p, stones, x, T, H);
  windows.forEach((x, i) => {
    stones.push(...framed(holes[i]!, T, 0.2, stone(p, 1.14)), block(w * 2 + 0.5, 0.16, T + 0.34, x, sill - 0.09, 0, stone(p, 1.22)));
    const t = tracery(x, sill, spring, w, rise, stone(p, 0.96));
    stones.push(...t.stone);
    g.metal!.push(...t.metal);
    if (rnd(p.seed, i + 40) < 0.4) {
      (g.glow ??= []).push(...[1, -1].map((s) => litPane(p, x, sill, spring, w, rise, s, i)));
      extra.push({ mat: 'glow', light: 'window', at: [x, (sill + spring) / 2, T / 2 + 0.5], glass: [x, (sill + spring) / 2, T / 2 + 0.07] });
    }
  });
  return finished(p, g, extra);
}

/** The glass of a lit window, in leaded quarries, no two of one amber; set back in the thick of the wall. `s`: the side it is seen from. */
function litPane(p: Prop, x: number, sill: number, spring: number, w: number, rise: number, s: number, salt: number): THREE.BufferGeometry {
  const top = spring + w * rise;
  const rows = 14;
  return sheet(6, rows, (u, q) => {
    const at = rnd(p.seed + salt * 7, Math.round(u * 6) * 13 + Math.round(q * rows) * 31);
    return scaleRgb(at < 0.12 ? [0.7, 0.36, 0.16] : at < 0.2 ? [0.32, 0.28, 0.2] : WARM, 0.62 + 0.4 * (1 - Math.abs(q - 0.4)) + 0.12 * at);
  }, (u, q) => {
    const y = sill + (top - sill) * q;
    const t = Math.max(0, (y - spring) / (w * rise));
    const half = w * (rise > 1.05 ? 1 - Math.min(1, t) ** 1.9 : Math.sqrt(Math.max(0, 1 - t * t)));
    return [x + s * (u - 0.5) * 2 * half, y, s * 0.012];
  });
}

interface WallAt {
  L: number;
  T: number;
  H: number;
  foot: number;
  under: number;
  clear: (x: number, y: number, half: number) => boolean;
  plain: boolean;
}

/** A wall's face, by what it is built of: stones proud of their courses and dressed ones up its ends; boards on their rails; brick in panels; sheets and rivets. */
function dressWall(p: Prop, kind: ReturnType<typeof madeOf>, g: Groups, o: WallAt): void {
  const { L, T, H, foot, under, clear } = o;
  const stones = g.stone!;
  if (kind === 'wood') {
    g.wood!.push(...boarded(p, L, foot, under, T, { clear }));
    for (const y of [foot + 0.18, (foot + under) / 2, under - 0.14]) for (const s of [-1, 1]) if (o.plain || y !== (foot + under) / 2) g.wood!.push(bx(L, 0.17, 0.06, 0, y, s * (T / 2 + 0.06), TIMBER));
    for (const s of [-1, 1]) g.wood!.push(bx(0.2 + pastEnd(p), under - foot, T + 0.16, s * (L / 2 - 0.1 + pastEnd(p) / 2), (foot + under) / 2, 0, scaleRgb(TIMBER, 1.15)));
    return;
  }
  if (kind === 'metal') {
    const m = Math.max(2, Math.round(L / 1.3));
    for (let i = 0; i <= m; i++) g.metal!.push(bx(0.09, under - foot, T + 0.09, -L / 2 + 0.05 + (i * (L - 0.1)) / m, (foot + under) / 2, 0, body(p, 0.8, 'metal')));
    for (const y of [foot + 0.3, (foot + under) / 2, under - 0.3]) for (let i = 0; i < m * 3; i++) if (!clear(-L / 2 + ((i + 0.5) * L) / (m * 3), y, 0.1)) g.metal!.push(bx(0.05, 0.05, T + 0.06, -L / 2 + ((i + 0.5) * L) / (m * 3), y, 0, body(p, 1.35, 'metal')));
    return;
  }
  if (H > 2) for (const s of [-1, 1]) stones.push(...quoins(p, L, s, foot, under, T));
  if (kind === 'brick') {
    const m = Math.max(1, Math.round(L / 3.4));
    for (let i = 1; i < m; i++) if (o.plain) g.brick!.push(block(0.5, under - foot, T + 0.2, -L / 2 + (i * L) / m, (foot + under) / 2, 0, body(p, 1.05)));
    g.brick!.push(...dentils(L, under - 0.14, T, body(p, 0.9), { every: 0.34, d: 0.055 }));
    return;
  }
  stones.push(...proudStones(p, L - 1.2, foot, under - (H > 3 ? 0.3 : 0), T, o.plain ? 0.3 : 0.22, { clear }));
  if (H > 4.4) stones.push(block(L + pastEnd(p) * 2 + 0.03, 0.17, T + 0.18, 0, foot + (under - foot) * (o.plain ? 0.62 : 0.17), 0, stone(p, 1.12))); // a string course
}

/** Its coping, in lengths no two quite level, and the little blocks that carry it. */
function copeWall(p: Prop, kind: ReturnType<typeof madeOf>, stones: THREE.BufferGeometry[], o: { L: number; T: number; H: number; under: number; embattled: boolean }): void {
  const { L, T, H } = o;
  const n = Math.max(1, Math.round(L / 1.35));
  const wide = kind === 'wood' ? T + 0.12 : T + 0.2;
  stones.push(block(L + LAP, COPING * 0.6, wide - 0.06, 0, H - COPING * 0.66, 0, stone(p, 0.96)));
  for (let i = 0; i < n; i++) {
    const up = (rnd(p.seed, i + 200) - 0.5) * 0.006;
    stones.push(bx(L / n - 0.02 + (n === 1 ? LAP : 0), COPING * 0.46, wide + 0.1, -L / 2 + ((i + 0.5) * L) / n, H - COPING * 0.23 + up, 0, stone(p, 1.04 + rnd(p.seed, i + 201) * 0.22)));
  }
  if (kind !== 'wood' && kind !== 'metal' && (o.embattled || H > 3.4)) stones.push(...dentils(L, H - COPING - 0.11, T, stone(p, 0.94), { every: o.embattled ? 0.72 : 0.52, h: o.embattled ? 0.26 : 0.17, d: 0.08 }));
}

/** Merlons, capped, a loop through every other. */
function embattle(p: Prop, main: THREE.BufferGeometry[], stones: THREE.BufferGeometry[], L: number, T: number, H: number): void {
  let i = 0;
  for (let x = -L / 2 + 0.6; x < L / 2 - 0.3; x += 1.7) {
    i++;
    const tall = 0.9 * (rnd(p.seed, i + 300) < 0.16 ? 0.5 : 1); // (one broken here and there)
    const loop = tall > 0.8 && i % 2 === 0;
    if (loop) main.push(pierced([[x - 0.475, H], [x + 0.475, H], [x + 0.475, H + tall], [x - 0.475, H + tall]], [[[x - 0.05, H + 0.22], [x + 0.05, H + 0.22], [x + 0.05, H + 0.72], [x - 0.05, H + 0.72]]], T * 0.8, body(p, 0.96)));
    else main.push(block(0.95, tall, T * 0.8, x, H + tall / 2, 0, body(p, 0.96)));
    if (tall > 0.8) stones.push(bx(1.08, 0.1, T * 0.8 + 0.14, x, H + tall + 0.04, 0, stone(p, 1.16)), bx(0.8, 0.1, T * 0.5, x, H + tall + 0.13, 0, stone(p, 1.08)));
    else stones.push(placed(shaken(bx(0.5, 0.3, T * 0.6, 0, 0, 0, stone(p, 1.05)), 0.04, i), x + 0.1, H + tall + 0.1, 0, 0.3, 0, 0.12));
  }
}

/** A buttress in three set-offs, each with its weathering. */
function buttress(p: Prop, stones: THREE.BufferGeometry[], x: number, T: number, H: number): void {
  const out = Math.max(0.3, T * 0.24);
  let y = 0;
  for (const [i, share] of [0.44, 0.32, 0.18].entries()) {
    const [tall, deep, w] = [H * share, out * (1 - i * 0.27), 0.66 - i * 0.06];
    stones.push(block(w, tall + 0.02, T + deep * 2, x, y + tall / 2, 0, stone(p, 0.86 + i * 0.05)));
    y += tall;
    for (const s of [-1, 1]) stones.push(placed(bx(w + 0.06, 0.09, out * 0.62, 0, 0, 0, stone(p, 1.18)), x, y - 0.02, s * (T / 2 + deep - out * 0.16), 0, s * 0.62)); // the slope that sheds the rain
  }
}

/** A roof over a hall: its ridge along x, `p.d` its half span, `p.h` its rise. `v` 0 gabled, 1 hipped, 2 broken to its rafters. */
export function workRoof(p: Prop): Piece[] {
  const [L, S, H, v] = [p.w * 2 + 0.5, p.d + 0.5, p.h, p.set?.v ?? 0];
  const mat = stuffOf(p, 'shingle');
  const g: Groups = { [mat]: [], wood: [], metal: [] };
  const cover = g[mat]!;
  const wood = g.wood!;
  if (v === 1) {
    const plan: [number, number][] = [[-L / 2, S], [L / 2, S], [L / 2, -S], [-L / 2, -S]];
    cover.push(...tiers(p, plan, H, { rows: Math.max(5, Math.round(Math.hypot(S, H) / 0.55)), flare: 0.05 }));
    wood.push(block(L * 0.98, 0.14, S * 1.96, 0, -0.1, 0, scaleRgb(TIMBER, 0.7)));
    for (const [x, z] of plan) for (let i = 0; i < 6; i++) { // the hips, tile on tile
      const t = (i + 0.4) / 6.2;
      cover.push(placed(bx(0.2, 0.09, Math.hypot(L / 2, S, H) / 5.6, 0, 0, 0, body(p, 0.95, 'shingle')), x * (1 - t), H * t + 0.07, z * (1 - t), Math.atan2(x, z), Math.atan2(H, Math.hypot(L / 2, S))));
    }
    g.metal!.push(...finial(0, H, 0, Math.min(1.5, H * 0.3)));
    return finished(p, g, [], { foot: 1 });
  }
  const drop = (H * 0.5) / (S - 0.5); // the eave hangs this far under the wall's top
  const [slope, angle, mid] = [Math.hypot(S, H + drop), Math.atan2(H + drop, S), (H - drop) / 2];
  const broken = v === 2;
  const hole = (side: number) => (u: number, q: number): boolean => {
    if (!broken) return rnd(p.seed + side, Math.round(u * 60) * 7 + Math.round(q * 40) * 13) < 0.018;
    const patch = Math.sin(u * 7 + p.seed + side) + Math.sin(q * 5 + p.seed * 1.7 + side * 2) + 0.5 * Math.sin(u * 19 + q * 11);
    return patch > -0.55 + rnd(p.seed, Math.round(u * 50) + Math.round(q * 30) * 9) * 0.5;
  };
  const rafters = Math.max(3, Math.round(L / 1.15));
  const from = Math.min(L / 2 - 0.08, Math.max(0.4, p.w - 1.3)); // (the end pair at the verge; the rest clear of the gable's own breadth)
  for (let i = 0; i <= rafters; i++) for (const side of [-1, 1]) wood.push(placed(bx(0.13, 0.19, slope + 0.24, 0, 0, 0, scaleRgb(TIMBER, 0.8 + 0.25 * rnd(p.seed, i + 3))), i === 0 ? -L / 2 + 0.08 : i === rafters ? L / 2 - 0.08 : -from + ((i - 1) * from * 2) / Math.max(1, rafters - 2), mid - 0.13, (side * S) / 2, 0, side * angle));
  for (const side of [-1, 1]) {
    for (const t of [0.16, 0.5, 0.84]) wood.push(placed(bx(L - 0.02, 0.11, 0.13, 0, 0, 0, scaleRgb(TIMBER, 0.9)), 0, H - t * (H + drop) - 0.02, side * t * S, 0, side * angle)); // the purlins
    if (!broken) wood.push(placed(bx(L - 0.1, 0.05, slope - 0.05, 0, 0, 0, scaleRgb(TIMBER, 0.55)), 0, mid, (side * S) / 2, 0, side * angle)); // the boarding under the slates
    cover.push(...slates(p, L, S, H, drop, side, mat, hole(side)));
    for (const x of [-L / 2 - 0.05, L / 2 + 0.05]) if (!broken || rnd(p.seed, x + side) < 0.6) wood.push(placed(bx(0.07, 0.3, slope + 0.1, 0, 0, 0, scaleRgb(TIMBER, 1.1)), x, mid - 0.03, (side * S) / 2, 0, side * angle)); // the bargeboards
  }
  wood.push(bx(L + 0.1, 0.2, 0.16, 0, H - 0.08, 0, TIMBER));
  const caps = Math.max(3, Math.round(L / 0.62));
  for (let i = 0; i < caps; i++) { // the ridge, tile on tile
    if (broken && rnd(p.seed, i + 700) < 0.62) continue;
    const x = -L / 2 + ((i + 0.5) * L) / caps;
    for (const side of [-1, 1]) cover.push(placed(bx(L / caps + 0.05, 0.06, 0.32, 0, 0, 0, body(p, 0.78 + 0.2 * rnd(p.seed, i + 701), 'shingle')), x, H + 0.05 + (i % 2) * 0.016, side * 0.12, 0, side * angle * 0.8));
  }
  if (!broken && mat === 'shingle') for (const s of [-1, 1]) g.metal!.push(...finial((s * L) / 2, H + 0.1, 0, 0.8));
  return finished(p, g, [], { foot: 1 });
}

function tintAll(geo: THREE.BufferGeometry, c: readonly [number, number, number]): THREE.BufferGeometry {
  const n = geo.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(c, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** The lights of a rose window, `r` across its middle: a hub, a ring of eight and eight petals of old glass, seen from both sides of a wall `t` thick; `tone` the light behind them, or none: a church's ambers. */
function roseGlass(r: number, t: number, tone: Rgb | null): THREE.BufferGeometry {
  const GLASS: readonly Rgb[] = tone ? [tone, scaleRgb(tone, 0.72), scaleRgb(tone, 0.5)] : [[0.62, 0.5, 0.3], [0.62, 0.35, 0.11], [0.42, 0.1, 0.05]];
  const face = mergeFlat(([[0, 0.13], [0.13, 0.42], [0.42, 1]] as const).map(([from, to], ring) => { // the hub, the ring, the petals
    const g = new THREE.RingGeometry(r * from, r * to, 64, 1).toNonIndexed();
    const pos = g.getAttribute('position');
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i += 3) {
      const [x, y] = [0, 1].map((k) => pos.array[i * 3 + k]! + pos.array[i * 3 + 3 + k]! + pos.array[i * 3 + 6 + k]!) as [number, number];
      const petal = Math.floor((Math.atan2(y, x) / (Math.PI * 2) + 1) * 8) % 8;
      for (let v = 0; v < 3; v++) col.set(GLASS[ring === 0 ? 0 : ring === 1 ? 1 + (petal % 2) : petal % 2]!, (i + v) * 3);
    }
    return g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }));
  return mergeFlat([face.clone().translate(0, 0, t / 2), face.rotateY(Math.PI).translate(0, 0, -t / 2)]);
}

/** Its tracery, on both faces of the wall: two rings, eight mullions between them and a foil in the head of each petal. */
function roseTracery(r: number, t: number, c: Rgb): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const z = s * (t / 2);
    out.push(new THREE.TorusGeometry(r * 1.03, r * 0.085, 8, 48).translate(0, 0, z), new THREE.TorusGeometry(r * 0.42, r * 0.04, 6, 32).translate(0, 0, z), new THREE.TorusGeometry(r * 0.13, r * 0.035, 6, 20).translate(0, 0, z));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      out.push(new THREE.CylinderGeometry(r * 0.032, r * 0.032, r * 0.86, 7).translate(0, r * 0.57, 0).rotateZ(a - Math.PI / 2).translate(0, 0, z));
      out.push(new THREE.TorusGeometry(r * 0.15, r * 0.028, 5, 18).translate(0, r * 0.76, 0).rotateZ(a - Math.PI / 2 + Math.PI / 8).translate(0, 0, z));
    }
  }
  return out.map((g) => tintAll(g, c));
}

/** A gable's triangle over an end wall, mouldings up its two slopes: `v` 1 with a rose window lit from within (2026-12-23: a flat disc of one white stood for it), or the round eye of a loft. */
export function workGable(p: Prop): Piece[] {
  const [w, H, T] = [p.w, p.h, p.d * 2];
  const kind = madeOf(p);
  const g: Groups = { stone: [], wood: [], metal: [] };
  const main = (g[stuffOf(p)] ??= []);
  const extra: Piece[] = [];
  const rose = p.set?.v === 1;
  const r = rose ? Math.min(w * 0.22, H * 0.24) : Math.min(0.62, w * 0.13, H * 0.16);
  const cy = H * 0.36;
  const outline: [number, number][] = [[-w, 0], [w, 0], [0, H]];
  const eye = Array.from({ length: 20 }, (_, i): [number, number] => [Math.cos((i / 20) * Math.PI * 2) * r, cy + Math.sin((i / 20) * Math.PI * 2) * r]);
  const core = kind === 'wood' ? T * 0.72 : T;
  main.push(pierced(outline, r > 0.16 ? [eye] : [], core, body(p)));
  const [slope, angle] = [Math.hypot(w, H), Math.atan2(H, w)];
  const trim = kind === 'wood' ? g.wood! : g.stone!;
  const tone = kind === 'wood' ? scaleRgb(TIMBER, 1.1) : stone(p, 1.12);
  const inside = (x: number, y: number, half: number): boolean => Math.abs(x) + half > w * (1 - (y + 0.3) / H) || (r > 0.16 && Math.hypot(x, y - cy) < r + half + 0.2);
  for (const s of [-1, 1]) for (const [deep, wide, inset] of [[0.34, 0.16, 0.1], [0.13, 0.14, 0.26]] as const) trim.push(placed(bx(slope - inset * 2.2, wide, T + deep, 0, 0, 0, tone), (s * w) / 2 - s * inset * Math.sin(angle), H / 2 - inset * Math.cos(angle), 0, 0, 0, -s * angle)); // the raking mouldings, inside its edge
  trim.push(block(w * 2 + 0.3, 0.17, T + 0.36, 0, 0.073, 0, tone)); // (its foot a finger under the body's)
  if (kind === 'wood') {
    const n = Math.max(3, Math.round((w * 2) / 0.27));
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const x = -w + ((i + 0.5) * w * 2) / n;
      const top = H * (1 - (Math.abs(x) + w / n) / w) - 0.05;
      const runs: [number, number][] = Math.abs(x) < r + w / n ? [[0.16, cy - r - 0.06], [cy + r + 0.06, top]] : [[0.16, top]];
      for (const [lo, hi] of runs) if (hi - lo > 0.1) g.wood!.push(bx((w * 2) / n - 0.02, hi - lo, 0.035, x, (lo + hi) / 2, s * (T / 2 + 0.012 + (i % 2) * 0.012), body(p, 0.74 + rnd(p.seed, i * 11 + s) * 0.46, 'wood')));
    }
  } else if (kind === 'stone') g.stone!.push(...proudStones(p, w * 2, 0.16, H, T, 0.3, { clear: inside }));
  if (r > 0.16) trim.push(...framed([...eye, eye[0]!].reverse(), T, 0.15, tone, 0));
  if (rose) {
    g.glow = [roseGlass(r, 0.12, p.set?.glow ? glowOf(p) : null).translate(0, cy, 0)];
    trim.push(...roseTracery(r, 0.16, body(p, 1.12)).map((x) => x.translate(0, cy, 0)));
    extra.push({ mat: 'glow', light: p.set?.glow ? 'sigil' : 'window', at: [0, cy, p.d + 0.5], glass: [0, cy, p.d + 0.07] });
  } else if (r > 0.16) trim.push(bx(0.07, r * 2, 0.1, 0, cy, 0, tone), bx(r * 2, 0.07, 0.08, 0, cy, 0, tone));
  return finished(p, g, extra, { foot: 1 });
}

/** A lintel or an entablature: a beam in two faces, a frieze in panels and its cornice on small blocks, a line of the realm's script along the frieze where its place glows. Of wood: a beam, pegged and strapped. */
export function workLintel(p: Prop): Piece[] {
  const off = offLevel(p);
  const [L, T, H] = [p.w * 2, p.d * 2 + (p.seed % 5) * 0.012, p.h];
  const kind = madeOf(p);
  const g: Groups = { stone: [], metal: [] };
  const main = (g[stuffOf(p)] ??= []);
  if (kind === 'wood' || kind === 'metal') {
    main.push(block(L, H * 0.9 + off * 2, T, 0, H * 0.45 - off, 0, body(p, 0.95)), block(L * 1.02, H * 0.12, T * 1.14, 0, H * 0.94, 0, body(p, 1.12)));
    const n = Math.max(2, Math.round(L / 2.6));
    for (let i = 0; i <= n; i++) g.metal!.push(bx(0.12, H * 0.86, T + 0.05, -L / 2 + 0.2 + (i * (L - 0.4)) / n, H * 0.44, 0, IRON), ...[0.24, 0.62].map((y) => bx(0.06, 0.06, T + 0.1, -L / 2 + 0.2 + (i * (L - 0.4)) / n, H * y, 0, scaleRgb(IRON, 1.5))));
  } else {
    main.push(block(L, H * 0.2 + off * 2, T * 0.94, 0, H * 0.1 - off, 0, body(p, 0.88)), block(L * 1.004, H * 0.16, T, 0, H * 0.28, 0, body(p, 0.98)), block(L * 1.008, H * 0.05, T * 1.08, 0, H * 0.375, 0, body(p, 1.14))); // the beam, in two faces, and the fillet over it
    main.push(block(L * 0.998, H * 0.32, T * 0.97, 0, H * 0.55, 0, body(p, 0.9)));
    main.push(block(L * 1.012, H * 0.09, T * 1.12, 0, H * 0.75, 0, body(p, 1.02)), block(L * 1.03, H * 0.12, T * 1.26, 0, H * 0.86, 0, body(p, 1.12)), block(L * 1.016, H * 0.09, T * 1.16, 0, H * 0.955, 0, body(p, 1.2)));
    const every = Math.max(0.5, H * 0.62);
    if (H > 0.5) {
      main.push(...dentils(L, H * 0.68, T * 0.97, body(p, 1.04), { every: every / 3.2, h: H * 0.08, d: T * 0.05 }));
      const n = Math.max(1, Math.floor(L / every / 1.5));
      if (!p.set?.glow) for (let i = 0; i < n; i++) for (const q of [-1, 0, 1]) main.push(bx(every * 0.1, H * 0.24, T * 0.97 + 0.09, (i - (n - 1) / 2) * (L / n) + q * every * 0.15, H * 0.52, 0, body(p, 1.08)));
    }
  }
  for (const q of Object.values(g).flat()) q.translate(0, off, 0); // (and its foot as far below its level: on what bears it)
  if (p.set?.glow) { // a line of the realm's script cut along its frieze, on both faces, where its place glows (2026-12-14: kept, and cut by hand)
    const size = Math.min(0.4, H * 0.22);
    g.rune = [-1, 1].map((s) => engrave(run(scriptOf(regionAt(p.x, p.z)?.id), p.seed + s, -L / 2 + size, H * (kind === 'stone' ? 0.54 : 0.38), L / 2 - size, H * (kind === 'stone' ? 0.52 : 0.36), size), faceZ(s * (T / 2) * (kind === 'stone' ? 0.97 : 1), s), glowOf(p)));
  }
  return finished(p, g, [], { foot: 1 });
}

/** The span of an arch, stood on two piers: `p.w` its half breadth, `p.h` its height from the springing; the opening is 0.72 of the breadth. */
export function workArchSpan(p: Prop): Piece[] {
  const off = offLevel(p);
  const [W, T, H] = [p.w, p.d * 2 + (p.seed % 5) * 0.012, p.h];
  const r = W * 0.72;
  const ring = Math.max(0.45, W * 0.12);
  const parts: THREE.BufferGeometry[] = [];
  const n = 15;
  for (let i = 0; i < n; i++) { // the voussoirs, every other a finger proud: they lap (2026-12-22: and their faces were one plane)
    const phi = ((i + 0.5) / n) * Math.PI;
    const key = i === (n - 1) / 2;
    const tall = ring * (key ? 1.3 : i % 2 ? 1.1 : 1);
    parts.push(box(((Math.PI * (r + ring / 2)) / n) * 1.03, tall, T + (key ? 0.24 : (i % 2) * 0.07), 0, 0, 0, body(p, key ? 1.2 : 0.92 + 0.14 * rnd(p.seed, i))).rotateZ(phi - Math.PI / 2).translate(Math.cos(phi) * (r + tall / 2), Math.sin(phi) * (r + tall / 2), 0));
  }
  for (const s of [-1, 1]) parts.push(tintAll(new THREE.TorusGeometry(r + ring * 1.16, Math.min(0.12, ring * 0.16), 5, 28, Math.PI).translate(0, 0, s * (T * 0.45)), body(p, 1.14))); // the moulding about them, on either face
  const rows = 7;
  for (let k = 0; k < rows; k++) { // the spandrels, in courses, behind the ring
    const [y0, y1] = [(k * r) / rows, ((k + 1) * r) / rows];
    const cut = Math.sqrt(Math.max(0, r * r - y0 * y0)) + ring * 0.4;
    if (W - cut > 0.1) for (const s of [-1, 1]) parts.push(block(W - cut - 0.02, y1 - y0, T * 0.9 + (k % 2) * 0.03, (s * (W + cut - 0.02)) / 2, (y0 + y1) / 2, 0, body(p, 0.84 + 0.12 * rnd(p.seed, k * 2 + s + 30))));
  }
  for (const s of [-1, 1]) parts.push(block(W - r + 0.16, 0.2 + off, T * 1.12, s * (r + (W - r) / 2 - 0.04), 0.1 - off / 2, 0, body(p, 1.14)), block(W - r + 0.06, 0.12, T * 1.04, s * (r + (W - r) / 2), 0.26, 0, body(p, 1.04))); // what it springs from
  const top = r + ring * 0.7;
  if (H > top + 0.34) {
    parts.push(block(W * 2 + 0.08, H - top - 0.3, T * 0.9, 0, top + (H - top - 0.3) / 2, 0, body(p, 0.92))); // (2026-12-12: with less than its coping's height over the ring, this was a block of negative height)
    parts.push(...dentils(W * 2, H - 0.4, T * 0.9, body(p, 1.06), { every: 0.5, h: 0.18, d: T * 0.06 }));
  }
  if (H > top) parts.push(block(W * 2.06, Math.min(0.3, H - top) * 0.55, T * 1.16, 0, H - Math.min(0.3, H - top) * 0.72, 0, body(p, 1.04)), block(W * 2.1, Math.min(0.3, H - top) * 0.46, T * 1.24, 0, H - Math.min(0.3, H - top) * 0.23, 0, body(p, 1.18)));
  for (const q of parts) q.translate(0, off, 0);
  const g: Groups = { [stuffOf(p)]: parts };
  if (p.set?.glow) g.rune = [-1, 1].map((s) => engrave(at(glyph(scriptOf(regionAt(p.x, p.z)?.id), p.seed), 0, r + ring * 0.62, ring * 0.8), faceZ(s * (T / 2 + 0.12), s), glowOf(p))); // its keystone's sign, cut in it (2026-12-14: kept)
  return finished(p, g, [], { foot: 1 });
}

/** Steps up a mound's slope: `2 p.w` wide, `2 p.d` the run (the land's own slope), `p.h` the rise, its foot toward +z; cheeks at its sides. */
export function workStair(p: Prop): Piece[] {
  const [W, D, H] = [p.w * 2, p.d * 2, p.h];
  const land = (x: number, z: number): number => surface(p.x + x * Math.cos(p.yaw) + z * Math.sin(p.yaw), p.z - x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) - p.y;
  const laid = Math.abs(land(0, D / 2)) < 0.5 && Math.abs(land(0, -D / 2) - H) < 0.5; // (on its bank, and not a stair on show)
  /** The height of the tread from `a` to `b` of the way down: over the land's highest under it, which rises within the tread itself and, about a round mound or pit, across it (2026-12-22: laid by the slope at its middle, half of every tread was in the turf, and at the pit of the Winged Lions the ends of all of them). */
  const tread = (a: number, b: number): number => {
    const planned = Math.max(H * (1 - ss(a)), H * (1 - ss(b)));
    if (!laid) return planned + PROUD;
    let h = -Infinity;
    for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) for (const t of [a, (a + b) / 2, b]) h = Math.max(h, land(x * W, -D / 2 + t * D));
    return Math.min(planned + 0.6, Math.max(planned - 0.3, h)) + PROUD;
  };
  const n = Math.max(3, Math.ceil(Math.abs(H) / 0.19)); // (2026-12-12: by the rise either way; a stair that goes down had three steps, each over a metre high)
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const h = tread(k / n, (k + 1) / n);
    const odd = k % 2; // (2026-12-22: every other a little narrower and shallower: they lap, and their sides and feet were one plane)
    const foot = Math.min(-0.5, h - 0.5) + odd * 0.03; // half a metre under the ground, or under the step where the stair goes down (2026-12-12: a step below -0.5 m was a box of negative height, drawn inside out)
    const z = -D / 2 + ((k + 0.5) * D) / n;
    parts.push(block(W - odd * 0.03, h - foot, D / n + 0.02, 0, (h + foot) / 2, z, stone(p, 1.2 + 0.08 * odd)));
    const slabs = Math.max(1, Math.round(W / 1.5)); // its tread in slabs, each nosed over the riser and worn at the middle of the way
    for (let i = 0; i < slabs; i++) {
      const worn = 1.42 + 0.26 * rnd(p.seed, k * 7 + i) + 0.14 * (1 - Math.abs((i + 0.5) / slabs - 0.5) * 2);
      const w = (W - 0.06) / slabs;
      parts.push(bx(w - 0.015, 0.06, D / n + 0.05, (i + 0.5) * w - W / 2 + 0.03, h + 0.004 + odd * 0.01 + 0.005 * rnd(p.seed, k * 5 + i + 40), z + 0.03, stone(p, worn)));
    }
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { // the cheeks, stepped
    const h = tread(k / 3, (k + 1) / 3) + 0.4;
    const foot = Math.min(-0.5, h - 1.1);
    const [x, z] = [s * (W / 2 + 0.25), -D / 2 + ((k + 0.5) * D) / 3];
    parts.push(block(0.5, h - foot, D / 3, x, (h + foot) / 2, z, stone(p, 1.05)));
    parts.push(bx(0.6, 0.12, D / 3 + 0.05, x, h + 0.03, z, stone(p, 1.4))); // its coping, and a ball on the lowest and the highest
    if (k !== 1) parts.push(bx(0.34, 0.14, 0.34, x, h + 0.14, z, stone(p, 1.2)), sp(0.2, x, h + 0.36, z, stone(p, 1.34), 1, 1, 1, 10));
  }
  return finished(p, { stone: parts }, [], { foot: 1 });
}

/** A floor laid on the level, a hand proud of the ground: slabs in courses about a panel turned the other way, some sunk and some cracked across, within a kerb; or boards. */
export function workFloor(p: Prop): Piece[] {
  const [W, D] = [p.w * 2, p.d * 2];
  const mat = stuffOf(p, 'slab');
  const g: Groups = { [mat]: [block(W - 0.03, 0.2, D - 0.03, 0, 0, 0, body(p, 0.5, 'slab'))] };
  const main = g[mat]!;
  const extra = p.set?.lit ? [lightAt(p.set.lit, 0, 1.2, 0)] : [];
  if (mat === 'wood') {
    const n = Math.max(2, Math.round(D / 0.3));
    for (let i = 0; i < n; i++) {
      const cut = (0.25 + 0.5 * rnd(p.seed, i)) * W;
      for (const [x, w] of [[-W / 2 + cut / 2, cut], [-W / 2 + cut + (W - cut) / 2, W - cut]] as const) main.push(bx(w - 0.02, 0.05, D / n - 0.02, x, 0.115 + 0.012 * rnd(p.seed, i * 3 + (x > 0 ? 1 : 2)), -D / 2 + ((i + 0.5) * D) / n, body(p, 0.7 + 0.4 * rnd(p.seed, i * 5 + (x > 0 ? 3 : 4)), 'wood')));
    }
    return finished(p, g, extra, { foot: 1 });
  }
  const kerb = Math.min(0.34, W * 0.06, D * 0.06);
  for (const s of [-1, 1]) for (const [len, across, turn] of [[W, D, false], [D, W, true]] as const) {
    const n = Math.max(1, Math.round(len / 1.7));
    for (let i = 0; i < n; i++) {
      const [at, off] = [-len / 2 + ((i + 0.5) * len) / n, s * (across / 2 - kerb / 2)];
      const long = len / n - 0.02 - (turn && (i === 0 || i === n - 1) ? kerb : 0);
      const mid = turn && i === 0 ? at + kerb / 2 : turn && i === n - 1 ? at - kerb / 2 : at;
      main.push(bx(turn ? kerb : long, 0.14, turn ? long : kerb, turn ? off : mid, 0.085 + 0.008 * rnd(p.seed, i + (turn ? 30 : 60)), turn ? mid : off, body(p, 1.02 + 0.16 * rnd(p.seed, i * 3 + (turn ? 5 : 7)), 'slab')));
    }
  }
  const [iw, id] = [W - kerb * 2 - 0.03, D - kerb * 2 - 0.03];
  const [nx, nz] = [Math.max(1, Math.round(iw / 1.25)), Math.max(1, Math.round(id / 1.25))];
  const [cw, cd] = [iw / nx, id / nz];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const salt = i * 31 + j * 7;
    const [x, z] = [-iw / 2 + (i + 0.5) * cw, -id / 2 + (j + 0.5) * cd];
    const y = 0.092 + 0.02 * rnd(p.seed, salt) - (rnd(p.seed, salt + 1) < 0.07 ? 0.03 : 0);
    const c = (q: number): Rgb => body(p, (0.7 + 0.22 * rnd(p.seed, salt + 2) + 0.1 * ((i + j) % 2)) * q, 'slab');
    if (rnd(p.seed, salt + 3) < 0.16) { // one cracked across
      const cut = 0.3 + 0.4 * rnd(p.seed, salt + 4);
      main.push(placed(bx(cw * cut - 0.03, 0.08, cd - 0.02, 0, 0, 0, c(1)), x - cw / 2 + (cw * cut) / 2, y, z, 0, 0, 0.008), placed(bx(cw * (1 - cut) - 0.02, 0.08, cd - 0.02, 0, 0, 0, c(0.9)), x - cw / 2 + cw * cut + (cw * (1 - cut)) / 2, y - 0.012, z, 0.01, 0.01));
    } else main.push(bx(cw - 0.02, 0.08, cd - 0.02, x, y, z, c(1)));
  }
  return finished(p, g, extra, { foot: 1 });
}
