/**
 * The investigator's sleeves as cloth (2026-12-30): each a tube of wool in rings of eight points, sewn where it leaves the shoulder and hung on the arm in it. It lies on the top of the arm and
 * hangs under it, is left behind by a swing and comes on after it, is pushed into folds in the crook of a bent elbow, and its cuff rests on the wrist. The arm, the wrist and the heel of the hand
 * are solid to it: a point has a side of the arm it belongs on, the way it faces from the arm's middle, and is put out that way and no other, so a hand never comes through a sleeve however
 * quickly it goes. Solved about the arm as it is now, with what the arm's own going does to it felt as a weight: a blow swings the cloth, and can not leave it behind.
 * Pure: no Three.js; places are in the world, in metres. (Written flat, without small arrays, as coatCloth.ts is.)
 */

export const RINGS = 12; // down a sleeve, from the seam to the lip of the cuff
export const SECTORS = 8; // round it, the first ahead of the arm
export const SLEEVE_POINTS = RINGS * SECTORS;

export const SLEEVE = {
  hz: 240, // substeps a second
  passes: 2, // over the constraints, each substep
  gravity: 9.81,
  felt: [21, 0.045], // m/s² and s: what the arm's own quickening comes to in the cloth: a slow swing nearly all of it, a jerk never so much; and how long it takes to come through the wool
  air: 0.28, // 1/m: how hard the air it is carried through presses it back
  shape: [1500, 34], // 1/s² and 1/s: how firmly a ring keeps its own round, wool that it is, and how soon it stops shaking
  hang: [1400, 120, 0.9], // 1/s² at the seam and at the cuff: how far a whole ring may hang off the arm's middle; and the share it has of the friction that would let it settle without ever swinging past
  slide: [7000, 110], // 1/s² and 1/s: ...and slip along it: a sleeve is held at the shoulder and by the bend of the arm, and rides up a finger's breadth at most
  next: 700, // 1/s²: how far each ring goes with those beside it
  give: [1.05, 1.04], // the most of its length and of its girth it stretches to
  pressed: [0.6, 0.6], // and the least it is pressed to
  fold: 0.62, // how much of the length a bent elbow leaves over goes into folds
  proud: 0.004, // metres it lies off the arm
} as const;

/** The lengths of an arm that a sleeve lies on: the upper arm, the forearm, the heel of the hand by its two sides, the little finger's and the thumb's, and the root of the thumb; each an end and its thickness, twice. */
export const ARM_LENGTHS = 5;
export const LENGTH = 8;

export interface SleeveCloth {
  /** Where each node is and how fast it goes, from where the cut has it, in its own ring's axes: so it is carried with the arm. */
  off: Float32Array;
  speed: Float32Array;
  /** The lengths it was cut to: down to the next ring, and round to the next point. */
  down: Float32Array;
  round: Float32Array;
  /** Each ring's middle at the last frame, and how fast it went. */
  was: Float32Array;
  went: Float32Array;
  /** What each ring feels of the arm's quickening, m/s². */
  felt: Float32Array;
  known: number; // how much of those is known: nothing, the places, the speeds too
  /** Where they are, in the world. */
  now: Float32Array;
}

export interface SleeveFrame {
  /** Each ring's middle now, and its axes: ahead, aside and down the arm (rows of nine). */
  middle: Float32Array;
  axes: Float32Array;
  /** Each ring's half breadth as it was cut, and how large he is drawn (1: life size), by which its lengths go too. */
  radius: Float32Array;
  size: number;
  arm: Float32Array;
  /** The crease of the elbow: a point of it, the way square to it (down the arm), and the first ring below it. */
  crease: Float32Array;
  below: number;
}

const COS = Float32Array.from({ length: SECTORS }, (_, s) => Math.cos((s / SECTORS) * 2 * Math.PI));
const SIN = Float32Array.from({ length: SECTORS }, (_, s) => Math.sin((s / SECTORS) * 2 * Math.PI));
/** A flat side of the tube lies nearer the arm than the corners it is hung by. */
const FLAT = 1 / Math.cos(Math.PI / SECTORS);

export function createSleeve(along: ArrayLike<number>, radius: ArrayLike<number>): SleeveCloth {
  const down = new Float32Array(SLEEVE_POINTS), round = new Float32Array(SLEEVE_POINTS);
  for (let j = 0; j < RINGS; j++)
    for (let s = 0; s < SECTORS; s++) {
      if (j + 1 < RINGS) down[j * SECTORS + s] = Math.hypot(along[j + 1] - along[j], radius[j + 1] - radius[j]);
      round[j * SECTORS + s] = 2 * radius[j] * Math.sin(Math.PI / SECTORS);
    }
  const n = 3 * SLEEVE_POINTS;
  return { off: new Float32Array(n), speed: new Float32Array(n), down, round, was: new Float32Array(3 * RINGS), went: new Float32Array(3 * RINGS), felt: new Float32Array(3 * RINGS), known: 0, now: new Float32Array(n) };
}

