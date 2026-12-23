/**
 * The harbours' own pieces (2026-12-23; world/piers.ts stands them, world/harbours.ts says where): a bay of a timber pier (boards on stringers, a cap across
 * its piles, braces between them), a pile, a bay of a mole of basalt ("not unlike parts of the Giant's Causeway"), a skiff afloat or turned over on the
 * strand, and a black galley. In the piece's own frame, feet at the origin, +z out to sea. `v` is how far gone a timber piece is, in tenths. Render only.
 */

import * as THREE from 'three';
import { WORLD } from '../data/tuning';
import type { Prop } from '../world/props';
import { lampPieces } from './hangLamp';
import { shipLantern } from './lampForms';
import { box, insideOut, tileUv, tint } from './meshKit';
import { moving, type Move } from './motion';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { cyl, endGrain, flankAndEnds, join, shadeBelow, stem } from './propKit';
import type { Piece } from './propShapes';
import { rnd } from './workKit';

const GREY: Rgb = [0.52, 0.55, 0.54]; // boards the salt and the sun have had (the wood's own pattern is a red brown)
const LOG: Rgb = [0.47, 0.46, 0.42];
const WEED: Rgb = [0.2, 0.26, 0.17]; // what grows on a pile as far up as the sea comes
const TIDE = 0.55; // metres over the sea's level that is

const BOARD = 0.06; // metres a board is thick
const STRINGER = 0.26;
const CAP = 0.28;

