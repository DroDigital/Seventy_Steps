/**
 * A body of globes (Yog-Sothoth, 2026-12-24, Phase 20d; its meta's `globes`, written by its maker: tools/creatures/creatures/yog_sothoth.py): what
 * its shader is told of them (each bone's ball at rest, the disc the other place stands in: shaders/globes.ts), and the great ones as they will be a
 * moment on, a part of its own that is drawn only from the phase in which it is in more places than one, and never whole. Pure: no Three.js.
 */

import { SKIN_PARTS } from '../shaders/skinRow';
import type { CreatureModel } from './modelFormat';

/** How far the after-images are there: laid over what is behind them by so much (render/halfSeen.ts). */
const ECHO = 0.34;

export interface Globes {
  /** each bone's ball at rest: its middle and how large, by the bone's number */
  balls: readonly (readonly [x: number, y: number, z: number, r: number])[];
  /** the bone of the disc */
  ring: number;
  /** the part of the after-images, and the phase they are drawn from */
  echo: number;
  from: number;
}

const cache = new WeakMap<CreatureModel, Globes | null>();

export function globesOf(model: CreatureModel): Globes | null {
  let g = cache.get(model);
  if (g !== undefined) return g;
  const meta = model.meta.globes as { echo: string; from: number; ring: string; balls: [bone: number, x: number, y: number, z: number, r: number][] } | undefined;
  if (!meta) g = null;
  else {
    const balls = model.bones.map((b): [number, number, number, number] => [b.at[0], b.at[1], b.at[2], 1]);
    for (const [bone, ...ball] of meta.balls) balls[bone] = ball;
    g = { balls, ring: model.bones.findIndex((b) => b.name === meta.ring), echo: model.parts.findIndex((p) => p.name === meta.echo), from: meta.from };
  }
  cache.set(model, g);
  return g;
}

/** Whether any of the after-images of the body whose row begins at `o` are to be seen. */
export const echoesIn = (g: Globes, rows: Float32Array, o: number): boolean => rows[o + SKIN_PARTS.at * 4 + g.echo]! < -1.01;

/** Writes into a row's part table how far the after-images are there in phase `stage` (shaders/skin.ts `skinGhost`), the body itself `seen` (0..1). */
export function layEchoes(g: Globes, stage: number, seen: number, rows: Float32Array, o: number): void {
  rows[o + SKIN_PARTS.at * 4 + g.echo] = -1 - (stage >= g.from ? ECHO * seen : 0);
}