const cut = new Float32Array(3 * SLEEVE_POINTS); // where the cut has each node
const out = new Float32Array(3 * SLEEVE_POINTS); // which way each faces
const p = new Float32Array(3 * SLEEVE_POINTS), v = new Float32Array(3 * SLEEVE_POINTS), before = new Float32Array(3 * SLEEVE_POINTS);
const drive = new Float32Array(3 * RINGS);
const lean = new Float32Array(3 * RINGS), drift = new Float32Array(3 * RINGS); // how far, and how fast, each ring as a whole is off its cut

/** Point `i` of ring `j` kept on its own side of a bent elbow's crease, the rings one upon another there. */
function crease(at: Float32Array, i: number, j: number, f: SleeveFrame, thick: number): void {
  const k = f.crease, side = j < f.below ? -1 : 1;
  const past = thick * (j < f.below ? f.below - j : j - f.below + 1) - side * ((at[i] - k[0]) * k[3] + (at[i + 1] - k[1]) * k[4] + (at[i + 2] - k[2]) * k[5]);
  if (past <= 0) return;
  at[i] += side * k[3] * past;
  at[i + 1] += side * k[4] * past;
  at[i + 2] += side * k[5] * past;
}

/** The cut now: rings about the arm, those on either side of a bent elbow kept to their own side of its crease, and what is left over of the length there laid in folds. */
function lay(c: SleeveCloth, f: SleeveFrame): void {
  const { middle, axes, radius } = f;
  for (let j = 0; j < RINGS; j++) {
    const m = 3 * j, a = 9 * j;
    for (let s = 0; s < SECTORS; s++) {
      const i = 3 * (j * SECTORS + s);
      for (let k = 0; k < 3; k++) {
        out[i + k] = COS[s] * axes[a + k] + SIN[s] * axes[a + 3 + k];
        cut[i + k] = middle[m + k] + out[i + k] * radius[j];
      }
      if (j) crease(cut, i, j, f, 0.003);
    }
  }
  for (let j = 2; j < RINGS - 1; j += 2) {
    for (let s = 0; s < SECTORS; s++) {
      const n = j * SECTORS + s, i = 3 * n, up = i - 3 * SECTORS, on = i + 3 * SECTORS;
      const long = (c.down[n - SECTORS] + c.down[n]) * f.size;
      const x = cut[on] - cut[up], y = cut[on + 1] - cut[up + 1], z = cut[on + 2] - cut[up + 2];
      const left = 1 - Math.sqrt(x * x + y * y + z * z) / long;
      if (left < 0.04) continue;
      const rise = SLEEVE.fold * 0.5 * long * Math.sqrt(Math.max(0, 1 - (1 - left + 0.04) ** 2)); // (as high as cloth of that length must stand to come so near itself)
      for (let k = 0; k < 3; k++) cut[i + k] += out[i + k] * rise;
      crease(cut, i, j, f, 0.003); // (what the crook has no room for goes flat)
    }
  }
}

/** From a ring's own axes into the world, and back. */
function carry(from: Float32Array, to: Float32Array, axes: Float32Array, home: boolean): void {
  for (let i = 0; i < SLEEVE_POINTS; i++) {
    const a = 9 * Math.floor(i / SECTORS), k = 3 * i;
    const x = from[k], y = from[k + 1], z = from[k + 2];
    if (home) {
      to[k] = x * axes[a] + y * axes[a + 1] + z * axes[a + 2];
      to[k + 1] = x * axes[a + 3] + y * axes[a + 4] + z * axes[a + 5];
      to[k + 2] = x * axes[a + 6] + y * axes[a + 7] + z * axes[a + 8];
    } else {
      to[k] = x * axes[a] + y * axes[a + 3] + z * axes[a + 6];
      to[k + 1] = x * axes[a + 1] + y * axes[a + 4] + z * axes[a + 7];
      to[k + 2] = x * axes[a + 2] + y * axes[a + 5] + z * axes[a + 8];
    }
  }
}

