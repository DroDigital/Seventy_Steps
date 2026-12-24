/**
 * The cellars of the château of the Comtes de C— ("The Alchemist", 1908; 2026-12-12): the castle's "fallen towers", the trap-door in
 * its deserted wing and the stone stair down into the "nitrous" passages, and at their end the laboratory of Charles Le Sorcier, son
 * of the wizard Michel Mauvais whom the count burned: the athanor whose fire had never gone out in six hundred years, the alembics and
 * the phials of the elixir of life, the heaps of gold, the books, the stuffed beast hung from the vault as every alchemist's was. The
 * set pieces (`SHAPES`) and the rooms' own builders (`ROOMS`). Render only.
 */

import { fireMouth } from '../fireBodies';
import { bowlFire, candleFire } from '../fireSpot';
import { fitWallPatch, wallWash } from '../wallWash';
import * as THREE from 'three';
import type { RoomOwnFn } from '../roomOwn';
import type { Rgb } from '../palette';
import { tint } from '../meshKit';
import { BONE, BRASS, GILT, IRON, OAK, RUST, SOOT, NITRE, bx, chain, cone, cy, disc, gather, k, lathe, lit, loc, lying, merged, mix, mover, ring, rnd, sp, spike, tube, laneWalls, laneEnds, stairAt, type G, type Loc, type Frame } from './lairsAKit';
import { blot, bones, candle, cobweb, shackle, skull } from './lairsAParts';
import type { ShapeFn } from './types';

const COPPER: Rgb = [0.62, 0.36, 0.22];
const VERDIGRIS: Rgb = [0.34, 0.5, 0.42];
const BRICK: Rgb = [0.5, 0.3, 0.22];
const ELIXIR: Rgb = [0.92, 0.7, 0.26]; // the draught: amber, as the phial he threw
const PARCH: Rgb = [0.78, 0.7, 0.52];
const HERB: Rgb = [0.36, 0.38, 0.2];
const HERALD: Rgb = [0.46, 0.12, 0.1]; // the counts' gules

