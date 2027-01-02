/**
 * A limb that bears weight brought to where its foot stands (docs/BOSS_MOTION.md): the knee opened or closed to the length the hip now
 * asks, the whole swung about the hip onto the foot, and the foot kept turned as it was. A limb of more bones than two bends at one of
 * them, the rest of it held in the clip's own curve; and one that is a rope has no knee: all its joints bow it, or draw it out. Pure
 * numbers, no Three.js.
 */

import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip, type Pose } from '../modelPose';
import { createStand, product, solveBone, solveStand, turnedBy, writeLocal, type Stand } from './stand';

export interface Limb {
  bones: readonly number[]; // from the hip (or the shoulder) to the ankle (or the wrist)
  knee: number; // which of `bones` it bends at (an index into them)
  below: readonly number[]; // every bone its ankle carries (toes, claws), carried along
  point: { bone: number; at: readonly [number, number, number] }; // what touches the ground
}

const GIVES = 0.025; // of its whole length: that much before it is as straight as it may be a limb begins to come short of what is asked of it, little by little: a knee nearly straight turns a long way for a very little, and never locks
const FOLDED = 0.3; // how short it folds
const FOLDS = [0.45, 0.92] as const; // and a foot nearer its hip than this is brought down from it: of its length, or of how long its clip has it
const ROPED = 0.34; // (of the length of a limb that is a rope, and not a thigh and a shin: that many joints fold it shorter)
const ROPE = 5; // the joints that make it one
const BOWS = 6; // and with this many it has no knee at all (five are a goat's leg: a knee, and a hock that bends the other way)
const SEEN = 16; // the frames of a clip a knee's way of bending is read at
const PLAIN = 0.55; // a knee bent further than this (the sine of it) says itself about what it bends; the nearer straight one is, the more it goes by its own hinge
const SURE = 3; // over the last third of the way to that, one bent to its side comes to say so
const SHUT = 5; // and one folded right up is that much surer of it than one as near to straight
const TRUE = [0.8, 0.95] as const; // how much of all its bending has to be one way for a limb to have a knee, and to be sure of it
const BENDS = 0.2; // and one opened or closed by this much against its clip (radians) is quite in its own plane, if it was nearly straight there

/** The least turn from the direction a to the direction b (both of length one), into `out`. */
export function least(ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Float32Array): void {
  const w = 1 + ax * bx + ay * by + az * bz;
  if (w < 1e-4) { // straight about: across any axis square to it
    const [x, y, z] = Math.abs(ax) < 0.8 ? [0, az, -ay] : [-az, 0, ax];
    const n = 1 / (Math.hypot(x, y, z) || 1);
    out[0] = x * n; out[1] = y * n; out[2] = z * n; out[3] = 0;
    return;
  }
  const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  const n = 1 / Math.hypot(x, y, z, w);
  out[0] = x * n; out[1] = y * n; out[2] = z * n; out[3] = w * n;
}

/** How long the limb of these `bones` is along itself. */
function lengthOf({ p }: Stand, bones: readonly number[]): number {
  let long = 0;
  for (let k = 1; k < bones.length; k++) {
    const [i, j] = [bones[k] * 3, bones[k - 1] * 3];
    long += Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2]);
  }
  return long;
}

const R = new Float32Array(4);
const V = new Float32Array(3);

/** Bone `i` of `stand` turned by `R` (about the body's axes), and that written to its pose. */
function swing(model: CreatureModel, pose: Pose, stand: Stand, i: number): void {
  const { q } = stand;
  product(q, i * 4, R[0], R[1], R[2], R[3], q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]);
  writeLocal(model, pose, stand, i);
}

/**
 * How long a limb of the length `long` is to be for something `far` off, that its clip has `was` long: past `gives` of its length it comes
 * short of that little by little, and never past `most`. One posed as its clip is left as its clip has it, however straight; `near`: how
 * far that is so (1: it is wanted where its clip has it; 0: somewhere else).
 */
