/**
 * The people of stone and the trap-door of the crypt on Yaddith-Gho as pieces of a set (2026-12-22): what they are drawn as anywhere but in
 * the crypt itself, which draws them in its own stone and by its own fire (yaddithGho/hall.ts). In their own frame, facing +z.
 */

import { drain } from '../core/slicer';
import { CRYPT } from '../data/yaddithGho';
import { propDrop } from '../world/propDrop';
import type { Prop } from '../world/props';
import type { Piece } from './propShapes';
import { cutCarvings, raiseSlab } from './yaddithGho/carvings';
import { stonework, v } from './yaddithGho/mason';
import { postureOf, setPetrified } from './yaddithGho/petrified';

/** One of those Ghatanothoa has looked at, or T'yog: raised by as much as its mesh is set below its ground (world/propDrop.ts). */
export function petrified(p: Prop): Piece[] {
  const w = stonework({ x: 0, z: 0 });
  setPetrified(w, postureOf(p), v(0, propDrop(p), 0), 0, p.set?.scale ?? 1, CRYPT.stone.flesh);
  return [{ mat: 'rock', geo: w.done() }];
}

/** The trap-door, leaning back from where its foot stands. */
export function trapdoor(p: Prop): Piece[] {
  const w = stonework({ x: 0, z: 0 });
  raiseSlab(w, w, drain(cutCarvings()), v(0, propDrop(p), p.d), v(0, 0, -1));
  return [{ mat: 'rock', geo: w.done() }];
}
