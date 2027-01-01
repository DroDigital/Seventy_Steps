/**
 * What is heard of a film's scene (2026-12-26, asked for: "improve sound design in every cinematic"): one recording to a scene, public/audio/film/<scene>.mp3, mixed beforehand to the
 * scene's own seconds (tools/film/sound), so that every step, stroke and breath lies where the picture has it. It begins with its scene and goes on a little under the next, and is kept
 * beside the picture: where the film has been held or has fallen behind, it is taken up again at the film's second. On a bus of its own at the ambience's level (engine.ts); the world's
 * sound is put by meanwhile.
 */

import type { AudioEngine } from './engine';
import { createSampler } from './sampler';

const APART = 0.16; // seconds the sound and the picture may be apart before it is taken up anew: less is not seen
const PATCH = 0.05; // seconds the one take gives way to the other then
const GOES = 0.45; // seconds it takes to go where a scene is passed over

export interface FilmTrack {
  /** Has these scenes' ready. */
  load(scenes: readonly string[]): Promise<void>;
  /** `scene`'s from now on, or none. What is on goes on to its own end under it (`under`), or is gone in a moment. */
  play(scene: string | null, under?: boolean): void;
  /** The film is `at` seconds into the scene. */
  follow(at: number): void;
  /** Holds it, and lets it go on from where the film then is. */
  hold(on: boolean): void;
}

interface Take {
  source: AudioBufferSourceNode;
  level: GainNode;
  began: number; // the second of the audio clock at which its first would have been
}

export function createFilmTrack(e: AudioEngine): FilmTrack {
  const sampler = createSampler(e);
  const path = (scene: string): string => `film/${scene}`;
  let on: Take | null = null;
  let scene: string | null = null;
  let held = false;

  const drop = (take: Take | null, secs: number): void => {
    if (!take || !e.ctx) return;
    const now = e.ctx.currentTime;
    take.level.gain.cancelScheduledValues(now);
    take.level.gain.setValueAtTime(take.level.gain.value, now);
    take.level.gain.linearRampToValueAtTime(0, now + secs);
    take.source.stop(now + secs + 0.02);
  };

  const begin = (at: number, rise: number): void => {
    const { ctx, film } = e;
    const buffer = scene && sampler.buffer(path(scene));
    if (!ctx || !film || !buffer || at >= buffer.duration) return;
    const [source, level] = [ctx.createBufferSource(), ctx.createGain()];
    source.buffer = buffer;
    level.gain.setValueAtTime(rise > 0 ? 0 : 1, ctx.currentTime);
    if (rise > 0) level.gain.linearRampToValueAtTime(1, ctx.currentTime + rise);
    source.connect(level).connect(film);
    source.onended = () => level.disconnect();
    source.start(0, Math.max(0, at));
    on = { source, level, began: ctx.currentTime - Math.max(0, at) };
  };

  return {
    load: (scenes) => sampler.load(scenes.map(path)),
    play(next, under = false) {
      if (!under) drop(on, GOES);
      [on, scene] = [null, next];
      if (!held && e.ctx?.state === 'running') begin(0, 0);
    },
    follow(at) {
      if (held || e.ctx?.state !== 'running') return; // (a page reloaded may be silent until a key: its clock stands, and nothing could be told by it)
      if (on && Math.abs(e.ctx.currentTime - on.began - at) < APART) return;
      if (!on && !(scene && sampler.buffer(path(scene)))) return; // (it has not come yet, or the scene has none)
      drop(on, PATCH);
      on = null;
      begin(at, PATCH);
    },
    hold(stop) {
      if (stop === held) return;
      held = stop;
      if (!stop) return; // (`follow` takes it up)
      drop(on, PATCH);
      on = null;
    },
  };
}
