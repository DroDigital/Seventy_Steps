/**
 * Drones (Phase 6): the held beds under play. The region's drone crossfades into the next region's,
 * and a boss fight swells a darker bed beneath it. Since 2026-12-31 each is a recording (public/audio/made/drone, held.ts), where it was
 * three or four oscillators and a noise. Every drone sags and drifts with the
 * sanity FX's detune and wobble; a failing mind bends the sound but never turns it up (playtest
 * round 5: the sanity drone that rose with madness is gone).
 */

import { AUDIO } from '../../data/tuning';
import { DRONES, droneOf, type DroneId } from '../../data/voices';
import type { FxParams } from '../fx';
import { effectsOf } from './effects';
import type { AudioEngine } from './engine';
import { hold, type Held } from './held';

export interface Drones {
  /** Holds `bed` (a region id, 'arena', 'title', or null for silence), with a boss fight's bed beneath it or not. `leap` (2026-12-30): what changes does so out of hearing, under a journey, in so many seconds. */
  set(bed: string | null, boss: boolean, leap?: number): void;
  /** Follows the sanity FX (none on the title screen). */
  update(fx: FxParams | null, seconds: number, share?: number): void;
}

interface Bed {
  level: GainNode; // fades in and out
  held: Held;
  /** So much of it is left (a silence: claimQuiet.ts). */
  leaves(share: number): void;
  /** It goes, in `seconds` (else as it came). */
  stop(seconds?: number): void;
}

function startBed(e: AudioEngine, ctx: AudioContext, out: AudioNode, id: DroneId, fade: number, swellHz: number): Bed {
  const now = ctx.currentTime;
  const level = ctx.createGain();
  level.gain.setValueAtTime(0, now);
  if (fade > 0) level.gain.linearRampToValueAtTime(DRONES[id], now + fade);
  const swell = ctx.createGain(); // breathes around 1
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  lfo.frequency.value = swellHz;
  depth.gain.value = AUDIO.swell;
  lfo.connect(depth).connect(swell.gain);
  swell.connect(level).connect(out);
  lfo.start(now);
  const held = hold(ctx, effectsOf(e), `drone/${id}`, { tuned: true, pan: 0.5 });
  held.out.connect(swell);
  return {
    level,
    held,
    leaves(share) {
      swell.gain.setTargetAtTime(share, ctx.currentTime, 0.35);
      depth.gain.setTargetAtTime(AUDIO.swell * share, ctx.currentTime, 0.35);
    },
    stop(seconds = fade) {
      const t = ctx.currentTime;
      level.gain.cancelScheduledValues(t);
      level.gain.setValueAtTime(level.gain.value, t);
      level.gain.linearRampToValueAtTime(0, t + seconds);
      lfo.stop(t + seconds + 0.1);
      held.stop(seconds + 0.1);
    },
  };
}

export function createDrones(e: AudioEngine): Drones {
  let want: string | null = null;
  let wantBoss = false;
  let leaps: number | undefined; // seconds in which what changes by now does so (`set`)
  let bedId: string | null = null;
  let bed: Bed | null = null;
  let boss: Bed | null = null;
  let swells = 0;
  let left = 1; // what there is of them in a silence
  const nextSwell = (): number => AUDIO.swellHz * (1 + 0.37 * (swells++ % 3));

  function reconcile(ctx: AudioContext, out: AudioNode): void {
    if (want !== bedId) {
      bed?.stop(leaps);
      const d = want === null ? null : droneOf(want);
      bed = d ? startBed(e, ctx, out, d, leaps ?? AUDIO.fade, nextSwell()) : null;
      bedId = want;
    }
    if (wantBoss !== (boss !== null)) {
      boss?.stop(leaps);
      boss = wantBoss ? startBed(e, ctx, out, 'boss', AUDIO.bossFade, nextSwell()) : null;
    }
  }

  return {
    set(id, b, leap) {
      want = id;
      wantBoss = b;
      leaps = leap;
    },
    update(fx, seconds, share = 1) {
      const { ctx, bed: out } = e;
      if (!ctx || !out) return;
      const had = [bed, boss];
      reconcile(ctx, out);
      for (const b of [bed, boss]) if (b && (share !== left || (share < 1 && !had.includes(b)))) b.leaves(share);
      left = share;
      const detune = fx?.detune ?? 0;
      const wobble = fx?.wobble ?? 0;
      let i = 0;
      for (const b of [bed, boss]) b?.held.bend(1, detune + wobble * Math.sin(seconds * (0.5 + 0.31 * i++)));
    },
  };
}
