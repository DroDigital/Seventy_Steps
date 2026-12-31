/**
 * The weather heard (round 26; made fuller in round 52, softer in round 53, recorded in round 59): rain as recorded rain, a light rain's and a
 * downpour's (two CC0 recordings of rain on a field, public/audio/amb), the downpour coming in over the light rain as it thickens, each read twice and panned
 * apart so that it is all round the listener; a gale as a low rush that swells and falls in gusts with a howl in it (both recorded on 2026-12-31: held.ts); a
 * thunderstorm as heavy rain with a wind behind it; the dream's motes as nothing (they are silent). Made of the audio engine's own context, in the bed (so the
 * ambience setting governs it, and a horror's hush takes it too); under a roof the whole bed is closed behind a low-pass, a dull patter on
 * the tiles, not the rain itself.
 */

import type { WeatherKind } from '../../systems/weather';
import type { AudioEngine } from './engine';
import { effectsOf } from './effects';
import { holdWhile } from './held';
import type { Sampler } from './sampler';

export interface WeatherBed {
  /** `kind` and how much of it (0..1), each frame; `inside`: under a roof. */
  set(kind: WeatherKind, amount: number, inside: boolean): void;
}

export interface WeatherLevels {
  light: number; // the recorded light rain
  heavy: number; // the recorded downpour, over it
  gale: number; // the low rush of the wind
  howl: number; // the wind's thin voice
  cutoff: number; // Hz: the bed's low-pass (wide open in the air, closed under a roof)
}

/** The levels (0..1) the beds are at, by spell and place: a third of the rain and a fifth of the gale under a roof, and what is left of them dull. */
export function levelsOf(kind: WeatherKind, amount: number, inside: boolean): WeatherLevels {
  const a = Math.min(1, Math.max(0, amount));
  const wet = kind === 'rain' ? a : kind === 'storm' ? Math.min(1, a * 1.15) : 0;
  const wind = kind === 'gale' ? a : kind === 'storm' ? a * 0.6 : kind === 'rain' ? a * 0.12 : 0;
  const howl = kind === 'gale' ? a : kind === 'storm' ? a * 0.55 : 0;
  const pour = wet > 0.35 ? (wet - 0.35) / 0.65 : 0; // how far it is a downpour
  return {
    light: wet * (1 - 0.55 * pour) * (inside ? 0.6 : 1), // the light rain thins as the downpour drowns it
    heavy: pour * (inside ? 0.6 : 1),
    gale: wind * (inside ? 0.2 : 1),
    howl: howl * (inside ? 0.12 : 1),
    cutoff: inside ? 720 : 18000,
  };
}

/** The recorded rain: its two beds, how loud each is at its fullest (its two readers together), and the top it is softened above (a recording's hiss is the static round 53 took out; tests/rainBeds.test.ts holds the levels). */
export const RAIN_BEDS = { light: 'amb/rain_light', heavy: 'amb/rain_heavy' } as const;
export const RAIN_GAIN = { light: 0.3, heavy: 0.62 } as const;
export const RAIN_SOFT = 6500;
export function createWeatherBed(e: AudioEngine, sampler?: Sampler): WeatherBed {
  let apply: ((l: WeatherLevels) => void) | null = null;
  let asked = false; // the recordings are fetched with the first rain
  e.onStart((ctx) => {
    const out = e.bed;
    if (!out) return;
    const roof = ctx.createBiquadFilter(); // the bed's own door: open to the sky, shut under a roof
    roof.type = 'lowpass';
    roof.frequency.value = 18000;
    roof.Q.value = 0.5;
    roof.connect(out);
    const filter = (type: BiquadFilterType, hz: number, q: number): BiquadFilterNode => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = hz;
      f.Q.value = q;
      return f;
    };
    const gain = (v = 0): GainNode => {
      const g = ctx.createGain();
      g.gain.value = v;
      return g;
    };
    const wave = (hz: number, depth: number, into: AudioParam): OscillatorNode => {
      const o = ctx.createOscillator();
      const d = gain(depth);
      o.frequency.value = hz;
      o.connect(d).connect(into);
      o.start();
      return o;
    };

    // The recorded rain (round 59): each bed read twice, half its length apart, panned apart; softened above RAIN_SOFT.
    const soft = filter('lowpass', RAIN_SOFT, 0.5);
    soft.connect(roof);
    const recorded = { light: gain(), heavy: gain() };
    const started = { light: false, heavy: false };
    const startRecorded = (): void => {
      for (const k of ['light', 'heavy'] as const) {
        const buf = sampler?.buffer(RAIN_BEDS[k]);
        if (started[k] || !buf || buf.duration < 2) continue;
        started[k] = true;
        recorded[k].connect(soft);
        for (const side of [-1, 1]) {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          [src.loopStart, src.loopEnd] = [0.06, buf.duration - 0.06]; // (an MP3's padding at each end)
          const pan = ctx.createStereoPanner();
          pan.pan.value = side * 0.7;
          src.connect(gain(Math.SQRT1_2)).connect(pan).connect(recorded[k]);
          src.start(0, side < 0 ? 0.06 : buf.duration / 2);
        }
      }
    };

    // Wind: the rush, in gusts, and the howl over it.
    const rushed = gain();
    const swell = gain(0.7);
    wave(0.17, 0.3, swell.gain);
    wave(0.063, 0.15, swell.gain);
    swell.connect(rushed).connect(roof);
    const howl = gain();
    const tremble = gain(0.7);
    wave(0.21, 0.3, tremble.gain);
    tremble.connect(howl).connect(roof);
    const [gales, howls] = [holdWhile(ctx, effectsOf(e), 'bed/gale', swell, { pan: 0.6 }), holdWhile(ctx, effectsOf(e), 'bed/howl', tremble, { pan: 0.45 })];

    apply = (l) => {
      const at = ctx.currentTime;
      const to = (p: AudioParam, v: number, tau = 1.2): void => void p.setTargetAtTime(v, at, tau);
      if (!asked && sampler && l.light + l.heavy > 0) {
        asked = true;
        void sampler.load([RAIN_BEDS.light, RAIN_BEDS.heavy]);
      }
      startRecorded();
      to(recorded.light.gain, l.light * RAIN_GAIN.light);
      to(recorded.heavy.gain, l.heavy * RAIN_GAIN.heavy);
      gales(l.gale > 0.001);
      howls(l.howl > 0.001);
      to(rushed.gain, l.gale * 0.3);
      to(howl.gain, l.howl * 0.1);
      to(roof.frequency, l.cutoff, 0.5);
    };
  });
  return { set: (kind, amount, inside) => apply?.(levelsOf(kind, amount, inside)) };
}
