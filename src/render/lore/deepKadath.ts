/**
 * The way from Ulthar to unknown Kadath ("The Dream-Quest of Unknown Kadath", "The Cats of Ulthar"; 2026-12-12). The tale's own things,
 * room by room: Ulthar's "old peaked roofs and overhanging upper stories and numberless chimney-pots", and its cats on every wall; the
 * temple of the Elder Ones, a round tower of ivied stone on the town's height; Dylath-Leen's "thin angular towers" of black basalt and
 * the black galleys of the men of Leng at its wharves, their masts riding at anchor; the cold plateau and its "windowless" stone
 * monastery, where the High Priest Not To Be Described sits in yellow silk on a throne of gold under a dome; the vaults of Zin and the
 * city of the Gugs, its "cyclopean round towers" and the tower of Koth, where the steps are a giant's; and on Kadath the onyx castle of
 * the Great Ones, "towers on towers", whose throne-room is closed by the throne itself, a cliff of onyx between towers lost among the stars.
 * Render only.
 */

import type { CatCoat } from '../../data/lifeModels';
import { globeLamp, shipLantern } from '../lampForms';
import { lifeShown } from '../models/lifeLoad';
import { roomLife } from '../roomLives';
import type { RoomOwnFn, RoomCtx } from '../roomOwn';
import type { Rgb } from '../palette';
import { scaleRgb } from '../palette';
import { ball, cube, cyl, frame, lathe, limb, rnd, stand, type Frame, type G } from './deepKit';
import { throne } from './deepFigures';
import { beyond, clearOfWays, crown, freeOf, nearStand, plinth, takeSpot, wallSpots, type Sky } from './deepSkyline';
import { levelSpot, wallFoot } from '../ruinTops';
import { onTop } from '../ruinWay';

const ONYX: Rgb = [0.24, 0.23, 0.29];
const GOLD: Rgb = [1.15, 0.86, 0.36];
const LAMP: Rgb = [1.1, 0.78, 0.42];
const SILK: Rgb = [0.95, 0.78, 0.22];
const TOWN: Sky = { form: 'gable', stone: [0.72, 0.62, 0.5], cap: [0.36, 0.3, 0.32], lamp: LAMP, lamps: 0.35, tall: [3, 6], every: 4.8 };
const BASALT: Sky = { form: 'basalt', stone: [0.26, 0.26, 0.3], cap: [0.18, 0.18, 0.22], lamp: LAMP, lamps: 0.2, tall: [4, 11], every: 4.6 };
const ROCK: Sky = { form: 'fang', stone: [0.42, 0.4, 0.42], tall: [2, 7], every: 4 };
const GUG: Sky = { form: 'round', stone: [0.36, 0.34, 0.33], cap: [0.26, 0.25, 0.25], tall: [5, 12], every: 6, wide: 1.4 };
const CASTLE: Sky = { form: 'basalt', stone: ONYX, cap: GOLD, lamp: LAMP, lamps: 0.5, tall: [5, 14], every: 5 };

/** A cat of Ulthar, sitting, about 0.5 m: built at the origin facing +z. Some have their eyes alight. */
function cat(k: number): { body: G[]; eyes: G[] } {
  const c = scaleRgb(rnd(k, 1) < 0.4 ? [0.1, 0.09, 0.1] : rnd(k, 1) < 0.7 ? [0.62, 0.4, 0.2] : [0.5, 0.48, 0.46], 0.9 + rnd(k, 2) * 0.2);
  const tail = rnd(k, 3) > 0.5 ? 1 : -1;
  const body = [
    ball(0.15, 0, 0.16, 0, c, 1, [0.9, 1.1, 1.3]),
    ball(0.11, 0, 0.36, 0.08, c, 1, [1, 1.1, 0.95]),
    limb([-0.06, 0.42, 0.06], [-0.07, 0.52, 0.06], 0.035, 0.005, c, 4),
    limb([0.06, 0.42, 0.06], [0.07, 0.52, 0.06], 0.035, 0.005, c, 4),
    limb([0, 0.05, -0.15], [tail * 0.2, 0.04, -0.05], 0.03, 0.02, c, 4),
    limb([tail * 0.2, 0.04, -0.05], [tail * 0.22, 0.05, 0.15], 0.02, 0.015, c, 4),
  ];
  const eyes = rnd(k, 4) < 0.45 ? [-1, 1].map((s) => ball(0.02, s * 0.045, 0.38, 0.17, [1.2, 1, 0.4], 0)) : [];
  return { body, eyes };
}

