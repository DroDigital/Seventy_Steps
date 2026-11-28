/**
 * The ride's beds, made of what they are (2026-11-28; asked: the chariot and the car "take away from the atmosphere", "sound static" and
 * are "too loud and annoying after some time"). The wheels were white noise under a low-pass, the same hiss at every instant, and the
 * motor car's engine four oscillators, a drone of fixed partials, its loudness steady to half a decibel over a long run. A wheel is grit and
 * stones under an iron rim, in patches, with a rut now and then; an engine is a train of firings, no two alike, its four cylinders a little
 * uneven. Both are drawn once as mono loops that close on themselves (rainTexture.ts's way) and read at the rate the speed asks
 * (mountBed.ts): faster, the grit comes thicker and brighter and the firings closer. Nothing here needs the audio context. Pure.
 */

import type { Ground } from '../../data/mountSounds';
import { ringLow, stream, type Samples } from './rainTexture';

/** How they are drawn: the rate (nothing in them above 4 kHz to speak of, and read at most 1.3 times as fast), each loop's length, the engine's firings a second as drawn, and the recordings' level (bedTextures.ts), so a gain reads as theirs do. Small, so that each is drawn in a few hundredths of a second, ahead of the ride. */
export const RIDE_TEXTURE = { rate: 12000, wheel: 7, engine: 6, fire: 40, rms: 10 ** (-22.4 / 20), peak: 0.9 } as const;

/** What a wheel meets on each ground, at the rate a loop is drawn for (the cruise): grains a second, their note (Hz) and its decay (s), the share of noise in each (the crunch), the body's share of the whole (the low roll), and ruts a second. Water is a wash with bubbles in it. */
interface Grit { perSecond: number; hz: readonly [number, number]; decay: readonly [number, number]; crunch: number; body: number; ruts: number }
export const GRIT: Readonly<Record<Ground, Grit>> = {
  dirt: { perSecond: 230, hz: [240, 1050], decay: [0.003, 0.008], crunch: 0.55, body: 0.32, ruts: 3.2 },
  road: { perSecond: 340, hz: [360, 1400], decay: [0.002, 0.005], crunch: 0.45, body: 0.36, ruts: 2.2 },
  stone: { perSecond: 150, hz: [560, 2000], decay: [0.0016, 0.0036], crunch: 0.3, body: 0.32, ruts: 4.5 },
  water: { perSecond: 55, hz: [360, 1300], decay: [0.008, 0.022], crunch: 0.2, body: 0.2, ruts: 0.8 },
};

const TAU = Math.PI * 2;
const whole = (hz: number, seconds: number): number => Math.max(1, Math.round(hz * seconds)) / seconds;

/** A slow wander about 1 of whole cycles of the loop (so it closes), `depth` of it at most, partials near `periods` seconds: drawn at 200 points a second and read between them. */
function wander(rnd: () => number, seconds: number, depth: number, periods: readonly number[]): (t: number) => number {
  const parts = periods.map((p, i) => [whole(1 / p, seconds), rnd() * TAU, 1 / (i + 1)] as const);
  const norm = parts.reduce((s, [, , a]) => s + a, 0);
  const per = 200;
  const table = new Float32Array(Math.ceil(seconds * per) + 2);
  for (let j = 0; j < table.length; j++) table[j] = 1 + (depth / norm) * parts.reduce((s, [hz, ph, a]) => s + a * Math.sin((TAU * hz * j) / per + ph), 0);
  return (t) => {
    const u = Math.min(t * per, table.length - 1.001);
    const j = Math.floor(u);
    return table[j]! + (table[j + 1]! - table[j]!) * (u - j);
  };
}

function white(n: number, rnd: () => number): Samples {
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = rnd() * 2 - 1;
  return x;
}

/** `x` at unit rms (or left as it is when silent). */
function unit(x: Samples): Samples {
  let sum = 0;
  for (const v of x) sum += v * v;
  const k = 1 / Math.sqrt(sum / x.length || 1);
  for (let i = 0; i < x.length; i++) x[i]! *= k;
  return x;
}

/** `x` brought to the recordings' level, its peak held under RIDE_TEXTURE.peak. */
export function levelled(x: Samples): Samples {
  let [sum, peak] = [0, 1e-9];
  for (const v of x) [sum, peak] = [sum + v * v, Math.max(peak, Math.abs(v))];
  const k = Math.min(RIDE_TEXTURE.rms / Math.sqrt(sum / x.length || 1e-12), RIDE_TEXTURE.peak / peak);
  for (let i = 0; i < x.length; i++) x[i]! *= k;
  return x;
}