/** A beam of a square section from one point to another. */
function beam(a: readonly [number, number, number], b: readonly [number, number, number], wide: number, deep: number, c: Rgb): THREE.BufferGeometry {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const g = tileUv(box(wide, deep, len, 0, 0, 0, c), Math.max(wide, deep), len);
  const across = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize();
  const m = new THREE.Matrix4().makeBasis(across, new THREE.Vector3().crossVectors(d.clone().normalize(), across), d.normalize());
  return g.applyMatrix4(m).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/** Darkens and greens what of a geometry the sea reaches, `level` metres up it, along a ragged line. */
function weedy(geo: THREE.BufferGeometry, level: number, salt: number): THREE.BufferGeometry {
  const [pos, col] = [geo.getAttribute('position'), geo.getAttribute('color')];
  for (let i = 0; i < pos.count; i++) {
    const up = (level + 0.35 * (rnd(salt, Math.round(pos.getX(i) * 7) + Math.round(pos.getZ(i) * 7) * 31) - 0.5) - pos.getY(i)) / 0.5;
    const c = mixRgb([col.getX(i), col.getY(i), col.getZ(i)], WEED, 0.85 * Math.min(1, Math.max(0, up)));
    col.setXYZ(i, c[0], c[1], c[2]);
  }
  return geo;
}

/** A bay of a pier: `w` its half breadth, `d` half its length, its boards' tops at `h`. */
export function workPier(p: Prop): Piece[] {
  const [W, D, H, gone] = [p.w, p.d, p.h, (p.set?.v ?? 0) / 10];
  const r = (i: number): number => rnd(p.seed, i);
  const parts: THREE.BufferGeometry[] = [];
  const tone = (i: number, k = 1): Rgb => scaleRgb(GREY, k * (0.72 + 0.42 * r(i)));
  const n = Math.max(4, Math.round((2 * D) / 0.26));
  const wide = (2 * D) / n;
  for (let k = 0; k < n; k++) {
    const roll = r(k * 5);
    if (roll < 0.02 + 0.24 * gone) continue; // (one is gone, and the water shows)
    const short = roll > 1 - 0.3 * gone; // ...and one has broken off, its end hanging
    const [len, side] = [short ? W * (0.7 + 0.5 * r(k * 5 + 1)) : 2 * W + 0.1 * r(k * 5 + 1) - 0.02, r(k * 5 + 2) < 0.5 ? -1 : 1];
    const g = tileUv(box(len, BOARD, wide - 0.018, 0, 0, 0, tone(k * 5 + 3)), len, wide);
    g.rotateZ(short ? side * -0.05 : (r(k * 5 + 4) - 0.5) * 0.008).rotateY((r(k * 5 + 5) - 0.5) * (0.012 + 0.05 * gone));
    parts.push(g.translate(short ? side * (W - len / 2) : (r(k * 5 + 6) - 0.5) * 0.06, H - BOARD / 2 - 0.012 * r(k * 5 + 7), -D + (k + 0.5) * wide));
  }
  const under = H - BOARD - 0.012;
  for (let k = 0; k < 4; k++) parts.push(tileUv(box(0.15, STRINGER, 2 * D, (-1 + (2 * k) / 3) * (W - 0.32), under - STRINGER / 2, 0, tone(200 + k, 0.8)), 0.4, 2 * D));
  parts.push(tileUv(box(2 * W + 0.72, CAP, 0.24, 0, under - STRINGER - CAP / 2, D, tone(210, 0.74)), 2 * W, CAP));
  if (H > 2) { // braces, across between the two piles of a joint and along from one joint to the next
    const [top, low] = [under - STRINGER - CAP - 0.1, Math.max(0.1, H - 2.9)];
    if (r(220) > gone * 0.5) parts.push(beam([-W - 0.1, top, D + 0.15], [W + 0.1, low, D + 0.15], 0.2, 0.06, tone(221, 0.7)));
    if (r(222) > gone * 0.7) parts.push(beam([W + 0.1, top, D - 0.15], [-W - 0.1, low, D - 0.15], 0.2, 0.06, tone(223, 0.7)));
    for (const s of [-1, 1]) if (r(224 + s) > gone) {
      const up = r(227 + s) < 0.5 ? 1 : -1;
      parts.push(beam([s * (W + 0.36), up > 0 ? low : top, -D], [s * (W + 0.36), up > 0 ? top : low, D], 0.06, 0.2, tone(230 + s, 0.72)));
    }
  }
  return [{ mat: 'wood', geo: shadeBelow(weedy(join(parts), WORLD.seaLevel + TIDE - (p.y ?? 0), p.seed), 0.35) }];
}

/** A pile: a log `h` tall and `w` through its middle, a little off the upright, weeded as high as the tide, its top worn or (gone) broken off aslant. */
export function workPile(p: Prop): Piece[] {
  const [R, H, gone] = [p.w, p.h, (p.set?.v ?? 0) / 10];
  const r = (i: number): number => rnd(p.seed, i);
  const c = scaleRgb(LOG, 0.8 + 0.35 * r(1));
  const rows = Math.max(3, Math.round(H / 0.8));
  const log = endGrain(cyl(R * 1.12, R * 0.94, H, 9, c, rows), scaleRgb(c, 0.8), scaleRgb(GREY, 1.15));
  const pos = log.getAttribute('position');
  const [slant, way] = [gone > 0.2 && r(2) < gone ? 0.5 + 0.9 * r(3) : 0.06, r(4) * Math.PI * 2];
  for (let i = 0; i < pos.count; i++) { // a broken top runs up to a splinter at one side
    if (pos.getY(i) < H - 0.01) continue;
    pos.setY(i, H + slant * (pos.getX(i) * Math.cos(way) + pos.getZ(i) * Math.sin(way)) - slant * R);
  }
  log.computeVertexNormals();
  weedy(log, WORLD.seaLevel + TIDE - (p.y ?? 0), p.seed);
  const lean = (0.012 + 0.05 * gone) * r(5);
  log.rotateX(lean * Math.cos(r(6) * 6.283)).rotateZ(lean * Math.sin(r(6) * 6.283));
  const [flank, ends] = flankAndEnds(log);
  const out: Piece[] = [{ mat: 'bark', geo: flank }, { mat: 'wood', geo: ends }];
  if (r(7) < 0.4 && gone < 0.8) { // a rope's turns about it, where boats have lain
    const at = H - 0.34 - 0.2 * r(8);
    out.push({ mat: 'cloth', geo: join([0, 1, 2].map((k) => cyl(R * 1.24, R * 1.24, 0.055, 9, scaleRgb([0.56, 0.48, 0.34], 0.85 + 0.1 * k)).translate(0, at + k * 0.058, 0))) });
  }
  return out;
}

const HEX = 6;
/** A bay of a mole: columns of basalt packed as the rock grew them, the tops all but level, the flanks sheer. Four rows to a bay, so one goes on from the last. */
export function workMole(p: Prop): Piece[] {
  const [W, D, H] = [p.w, p.d, p.h];
  const R = D / 3; // (a row is one and a half of a column's radius from the next)
  const apart = Math.sqrt(3) * R;
  const parts: THREE.BufferGeometry[] = [];
  for (let j = 0; j < 4; j++) for (let i = -4; i <= 4; i++) {
    const x = (i + (j % 2) / 2) * apart;
    if (Math.abs(x) > W - 0.12) continue;
    const seed = i * 13 + j * 71;
    const flank = Math.abs(x) > W - 0.12 - apart;
    const top = H - 0.05 * rnd(p.seed, seed) - (flank ? 0.05 * rnd(p.seed, seed + 1) : 0);
    const tall = flank ? top : 0.4;
    const c = scaleRgb([0.33, 0.34, 0.38], 0.8 + 0.4 * rnd(p.seed, seed + 2));
    const g = cyl(R * 0.985, R * 0.985, tall, HEX, c, flank ? Math.max(1, Math.round(tall / 0.9)) : 1).toNonIndexed().rotateY(0).translate(x, top - tall, -D + (j + 0.5) * 1.5 * R);
    g.computeVertexNormals(); // (a column's faces are flat)
    parts.push(g);
  }
  return [{ mat: 'rock', geo: weedy(join(parts), WORLD.seaLevel + TIDE - (p.y ?? 0), p.seed) }];
}

/** The lines of a hull: from stern (0) to bow (1), its half beam as a share of the widest, and how high its rail and its keel stand as shares of its depth. */
interface Lines { beam(t: number): number; rail(t: number): number; keel(t: number): number }

/** A hull lofted through its stations: the shell outside and in, and the rail between them. `l` is half its length, `b` half its beam, `h` its depth. */
function hull(l: number, b: number, h: number, by: Lines, c: Rgb, inner: Rgb, skin: number): THREE.BufferGeometry[] {
  const [N, M] = [12, 5]; // stations along, points down each side
  const ring = (t: number, off: number): THREE.Vector3[] => {
    const [half, top, foot] = [Math.max(0.02, b * by.beam(t) - off), h * by.rail(t), h * by.keel(t) + off];
    return Array.from({ length: 2 * M + 1 }, (_, k) => {
      const a = ((k - M) / M) * (Math.PI / 2); // from one rail (-90 degrees) round the keel to the other
      return new THREE.Vector3(half * Math.sign(a) * Math.abs(Math.sin(a)) ** 0.75, foot + (top - foot) * (1 - Math.cos(a) ** 0.85), 0);
    });
  };
  const shell = (off: number, tone: Rgb): THREE.BufferGeometry => {
    const [pos, uv, index]: [number[], number[], number[]] = [[], [], []];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const z = -l + 2 * l * t;
      ring(t, off).forEach((v, k) => {
        pos.push(v.x, v.y, z + (t === 1 ? -off : t === 0 ? off : 0));
        uv.push(((k - M) * h) / M, z / 2);
      });
    }
    const w = 2 * M + 1;
    for (let i = 0; i < N; i++) for (let k = 0; k < 2 * M; k++) {
      const a = i * w + k;
      index.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
    }
    const first = pos.length / 3; // the transom, with points of its own: its boards go across it (on the shell's it was all one spot of the wood)
    for (let k = 0; k < w; k++) {
      pos.push(pos[3 * k]!, pos[3 * k + 1]!, pos[3 * k + 2]!);
      uv.push(pos[3 * k]! / 2, pos[3 * k + 1]! / 2);
    }
    for (let k = 1; k < 2 * M; k++) index.push(first, first + k + 1, first + k);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    return tint(flat, tone);
  };
  const rail: THREE.BufferGeometry[] = [];
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
    const at = (j: number): [number, number, number] => [s * Math.max(0.03, b * by.beam(j / N) - skin / 2), h * by.rail(j / N), -l + (2 * l * j) / N];
    rail.push(beam(at(i), at(i + 1), skin * 1.7, skin * 1.3, scaleRgb(c, 1.15)));
  }
  return [shell(0, c), insideOut(shell(skin, inner)), ...rail];
}