const WALL_SUNK = 0.04; // metres `wallFoot` is under the wall's top, for what is built into it: a cat sits on it
const CAT_ROOM = 0.42; // metres about it that a cat on a wall has level, its tail and its stretched forepaws with it
const LANE_COATS: readonly CatCoat[] = ['striped', 'black', 'yellow', 'grey', 'black', 'white', 'striped'];
const LANE_CATS = ['sit', 'sit', 'lie', 'sit', 'stand'] as const;

/** Cats on the tops of the walls, turned toward the room's middle and whoever is in it, or lying along them: alive (render/roomLives.ts), or these still shapes where the living are not drawn. */
function cats(x: RoomCtx, f: Frame, n: number, seed: number): void {
  for (const { u, v, side, k } of wallSpots(x, f, 'lrfn', 3.2, seed).filter((_, i) => rnd(seed, i) < 0.6).slice(0, n)) {
    const yaw = Math.atan2(-u, -v) + (rnd(k, 5) - 0.5) * 0.8;
    if (lifeShown('cat')) {
      const pose = LANE_CATS[Math.floor(rnd(k, 6) * LANE_CATS.length)];
      const along = (side === 'l' || side === 'r' ? 0 : Math.PI / 2) + (rnd(k, 7) < 0.5 ? Math.PI : 0);
      const at = levelSpot(x, side, u, v, CAT_ROOM, (a, b) => !nearStand(x, a, b) && clearOfWays(x, a, b));
      if (!at) continue;
      takeSpot(x, at.u, at.v);
      roomLife(x, 'cat', at.u, wallFoot(x, at.u, at.v, CAT_ROOM) + WALL_SUNK, at.v, pose === 'lie' ? along : yaw, { minds: 'nothing', pose, size: 0.92 + rnd(k, 2) * 0.24, coat: LANE_COATS[Math.floor(rnd(k, 1) * LANE_COATS.length)] });
      continue;
    }
    const one = cat(k);
    const y = wallFoot(x, u, v, 0.3) + 0.02;
    takeSpot(x, u, v);
    f.put('wall', one.body.map((g) => onTop(stand(g, u, y, v, yaw, 1.2))));
    f.put('glow', one.eyes.map((g) => onTop(stand(g, u, y, v, yaw, 1.2))));
  }
}

/** A black galley of Leng riding at anchor beyond a side wall: hull, its oars shipped, one mast with its sail furled, rolling slowly. */
function galley(x: RoomCtx, f: Frame, side: 1 | -1, v: number, k: number): void {
  const u = side * (f.half + 7 + rnd(k, 1) * 3);
  if (!freeOf(x, u, v, 5)) return;
  const hull = [0.08, 0.07, 0.09] as Rgb;
  const parts: G[] = [cube(3.2, 3, 16, u, 1.5 - 1, v, hull), cube(2.6, 2.4, 3, u, 3.6 - 1, v + 7.4, scaleRgb(hull, 1.2)), cube(2.2, 1.6, 2, u, 3.3 - 1, v - 7.6, scaleRgb(hull, 1.2))];
  for (let i = -5; i <= 5; i++) parts.push(limb([u - side * 1.5, 1.6, v + i * 1.2], [u - side * 3.6, -0.2, v + i * 1.2 + 0.4], 0.07, 0.05, [0.2, 0.16, 0.12], 4)); // the oars, run out on the side toward the wall
  const mastTop: [number, number, number] = [u, 15, v];
  parts.push(limb([u, 0.6, v], mastTop, 0.24, 0.14, [0.16, 0.12, 0.1], 6), limb([u, 12.5, v - 4], [u, 12.5, v + 4], 0.12, 0.1, [0.16, 0.12, 0.1], 5), cube(0.7, 0.9, 7.4, u, 12, v, [0.12, 0.1, 0.12])); // the mast, its yard, the furled black sail
  f.put('wall', parts, { pivot: [u, 0, v], axis: [0, 0, 1], swing: 0.035, rate: 0.35 + rnd(k, 2) * 0.1, phase: k });
  const roll = { pivot: [u, 0, v] as const, axis: [0, 0, 1] as const, swing: 0.035, rate: 0.35 + rnd(k, 2) * 0.1, phase: k };
  f.put('wall', [limb([u, 3.6, v + 8.6], [u, 5.3, v + 8.6], 0.06, 0.05, hull, 5), limb([u, 5.25, v + 8.6], [u, 5.4, v + 9.1], 0.05, 0.04, hull, 5)], roll);
  x.hang(shipLantern(1.6), [u, 5.38, v + 9.05], roll, 0, { power: 0 }); // a lantern at the stern, too far off to light anything here
}