export function eased(far: number, long: number, was: number, near: number, gives: number, most: number): number {
  const own = was > gives * long ? gives * long + (was - gives * long) * near : was;
  const from = Math.max(gives * long, Math.min(0.999 * long, own));
  if (far <= from) return far;
  const room = Math.min(0.9995 * long, Math.max(most * long, own + 0.003 * long)) - from;
  return from + room * Math.tanh((far - from) / Math.max(1e-6, room));
}

/** How near its hip the foot of a limb of the length `long` can be, that its clip has `was` long and that has so many `joints`: as short as its clip folds it, it may be (a fist at its shoulder, a god hunkered down over his feet). */
export const shortest = (long: number, was: number, joints: number): number => Math.min((joints < ROPE ? FOLDS[0] : ROPED) * long, FOLDS[1] * was);

/** The way each of `limbs` bends, about its upper bone's own axes: the mean of how it does in `clips` (at a knee nearly straight it cannot be read off the pose), and how truly it always does so, 0 to 1 (a knee or a hock; not a limb that curls any way it likes). */
export function hingesOf(model: CreatureModel, limbs: readonly Limb[], clips: readonly ModelClip[]): Float32Array[] {
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  const hinges = limbs.map(() => new Float32Array(4));
  const all = new Float32Array(limbs.length);
  const { p, q } = stand;
  for (const clip of clips) for (let s = 0; s < SEEN; s++) {
    sampleClip(clip, (s / SEEN) * clip.frames, pose);
    solveStand(model, pose, stand);
    limbs.forEach(({ bones, knee }, i) => {
      if (bones.length < 3) return;
      const [h, k, a, r] = [bones[0] * 3, bones[knee] * 3, bones[bones.length - 1] * 3, bones[0] * 4];
      const [ux, uy, uz] = [p[k] - p[h], p[k + 1] - p[h + 1], p[k + 2] - p[h + 2]];
      const [lx, ly, lz] = [p[a] - p[k], p[a + 1] - p[k + 1], p[a + 2] - p[k + 2]];
      turnedBy([-q[r], -q[r + 1], -q[r + 2], q[r + 3]], 0, [uy * lz - uz * ly, uz * lx - ux * lz, ux * ly - uy * lx], V);
      for (let c = 0; c < 3; c++) hinges[i][c] += V[c];
      all[i] += Math.hypot(V[0], V[1], V[2]);
    });
  }
  hinges.forEach((h, i) => {
    const n = Math.hypot(h[0], h[1], h[2]);
    if (n > 1e-6) for (let c = 0; c < 3; c++) h[c] /= n;
    else h[0] = 1; // (one that is always straight bends as a knee does: forward)
    h[3] = n > 1e-6 ? Math.min(1, Math.max(0, (n / all[i] - TRUE[0]) / (TRUE[1] - TRUE[0]))) : 1;
  });
  return hinges;
}

const TRIES = 7; // the halvings by which a rope's bow is found, before what is left is taken as even
const CURLS = 1.1; // radians: the most each joint of one is bent further
const LINKS = 64; // as many as the longest rope may have
const [L, WAS] = [new Float32Array(LINKS * 3), new Float32Array(LINKS * 4)]; // a rope's links, and how its bones were turned
const U = new Float32Array(3);

/** How long a rope of `n` links is from end to end with each of them turned toward the line (x, y, z) by the share `s` of what it is off it (`s` over nought), or each bent by -`s` more than the last about that line. */
function spans(n: number, x: number, y: number, z: number, s: number): number {
  U[0] = U[1] = U[2] = 0;
  for (let k = 0; k < n; k++) {
    turnOf(k, x, y, z, s);
    turnedBy(R, 0, [L[k * 3], L[k * 3 + 1], L[k * 3 + 2]], V);
    for (let c = 0; c < 3; c++) U[c] += V[c];
  }
  return Math.hypot(U[0], U[1], U[2]);
}

