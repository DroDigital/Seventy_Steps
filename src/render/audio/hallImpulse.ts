/**
 * A place's own answer, drawn (2026-12-28; docs/PLACE_SOUND.md, "How each place gives a sound back"). From the metres between its walls and
 * what each of them drinks, the impulse a sound would leave there: the first reflections, each where the mirror images of the sound
 * would stand (the source method, up to three walls met), then the wash they grow into, which falls in each of three bands at the rate
 * Sabine's rule gives the room; and over that what this place alone does (data/hallVoices.ts `Quirks`). Each ear has its own.
 *
 * It carries one unit of energy whatever its length, as the two shared ones do (render/audio/spaceImpulse.ts), so the wet levels of
 * data/acoustics.ts mean what they meant. Drawn a slice at a time (`drawHall` is a generator), so a new room costs no frame. Pure but
 * for the buffer it is laid in.
 */

import { HALL, type Quirks, type Soak } from '../../data/hallVoices';

/** A box to be heard in: metres, and what its surfaces take. */
export interface HallSpec {
  size: readonly [across: number, along: number, high: number];
  walls: Soak;
  floor: Soak;
  roof: Soak;
  fill: number;
  quirks: Quirks;
}

const C = 343; // metres a second
const EAR = 0.09; // metres from the middle of the head
const FURNISHED: Soak = [0.2, 0.32, 0.42];
const HEAR = 1.7;

/** Seconds for a sound to fall 60 dB in `s`, by band: Sabine's rule, eased toward the longest a tail is let be. */
export function fallOf(s: HallSpec): readonly [number, number, number] {
  const [w, d, h] = s.size;
  const [ends, flat, volume] = [2 * h * (w + d), w * d, w * d * h];
  const one = (b: 0 | 1 | 2): number => {
    const soaked = ends * s.walls[b] + flat * (s.floor[b] + s.roof[b]) + (ends + flat) * s.fill * FURNISHED[b] + HALL.air[b] * volume;
    const rt = (0.161 * volume) / Math.max(1e-6, soaked);
    return Math.max(HALL.least, HALL.most * (1 - Math.exp(-rt / HALL.most)));
  };
  return [one(0), one(1), one(2)];
}

/** Seconds the impulse is long. */
export function lengthOf(s: HallSpec): number {
  const q = s.quirks;
  const late = Math.max(0, ...(q.taps ?? []).map((t) => t.ms + (t.wide ?? 5) * 3)) / 1000;
  const clapped = q.flutter ? (q.flutter.ms / 1000) * Math.ceil(Math.log(0.02) / Math.log(q.flutter.fall)) : 0;
  return Math.min(6, Math.max(0.35, Math.max(...fallOf(s)) * 1.02 + (q.bloom ?? 0) / 1000, late + 0.25, Math.min(3, clapped), (q.ring?.seconds ?? 0) * 0.9));
}

interface Pulse {
  at: number; // samples
  a: readonly [number, number, number]; // by band
}

/** The first reflections at one ear: the sound's mirror images, beyond up to HALL.reflections walls. The straight path is left out: it is the dry sound. */
export function reflections(s: HallSpec, rate: number, ear: 0 | 1): Pulse[] {
  const [w, d, h] = s.size;
  const me = { x: w * 0.43 + (ear ? EAR : -EAR), y: Math.min(HEAR, h * 0.5), z: d * 0.39 };
  const from = { x: w * 0.52, y: Math.min(1.3, h * 0.45), z: Math.min(d * 0.9, d * 0.39 + 3) };
  const straight = Math.hypot(from.x - me.x, from.y - me.y, from.z - me.z);
  const most = HALL.reflections;
  const out: Pulse[] = [];
  const mirror = (n: number, size: number, p: number): number => (n % 2 === 0 ? n * size + p : (n + 1) * size - p);
  for (let i = -most; i <= most; i++) {
    for (let k = -most; k <= most; k++) {
      for (let j = -most; j <= most; j++) {
        const met = Math.abs(i) + Math.abs(j) + Math.abs(k);
        if (!met || met > most) continue;
        const far = Math.hypot(mirror(i, w, from.x) - me.x, mirror(j, h, from.y) - me.y, mirror(k, d, from.z) - me.z);
        const roofs = j > 0 ? Math.ceil(j / 2) : Math.floor(-j / 2);
        const floors = Math.abs(j) - roofs;
        const a = ([0, 1, 2] as const).map((b) => (Math.sqrt((1 - s.walls[b]) ** (Math.abs(i) + Math.abs(k)) * (1 - s.roof[b]) ** roofs * (1 - s.floor[b]) ** floors) / far) * Math.exp(-HALL.air[b] * far * 0.5));
        if (a[1]! * far < 0.02) continue; // (the sky gives nothing back)
        out.push({ at: Math.round(((far - straight) / C) * rate), a: a as unknown as Pulse['a'] });
      }
    }
  }
  return out.sort((x, y) => x.at - y.at);
}

