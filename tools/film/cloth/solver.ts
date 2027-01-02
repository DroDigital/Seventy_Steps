/**
 * How cloth falls (2026-12-27; tools/film_lay.mjs lays the films' with it, ahead of time): points of so much weight, threads between them that hardly stretch, a cloth's own dislike of
 * being bent, and whatever it meets, which it slides along and rubs on. Extended position-based dynamics (Macklin, Müller and Chentanez, 2016) in many small steps with few passes over
 * the threads in each ("Small Steps in Physics Simulation", Macklin and others, 2019), so its numbers are a real cloth's: kilograms, newtons, metres. A step goes over all the threads
 * once there and once back: one way alone, it gives a hanging sleeve speed out of nothing, and crumples it.
 */

/** What a cloth is made of. */
export interface Stuff {
  /** Kilograms to a square metre. */
  weight: number;
  /** How far a thread between two points gives, metres to a newton; and one that runs aslant. */
  gives: number;
  slants: number;
  /** How hard it is to bend, newton metres. */
  stiff: number;
  /** Half of how thick it is. */
  thick: number;
  /** What it rubs on what it lies on: a share of what presses it there. */
  rubs: number;
  /** The share of its speed the air takes in a second. */
  air: number;
}

export const STUFFS = {
  coat: { weight: 0.52, gives: 1.2e-3, slants: 0.02, stiff: 75e-6, thick: 0.003, rubs: 0.42, air: 1.6 }, // a wool overcoat
  tweed: { weight: 0.36, gives: 1.4e-3, slants: 0.026, stiff: 38e-6, thick: 0.0024, rubs: 0.42, air: 1.8 },
  blanket: { weight: 0.56, gives: 1.2e-3, slants: 0.022, stiff: 1.1e-4, thick: 0.005, rubs: 0.42, air: 1.8 }, // wool, and the sheet in it
  sheer: { weight: 0.055, gives: 2e-3, slants: 0.06, stiff: 1.4e-6, thick: 0.002, rubs: 0.15, air: 0.3 }, // muslin (what the air does to it is in sheer.js)
  linen: { weight: 0.19, gives: 1.4e-3, slants: 0.03, stiff: 11e-6, thick: 0.0015, rubs: 0.32, air: 2.4 },
} as const satisfies Record<string, Stuff>;

/** Something cloth meets: moves a point out of itself and rubs on it. `p`: where the points are now; `q`: where they were a step ago. */
export interface Meets {
  /** `k`: how far the frame it is asked in has gone; asked once before each step, in order. */
  step?(k: number): void;
  push(p: Float64Array, q: Float64Array, i: number): void;
  /** The points it can meet within the frame; all of them, if it does not say. */
  readonly only?: ArrayLike<number>;
}

export interface Cloth {
  readonly count: number;
  /** Where its points are, where they were a step ago, and how fast they go: three numbers each. */
  readonly p: Float64Array;
  readonly q: Float64Array;
  readonly v: Float64Array;
  /** One over the weight of each: nothing for one that is held fast. */
  readonly light: Float64Array;
  /** Threads: which two, how long, how far they give; and how long they are at first, before the cloth is what it was cut to (`cut`). */
  thread(a: number, b: number, long: number, gives: number, first?: number): void;
  /** How far the cloth has gone from how it lay at first to how it was cut, 0 to 1; and how long each thread was cut, in the order they were told: they may be let out (`cut` then says so). */
  cut(k: number): void;
  readonly wanted: number[];
  /** A run of three points that would be straight: `hard`, newtons to a metre the middle one is off. */
  bend(a: number, b: number, c: number, hard: number): void;
  /** Holds a point to a place, that it goes to in a frame from where it was: `k` 1, fast; less, by that share of the way in a frame. */
  hold(i: number, x: number, y: number, z: number, k: number): void;
  /** Forgets where what is held was: the next `hold` finds it there. */
  anew(): void;
  /** Two points that are no neighbours come no nearer to each other than this. */
  apart: number;
  /** One frame of `seconds`, in `steps`. */
  frame(seconds: number, steps: number, meets: readonly Meets[], pull?: readonly [number, number, number]): void;
}

const CALM = 0.12; // of the difference to its neighbours' speed a point loses in a frame: a cloth rubs in itself, and does not ring
const FASTEST = 6; // metres a second