/** Riding at its mooring: a slow roll about its length, and the swell under it. */
const afloat = (seed: number, roll: number, bob: number, y: number): Move => ({ pivot: [0, y, 0], axis: [0, 0, 1], swing: roll, rate: 0.7 + 0.3 * rnd(seed, 90), phase: 6.283 * rnd(seed, 91), bob, bobRate: 0.8 });

/** A skiff, `d` half its length and `w` half its beam: afloat with its oars shipped (`v` 0), or turned over on the strand (1). */
export function workSkiff(p: Prop): Piece[] {
  const [b, l, h, over] = [p.w, p.d, p.h, (p.set?.v ?? 0) > 0];
  const c = mixRgb(scaleRgb(GREY, 0.85 + 0.25 * rnd(p.seed, 1)), p.set?.tint ?? GREY, p.set?.tint ? 0.6 : 0);
  const lines: Lines = { beam: (t) => (t < 0.45 ? 0.72 + 0.28 * Math.sin((t / 0.45) * (Math.PI / 2)) : Math.max(0.02, 1 - ((t - 0.45) / 0.55) ** 2.3)), rail: (t) => 0.86 + 0.14 * (2 * t - 1) ** 2 + 0.1 * Math.max(0, t - 0.6), keel: (t) => (t > 0.8 ? ((t - 0.8) / 0.2) ** 2 * 0.5 : 0) };
  const parts = hull(l, b, h, lines, c, scaleRgb(c, 0.72), 0.035);
  for (const t of [0.12, 0.42, 0.7]) parts.push(tileUv(box(2 * b * lines.beam(t) * 0.94, 0.035, 0.24, 0, h * 0.62, -l + 2 * l * t, scaleRgb(c, 1.05)), 2 * b, 0.24)); // its thwarts
  if (over) { // keel up, propped on its rail
    const g = join(parts.map((q) => (q.index ? q.toNonIndexed() : q))).translate(0, -h * 0.9, 0).rotateZ(Math.PI - 0.12).translate(0, 0.06, 0);
    return [{ mat: 'wood', geo: g }];
  }
  for (const s of [-1, 1]) parts.push(stem([s * b * 0.3, h * 0.72, -l * 0.62], [s * b * 0.36, h * 0.78, l * 0.42], 0.028, 0.024, 5, scaleRgb(GREY, 1.05)), box(0.13, 0.025, 0.5, s * b * 0.37, h * 0.79, l * 0.5, scaleRgb(GREY, 0.95))); // the oars along her
  return [{ mat: 'wood', geo: moving(join(parts.map((q) => (q.index ? q.toNonIndexed() : q))), afloat(p.seed, 0.05, 0.07, h * 0.3)) }];
}