/** The temple of the Elder Ones beyond the far wall: a round tower of ivied stone. */
function elderTemple(x: RoomCtx, f: Frame): void {
  const z = f.half + 9;
  if (!freeOf(x, 0, z, 7)) return;
  const stone: Rgb = [0.66, 0.62, 0.54];
  f.put('wall', [cyl(6, 5.4, 30.6, 0, -6, z, stone, 18), cyl(6.4, 6.4, 1.2, 0, 24, z, scaleRgb(stone, 0.85), 18), cyl(5.8, 0.6, 7, 0, 25.2, z, [0.36, 0.3, 0.3], 18)]);
  for (let i = 0; i < 5; i++) f.put('glow', cube(0.7, 1.4, 0.5, 0, 0, 0, LAMP).rotateY(0.6 - i * 1.3).translate(Math.sin(i * 1.3 - 0.6) * 5.5, 12 + i * 2.6, z - Math.cos(i * 1.3 - 0.6) * 5.5)); // its narrow windows, lit (2026-12-22: turned where each is, not about the room's middle, which flung them and the ivy out into the air)
  for (let i = 0; i < 40; i++) { // the ivy, in clumps over its face
    const [a, y] = [-1.6 + rnd(i, 1) * 3.2, -1 + rnd(i, 2) * 22];
    const r = 5.7 - (y + 6) * 0.018;
    f.put('cloth', ball(0.8 + rnd(i, 3) * 0.9, 0, 0, 0, [0.16 + rnd(i, 4) * 0.08, 0.26 + rnd(i, 5) * 0.1, 0.12], 1, [1.2, 1, 0.5]).rotateY(-a).translate(Math.sin(a) * r, y, z - Math.cos(a) * r));
  }
}

/** The dome of Leng's monastery: ribs from the walls as they stand to a boss high over the hall, and the High Priest's yellow silk hung from it. */
function lengDome(x: RoomCtx, f: Frame): void {
  const h = f.half;
  const apex = 26;
  const ribs = 10;
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * Math.PI * 2 + Math.PI / ribs;
    const reach = h / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); // to the wall, square to the room
    const [u, v] = [Math.cos(a) * reach, Math.sin(a) * reach];
    if (!clearOfWays(x, u, v, 3.6)) continue; // (no rib comes down in a doorway)
    const near = Math.hypot(u, v);
    const parts: G[] = [];
    const foot = wallFoot(x, u, v, 0.55) - 0.06;
    takeSpot(x, u, v);
    let prev: [number, number, number] = [u, foot, v];
    for (let j = 1; j <= 8; j++) {
      const t = j / 8;
      const r = near * Math.cos(t * Math.PI / 2) + 1.2 * t;
      const p: [number, number, number] = [Math.cos(a) * r, foot + (apex - foot) * Math.sin(t * Math.PI / 2), Math.sin(a) * r];
      parts.push(limb(prev, p, 0.55 - t * 0.2, 0.55 - (t + 0.12) * 0.2, j % 3 === 0 ? scaleRgb(GOLD, 0.6) : ONYX, 6));
      prev = p;
    }
    f.put('wall', parts.map(onTop));
  }
  f.put('wall', [cyl(2.2, 1.6, 1.6, 0, apex - 0.4, 0, scaleRgb(GOLD, 0.7), 12), ball(1.2, 0, apex + 1.2, 0, scaleRgb(GOLD, 0.8), 1)]); // the boss where they meet
  // the yellow silk: long veils hung from a ring under the boss, swaying apart and together
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const [u, v] = [Math.cos(a) * 2.2, Math.sin(a) * 2.2];
    const len = 9 + rnd(i, 1) * 4;
    const veil = cube(1.6, len, 0.06, 0, -len / 2, 0, scaleRgb(SILK, 0.85 + rnd(i, 2) * 0.2)).rotateY(-a + Math.PI / 2).translate(u, apex - 0.36, v);
    f.put('cloth', veil, { pivot: [u, apex - 0.36, v], axis: [-Math.sin(a), 0, Math.cos(a)], swing: 0.05, rate: 0.4 + i * 0.03, phase: i * 0.8 });
  }
  f.put('wall', limb([0, apex - 0.36, 0], [0, 14, 0], 0.05, 0.05, scaleRgb(GOLD, 0.5), 4), { pivot: [0, apex - 1, 0], axis: [1, 0, 0], swing: 0.03, rate: 0.5 }); // the lamp's chain
  x.hang(globeLamp(2.6, SILK, GOLD), [0, 14.02, 0], { pivot: [0, apex - 1, 0], axis: [1, 0, 0], swing: 0.03, rate: 0.5 }, 0, { power: 0 }); // and the lamp the priest's monks keep lit
  f.light('fire', 0, 12.6, 0, 0); // its light on the silk and the floor: a fire's, from so high
}

