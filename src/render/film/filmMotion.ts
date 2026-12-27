/**
 * How people move (2026-12-26, asked for: "avoid stiffness in characters", "robot-like movements"). Two things a pose blended into another has not. A hand, a head or a back goes to
 * where it is wanted by way of other places, setting off and coming to rest softly and never stopping between: a `track` is the way through them that jerks least, as people's own
 * hands go. And nobody who sits or stands keeps still, nor sways like a pendulum: what goes on in them meanwhile is recorded from people (moves.ts). Everything is a function of the time, so a film can be begun anywhere. No Three.js.
 */

/** A place on the way: the second it is reached, and its numbers. Two alike one after the other: it rests there between them. */
export type Key = readonly [at: number, ...values: number[]];
export type Track = (t: number) => number[];

/** From 0 to 1 as a hand goes there: at rest at both ends. */
export const reach = (x: number): number => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * k * (k * (6 * k - 15) + 10);
};
/** From 0 up to 1, half-way, and down to 0 again: a foot lifted and set down. */
export const over = (x: number): number => {
  const k = Math.min(1, Math.max(0, x));
  return 64 * (k * (1 - k)) ** 3;
};
/** How far of the way from second `a` to second `b` it is, eased so. */
export const during = (t: number, a: number, b: number): number => (b <= a ? (t >= a ? 1 : 0) : reach((t - a) / (b - a)));

/** Solves m x = v, for a few unknowns. */
function solved(m: number[][], v: number[]): number[] {
  const n = v.length;
  const a = m.map((row, i) => [...row, v[i]]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[best][i])) best = j;
    [a[i], a[best]] = [a[best], a[i]];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const f = a[j][i] / a[i][i];
      if (f) for (let k = i; k <= n; k++) a[j][k] -= f * a[i][k];
    }
  }
  return a.map((row, i) => row[n] / row[i]);
}

/** The speed and the change of speed at each place between two rests, so that neither its jerk nor what that does leaps anywhere: the least jerk there is on that way. */
function speeds(times: readonly number[], values: readonly number[]): { v: number[]; a: number[] } {
  const n = times.length;
  const inner = n - 2;
  if (inner <= 0) return { v: new Array<number>(n).fill(0), a: new Array<number>(n).fill(0) };
  const m = Array.from({ length: 2 * inner }, () => new Array<number>(2 * inner).fill(0));
  const r = new Array<number>(2 * inner).fill(0);
  const put = (row: number, i: number, what: 0 | 1, x: number): void => {
    if (i > 0 && i < n - 1) m[row][2 * (i - 1) + what] += x; // (at the ends both are nothing)
  };
  for (let i = 1; i < n - 1; i++) {
    const [h, g] = [times[i] - times[i - 1], times[i + 1] - times[i]];
    const [d, e] = [values[i] - values[i - 1], values[i + 1] - values[i]];
    const [jerk, snap] = [2 * (i - 1), 2 * (i - 1) + 1];
    // a quintic's third and fourth derivatives at its end (of the way to it) and at its beginning (of the way from it), equal
    put(jerk, i - 1, 0, -24 / h ** 2);
    put(jerk, i - 1, 1, -3 / h);
    put(jerk, i, 0, -36 / h ** 2 + 36 / g ** 2);
    put(jerk, i, 1, 9 / h + 9 / g);
    put(jerk, i + 1, 0, 24 / g ** 2);
    put(jerk, i + 1, 1, -3 / g);
    r[jerk] = -60 * d / h ** 3 + 60 * e / g ** 3;
    put(snap, i - 1, 0, -168 / h ** 3);
    put(snap, i - 1, 1, -24 / h ** 2);
    put(snap, i, 0, -192 / h ** 3 - 192 / g ** 3);
    put(snap, i, 1, 36 / h ** 2 - 36 / g ** 2);
    put(snap, i + 1, 0, -168 / g ** 3);
    put(snap, i + 1, 1, 24 / g ** 2);
    r[snap] = -360 * d / h ** 4 - 360 * e / g ** 4;
  }
  const x = solved(m, r);
  const [v, a] = [[0], [0]];
  for (let i = 0; i < inner; i++) {
    v.push(x[2 * i]);
    a.push(x[2 * i + 1]);
  }
  return { v: [...v, 0], a: [...a, 0] };
}