/** The turn of a rope's link `k` by that, into `R`. */
function turnOf(k: number, x: number, y: number, z: number, s: number): void {
  let [ax, ay, az, by] = [x, y, z, -s * k];
  if (s > 0) {
    const [lx, ly, lz] = [L[k * 3], L[k * 3 + 1], L[k * 3 + 2]];
    [ax, ay, az] = [ly * z - lz * y, lz * x - lx * z, lx * y - ly * x];
    const n = Math.hypot(ax, ay, az);
    by = s * Math.atan2(n, lx * x + ly * y + lz * z);
    if (n < 1e-9) by = 0;
    else [ax, ay, az] = [ax / n, ay / n, az / n];
  }
  const k2 = Math.sin(by / 2);
  R[0] = ax * k2; R[1] = ay * k2; R[2] = az * k2; R[3] = Math.cos(by / 2);
}

/** A limb that is a rope made as long as `reach` asks: drawn out, every link of it comes nearer the line from its hip to its ankle, and drawn in, every joint bends it on by as much, the way it lies bowed. */
function bow(model: CreatureModel, pose: Pose, stand: Stand, { bones }: Limb, hinge: Float32Array, want: number, was: number): void {
  const { p, q } = stand;
  const n = bones.length - 1;
  const [h, a] = [bones[0] * 3, bones[n] * 3];
  for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) L[k * 3 + c] = p[bones[k + 1] * 3 + c] - p[bones[k] * 3 + c];
  for (let k = 0; k < n; k++) for (let c = 0; c < 4; c++) WAS[k * 4 + c] = q[bones[k] * 4 + c];
  let [x, y, z] = [(p[a] - p[h]) / was, (p[a + 1] - p[h + 1]) / was, (p[a + 2] - p[h + 2]) / was];
  if (want < was) { // (about what it is bowed about in all, square to that line: and one that lies straight, about its own hinge)
    let [nx, ny, nz] = [0, 0, 0];
    for (let k = 0; k + 1 < n; k++) {
      const [i, j] = [k * 3, k * 3 + 3];
      const by = 1 / (Math.hypot(L[i], L[i + 1], L[i + 2]) * Math.hypot(L[j], L[j + 1], L[j + 2]) || 1);
      [nx, ny, nz] = [nx + (L[i + 1] * L[j + 2] - L[i + 2] * L[j + 1]) * by, ny + (L[i + 2] * L[j] - L[i] * L[j + 2]) * by, nz + (L[i] * L[j + 1] - L[i + 1] * L[j]) * by];
    }
    const own = Math.max(0, 1 - Math.hypot(nx, ny, nz) / PLAIN);
    turnedBy(q, bones[0] * 4, [hinge[0], hinge[1], hinge[2]], V);
    [nx, ny, nz] = [nx + V[0] * own, ny + V[1] * own, nz + V[2] * own];
    const off = nx * x + ny * y + nz * z;
    [nx, ny, nz] = [nx - x * off, ny - y * off, nz - z * off];
    const by = 1 / (Math.hypot(nx, ny, nz) || 1);
    [x, y, z] = [nx * by, ny * by, nz * by];
  }
  let [low, high] = [0, want < was ? -CURLS : 1];
  let [atLow, atHigh] = [was, spans(n, x, y, z, high)];
  for (let t = 0; t < TRIES; t++) {
    const s = (low + high) / 2;
    const long = spans(n, x, y, z, s);
    if (want < was === long > want) [low, atLow] = [s, long];
    else [high, atHigh] = [s, long];
  }
  const s = low + (high - low) * Math.min(1, Math.max(0, (want - atLow) / (atHigh - atLow || 1)));
  for (let k = 0; k < n; k++) {
    if (k) solveBone(model, pose, stand, bones[k]);
    turnOf(k, x, y, z, s);
    product(q, bones[k] * 4, R[0], R[1], R[2], R[3], WAS[k * 4], WAS[k * 4 + 1], WAS[k * 4 + 2], WAS[k * 4 + 3]);
    writeLocal(model, pose, stand, bones[k]);
  }
  solveBone(model, pose, stand, bones[n]);
}

/**
 * Brings the limb's ankle to (x, y, z), the ankle turned as `q` at `o` says; it bends about `hinge` (its own, off the upper bone) where the
 * pose does not say. `most`: how near straight it may be, of its whole length, and `near`: how far it is wanted where its clip has it. `stand` holds the hip and all above it as posed now, and the limb as its clip has it; it is left true of the limb.
 */