/** The onyx castle on Kadath beyond the throne-room's far wall: the throne, a cliff of onyx between towers lost among the stars. */
function kadath(x: RoomCtx): void {
  const f = frame(x);
  const h = f.half;
  plinth(f, 46, 36, scaleRgb(ONYX, 0.9));
  for (let t = 0; t < 4; t++) f.put('wall', cube(26 - t * 4, 1.4, 4, 0, 6.6 + t * 1.4 + 0.7, h + 3 + t * 2.4 + 2, scaleRgb(ONYX, 1.05 + t * 0.05))); // the steps up to it
  const tz = h + 22;
  f.put('wall', throne(ONYX, 40).map((g) => stand(g, 0, 6.6 + 5.6, tz, Math.PI)));
  for (const s of [-1, 1]) { // great braziers of gold at the steps' foot, the light the throne is seen by
    const [bx, bz] = [s * 10, h + 1.6];
    f.put('wall', [cyl(0.7, 0.5, 1.6, bx, 6.55, bz, scaleRgb(GOLD, 0.6), 8), lathe([[0.45, 0], [0.88, 0.12], [1.2, 0.42], [1.3, 0.66], [1.37, 0.7], [1.33, 0.77], [1.2, 0.72], [1.05, 0.45], [0, 0.3]], bx, 8.1, bz, GOLD, 22)]);
    f.bowl(bx, 8.85, bz, 1.12);
  }
  f.put('wall', [cube(2.2, 2.2, 1, -6.8, 6.6 + 5.6 + 12.2, tz - 6, GOLD), cube(2.2, 2.2, 1, 6.8, 6.6 + 5.6 + 12.2, tz - 6, GOLD)]); // gold on its arms' ends
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { // towers on towers: three each side, stepping back and up
    const [tx, z, tall] = [s * (14 + i * 6), h + 10 + i * 7, 46 + i * 14 - (s > 0 ? 6 : 0)];
    const w = 6 - i * 0.8;
    f.put('wall', [cube(w, tall, w, tx, -6 + tall / 2, z, scaleRgb(ONYX, 0.9 + i * 0.05)), cube(w * 1.25, 1.4, w * 1.25, tx, tall - 7, z, scaleRgb(GOLD, 0.55)), cube(w * 0.6, 9, w * 0.6, tx, tall - 1.5, z, ONYX), cube(w * 0.24, 6, w * 0.24, tx, tall + 4.5, z, ONYX)]);
    for (let j = 0; j < 6; j++) f.put('glow', cube(0.6, 1.6, 0.3, tx + (rnd(i * 9 + j, s + 3) - 0.5) * w * 0.6, Math.min(10 + j * 6.4 + rnd(j, i) * 3, tall - 9 - j * 0.7), z - w / 2 - 0.05, LAMP)); // its windows, lit
    const arm: [number, number, number] = [tx - s * (w / 2 + 2.4), tall - 10, z - w / 2];
    f.put('wall', limb([tx - s * w / 2, tall - 10, z - w / 2], arm, 0.3, 0.2, scaleRgb(GOLD, 0.55), 5));
    f.put('wall', limb(arm, [arm[0], arm[1] - 5, arm[2]], 0.06, 0.06, scaleRgb(GOLD, 0.5), 4), { pivot: arm, axis: [1, 0, 0], swing: 0.04, rate: 0.45 + i * 0.07, phase: i + s });
    x.hang(globeLamp(4.5, SILK, scaleRgb(GOLD, 0.6)), [arm[0], arm[1] - 5, arm[2]], { pivot: arm, axis: [1, 0, 0], swing: 0.04, rate: 0.45 + i * 0.07, phase: i + s }, 0, { power: 0, halo: 2.4 }); // a lamp on its chain from the tower's arm
  }
  crown(x, f, { ...CASTLE, walls: 'lrn', tall: [5, 14] }, 51);
  beyond(x, f, { ...CASTLE, walls: 'lrn', tall: [20, 44], wide: 2.6 }, 6, 5, 26, 53);
}