/** The way through `keys`: at rest at the first and the last, and between two alike. */
export function track(keys: readonly Key[]): Track {
  const width = keys[0].length - 1;
  const alike = (a: Key, b: Key): boolean => a.every((x, i) => i === 0 || x === b[i]);
  const rests = keys.map((k, i) => i === 0 || i === keys.length - 1 || alike(k, keys[i - 1]) || alike(k, keys[i + 1]));
  const v = keys.map(() => new Array<number>(width).fill(0));
  const a = keys.map(() => new Array<number>(width).fill(0));
  for (let from = 0; from < keys.length - 1; ) {
    let to = from + 1;
    while (!rests[to]) to++;
    for (let c = 0; c < width; c++) {
      const s = speeds(keys.slice(from, to + 1).map((k) => k[0]), keys.slice(from, to + 1).map((k) => k[c + 1]));
      for (let i = from; i <= to; i++) [v[i][c], a[i][c]] = [s.v[i - from], s.a[i - from]];
    }
    from = to;
  }
  return (t) => {
    if (t <= keys[0][0]) return keys[0].slice(1);
    const last = keys[keys.length - 1];
    if (t >= last[0]) return last.slice(1);
    let i = 0;
    while (keys[i + 1][0] < t) i++;
    const h = keys[i + 1][0] - keys[i][0];
    const u = (t - keys[i][0]) / h;
    return Array.from({ length: width }, (_, c) => {
      const [p, q] = [keys[i][c + 1], keys[i + 1][c + 1]];
      const [v0, v1, a0, a1] = [v[i][c] * h, v[i + 1][c] * h, a[i][c] * h * h, a[i + 1][c] * h * h];
      const d = q - p;
      const c3 = 10 * d - 6 * v0 - 4 * v1 - 1.5 * a0 + 0.5 * a1;
      const c4 = -15 * d + 8 * v0 + 7 * v1 + 1.5 * a0 - a1;
      const c5 = 6 * d - 3 * v0 - 3 * v1 - 0.5 * a0 + 0.5 * a1;
      return p + u * (v0 + u * (a0 / 2 + u * (c3 + u * (c4 + u * c5))));
    });
  };
}

const GRAVITY = 9.81;
/**
 * What hangs `long` metres under a point that goes along `way` (metres), from second `from` to second `to`: how far it swings behind it, radians about x and about z. `free`: how much of it
 * hangs, 0 where it stands on something. It is reckoned once, step after step, and read at any time.
 */
export function hung(way: Track, long: number, from: number, to: number, free: (t: number) => number = () => 1, damped = 0.16): (t: number) => [x: number, z: number] {
  const step = 1 / 120;
  const n = Math.ceil((to - from) / step) + 1;
  const [xs, zs] = [new Float32Array(n), new Float32Array(n)];
  const w = Math.sqrt(GRAVITY / long);
  let [x, z, vx, vz] = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const t = from + i * step;
    const [a, b, c] = [way(t - step), way(t), way(t + step)];
    const pull = (k: number): number => (a[k] - 2 * b[k] + c[k]) / (step * step * long);
    const loose = Math.min(1, Math.max(0, free(t)));
    vx += (-w * w * x - 2 * damped * w * vx + pull(2)) * step;
    vz += (-w * w * z - 2 * damped * w * vz - pull(0)) * step;
    x = (x + vx * step) * (loose > 0 ? 1 : 0);
    z = (z + vz * step) * (loose > 0 ? 1 : 0);
    if (!loose) [vx, vz] = [0, 0];
    [xs[i], zs[i]] = [x * loose, z * loose];
  }
  const read = (list: Float32Array, at: number): number => {
    const i = Math.min(n - 1, Math.max(0, Math.floor(at)));
    return list[i] + ((list[Math.min(n - 1, i + 1)] ?? 0) - list[i]) * Math.min(1, Math.max(0, at - i));
  };
  return (t) => [read(xs, (t - from) / step), read(zs, (t - from) / step)];
}