/** One grain added at `start` (wrapping): a note that dies in `decay` seconds with a little noise at its edge, or (a bubble) a note that climbs as it dies. */
function grain(out: Samples, start: number, loud: number, hz: number, decay: number, crunch: number, bubble: boolean, rnd: () => number, rate: number, hiss: Samples): void {
  const n = out.length;
  const length = Math.min(Math.round(rate * decay * 4.5), n);
  const fall = Math.exp(-1 / (rate * decay));
  const edge = Math.exp(-1 / (rate * decay * 0.5));
  const open = Math.exp(-1 / (rate * 0.0004));
  const phase0 = rnd() * TAU;
  const [step, cosw, sinw] = [(TAU * hz) / rate, Math.cos((TAU * hz) / rate), Math.sin((TAU * hz) / rate)];
  let [re, im] = [Math.cos(phase0), Math.sin(phase0)]; // (a note turned by one rotation a sample: no sine to take)
  let phase = phase0;
  let env = loud * (1 - crunch);
  let rough = loud * crunch;
  let shut = 1;
  for (let i = 0; i < length; i++) {
    let note: number;
    if (bubble) { // (a bubble's note climbs as it dies: a sine of its own)
      phase += step * (1 + 0.8 * (1 - env / (loud * (1 - crunch) || 1)));
      note = Math.sin(phase);
    } else {
      const r = re * cosw - im * sinw;
      im = re * sinw + im * cosw;
      re = r;
      note = im;
    }
    const at = start + i < n ? start + i : start + i - n;
    out[at]! += (env * note + rough * hiss[at]!) * (1 - shut);
    env *= fall;
    rough *= edge;
    shut *= open;
  }
}

/** A rut or a stone under the rim: a low knock that rings down through the axle (50 to 110 Hz), with a dull thud of noise at its start. */
function rut(out: Samples, start: number, loud: number, rnd: () => number, rate: number): void {
  const n = out.length;
  const [hz, decay] = [50 + 60 * rnd(), 0.025 + 0.035 * rnd()];
  const length = Math.min(Math.round(rate * decay * 5), n);
  const fall = Math.exp(-1 / (rate * decay));
  const thud = Math.exp(-1 / (rate * 0.006));
  const open = Math.exp(-1 / (rate * 0.002));
  let phase = rnd() * TAU;
  let env = loud;
  let knock = loud * 0.5;
  let shut = 1;
  let low = 0;
  for (let i = 0; i < length; i++) {
    phase += (TAU * hz) / rate;
    low += 0.08 * ((rnd() * 2 - 1) - low); // (a noise rolled off about 200 Hz)
    out[(start + i) % n]! += (env * Math.sin(phase) + knock * low * 4) * (1 - shut);
    env *= fall;
    knock *= thud;
    shut *= open;
  }
}

/**
 * A wheel on `ground`, as a loop: grains of grit in patches (thinned by a wander, so a stretch of bare earth comes between stretches of
 * gravel; most grains faint, a few not, spread evenly in decibels), a low roll beneath (55 to 200 Hz, swelling with the patches), and ruts
 * now and then. Water is a wash (300 Hz to 1.2 kHz, fluttering) with bubbles in it and a slop of the rim through it.
 */
