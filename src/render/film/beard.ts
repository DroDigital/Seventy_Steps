/**
 * A grey beard in one colour (2026-12-27): what light lay on it as it was painted has turned one half of it the colour of skin, with dark strands between, and near a lens that half looks spotted. So a place is
 * a beard's by what is painted all about it, a finger's breadth round: grey there, or paler than any cheek. All of that takes the one tone of white hair, and keeps its own light and dark: its strands. Render only.
 */

import * as THREE from 'three';
import type { FigureSkin } from '../figureSkin';
import type { Rgb } from '../palette';
import { clothOf, lightOf, repaint } from './redress';
import { web } from './yoke';

const HEAD = /^(head|hat|jaw)/;
const GOES = 0.12; // how much of a place goes with the head, at the least: a beard at the throat hardly does, a shirt's collar not at all
const ABOUT = { near: 0.008, rounds: 2 }; // metres what is painted is evened over, and how often
const GREY = [0.3, 0.39] as const; // how much redder than blue what is painted about a place may be: a beard, and skin...
const PALE = [0.14, 0.24] as const; // ...and how light it is: a tie, and a beard
const WHITE: Rgb = [0.6, 0.585, 0.555];
const STRANDS = 0.85; // how much of its light and dark is left

/** Gives somebody's beard, and the hair at their temples, the tone of white hair. */
export function greyed(skin: FigureSkin | undefined): void {
  if (!skin?.fitted) return;
  const g = skin.mesh.geometry;
  const cloth = clothOf(skin);
  const wanted = (head: readonly number[], face: readonly number[]): boolean => head.every((h) => h > GOES) && !face.some(cloth); // (a coat's collar was bound to the head as well)
  const { corners, from, to, long } = web(g);
  const placeOf = new Int32Array(g.getAttribute('position').count);
  corners.forEach((its, i) => its.forEach((v) => (placeOf[v] = i)));
  let sums = new Float64Array(corners.length * 4);
  repaint(skin, wanted, HEAD, (was, _x, _y, _z, _way, _gloss, { face, u, v }) => {
    [u, v, 1 - u - v].forEach((part, k) => {
      const [o, w] = [placeOf[face[k]] * 4, Math.max(0, part)];
      for (let i = 0; i < 3; i++) sums[o + i] += was[i] * w;
      sums[o + 3] += w;
    });
    return null;
  });
  const near = long.map((far) => Math.exp(-((far / ABOUT.near) ** 2) / 2));
  for (let round = 0; round < ABOUT.rounds; round++) {
    const next = sums.slice();
    for (let i = 0; i < corners.length; i++) for (let e = from[i]; e < from[i + 1]; e++) for (let k = 0; k < 4; k++) next[i * 4 + k] += sums[to[e] * 4 + k] * near[e];
    sums = next;
  }
  repaint(skin, wanted, HEAD, (was, _x, _y, _z, _way, gloss, { face, u, v }) => {
    const parts = [u, v, 1 - u - v];
    const about = [0, 1, 2].map((k) => face.reduce((sum, c, i) => sum + (parts[i] * sums[placeOf[c] * 4 + k]) / Math.max(1e-6, sums[placeOf[c] * 4 + 3]), 0)) as unknown as Rgb;
    const { smoothstep } = THREE.MathUtils;
    const hair = smoothstep(lightOf(about), PALE[0], PALE[1]) * (1 - smoothstep((about[0] - about[2]) / Math.max(0.01, about[0]), GREY[0], GREY[1]));
    if (hair <= 0) return null;
    const light = Math.min(1.35, lightOf(was) / Math.max(0.05, lightOf(about))) ** STRANDS;
    return [...was.map((c, k) => c + (WHITE[k] * light - c) * hair), gloss];
  });
}
