/**
 * Cloth all round a person's legs, from the belt to the hem (2026-12-29): rings of points, the first sewn to the body. In two steps, for wool that weighs what a man's overcoat does
 * folds and falls, and does not fly. First `hung`: how the cloth would hang if it had all the time it wants, each column of points in the upright plane it faces, from the belt down:
 * straight, or lifted outward over whatever leg is in its way, and what is too long lies outward on the ground. That can neither fold through itself nor be caught between two legs.
 * Then `stepRing`: the points go there as things on springs do, late, the hem later than the belt; they are held to their length, and are kept out of the legs and the ground on the way.
 * Pure: no Three.js; places are in the world, in metres.
 */

export const RING = {
  hz: 120, // steps a second
  stretch: 1.06, // the most of its length a column is drawn out to
  push: 0.03, // metres a leg moves the cloth in a step, at the most: it is carried, not thrown
  rub: 0.35, // the share of its slide along the ground a point loses in a step
  fastest: 6, // m/s about the body
  air: 0.9, // m/s² a breeze of one gives the hem
  heaps: 0.55, // how much of what is too long lies outward on the ground; the rest is heaped where it is
  highest: 2.5, // radians from hanging: the steepest the cloth goes up to come over a knee
  even: 0.3, // how much of its neighbours' way out a column takes on: wool does not drop from a knee like a line
} as const;

/** Numbers a bone of a leg takes in `RingFrame.limbs`: an end and its radius, twice. */
export const LIMB = 8;

export interface RingCloth {
  columns: number;
  rows: number;
  open: number; // the ring from which the front is open (rows: it is not)
  drawn: readonly number[];
  settles: readonly number[];
  p: Float32Array;
  v: Float32Array;
  down: Float32Array; // from each point to the one below it
  home: Float32Array; // which way each column faces, level, by the body's left and front
  pin: Float32Array; // where it hung last frame
}

export interface RingFrame {
  cut: Float32Array; // where each point hangs now, the first ring where it is sewn
  limbs: Float32Array;
  floor: (x: number, z: number) => number;
  wind: readonly [x: number, z: number];
  time: number;
}

export function createRing(rest: Float32Array, columns: number, rows: number, how: { open?: number; drawn: readonly number[]; settles: readonly number[] }): RingCloth {
  const points = columns * rows;
  const [down, home] = [new Float32Array(points), new Float32Array(2 * columns)];
  for (let c = 0; c < columns; c++) {
    for (let k = 0; k + 1 < rows; k++) {
      const i = c * rows + k;
      down[i] = Math.hypot(rest[3 * i] - rest[3 * i + 3], rest[3 * i + 1] - rest[3 * i + 4], rest[3 * i + 2] - rest[3 * i + 5]);
    }
    const a = ((c + 0.5) / columns) * 2 * Math.PI;
    home[2 * c] = Math.sin(a);
    home[2 * c + 1] = Math.cos(a);
  }
  return { columns, rows, open: how.open ?? rows, drawn: how.drawn, settles: how.settles, p: rest.slice(), v: new Float32Array(3 * points), down, home, pin: rest.slice() };
}

/** How deep a place is in the legs, metres (0 or less: it is not), and into `away` which way is out of the deepest. */
const away = [0, 0, 0];
function within(limbs: Float32Array, x: number, y: number, z: number): number {
  let most = -Infinity;
  for (let l = 0; l < limbs.length; l += LIMB) {
    const [bx, by, bz] = [limbs[l + 4] - limbs[l], limbs[l + 5] - limbs[l + 1], limbs[l + 6] - limbs[l + 2]];
    const [px, py, pz] = [x - limbs[l], y - limbs[l + 1], z - limbs[l + 2]];
    const t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9)));
    const [dx, dy, dz] = [px - bx * t, py - by * t, pz - bz * t];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const deep = limbs[l + 3] + (limbs[l + 7] - limbs[l + 3]) * t - d;
    if (deep <= most) continue;
    most = deep;
    away[0] = dx / (d + 1e-6);
    away[1] = dy / (d + 1e-6);
    away[2] = dz / (d + 1e-6);
  }
  return most;
}

