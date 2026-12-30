/**
 * Recorded sounds (playtest round 6): each file fetched and decoded once (from public/audio), and a
 * set (data/samples.ts) played as one of its takes, never the same one twice running (of four or more, never one of the last two), at a pitch
 * drawn from its range, through its own gain and panner (and a low-pass, to dull what is far off)
 * into the one-shots bus, where the sanity FX bend it as they bend the recipes. A set with nothing
 * loaded plays nothing, and says so: the caller falls back to the recipe.
 */

import { ECHO_VOICES } from '../../data/acoustics';
import { fileOf, SAMPLE_PITCH, type SampleSet } from '../../data/samples';
import { SAMPLE_LEVELS } from '../../data/sampleLevels';
import { takeTrims } from '../../data/takeTrim';
import { AUDIO } from '../../data/tuning';
import type { AudioEngine } from './engine';
import type { PlayOptions } from './synth';

export const AUDIO_BASE = 'audio/'; // served from public/, beside the page

/** The same take heard again (round 83: a footfall in a vault): `delay` seconds after the first, at `gain` of its level, dulled to `lowpass` Hz if that is duller than the first's, `pan` further to one side. */
export interface SampleEcho {
  delay: number;
  gain: number;
  lowpass?: number;
  pan?: number;
}

/**
 * What makes one hearing of a set unlike the last (2026-11-28: a footfall, four takes a ground, was heard two hundred times a minute): it
 * starts `late` seconds on, its top end is `tilt` of what it would be (of `open` Hz where nothing closes it), and `under` lays a second,
 * different take of the set over it (a boot's ball after its heel), `delay` seconds later, at `gain` of the level, `pitch` of the rate and
 * `tilt` of the top end again, the first then at `first` of its level so the two together are as loud as one was.
 */
export interface SampleLife {
  late?: number;
  tilt?: number;
  open?: number;
  under?: { gain: number; delay: number; pitch: number; tilt: number; first: number };
}

export interface SampleOptions extends PlayOptions {
  lowpass?: number; // Hz: dulled by distance
  bus?: AudioNode; // the one-shots bus by default
  delay?: number; // seconds after now it starts (round 20: a blow's layers land a moment apart)
  fit?: number; // seconds: played faster or slower to last exactly this long (round 40: a door's swing), within a third either way
  echoes?: readonly SampleEcho[]; // the take again, fainter, after each (a room's answer; let go when the sounds at once are many: `ECHO_VOICES`)
  life?: SampleLife;
  must?: boolean; // it is heard however many sound (a blow, a warning): up to AUDIO.reserve past the rest
}

export interface Sampler {
  /** Fetches and decodes these files (paths under audio/, no extension) once WebAudio runs. */
  load(files: readonly string[]): Promise<void>;
  /** A decoded file, or null while it loads (or if it failed). */
  buffer(file: string): AudioBuffer | null;
  /** Whether a file has finished loading, or failing to. */
  settled(file: string): boolean;
  /** Lets decoded files go (a place's beds once they have faded): they load again when asked for. */
  forget(files: readonly string[]): void;
  /** Plays one take of `set` now; false when none has loaded (or too many sounds play). */
  play(set: SampleSet, o?: SampleOptions): boolean;
}

/**
 * The take to play: any loaded one but the last, at random. Given the last few (the newest first), as many of them are kept out as leave
 * two to draw from (2026-11-28: of four takes, never one of the last two, so A B A B cannot come up).
 */
export function pickTake(loaded: readonly string[], last: string | readonly string[] | undefined, rand: () => number): string | undefined {
  const recent = (typeof last === 'string' ? [last] : last ?? []).filter((f) => loaded.includes(f));
  const keep = Math.min(recent.length, Math.max(loaded.length > 1 ? 1 : 0, loaded.length - 2));
  const out = new Set(recent.slice(0, keep));
  const pool = loaded.filter((f) => !out.has(f));
  return pool[Math.floor(rand() * pool.length)];
}

const RECENT = 2; // the takes of a set remembered