const place = (sky: Sky, o: Partial<Sky> = {}, far = 3, extra?: (x: RoomCtx, f: Frame) => void): RoomOwnFn => (x) => {
  const f = frame(x);
  extra?.(x, f);
  crown(x, f, { ...sky, ...o }, x.r.index * 7 + 11);
  beyond(x, f, { ...sky, ...o, tall: [sky.tall[1] * 2.2, sky.tall[1] * 4], wide: (sky.wide ?? 1) * 2 }, far, 5, 24, x.r.index * 5 + 7);
};

const ulthar = (o: Partial<Sky> = {}, n = 5, extra?: (x: RoomCtx, f: Frame) => void): RoomOwnFn => place(TOWN, o, 3, (x, f) => { cats(x, f, n, x.r.index + 1); extra?.(x, f); });

export const KADATH_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'ulthar_kadath/ulthar_gate': ulthar({}, 3),
  'ulthar_kadath/ulthar': ulthar({ tall: [3, 7] }, 9),
  'ulthar_kadath/cats_lane': ulthar({}, 8),
  'ulthar_kadath/elder_temple': ulthar({ walls: 'lrn' }, 4, elderTemple),
  'ulthar_kadath/docks': ulthar({}, 4, (x, f) => galley(x, f, -1, 0, 1)),
  'ulthar_kadath/wharf': ulthar({}, 3, (x, f) => { galley(x, f, 1, -3, 2); galley(x, f, -1, 4, 3); }),
  'ulthar_kadath/galleys': place(BASALT, { tall: [3, 8] }, 2, (x, f) => { galley(x, f, 1, -2, 4); galley(x, f, -1, 3, 5); }),
  'ulthar_kadath/dylath_leen': place(BASALT, { tall: [6, 16], every: 3.8 }, 5),
  'ulthar_kadath/road': place(ROCK, {}, 3),
  'ulthar_kadath/leng_climb': place(ROCK, { tall: [3, 9] }, 3),
  'ulthar_kadath/leng': (x) => { const f = frame(x); lengDome(x, f); beyond(x, f, { ...ROCK, tall: [10, 22], wide: 2 }, 6, 5, 22, 61); },
  'ulthar_kadath/monastery': place({ ...BASALT, tall: [2, 5], wide: 1.8 }, {}, 2),
  'ulthar_kadath/zin_steps': place(ROCK, { tall: [3, 9] }, 2),
  'ulthar_kadath/zin': place(ROCK, { tall: [4, 12], wide: 1.3 }, 3),
  'ulthar_kadath/gug_city': place(GUG, { tall: [8, 18] }, 5),
  'ulthar_kadath/koth': place(GUG, { tall: [6, 14] }, 2),
  'ulthar_kadath/koth_top': place(GUG, {}, 3),
  'ulthar_kadath/zin_span': place(ROCK, { tall: [3, 10] }, 5),
  'ulthar_kadath/kadath_climb': place(CASTLE, { tall: [3, 9] }, 3),
  'ulthar_kadath/kadath': kadath,
};
