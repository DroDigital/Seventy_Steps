/**
 * The things that belong to the errands of those who wait at the places, as things one can turn in the hand (2026-12-28; data/placePeople/*.ts
 * `things`): what lies somewhere to be fetched, on its stone in its ring like all the others (errandFigures.ts), and what is given into one's
 * hand to be carried and put down, which the journal shows. Each is modelled from its own line, as those of the lit doors are (errandCurios.ts,
 * which hands these out with its own). Render only.
 */

import * as THREE from 'three';
import { carve, cut, egg, limb, melt } from './carve';
import { BLACK, BRASS, chance, GOLD, INK, LEAD, p, PARCHMENT, SILVER, slab, stain, STRAW, stroke, tube, V, warp } from './curioKit';
import type { ErrandForm } from './errandCurios';
import { cyl, gem, jitter, rivet } from './lootKit';
import { box, tint } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { khephnesCase } from './placeThings/case';

type XY = readonly [number, number];
type Line = readonly XY[];
/** Lays a point of a page or a plate in space. */
type Lay = (x: number, y: number) => THREE.Vector3;

const flat = (z: number): Lay => (x, y) => V(x, y, z);

/** The capitals and figures that stand on these things, as the strokes of a chisel: each a unit high, its foot on the line. */
const LETTERS: Readonly<Record<string, readonly Line[]>> = {
  A: [[[0, 0], [0.3, 1], [0.6, 0]], [[0.11, 0.36], [0.49, 0.36]]],
  B: [[[0, 0], [0, 1], [0.36, 0.96], [0.46, 0.76], [0.34, 0.54], [0, 0.52]], [[0.34, 0.54], [0.54, 0.3], [0.4, 0.04], [0, 0]]],
  C: [[[0.56, 0.84], [0.34, 1], [0.08, 0.78], [0.04, 0.3], [0.28, 0], [0.56, 0.16]]],
  D: [[[0, 0], [0, 1], [0.34, 0.94], [0.56, 0.6], [0.54, 0.3], [0.32, 0.04], [0, 0]]],
  E: [[[0.5, 1], [0, 1], [0, 0], [0.52, 0]], [[0, 0.52], [0.4, 0.52]]],
  F: [[[0.5, 1], [0, 1], [0, 0]], [[0, 0.52], [0.4, 0.52]]],
  G: [[[0.56, 0.84], [0.34, 1], [0.08, 0.78], [0.04, 0.3], [0.28, 0], [0.56, 0.12], [0.56, 0.46], [0.34, 0.46]]],
  H: [[[0, 0], [0, 1]], [[0.56, 0], [0.56, 1]], [[0, 0.52], [0.56, 0.52]]],
  I: [[[0.05, 0], [0.05, 1]]],
  J: [[[0.36, 1], [0.36, 0.22], [0.2, 0], [0, 0.16]]],
  K: [[[0, 0], [0, 1]], [[0.52, 1], [0.02, 0.44]], [[0.18, 0.6], [0.56, 0]]],
  L: [[[0, 1], [0, 0], [0.48, 0]]],
  M: [[[0, 0], [0.06, 1], [0.38, 0.3], [0.7, 1], [0.76, 0]]],
  N: [[[0, 0], [0, 1], [0.56, 0], [0.56, 1]]],
  O: [[[0.3, 1], [0.04, 0.74], [0.04, 0.26], [0.3, 0], [0.56, 0.26], [0.56, 0.74], [0.3, 1]]],
  R: [[[0, 0], [0, 1], [0.38, 0.96], [0.5, 0.74], [0.36, 0.5], [0, 0.48]], [[0.26, 0.48], [0.56, 0]]],
  S: [[[0.5, 0.86], [0.28, 1], [0.04, 0.8], [0.14, 0.56], [0.42, 0.44], [0.52, 0.22], [0.26, 0], [0, 0.14]]],
  T: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]],
  U: [[[0, 1], [0.02, 0.24], [0.28, 0], [0.54, 0.24], [0.56, 1]]],
  W: [[[0, 1], [0.2, 0], [0.4, 0.74], [0.6, 0], [0.8, 1]]],
  V: [[[0, 1], [0.28, 0], [0.56, 1]]],
  X: [[[0, 1], [0.54, 0]], [[0.54, 1], [0, 0]]],
  Y: [[[0, 1], [0.28, 0.5], [0.56, 1]], [[0.28, 0.5], [0.28, 0]]],
  1: [[[0.02, 0.8], [0.18, 1], [0.18, 0]]],
  3: [[[0.02, 0.9], [0.28, 1], [0.44, 0.78], [0.18, 0.54], [0.5, 0.3], [0.28, 0], [0, 0.12]]],
  6: [[[0.44, 1], [0.1, 0.56], [0.04, 0.2], [0.28, 0], [0.5, 0.22], [0.3, 0.48], [0.06, 0.32]]],
  7: [[[0, 1], [0.5, 1], [0.16, 0]]],
  0: [[[0.3, 1], [0.06, 0.74], [0.04, 0.26], [0.26, 0], [0.48, 0.26], [0.5, 0.74], [0.3, 1]]],
  "'": [[[0.06, 1.06], [0, 0.78]]],
  '"': [[[0.06, 1.06], [0, 0.78]], [[0.2, 1.06], [0.14, 0.78]]],
  '.': [[[0, 0], [0.05, 0.06]]],
  ',': [[[0.05, 0.08], [0, -0.14]]],
};
const GAP = 0.2; // between two letters, of their height
const wideOf = (c: string): number => (c === ' ' ? 0.3 : Math.max(0.06, ...(LETTERS[c] ?? []).flat().map(([x]) => x)));
const lengthOf = (text: string): number => [...text].reduce((all, c) => all + wideOf(c) + GAP, -GAP);

/** The strokes of a line of capitals `h` high, its middle at `x` and its foot at `y`; `shake`: how unsteady the hand was, of the letters' height. */
function capitals(text: string, x: number, y: number, h: number, shake = 0): Line[] {
  let at = x - (lengthOf(text) * h) / 2;
  return [...text].flatMap((c, i) => {
    const [from, drop] = [at, (chance(i, 61) - 0.5) * shake * h];
    at += (wideOf(c) + GAP) * h;
    return (LETTERS[c] ?? []).map((line, k) => line.map(([a, b], n): XY => [from + a * h + (chance(i * 31 + n, 62 + k) - 0.5) * shake * h, y + b * h + drop + (chance(i * 31 + n, 72 + k) - 0.5) * shake * h]));
  });
}

/** A line cut or drawn straight from point to point, `wide` across and `deep` through. */
function edged(line: Line, wide: number, deep: number, c: Rgb, at: Lay): THREE.BufferGeometry[] {
  return line.slice(1).map((b, i) => {
    const a = line[i]!;
    const [from, to] = [at(...a), at(...b)];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const mid = from.add(to).multiplyScalar(0.5);
    return box(long + wide * 0.8, wide, deep, 0, 0, 0, c).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate(mid.x, mid.y, mid.z);
  });
}

