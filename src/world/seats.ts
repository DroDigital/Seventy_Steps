/**
 * One set piece stood on another (2026-12-31, reported: cats in the air over the props they should sit on). A scene's piece is drawn a hand's
 * breadth under its plan, each by a share of its own height (world/propDrop.ts), and where a scene lies on the land as it is, each is lifted by
 * the ground under its own middle (world/scenePlan.ts). So a table went down by eight centimetres and the papers on it by one, a fish lay on an
 * altar a slope's rise too high, and heights written by hand as if neither happened left bowls, books and lamps hanging or half sunk. Here what
 * is stood on a piece is planned from that piece as it is drawn: down with it, and up with it. A scene names the support, and where the face it
 * uses is not the top of it, that face's height. tests/sceneSeats.test.ts holds every one of them to what is drawn. Pure: no Three.js.
 */

import type { Prop } from './props';
import { propDrop } from './propDrop';
import type { SceneKit, SceneOpt } from './sceneKit';
import { surface } from './terrain';

export interface SeatOpt extends SceneOpt {
  /** Metres from the support's own foot, as it is built, up to the face the piece stands on (its whole height, if not said). */
  top?: number;
  /** Metres over that face the piece's own foot is set: under nought, bedded in it. */
  y?: number;
}

const holds = new WeakMap<Prop, Prop>();

/** The piece that `p` was stood on, if it was (what tests/sceneSeats.test.ts asks). */
export const heldBy = (p: Prop): Prop | undefined => holds.get(p);

/** Stands piece `id` on `on` at (a, c) of the scene's frame. */
export function standOn(k: SceneKit, on: Prop, id: string, a: number, c: number, { top = on.h, y = 0, ...o }: SeatOpt = {}): Prop {
  const p = k.put(id, a, c, { ...o, y: on.y + top + y });
  const rise = k.land ? surface(on.x, on.z) - surface(p.x, p.z) : 0; // (each will be lifted by the land under itself)
  p.y = on.y - propDrop(on) + rise + top + y + propDrop(p);
  holds.set(p, on);
  return p;
}
