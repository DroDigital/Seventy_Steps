/**
 * A body that carries an opening on somewhere else (shaders/beyond.ts; docs/creature_models/zann_window_thing.md). Its model's meta says
 * so (`beyond`, written by its maker: tools/creatures/build.py): the bone the opening stands on, where its plane lies in that bone's rest
 * place (a z, its far side the smaller), its outline there, the bone whose moves are the state of the dark, and what each part is to it.
 * What stands past the plane is out of a blade's reach: `pastSill` is what the bake of its hurt shape asks (tools/creatures/hurt_bake.mjs).
 * Pure: no Three.js.
 */

import type { CreatureModel } from './modelFormat';

/** What a part is to the opening, as the shader is told it (shaders/beyond.ts). */
export const BEYOND = { through: 1, pane: 2, boards: 3, lit: 4, outside: 5 } as const;
export type BeyondKind = keyof typeof BEYOND;

export interface Beyond {
  /** the bone the opening stands on, and the one that holds the dark's state, and where that one's joint is at rest */
  frame: number;
  deep: number;
  deepAt: readonly [number, number, number];
  /** the plane's z in the rest place */
  at: number;
  /** its low corner and its high one */
  outline: readonly [number, number, number, number];
  /** each part's number (BEYOND), 0 for what is of the room */
  parts: readonly number[];
  /** the part that a blade meets where what is past the sill would have been */
  into: number;
}

interface Meta { frame: string; deep: string; at: number; outline: [number, number, number, number]; parts: Record<string, BeyondKind>; into: string }

const cache = new WeakMap<CreatureModel, Beyond | null>();

/** What a model says of its opening, if it has one. */
export function beyondOf(model: CreatureModel): Beyond | null {
  let b = cache.get(model);
  if (b !== undefined) return b;
  const meta = model.meta.beyond as Meta | undefined;
  b = null;
  if (meta) {
    const bone = (name: string): number => model.bones.findIndex((x) => x.name === name);
    const deep = bone(meta.deep);
    b = {
      frame: bone(meta.frame), deep, deepAt: model.bones[deep].at, at: meta.at, outline: meta.outline,
      parts: model.parts.map((p) => (meta.parts[p.name] ? BEYOND[meta.parts[p.name]] : 0)),
      into: model.parts.findIndex((p) => p.name === meta.into),
    };
  }
  cache.set(model, b);
  return b;
}

/** Each vertex's own number, from its part. */
export function beyondVerts(b: Beyond, part: ArrayLike<number>): Uint8Array {
  return Uint8Array.from(part, (p) => b.parts[p] ?? 0);
}

/** Whether a point (its z in the frame's rest place) of a part numbered `kind` is past the sill by `by` metres, where no blade comes. What hangs outside the window's edge is in the room. */
export function pastSill(b: Beyond, kind: number, z: number, by = 0.12): boolean {
  return kind === BEYOND.through && z < b.at - by;
}