/** The athanor: the alchemist's tower-furnace of brick, its arched mouth lit, a copper alembic on its dome and the beak running down to the receiver. */
const athanor: ShapeFn = (p) => {
  const s = p.h / 6.3;
  const [w, d] = [1.1 * s, 1.0 * s]; // the tower's own breadth: the box it is fitted to holds its receiver and bellows too
  // its base: hollow at the front, where its mouth is an arch cut through the brick into the fire's chamber, with the ash pit under it (2026-12-22: both were panels of light laid on the brick)
  const [deep, face] = [0.62 * s, d - 0.12 * s]; // (the chamber's own depth, and the back of the brick front it is seen through)
  const front = new THREE.Shape([[-w, 0], [w, 0], [w, 1.6 * s], [-w, 1.6 * s]].map(([x, y]) => new THREE.Vector2(x, y)));
  const cut = (x: number, y0: number, y1: number, rise: number): void => {
    const hole = new THREE.Path();
    hole.moveTo(-x, y0);
    hole.lineTo(-x, y1);
    if (rise > 0) hole.absellipse(0, y1, x, rise, Math.PI, 0, true);
    else hole.lineTo(x, y1);
    hole.lineTo(x, y0);
    hole.closePath();
    front.holes.push(hole);
  };
  cut(0.43 * s, 0.37 * s, 1.1 * s, 0.34 * s);
  cut(0.34 * s, 0.08 * s, 0.27 * s, 0);
  const wall = new THREE.ExtrudeGeometry(front, { depth: d - face, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, face);
  const uv = wall.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2); // (metres to the brick's own two)
  const brick: G[] = [tint(wall, BRICK), bx(w * 2, 1.6 * s, face - deep + d, 0, 0.8 * s, (face - deep - d) / 2, BRICK)];
  for (const e of [-1, 1]) brick.push(bx(w - 0.5 * s, 1.6 * s, deep, e * (w + 0.5 * s) / 2, 0.8 * s, face - deep / 2, BRICK));
  brick.push(lathe([[w * 0.9, 0], [w * 0.88, 2.2 * s], [w * 0.78, 2.6 * s], [w * 0.55, 3.2 * s], [w * 0.3, 3.5 * s], [0.02, 3.55 * s]], 0, 1.6 * s, 0, k(BRICK, 1.08), 14));
  for (let i = 0; i < 7; i++) brick.push(ring(w * (0.9 - 0.004 * i), 0.035, 0, (1.8 + i * 0.3) * s, 0, k(BRICK, 0.7), 'y', 16)); // its courses
  brick.push(bx(w * 2 + 0.16, 0.14, d * 2 + 0.16, 0, 1.62 * s, 0, k(BRICK, 0.8)));
  const iron: G[] = [ring(w * 0.92, 0.06, 0, 2.2 * s, 0, IRON, 'y', 18), ring(w * 0.92, 0.06, 0, 1.75 * s, 0, IRON, 'y', 18)];
  // the mouth: an arch on the front, its iron door hung open on one hinge, an ash pit below
  const mouth: G[] = [fireMouth(0.98 * s, 1.18 * s, deep - 0.02).translate(0, 0.36 * s, face + 0.002), fireMouth(0.8 * s, 0.24 * s, deep * 0.6).translate(0, 0.055 * s, face + 0.002)];
  for (let i = 0; i < 9; i++) iron.push(bx(0.2 * s, 0.12 * s, 0.1, Math.cos((i / 8) * Math.PI) * 0.56 * s, 1.15 * s + Math.sin((i / 8) * Math.PI) * 0.56 * s, d + 0.04, k(BRICK, 0.6)));
  iron.push(bx(0.08, 1.1 * s, 0.05, -0.56 * s, 0.75 * s, d + 0.05, IRON), bx(0.08, 1.1 * s, 0.05, 0.56 * s, 0.75 * s, d + 0.05, IRON));
  iron.push(bx(0.84 * s, 0.9 * s, 0.05, 0.42 * s, 0, 0, k(IRON, 0.8)).rotateY(-1.05).translate(0.56 * s, 0.82 * s, d + 0.07)); // the door, swung open on its hinge
  // the alembic: its cucurbit sunk in the dome, the head, the beak down to a receiver on its trivet
  const top = 1.6 * s + 3.55 * s;
  const copper: G[] = [lathe([[0.02, 0], [0.42, 0.06], [0.5, 0.3], [0.34, 0.6], [0.16, 0.72], [0.14, 0.95]], 0, top - 0.2, 0, COPPER, 14).scale(s, s, s).translate(0, top * (1 - s) + (s - 1) * 0.2, 0)];
  copper.push(lathe([[0.14, 0], [0.32, 0.08], [0.3, 0.3], [0.04, 0.46]], 0, top + 0.72 * s, 0, k(COPPER, 1.1), 12));
  copper.push(tube([0.15, top + 0.95 * s, 0], [w + 0.9, 1.65 * s, 0.3], 0.05, k(COPPER, 0.9), 6, 0.03));
  copper.push(ring(0.31, 0.03, 0, top + 0.8 * s, 0, VERDIGRIS, 'y', 12));
  const glass: G[] = [lathe([[0.02, 0], [0.26, 0.08], [0.32, 0.3], [0.24, 0.52], [0.06, 0.6], [0.05, 0.8]], w + 0.95, 0.95 * s, 0.3, [0.8, 0.86, 0.82], 12)];
  const liquor: G[] = [lathe([[0.02, 0], [0.24, 0.06], [0.28, 0.22], [0.02, 0.24]], w + 0.95, 0.96 * s, 0.3, ELIXIR, 10)];
  iron.push(cy(0.32, 0.3, 0.04, w + 0.95, 0.9 * s, 0.3, IRON, 10));
  for (let i = 0; i < 3; i++) iron.push(tube([w + 0.95 + Math.cos(i * 2.1) * 0.3, 0.92 * s, 0.3 + Math.sin(i * 2.1) * 0.3], [w + 0.95 + Math.cos(i * 2.1) * 0.42, 0, 0.3 + Math.sin(i * 2.1) * 0.42], 0.02, IRON, 4));
  // the bellows on the left, the flue up from the dome's crown to the vault
  const wood: G[] = [bx(0.5, 0.08, 1.1, 0, 0, 0, OAK).rotateZ(0.1).translate(-w - 0.4, 0.62 * s, 0.2), bx(0.5, 0.08, 1.1, 0, 0, 0, OAK).rotateZ(-0.1).translate(-w - 0.4, 0.9 * s, 0.2), bx(0.06, 0.06, 0.8, -w - 0.4, 0.95 * s, -0.6, OAK), ...[-0.3, 0.6].flatMap((z) => [-0.2, 0.2].map((x) => bx(0.06, 0.6 * s, 0.06, -w - 0.4 + x, 0.3 * s, z, OAK)))]; // on its frame
  const leather: G[] = [bx(0.48, 0.24, 1.0, -w - 0.4, 0.76 * s, 0.2, [0.32, 0.22, 0.14])];
  iron.push(tube([-w - 0.4, 0.76 * s, 0.75], [-w * 0.85, 0.8 * s, d * 0.6], 0.04, IRON, 5));
  const flue = [tube([0, top - 0.25, -d * 0.4], [0, Math.max(p.h, 5.9), -d * 0.4], 0.24 * s, k(SOOT, 1.6), 10)]; // up into the vault
  iron.push(bx(1.1 * s, 0.07 * s, 0.42 * s, 0, 0.33 * s, d + 0.2 * s, k(IRON, 0.9))); // the sill its coals are raked out on
  return gather({ brick, metal: [...iron, ...copper, ...flue], glassware: glass, liquid: liquor, wood, cloth: leather, glow: mouth }, [{ mat: 'glow', ...bowlFire('fire', [0, 0.41 * s, d - 0.1 * s], 0.27 * s, 0.85 * s, 0.9 * s) }]); // (2026-12-22: in its mouth, on its coals: it stood in the air before them)
};

