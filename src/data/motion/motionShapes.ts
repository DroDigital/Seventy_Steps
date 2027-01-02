/**
 * Strokes that turn no bone but draw a body's own shapes, its model's morphs (docs/BOSS_MOTION.md; 2026-12-28): a maw that gapes as it is
 * struck, an eye that is screwed up, pustules that swell and burst. Data only.
 */

import type { MotionStroke } from './motionTypes';

const NONE = /^$/;

/** Its shapes drawn so far (1: all the way; less than nought: so much of what its clip has of them taken away), in the times of `more`. */
export const shaped = (morph: Readonly<Record<string, number>>, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: NONE, turn: [0, 0, 0], morph, ...more });

/** The eyes of a thing that makes them as it wants them (`eye0`, `eye1`, ...) go out, a few after a few, and come up again as they went. */
export const putOut = (more: Partial<MotionStroke> = {}): readonly MotionStroke[] =>
  [/^eye\d*[048]$/, /^eye\d*[159]$/, /^eye\d*[26]$/, /^eye\d*[37]$/].map((bones, k) => ({
    turn: [0, 0, 0], size: [-0.92, -0.92, -0.92], side: 'own', hold: 0.3, ...more, bones, from: (more.from ?? 0) + 0.07 * k, to: (more.to ?? 0.56) + 0.09 * k,
  }));