/**
 * Lays one column where it hangs, into `at` from point `first` on: `way` is how each length of it lies as it was cut (3 numbers each, from a point to the one below), (hx, hz) the
 * way it faces. Each length is turned up and outward until it is clear of the legs, and no farther.
 */
export function hangColumn(at: Float32Array, first: number, way: Float32Array, hx: number, hz: number, limbs: Float32Array, floor: RingFrame['floor']): void {
  for (let k = 0; k < way.length / 3; k++) {
    const a = 3 * (first + k);
    const [wx, wy, wz] = [way[3 * k], way[3 * k + 1], way[3 * k + 2]];
    const long = Math.sqrt(wx * wx + wy * wy + wz * wz);
    const out = wx * hx + wz * hz;
    const [sx, sz] = [wx - out * hx, wz - out * hz]; // what of it goes along the ring
    const reach = Math.sqrt(out * out + wy * wy);
    const from = Math.atan2(out, -wy);
    const clear = (turn: number): boolean => {
      const [o, u] = [Math.sin(turn) * reach, -Math.cos(turn) * reach];
      for (const s of [0.5, 1]) if (within(limbs, at[a] + s * (o * hx + sx), at[a + 1] + s * u, at[a + 2] + s * (o * hz + sz)) > 0) return false;
      return true;
    };
    let turn = from;
    if (!clear(turn)) {
      let [no, yes] = [from, from];
      while (yes < RING.highest && !clear(yes)) [no, yes] = [yes, yes + 0.16];
      if (yes >= RING.highest) yes = Math.max(from, Math.PI / 2); // (it is all leg there: it lies as a lap does)
      else for (let i = 0; i < 5; i++) if (clear((no + yes) / 2)) yes = (no + yes) / 2; else no = (no + yes) / 2;
      turn = yes;
    }
    let [x, y, z] = [at[a] + Math.sin(turn) * reach * hx + sx, at[a + 1] - Math.cos(turn) * reach, at[a + 2] + Math.sin(turn) * reach * hz + sz];
    const ground = floor(x, z) + 0.01;
    if (y < ground) {
      const fall = Math.max(-long, Math.min(long, ground - at[a + 1]));
      const lies = RING.heaps * Math.sqrt(long * long - fall * fall);
      [x, y, z] = [at[a] + lies * hx, at[a + 1] + fall, at[a + 2] + lies * hz];
    }
    at[a + 3] = x;
    at[a + 4] = y;
    at[a + 5] = z;
  }
}

let spare = new Float32Array(0);
/** Every column takes on something of where its neighbours are, but not over an open front: from the middle of the ring `(mx, mz)` outward and in height, so that the ring stays round. */
export function evenOut(at: Float32Array, columns: number, rows: number, open: number, mx: number, mz: number): void {
  if (spare.length !== at.length) spare = new Float32Array(at.length);
  spare.set(at);
  const far = (i: number): number => Math.hypot(spare[3 * i] - mx, spare[3 * i + 2] - mz);
  for (let c = 0; c < columns; c++)
    for (let k = 1; k < rows; k++) {
      const i = c * rows + k;
      const slit = k >= open;
      const beside = [slit && c === columns - 1 ? -1 : ((c + 1) % columns) * rows + k, slit && c === 0 ? -1 : ((c + columns - 1) % columns) * rows + k].filter((n) => n >= 0);
      const [r, y] = [far(i), spare[3 * i + 1]];
      const mean = beside.reduce((sum, n) => sum + far(n), 0) / beside.length;
      const high = beside.reduce((sum, n) => sum + spare[3 * n + 1], 0) / beside.length;
      const grown = mean > r ? 1 + (RING.even * (mean - r)) / Math.max(r, 0.05) : 1; // (outward alone: inward there may be a leg)
      at[3 * i] = mx + (at[3 * i] - mx) * grown;
      at[3 * i + 2] = mz + (at[3 * i + 2] - mz) * grown;
      at[3 * i + 1] += RING.even * Math.max(0, high - y);
    }
}

