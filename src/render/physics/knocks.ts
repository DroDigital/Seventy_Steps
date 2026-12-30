/**
 * What the fallen strike and how hard (docs/IMPACT.md): a feed the physics writes (fallen.ts) and the sound and the dust read, as
 * the models' marks are read (render/models/modelMarks.ts). Pure.
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import type { Matter } from '../../data/impact';

/** What it is that came down: a creature's matter, or what a thing was built of. */
export type KnockMatter = Matter | 'wood' | 'pottery' | 'glass' | 'iron' | 'gobbet';

export interface Knock {
  n: number;
  time: number; // seconds, the picture's clock
  at: V3;
  speed: number; // m/s it was stopped by
  mass: number; // kg of the piece that struck
  matter: KnockMatter;
  whole: boolean; // a body coming down as a body (its trunk), not a limb or a splinter
}

/** `of`: the slain whose bodies the physics has (models/modelFallen.ts): what they strike is told here, and need not be guessed from how they were drawn (render/foeFallFx.ts). */
export const KNOCKS = { serial: 0, last: [] as Knock[], of: new Set<Entity>() };
const KEEP = 48;

export function knock(k: Omit<Knock, 'n'>): void {
  KNOCKS.last.push({ ...k, n: ++KNOCKS.serial });
  if (KNOCKS.last.length > KEEP) KNOCKS.last.splice(0, KNOCKS.last.length - KEEP);
}

/** A reader of the feed: each call gives what was struck since its last, none older than `fresh` seconds. */
export function knockReader(fresh = 0.2): (now: number) => Knock[] {
  let seen = KNOCKS.serial;
  return (now) => {
    const out = KNOCKS.last.filter((k) => k.n > seen && now - k.time <= fresh);
    seen = KNOCKS.serial;
    return out;
  };
}
