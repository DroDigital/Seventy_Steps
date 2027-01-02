/**
 * What a blade took off, as it did (docs/IMPACT.md §7): a feed the cut writes (modelGore.ts) and the sound reads (audio/severAudio.ts), as what
 * the fallen strike is (physics/knocks.ts). Pure.
 */

import type { V3 } from '../../core/geom';
import type { Matter } from '../../data/impact';
import type { Inside } from './stumpCap';

export interface Severing {
  n: number;
  time: number; // seconds, the picture's clock
  at: V3;
  matter: Matter;
  inside: Inside; // what stood in the middle of it: a bone, two, a spine, none, horn
  across: number; // metres: how thick the limb was there
}

export const SEVERINGS = { serial: 0, last: [] as Severing[] };
const KEEP = 24;

export function severedAt(s: Omit<Severing, 'n'>): void {
  SEVERINGS.last.push({ ...s, n: ++SEVERINGS.serial });
  if (SEVERINGS.last.length > KEEP) SEVERINGS.last.shift();
}

/** A reader of the feed: each call gives what was cut through since its last, none longer ago than `fresh` seconds. */
export function severingReader(fresh = 0.2): (now: number) => Severing[] {
  let seen = SEVERINGS.serial;
  return (now) => {
    const out = SEVERINGS.last.filter((s) => s.n > seen && now - s.time <= fresh);
    seen = SEVERINGS.serial;
    return out;
  };
}
