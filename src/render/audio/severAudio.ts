/**
 * A limb cut through, heard (2026-12-29; docs/IMPACT.md §6 and §7): over the blow itself, which blowAudio.ts lays, the bone going and the flesh
 * parting behind it, by what it was made of and what stood in the middle of it, the lower and the louder the thicker it was; the weight of the
 * stroke under a thick one, and the neck-bones under a neck. Read from the cuts the picture makes (models/severings.ts), so it is heard as it is seen.
 */

import { SEVER_MIX as MIX, SEVER_VOICE } from '../../data/blowSounds';
import { severingReader, type Severing } from '../models/severings';
import type { BlowLayer } from './blows';
import type { ImpactEar } from './impactEar';

const clamp = (x: number, [lo, hi]: readonly [number, number]): number => Math.min(hi, Math.max(lo, x));

/** The layers of one limb cut through, whole, as it is heard close to. */
export function severLayers({ matter, inside, across }: Pick<Severing, 'matter' | 'inside' | 'across'>): BlowLayer[] {
  const voice = SEVER_VOICE[matter];
  const thick = Math.max(0.01, across) / MIX.arm;
  const gain = clamp(thick ** MIX.loud, MIX.gain) * voice.gain;
  const pitch = clamp(thick ** -MIX.deep, MIX.pitch) * voice.pitch;
  const out: BlowLayer[] = [{ set: inside === 'none' ? voice.soft : inside === 'horn' ? 'severDry' : voice.bone, gain, pitch, delay: 0, carry: 'matter' }];
  if (across >= MIX.body.from) out.push({ set: 'blowBody', gain: gain * MIX.body.gain, pitch: pitch * MIX.body.pitch, delay: 0, carry: 'body' });
  if (inside === 'spine') out.push({ set: 'boneCrush', gain: gain * MIX.neck.gain, pitch: pitch * MIX.neck.pitch, delay: MIX.neck.delay, carry: 'matter' });
  return out;
}

export interface SeverAudio {
  update(seconds: number): void;
}

export function createSeverAudio(ear: ImpactEar): SeverAudio {
  const fresh = severingReader();
  return {
    update(seconds) {
      const cuts = fresh(seconds).sort((a, b) => b.across - a.across); // (one stroke through two of them: the thicker leads)
      cuts.slice(0, MIX.crowd.length).forEach((c, k) => {
        if (ear.ready(SEVER_VOICE[c.matter].bone)) ear.lay(severLayers(c), c.at, { gain: MIX.crowd[k], delay: k * MIX.apart });
      });
    },
  };
}
