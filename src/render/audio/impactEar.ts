/**
 * How a blow, a fall, a breakage or a shot is heard (2026-12-28; docs/IMPACT.md §6): its layers (audio/blows.ts) each fading as far as its kind
 * carries, dulled by the air and by any wall between, panned to where it is, a little otherwise each time, through the blows' own bus and
 * with voices kept back for them (AUDIO.reserve). What is heard inside his own head has no place (`at` null).
 */

import type { V3 } from '../../core/geom';
import { fileOf, SAMPLE_SETS, type SampleSetId } from '../../data/samples';
import { AUDIO } from '../../data/tuning';
import { airAt, heardAt, strayed, type BlowLayer } from './blows';
import type { AudioEngine } from './engine';
import { heard, type Occlusion } from './occlusion';
import type { Sampler } from './sampler';

export interface ImpactEar {
  /** Plays these layers where `at` is (null: in the head); false when none could be. */
  lay(layers: readonly BlowLayer[], at: V3 | null, o?: { gain?: number; pan?: number; delay?: number; lowpass?: number }): boolean; // `lowpass`: the most of its top that is left, Hz
  /** Whether a set's recordings are there to be heard (else what was heard before them is). */
  ready(set: SampleSetId): boolean;
  /** Metres from the ear to `at`. */
  metres(at: V3): number;
  /** Where `at` lies to the ear: -1 left, 1 right. */
  side(at: V3): number;
}

export function createImpactEar(d: { e: AudioEngine; sampler: Sampler; listener: Readonly<V3>; right: Readonly<V3>; occlusion: Pick<Occlusion, 'occludedAt'> }): ImpactEar {
  const { e, sampler, listener, right, occlusion } = d;
  const metres = (at: V3): number => Math.hypot(at.x - listener.x, at.y - listener.y, at.z - listener.z);
  const side = (at: V3): number => {
    const [dx, dz] = [at.x - listener.x, at.z - listener.z];
    const flat = Math.hypot(dx, dz);
    return flat < 1e-3 ? 0 : (AUDIO.pan * (dx * right.x + dz * right.z)) / flat;
  };
  return {
    metres,
    side,
    ready: (set) => SAMPLE_SETS[set].files.some((f) => sampler.buffer(fileOf(f))),
    lay(layers, at, o = {}) {
      const far = at ? metres(at) : 0;
      const kept = at ? heardAt(layers, far) : layers;
      if (!kept.length) return false;
      const wall = at ? heard({ gain: 1, pan: side(at) }, occlusion.occludedAt(at)) : { gain: 1, pan: o.pan ?? 0, lowpass: 20000 };
      const lowpass = Math.min(airAt(far), wall.lowpass, o.lowpass ?? 20000);
      let any = false;
      for (const l of strayed(kept, Math.random)) {
        const played = sampler.play(SAMPLE_SETS[l.set], { gain: l.gain * wall.gain * (o.gain ?? 1), pitch: l.pitch, delay: l.delay + (o.delay ?? 0), pan: wall.pan, lowpass, bus: e.blows ?? undefined, must: true });
        any = played || any;
      }
      return any;
    },
  };
}
