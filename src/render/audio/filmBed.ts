/**
 * What lies under a film's scene (2026-12-25; data/film.ts `bed`): one loop at a time out of public/audio/amb, on a bus of its own at the ambience's level, the last
 * one going down as the next comes up. The game's own beds are the world's (render/audio/ambience.ts) and are put by while a film is shown (engine.ts `setAside`).
 */

import type { AudioEngine } from './engine';
import { createSampler } from './sampler';

const EDGE = 0.06; // seconds of each end a loop skips: an MP3's padding

export interface FilmBed {
  /** Has these ready. */
  load(files: readonly string[]): Promise<void>;
  /** `file` from now on, at `gain`, over `secs`; null for none. */
  play(file: string | null, gain: number, secs: number): void;
}

export function createFilmBed(e: AudioEngine): FilmBed {
  const sampler = createSampler(e);
  const path = (file: string): string => `amb/${file}`;
  let on: { source: AudioBufferSourceNode; level: GainNode } | null = null;
  const go = (secs: number): void => {
    if (!on || !e.ctx) return;
    const { source, level } = on;
    const now = e.ctx.currentTime;
    level.gain.cancelScheduledValues(now);
    level.gain.setTargetAtTime(0, now, secs / 3);
    source.stop(now + secs * 1.7);
    source.onended = () => level.disconnect();
    on = null;
  };
  return {
    load: (files) => sampler.load(files.map(path)),
    play(file, gain, secs) {
      go(secs);
      const { ctx, film } = e;
      const buffer = file && sampler.buffer(path(file));
      if (!ctx || !film || !buffer) return;
      const [source, level] = [ctx.createBufferSource(), ctx.createGain()];
      source.buffer = buffer;
      source.loop = true;
      [source.loopStart, source.loopEnd] = [EDGE, buffer.duration - EDGE];
      level.gain.value = 0;
      level.gain.setTargetAtTime(gain, ctx.currentTime, secs / 3);
      source.connect(level).connect(film);
      source.start(0, EDGE + Math.random() * Math.max(0, buffer.duration - 2 * EDGE));
      on = { source, level };
    },
  };
}
