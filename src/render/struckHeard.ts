/**
 * What was struck by those who have an act of their own (personActs/ `Struck`), on its way from the picture to the ear: render/actorViews.ts lays it here as the pose makes
 * it, and render/audio/actFoley.ts takes it up in the same frame. Where nobody listens it is let go. Render only.
 */

import type { Struck } from './personActs';

const MOST = 24;
const waiting: { what: Struck['what']; x: number; y: number; z: number; force: number }[] = [];

export function lay(struck: readonly Struck[]): void {
  for (const { what, at, force } of struck) if (waiting.length < MOST) waiting.push({ what, x: at.x, y: at.y, z: at.z, force });
}

/** All of it since the last time, and none of it twice. */
export const takeUp = (): typeof waiting => waiting.splice(0);