export function createSampler(e: AudioEngine, base = AUDIO_BASE): Sampler {
  const buffers = new Map<string, AudioBuffer | null>(); // null: it failed
  const pending = new Map<string, Promise<void>>();
  const last = new WeakMap<SampleSet, string[]>(); // the takes last heard, the newest first
  const trims = new WeakMap<SampleSet, Record<string, number>>(); // each take's level against its set's (data/takeTrim.ts)
  const fetchOne = (ctx: BaseAudioContext, file: string): Promise<void> => {
    let p = pending.get(file);
    if (!p) {
      const mine = (buf: AudioBuffer | null): void => void (pending.get(file) === p && buffers.set(file, buf)); // (let go while it was fetched, it is nobody's: not kept)
      p = fetch(`${base}${file}.mp3`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${file}: ${r.status}`))))
        .then((bytes) => ctx.decodeAudioData(bytes))
        .then(
          (buf) => mine(buf),
          () => mine(null), // the recipe plays instead
        );
      pending.set(file, p);
    }
    return p;
  };
  return {
    load(files) {
      return new Promise((resolve) => e.onStart((ctx) => void Promise.all(files.map((f) => fetchOne(ctx, f))).then(() => resolve())));
    },
    buffer: (file) => buffers.get(file) ?? null,
    settled: (file) => buffers.has(file),
    forget(files) {
      for (const f of files) {
        buffers.delete(f);
        pending.delete(f);
      }
    },
    play(set, o = {}) {
      const { ctx, sfx } = e;
      if (!ctx || !sfx || e.playing >= AUDIO.polyphony + (o.must ? AUDIO.reserve : 0) || (o.gain ?? 1) <= 0.001) return false;
      const loaded = set.files.filter((f) => buffers.get(fileOf(f)));
      const file = pickTake(loaded, last.get(set), Math.random);
      if (!file) return false;
      last.set(set, [file, ...(last.get(set) ?? [])].slice(0, RECENT));
      const [lo, hi] = set.pitch ?? SAMPLE_PITCH;
      const buffer = buffers.get(fileOf(file))!;
      const rate = o.fit && buffer.duration > 0 ? Math.min(1.33, Math.max(0.75, buffer.duration / o.fit)) : (lo + (hi - lo) * Math.random()) * (o.pitch ?? 1);
      let trim = trims.get(set);
      if (!trim) trims.set(set, (trim = takeTrims(set)));
      const level = set.gain * 10 ** ((trim[file] ?? 0) / 20) * (o.gain ?? 1);
      /** One hearing of a take (this one, at its rate, unless another is given): now (or `after` seconds on), at `k` of its level, dulled to `lowpass`, panned to `aside`. */
      const hear = (after: number, k: number, lowpass: number | undefined, aside: number, of: AudioBuffer = buffer, at = rate): void => {
        const src = ctx.createBufferSource();
        src.buffer = of;
        src.playbackRate.value = at;
        src.detune.value = e.detune; // the sanity FX's sag, as the recipes take it
        const out = ctx.createGain();
        out.gain.value = level * k;
        const pan = ctx.createStereoPanner();
        pan.pan.value = Math.max(-1, Math.min(1, aside));
        let node: AudioNode = src;
        if (lowpass && lowpass < 18000) {
          const dull = ctx.createBiquadFilter();
          dull.type = 'lowpass';
          dull.frequency.value = lowpass;
          node = node.connect(dull);
        }
        node.connect(out).connect(pan).connect(o.bus ?? sfx);
        e.playing++;
        src.onended = () => {
          e.playing--;
          pan.disconnect();
        };
        src.start(after ? ctx.currentTime + after : 0);
      };
      const life = o.life;
      const start = (o.delay ?? 0) + (life?.late ?? 0);
      const top = life?.tilt ? Math.min(18000, (o.lowpass ?? life.open ?? 18000) * life.tilt) : o.lowpass;
      const other = life?.under && pickTake(loaded.filter((f) => f !== file), undefined, Math.random); // (the ball of the foot: another take than the heel's)
      hear(start, other ? life!.under!.first : 1, top, o.pan ?? 0);
      if (other && life?.under) hear(start + life.under.delay, life.under.gain * 10 ** (((trim[other] ?? 0) - (trim[file] ?? 0)) / 20), Math.min(18000, (top ?? life.open ?? 18000) * life.under.tilt), o.pan ?? 0, buffers.get(fileOf(other))!, rate * life.under.pitch);
      for (const r of o.echoes ?? []) if (e.playing < AUDIO.polyphony * ECHO_VOICES) hear(start + r.delay, r.gain, Math.min(top ?? 18000, r.lowpass ?? 18000), (o.pan ?? 0) + (r.pan ?? 0));
      return true;
    },
  };
}

/** Every one-shot file the sets name, as the sampler loads them (a planned set's only if it has been recorded). */
export const setFiles = (sets: Iterable<SampleSet>): string[] => [...new Set([...sets].flatMap((s) => s.files.filter((f) => !s.planned || SAMPLE_LEVELS[`sfx/${f}`]).map(fileOf)))]; // (a planned set's files are fetched only once they are there)