/** The great table: oak on trestles, the gold heaped on it shining yellow, phials, the open book, a skull, a candle. */
const table: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h * 0.75];
  const wood: G[] = [bx(w * 2, 0.1, d * 2, 0, h - 0.05, 0, OAK)];
  for (const e of [-1, 1]) wood.push(bx(0.12, h - 0.1, d * 1.6, e * (w - 0.35), (h - 0.1) / 2, 0, k(OAK, 0.8)), bx(0.14, 0.12, d * 1.9, e * (w - 0.35), 0.15, 0, k(OAK, 0.7)));
  wood.push(bx(w * 1.5, 0.08, 0.08, 0, 0.4, 0, k(OAK, 0.7)));
  const gold: G[] = [];
  const heap = (x: number, z: number, r: number, hh: number, seed: number): void => {
    gold.push(cone(r, hh, x, h, z, GILT, 12));
    for (let i = 0; i < 14; i++) {
      const [a, dd] = [rnd(seed, i) * 6.28, r * (0.7 + 0.5 * rnd(seed, i + 20))];
      gold.push(cy(0.035, 0.035, 0.012, x + Math.cos(a) * dd, h + 0.004 * i % 0.02, z + Math.sin(a) * dd * 0.9, k(GILT, 0.9 + 0.2 * rnd(seed, i + 40)), 8));
    }
  };
  heap(-w * 0.45, -d * 0.1, 0.34, 0.24, p.seed);
  heap(-w * 0.1, d * 0.3, 0.22, 0.15, p.seed + 1);
  for (let i = 0; i < 4; i++) gold.push(bx(0.2, 0.06, 0.09, w * 0.05 + i * 0.07, h + 0.03 + (i % 2) * 0.06, -d * 0.4, k(GILT, 1.05)).rotateY(0)); // ingots
  const glass: G[] = [];
  const liquid: G[] = [];
  const tones: Rgb[] = [ELIXIR, [0.6, 0.16, 0.12], [0.3, 0.42, 0.6], [0.8, 0.8, 0.7], ELIXIR];
  for (let i = 0; i < 9; i++) {
    const [x, z] = [w * (0.15 + 0.08 * i), (rnd(p.seed, i + 60) - 0.5) * d * 1.2];
    const hh = 0.14 + 0.12 * rnd(p.seed, i + 70);
    glass.push(lathe([[0.02, 0], [0.05, 0.01], [0.055, hh * 0.6], [0.02, hh * 0.8], [0.016, hh]], x, h, z, [0.82, 0.86, 0.84], 8));
    liquid.push(lathe([[0.02, 0], [0.048, 0.01], [0.05, hh * 0.45], [0.002, hh * 0.47]], x, h, z, tones[i % tones.length]!, 8));
  }
  const book: G[] = [bx(0.34, 0.03, 0.46, w * 0.55, h + 0.02, d * 0.2, [0.3, 0.16, 0.1]), bx(0.32, 0.02, 0.44, w * 0.46, h + 0.05, d * 0.2, PARCH).rotateZ(0.06), bx(0.32, 0.02, 0.44, w * 0.64, h + 0.05, d * 0.2, k(PARCH, 0.95)).rotateZ(-0.06)];
  const bone = skull(-w * 0.8, h + 0.1, d * 0.3, 0.6);
  return gather({ wood, metal: gold, glassware: glass, liquid, cloth: book.slice(0, 1), stone: book.slice(1), bone }, [
    { mat: 'wax', geo: cy(0.04, 0.035, 0.22, -w * 0.78, h, -d * 0.4, [0.86, 0.8, 0.62], 8) },
    { mat: 'glow', ...candleFire('torch', [[-w * 0.78, h + 0.22, -d * 0.4]]) },
  ]);
};