/** Moves i and j to be no more than `length` apart and no less than `least`; a sewn one (`fast`) stays. */
function hold(i: number, j: number, fast: boolean, length: number, least: number): void {
  const x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2];
  const d = Math.sqrt(x * x + y * y + z * z);
  const want = d > length ? length : d < least ? least : d;
  if (want === d || d < 1e-9) return;
  const k = (0.9 * (d - want)) / (d * (fast ? 1 : 2));
  if (!fast) {
    p[i] += x * k;
    p[i + 1] += y * k;
    p[i + 2] += z * k;
  }
  p[j] -= x * k;
  p[j + 1] -= y * k;
  p[j + 2] -= z * k;
}

/** Node `i` put out of the arm, the way it faces: out of the upper arm above the elbow, and of all the rest below it (in the crook of a bent one, what faces the other half would be put out through it). */
function clear(i: number, f: SleeveFrame): void {
  const { arm } = f, over = i < 3 * SECTORS * f.below;
  const hx = out[i], hy = out[i + 1], hz = out[i + 2];
  for (let l = over ? 0 : LENGTH; l < (over ? LENGTH : ARM_LENGTHS * LENGTH); l += LENGTH) {
    const bx = arm[l + 4] - arm[l], by = arm[l + 5] - arm[l + 1], bz = arm[l + 6] - arm[l + 2];
    const px = p[i] - arm[l], py = p[i + 1] - arm[l + 1], pz = p[i + 2] - arm[l + 2];
    let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const r = (arm[l + 3] + (arm[l + 7] - arm[l + 3]) * t + SLEEVE.proud) * FLAT;
    const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
    const along = dx * hx + dy * hy + dz * hz;
    const beside = r * r - (dx * dx + dy * dy + dz * dz - along * along);
    if (beside <= 0) continue;
    const k = Math.sqrt(beside) - along;
    if (k <= 0) continue;
    p[i] += hx * k;
    p[i + 1] += hy * k;
    p[i + 2] += hz * k;
  }
}

function solve(c: SleeveCloth, f: SleeveFrame, h: number): void {
  const { axes } = f;
  before.set(p);
  // each ring as a whole, how far it is off its cut
  for (let j = 0; j < RINGS; j++) {
    const m = 3 * j;
    let x = 0, y = 0, z = 0, a = 0, b = 0, d = 0;
    for (let s = 0; s < SECTORS; s++) {
      const i = 3 * (j * SECTORS + s);
      x += p[i] - cut[i];
      y += p[i + 1] - cut[i + 1];
      z += p[i + 2] - cut[i + 2];
      a += v[i];
      b += v[i + 1];
      d += v[i + 2];
    }
    lean[m] = x / SECTORS;
    lean[m + 1] = y / SECTORS;
    lean[m + 2] = z / SECTORS;
    drift[m] = a / SECTORS;
    drift[m + 1] = b / SECTORS;
    drift[m + 2] = d / SECTORS;
  }
  const [stiff, still] = SLEEVE.shape;
  for (let j = 1; j < RINGS; j++) {
    const m = 3 * j, up = m - 3, on = j + 1 < RINGS ? m + 3 : m - 3, a = 9 * j + 6;
    const hang = SLEEVE.hang[0] * (SLEEVE.hang[1] / SLEEVE.hang[0]) ** (j / (RINGS - 1));
    const s0 = Math.min(2 * SLEEVE.hang[2] * Math.sqrt(hang), 0.9 / h);
    const slip = (lean[m] * axes[a] + lean[m + 1] * axes[a + 1] + lean[m + 2] * axes[a + 2]) * (SLEEVE.slide[0] - hang) + (drift[m] * axes[a] + drift[m + 1] * axes[a + 1] + drift[m + 2] * axes[a + 2]) * (SLEEVE.slide[1] - s0);
    const gx = drive[m] - hang * lean[m] - slip * axes[a] - s0 * drift[m] + SLEEVE.next * (0.5 * (lean[up] + lean[on]) - lean[m]);
    const gy = drive[m + 1] - hang * lean[m + 1] - slip * axes[a + 1] - s0 * drift[m + 1] + SLEEVE.next * (0.5 * (lean[up + 1] + lean[on + 1]) - lean[m + 1]);
    const gz = drive[m + 2] - hang * lean[m + 2] - slip * axes[a + 2] - s0 * drift[m + 2] + SLEEVE.next * (0.5 * (lean[up + 2] + lean[on + 2]) - lean[m + 2]);
    for (let s = 0; s < SECTORS; s++) {
      const i = 3 * (j * SECTORS + s);
      p[i] += h * (v[i] + h * (gx - stiff * (p[i] - cut[i] - lean[m]) - still * (v[i] - drift[m])));
      p[i + 1] += h * (v[i + 1] + h * (gy - stiff * (p[i + 1] - cut[i + 1] - lean[m + 1]) - still * (v[i + 1] - drift[m + 1])));
      p[i + 2] += h * (v[i + 2] + h * (gz - stiff * (p[i + 2] - cut[i + 2] - lean[m + 2]) - still * (v[i + 2] - drift[m + 2])));
    }
  }
  for (let pass = 0; pass < SLEEVE.passes; pass++) {
    for (let j = 0; j < RINGS; j++)
      for (let s = 0; s < SECTORS; s++) {
        const n = j * SECTORS + s;
        const [down, round] = [c.down[n] * f.size, c.round[n] * f.size];
        if (j + 1 < RINGS) hold(3 * n, 3 * (n + SECTORS), !j, down * SLEEVE.give[0], down * SLEEVE.pressed[0]);
        if (j) hold(3 * n, 3 * (j * SECTORS + ((s + 1) % SECTORS)), false, round * SLEEVE.give[1], round * SLEEVE.pressed[1]);
      }
    for (let j = 1; j < RINGS; j++) {
      for (let s = 0; s < SECTORS; s++) {
        const i = 3 * (j * SECTORS + s);
        crease(p, i, j, f, 0.002);
        clear(i, f);
      }
    }
  }
  for (let i = 0; i < v.length; i++) v[i] = (p[i] - before[i]) / h;
}

