/**
 * The held sounds of a place, played (2026-12-28; docs/PLACE_SOUND.md). Told a few times a second what should be heard
 * (render/audio/placePlan.ts), it fetches each recording, begins it from anywhere in its length, lets it rise, follows where it is as the
 * head turns, and lets it fall, and lets the recording go when it has not been wanted for a while (decoded, one is megabytes).
 *
 * An air about the listener is read twice, to either side, the second a little slower and from elsewhere in it, so that one recording
 * surrounds and does not come round. A thing in its place takes one of a fixed number of channels, which the binaural decoder hears as it
 * does the fires' (render/audio/hearthSpatial.ts), so that it stands before, behind or above one in headphones.
 */

import type { V3 } from '../../core/geom';
import { PLACE as P } from '../../data/placeSound';
import type { AudioEngine } from './engine';
import { placeSound } from './cues';
import { lightDirection, spatialHearth, type SpatialVoice } from './hearthSpatial';
import { heard } from './occlusion';
import type { LoopWant } from './placePlan';
import type { Sampler } from './sampler';

const EDGE = 0.06; // seconds of each end left out of a recording that says no turning of its own: an MP3's padding

/** What the places are sounding now, for the debug hooks and the tests: the keys, and each one's level as last told. */
export const PLACES_NOW: { sounding: Map<string, number> } = { sounding: new Map() };

export interface LoopVoices {
  /** What should be heard from now on; `shut`: how shut off a thing is by what stands between (0..1). `leap` (2026-12-30): what comes and goes by it does so out of hearing, under a journey, in so many seconds. */
  tell(wants: readonly LoopWant[], shut: (w: LoopWant) => number, seconds: number, leap?: number): void;
  /** Each frame: the placed ones follow the listener. */
  follow(listener: V3, right: V3, binaural: boolean): void;
  readonly keys: ReadonlySet<string>;
}

interface Around { // an air: its own nodes, thrown away with it
  want: LoopWant;
  level: GainNode;
  lp: BiquadFilterNode;
  sources: AudioBufferSourceNode[];
  sent: number;
}

interface Channel extends SpatialVoice { // a thing's: one of a fixed number, kept
  want: LoopWant | null;
  shut: number;
  lp: BiquadFilterNode;
  pan: StereoPannerNode;
  src: AudioBufferSourceNode | null;
  freeAt: number; // audio-clock seconds it may be taken again
  going: boolean;
  risen: number; // ...and by which it has risen to its level: until then it is followed slowly
  sent: { level: number; cutoff: number; pan: number };
}

const near = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol;

/** Where a recording turns: its own seconds, else all of it but its ends. */
const turnOf = (w: LoopWant, buf: AudioBuffer): readonly [number, number] => (w.turn && w.turn[1] <= buf.duration + 0.05 ? [w.turn[0], Math.min(buf.duration, w.turn[1])] : [EDGE, buf.duration - EDGE]);

function loopOf(ctx: AudioContext, buf: AudioBuffer, w: LoopWant, rate = 1): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  const [from, to] = turnOf(w, buf);
  src.buffer = buf;
  src.loop = true;
  [src.loopStart, src.loopEnd] = [from, to];
  src.playbackRate.value = rate;
  src.start(ctx.currentTime, from + Math.random() * (to - from));
  return src;
}