/** A heap of the gold on the flags, coin and plate and a cup, spilt from a coffer of iron-bound oak gone open. */
const gold: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const g: G[] = [sp(w * 0.8, 0, 0, 0, GILT, 1, 0.42 * p.h / (w * 0.8 * 0.42) * 0.5, d / w, 12)];
  for (let i = 0; i < 26; i++) {
    const [a, dd] = [rnd(p.seed, i) * 6.28, w * (0.4 + 0.65 * rnd(p.seed, i + 30))];
    g.push(cy(0.04, 0.04, 0.012, Math.cos(a) * dd, 0.004 + 0.01 * rnd(p.seed, i + 4), Math.sin(a) * dd * d / w, k(GILT, 0.85 + 0.3 * rnd(p.seed, i + 50)), 8));
  }
  g.push(lathe([[0.02, 0], [0.06, 0.01], [0.02, 0.06], [0.02, 0.14], [0.08, 0.2], [0.09, 0.28]], w * 0.3, p.h * 0.3, d * 0.2, k(GILT, 1.1), 10).rotateZ(0));
  const place = (g: G): G => g.rotateY(0.3).translate(-w * 0.6, 0, -d * 0.4);
  const box: G[] = [place(bx(0.6, 0.36, 0.4, 0, 0.18, 0, OAK)), place(bx(0.6, 0.05, 0.4, 0, 0.42, -0.22, k(OAK, 0.9)).rotateX(-0.9))];
  const bands = [place(bx(0.62, 0.04, 0.42, 0, 0.12, 0, IRON)), place(bx(0.62, 0.04, 0.42, 0, 0.3, 0, IRON))];
  return gather({ metal: [...g, ...bands], wood: box });
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = { alc_athanor: athanor, alc_table: table, alc_gold: gold };

/** A crust of nitre on a wall's foot and in its joints: white flowering patches on the wall the frame looks at. */
function nitre(F: Frame, z: number, a: number, b: number, seed: number, n = 6, top = 1.6): void {
  const g: G[] = [];
  for (let i = 0; i < n; i++) {
    const x = a + (b - a) * rnd(seed, i);
    const r = 0.25 + 0.5 * rnd(seed, i + 10);
    const y = 0.15 + rnd(seed, i + 20) * top;
    const patch = wallWash(r * 1.6, r, x, y, z - 0.015, NITRE, seed + i, { strength: 0.45 + 0.25 * rnd(seed, i + 30), foot: 0.6 });
    g.push(fitWallPatch(patch, a, b));
  }
  if (g.length) F('trim', merged(g));
}

/** A bunch of herbs hung head down on a cord from the vault, swaying. */
function herbs(F: Frame, x: number, z: number, top: number, drop: number, phase: number): void {
  const parts: G[] = [tube([x, top, z], [x, top - drop, z], 0.008, [0.5, 0.44, 0.3], 3)];
  for (let i = 0; i < 7; i++) parts.push(cone(0.06 + i * 0.002, 0.5, 0, 0, 0, k(HERB, 0.8 + 0.3 * (i % 3) / 2), 5).rotateY(i * 1.9).translate(x + Math.cos(i * 0.9) * 0.035, top - drop - 0.45 - i * 0.012, z + Math.sin(i * 0.9) * 0.035)); // tied by their stalks at the cord's end, each turned its own way (2026-12-22: alike, their facets lay in one plane)
  F.mov('cloth', { pivot: [x, top, z], axis: [1, 0, 0.4], swing: 0.06, rate: 0.6, phase }, ...parts);
}

