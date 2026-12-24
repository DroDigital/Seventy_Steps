/**
 * A flight of the LairsB houses (2026-12-13): the stair's two side walls as frames that know the slope, so what is hung on them climbs
 * with the steps, a rail at a hand's height over the treads, things at a fixed height over the pitch line. A stair room is a straight
 * ramp of steps 6 m wide between its two side walls (world/dungeonParts.ts), its doorways at its ends; `floor` is its upper level.
 * Render only.
 */

import type { Rgb } from '../palette';
import type { RoomCtx } from '../roomOwn';
import { DUNGEON } from '../../data/tuning';
import { stepsOf } from '../../world/dungeonParts';
import { bar, bx, face, locOf, type Geo, type Loc } from './lairsBKit';

export interface Flight {
  L: Loc;
  /** Metres from the room's floor (its upper level) to the pitch line (the steps' middles) at `v` along the room. */
  y(v: number): number;
  /** The steps: each with its span along the room and its tread's height (over `floor`). */
  steps: { v0: number; v1: number; top: number }[];
  /** Its two side walls, each a wall's frame with x along it, and how x is `v`. */
  walls: { side: 'left' | 'right'; w: ReturnType<typeof face>; v(x: number): number; x(v: number): number }[];
  /** The ends of the run along a side wall, clear of the doorways' reveals. */
  run: [number, number];
}

export function flightOf(x: RoomCtx): Flight {
  const L = locOf(x);
  const r = x.r;
  const h = x.half;
  const y = (v: number): number => r.level + (r.rise * (v + h)) / (2 * h) - x.floor;
  const n = stepsOf(r);
  const steps = Array.from({ length: n }, (_, k) => ({ v0: -h + (2 * h * k) / n, v1: -h + (2 * h * (k + 1)) / n, top: r.level + (r.rise * (k + 0.5)) / n - x.floor }));
  const d = DUNGEON.stairLane / 2;
  return {
    L, y, steps,
    walls: [
      { side: 'right', w: face('right', d), v: (s) => s, x: (v) => v },
      { side: 'left', w: face('left', d), v: (s) => -s, x: (v) => -v },
    ],
    run: [-h + 0.4, h - 0.4],
  };
}

/** A rail along a side wall at `above` metres over the pitch line, `out` from the wall, on brackets every `every` metres. */
export function wallRail(F: Flight, wall: Flight['walls'][number], above: number, out: number, c: Rgb, bracket: Rgb, every = 2.2, thick = 0.07): Geo[] {
  const [a, b] = F.run.map(wall.x).sort((p, q) => p - q) as [number, number];
  const at = (s: number): number => F.y(wall.v(s)) + above;
  const z = Math.round((out + thick / 2) * 100 - 0.5) / 100 + 0.005 - thick / 2; // (its front at a half-centimetre: the wall's own relief stands at whole ones, render/wallMotifs.ts)
  const g: Geo[] = [bar([a, at(a), z], [b, at(b), z], thick, thick, c)];
  for (let s = a + 0.4; s < b - 0.2; s += every) g.push(bx(0.04, 0.04, out, s, at(s) - 0.04, out / 2 + 0.002, bracket), bx(0.05, 0.1, 0.03, s, at(s) - 0.06, 0.016, bracket));
  return g.map(wall.w.g);
}

/** What stands along a side wall every `every` metres of the run, handed its place along the wall and the pitch line's height there. */
export function alongWall(F: Flight, wall: Flight['walls'][number], every: number, put: (s: number, y: number, k: number) => void, inset = 0.4): void {
  const [a, b] = F.run.map(wall.x).sort((p, q) => p - q) as [number, number];
  let k = 0;
  for (let s = a + inset; s <= b - inset + 1e-6; s += every) put(s, F.y(wall.v(s)), k++);
}