const TAR: Rgb = [0.15, 0.13, 0.15];
/** A black galley of the men with the queer turbans, `d` half her length: a high stern with its lamp, her oars run out on the side to the sea, and one mast with its sail furled. */
export function workGalley(p: Prop): Piece[] {
  const [b, l, h] = [p.w, p.d, p.h];
  const lines: Lines = { beam: (t) => (t < 0.3 ? 0.62 + 0.38 * Math.sin((t / 0.3) * (Math.PI / 2)) : t < 0.6 ? 1 : Math.max(0.03, 1 - ((t - 0.6) / 0.4) ** 1.9)), rail: (t) => 0.72 + 0.55 * Math.max(0, 0.32 - t) * 2.6 + 0.5 * Math.max(0, t - 0.7) ** 1.3 * 2, keel: (t) => (t > 0.75 ? ((t - 0.75) / 0.25) ** 2 * 0.7 : t < 0.1 ? (0.1 - t) * 2 : 0) };
  const wood = hull(l, b, h, lines, TAR, scaleRgb(TAR, 1.3), 0.1);
  const deck = h * 0.55;
  for (let i = 0; i < 9; i++) { // her deck, in lengths as broad as she is there
    const t = 0.08 + (i + 0.5) * (0.8 / 9);
    wood.push(tileUv(box(2 * b * lines.beam(t) - 0.16, 0.08, (2 * l * 0.8) / 9, 0, deck, -l + 2 * l * t, scaleRgb([0.34, 0.29, 0.25], 0.85 + 0.25 * rnd(p.seed, i))), 2 * b, 2));
  }
  wood.push(tileUv(box(2 * b * 0.86, h * 0.34, l * 0.3, 0, deck + h * 0.17, -l * 0.8, scaleRgb(TAR, 1.35)), 2 * b, 2)); // the house at her stern
  const mast = deck + l * 1.05;
  wood.push(stem([0, deck, l * 0.06], [0, mast, l * 0.02], 0.2, 0.1, 7, scaleRgb(TAR, 1.7)), stem([-l * 0.36, mast * 0.86, l * 0.04], [l * 0.36, mast * 0.88, l * 0.04], 0.09, 0.07, 6, scaleRgb(TAR, 1.6)));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { // her oars: trailed along her side by the pier, run out on the other
    const z = -l * 0.42 + i * l * 0.105;
    const [from, to]: [[number, number, number], [number, number, number]] = [[s * b * 0.9, h * 0.6, z], s > 0 ? [s * (b + 2.6), h * 0.16, z - 0.7] : [s * (b + 0.35), h * 0.3, z - 2.6]];
    wood.push(stem(from, to, 0.045, 0.035, 4, scaleRgb([0.3, 0.25, 0.2], 0.8 + 0.3 * rnd(p.seed, 20 + i))));
  }
  const furled: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) furled.push(tint(new THREE.IcosahedronGeometry(1, 1).scale(l * 0.05, 0.2 + 0.06 * rnd(p.seed, 40 + i), 0.2), scaleRgb([0.3, 0.27, 0.27], 0.85 + 0.3 * rnd(p.seed, 50 + i))).translate(-l * 0.31 + i * l * 0.0886, mast * 0.86 - 0.16 + i * 0.003 * l, l * 0.06));
  const ropes: THREE.BufferGeometry[] = [];
  for (const [x, z] of [[-b * 0.95, -l * 0.2], [b * 0.95, -l * 0.2], [-b * 0.9, l * 0.3], [b * 0.9, l * 0.3], [0, l * 0.96], [0, -l * 0.72]] as const) ropes.push(stem([x, h * 0.72, z], [0, mast * 0.94, l * 0.03], 0.022, 0.018, 3, [0.24, 0.2, 0.17]));
  const post: [number, number, number] = [0, h * 1.26, -l * 0.93]; // (her lantern stands on it)
  wood.push(stem([0, h * 0.9, -l * 0.95], post, 0.05, 0.04, 5, TAR));
  const ride = afloat(p.seed, 0.028, 0.09, h * 0.3);
  const flat = (list: THREE.BufferGeometry[]): THREE.BufferGeometry => join(list.map((q) => (q.index ? q.toNonIndexed() : q)));
  return [
    { mat: 'wood', geo: moving(flat(wood), ride) },
    { mat: 'cloth', geo: moving(flat([...furled, ...ropes]), ride) },
    ...lampPieces(shipLantern(1.5, scaleRgb(TAR, 2.6)), [0, post[1] + 1.5 * 0.525, post[2]], ride, { power: 1 }),
  ];
}