/** The laboratory: the stuffed crocodile on its chains and the armillary sphere turning over the floor, herbs, charts of the work on the walls, nitre, the scorch of six hundred years of fire. */
const laboratory: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  // the crocodile, hung by two chains from the vault over the middle of the room, the dead beast every adept kept
  const [cu, cv, cy0] = [0, -4, H - 1.6];
  const hide: Rgb = [0.3, 0.32, 0.22];
  const croc: G[] = [sp(0.42, cu, cy0, cv, hide, 1, 0.55, 3.2, 10), sp(0.26, cu, cy0 - 0.02, cv + 1.6, k(hide, 0.95), 1, 0.5, 2.4, 8), cone(0.2, 2.6, 0, 0, 0, k(hide, 0.9), 8).rotateX(-Math.PI / 2).translate(cu, cy0, cv - 1.25)];
  const back = (dz: number, r: number, sy: number, long: number): number => r * sy * Math.sqrt(Math.max(0, 1 - (dz / (r * long)) ** 2)); // how high its hide is over its middle
  for (let i = 0; i < 12; i++) croc.push(cone(0.05, 0.12, cu, cy0 - 0.03 + Math.max(back(-1.0 + i * 0.22, 0.42, 0.55, 3.2), back(-2.6 + i * 0.22, 0.26, 0.5, 2.4) - 0.02), cv - 1.0 + i * 0.22, k(hide, 0.7), 4)); // the ridge of its scutes, down its back and over its head
  for (const [lx, lz] of [[-1, 0.8], [1, 0.8], [-1, -0.7], [1, -0.7]] as const) croc.push(tube([cu + lx * 0.3, cy0 - 0.1, cv + lz], [cu + lx * 0.6, cy0 - 0.4, cv + lz + 0.15], 0.07, k(hide, 0.85), 5));
  croc.push(bx(0.4, 0.04, 0.6, cu, cy0 - 0.12, cv + 2.3, [0.7, 0.66, 0.56])); // its teeth's pale line
  const m = { pivot: [cu, H, cv] as const, axis: [1, 0, 0] as const, swing: 0.03, rate: 0.45, phase: 0.8 };
  L.add.mov('wall', m, ...croc, chain(cu, H, cv - 1.0, 1.3), chain(cu, H, cv + 1.0, 1.35));
  // the armillary sphere: its rings about the earth, turning slow, hung over the far half
  const [au, av, ay] = [6, 9, H - 2.3];
  const arm: G[] = [ring(0.9, 0.025, 0, 0, 0, BRASS, 'x', 24), ring(0.9, 0.025, 0, 0, 0, BRASS, 'z', 24), ring(0.9, 0.03, 0, 0, 0, k(BRASS, 1.15), 'y', 24), ring(0.872, 0.02, 0, 0, 0, k(BRASS, 0.9), 'y', 24).rotateX(0.41), tube([0, -1.1, 0], [0, 1.1, 0], 0.015, BRASS, 4).rotateZ(0.41)];
  arm.push(sp(0.18, 0, 0, 0, [0.4, 0.5, 0.56], 1, 1, 1, 8));
  L.add.mov('trim', { pivot: [au, ay, av], axis: [0.2, 1, 0], spin: 0.12 }, ...arm.map((g) => g.translate(au, ay, av)));
  L.add('trim', chain(au, H, av, 1.42, BRASS));
  // herbs in rows from the beams of the near half
  for (let i = 0; i < 14; i++) herbs(L.add, -16 + (i % 7) * 5.3 + (i > 6 ? 2.4 : 0), i > 6 ? -14 : -18, H, 0.6 + 0.4 * rnd(3.3, i), i * 0.9);
  // the work painted on the far wall: the circle of the seven planets and the serpent eating its tail, in red earth and chalk
  const far = L.to('far');
  const chart: G[] = [];
  const circ = (cx: number, cyy: number, R: number, c: Rgb, n = 40, w = 0.05): void => {
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      const [x0, y0, x1, y1] = [cx + Math.cos(a0) * R, cyy + Math.sin(a0) * R, cx + Math.cos(a1) * R, cyy + Math.sin(a1) * R];
      chart.push(bx(w, Math.hypot(x1 - x0, y1 - y0) + 0.01, 0.02, 0, 0, 0, c).rotateZ(Math.atan2(x0 - x1, y1 - y0)).translate((x0 + x1) / 2, (y0 + y1) / 2, L.inner - 0.03));
    }
  };
  const red: Rgb = [0.5, 0.2, 0.14];
  const chalk: Rgb = [0.62, 0.6, 0.52];
  circ(-12, 3.2, 1.9, red, 48, 0.12); // the ouroboros
  for (let i = 0; i < 7; i++) circ(-12 + Math.cos((i / 7) * Math.PI * 2 + 1.57) * 1.25, 3.2 + Math.sin((i / 7) * Math.PI * 2 + 1.57) * 1.25, 0.24, chalk, 12, 0.035);
  circ(-12, 3.2, 0.5, chalk, 20, 0.04);
  circ(12, 3.3, 1.5, chalk, 40, 0.05);
  for (let i = 0; i < 4; i++) chart.push(bx(0.05, 3.0, 0.02, 0, 0, 0, chalk).rotateZ((i / 4) * Math.PI).translate(12, 3.3, L.inner - 0.035)); // its quarters
  far('faint', merged(chart));
  // nitre on every wall's foot, soot over the athanor's side
  for (const s of ['far', 'right', 'left', 'entry'] as const) nitre(L.to(s), L.inner, -20, 20, s.length * 3.7, 14);
  L.add('trim', blot(4.5, -10, H - 0.03, 16, SOOT, 4.1, false, 0.4)); // the soot of the athanor's six centuries on the vault
  // scorches and spilt work on the floor
  for (let i = 0; i < 7; i++) L.add('trim', blot(0.6 + 1.0 * rnd(8.1, i), -14 + 28 * rnd(2.7, i), 0.03, -14 + 28 * rnd(5.9, i), i % 3 ? k(SOOT, 1.6) : [0.36, 0.26, 0.1], 30 + i, true, 0.45));
  for (const [sx, sz] of [[1, 1], [-1, 1]] as const) cobweb(L.add, sx * L.inner, sz * L.inner, H, sx === 1 ? -1 : 1, -1, 1.6, sx * 3);
};