export function reach(model: CreatureModel, pose: Pose, stand: Stand, limb: Limb, hinge: Float32Array, x: number, y: number, z: number, q: ArrayLike<number>, o: number, most: number, near: number): void {
  const { p } = stand;
  const { bones, knee } = limb;
  const [hip, mid, end] = [bones[0], bones[knee], bones[bones.length - 1]];
  const [h, k, a] = [hip * 3, mid * 3, end * 3];
  const [ux, uy, uz] = [p[k] - p[h], p[k + 1] - p[h + 1], p[k + 2] - p[h + 2]];
  const [lx, ly, lz] = [p[a] - p[k], p[a + 1] - p[k + 1], p[a + 2] - p[k + 2]];
  const [upper, lower] = [Math.hypot(ux, uy, uz), Math.hypot(lx, ly, lz)];
  if (upper < 1e-5 || lower < 1e-5) return;
  const rope = bones.length >= BOWS;
  const whole = rope ? lengthOf(stand, bones) : upper + lower;
  const was = Math.hypot(ux + lx, uy + ly, uz + lz);
  const low = Math.max(0, shortest(whole, was, bones.length) - Math.hypot(x - p[h], y - p[h + 1], z - p[h + 2])); // (one that would come up into its own hip is held under it)
  const far = Math.hypot(x - p[h], y - low - p[h + 1], z - p[h + 2]);
  const long = eased(far, whole, was, near, most - GIVES, most);
  const want = Math.max(rope ? 0 : Math.abs(upper - lower) * 1.02, Math.min(FOLDED * whole, 0.85 * was), long);
  if (rope) {
    if (Math.abs(want - was) > 1e-5 * whole) bow(model, pose, stand, limb, hinge, want, was);
  } else {
    // the knee's axis: square to the thigh and the shin, and the nearer straight it is the more its own
    const by = 1 / (upper * lower);
    let [ax, ay, az] = [(uy * lz - uz * ly) * by, (uz * lx - ux * lz) * by, (ux * ly - uy * lx) * by];
    const bent = Math.hypot(ax, ay, az);
    const shut = ux * lx + uy * ly + uz * lz < 0; // (bent past a right angle the sine of it falls again, and it says itself as well as ever till it is all but shut)
    let own = Math.max(0, 1 - (Math.min(1, shut ? bent * SHUT : bent) / PLAIN) ** 2);
    if (own > 0) {
      turnedBy(stand.q, hip * 4, [hinge[0], hinge[1], hinge[2]], V);
      const aside = bent > 1e-5 ? hinge[3] * (1 - Math.max(0, (ax * V[0] + ay * V[1] + az * V[2]) / bent)) : 0;
      const plain = 1 - aside * Math.min(1, own * SURE); // (a true knee bent a little to its side says nothing; one bent as far as it need be says itself, whatever its side)
      own = 1 - (1 - own) * plain;
      const says = (bent * plain) / PLAIN ** 2; // (by the square of how far it is bent)
      [ax, ay, az] = [ax * says + V[0] * own, ay * says + V[1] * own, az * says + V[2] * own];
    }
    const off = (ax * ux + ay * uy + az * uz) / (upper * upper);
    [ax, ay, az] = [ax - ux * off, ay - uy * off, az - uz * off]; // (square to the thigh)
    const n = 1 / (Math.hypot(ax, ay, az) || 1);
    [ax, ay, az] = [ax * n, ay * n, az * n];
    // the shin's place about it for the ankle to be as far off as is wanted: so far along the thigh's own line, and the rest square to that, in the
    // knee's plane. (A leg nearly straight may lie a little out of that plane with nothing seen of it; bent further it would stand out to the side)
    const line = (lx * ux + ly * uy + lz * uz) / upper;
    const along = Math.min(lower, Math.max(-lower, (want * want - upper * upper - lower * lower) / (2 * upper)));
    const bends = Math.abs(Math.acos(along / lower) - Math.acos(Math.min(1, Math.max(-1, line / lower))));
    if (bends > 1e-5) {
      const square = Math.sqrt(Math.max(0, lower * lower - along * along));
      const side = Math.min(0.98 * square, Math.max(-0.98 * square, (lx * ax + ly * ay + lz * az) * (1 - own * Math.min(1, bends / BENDS))));
      const plane = Math.sqrt(Math.max(0, square * square - side * side));
      const [sx, sy, sz] = [(ay * uz - az * uy) / upper, (az * ux - ax * uz) / upper, (ax * uy - ay * ux) / upper];
      const to = (u: number, s: number, a: number): number => ((u / upper) * along + s * plane + a * side) / lower;
      least(lx / lower, ly / lower, lz / lower, to(ux, sx, ax), to(uy, sy, ay), to(uz, sz, az), R);
      swing(model, pose, stand, mid);
      for (let i = knee + 1; i < bones.length; i++) solveBone(model, pose, stand, bones[i]);
    }
  }
  // swung about the hip onto the foot
  const [tx, ty, tz] = [p[a] - p[h], p[a + 1] - p[h + 1], p[a + 2] - p[h + 2]];
  const [tn, fn] = [1 / (Math.hypot(tx, ty, tz) || 1), 1 / (far || 1)];
  least(tx * tn, ty * tn, tz * tn, (x - p[h]) * fn, (y - low - p[h + 1]) * fn, (z - p[h + 2]) * fn, R);
  swing(model, pose, stand, hip);
  for (let i = 1; i < bones.length; i++) solveBone(model, pose, stand, bones[i]);
  // and the foot turned as it stands
  for (let c = 0; c < 4; c++) stand.q[end * 4 + c] = q[o + c];
  writeLocal(model, pose, stand, end);
  for (const b of limb.below) solveBone(model, pose, stand, b);
}

