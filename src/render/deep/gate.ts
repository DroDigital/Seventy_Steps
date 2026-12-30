/**
 * A gate as it is seen (2026-12-29; docs/VEIL.md): how its window is by now, and the eye before it: where that is in the gate's own room, which way it looks, and what it sees
 * there where in the picture. The water between two places draws the gate by them, so that its window there is the one that was walked into, with the land beyond it as deep
 * as that was, and so that we can go through it and come out where the other place is seen from. The room: metres from the middle of the threshold, x across it, y up, z out of
 * its face. Pure numbers.
 */

import type { Four, Three } from './moment';
import type { Walk } from './walker';

/** Its window at a moment (the uniforms of render/shaders/gateWindow.ts that have these names). */
export interface Pane {
  readonly time: number;
  readonly turn: number;
  readonly wake: number;
  readonly flare: number;
  readonly touch: number;
  /** How far the picture of the land beyond has come in (0..1). */
  readonly seen: number;
  readonly body: Three;
}
/** The light of the realm beyond it, and of its own edge (0..1 a channel); and what the world's picture is raised to as it is shown (Settings: Brightness; none said: 1). */
export interface PaneLight {
  readonly gamma?: number;
  readonly sky: Three;
  readonly lamp: Three;
  readonly mist: Three;
  readonly edge: Three;
}

/** What is drawn of it in the water. */
export interface Door {
  /** The eye: where it is in the gate's room, and what turns a place in the picture into the way it looks there (`raysOf`); and the side it came from (1: before the gate's face; -1: behind it). */
  readonly at: Three;
  readonly rays: readonly number[];
  readonly front: 1 | -1;
  /** How strong it is seen (0..1); how much of the window's skin is before us still, and how many metres past it we are. */
  readonly shown: number;
  /** How much the snow about it is seen in its light (0..1). */
  readonly lights: number;
  readonly skin: number;
  readonly past: number;
  readonly pane: Pane;
  /** How much light its rim has where none of the seventy has come to it (1: as much as in the world). */
  readonly ember: number;
  /** How much of its edge has taken light, from the middle of its threshold up both sides (0..1); and a beat that runs up it: where it is, how strong, how long. */
  readonly rim: Four;
  /** Whoever walks on in that land (null: nobody is seen to), and which of the sides they are pictured from is seen from here (walker.ts `sideSeen`). */
  readonly walk: Walk | null;
  readonly side: number;
}

export interface Eye {
  readonly at: Three;
  /** Which way it looks (radians): how far round (0: straight at the gate, from before its face), how far up, and how far it is tipped aside. */
  readonly turn: number;
  readonly tilt: number;
  readonly roll: number;
  /** How large a metre is seen that is a metre off: a share of the picture's height. */
  readonly focal: number;
}

/** Where a point is seen: the picture's pixels from its top left; and how far off it is, straight ahead (below 0: behind the eye). */
export interface Seen {
  readonly x: number;
  readonly y: number;
  readonly deep: number;
}

/** The eye's own axes in the room: right, up, and back (away from what it looks at). */
function axes({ turn, tilt, roll }: Pick<Eye, 'turn' | 'tilt' | 'roll'>): readonly [Three, Three, Three] {
  const [ct, st, cu, su, cr, sr] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt), Math.cos(roll), Math.sin(roll)];
  const side: Three = [ct, 0, -st];
  const over: Three = [st * su, cu, ct * su];
  const mix = (a: number, b: number): Three => [side[0] * a + over[0] * b, side[1] * a + over[1] * b, side[2] * a + over[2] * b];
  return [mix(cr, sr), mix(-sr, cr), [st * cu, -su, ct * cu]];
}
const dot = (a: Three, b: Three): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const mixed = (a: Three, b: Three, k: number): Three => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** Where the point `p` of the room is seen in a picture of `w` x `h`. */
export function seenFrom(e: Eye, p: Three, w: number, h: number): Seen {
  const [right, up, back] = axes(e);
  const to: Three = [p[0] - e.at[0], p[1] - e.at[1], p[2] - e.at[2]];
  const deep = -dot(to, back);
  const near = (e.focal * h) / (Math.abs(deep) < 1e-4 ? 1e-4 : deep);
  return { x: w / 2 + dot(to, right) * near, y: h / 2 - dot(to, up) * near, deep };
}

/** The point of the room that is seen there, so far off. */
export function pointSeen(e: Eye, there: Seen, w: number, h: number): Three {
  const [right, up, back] = axes(e);
  const [a, b] = [((there.x - w / 2) / (e.focal * h)) * there.deep, ((h / 2 - there.y) / (e.focal * h)) * there.deep];
  const of = (i: 0 | 1 | 2): number => e.at[i] + right[i] * a + up[i] * b - back[i] * there.deep;
  return [of(0), of(1), of(2)];
}

/** The eye that sees the point `p` there, so far off, and looks that way. */
export function eyeSeeing(p: Three, there: Seen, looks: Omit<Eye, 'at'>, w: number, h: number): Eye {
  const off = pointSeen({ ...looks, at: [0, 0, 0] }, there, w, h);
  return { ...looks, at: [p[0] - off[0], p[1] - off[1], p[2] - off[2]] };
}

/** What turns a place in the picture (x, y, 1; its pixels from its top left) into the way from the eye to what is seen there, column by column, for a shader: as long as that is a metre off, straight ahead. */
export function raysOf(e: Eye, w: number, h: number): readonly number[] {
  const [right, up, back] = axes(e);
  const f = e.focal * h;
  const [x, y] = [-w / 2 / f, h / 2 / f];
  return [...right.map((v) => v / f), ...up.map((v) => -v / f), ...([0, 1, 2] as const).map((i) => right[i] * x + up[i] * y - back[i])];
}

/** The shorter way round from one angle to another. */
export const turned = (a: number, b: number): number => ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;

/** `k` (0..1) of the way from one eye to another. */
export function eyeBetween(a: Eye, b: Eye, k: number): Eye {
  const mix = (p: number, q: number): number => p + (q - p) * k;
  return {
    at: mixed(a.at, b.at, k),
    turn: a.turn + turned(a.turn, b.turn) * k,
    tilt: a.tilt + turned(a.tilt, b.tilt) * k,
    roll: a.roll + turned(a.roll, b.roll) * k,
    focal: mix(a.focal, b.focal),
  };
}

/** An eye in the room of the gate one comes out of, in the room of the one that was walked into, from before its face (`front` 1) or from behind it: either way one comes out of the other's face. */
export const throughTo = (e: Eye, front: 1 | -1): Eye => ({ ...e, at: [-front * e.at[0], e.at[1], -front * e.at[2]], turn: front > 0 ? e.turn + Math.PI : e.turn });