/** The trap-door's foot: the hatch hanging open in the vault and the grey of the deserted wing coming down; the fallen towers' rubble. */
const gate: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  // the hatch's frame in the vault, and the hatch hung down on its hinge, swinging
  L.add('beam', bx(2.2, 0.2, 0.2, 0, H - 0.1, -1.1, OAK), bx(2.2, 0.2, 0.2, 0, H - 0.1, 1.1, OAK), bx(0.2, 0.2, 2.4, -1.1, H - 0.1, 0, OAK), bx(0.2, 0.2, 2.4, 1.1, H - 0.1, 0, OAK));
  L.add('shine', bx(2.0, 0.02, 2.0, 0, H - 0.04, 0, [0.38, 0.4, 0.44])); // the grey of the room above
  const hatch: G[] = [bx(1.9, 1.9, 0.08, 0, H - 0.25 - 0.95, -1.05, k(OAK, 0.85))];
  for (const y of [0.4, 1.5]) hatch.push(bx(1.95, 0.12, 0.04, 0, H - 0.25 - y, -1.0, IRON));
  hatch.push(ring(0.12, 0.02, 0, H - 2.0, -0.98, IRON, 'x', 8));
  L.add.mov('wood', { pivot: [0, H - 0.2, -1.05], axis: [1, 0, 0], swing: 0.05, rate: 0.5, phase: 0.3 }, ...hatch);
  // ivy and roots let down through the hatch
  const roots: G[] = [];
  for (let i = 0; i < 9; i++) {
    const [u, v] = [-0.9 + 1.8 * rnd(1.3, i), -0.9 + 1.8 * rnd(2.9, i)];
    roots.push(tube([u, H, v], [u + 0.2 * (rnd(4.1, i) - 0.5), H - 0.6 - 1.4 * rnd(7.1, i), v], 0.012, [0.3, 0.32, 0.2], 3));
  }
  L.add('wood', merged(roots));
  // the fallen towers: heaped ashlar along the blind lanes
  for (const { F } of laneEnds(L)) {
    const g: G[] = [];
    for (let i = 0; i < 9; i++) g.push(bx(0.5 + 0.4 * rnd(9.1, i), 0.35 + 0.2 * rnd(3.1, i), 0.45, -1.5 + 3 * rnd(5.5, i), 0.18 + (i > 5 ? 0.4 : 0), 1.6 - 0.3 * rnd(6.2, i), k([0.66, 0.6, 0.52], 0.8 + 0.3 * rnd(1.9, i))).rotateY(rnd(8.8, i) - 0.5));
    F('wall', merged(g));
  }
  for (const w of laneWalls(L)) nitre(w.F, 2, w.a, w.b, w.a * 3 + 1, 4);
};

/** The cistern: the castle's well, its windlass over the curb, the rope down into the black and the bucket turning on it. */
const cistern: RoomOwnFn = (x) => {
  const L = loc(x);
  const r = 2.6;
  L.add('wood', bx(0.22, 2.4, 0.22, -r, 0.9 + 1.2, 0, OAK), bx(0.22, 2.4, 0.22, r, 0.9 + 1.2, 0, OAK), lying(0.14, 2 * r + 0.3, 0, 2.9, 0, k(OAK, 1.1), 'x', 8), bx(0.06, 0.5, 0.06, r + 0.2, 2.75, 0, IRON));
  L.add('trim', lying(0.2, 0.9, 0.2, 2.9, 0, [0.5, 0.42, 0.3], 'x', 10)); // the rope wound on it
  const bucket: G[] = [tube([0.2, 2.75, 0], [0.2, 0.3, 0], 0.015, [0.5, 0.42, 0.3], 4), cy(0.2, 0.24, 0.34, 0.2, -0.05, 0, k(OAK, 0.8), 10), ring(0.24, 0.015, 0.2, 0.25, 0, IRON, 'y', 10), ring(0.22, 0.015, 0.2, 0.02, 0, IRON, 'y', 10)];
  L.add.mov('wood', { pivot: [0.2, 2.75, 0], axis: [0, 1, 0], spin: 0.08, swing: 0.03, rate: 0.7 }, ...bucket);
  for (const s of ['far', 'right', 'left', 'entry'] as const) nitre(L.to(s), L.inner, -6, 6, s.length * 5.3, 7, 2.6);
  L.add('trim', blot(1.2, 4.5, 0.03, -4.5, [0.2, 0.22, 0.22], 3.3, true, 0.4)); // wet flags where it was drawn
};