/** The strokes of a line of handwriting nobody could read at this size: words of loops, as long as chance has them, from `x` to `to`. */
function written(x: number, to: number, y: number, h: number, seed: number, slope = 0): Line[] {
  const words: Line[] = [];
  let at = x;
  for (let i = 0; at < to - h; i++) {
    const letters = 2 + Math.floor(chance(i, seed) * 6);
    const word: XY[] = [];
    for (let k = 0; k <= letters * 2 && at + k * h * 0.34 < to; k++) {
      const tall = k % 2 ? (chance(i * 17 + k, seed + 1) > 0.72 ? 1.5 : 0.8) * h : chance(i * 17 + k, seed + 2) > 0.86 ? -0.55 * h : 0;
      word.push([at + k * h * 0.34 + (k % 2 ? h * 0.12 : 0), y + tall + slope * (at - x)]);
    }
    if (word.length > 2) words.push(word);
    at += letters * h * 0.68 + h * (0.9 + 0.5 * chance(i, seed + 3));
  }
  return words;
}

/** A sheet `w` by `h` as paper lies, bent by `bend`; its left edge torn by `torn` metres. */
function leafOf(w: number, h: number, c: Rgb, bend: (x: number, y: number) => number, torn = 0): THREE.BufferGeometry {
  const sheet = new THREE.PlaneGeometry(w, h, 22, 28);
  const at = sheet.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i);
    let x = at.getX(i);
    if (torn && x < -w / 2 + 1e-4) x += torn * (Math.abs(Math.sin(y * 97 + 0.6)) * 0.7 + Math.abs(Math.sin(y * 251)) * 0.3);
    at.setXYZ(i, x, y, bend(x, y));
  }
  sheet.computeVertexNormals();
  return tint(sheet, c);
}

/** Yellowed toward its edges, and spotted. */
const aged = (geo: THREE.BufferGeometry, w: number, h: number, by = 1): THREE.BufferGeometry =>
  stain(geo, (x, y, _z, was) => {
    const edge = Math.max(Math.abs(x) / (w / 2), Math.abs(y) / (h / 2));
    const damp = 0.5 + 0.5 * Math.sin(x * 52 + 1.3) * Math.sin(y * 41);
    return mixRgb(mixRgb(was, [0.45, 0.32, 0.2], Math.max(0, edge - 0.74) * 1.8 * by), [0.6, 0.48, 0.33], damp * 0.22 * by);
  });

function shapeOf(points: Line, k: number, x: number, y: number): THREE.Shape {
  const s = new THREE.Shape();
  points.forEach(([a, b], i) => (i ? s.lineTo(x + a * k, y + b * k) : s.moveTo(x + a * k, y + b * k)));
  return s;
}

function rounded(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2).quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r).quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2).quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r).quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

const disc = (r: number, z: number, c: Rgb): THREE.BufferGeometry => tint(new THREE.CircleGeometry(r, 14).translate(0, 0, z), c);

const NICKEL: Rgb = [0.6, 0.6, 0.6];
const HAIR: Rgb = [0.56, 0.54, 0.52];
const PENCIL: Rgb = [0.3, 0.3, 0.33];
const KID: Rgb = [0.52, 0.52, 0.55];
const DELFT: Rgb = [0.16, 0.27, 0.56];
const GLAZE: Rgb = [0.88, 0.9, 0.9];
const [CREAM, WOOL_BLUE]: readonly Rgb[] = [[0.86, 0.82, 0.7], [0.2, 0.3, 0.56]];
const YELLOW: Rgb = [0.88, 0.66, 0.16];

/** A yellow pencil along x, `long` metres from its rubber to its point: six sides of paint, the wood where it was cut, the lead. */
function pencil(long: number, r = 0.0036): { wood: THREE.BufferGeometry[]; metal: THREE.BufferGeometry[] } {
  const along = (g: THREE.BufferGeometry, x: number): THREE.BufferGeometry => g.rotateZ(-Math.PI / 2).translate(x, 0, 0);
  const [from, cut] = [-long / 2 + 0.012, long / 2 - 0.016];
  return {
    wood: [
      along(cyl(r, r, cut - from, YELLOW, 6), (from + cut) / 2),
      along(cyl(r * 0.42, r * 0.98, 0.0105, [0.78, 0.6, 0.4], 10), cut + 0.00525),
      along(cyl(0.0001, r * 0.42, 0.0055, [0.16, 0.16, 0.18], 8), cut + 0.01325),
      along(cyl(r * 0.92, r * 0.92, 0.007, [0.62, 0.34, 0.3], 10), from - 0.0085),
    ],
    metal: [along(cyl(r * 1.06, r * 1.06, 0.007, BRASS, 12), from - 0.0025), ...[-0.0045, -0.0005].map((x) => along(cyl(r * 1.14, r * 1.14, 0.0012, scaleRgb(BRASS, 0.8), 12), from + x))],
  };
}