/** A repeatable noise, -1..1. */
function noise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  };
}

/** `each` of `from`..`to`, a slice at a time. */
function* sliced(from: number, to: number, each: (i: number) => void): Generator<void, void> {
  for (let a = from; a < to; a += HALL.slice) {
    for (let i = a, end = Math.min(to, a + HALL.slice); i < end; i++) each(i);
    yield;
  }
}

/** The size of `x`: the root of its energy. */
function* sizeOf(x: Float32Array): Generator<void, number> {
  let sum = 0;
  yield* sliced(0, x.length, (i) => (sum += x[i]! * x[i]!));
  return Math.max(1e-9, Math.sqrt(sum));
}

/** One ear of `s` at `rate`, a slice at a time: the generator yields between them and returns the whole. */
export function* drawEar(s: HallSpec, rate: number, ear: 0 | 1): Generator<void, Float32Array<ArrayBuffer>> {
  const len = Math.ceil(rate * lengthOf(s));
  const d = new Float32Array(len);
  const fall = fallOf(s);
  const volume = s.size[0] * s.size[1] * s.size[2];
  const q = s.quirks;
  const early = reflections(s, rate, ear);
  const first = early[0]?.at ?? 0;
  // the wash: what the images past the ones drawn amount to, the energy a room of this volume holds (Kuttruff), so that it lies under the first as it would
  const wash = Math.sqrt((4 * Math.PI * C) / volume / rate) * Math.sqrt(3); // (a noise of -1..1 has a third of a unit)
  const mixed = Math.max(0.02, Math.min(0.16, Math.sqrt(volume) / 1000)) * rate;
  const swell = ((q.bloom ?? 0) / 1000) * rate;
  const rnd = noise(0x9e3779b9 ^ Math.imul(ear + 1, 0x85ebca6b) ^ Math.round(volume));
  const [lo, hi] = HALL.bands.map((hz) => 1 - Math.exp((-2 * Math.PI * hz) / rate)) as [number, number];
  const die = fall.map((t) => Math.exp((-Math.LN10 * 3) / (t * rate))) as [number, number, number];
  const env: [number, number, number] = [wash, wash, wash];
  const pulses = new Map<number, [number, number, number]>();
  for (const p of early) {
    if (p.at >= len) continue;
    const had = pulses.get(p.at) ?? [0, 0, 0];
    pulses.set(p.at, [had[0] + p.a[0], had[1] + p.a[1], had[2] + p.a[2]]);
  }
  // the three bands of whatever is put in (two one-pole crossings each, so that they sum to what went in)
  let [l0, l1, m1, m2] = [0, 0, 0, 0];
  for (let from = 0; from < len; from += HALL.slice) {
    const to = Math.min(len, from + HALL.slice);
    for (let i = from; i < to; i++) {
      const p = pulses.get(i);
      const grown = i <= first ? 0 : 1 - Math.exp(-(i - first) / mixed);
      const up = swell > 0 ? (i < swell ? 0.12 + 0.88 * (i / swell) ** 2 : 1) : 1;
      const x = rnd() * grown * up;
      const a = env[0] * x + (p ? p[0] : 0);
      const b = env[1] * x + (p ? p[1] : 0);
      const c = env[2] * x + (p ? p[2] : 0);
      if (i >= swell) {
        env[0] *= die[0];
        env[1] *= die[1];
        env[2] *= die[2];
      }
      l0 += lo * (a - l0); // low, of the low's
      l1 += lo * (b - l1);
      m1 += hi * (b - m1); // middle, of the middle's: under the upper crossing, over the lower
      m2 += hi * (c - m2);
      d[i] = l0 + (m1 - l1) + (c - m2);
    }
    yield;
  }
  yield* lay(d, rate, q, ear, yield* sizeOf(d));
  const fadeFrom = Math.floor(len * 0.88);
  yield* sliced(fadeFrom, len, (i) => (d[i] = d[i]! * (0.5 + 0.5 * Math.cos((Math.PI * (i - fadeFrom)) / (len - fadeFrom)))));
  const k = 1 / (yield* sizeOf(d));
  yield* sliced(0, len, (i) => (d[i] = d[i]! * k));
  return d;
}