/** The limb's lower half brought into the line of its upper one: how it then bends is for `reach`'s hinge alone to say. */
export function straighten(model: CreatureModel, pose: Pose, stand: Stand, limb: Limb): void {
  const { p } = stand;
  const { bones, knee } = limb;
  const [h, k, a] = [bones[0] * 3, bones[knee] * 3, bones[bones.length - 1] * 3];
  const [ux, uy, uz] = [p[k] - p[h], p[k + 1] - p[h + 1], p[k + 2] - p[h + 2]];
  const [lx, ly, lz] = [p[a] - p[k], p[a + 1] - p[k + 1], p[a + 2] - p[k + 2]];
  const [upper, lower] = [1 / (Math.hypot(ux, uy, uz) || 1), 1 / (Math.hypot(lx, ly, lz) || 1)];
  least(lx * lower, ly * lower, lz * lower, ux * upper, uy * upper, uz * upper, R);
  swing(model, pose, stand, bones[knee]);
  for (let i = knee + 1; i < bones.length; i++) solveBone(model, pose, stand, bones[i]);
}

/** The limb turned by `angle` about the line from its hip to its ankle: its knee goes aside, and its foot stays as `q` at `o` says. */
export function twist(model: CreatureModel, pose: Pose, stand: Stand, limb: Limb, angle: number, q: ArrayLike<number>, o: number): void {
  const { p } = stand;
  const { bones } = limb;
  const [h, a] = [bones[0] * 3, bones[bones.length - 1] * 3];
  const [x, y, z] = [p[a] - p[h], p[a + 1] - p[h + 1], p[a + 2] - p[h + 2]];
  const k = Math.sin(angle / 2) / (Math.hypot(x, y, z) || 1);
  R[0] = x * k; R[1] = y * k; R[2] = z * k; R[3] = Math.cos(angle / 2);
  swing(model, pose, stand, bones[0]);
  for (let i = 1; i < bones.length; i++) solveBone(model, pose, stand, bones[i]);
  const end = bones[bones.length - 1];
  for (let c = 0; c < 4; c++) stand.q[end * 4 + c] = q[o + c];
  writeLocal(model, pose, stand, end);
  for (const b of limb.below) solveBone(model, pose, stand, b);
}