let before = new Float32Array(0);

/** One frame of `dt` seconds. `calm`: how many times sooner it comes to rest. */
export function stepRing(c: RingCloth, f: RingFrame, dt: number, calm = 1): void {
  const { p, v, pin, rows, down } = c;
  if (before.length !== p.length) before = new Float32Array(p.length);
  const steps = Math.max(1, Math.ceil(dt * RING.hz - 1e-6));
  const h = dt / steps;
  for (let n = 1; n <= steps; n++) {
    const u = n / steps;
    before.set(p);
    for (let i = 0; i < p.length / 3; i++) {
      const k = i % rows, a = 3 * i;
      if (!k) {
        for (let x = 0; x < 3; x++) p[a + x] = pin[a + x] + (f.cut[a + x] - pin[a + x]) * u;
        continue;
      }
      const share = k / (rows - 1), column = (i - k) / rows;
      const stir = RING.air * share * (0.6 + 0.4 * Math.sin(1.9 * f.time + 1.1 * column - 0.9 * k)); // (a breeze goes round a coat and does not take all of it at once)
      const g = c.drawn[k] * Math.max(1, calm * 0.5), s = c.settles[k] * calm;
      let speed = 0;
      const now = [0, 0, 0];
      for (let x = 0; x < 3; x++) {
        const own = (f.cut[a + x] - pin[a + x]) / dt; // the speed of what it hangs on
        const wind = x === 1 ? 0 : f.wind[x >> 1] * stir;
        now[x] = v[a + x] + h * (g * (pin[a + x] + (f.cut[a + x] - pin[a + x]) * u - p[a + x]) + s * (own * 0.6 - v[a + x]) + wind);
        speed += (now[x] - own) ** 2;
      }
      const over = Math.max(1, Math.sqrt(speed) / RING.fastest);
      for (let x = 0; x < 3; x++) p[a + x] += (h * now[x]) / over;
      // its length, from the one above it: as slack as it likes, and never drawn out
      const [dx, dy, dz] = [p[a] - p[a - 3], p[a + 1] - p[a - 2], p[a + 2] - p[a - 1]];
      const long = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const most = down[i - 1] * RING.stretch;
      if (long > most) {
        const back = most / long - 1;
        p[a] += dx * back;
        p[a + 1] += dy * back;
        p[a + 2] += dz * back;
      }
      const deep = within(f.limbs, p[a], p[a + 1], p[a + 2]);
      if (deep > 0) {
        const [ox, oy, oz] = away;
        const sat = within(f.limbs, f.cut[a], f.cut[a + 1], f.cut[a + 2]) > 0.02; // (what somebody sits on belongs under the leg: put out of it, it would come up through the lap)
        const out = sat ? 0 : Math.min(deep, RING.push);
        p[a] += ox * out;
        p[a + 1] += oy * out;
        p[a + 2] += oz * out;
      }
      const ground = f.floor(p[a], p[a + 2]) + 0.01;
      if (p[a + 1] < ground) {
        p[a + 1] = ground;
        p[a] += (before[a] - p[a]) * RING.rub;
        p[a + 2] += (before[a + 2] - p[a + 2]) * RING.rub;
      }
      for (let x = 0; x < 3; x++) v[a + x] = (p[a + x] - before[a + x]) / h;
    }
  }
  pin.set(f.cut);
}

/** The cloth put where it comes to rest: after a jump, or for a picture of one moment. */
export function dropRing(c: RingCloth, f: RingFrame): void {
  c.p.set(f.cut);
  c.v.fill(0);
  c.pin.set(f.cut);
}