export function createCloth(count: number, air: number): Cloth {
  const [p, q, v] = [0, 0, 0].map(() => new Float64Array(count * 3));
  const light = new Float64Array(count);
  const threads: number[] = [];
  const [longs, wanted, firsts, soft]: number[][] = [[], [], [], []];
  const runs: number[] = [];
  const hards: number[] = [];
  const held = new Map<number, { from: [number, number, number]; to: [number, number, number]; k: number }>();
  let near: Set<number>[] | null = null;
  let pairs = new Int32Array(0);
  let ends: Int32Array | null = null;
  let thirds: Int32Array;
  let [drawn, sprung] = [new Float64Array(0), new Float64Array(0)]; // what each thread and each run has already been given within a step

  /** Each point's neighbours, two threads away or less. */
  const neighbours = (): Set<number>[] => {
    const one = Array.from({ length: count }, () => new Set<number>());
    for (let t = 0; t < threads.length; t += 2) {
      one[threads[t]].add(threads[t + 1]);
      one[threads[t + 1]].add(threads[t]);
    }
    return one.map((s, i) => new Set([i, ...s, ...[...s].flatMap((j) => [...one[j]])]));
  };

  /** Which points are near enough to each other that they may meet within a frame. */
  const meetings = (within: number): Int32Array => {
    near ??= neighbours();
    const cells = new Map<number, number[]>();
    const key = (x: number, y: number, z: number): number => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
    const at = (x: number): number => Math.floor(x / within);
    for (let i = 0; i < count; i++) {
      const k = key(at(p[i * 3]), at(p[i * 3 + 1]), at(p[i * 3 + 2]));
      const its = cells.get(k);
      if (its) its.push(i);
      else cells.set(k, [i]);
    }
    const out: number[] = [];
    for (let i = 0; i < count; i++) {
      const [cx, cy, cz] = [at(p[i * 3]), at(p[i * 3 + 1]), at(p[i * 3 + 2])];
      for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (let z = cz - 1; z <= cz + 1; z++) {
        const its = cells.get(key(x, y, z));
        if (!its) continue;
        for (const j of its) {
          if (j <= i || near[i].has(j)) continue;
          const d = (p[i * 3] - p[j * 3]) ** 2 + (p[i * 3 + 1] - p[j * 3 + 1]) ** 2 + (p[i * 3 + 2] - p[j * 3 + 2]) ** 2;
          if (d < within * within) out.push(i, j);
        }
      }
    }
    return Int32Array.from(out);
  };

  const pullThreads = (h: number, forth: boolean): void => {
    const its = ends!;
    const n = longs.length;
    for (let s = 0; s < n; s++) {
      const t = forth ? s : n - 1 - s;
      const [a, b] = [its[t * 2], its[t * 2 + 1]];
      const w = light[a] + light[b];
      if (w === 0) continue;
      const [i, j] = [a * 3, b * 3];
      const [x, y, z] = [p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]];
      const far = Math.sqrt(x * x + y * y + z * z);
      if (far < 1e-9) continue;
      const give = soft[t] / (h * h);
      const more = (far - longs[t] - give * drawn[t]) / (w + give);
      drawn[t] += more;
      const k = more / far;
      const [ka, kb] = [k * light[a], k * light[b]];
      p[i] += x * ka;
      p[i + 1] += y * ka;
      p[i + 2] += z * ka;
      p[j] -= x * kb;
      p[j + 1] -= y * kb;
      p[j + 2] -= z * kb;
    }
  };

  const straighten = (h: number, forth: boolean): void => {
    const n = hards.length;
    for (let s = 0; s < n; s++) {
      const r = forth ? s : n - 1 - s;
      const [a, b, c] = [thirds[r * 3], thirds[r * 3 + 1], thirds[r * 3 + 2]];
      const w = light[a] + 4 * light[b] + light[c];
      if (w === 0) continue;
      const give = 1 / (hards[r] * h * h);
      const k = 1 / (w + give);
      const [i, m, o] = [a * 3, b * 3, c * 3];
      for (let e = 0; e < 3; e++) {
        const more = k * (p[i + e] + p[o + e] - 2 * p[m + e] - give * sprung[r * 3 + e]);
        sprung[r * 3 + e] += more;
        p[i + e] -= more * light[a];
        p[m + e] += 2 * more * light[b];
        p[o + e] -= more * light[c];
      }
    }
  };

  const part = (least: number): void => {
    for (let t = 0; t < pairs.length; t += 2) {
      const [a, b] = [pairs[t], pairs[t + 1]];
      const w = light[a] + light[b];
      if (w === 0) continue;
      const [i, j] = [a * 3, b * 3];
      const [x, y, z] = [p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]];
      const d = x * x + y * y + z * z;
      if (d >= least * least || d < 1e-12) continue;
      const far = Math.sqrt(d);
      const k = (least - far) / (far * w);
      const [ka, kb] = [k * light[a], k * light[b]];
      p[i] -= x * ka;
      p[i + 1] -= y * ka;
      p[i + 2] -= z * ka;
      p[j] += x * kb;
      p[j + 1] += y * kb;
      p[j + 2] += z * kb;
    }
  };

  /** A little of every point's speed goes over to those it is tied to. */
  const calm = (): void => {
    const its = ends!;
    const [sum, n] = [new Float64Array(count * 3), new Float64Array(count)];
    for (let t = 0; t < its.length; t += 2) {
      const [a, b] = [its[t], its[t + 1]];
      n[a]++;
      n[b]++;
      for (let e = 0; e < 3; e++) {
        sum[a * 3 + e] += v[b * 3 + e];
        sum[b * 3 + e] += v[a * 3 + e];
      }
    }
    for (let i = 0; i < count; i++) if (light[i] && n[i]) for (let e = 0; e < 3; e++) v[i * 3 + e] += (sum[i * 3 + e] / n[i] - v[i * 3 + e]) * CALM;
  };

  const cloth: Cloth = {
    count, p, q, v, light, wanted,
    apart: 0.0095,
    thread(a, b, long, gives, first = long) {
      threads.push(a, b);
      longs.push(long);
      wanted.push(long);
      firsts.push(first);
      soft.push(gives);
    },
    cut(k) {
      for (let t = 0; t < longs.length; t++) longs[t] = firsts[t] + (wanted[t] - firsts[t]) * k;
    },
    bend(a, b, c, hard) {
      runs.push(a, b, c);
      hards.push(hard);
    },
    hold(i, x, y, z, k) {
      const was = held.get(i);
      held.set(i, { from: was ? was.to : [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], to: [x, y, z], k });
      if (k >= 1) light[i] = 0;
    },
    anew() {
      held.clear();
    },
    frame(seconds, steps, meets, pull = [0, -9.81, 0]) {
      if (!ends) {
        ends = Int32Array.from(threads);
        thirds = Int32Array.from(runs);
        [drawn, sprung] = [new Float64Array(longs.length), new Float64Array(runs.length)];
      }
      const h = seconds / steps;
      pairs = meetings(cloth.apart * 2.2);
      const slow = Math.exp(-air * h);
      for (let s = 1; s <= steps; s++) {
        for (const m of meets) m.step?.(s / steps);
        for (let i = 0; i < count; i++) {
          const o = i * 3;
          for (let e = 0; e < 3; e++) {
            q[o + e] = p[o + e];
            if (!light[i]) continue;
            v[o + e] = (v[o + e] + pull[e] * h) * slow;
            p[o + e] += v[o + e] * h;
          }
        }
        for (const [i, { from, to, k }] of held) {
          const o = i * 3;
          const share = k >= 1 ? 1 : 1 - (1 - k) ** (1 / steps);
          for (let e = 0; e < 3; e++) p[o + e] += (from[e] + ((to[e] - from[e]) * s) / steps - p[o + e]) * share;
        }
        drawn.fill(0);
        sprung.fill(0);
        pullThreads(h, true);
        straighten(h, true);
        straighten(h, false);
        pullThreads(h, false);
        part(cloth.apart);
        for (const m of meets) {
          const n = m.only ? m.only.length : count;
          for (let k = 0; k < n; k++) {
            const i = m.only ? m.only[k] : k;
            if (light[i]) m.push(p, q, i);
          }
        }
        for (let i = 0; i < count; i++) {
          const o = i * 3;
          let fast = 0;
          for (let e = 0; e < 3; e++) {
            v[o + e] = (p[o + e] - q[o + e]) / h;
            fast += v[o + e] * v[o + e];
          }
          if (fast > FASTEST * FASTEST) for (let e = 0; e < 3; e++) v[o + e] *= FASTEST / Math.sqrt(fast);
        }
      }
      calm();
    },
  };
  return cloth;
}