export const PLACE_FORMS: Readonly<Record<string, (fine: boolean) => ErrandForm>> = {
  /** Father Iwanicki's: a parish shop's cross, cast and not chased, its chain snapped, and what the rat left in the links. */
  nickel_cross: () => {
    const outline: Line = [[-0.09, -1], [-0.13, -0.93], [-0.075, -0.86], [-0.075, 0.27], [-0.5, 0.27], [-0.57, 0.215], [-0.64, 0.345], [-0.57, 0.475], [-0.5, 0.42], [-0.075, 0.42], [-0.075, 0.84], [-0.13, 0.91], [0, 1], [0.13, 0.91], [0.075, 0.84], [0.075, 0.42], [0.5, 0.42], [0.57, 0.475], [0.64, 0.345], [0.57, 0.215], [0.5, 0.27], [0.075, 0.27], [0.075, -0.86], [0.13, -0.93], [0.09, -1]];
    const worn = (g: THREE.BufferGeometry): THREE.BufferGeometry => stain(g, (x, y, z, was) => mixRgb(was, [0.34, 0.31, 0.26], z < 0.0028 ? 0.42 + 0.2 * Math.sin(x * 900 + y * 500) : 0.08));
    const cross = [
      slab(shapeOf(outline, 0.032, 0, 0), 0.0046, 0.0008, NICKEL),
      slab(shapeOf(outline.map(([x, y]) => [x * 0.86, y * 0.93 + 0.012]), 0.032, 0, 0), 0.0058, 0.0005, scaleRgb(NICKEL, 0.72)),
    ];
    const body = [ // the figure on it, as such moulds give it: a head sunk to one side, two arms and what hangs from them
      tint(new THREE.SphereGeometry(0.0031, 8, 6), NICKEL).translate(0.0012, 0.0152, 0.0044),
      tube([V(-0.0155, 0.0122, 0.0034), V(-0.007, 0.0108, 0.0042), V(0, 0.0098, 0.0046), V(0.007, 0.0108, 0.0042), V(0.0155, 0.0122, 0.0034)], 0.0014, NICKEL, 6, 20),
      tube([V(0, 0.0112, 0.0042), V(-0.0006, 0.004, 0.0048), V(0.0007, -0.004, 0.0044), V(-0.0004, -0.013, 0.0046), V(0.0002, -0.0205, 0.0038)], 0.0027, NICKEL, 7, 24, 0.5),
      box(0.0076, 0.0048, 0.0032, 0, -0.0028, 0.0046, scaleRgb(NICKEL, 0.9)),
    ];
    const bail = tint(new THREE.TorusGeometry(0.0034, 0.0009, 6, 16).rotateY(Math.PI / 2), NICKEL).translate(0, 0.0352, 0);
    const way = (t: number): THREE.Vector3 => V(0.052 * Math.sin(t * 5.2) * (0.35 + 0.65 * t), 0.038 + 0.026 * Math.sin(t * 3.4) - 0.092 * t * t, -0.001 + 0.0016 * Math.sin(t * 23));
    const links = Array.from({ length: 46 }, (_, i) => {
      const [a, b] = [way(i / 46), way((i + 1) / 46)];
      const link = tint(i === 45 ? new THREE.TorusGeometry(0.0021, 0.00056, 4, 10, 4.1) : new THREE.TorusGeometry(0.0021, 0.00056, 4, 10), jitter(NICKEL, i, 0.16)); // (the last of them is the one that gave)
      link.scale(1.35, 1, 1);
      if (i % 2) link.rotateX(Math.PI / 2);
      return link.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), b.sub(a).normalize())).translate(a.x, a.y, a.z);
    });
    const hairs = Array.from({ length: 11 }, (_, i) => {
      const from = way(0.1 + 0.07 * i);
      const [a, l] = [chance(i, 81) * Math.PI * 2, 0.018 + 0.022 * chance(i, 82)];
      return tube([V(from.x - Math.cos(a) * l * 0.5, from.y - Math.sin(a) * l * 0.5, 0.0004), V(from.x, from.y, 0.003), V(from.x + Math.cos(a + 0.5) * l * 0.6, from.y + Math.sin(a + 0.5) * l * 0.6, 0.0016), V(from.x + Math.cos(a + 1.1) * l, from.y + Math.sin(a + 1.1) * l, 0.0002)], 0.00052, jitter(HAIR, i, 0.2), 3, 14, 0.5);
    });
    return {
      parts: [p('metal', [...cross.map(worn), ...body, bail]), p('metal', links), p('cloth', hairs)],
      pose: { way: 'stand', spin: 'sway', from: 0.3, pitch: 0.06, fill: 0.94 }, size: 2.6, on: 'stone', lies: [-Math.PI / 2, 0, 0.35], lift: 0.004,
    };
  },
  /** Out of the farm on the Pawtuxet road by way of a coffin: a sheet of lead broken from a lid, and what he had cut into it the year before he died. */
  coffin_lead: () => {
    const [w, h] = [0.25, 0.19];
    const ragged = (u: number, v: number): number => Math.max(0, Math.abs(u) ** 9 + Math.abs(v) ** 9 - 0.12) * (0.05 + 0.055 * Math.sin(u * 4.1 + v * 5.3 + 0.6) + 0.024 * Math.sin(u * 13 - v * 11.7) + 0.009 * Math.sin(u * 47 + v * 41));
    const sag = (x: number, y: number): number => 0.5 * x * x - 0.22 * x * y + 0.0022 * Math.sin(y * 24 + x * 9);
    const thick = 0.0085;
    const plate = stain(
      warp(tint(new THREE.BoxGeometry(w, h, thick, 44, 34, 1), LEAD), (v) => { // one edge is the lid's own and straight still: the others were broken
        const [a, b] = [v.x / (w / 2), v.y / (h / 2)];
        const off = v.y > h * 0.45 && Math.abs(a) < 0.8 ? 0 : ragged(a, b);
        v.set(v.x * (1 - off * 1.6), v.y * (1 - off * 1.9), v.z + sag(v.x, v.y) + 0.0004 * Math.sin(v.x * 150) * Math.sin(v.y * 170));
      }),
      (x, y, _z, was) => mixRgb(mixRgb(was, [0.7, 0.7, 0.69], 0.4 * Math.max(0, Math.sin(x * 47 + 2) * Math.sin(y * 61))), [0.27, 0.24, 0.21], 0.5 * Math.max(0, Math.sin(x * 23 + y * 38 + 1)) * (0.6 + 0.4 * Math.sin(x * 130 + y * 90))),
    );
    const at: Lay = (x, y) => V(x, y, sag(x, y) + thick / 2 + 0.0006);
    const rows: readonly (readonly [string, number, number])[] = [['JOS. CURWEN.', 0.053, 0.019], ['MADE READY,', 0.03, 0.0155], ['JANUARY 1763,', 0.0075, 0.0155], ['FOR MY HEIR', -0.015, 0.0155], ['THAT SHAL', -0.0375, 0.0155], ['LOOKE BACKE.', -0.06, 0.0155]];
    const cuts = rows.flatMap(([text, y, tall]) => capitals(text, 0.004, y, tall, 0.05));
    const dark = cuts.flatMap((line) => edged(line, 0.0024, 0.0012, [0.12, 0.11, 0.11], at));
    const lip = cuts.flatMap((line) => edged(line.map(([x, y]): XY => [x + 0.0008, y - 0.0013]), 0.0009, 0.0014, [0.78, 0.78, 0.77], at)); // the metal the chisel threw up catches the light under each stroke
    const nails = [[-0.086, 0.083], [0.03, 0.084]].map(([x, y]) => rivet(0.0042, scaleRgb(LEAD, 0.55)).scale(1, 1, 0.5).translate(x!, y!, at(x!, y!).z));
    return {
      parts: [p('metal', plate), p('metal', nails), p('cloth', dark), p('metal', lip)],
      pose: { way: 'stand', spin: 'sway', from: 0.16, pitch: 0.08, fill: 0.95 }, size: 1.35, on: 'ground', lies: [-1.32, 0, 0.12], lift: 0.02,
    };
  },
  /** Old Whateley's gold: as broad as a watch, struck off its middle, a king nobody has had for two hundred years. */
  price_of_a_cow: () => {
    const R = 0.0225;
    const old = (g: THREE.BufferGeometry): THREE.BufferGeometry => stain(g, (x, y, _z, was) => mixRgb(was, [0.42, 0.25, 0.1], 0.18 + 0.18 * Math.sin(x * 420 + 1) * Math.sin(y * 390)));
    const flan = warp(cyl(R, R, 0.0026, scaleRgb(GOLD, 0.86), 44).rotateX(Math.PI / 2), (v) => {
      const a = Math.atan2(v.y, v.x);
      const out = 1 + 0.018 * Math.sin(a * 2 + 0.6) + 0.012 * Math.sin(a * 5);
      v.x *= out;
      v.y *= out;
    });
    const beads = Array.from({ length: 52 }, (_, i) => rivet(0.00072, GOLD).translate(Math.cos((i / 52) * Math.PI * 2) * R * 0.94 + 0.0004, Math.sin((i / 52) * Math.PI * 2) * R * 0.94, 0.0014));
    const legend = [...'GEORGIVS II DEI GRATIA REX '].flatMap((c, i, all) => {
      const a = Math.PI * 1.3 - (i / all.length) * Math.PI * 1.94;
      return (LETTERS[c] ?? []).flatMap((line) => edged(line.map(([x, y]): XY => [(x - wideOf(c) / 2) * 0.0029, y * 0.0031]), 0.00056, 0.0008, scaleRgb(GOLD, 1.1), flat(0))).map((g) => g.rotateZ(a - Math.PI / 2).translate(Math.cos(a) * R * 0.76, Math.sin(a) * R * 0.76, 0.0016));
    });
    const head: Line = [[-0.32, -0.62], [0.3, -0.66], [0.2, -0.46], [0.24, -0.32], [0.42, -0.3], [0.44, -0.2], [0.4, -0.14], [0.46, -0.08], [0.43, -0.02], [0.56, 0.08], [0.46, 0.18], [0.45, 0.34], [0.36, 0.48], [0.14, 0.6], [-0.14, 0.6], [-0.36, 0.48], [-0.48, 0.26], [-0.46, 0], [-0.54, -0.2], [-0.48, -0.36], [-0.28, -0.3], [-0.24, -0.42]];
    const king = [
      slab(shapeOf(head, 0.0162, 0, 0.0004), 0.0022, 0.0006, GOLD, 2).translate(0, 0, 0.0016),
      ...[-0.3, -0.18, -0.06, 0.06].map((x, i) => tube([V(x * 0.0162, 0.0084 - i * 0.0003, 0.0027), V((x - 0.12) * 0.0162, 0.0044, 0.0029), V((x - 0.02) * 0.0162, 0.001, 0.0028), V((x - 0.16) * 0.0162, -0.0036, 0.0026)], 0.00072, scaleRgb(GOLD, 0.82), 5, 14)), // his curls
      ...Array.from({ length: 7 }, (_, i) => gem(0.0017, 1.5, scaleRgb(GOLD, 1.15)).scale(1, 1, 0.5).rotateZ(-0.9 + i * 0.13).translate(-0.0068 + i * 0.0022, 0.0062 + Math.sin(0.4 + i * 0.36) * 0.0032, 0.0034)), // and the laurel in them, tied behind
      ...[0, 1].map((i) => tube([V(-0.0076, 0.0058, 0.0028), V(-0.0098 - i * 0.0008, 0.0032, 0.0024), V(-0.0092 - i * 0.0018, -0.0004 - i * 0.0014, 0.0022)], 0.0006, scaleRgb(GOLD, 1.08), 4, 10)),
      rivet(0.0007, scaleRgb(GOLD, 0.5)).translate(0.0048, 0.0036, 0.0028),
    ];
    return {
      parts: [p('metal', [flan, ...beads, ...legend].map(old)), p('metal', king.map(old))],
      pose: { way: 'stand', spin: 'sway', from: 0.35, pitch: 0.06, fill: 0.92 }, size: 3.4, on: 'stone', lies: [-Math.PI / 2, 0, -0.4], lift: 0.002,
    };
  },
  /** Akeley's own photographs, on the glass he took them on: eight in a box of straw, one drawn out, the black stone on his desk. */
  akeleys_plates: () => {
    const [w, h, d] = [0.185, 0.078, 0.112];
    const pine: Rgb = [0.47, 0.4, 0.3];
    const board = (bw: number, bh: number, bd: number, x: number, y: number, z: number, i: number): THREE.BufferGeometry => box(bw, bh, bd, x, y, z, jitter(pine, i, 0.14));
    const crate = [
      board(w, 0.006, d, 0, 0.003, 0, 0), board(w, h, 0.006, 0, h / 2, -d / 2, 1), board(w, h * 0.48, 0.006, 0, h * 0.24, d / 2, 2), board(w, h * 0.46, 0.006, 0, h * 0.76, d / 2, 3),
      board(0.006, h, d, -w / 2, h / 2, 0, 4), board(0.006, h, d, w / 2, h / 2, 0, 5),
      ...[-1, 1].map((s) => board(0.014, h, 0.005, s * (w / 2 - 0.012), h / 2, d / 2 + 0.005, 6 + s)),
    ];
    const nails = [-1, 1].flatMap((s) => [0.014, 0.034, 0.05, 0.068].map((y) => rivet(0.0014, [0.3, 0.28, 0.27]).translate(s * (w / 2 - 0.012), y, d / 2 + 0.008)));
    const straw = Array.from({ length: 74 }, (_, i) => {
      const long = 0.032 + 0.036 * chance(i, 101);
      return box(0.0018, long, 0.0014, 0, 0, 0, jitter(STRAW, i, 0.24)).rotateZ((chance(i, 102) - 0.5) * 2.4).rotateY(chance(i, 103) * Math.PI).translate((chance(i, 104) - 0.5) * (w - 0.02), h * (0.72 + 0.34 * chance(i, 105)), (chance(i, 106) - 0.5) * (d - 0.018));
    });
    const [pw, ph] = [0.158, 0.112];
    const glass: Rgb = [0.14, 0.12, 0.12]; // the side with the picture on it is nearly black until it is held against a light
    const plates = Array.from({ length: 7 }, (_, i) => box(pw, ph, 0.0022, (chance(i, 107) - 0.5) * 0.006, 0.008 + ph / 2, -0.042 + i * 0.0125, jitter(glass, i, 0.2)).rotateX((chance(i, 108) - 0.5) * 0.05));
    const edges = Array.from({ length: 7 }, (_, i) => box(pw, 0.0014, 0.0026, (chance(i, 107) - 0.5) * 0.006, 0.0088 + ph, -0.042 + i * 0.0125, [0.5, 0.66, 0.6]).rotateX((chance(i, 108) - 0.5) * 0.05));
    const z = 0.0015;
    const pale: Rgb = [0.74, 0.7, 0.62];
    const picture = [
      box(pw, ph, 0.0022, 0, 0, 0, glass),
      box(pw - 0.012, 0.03, 0.0004, 0, -0.036, z, scaleRgb(pale, 0.42)), // the desk
      box(pw - 0.012, 0.0014, 0.0005, 0, -0.0205, z, pale),
      ...[0, 1, 2, 3, 4].map((i) => box(0.008 + 0.004 * chance(i, 109), 0.034 + 0.012 * chance(i, 110), 0.0004, -0.062 + i * 0.0115, 0.0005, z, scaleRgb(pale, 0.3 + 0.12 * chance(i, 111)))), // his books behind it
      tint(new THREE.ShapeGeometry(shapeOf([[-0.62, 0], [-0.7, 0.42], [-0.44, 0.92], [-0.06, 1.06], [0.34, 0.94], [0.66, 0.5], [0.6, 0.06], [0.2, -0.05]], 0.041, 0.022, -0.0235)), scaleRgb(pale, 1.08)).translate(0, 0, z + 0.0004), // the stone: black, and so the brightest thing on the glass
      ...[0, 1, 2].flatMap((row) => [0, 1, 2, 3].map((i) => box(0.0014 + 0.0022 * chance(row * 4 + i, 112), 0.0052, 0.0004, 0, 0, 0, glass).rotateZ((chance(row * 4 + i, 113) - 0.5) * 2).translate(0.009 + i * 0.0088 + (row === 2 ? 0.003 : 0), -0.0115 + row * 0.0108, z + 0.0009))), // and what is cut in it
    ].map((g) => g.rotateX(-0.3).translate(-0.01, ph / 2 + 0.001, d / 2 + 0.038));
    const rim = [[0, ph, pw, 0.0014], [-pw / 2, ph / 2, 0.0014, ph], [pw / 2, ph / 2, 0.0014, ph]].map(([x, y, a, b]) => box(a!, b!, 0.0027, x!, y! - ph / 2, 0, [0.5, 0.66, 0.6]).rotateX(-0.3).translate(-0.01, ph / 2 + 0.001, d / 2 + 0.038));
    return {
      parts: [p('wood', crate), p('metal', nails), p('cloth', straw), p('metal', [...plates, ...edges, ...rim]), p('cloth', picture)],
      pose: { way: 'stand', spin: 'sway', from: 0.35, pitch: 0.24 }, size: 1.7, on: 'ground',
    };
  },
  /** The first of the tiles round the Martense hearth: a young man on a horse, a house behind him, a feather in his hat, and none of the rest of it yet. */
  first_tile: () => {
    const S = 0.128;
    const z = 0.0048;
    const clay = slab(rounded(S, S, 0.003), 0.0085, 0.0012, GLAZE);
    const biscuit = box(S - 0.004, S - 0.004, 0.002, 0, 0, -0.0044, [0.72, 0.52, 0.38]);
    const wash = (points: Line, c: Rgb, over = 0): THREE.BufferGeometry => tint(new THREE.ShapeGeometry(shapeOf(points, 0.0008, -0.04, -0.034)), c).translate(0, 0, z + over);
    const [deep, mid, light] = [DELFT, mixRgb(DELFT, GLAZE, 0.38), mixRgb(DELFT, GLAZE, 0.68)];
    const horse: Line = [[20, 46], [14, 38], [10, 22], [16, 28], [22, 38], [24, 30], [19, 18], [22, 4], [26, 4], [26, 17], [32, 29], [36, 27], [34, 14], [31, 4], [35, 3], [39, 15], [42, 28], [59, 28], [66, 20], [62, 8], [66, 6], [71, 20], [68, 30], [72, 30], [80, 26], [82, 16], [86, 17], [85, 29], [76, 38], [80, 50], [86, 62], [94, 57], [99, 59], [98, 66], [90, 74], [84, 79], [81, 74], [73, 68], [65, 55], [50, 51], [34, 53]];
    const rider: Line = [[45, 51], [44, 40], [48, 30], [53, 30], [51, 40], [57, 46], [55, 56], [65, 60], [63, 64], [53, 63], [52, 71], [44, 71], [42, 58]];
    const hat: Line = [[40, 80], [58, 79], [58, 81], [53, 82], [52, 88], [45, 87], [44, 82], [40, 82]];
    const house: Line = [[-8, 34], [-8, 56], [2, 68], [12, 56], [12, 34]];
    const painted = [
      wash([[-14, 2], [30, 0], [70, 1], [116, 3], [112, 6], [84, 4], [40, 5], [6, 7], [-12, 5]], mid),
      wash([[-14, 30], [6, 33], [22, 31], [18, 35], [-12, 35]], light),
      wash(house, light), wash([[-11, 55], [2, 71], [15, 55], [12, 54], [2, 66], [-8, 54]], deep, 0.0002), wash([[-1, 34], [-1, 44], [5, 44], [5, 34]], deep, 0.0002), wash([[7, 64], [7, 74], [10, 74], [10, 61]], mid),
      wash([[62, 92], [74, 97], [88, 94], [104, 96], [92, 90], [76, 91]], light), wash([[8, 88], [18, 93], [30, 90], [20, 87]], light), // two clouds
      wash(horse, mid, 0.0003), wash(rider, deep, 0.0005), wash(hat, deep, 0.0005),
      tint(new THREE.CircleGeometry(0.0038, 14), mixRgb(DELFT, GLAZE, 0.8)).translate(-0.04 + 49 * 0.0008, -0.034 + 76 * 0.0008, z + 0.0005),
    ];
    const lay = flat(z + 0.0006);
    const at = (points: Line): Line => points.map(([x, y]): XY => [-0.04 + x * 0.0008, -0.034 + y * 0.0008]);
    const drawn = [
      ...[[[20, 46], [34, 53], [50, 51]], [[65, 55], [73, 68], [81, 74], [84, 79]], [[86, 62], [94, 57], [99, 59]], [[76, 38], [80, 50], [86, 62]], [[42, 28], [59, 28]], [[63, 62], [78, 60], [92, 62]], [[46, 86], [40, 95], [31, 96], [25, 92]]].map((l) => stroke(at(l as unknown as Line), 0.00052, deep, lay)),
      ...[0, 1, 2, 3, 4, 5].map((i) => stroke(at([[-10 + i * 21, 3], [-8 + i * 21, 10 + 4 * chance(i, 121)], [-5 + i * 21, 11]]), 0.0005, deep, lay)), // grass
      tint(new THREE.TorusGeometry(0.056, 0.0006, 4, 60), deep).translate(0, 0, z), tint(new THREE.TorusGeometry(0.0545, 0.00035, 4, 60), mid).translate(0, 0, z),
    ];
    const corners = [0, 1, 2, 3].flatMap((q) => [[0.047, 0.047, 0.0052], [0.054, 0.043, 0.0032], [0.043, 0.054, 0.0032], [0.0555, 0.0555, 0.0036]].map(([x, y, r], i) => tint(new THREE.CircleGeometry(r!, 10), i ? mid : deep).translate(x!, y!, z + 0.0001).rotateZ((q * Math.PI) / 2))); // the ox-heads
    const crackle = Array.from({ length: 14 }, (_, i) => stroke([[(chance(i, 122) - 0.5) * S * 0.9, (chance(i, 123) - 0.5) * S * 0.9], [(chance(i, 122) - 0.5) * S * 0.9 + 0.006, (chance(i, 123) - 0.5) * S * 0.9 + 0.005], [(chance(i, 122) - 0.5) * S * 0.9 + 0.009, (chance(i, 123) - 0.5) * S * 0.9 + 0.013]], 0.00016, [0.66, 0.66, 0.62], flat(z)));
    return {
      parts: [p('bone', clay), p('stone', biscuit), p('bone', [...painted, ...corners]), p('bone', [...drawn, ...crackle])],
      pose: { way: 'stand', spin: 'sway', from: 0.24, pitch: 0.05, fill: 0.94 }, size: 1.7, on: 'stone', lies: [-1.32, 0, 0.1], lift: 0.012,
    };
  },
  /** One leaf of the Gilman House's register, July 1927, torn along the binding: a name, a town, and what the clerk put after it. */
  hotel_leaf: () => {
    const [w, h] = [0.176, 0.132];
    const bend = (x: number, y: number): number => 0.034 * Math.max(0, x / (w / 2) - 0.05) ** 2 + 0.004 * Math.sin(x * 44 + y * 30) + 0.01 * (x / w) * (y / h);
    const page = aged(leafOf(w, h, [0.86, 0.8, 0.64], bend, 0.011), w, h);
    const at: Lay = (x, y) => V(x, y, bend(x, y) + 0.0012);
    const across = (y: number, wide: number, c: Rgb): THREE.BufferGeometry => stroke(Array.from({ length: 9 }, (_, k): XY => [-w / 2 + 0.016 + k * ((w - 0.022) / 8), y]), wide, c, at);
    const down = (x: number): THREE.BufferGeometry => stroke([[x, 0.036], [x, 0.012], [x, -0.012], [x, -0.036], [x, -0.058]], 0.0009, [0.72, 0.44, 0.36], at);
    const ruled = [ // (never thinner than a pixel of the menus' picture: a finer rule breaks into dashes)
      ...Array.from({ length: 10 }, (_, i) => across(0.036 - i * 0.0104, 0.0009, [0.68, 0.68, 0.62])),
      across(0.0372, 0.0011, [0.66, 0.32, 0.27]),
      ...[-0.046, 0.026, 0.06].map(down),
    ];
    const head = capitals('GILMAN HOUSE', 0.006, 0.0465, 0.0088).flatMap((line) => edged(line, 0.0011, 0.0004, INK, at));
    const hand = (y: number, x: number, to: number, tall: number, seed: number, c: Rgb): THREE.BufferGeometry[] => written(x, to, y, tall, seed).map((word) => stroke(word, 0.00042, c, at));
    const entries = [
      ...hand(0.0274, -0.069, -0.05, 0.0034, 131, INK), ...hand(0.0274, -0.042, 0.018, 0.004, 134, INK), ...hand(0.0274, 0.029, 0.057, 0.0036, 137, INK), // he signs
      ...hand(0.0066, -0.042, 0.072, 0.0032, 141, [0.28, 0.17, 0.3]), ...hand(-0.0038, -0.042, 0.05, 0.0032, 144, [0.28, 0.17, 0.3]), // the clerk has the rest of the page
    ];
    return {
      parts: [p('cloth', page), p('cloth', [...ruled, ...head, ...entries])],
      pose: { way: 'stand', spin: 'sway', from: 0.16, pitch: 0.05, fill: 0.95 }, size: 1.6, on: 'stone', lies: [-1.36, 0, -0.1], lift: 0.018,
    };
  },
  /** The last letter: a large sheet covered to its edges in pencil, the hole the pencil went through, and what the hand that wrote it left. */
  last_letter: () => {
    const [w, h] = [0.176, 0.226];
    const bend = (x: number, y: number): number => 0.0045 * Math.abs(Math.sin((y / h) * Math.PI * 1.5 + 0.8)) - 0.003 * Math.max(0, 1 - Math.abs(x) / 0.02) + 0.05 * Math.max(0, -y / (h / 2) - 0.45) ** 2 * (0.4 + x / w);
    const soiled = (x: number, y: number): number => Math.max(0, 1 - Math.hypot(x - 0.06, y + 0.092) / 0.062) + 0.8 * Math.max(0, 1 - Math.hypot(x + 0.082, y + 0.02) / 0.036);
    const sheet = stain(aged(leafOf(w, h, PARCHMENT, bend), w, h, 0.7), (x, y, _z, was) => mixRgb(was, [0.3, 0.29, 0.19], Math.min(0.8, soiled(x, y) * 1.1)));
    const at: Lay = (x, y) => V(x, y, bend(x, y) + 0.0012);
    const lines = Array.from({ length: 17 }, (_, r) => written(-w / 2 + 0.009 + 0.004 * chance(r, 151), w / 2 - 0.007, 0.099 - r * 0.0124, 0.0043 + 0.0016 * chance(r, 152), 153 + r, -0.03 + 0.05 * chance(r, 154)))
      .flat()
      .filter((word) => word.every(([x, y]) => Math.hypot(x - 0.004, y - 0.078) > 0.0075))
      .map((word) => stroke(word, 0.00062, PENCIL, at));
    const hole = [disc(0.0046, 0, [0.05, 0.045, 0.04]).translate(0.004, 0.078, at(0.004, 0.078).z), ...Array.from({ length: 7 }, (_, i) => box(0.0026, 0.0046, 0.0004, 0, 0.0056, 0, scaleRgb(PARCHMENT, 0.8)).rotateX(0.7).rotateZ((i / 7) * Math.PI * 2 + 0.2).translate(0.004, 0.078, at(0.004, 0.078).z + 0.0004))];
    return {
      parts: [p('cloth', sheet), p('cloth', lines), p('cloth', hole)],
      pose: { way: 'stand', spin: 'sway', from: 0.18, pitch: 0.05, fill: 0.96 }, size: 1.4, on: 'stone', lies: [-1.36, 0, 0.12], lift: 0.02,
    };
  },
  /** Barnabas Marsh to his wife: a card folded once, her name on it as a man writes who has to look at each letter. */
  marsh_note: () => {
    const [w, h] = [0.128, 0.084];
    const paper: Rgb = [0.87, 0.82, 0.7];
    const front = (x: number, y: number): number => 0.0022 * Math.sin(x * 40 + 1) + 0.0016 * Math.sin(y * 55);
    const face = aged(leafOf(w, h, paper, front), w, h, 0.8);
    const back = aged(leafOf(w, h, scaleRgb(paper, 0.82), front), w, h, 0.8).translate(0, -h / 2, 0).rotateX(0.16).translate(0, h / 2, -0.0012); // the half behind stands a little off, hinged at the top
    const at: Lay = (x, y) => V(x, y, front(x, y) + 0.0008);
    const name = capitals('EMMELINE', 0, -0.006, 0.0205, 0.11).map((line) => stroke(line, 0.00105, INK, at));
    const wet = Array.from({ length: 6 }, (_, i) => disc(0.0018 + 0.0034 * chance(i, 161), 0, mixRgb(paper, [0.4, 0.42, 0.36], 0.4)).translate(-0.05 + 0.1 * chance(i, 162), -0.036 + 0.022 * chance(i, 163), 0.0042)); // salt water
    const under = stroke([[-0.044, -0.0145], [-0.01, -0.0162], [0.024, -0.0148], [0.046, -0.017]], 0.0007, INK, at);
    return {
      parts: [p('cloth', [face, back]), p('cloth', [...name, under]), p('cloth', wet)],
      pose: { way: 'stand', spin: 'sway', from: 0.24, pitch: 0.06, fill: 0.94 }, size: 1.8, on: 'stone', lies: [-1.3, 0, 0.16], lift: 0.012,
    };
  },
  /** Alice's: a man's left-hand glove in grey kid, the thumb mended with small stitches in a thread that does not quite match. */
  left_hand_glove: (fine) => {
    const tips: readonly (readonly [number, number, number, number, number])[] = [[0.0285, 0.088, 0.043, 0.149, 0.0095], [0.01, 0.094, 0.0145, 0.168, 0.0098], [-0.0095, 0.092, -0.0125, 0.162, 0.0094], [-0.0275, 0.084, -0.0375, 0.137, 0.0084]]; // the first finger to the last: the thumb is on this side of the back of a left hand
    const fingers = tips.map(([x0, y0, x1, y1, r]) => limb([x0, y0, 0], [x1, y1, -0.006], r * 1.08, r * 0.86));
    const hand = melt(0.011, egg([0, 0.058, 0], 0.041, 0.05, 0.0125), limb([-0.004, 0.03, 0], [-0.002, 0.006, 0], 0.0165, 0.0175), ...fingers, limb([0.026, 0.038, 0.002], [0.057, 0.072, 0.004], 0.0125, 0.0112), limb([0.057, 0.072, 0.004], [0.066, 0.096, 0.001], 0.0112, 0.0092));
    const cuff = melt(0.012, limb([-0.014, 0.016, 0], [0.014, 0.016, 0], 0.0145, 0.0145), limb([-0.017, -0.006, 0], [0.017, -0.006, 0], 0.0135, 0.0135), limb([-0.024, -0.034, 0], [0.024, -0.034, 0], 0.013, 0.013));
    const mouth = egg([0, -0.052, 0], 0.033, 0.03, 0.0095); // it is empty, and open where a wrist went in
    const kid = carve(cut(melt(0.012, hand, cuff), mouth, 0.002), [[-0.056, -0.052, -0.022], [0.082, 0.182, 0.022]], fine ? 0.0019 : 0.0034, (at) => {
      const crease = 0.5 + 0.5 * Math.sin(at.y * 210 + Math.sin(at.x * 130) * 2);
      const worn = Math.max(0, (at.y - 0.13) / 0.05);
      return mixRgb(mixRgb(KID, scaleRgb(KID, 0.66), crease * 0.34), [0.4, 0.37, 0.36], Math.min(0.5, worn * 0.4));
    }).scale(1, 1, 0.68); // kid keeps the shape of a hand, but not the thickness of one
    const seam: Rgb = [0.3, 0.3, 0.34];
    const points = [[0.0185, 0.074, 0.024], [0, 0.076, 0.026], [-0.0185, 0.07, 0.022]].map(([x, y, l]) => tube([V(x! * 0.8, y! - l! * 1.6, 0.0088), V(x! * 0.9, y! - l! * 0.7, 0.0093), V(x!, y! + 0.004, 0.0078)], 0.0011, seam, 5, 14)); // the three lines sewn on the back
    const mend: Rgb = [0.86, 0.79, 0.62];
    const stitches = Array.from({ length: 8 }, (_, i) => box(0.0084, 0.0017, 0.0014, 0, 0, 0, mend).rotateZ(-0.62 + (i % 2 ? 0.2 : -0.14)).translate(0.0545 + i * 0.0014, 0.0625 + i * 0.0036, 0.0113 - i * 0.0004));
    const button = [cyl(0.0042, 0.0042, 0.002, [0.78, 0.74, 0.66], 12).rotateX(Math.PI / 2).translate(0.002, -0.02, 0.0096), rivet(0.0011, seam).translate(0.002, -0.02, 0.0108)];
    return {
      parts: [p('leather', kid), p('cloth', points), p('cloth', stitches), p('bone', button)],
      pose: { way: 'stand', spin: 'sway', from: 0.3, pitch: 0.05, fill: 0.94 }, size: 1.35, on: 'stone', lies: [-Math.PI / 2, 0, 0.3], lift: 0.012,
    };
  },
  /** The Major's: a black leather case with a brass catch, as deep as what is in it needs, scuffed where it has been set down. */
  black_case: () => {
    const [w, h, d] = [0.252, 0.236, 0.216];
    const hide: Rgb = [0.125, 0.12, 0.13];
    const worn: Rgb = [0.3, 0.2, 0.13]; // where the black has gone from the corners
    const seat = h * 0.7; // where the lid closes on it
    const body = [
      slab(rounded(w, seat, 0.012), d, 0.007, hide, 2).translate(0, seat / 2, 0),
      slab(rounded(w + 0.006, h - seat, 0.014), d + 0.006, 0.008, scaleRgb(hide, 1.12), 2).translate(0, seat + (h - seat) / 2 + 0.002, 0),
    ];
    const gap = box(w - 0.008, 0.004, d - 0.006, 0, seat + 0.001, 0, [0.02, 0.018, 0.02]);
    const straps = [-1, 1].flatMap((s) => [
      box(0.022, h + 0.004, 0.004, s * 0.078, h / 2 + 0.002, d / 2 + 0.003, scaleRgb(hide, 1.7)), box(0.022, 0.004, d + 0.012, s * 0.078, h + 0.004, 0, scaleRgb(hide, 1.7)), box(0.022, h, 0.004, s * 0.078, h / 2, -d / 2 - 0.003, scaleRgb(hide, 1.7)),
    ]);
    const stitched = [-1, 1].flatMap((s) => Array.from({ length: 22 }, (_, i) => box(0.0012, 0.0052, 0.0012, s * 0.078 + 0.0085, 0.012 + i * 0.0102, d / 2 + 0.0056, [0.5, 0.42, 0.3])));
    const corners = [-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [0.012, seat - 0.012, h - 0.008].map((y, i) => tint(new THREE.SphereGeometry(0.0135, 8, 6), jitter(worn, i + sx + sz * 2, 0.3)).scale(1, 0.8, 1).translate(sx * (w / 2 - 0.0085 + (i > 1 ? 0.003 : 0)), y, sz * (d / 2 - 0.0085 + (i > 1 ? 0.003 : 0))))));
    const handle = [tube([V(-0.05, h + 0.006, 0), V(-0.046, h + 0.03, 0), V(-0.018, h + 0.041, 0), V(0.018, h + 0.041, 0), V(0.046, h + 0.03, 0), V(0.05, h + 0.006, 0)], 0.0072, BLACK, 8, 36), tube([V(-0.03, h + 0.038, 0), V(0, h + 0.0425, 0), V(0.03, h + 0.038, 0)], 0.0098, scaleRgb(hide, 1.5), 8, 14)];
    const brass = [
      ...[-1, 1].map((s) => box(0.02, 0.0045, 0.022, s * 0.05, h + 0.006, 0, BRASS)),
      ...[-1, 1].flatMap((s) => [box(0.03, 0.022, 0.0026, s * 0.078, seat - 0.034, d / 2 + 0.0065, BRASS), box(0.018, 0.011, 0.0034, s * 0.078, seat - 0.034, d / 2 + 0.0068, scaleRgb(hide, 1.7)), box(0.003, 0.02, 0.0026, s * 0.078, seat - 0.034, d / 2 + 0.0092, GOLD)]), // the buckles
      box(0.044, 0.036, 0.0032, 0, seat - 0.02, d / 2 + 0.0025, BRASS), box(0.02, 0.034, 0.005, 0, seat + 0.008, d / 2 + 0.006, GOLD), cyl(0.0052, 0.0052, 0.004, GOLD, 12).rotateX(Math.PI / 2).translate(0, seat - 0.013, d / 2 + 0.0085), // the catch
      ...[-1, 1].flatMap((s) => [-1, 1].map((q) => rivet(0.0021, GOLD).translate(s * 0.0175, seat - 0.02 + q * 0.0135, d / 2 + 0.0045))),
      ...[-1, 1].flatMap((s) => [-1, 1].map((q) => rivet(0.006, SILVER).scale(1, 0.5, 1).translate(s * (w / 2 - 0.024), 0, q * (d / 2 - 0.024)))),
    ];
    const keyhole = box(0.0028, 0.0085, 0.001, 0, seat - 0.0285, d / 2 + 0.0044, [0.04, 0.03, 0.03]);
    return {
      parts: [p('leather', [...body, gap, ...corners]), p('leather', [...straps, ...handle]), p('metal', brass), p('cloth', [...stitched, keyhole])],
      pose: { way: 'stand', spin: 'sway', from: 0.5, pitch: 0.2, fill: 0.92 }, size: 1.15, on: 'ground',
    };
  },
  /** What is left of the surveyor: his sister's knitting, dropped in a loose S, the stripes narrower toward the end where the blue ran short, and one of his pencils caught in it. */
  surveyors_muffler: (fine) => {
    const way = new THREE.CatmullRomCurve3([V(-0.125, 0.006, -0.1), V(-0.03, 0.007, -0.093), V(0.085, 0.007, -0.088), V(0.142, 0.011, -0.05), V(0.1, 0.019, -0.012), V(0, 0.021, 0.002), V(-0.1, 0.019, 0.008), V(-0.145, 0.014, 0.046), V(-0.095, 0.008, 0.084), V(0.01, 0.007, 0.088), V(0.13, 0.006, 0.108)], false, 'centripetal');
    const [steps, round] = fine ? [420, 64] : [170, 28];
    const long = way.getLength();
    const ends: number[] = []; // where one colour gives way to the other, metres along it: broad at the one end, and at the other whatever wool there was
    for (let at = 0, wide = 0.072; at < long; wide = Math.max(0.02, wide * 0.89)) ends.push((at += wide));
    const geo = new THREE.PlaneGeometry(1, 1, steps, round);
    const [pos, col] = [geo.getAttribute('position'), new Float32Array((steps + 1) * (round + 1) * 3)];
    const lay = (u: number, a: number, out: number): THREE.Vector3 => { // a point of its skin: `u` along it, `a` about it
      const at = way.getPointAt(u);
      const on = way.getTangentAt(u);
      const side = V(on.z, 0, -on.x).normalize();
      const turn = way.getTangentAt(Math.min(1, u + 0.02)).angleTo(way.getTangentAt(Math.max(0, u - 0.02)));
      const [w, t] = [0.043 - 0.02 * Math.min(1, turn / 0.6) + 0.002 * Math.sin(u * 41), 0.0055 + 0.006 * Math.min(1, turn / 0.6)]; // it bunches where it turns
      const across = Math.cos(a);
      const roll = 0.004 * across * across * Math.sin(u * 29 + 1) * Math.sign(across); // its edges curl, as knitting's do
      return at.addScaledVector(side, across * (w + out)).add(V(0, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * (t + out) + roll, 0));
    };
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const blue = ends.filter((e) => e < u * long).length % 2 === 1;
      for (let j = 0; j <= round; j++) {
        const a = (j / round) * Math.PI * 2;
        const rib = Math.cos(Math.cos(a) * 24); // the ribs run its length, and each row of stitches slants from rib to rib
        const stitch = Math.sin(u * long * 1150 + 1.6 * Math.abs(Math.sin(Math.cos(a) * 12)) * 2);
        const v = lay(u, a, 0.0011 * rib + (fine ? 0.0004 * stitch : 0));
        const k = j + (round + 1) * i;
        pos.setXYZ(k, v.x, v.y, v.z);
        col.set(scaleRgb(blue ? WOOL_BLUE! : CREAM!, 0.84 + 0.13 * rib + (fine ? 0.08 * stitch : 0)), k * 3);
      }
    }
    // (PlaneGeometry counts its points row by row: `round` of them about it, `steps` along it)
    const index: number[] = [];
    for (let i = 0; i < steps; i++) for (let j = 0; j < round; j++) {
      const [q, r] = [i * (round + 1) + j, (i + 1) * (round + 1) + j];
      index.push(q, q + 1, r, r, q + 1, r + 1);
    }
    geo.setIndex(index);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const fringe = [0, 1].flatMap((end) => Array.from({ length: 11 }, (_, i) => {
      const from = lay(end, Math.acos(-0.92 + (i / 10) * 1.84), 0);
      const on = way.getTangentAt(end).multiplyScalar(end ? 1 : -1);
      const l = 0.017 + 0.006 * chance(i, 181 + end);
      const side = (chance(i, 183 + end) - 0.5) * 0.012;
      return tube([V(from.x - on.x * 0.003, 0.0045, from.z - on.z * 0.003), V(from.x + on.x * l * 0.5, 0.0042, from.z + on.z * l * 0.5 + side * 0.4), V(from.x + on.x * l, 0.0016, from.z + on.z * l + side)], 0.0019, jitter((end ? ends.length % 2 === 0 : false) ? WOOL_BLUE! : CREAM!, i, 0.12), 5, 8, 0.7);
    }));
    const lead = pencil(0.128);
    const caught = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(0.07).rotateY(-0.5).translate(0.012, 0.0275, 0.004);
    return {
      parts: [p('cloth', [geo, ...fringe]), p('wood', lead.wood.map(caught)), p('metal', lead.metal.map(caught))],
      pose: { way: 'stand', spin: 'sway', from: 0.3, pitch: 0.86, fill: 0.96 }, size: 2.4, on: 'ground',
    };
  },
  /** His field-book: narrow, in black oilcloth, fat with what he has written, and open where he left off: the one figure, and the same on the page before. */
  field_book: () => {
    const [W, D] = [0.078, 0.158];
    const rise = (x: number): number => 0.0125 + 0.0105 * Math.sin(Math.min(1, x / 0.024) * 1.45) * (1 - 0.5 * (x / W) ** 1.5);
    const pages = [1, -1].flatMap((s) => {
      const block = new THREE.Shape();
      block.moveTo(0, 0.004);
      for (let i = 0; i <= 14; i++) block.lineTo((s * i * W) / 14, rise((i * W) / 14));
      block.lineTo(s * W, 0.004);
      block.lineTo(0, 0.004);
      const paper = stain(tint(new THREE.ExtrudeGeometry(block, { depth: D, bevelEnabled: false }).translate(0, 0, -D / 2), [0.86, 0.82, 0.7]), (x, y, z, was) =>
        mixRgb(was, [0.5, 0.42, 0.32], Math.min(0.7, Math.max(0, Math.max(Math.abs(x) / W, Math.abs(z) / (D / 2)) - 0.82) * 2.4 + (y < rise(Math.abs(x)) - 0.0012 ? 0.26 : 0))));
      const leaves = [0, 1, 2, 3, 4].map((i) => box(0.0009, 0.0005, D - 0.003, s * (W + 0.0003), 0.0062 + i * 0.0018, 0, [0.44, 0.36, 0.27])); // the leaves' edges, thumbed
      return [paper, ...leaves];
    });
    const on = (s: 1 | -1): Lay => (x, y) => V(s * 0.047 + x, rise(Math.abs(s * 0.047 + x)) + 0.0006, -y);
    const ruled = ([1, -1] as const).flatMap((s) => [
      ...Array.from({ length: 13 }, (_, r) => tube([0.008, 0.024, 0.04, 0.056, 0.074].map((x) => V(s * x, rise(x) + 0.0003, -0.066 + r * 0.011)), 0.00026, [0.5, 0.6, 0.68], 3, 10)),
      tube([V(s * 0.07, rise(0.07) + 0.0004, -D / 2 + 0.003), V(s * 0.07, rise(0.07) + 0.0004, D / 2 - 0.003)], 0.00034, [0.68, 0.3, 0.26], 3, 4),
    ]);
    const figures = ([1, -1] as const).flatMap((s) => [
      ...capitals(`160' 3"`, s > 0 ? -0.002 : 0.001, s > 0 ? 0.006 : 0.0125, 0.0132, 0.09),
      ...(s > 0 ? [[[-0.022, 0.0012], [-0.008, -0.0002], [0.01, 0.0004], [0.021, -0.0008]]] : [[[-0.018, 0.0078], [0, 0.0068], [0.021, 0.0074]]]) as unknown as Line[],
    ].map((line) => stroke(line, 0.00065, PENCIL, on(s))));
    const oilcloth: Rgb = [0.15, 0.15, 0.16];
    const boards = [1, -1].map((s) => slab(rounded(W + 0.007, D + 0.012, 0.007), 0.0042, 0.0012, oilcloth, 2).rotateX(-Math.PI / 2).translate(s * (W / 2 + 0.0035), 0.0022, 0));
    const band = tube([V(-W - 0.004, 0.003, -0.034), V(-W - 0.0065, 0.0075, -0.012), V(-W - 0.0125, 0.002, 0.018), V(-W - 0.0105, 0.0016, 0.046), V(-W - 0.004, 0.003, 0.062)], 0.0016, [0.3, 0.12, 0.12], 6, 26); // the elastic that will not go round it any more
    const lead = pencil(0.112, 0.0033);
    const laid = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateY(1.53).translate(0.001, 0.0185, 0.018); // in the gutter
    return {
      parts: [p('leather', [...boards, box(0.012, 0.005, D + 0.01, 0, 0.0022, 0, scaleRgb(oilcloth, 0.8)), band]), p('cloth', pages), p('cloth', [...ruled, ...figures]), p('wood', lead.wood.map(laid)), p('metal', lead.metal.map(laid))],
      pose: { way: 'stand', spin: 'sway', from: 0.2, pitch: 0.86, fill: 1.0 }, size: 1.7, on: 'stone',
    };
  },
  khephnes_case: khephnesCase,
};
