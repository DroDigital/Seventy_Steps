/**
 * What the hills' plants and the salt marsh's are both drawn and put together with (2027-01-01; docs/FLORA.md, "Planting a realm"): a leaf's paint out of its three colours, and the few ways a plant is made of
 * what is painted: cards that stand in one foot, a low dome, a sheer card that shows what it is from the side. Pure: no Three.js.
 */

import type { V3 } from '../../../core/geom';
import type { Rng } from '../../../core/rng';
import { lit, mixed, type Paint, type RGB } from '../brush';
import { bearing, plus, unit, v, type Make, type Sprout } from '../sprout';

/** A leaf's three colours: at its foot, in its middle, at its tip. */
export type Tones = readonly [RGB, RGB, RGB];

export const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();
export const among = <T>(r: Rng, list: readonly T[]): T => list[Math.floor(r() * 0.9999 * list.length)]!;
export const UP = v(0, 1, 0);
/** How light what grows in a crowd is, at its foot and at its tip. */
export const CROWD: readonly [number, number] = [0.42, 1.04];
/** Each of the three drawings' own number. */
export const by = <T>(level: 0 | 1 | 2, a: T, b: T, c: T): T => [a, b, c][level]!;

const along = (of: Tones, h: number): RGB => (h < 0.5 ? mixed(of[0], of[1], h / 0.5) : mixed(of[1], of[2], (h - 0.5) / 0.5));

/** A leaf's colour along it, its rib light, its side veins dark and one half in its own shade. */
export const leaf = (of: Tones, k = 1, from = 0, to = 1, veins = 7.3): Paint => (t, s) => {
  const a = Math.abs(s);
  const rib = a < 0.17 ? 1.14 : s > 0 ? 1.03 : 0.87;
  const vein = a > 0.17 && Math.abs(((t * veins - a * 0.8 + 9) % 1) - 0.5) < 0.12 ? 0.86 : 1;
  return lit(along(of, from + (to - from) * t), k * rib * vein * (a > 0.86 ? 0.82 : 1));
};
/** The same without rib or vein: a blade, a stem, a needle. */
export const plain = (of: Tones, k = 1, from = 0, to = 1): Paint => (t, s) => lit(along(of, from + (to - from) * t), k * (s > 0 ? 1.04 : 0.88));

/** The axis a bent line never runs along, for a round thing along it to be turned about: with one it does run along, its sides twist through each other there, and it is a flat stick. */
export function shunned(line: readonly V3[]): V3 {
  const axes = [v(1, 0.14, 0.1), v(0.1, 1, 0.14), v(0.14, 0.1, 1)];
  const most = axes.map((a) => Math.max(...line.slice(1).map((p, k) => {
    const d = unit(plus(p, line[k]!, -1));
    return Math.abs(d.x * a.x + d.y * a.y + d.z * a.z);
  })));
  return axes[most.indexOf(Math.min(...most))]!;
}

/** Cards that stand in one foot, each turned its own way and bowed toward its drift's. */
export function stand(b: Sprout, r: Rng, cells: readonly string[], n: number, half: number, high: number, reach: number, steps: number, o: Make = {}, wide = 0.25): void {
  const from = r() * Math.PI;
  for (let k = 0; k < n; k++) {
    const turn = from + (k * Math.PI) / n + (r() - 0.5) * 0.4;
    b.card(plus(v(0, -0.05, 0), bearing(turn + 1.57), (r() - 0.5) * wide), (r() - 0.5) * 0.9, high * between(r, 0.84, 1.05), reach * between(r, 0.7, 1.2), half * between(r, 0.88, 1.1), cells[k % cells.length]!, steps, { light: CROWD, flutter: 0.1, ...o }, turn);
  }
}

/** A low dome, of two strips that cross over it. */
export function dome(b: Sprout, r: Rng, cell: string, wide: number, high: number, o: Make = {}, two = true): void {
  const turn = r() * 3;
  for (const k of two ? [0, 1] : [0]) {
    const yaw = turn + k * 1.57;
    const line = [-1, -0.5, 0.05, 0.55, 1].map((t) => plus(v(0, high * (1 - 0.06 * k) * Math.sqrt(Math.max(0, 1 - t * t * 0.96)) - 0.1, 0), bearing(yaw), t * wide));
    b.strip(line, (t) => wide * (0.72 + 0.28 * Math.sin(Math.PI * t)), bearing(yaw + Math.PI / 2), cell, { normal: unit(plus(UP, bearing(yaw), 0.12)), flex: 0, light: [0.94, 0.94], ...o });
  }
}

/** A card that stands along the way its drift leans, painted with that way to its right: what the wind has shorn shows its shape so, and from before it is seen by the cards that cross it. */
export function sheer(b: Sprout, at: V3, yaw: number, high: number, half: number, cell: string, steps: number, o: Make = {}, over = 0): void {
  const line = Array.from({ length: steps + 1 }, (_, k) => plus(plus(at, UP, high * (k / steps)), bearing(yaw + 1.57), over * (k / steps) ** 1.6));
  b.strip(line, () => half, bearing(yaw), cell, { light: CROWD, flutter: 0.1, normal: unit(plus(UP, bearing(yaw + 1.57), 0.6)), ...o });
}
