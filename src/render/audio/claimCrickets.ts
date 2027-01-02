/**
 * The crickets close about him (2027-01-02; docs/OUTSIDENESS.md 4.3; docs/SOUND.md, "The voice in the night sky"). On any other night they are far off and so faint that nobody would hear them
 * stop. Before the thing in the night sky comes they draw in, until there is nothing else to be heard, and then, between one chirp and the next, there are none. When it is over they come back
 * after the one that has begun again, and are by and by as far off as ever. How many there are of them now is data/claimHush.ts `near`. They are heard in every land it comes in, also where
 * the land's own night has none (audio/ambience.ts), for what stands on the screen then is true in all of them.
 */

import { CLAIM_PIECES } from '../../data/claimSound';
import { CLAIM_QUIET } from '../claimQuiet';
import type { AudioEngine } from './engine';
import type { Sampler } from './sampler';

export const NEAR = {
  follows: 0.35, // the time constant (s) of their coming nearer and going farther...
  stops: 0.016, // ...and of their stopping: as if at a word
  stop: 0.05, // what there is less of them from one look to the next, when they stop
  lingers: 5, // seconds without any of them, until their recording is let go
  edge: 0.06, // seconds of each end of it that are left out: an MP3's padding
} as const;

export interface ClaimCrickets {
  /** Each frame. */
  update(): void;
}

export function createClaimCrickets(e: AudioEngine, sampler: Sampler): ClaimCrickets {
  const { file, gain, lasts } = CLAIM_PIECES.near;
  let reads: { src: AudioBufferSourceNode; level: GainNode } | null = null;
  let asked = false;
  let told = 0; // how many there were at the last look
  let gone = 0; // the audio clock's seconds when there were last any

  const begin = (ctx: AudioContext, out: AudioNode): void => {
    const buffer = sampler.buffer(file);
    if (!buffer) return;
    const [src, level] = [ctx.createBufferSource(), ctx.createGain()];
    Object.assign(src, { buffer, loop: true, loopStart: NEAR.edge, loopEnd: Math.min(lasts, buffer.duration) - NEAR.edge });
    level.gain.value = 0;
    src.connect(level).connect(out);
    src.onended = () => level.disconnect();
    src.start(0, NEAR.edge + Math.random() * lasts * 0.8);
    reads = { src, level };
    told = 0;
  };
  return {
    update() {
      const { near } = CLAIM_QUIET;
      if (near > 0 && !asked) {
        asked = true;
        void sampler.load([file]);
      }
      const { ctx, bed } = e;
      if (!ctx || !bed || !asked) return;
      const now = ctx.currentTime;
      if (near > 0) gone = now;
      if (!reads && near > 0) begin(ctx, bed);
      if (reads && near !== told) {
        reads.level.gain.setTargetAtTime(near * gain, now, told - near > NEAR.stop ? NEAR.stops : NEAR.follows);
        told = near;
      }
      if (near > 0 || now - gone < NEAR.lingers) return;
      reads?.src.stop();
      reads = null;
      asked = false;
      sampler.forget([file]);
    },
  };
}