export function wheelTexture(ground: Ground, seed = 1, rate: number = RIDE_TEXTURE.rate, seconds: number = RIDE_TEXTURE.wheel): Samples {
  const grit = GRIT[ground];
  const n = Math.round(rate * seconds);
  const rnd = stream(seed * 31 + Object.keys(GRIT).indexOf(ground) * 7 + 3);
  const patch = wander(rnd, seconds, 0.85, [2.9, 1.3, 0.55]);
  const most = 1.85;
  const grains = new Float32Array(n);
  const hiss = white(n, rnd); // (the grains' crunch, read where each falls)
  const tries = Math.round(grit.perSecond * most * seconds);
  for (let k = 0; k < tries; k++) {
    const start = Math.floor(rnd() * n);
    if (rnd() * most > Math.max(0.12, patch(start / rate))) continue; // (thinned to the patch it falls in)
    const loud = Math.exp(Math.log(0.05) * rnd() ** 0.7);
    const hz = grit.hz[0] * (grit.hz[1] / grit.hz[0]) ** rnd();
    const decay = grit.decay[0] + (grit.decay[1] - grit.decay[0]) * rnd();
    grain(grains, start, loud, hz, decay, grit.crunch, ground === 'water', rnd, rate, hiss);
  }
  if (ground === 'water') {
    const noise = white(n, rnd);
    const [top, under] = [ringLow(ringLow(noise, rate, 1200), rate, 1200), ringLow(noise, rate, 300)];
    const flutter = wander(rnd, seconds, 0.7, [0.8, 0.31]);
    const wash = unit(Float32Array.from(top, (v, i) => (v - under[i]!) * Math.max(0, flutter(i / rate))));
    unit(grains);
    for (let i = 0; i < n; i++) grains[i]! = grains[i]! * 0.6 + wash[i]! * 0.55;
  }
  const low = white(n, rnd);
  const [roll, floor] = [ringLow(ringLow(low, rate, 200), rate, 200), ringLow(low, rate, 55)];
  const body = Float32Array.from(roll, (v, i) => (v - floor[i]!) * (0.45 + 0.55 * Math.min(1.6, patch(i / rate)) / 1.6));
  const knocks = new Float32Array(n);
  const ruts = Math.max(1, Math.round(grit.ruts * seconds));
  for (let k = 0; k < ruts; k++) rut(knocks, Math.floor(rnd() * n), 0.45 + 0.55 * rnd(), rnd, rate);
  const [g, b, r] = [unit(grains), unit(body), unit(knocks)];
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = g[i]! * (1 - grit.body) + (b[i]! * 0.75 + r[i]! * 0.65) * grit.body;
  return levelled(ringLow(out, rate, 3000)); // (the crunch softened over 3 kHz: the hiss of it is what tires)
}

/**
 * The motor car's engine as a loop of firings, at RIDE_TEXTURE.fire a second (a whole number of them, so it closes): each a pressure pulse
 * (a quick rise, a fall of a few milliseconds), the pipe's ring after it (190 to 260 Hz, one of twelve rings) and a breath of
 * noise at its start. No two are alike: each firing's strength strays about 13% and its moment about 1.2% of the period, and the four
 * cylinders are a little uneven (the lope a real engine has at a quarter and a half its firing rate). The mean is taken out.
 */
export function engineTexture(seed = 1, rate: number = RIDE_TEXTURE.rate, seconds: number = RIDE_TEXTURE.engine): Samples {
  const n = Math.round(rate * seconds);
  const firings = Math.round(RIDE_TEXTURE.fire * seconds);
  const period = n / firings;
  const rnd = stream(seed * 53 + 11);
  const gauss = (): number => (rnd() + rnd() + rnd() + rnd() - 2) * 0.866; // (about unit spread)
  const cylinders = [1, 0.92, 1.07, 0.96];
  const out = new Float32Array(n);
  const [rise, ringFall, hiss] = [0.0016, 0.007, 0.0018];
  const length = Math.round(rate * 0.032);
  const kernels = Array.from({ length: 12 }, () => { // a firing's shape: the pulse and the pipe's ring (190 to 260 Hz, its phase anywhere); twelve of them, drawn once
    const [ring, ph] = [190 + 70 * rnd(), rnd() * TAU];
    return Float32Array.from({ length }, (_, j) => {
      const t = j / rate;
      return (t / rise) * Math.exp(1 - t / rise) + 0.38 * Math.sin(TAU * ring * t + ph) * Math.exp(-t / ringFall) * (1 - Math.exp(-t / 0.0008));
    });
  });
  const fade = Math.exp(-1 / (rate * hiss));
  for (let k = 0; k < firings; k++) {
    const first = Math.round(k * period + gauss() * 0.012 * period);
    const strong = cylinders[k % 4]! * Math.max(0.45, 1 + 0.13 * gauss());
    const shape = kernels[Math.floor(rnd() * kernels.length)]!;
    let breath = 0.14 * strong;
    for (let j = 0; j < length; j++) {
      out[(((first + j) % n) + n) % n]! += strong * shape[j]! + breath * (rnd() * 2 - 1);
      breath *= fade;
    }
  }
  let mean = 0;
  for (const v of out) mean += v;
  mean /= n;
  for (let i = 0; i < n; i++) out[i]! -= mean;
  return levelled(out);
}