/** What this place alone does, laid over its box's answer: `whole` is that answer's own size, which each quirk's gain is against. */
function* lay(d: Float32Array, rate: number, q: Quirks, ear: 0 | 1, whole: number): Generator<void, void> {
  const rnd = noise(0x51ed270b ^ (ear * 0x2545f491));
  /** A return: a burst `wide` ms long, dulled to `hz`, of energy `gain`. */
  const burst = (ms: number, gain: number, hz: number, wide: number): void => {
    const from = Math.round((ms / 1000) * rate * (1 + 0.004 * ear));
    const n = Math.max(24, Math.round((wide / 1000) * rate * 2.2));
    const k = 1 - Math.exp((-2 * Math.PI * hz) / rate);
    const b = new Float32Array(n);
    let [y, z, sum] = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const t = i / n;
      y += k * (rnd() * Math.sin(Math.PI * t) ** 1.5 - y);
      z += k * (y - z);
      sum += (b[i] = z) * z;
    }
    const g = (gain * whole) / Math.sqrt(Math.max(1e-12, sum));
    for (let i = 0; i < n && from + i < d.length; i++) d[from + i] = d[from + i]! + b[i]! * g;
  };
  for (const t of q.taps ?? []) {
    burst(t.ms, t.gain, t.hz, t.wide ?? 5);
    yield;
  }
  if (q.flutter) {
    const { ms, gain, fall, hz } = q.flutter;
    for (let n = 1, a = gain; a > gain * 0.03 && n < 40; n++, a *= fall) burst(ms * n, a, Math.max(500, hz * 0.94 ** n), 2.4);
    yield;
  }
  if (q.chirp) {
    const { from, to, ms, gain } = q.chirp;
    const n = Math.ceil(ms / ((from + to) / 2));
    let t = 118; // (ms: the stairs stand off)
    for (let i = 0; i < n; i++) {
      burst(t, (gain / Math.sqrt(n)) * (1 - 0.5 * (i / n)), 6000, 0.35);
      t += from + (to - from) * (i / n);
    }
    yield;
  }
  if (q.ring) {
    const { hz, seconds, gain } = q.ring;
    const n = Math.min(d.length, Math.round(rate * seconds));
    for (const [j, f] of hz.entries()) {
      const [w, off] = [(2 * Math.PI * f * (1 + 0.0011 * ear)) / rate, j * 1.7 + ear * 0.9];
      const dies = Math.exp((-Math.LN10 * 3) / (n * (1 - 0.09 * j)));
      const a0 = (gain * whole) / Math.sqrt(hz.length) / Math.sqrt(n / (4 * Math.LN10 * 3)); // (a dying sine of this length has that energy)
      let a = a0 * 0.86 ** j;
      yield* sliced(0, n, (i) => {
        d[i] = d[i]! + a * Math.sin(w * i + off) * Math.min(1, i / (0.004 * rate));
        a *= dies;
      });
    }
  }
}

/** Both ears of `s` in a buffer of `ctx`, a slice at a time. */
export function* drawHall(ctx: BaseAudioContext, s: HallSpec): Generator<void, AudioBuffer> {
  const ears: Float32Array<ArrayBuffer>[] = [];
  for (const ear of [0, 1] as const) ears.push(yield* drawEar(s, ctx.sampleRate, ear));
  const buf = ctx.createBuffer(2, ears[0]!.length, ctx.sampleRate);
  ears.forEach((x, ch) => buf.getChannelData(ch).set(x));
  return buf;
}

/** The whole of a generator at once (tests, tools). */
export function atOnce<T>(gen: Generator<void, T>): T {
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}
