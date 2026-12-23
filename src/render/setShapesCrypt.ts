/**
 * The people of stone and the trap-door of the crypt on Yaddith-Gho as pieces of a set (2026-12-22): what they are drawn as anywhere but in
 * the crypt itself, which draws them in its own stone and by its own fire (yaddithGho/hall.ts). In their own frame, facing +z.
 */

import { finish } from '../core/slicer';
import { CRYPT } from '../data/yaddithGho';
import type { Prop } from '../world/props';
import type { Piece } from './propShapes';
import { cutCarvings, raiseSlab } from './yaddithGho/carvings';
import { stonework, v } from './yaddithGho/mason';
import { postureOf, setPetrified } from './yaddithGho/petrified';

const SUNK = 0.15; // metres a prop's mesh is set below its ground (propMeshes.ts `placed`)

/** One of those Ghatanothoa has looked at, or T'yog. */
export function petrified(p: Prop): Piece[] {
  const w = stonework({ x: 0, z: 0 });
  setPetrified(w, postureOf(p), v(0, SUNK, 0), 0, p.set?.scale ?? 1, CRYPT.stone.flesh);
  return [{ mat: 'rock', geo: w.done() }];
}

/** The trap-door, leaning back from where its foot stands. */
export function trapdoor(p: Prop): Piece[] {
  const w = stonework({ x: 0, z: 0 });
  raiseSlab(w, w, finish(cutCarvings()), v(0, SUNK, p.d), v(0, 0, -1));
  return [{ mat: 'rock', geo: w.done() }];
}