/** Nothing of it known: it is where the cut has it. */
function dropSleeve(c: SleeveCloth): void {
  c.off.fill(0);
  c.speed.fill(0);
  c.known = 0;
}

/** Where it is, the arm being as it is now, no time having gone by. */
export function placeSleeve(c: SleeveCloth, f: SleeveFrame): void {
  lay(c, f);
  carry(c.off, p, f.axes, false);
  for (let i = 0; i < p.length; i++) p[i] += cut[i];
  for (let i = 3 * SECTORS; i < p.length; i += 3) clear(i, f);
  c.now.set(p);
}

/** One frame of `dt` seconds. */
export function stepSleeve(c: SleeveCloth, f: SleeveFrame, dt: number): void {
  const { middle, axes } = f;
  lay(c, f);
  carry(c.off, p, axes, false);
  carry(c.speed, v, axes, false);
  for (let i = 0; i < p.length; i++) p[i] += cut[i];
  const { felt } = c, most = SLEEVE.felt[0], comes = 1 - Math.exp(-dt / SLEEVE.felt[1]);
  if (!c.known) felt.fill(0);
  for (let m = 0; m < 3 * RINGS; m += 3) {
    const x = c.known ? (middle[m] - c.was[m]) / dt : 0, y = c.known ? (middle[m + 1] - c.was[m + 1]) / dt : 0, z = c.known ? (middle[m + 2] - c.was[m + 2]) / dt : 0;
    let ax = c.known > 1 ? (c.went[m] - x) / dt : 0, ay = c.known > 1 ? (c.went[m + 1] - y) / dt : 0, az = c.known > 1 ? (c.went[m + 2] - z) / dt : 0;
    const wind = SLEEVE.air * Math.sqrt(x * x + y * y + z * z);
    ax -= wind * x;
    ay -= wind * y;
    az -= wind * z;
    const k = most / (most + Math.sqrt(ax * ax + ay * ay + az * az));
    felt[m] += (ax * k - felt[m]) * comes;
    felt[m + 1] += (ay * k - felt[m + 1]) * comes;
    felt[m + 2] += (az * k - felt[m + 2]) * comes;
    drive[m] = felt[m];
    drive[m + 1] = felt[m + 1] - SLEEVE.gravity;
    drive[m + 2] = felt[m + 2];
    c.was[m] = middle[m];
    c.was[m + 1] = middle[m + 1];
    c.was[m + 2] = middle[m + 2];
    c.went[m] = x;
    c.went[m + 1] = y;
    c.went[m + 2] = z;
  }
  c.known = Math.min(2, c.known + 1);
  const steps = Math.max(1, Math.ceil(dt * SLEEVE.hz - 1e-6));
  for (let n = 0; n < steps; n++) solve(c, f, dt / steps);
  c.now.set(p);
  for (let i = 0; i < p.length; i++) p[i] -= cut[i];
  carry(p, c.off, axes, true);
  carry(v, c.speed, axes, true);
}

/** As it hangs from an arm that is still, whatever went before: for a picture of one moment, and before the first frame. */
export function settleSleeve(c: SleeveCloth, f: SleeveFrame): void {
  dropSleeve(c);
  for (let n = 0; n < 8; n++) { // (within a third of a millimetre of where he would have it after standing so)
    c.known = 0;
    stepSleeve(c, f, 1 / 30);
  }
  c.speed.fill(0);
}
