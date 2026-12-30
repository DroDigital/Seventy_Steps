/**
 * Where a blow met the investigator (docs/IMPACT.md §4): a feed written once for each blow that lands on him, by what finds the place on
 * his own body, and read by his figure, the picture, the sound and the pad. The fight does not know of it. Pure.
 */

import type { V3 } from '../core/geom';

export type Zone = 'head' | 'chest' | 'belly' | 'back' | 'armR' | 'armL' | 'legR' | 'legL';

export interface StruckHim {
  n: number;
  time: number; // seconds, the picture's clock
  zone: Zone;
  at: V3; // on his body, in the world
  dir: V3; // the way the blow went, a unit vector
  weight: number; // 0..1 by the harm done
  edged: boolean; // claws, teeth, a blade: it opens him; else it is a crushing blow
  guarded: boolean; // taken on his guard: the arm that held it
}

export interface StruckFeed { serial: number; last: StruckHim[] }
export const STRUCK_HIM: StruckFeed = { serial: 0, last: [] };
/** The same for a companion at the second pad (docs/COOP.md): its own body, its own pad. */
export const STRUCK_MATE: StruckFeed = { serial: 0, last: [] };

export function layStruckHim(s: Omit<StruckHim, 'n'>, feed = STRUCK_HIM): void {
  feed.last.push({ ...s, n: ++feed.serial });
  if (feed.last.length > 16) feed.last.shift();
}

/** A reader of the feed: each call gives what was laid since its last, none older than `fresh` seconds. */
export function struckHimReader(fresh = 0.2, feed = STRUCK_HIM): (now: number) => StruckHim[] {
  let seen = feed.serial;
  return (now) => {
    const out = feed.last.filter((s) => s.n > seen && now - s.time <= fresh);
    seen = feed.serial;
    return out;
  };
}
