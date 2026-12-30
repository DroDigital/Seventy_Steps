/**
 * Which of the four eyes stands in the dial, and how one becomes the next (docs/HUD.md "From one to the next"; 2026-12-29). Within a band the next one's skin is already on its way round from behind;
 * at the floor the one becomes the other: it rolls over, it breaks, it opens and swallows itself. A mind that turns round half way turns the change round too; what is still to come waits
 * its turn and goes twice as fast. It knows the time and the mind and nothing of the page.
 */

import { BECOMES, CREEP } from '../data/eyeTuning';
import { SANITY } from '../data/tuning';
import type { EyeWay } from '../render/instrument/eyeBall';
import type { Band } from '../systems/components';

export const BANDS: readonly Band[] = ['lucid', 'uneasy', 'fractured', 'unmoored'];

export interface EyeState {
  /** The two on show: `better` as long as `k` is 0, `worse` when it is 1. */
  better: number;
  worse: number;
  k: number;
  /** How far the worse one's skin has come round (0..1, `CREEP`). */
  creep: number;
  /** How the one becomes the other. */
  way: EyeWay;
}

/** The way into the worse of the two: a fall over two floors goes by the last. */
const WAYS: readonly EyeWay[] = ['fade', 'roll', 'break', 'open'];

/** How far a mind of `sanity` has gone through its band toward the floor: 0 at the ceiling, 1 at the floor. The last has no floor. */
export function through(band: number, sanity: number): number {
  if (band >= SANITY.bands.length) return 0;
  const [ceiling, floor] = [band ? SANITY.bands[band - 1] : SANITY.max, SANITY.bands[band]];
  return Math.min(1, Math.max(0, (ceiling - sanity) / (ceiling - floor)));
}

/** How far round the next one's skin should have come. */
export const crept = (band: number, sanity: number): number => {
  const k = through(band, sanity);
  return k <= 0.02 ? 0 : CREEP.from + (CREEP.to - CREEP.from) * k;
};

export interface EyeChange {
  /** Moves on to `now` (ms). `still`: with Reduced motion one dissolves into the other. */
  update(band: number, sanity: number, still: boolean, now: number): Readonly<EyeState>;
  /** When it last came to rest as another (ms). */
  readonly came: number;
}

export function createEyeChange(): EyeChange {
  let s: EyeState | null = null;
  let last = 0;
  let came = -Infinity;
  let down = true; // which way it is going

  return {
    get came() {
      return came;
    },
    update(band, sanity, still, now) {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (!s) return (s = { better: band, worse: Math.min(3, band + 1), k: 0, creep: crept(band, sanity), way: WAYS[Math.min(3, band + 1)] });
      const at = s.k <= 0 ? s.better : s.k >= 1 ? s.worse : -1; // the one that stands there, if one does
      if (at >= 0 && band !== at) {
        down = band > at;
        s.k = down ? 0 : 1;
        if (!down) s.creep = crept(band, sanity);
        [s.better, s.worse] = down ? [at, band] : [band, at];
      } else if (at < 0 && (band >= s.worse) !== down && (band >= s.worse || band <= s.better)) down = !down; // it turns round
      if (at < 0 || band !== at) {
        const waits = down ? band > s.worse : band < s.better;
        s.k = Math.min(1, Math.max(0, s.k + ((down ? 1 / BECOMES.worse : -1 / BECOMES.better) * dt * (waits ? BECOMES.waits : 1))));
        if (s.k === 0 || s.k === 1) {
          const now_ = s.k ? s.worse : s.better;
          came = now;
          if (s.k) s.creep = 0; // (the next one after it has all its way to come)
          [s.better, s.worse, s.k] = [now_, Math.min(3, now_ + 1), 0];
        }
      } else {
        const want = crept(band, sanity);
        const from = Math.max(s.creep, want > 0 && s.creep < CREEP.from ? CREEP.from - 0.06 : 0); // (what lies behind the ball is not waited for)
        s.creep = still ? want : want + (from - want) * Math.exp(-dt / (CREEP.takes / 2.2));
        if (want === 0 && s.creep < CREEP.from) s.creep = 0;
      }
      s.way = still ? 'fade' : WAYS[s.worse];
      return s;
    },
  };
}
