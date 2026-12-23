/**
 * The cracks down a ruined wall (2026-12-23; wallMotifs.ts 'ruined'). Each had been a batten: a black strip five centimetres wide and up to
 * four metres high, dead straight, standing two centimetres proud of the stone and ending in the air, so that it read as a rod somebody had
 * left hanging there. A crack is a line that finds its way down as stone breaks: it leans to and fro, gapes where a chip has fallen from its
 * lip, throws a fork or two and closes to nothing at every end; in a panel it keeps to the grain. It lies on the face, nearer to it than
 * anything is ever hung (at half a centimetre), so whatever hangs on the wall covers it; and its lips are the wall's own colour, darkening
 * inward, so it has no edge of its own to shimmer from across a room. Pure but for the geometry it hands back. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { scaleRgb, type Rgb } from './palette';

export const CRACK = {
  out: 0.003, // metres off the wall's face
  behind: 0.0009, // and each fork this much behind the line before it, or the two would fight where they part
  half: 0.05, // half its breadth, lip to lip, where it gapes
  core: 0.42, // the share of that which is dark
  dark: 0.13, // of the wall's own colour
  stone: 0.8, // metres it may lean aside for each it runs down, in stone
  grain: 0.1, // and in a panel
} as const;
const BEND = [0.1, 0.3] as const; // metres between two bends
const FORK = [0.18, 0.42] as const; // a fork's length, of its crack's
const ASIDE = 1.2; // metres to either side any of it may stray: its wall's end is always further off than that (wallMotifs.ts `every`)

/** A crack, or a fork of one, from its head down: metres along the wall, metres up, and half its breadth there. */
export type CrackLine = readonly (readonly [t: number, y: number, half: number])[];

/** The crack between two heights about `t` along a wall, and its forks after it. */
export function crackLines(t: number, y0: number, y1: number, seed: number, loose: number): CrackLine[] {
  const rnd = (i: number, salt: number): number => hash2(seed, i, salt);
  /** A line from (`x`, `top`) down `long` metres, `lean` to one side by and by, as broad at `s` of its way as `breadth` says. */
  const walk = (x: number, top: number, long: number, lean: number, salt: number, breadth: (s: number, i: number) => number): CrackLine => {
    const out: [number, number, number][] = [];
    let [at, down] = [x, 0];
    for (let i = 0; ; i++) {
      out.push([at, top - down, breadth(down / long, i)]);
      if (down >= long) return out;
      const left = long - down;
      const step = BEND[0] + (BEND[1] - BEND[0]) * rnd(i, salt);
      const run = left - step < BEND[0] ? left : step;
      const side = (i % 2 ? 1 : -1) * (rnd(i, salt + 1) < 0.72 ? 1 : -1); // to and fro, and now and then on the way it went
      at = Math.max(t - ASIDE, Math.min(t + ASIDE, at + run * loose * (lean + side * (0.2 + 0.8 * rnd(i, salt + 2)))));
      down = down + run > long - 1e-9 ? long : down + run;
    }
  };
  const long = y1 - y0;
  const main = walk(t, y1, long, 0, 3, (s, i) => (s <= 0 || s >= 1 ? 0 : CRACK.half * Math.min(1, Math.sin(Math.PI * s) ** 0.6 * (0.42 + 0.3 * rnd(i, 13)) * (rnd(i, 17) < 0.2 ? 1.7 : 1) + 0.1)));
  const lines: CrackLine[] = [main];
  for (let k = 0; k < 2; k++) {
    if (rnd(k, 23) > 0.62) continue;
    const from = main[1 + Math.floor(rnd(k, 29) * (main.length - 2) * 0.7)]!;
    const far = Math.min(from[1] - y0, long * (FORK[0] + (FORK[1] - FORK[0]) * rnd(k, 31)));
    if (far < 0.25) continue;
    lines.push(walk(from[0], from[1], far, rnd(k, 37) < 0.5 ? 0.75 : -0.75, 41 + k * 5, (s) => from[2] * 0.8 * (1 - s) ** 0.8));
  }
  return lines;
}

/** Such lines as a skin on a face of the wall that looks along `n`: `put` says where a point of the wall is, so far along, so high and so far off its face, `flip` whether `t` runs to the left of one who looks at that face. Its texture coordinates are left to the wall's. */
export function crackSkin(lines: readonly CrackLine[], put: (t: number, y: number, off: number) => readonly [number, number, number], n: readonly [number, number], flip: boolean, c: Rgb): THREE.BufferGeometry {
  const [pos, col]: number[][] = [[], []];
  const across = [-1, -CRACK.core, CRACK.core, 1];
  const tones = [c, scaleRgb(c, CRACK.dark), scaleRgb(c, CRACK.dark), c];
  let off = 0;
  const corner = (p: readonly [number, number, number], k: number): void => { pos.push(...put(p[0] + across[k]! * p[2], p[1], off)); col.push(...tones[k]!); };
  for (const [nth, line] of lines.entries()) for (let i = 1; i < line.length; i++) {
    off = CRACK.out - nth * CRACK.behind;
    const [a, b] = [line[i - 1]!, line[i]!]; // the upper, the lower
    for (let k = 0; k < 3; k++) {
      const [l, r] = flip ? [k + 1, k] : [k, k + 1];
      if (a[2] > 0) { corner(a, l); corner(b[2] > 0 ? b : [b[0], b[1], 0], l); corner(a, r); }
      if (b[2] > 0) { corner(a[2] > 0 ? a : [a[0], a[1], 0], r); corner(b, l); corner(b, r); }
    }
  }
  const g = new THREE.BufferGeometry();
  const count = pos.length / 3;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: pos.length }, (_, i) => [n[0], 0, n[1]][i % 3]!), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  return g;
}
