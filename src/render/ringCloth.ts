/**
 * Cloth all round a person's legs, from the belt to the hem (2026-12-29): rings of points, the first sewn to the body. The rest are drawn toward where the cut has
 * them, and late, for they have weight; keep their lengths; may fold and not stretch; are kept out by the legs and by the ground, on which what is too long lies outward. Solved by
 * positions in small steps, as the investigator's coat is (coatCloth.ts, whose way of putting a point out of a leg this is: always to the side it hangs on, so that no fold
 * is caught between the legs). Pure: no Three.js; places are in the world, in metres.
 */

export const RING = {
  hz: 120, // steps a second
  passes: 3,
  heap: 0.45, // the least of its length: what stands on the ground sinks into folds, and does not stand like a fence
  fold: 0.5, // the least of its width a panel may be pressed to
  through: 1.25, // radii of a leg: what is farther behind it than this is not brought to its front
  rub: 0.35, // the share of its slide along the ground a point loses in a step
  fastest: 6, // m/s about the body
  air: 0.9, // m/s² a breeze of one gives the hem
} as const;

/** Numbers a bone takes in `RingFrame.legs`: an end and its radius, twice, then which way its own left and its front face. */
export const LIMB = 14;

export interface RingCloth {
  columns: number;
  rows: number;
  open: number; // the ring from which the front is open (rows: it is not)
  parts: number;
  drawn: readonly number[];
  settles: readonly number[];
  p: Float32Array;
  v: Float32Array;
  down: Float32Array; // from each point to the one below it
  across: Float32Array; // and to the one beside it, toward its right
  home: Float32Array; // which way each column faces, level, by the body's left and front
  pin: Float32Array; // where the cut had it last frame
  limbs: Float32Array; // and where the legs were
}

export interface RingFrame {
  cut: Float32Array; // where the cut has each point now, the first ring sewn there
  limbs: Float32Array;
  floor: (x: number, z: number) => number;
  wind: readonly [x: number, z: number];
  time: number;
}

export function createRing(rest: Float32Array, columns: number, rows: number, how: { open?: number; parts?: number; drawn: readonly number[]; settles: readonly number[] }, limbs: number): RingCloth {
  const points = columns * rows;
  const [down, across, home] = [new Float32Array(points), new Float32Array(points), new Float32Array(2 * columns)];
  const far = (i: number, j: number): number => Math.hypot(rest[3 * i] - rest[3 * j], rest[3 * i + 1] - rest[3 * j + 1], rest[3 * i + 2] - rest[3 * j + 2]);
  for (let c = 0; c < columns; c++) {
    const next = (c + 1) % columns;
    for (let k = 0; k < rows; k++) {
      const i = c * rows + k;
      if (k + 1 < rows) down[i] = far(i, i + 1);
      across[i] = far(i, next * rows + k);
    }
    const a = ((c + 0.5) / columns) * 2 * Math.PI;
    home[2 * c] = Math.sin(a);
    home[2 * c + 1] = Math.cos(a);
  }
  return {
    columns, rows, open: how.open ?? rows, parts: how.parts ?? 0, drawn: how.drawn, settles: how.settles,
    p: rest.slice(), v: new Float32Array(3 * points), down, across, home, pin: rest.slice(), limbs: new Float32Array(limbs * LIMB),
  };
}

const put = new Float32Array(3);

/** How far a point that faces (hx, hz) must go, the way it faces, to have every limb behind it: into `put`. Whether it must. */
function outOf(limbs: Float32Array, x: number, y: number, z: number, hx: number, hz: number): boolean {
  let any = false;
  put[0] = put[1] = put[2] = 0;
  for (let l = 0; l < limbs.length; l += LIMB) {
    const bx = limbs[l + 4] - limbs[l], by = limbs[l + 5] - limbs[l + 1], bz = limbs[l + 6] - limbs[l + 2];
    const px = x + put[0] - limbs[l], py = y + put[1] - limbs[l + 1], pz = z + put[2] - limbs[l + 2];
    const t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9)));
    const r = limbs[l + 3] + (limbs[l + 7] - limbs[l + 3]) * t;
    const nx = hx * limbs[l + 8] + hz * limbs[l + 11], ny = hx * limbs[l + 9] + hz * limbs[l + 12], nz = hx * limbs[l + 10] + hz * limbs[l + 13];
    const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
    const along = dx * nx + dy * ny + dz * nz;
    if (along >= r) continue;
    const beside = r * r - (dx * dx + dy * dy + dz * dz - along * along);
    if (beside <= 0) continue;
    const k = Math.sqrt(beside) - along;
    if (k <= 0) continue;
    if (k > RING.through * r) { // it hangs on the far side of a knee that is drawn up: there it stays, and is only kept out
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6;
      put[0] += (dx / d) * (r - d);
      put[1] += (dy / d) * (r - d);
      put[2] += (dz / d) * (r - d);
      any = true;
      continue;
    }
    put[0] += nx * k;
    put[1] += ny * k;
    put[2] += nz * k;
    any = true;
  }
  return any;
}