/** The cellarway: the portcullis' grooves, nitre weeping in white beards, iron rings in the wall. */
const cellarway: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of laneWalls(L)) {
    nitre(w.F, 2, w.a, w.b, w.a * 7 + 2, 6, 2.4);
    const mid = (w.a + w.b) / 2;
    w.F('trim', ring(0.1, 0.025, mid, 1.6, 1.88, IRON, 'z', 8), bx(0.12, 0.12, 0.08, mid, 1.72, 1.96, IRON));
    const beard: G[] = [];
    for (let i = 0; i < 10; i++) beard.push(spike(0.04, 0.2 + 0.5 * rnd(w.a, i), w.a + (w.b - w.a) * rnd(w.b, i), L.H - 0.02, 1.97, k(NITRE, 0.55)));
    w.F('faint', merged(beard));
  }
};

/** The cells: each a grating on the wall, a prisoner of the counts still in his shackles below it, the straw. */
const cells: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const s of ['right', 'left', 'far'] as const) {
    if (L.open[s]) continue;
    const F = L.to(s);
    for (const at of [-4, 0, 4]) {
      const g: G[] = [bx(1.6, 0.1, 0.08, at, 2.6, L.inner - 0.05, RUST), bx(1.6, 0.1, 0.08, at, 0.3, L.inner - 0.05, RUST), bx(1.5, 2.2, 0.02, at, 1.45, L.inner - 0.02, [0.04, 0.035, 0.03])];
      for (let i = 0; i < 6; i++) g.push(tube([at - 0.7 + i * 0.28, 0.3, L.inner - 0.06], [at - 0.7 + i * 0.28, 2.6, L.inner - 0.06], 0.025, k(IRON, 0.9), 5));
      F('trim', ...g);
      if (at !== 0) {
        shackle(F, L.inner, at + 1.1, 1.9, 0.45, at);
        bones(F, at + 1.1, L.inner - 0.6, 0.45, at * 2.3 + s.length, 1);
      }
    }
  }
  const straw: G[] = [];
  for (let i = 0; i < 60; i++) straw.push(bx(0.02, 0.012, 0.35, (rnd(4.4, i) - 0.5) * 12, 0.02, (rnd(6.6, i) - 0.5) * 12, [0.56, 0.48, 0.28]).rotateY(rnd(7.7, i) * 6));
  L.add('wood', merged(straw.map((g, i) => g.translate(0, 0.006 * (i % 3), 0))));
};

/** The dungeon: a gibbet's cage hung from the vault, swaying, and the oubliette's grating. */
const dungeon: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  const cage: G[] = [ring(0.45, 0.025, 0, H - 2.4, 0, IRON, 'y', 14), ring(0.45, 0.025, 0, H - 4.0, 0, IRON, 'y', 14), disc(0.45, 0, H - 4.02, 0, k(IRON, 0.7), true, 12)];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cage.push(tube([Math.cos(a) * 0.45, H - 4.0, Math.sin(a) * 0.45], [Math.cos(a) * 0.45, H - 2.4, Math.sin(a) * 0.45], 0.018, IRON, 4), tube([Math.cos(a) * 0.45, H - 2.4, Math.sin(a) * 0.45], [0, H - 2.0, 0], 0.015, IRON, 4));
  }
  cage.push(chain(0, H, 0, 2.0), ...skull(0.1, H - 3.91, 0.05, 1.2), tube([-0.2, H - 3.99, 0.1], [0.25, H - 3.96, -0.2], 0.025, BONE, 4), tube([0.32, H - 3.4, 0.24], [0.05, H - 3.99, 0.1], 0.03, k(BONE, 0.9), 4)); // on the cage's floor, a thigh-bone leant at its bars
  L.add.mov('trim', { pivot: [0, H, 0], axis: [1, 0, 0.5], swing: 0.04, rate: 0.55 }, ...cage);
  const grate: G[] = [bx(1.4, 0.05, 1.4, 0, 0.03, 0, k(IRON, 0.7))];
  L.add('trim', ...grate);
  L.add('shine', disc(0.5, 0, 0.065, 0, [0.04, 0.03, 0.03], true, 12));
  for (let i = -2; i <= 2; i++) L.add('trim', bx(0.05, 0.03, 1.4, i * 0.28, 0.08, 0, IRON), bx(1.4, 0.03, 0.05, 0, 0.08, i * 0.28, IRON));
  for (const w of laneWalls(L)) nitre(w.F, 2, w.a, w.b, w.a * 5 + 3, 4);
};

