/**
 * What is left of a wall's paper (2026-12-23, asked: the Witch House, the Unnamable's and the Rue d'Auseil's peeling paper had been flat boxes of
 * one colour hung before bare plaster, and read as nothing): lengths half a metre wide still on the wall in the damask of render/texturePlaces.ts
 * `paper`, torn along the foot and the head with the white of the tear showing; one let go at its foot curls up off the wall, one let go at its
 * head has fallen forward and hangs over itself, its pale back out; scraps lie about them. Built in a wall's own frame (x along it, y up, z out of
 * its face into the room). `sheet` goes to a room's `paper` group (its UVs are its own: two metres to the unit, a length begun on the pattern's
 * seam), `back` to its `cloth`. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rgb } from '../palette';

export interface TornPaper { sheet: THREE.BufferGeometry; back: THREE.BufferGeometry }

const WIDE = 0.5; // a length's width in metres: the pattern's own drop (thirty-two of its texels)
const COLS = 12;
const LIES = 0.014; // metres off the wall's face where it still holds
const BACK: Rgb = [0.66, 0.6, 0.48];

const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

type Point = readonly [x: number, y: number, z: number];

/** A grid of `rows` by COLS points, its face toward +z where it lies flat (`out`), or its back; coloured by `shade`, its UVs the length's own. */
function cloth(rows: readonly (readonly { p: Point; u: number; v: number; c: Rgb }[])[], out: boolean): THREE.BufferGeometry {
  const [pos, uv, col, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const row of rows) for (const q of row) { pos.push(...q.p); uv.push(q.u, q.v); col.push(...q.c); }
  const w = rows[0]!.length;
  for (let j = 0; j + 1 < rows.length; j++) {
    for (let i = 0; i + 1 < w; i++) {
      const [a, b, c, d] = [j * w + i, j * w + i + 1, (j + 1) * w + i, (j + 1) * w + i + 1]; // rows run downward
      if (out) index.push(a, c, b, b, c, d);
      else index.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const mul = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

/** One length from `head` down to `foot`, its left edge at x; `way`: flat on the wall, its foot curled up, or its head fallen forward. */
function length(x: number, foot: number, head: number, way: 'flat' | 'curl' | 'fallen', first: number, seed: number, tone: Rgb): { sheet: THREE.BufferGeometry[]; back: THREE.BufferGeometry[] } {
  const r = (i: number): number => rnd(seed, i);
  const tear = (i: number, salt: number, deep: number): number => deep * (0.5 * Math.sin(i * 0.55 + r(salt) * 6.3) + 0.3 * Math.sin(i * 1.7 + r(salt + 1) * 6.3) + 0.55 * (r(salt + 2 + i) - 0.5));
  const headAt = Array.from({ length: COLS + 1 }, (_, i) => head + (way === 'fallen' ? 0 : tear(i, 20, 0.09)));
  const footAt = Array.from({ length: COLS + 1 }, (_, i) => foot + tear(i, 50, way === 'curl' ? 0.03 : 0.12));
  const loose = way === 'curl' ? 0.42 + 0.3 * r(1) : way === 'fallen' ? 0.6 + 0.45 * r(1) : 0; // metres of it off the wall
  const lean = (r(2) - 0.5) * 0.3; // one side lets go before the other
  const turn = way === 'fallen' ? 0.085 + 0.02 * r(3) : 0.075 + 0.05 * r(3); // the bend's radius: past the reach of the wall's snapped depth (tests/dungeonView)
  const most = way === 'fallen' ? Math.PI - 0.06 : 2.6 + 1.3 * r(4);
  const grid = (from: 'wall' | 'loose'): { p: Point; u: number; v: number; c: Rgb }[][] => {
    const rows = from === 'wall' ? 5 : 16;
    const out: { p: Point; u: number; v: number; c: Rgb }[][] = Array.from({ length: rows + 1 }, () => []);
    for (let i = 0; i <= COLS; i++) {
      const xi = i / COLS;
      const px = x + xi * WIDE + (i === 0 || i === COLS ? 0.004 * (r(70 + i) - 0.5) : 0);
      const [top, low] = [headAt[i]!, footAt[i]!];
      const free = loose ? Math.max(0.2, loose + lean * (xi - 0.5) + 0.03 * Math.sin(i * 0.9 + r(5) * 6)) : 0;
      const u = (first * WIDE + xi * WIDE) / 2;
      if (from === 'wall') {
        const [hi, lo] = way === 'fallen' ? [top - free, low] : [top, low + free];
        for (let j = 0; j <= rows; j++) {
          const y = hi + (lo - hi) * (j / rows);
          out[j]!.push({ p: [px, y, LIES], u, v: y / 2, c: mul(tone, (0.82 + 0.18 * rnd(seed + i, j)) * (j === 0 || j === rows ? 0.86 : 1)) });
        }
      } else {
        // out from where it holds: bent round until it has turned as far as it will, then straight
        const s = way === 'fallen' ? 1 : -1; // up from its foot, or down from its head
        let [y, z, a] = [way === 'fallen' ? top - free : low + free, LIES, 0];
        const step = free / rows;
        for (let j = 0; j <= rows; j++) {
          const y0 = way === 'fallen' ? top - free + j * step : low + free - j * step;
          const at = s > 0 ? rows - j : j; // (rows run down the paper, whichever end let go)
          out[at]![i] = { p: [px + (way === 'fallen' ? lean * 0.12 * Math.max(0, a - 1.5) : 0), y, z], u, v: y0 / 2, c: mul(tone, 0.74 + 0.2 * rnd(seed + i, j + 9)) };
          a = Math.min(most, a + (step / turn) * Math.min(1, 0.35 + j * 0.25));
          y += s * Math.cos(a) * step;
          z += Math.sin(a) * step;
        }
      }
    }
    return out;
  };
  const held = grid('wall');
  const sheet = [cloth(held, true)];
  const back: THREE.BufferGeometry[] = [];
  if (loose) {
    const off = grid('loose');
    sheet.push(cloth(off, true));
    back.push(cloth(off.map((row, j) => row.map((q, i) => ({ ...q, c: mul(BACK, 0.78 + 0.22 * rnd(seed + j, i + 31)) }))), false));
  }
  // the white of a tear along what is still on the wall
  const rim = (edge: readonly number[], down: 1 | -1): void => {
    const row = (k: number): { p: Point; u: number; v: number; c: Rgb }[] => edge.map((y, i) => ({ p: [x + (i / COLS) * WIDE, y - down * k * (0.008 + 0.022 * r(90 + i)), LIES], u: 0, v: 0, c: mul(BACK, 1.12) }));
    back.push(cloth(down > 0 ? [row(0), row(1)] : [row(1), row(0)], true));
  };
  if (way !== 'fallen') rim(headAt, -1);
  if (way !== 'curl') rim(footAt, 1);
  return { sheet, back };
}

/** A scrap left on the wall, ragged all round. */
function scrap(x: number, y: number, size: number, seed: number, tone: Rgb): THREE.BufferGeometry {
  const n = 15;
  const pos = [x, y, LIES];
  const uv = [x / 2, y / 2];
  const col = [...tone];
  const index: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const d = size * (0.55 + 0.3 * Math.sin(a * 2 + rnd(seed, 1) * 6) + 0.35 * rnd(seed, i + 3));
    const [px, py] = [x + Math.cos(a) * d * 0.7, y + Math.sin(a) * d];
    pos.push(px, py, LIES);
    uv.push(px / 2, py / 2);
    col.push(...mul(tone, 0.8 + 0.2 * rnd(seed, i + 40)));
    index.push(0, 1 + i, 1 + ((i + 1) % n));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * `lengths` of paper side by side about x, from some way over `foot` up to about `head`, no two let go alike, with a scrap or two beside them.
 * `tone` multiplies the paper's own colours. What it stands on the wall is at most half a metre wider than its lengths.
 */
export function tornPaper(x: number, foot: number, head: number, lengths: number, seed: number, tone: Rgb = [1, 1, 1]): TornPaper {
  const [sheet, back]: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
  const x0 = x - (lengths * WIDE) / 2;
  const turnOf = Math.floor(rnd(seed, 200) * 3);
  for (let k = 0; k < lengths; k++) {
    const way = (['curl', 'fallen', 'flat'] as const)[(turnOf + k) % 3]!;
    const high = Math.max(1.1, (head - foot) * (0.72 + 0.28 * rnd(seed, 210 + k)));
    const g = length(x0 + k * WIDE, foot + (head - foot - high) * rnd(seed, 220 + k), foot + high + (head - foot - high) * rnd(seed, 220 + k), way, k + Math.floor(rnd(seed, 230) * 8), seed * 7 + k * 13.7, tone);
    sheet.push(...g.sheet);
    back.push(...g.back);
  }
  for (let k = 0; k < 2; k++) sheet.push(scrap(x + (rnd(seed, 240 + k) - 0.5) * lengths * WIDE, foot - 0.18 - 0.3 * rnd(seed, 250 + k), 0.07 + 0.1 * rnd(seed, 260 + k), seed + k * 3.1, tone));
  return { sheet: mergeGeometries(sheet)!, back: mergeGeometries(back)! };
}