/** Moves i and j to be no more than `most` apart and no less than `least`; `wi` 0: i is sewn. */
function hold(p: Float32Array, i: number, j: number, wi: number, most: number, least: number, stiff: number): void {
  const a = 3 * i, b = 3 * j;
  const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
  const d = Math.sqrt(x * x + y * y + z * z);
  if (d < 1e-9) return;
  const want = d > most ? most : d < least ? least : d;
  if (want === d) return;
  const k = (stiff * (d - want)) / (d * (wi + 1));
  p[a] += x * k * wi;
  p[a + 1] += y * k * wi;
  p[a + 2] += z * k * wi;
  p[b] -= x * k;
  p[b + 1] -= y * k;
  p[b + 2] -= z * k;
}

function constrain(c: RingCloth, limbs: Float32Array, floor: RingFrame['floor'], before: Float32Array): void {
  const { p, columns, rows, down, across, home } = c;
  const kept = (a: number, share: number): void => {
    for (let n = 0; n < 3; n++) {
      p[a + n] += put[n] * share;
      before[a + n] += put[n] * share * 0.93; // (carried by the leg, not thrown)
    }
  };
  for (let col = 0; col < columns; col++) {
    const next = (col + 1) % columns;
    const [hx, hz] = [home[2 * col], home[2 * col + 1]];
    for (let k = 0; k < rows; k++) {
      const i = col * rows + k;
      if (k + 1 < rows) hold(p, i, i + 1, k ? 1 : 0, down[i], down[i] * RING.heap, 1);
      if (k) {
        const j = next * rows + k;
        const slit = next === 0 && k >= c.open;
        hold(p, i, j, 1, across[i] * 1.02 + (slit ? (c.parts * (k - c.open + 1)) / (rows - c.open) : 0), across[i] * (slit ? 0.25 : RING.fold), 0.7);
      }
    }
    for (let k = 1; k < rows; k++) {
      const a = 3 * (col * rows + k);
      if (outOf(limbs, p[a], p[a + 1], p[a + 2], hx, hz)) kept(a, 1);
      if (k + 1 < rows) { // and the cloth half-way to the next one down
        const b = a + 3;
        if (outOf(limbs, (p[a] + p[b]) / 2, (p[a + 1] + p[b + 1]) / 2, (p[a + 2] + p[b + 2]) / 2, hx, hz)) {
          kept(a, 0.8);
          kept(b, 0.8);
        }
      }
      const e = 3 * (next * rows + k); // and to the one beside it: a knee does not come out between two folds, nor at an open front
      if (outOf(limbs, (p[a] + p[e]) / 2, (p[a + 1] + p[e + 1]) / 2, (p[a + 2] + p[e + 2]) / 2, (hx + home[2 * next]) / 2, (hz + home[2 * next + 1]) / 2)) {
        kept(a, 0.8);
        kept(e, 0.8);
      }
      const ground = floor(p[a], p[a + 2]) + 0.01;
      if (p[a + 1] < ground) {
        p[a + 1] = ground;
        p[a] += (before[a] - p[a]) * RING.rub;
        p[a + 2] += (before[a + 2] - p[a + 2]) * RING.rub;
      }
    }
  }
}

let [before, target, limbs] = [new Float32Array(0), new Float32Array(0), new Float32Array(0)];

/** One frame of `dt` seconds. `calm`: how many times sooner it comes to rest. */
export function stepRing(c: RingCloth, f: RingFrame, dt: number, calm = 1): void {
  const { p, v, pin, rows } = c;
  if (before.length !== p.length) [before, target] = [new Float32Array(p.length), new Float32Array(p.length)];
  if (limbs.length !== f.limbs.length) limbs = new Float32Array(f.limbs.length);
  const steps = Math.max(1, Math.ceil(dt * RING.hz - 1e-6));
  const h = dt / steps;
  for (let n = 1; n <= steps; n++) {
    const u = n / steps;
    for (let i = 0; i < target.length; i++) target[i] = pin[i] + (f.cut[i] - pin[i]) * u;
    for (let i = 0; i < limbs.length; i++) limbs[i] = c.limbs[i] + (f.limbs[i] - c.limbs[i]) * u;
    before.set(p);
    for (let i = 0; i < p.length / 3; i++) {
      const k = i % rows, a = 3 * i;
      if (!k) {
        p[a] = target[a];
        p[a + 1] = target[a + 1];
        p[a + 2] = target[a + 2];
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
        now[x] = v[a + x] + h * (g * (target[a + x] - p[a + x]) + s * (own - v[a + x]) + wind) - own;
        speed += now[x] * now[x];
      }
      const over = Math.max(1, Math.sqrt(speed) / RING.fastest);
      for (let x = 0; x < 3; x++) p[a + x] += h * (now[x] / over + (f.cut[a + x] - pin[a + x]) / dt);
    }
    for (let pass = 0; pass < RING.passes; pass++) constrain(c, limbs, f.floor, before);
    for (let i = 0; i < p.length; i++) v[i] = (p[i] - before[i]) / h;
  }
  pin.set(f.cut);
  c.limbs.set(f.limbs);
}

/** The cloth put where it comes to rest: after a jump, or for a picture of one moment. */
export function dropRing(c: RingCloth, f: RingFrame): void {
  c.p.set(f.cut);
  c.v.fill(0);
  c.pin.set(f.cut);
  c.limbs.set(f.limbs);
  for (let i = 0; i < 10; i++) stepRing(c, f, 0.1, 4);
  c.v.fill(0);
}