/** The vault: its blind ends a nail-studded door, the counts' arms over it. */
const vault: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const { F } of laneEnds(L)) {
    const door: G[] = [bx(1.8, 2.8, 0.08, 0, 1.4, 1.94, k(OAK, 0.7))];
    for (let i = 0; i < 6; i++) door.push(bx(1.84, 0.06, 0.04, 0, 0.3 + i * 0.48, 1.9, IRON));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) door.push(sp(0.03, -0.6 + j * 0.4, 0.5 + i * 0.48, 1.88, IRON, 1, 1, 0.6, 4));
    F('trim', ...door);
    shield(F, 0, 3.7, 1.92, 0.5);
  }
  for (const w of laneWalls(L)) nitre(w.F, 2, w.a, w.b, w.a * 9 + 5, 5);
};

/** The arms of the house of C—: a heater shield, a gules field, a bend of gold. */
function shield(F: Frame, x: number, y: number, z: number, s: number): void {
  const field = tint(new THREE.CircleGeometry(s, 3, -Math.PI / 2, Math.PI * 2), HERALD).scale(1.1, 1.3, 1).rotateY(Math.PI).translate(x, y, z - 0.02);
  F('trim', bx(s * 1.9, s * 0.4, 0.04, x, y + s * 0.62, z, HERALD), field, bx(s * 0.22, s * 1.9, 0.02, 0, 0, 0, GILT).rotateZ(0.7).translate(x, y + 0.1 * s, z - 0.045));
}

/** The armoury: the counts' harness on the walls, halberds crossed, their banners hung from the vault and stirring. */
const armoury: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const s of ['right', 'left', 'far', 'entry'] as const) {
    if (L.open[s]) continue;
    const F = L.to(s);
    for (const at of [-4.5, 0, 4.5]) {
      shield(F, at, 3.6, L.inner - 0.05, 0.55);
      for (const e of [-1, 1]) F('trim', tube([at - e * 1.1, 1.2, L.inner - 0.12], [at + e * 1.1, 4.6, L.inner - 0.12], 0.03, OAK, 5), cone(0.14, 0.5, 0, 0, 0, k(IRON, 1.3), 4).rotateZ(-e * 0.57).translate(at + e * 1.25, 4.75, L.inner - 0.12));
    }
  }
  const H = L.H;
  for (const [u, v, ph] of [[-3.5, -3, 0], [3.5, -3, 1.3], [-3.5, 3, 2.6], [3.5, 3, 3.9]] as const) {
    const cloth: G[] = [bx(1.0, 2.2, 0.04, u, H - 1.55, v, HERALD)]; // (2026-12-14: its gilt bend taken off: a bar a centimetre proud of the cloth, both swinging, fought it, tests/dungeonView)
    for (let i = 0; i < 3; i++) cloth.push(spike(0.17, 0.32, u - 0.33 + i * 0.33, H - 2.64, v, HERALD, 3));
    L.add.mov('cloth', { pivot: [u, H - 0.45, v], axis: [1, 0, 0], swing: 0.05, rate: 0.5, phase: ph }, ...cloth);
    L.add('trim', lying(0.03, 1.3, u, H - 0.45, v, IRON, 'x', 5), chain(u - 0.55, H, v, 0.45), chain(u + 0.55, H, v, 0.45));
  }
  for (const s of ['right', 'left', 'far', 'entry'] as const) nitre(L.to(s), L.inner, -6, 6, s.length * 2.1, 5);
};

/** The stairs: nitre weeping down the steps' walls and an iron cresset at every landing's turn. */
const stairOf = (seed: number): RoomOwnFn => (x) => {
  const L = loc(x);
  for (const s of ['right', 'left'] as const) {
    const F = L.to(s);
    const beard: G[] = [];
    for (let i = 0; i < 12; i++) {
      const xx = -7 + 14 * rnd(seed, i);
      const v = s === 'right' ? -xx : xx;
      const y = stairAt(L, v) + 0.3 + 3 * rnd(seed, i + 30);
      const r = 0.3 + 0.3 * rnd(seed, i + 9);
      beard.push(wallWash(r * 0.8, r * 1.8, xx, y, 3 - 0.015, NITRE, seed + i, { strength: 0.5, foot: -0.4 }));
    }
    F('trim', merged(beard));
  }
};

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'alchemist_cellars/laboratory': laboratory, 'alchemist_cellars/gate': gate, 'alchemist_cellars/cistern': cistern, 'alchemist_cellars/cellarway': cellarway,
  'alchemist_cellars/cells': cells, 'alchemist_cellars/dungeon': dungeon, 'alchemist_cellars/vault': vault, 'alchemist_cellars/armoury': armoury,
  'alchemist_cellars/well_stair': stairOf(4.4), 'alchemist_cellars/down': stairOf(7.7),
};

export const _unused = { mix, lit, mover, candle, OAK, RUST, BONE, PARCH, VERDIGRIS } as const;
export type _L = Loc;
