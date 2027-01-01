/**
 * How the medusae sound (2026-12-31; data/wonders.ts MEDUSA_RING): one that is touched rings softly, and as the light of it comes to the others they answer, fainter, each on the note of its own
 * size; a great one, once in a while, gives a breath so low and quiet that it may be missed. All of it is the game's own glass and bronze, tuned. Nothing here hums or chirps, and nothing
 * repeats by itself but that breath. Render only.
 */

import type { V3 } from '../../core/geom';
import { MEDUSA_RING as R, MEDUSAE } from '../../data/wonders';
import type { GameAudio } from '../audio/gameAudio';
import type { Medusa } from './medusaLife';

/** Which note of the row one of this size has: the larger the lower; the next one free, if somebody is on it (`taken`), or -1. */
export function noteOf(size: number, taken: (note: number) => boolean): number {
  const [small, large] = MEDUSAE.size;
  const t = Math.min(1, Math.max(0, (large * 1.06 - size) / (large * 1.06 - small)));
  const own = Math.min(R.row.length - 1, Math.floor(t * R.row.length));
  for (let off = 0; off < R.row.length; off++) for (const k of [own + off, own - off]) if (k >= 0 && k < R.row.length && !taken(k)) return k;
  return -1;
}

export interface MedusaRing {
  /** One has been touched, or (`answers`) the light has come to it from one that was. */
  ring(m: Medusa, time: number, answers: boolean): void;
  /** A great one draws its hem in. */
  breath(at: V3): void;
}

export function createMedusaRing(audio: Pick<GameAudio, 'sampleAt'>): MedusaRing {
  const until = R.row.map(() => -1); // when each note is free again
  let pulls = 0;
  return {
    ring(m, time, answers) {
      const note = noteOf(m.size, (k) => until[k]! > time);
      if (note < 0) return;
      until[note] = time + R.holds;
      const [hz, k] = [R.row[note]!, answers ? R.answer : 1];
      const at = { x: m.x, y: m.y, z: m.z };
      audio.sampleAt(R.bowl.set, at, { gain: R.bowl.gain * k, pitch: hz / R.bowl.hz, range: R.range });
      audio.sampleAt(R.glass.set, at, { gain: R.glass.gain * k, pitch: hz / R.glass.hz, range: R.range, delay: R.late });
    },
    breath(at) {
      if (pulls++ % R.great.every === 0) audio.sampleAt(R.great.set, { ...at }, { gain: R.great.gain, pitch: R.great.rate, range: R.great.range });
    },
  };
}