export function createLoopVoices(e: AudioEngine, sampler: Sampler, channels = P.things + P.door.most + 2): LoopVoices {
  const airs = new Map<string, Around>();
  const pool: Channel[] = [];
  const keys = new Set<string>();
  const wantedAt = new Map<string, number>(); // by file: the seconds it was last wanted
  let spatial: ReturnType<typeof spatialHearth> | undefined;

  const make = (ctx: AudioContext, out: AudioNode): Channel => {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.5;
    const level = ctx.createGain();
    level.gain.value = 0;
    const pan = ctx.createStereoPanner();
    lp.connect(level).connect(pan).connect(out);
    return { want: null, shut: 0, lp, level, pan, src: null, freeAt: 0, going: false, risen: 0, sent: { level: 0, cutoff: 18000, pan: 0 } };
  };

  /** The time constant of a coming or a going: its own, or a leap's, by the end of which it is over. */
  const over = (own: number, leap?: number): number => (leap === undefined ? own : leap / P.release);

  function surround(ctx: AudioContext, out: AudioNode, w: LoopWant, buf: AudioBuffer, leap?: number): Around {
    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.5;
    lp.frequency.value = w.lowpass;
    const level = ctx.createGain();
    level.gain.value = 0;
    level.gain.setTargetAtTime(w.level * Math.SQRT1_2, now, over(P.bedFade.in, leap)); // (two unrelated readings sum to the one's level)
    lp.connect(level).connect(out);
    const sources = ([[-1, 1], [1, P.readers.rate]] as const).map(([side, rate]) => {
      const src = loopOf(ctx, buf, w, rate);
      const pan = ctx.createStereoPanner();
      pan.pan.value = side * P.readers.apart;
      src.connect(pan).connect(lp);
      return src;
    });
    return { want: w, level, lp, sources, sent: w.level };
  }

  function letGo(ctx: AudioContext, a: Around, leap?: number): void {
    const now = ctx.currentTime;
    const out = over(P.bedFade.out, leap);
    a.level.gain.cancelScheduledValues(now);
    a.level.gain.setTargetAtTime(0, now, out);
    for (const s of a.sources) s.stop(now + out * P.release);
    a.sources[0]!.onended = () => a.level.disconnect();
  }

  function begin(ctx: AudioContext, c: Channel, w: LoopWant, buf: AudioBuffer, leap?: number): void {
    const now = ctx.currentTime;
    c.want = w;
    c.going = false;
    c.risen = leap === undefined ? now + P.fade.in * 2.5 : now;
    c.level.gain.cancelScheduledValues(now);
    c.level.gain.setValueAtTime(0, now);
    c.sent = { level: 0, cutoff: 0, pan: 9 }; // (told everything at the next look)
    c.src = loopOf(ctx, buf, w);
    c.src.connect(c.lp);
  }

  const free = (c: Channel): void => {
    try {
      c.src?.stop();
    } catch {
      /* already stopped */
    }
    c.src?.disconnect();
    c.src = null;
    c.want = null;
    c.going = false;
  };

  return {
    keys,
    tell(wants, shut, seconds, leap) {
      const { ctx } = e;
      const out = e.placed ?? e.bed;
      if (!ctx || !out) return;
      if (!pool.length) {
        const stereo = ctx.createGain();
        stereo.connect(out);
        for (let i = 0; i < channels; i++) pool.push(make(ctx, stereo));
        spatial = spatialHearth(ctx, out, pool, stereo);
      }
      const now = ctx.currentTime;
      keys.clear();
      const asked = new Set<string>();
      for (const w of wants) {
        wantedAt.set(w.file, seconds);
        const going = airs.has(w.key) || pool.some((x) => x.want?.key === w.key); // (one that sounds holds its own recording: it goes on, whoever else has let that go)
        const buf = sampler.buffer(w.file);
        if (!buf && !going) {
          if (!sampler.settled(w.file)) void sampler.load([w.file]);
          continue;
        }
        if (buf && buf.duration < 4 * EDGE) continue;
        asked.add(w.key);
        keys.add(w.key);
        if (!w.at) {
          const had = airs.get(w.key);
          if (!had) airs.set(w.key, surround(ctx, out, w, buf!, leap));
          else if (!near(w.level, had.sent, Math.max(0.002, had.sent * 0.04))) had.level.gain.setTargetAtTime((had.sent = w.level) * Math.SQRT1_2, now, P.bedFade.in);
          continue;
        }
        let c = pool.find((x) => x.want?.key === w.key);
        if (!c) {
          c = pool.find((x) => !x.want && now >= x.freeAt);
          if (!c) continue; // every channel is taken or still fading: the next look
          begin(ctx, c, w, buf!, leap);
        }
        c.want = w;
        c.going = false;
        c.shut = w.shut ?? shut(w);
      }
      for (const [key, a] of airs) {
        if (asked.has(key)) continue;
        letGo(ctx, a, leap);
        airs.delete(key);
      }
      const falls = over(P.fade.out, leap);
      for (const c of pool) {
        if (!c.want) continue;
        if (!asked.has(c.want.key) && !c.going) {
          c.going = true;
          c.freeAt = now + falls * P.release;
          c.level.gain.setTargetAtTime(0, now, falls);
          c.sent.level = 0;
        } else if (c.going && now >= c.freeAt) free(c);
      }
      for (const [file, last] of wantedAt) {
        if (seconds - last < P.forget && seconds >= last) continue;
        wantedAt.delete(file);
        sampler.forget([file]);
      }
      PLACES_NOW.sounding = new Map([...[...airs].map(([k, a]) => [k, a.sent] as const), ...pool.filter((c) => c.want).map((c) => [c.want!.key, c.sent.level] as const)]);
    },
    follow(listener, right, binaural) {
      const { ctx } = e;
      if (!ctx || !pool.length) return;
      spatial?.(binaural);
      const now = ctx.currentTime;
      for (const c of pool) {
        if (!c.want?.at) continue;
        const h = heard(placeSound(listener, right, c.want.at, c.want.range), c.shut);
        if (c.spatial && binaural) {
          const to = lightDirection(c.want.at, listener, right);
          c.spatial.setPosition(to.x, to.y, to.z);
        }
        const s = c.sent;
        const cutoff = Math.min(h.lowpass, c.want.lowpass);
        if (s.cutoff === 0) c.lp.frequency.setValueAtTime((s.cutoff = cutoff), now);
        else if (!near(Math.log(cutoff), Math.log(s.cutoff), 0.04)) c.lp.frequency.setTargetAtTime((s.cutoff = cutoff), now, P.follow);
        if (!near(h.pan, s.pan, 0.012)) c.pan.pan.setTargetAtTime((s.pan = h.pan), now, P.follow);
        const level = c.going ? 0 : c.want.level * h.gain;
        if (!c.going && !near(level, s.level, Math.max(0.0006, s.level * 0.03))) c.level.gain.setTargetAtTime((s.level = level), now, now < c.risen ? P.fade.in : P.follow * 2);
      }
    },
  };
}
