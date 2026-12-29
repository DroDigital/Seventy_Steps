/**
 * A horror's held blow (data/heldBlows.ts): which of its blows may be, how long this one is, and where in its move it stands as it is drawn out.
 * The move's own frames are only told more slowly, so all that is timed by them (its hits, its voice, its clip) keeps its place. Pure: no Three.js.
 */

import type { Rng } from '../core/rng';
import type { MoveDef, MoveSet } from '../data/moves';
import { bandOf } from '../data/bossPunish';
import { HELD, HOLDS } from '../data/heldBlows';

/** The stretch of a move under way that is drawn out. */
export interface Held {
  from: number; // its first frame...
  until: number; // ...and the one it ends at, from which the move runs at its own speed
  ticks: number; // steps it takes in all
  at: number; // steps taken of them
}

/** The stretch of a move that could be drawn out; undefined for one that is no slow swing, or that already travels in it. */
function stretch(d: MoveDef | undefined): number | undefined {
  if (!d?.hit || d.sweep || d.volley || d.shot || d.marks || d.wave || d.hit.window[0] < HELD.least) return undefined;
  const until = d.hit.window[0] - HELD.sign;
  return d.motion && d.motion.window[0] < until ? undefined : until;
}

const known = new WeakMap<MoveSet, readonly string[]>();

/** The blows of a horror that may be held: its slowest swings. `links` are what its chains run on to, never held. */
export function heldAmong(moves: MoveSet): readonly string[] {
  let of = known.get(moves);
  if (of) return of;
  const links = new Set(Object.values(moves).map((d) => d.then));
  of = Object.keys(moves)
    .filter((id) => !links.has(id) && stretch(moves[id]) !== undefined)
    .sort((a, b) => moves[b].hit!.window[0] - moves[a].hit!.window[0] || a.localeCompare(b))
    .slice(0, HELD.blows);
  known.set(moves, of);
  return of;
}

/** Whether the horror of roster id `boss` holds the blow `move` it now begins, and for how long. */
export function holdFor(boss: string, moves: MoveSet, move: string, rng: Rng): Held | undefined {
  const band = bandOf(boss);
  const by = band && HOLDS[band];
  if (!by || !heldAmong(moves).includes(move) || rng() >= by.chance) return undefined;
  const until = stretch(moves[move])!;
  const span = until - HELD.from;
  const more = Math.min(by.frames[0] + Math.floor(rng() * (by.frames[1] - by.frames[0] + 1)), Math.floor(span * HELD.most));
  return { from: HELD.from, until, ticks: span + more, at: 0 };
}

/** The frame a held stretch stands at after `at` steps of it: it sets out and arrives at the move's own speed, and is slowest between. */
export function heldFrame(h: Held, at: number): number {
  const u = Math.min(1, at / h.ticks);
  const speed = h.ticks / (h.until - h.from);
  return h.from + (h.until - h.from) * (u * u * (3 - 2 * u) + speed * u * (2 * u * u - 3 * u + 1));
}

/** Where a move stands to the eye, `alpha` of the way to the next step. */
export const shownFrame = (a: { frame: number; held?: Held; worry?: { was: number; now: number } }, alpha: number): number => {
  if (a.worry) return a.worry.was + (a.worry.now - a.worry.was) * alpha; // (back and forth, with what it has hold of: grapple.ts)
  const h = a.held;
  return h && a.frame >= h.from && h.at < h.ticks ? heldFrame(h, h.at + alpha) : a.frame + alpha;
};

/** How far through its hold a blow is to the eye, 0 to 1, and the stretch of the move held; undefined where none is. */
export function heldAt(a: { frame: number; held?: Held }, alpha: number): { share: number; from: number; until: number } | undefined {
  const h = a.held;
  return h && a.frame >= h.from && h.at < h.ticks ? { share: Math.min(1, (h.at + alpha) / h.ticks), from: h.from, until: h.until } : undefined;
}
