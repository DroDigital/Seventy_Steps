/**
 * What follows on (docs/BOSS_MOTION.md): a head, a hand, the fingers, a tail's end are carried by what they hang from and come after it.
 * Each is a weight on a spring about its joint: as what bears it is flung round or stopped it is left behind, swings past and settles.
 * What hangs loose altogether (hair, cloth, chains) has its own (modelPose.ts, modelDrape.ts) and is let alone. Pure numbers, no Three.js.
 */

import type { MotionSoft } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import { near, smooth } from './drift';
import type { Went } from './pace';
import { product, vectorOf, type Lay, type Stand } from './stand';

const DEG = Math.PI / 180;
const MAN = 1.8;
const STEP = 1 / 120; // seconds: no spring is reckoned in longer steps
const FAST = 26; // radians a second: what is flung quicker than this is a jump of the picture, not of the body
const FLING = 30; // metres a second gained in one picture, of a man's size
const HELD = 0.13; // metres, of a man's size: a part shorter than this is flung no more than one so long (a finger is held by its sinews, it does not dangle)
const THROUGH = 0.045; // seconds a jerk takes to come through to it
const GIVES = 0.55; // of the furthest it may be off: from there on it goes the less further the further it is
const PAST = 2.5; // and how many times that it is let go by what flings it, with nothing seen of it

interface Loose {
  bone: number;
  parent: number;
  arm: readonly [number, number, number]; // from its joint to its middle, at rest
  square: number; // of its length, or of `HELD`
  hz: number;
  damp: number;
  share: number;
  most: number;
  open: number; // metres over the ground: lower than this it swings the less (0: wherever it is)
  off: Float32Array; // how far it is off, a rotation vector about the body's axes
  v: Float32Array;
  spun: Float32Array; // how its parent turns, as that has come through to it
  went: Float32Array; // and how fast its joint goes
}

export interface Softs {
  list: readonly Loose[];
  by: Int16Array; // each bone's place in the list (-1: none)
  q: Float32Array; // every bone's turn as last drawn
  p: Float32Array; // and its joint
  live: boolean; // whether those are any measure of now
}

/** The bones of `model` that `specs` name, less those the game already lets hang. */
export function softsOf(model: CreatureModel, specs: readonly MotionSoft[], root: number, except: ReadonlySet<number>): Softs {
  const n = model.bones.length;
  const by = new Int16Array(n).fill(-1);
  const list: Loose[] = [];
  model.bones.forEach((b, i) => {
    const spec = b.parent < 0 || except.has(i) ? undefined : specs.find((s) => s.bones.test(b.name));
    if (!spec) return;
    const child = model.bones.findIndex((c) => c.parent === i);
    const up = model.bones[b.parent].at;
    const end = child >= 0 ? model.bones[child].at : ([2 * b.at[0] - up[0], 2 * b.at[1] - up[1], 2 * b.at[2] - up[2]] as const);
    const arm = [(end[0] - b.at[0]) * 0.6, (end[1] - b.at[1]) * 0.6, (end[2] - b.at[2]) * 0.6] as const;
    const long = Math.hypot(...arm);
    if (long < 1e-5) return;
    const square = Math.max(long, (HELD * model.height) / MAN) ** 2;
    by[i] = list.length;
    const v = (): Float32Array => new Float32Array(3);
    list.push({ bone: i, parent: b.parent, arm, square, hz: spec.hz / root, damp: spec.damp, share: spec.share, most: spec.most * DEG, open: (spec.open ?? 0) * model.height, off: v(), v: v(), spun: v(), went: v() });
  });
  return { list, by, q: new Float32Array(n * 4), p: new Float32Array(n * 3), live: false };
}

const D = new Float32Array(4);
const W = new Float32Array(3);

/** Bone `i`, just carried to its place in `stand` by its parent: swung on by `dt`, and what it is off by laid on it, `amount` of it. */
export function swingOn(s: Softs, stand: Stand, i: number, lay: Lay, went: Went, dt: number, amount: number, size: number): void {
  const at = s.by[i];
  if (at < 0) return;
  const b = s.list[at];
  if (s.live && dt > 0) {
    const u = b.parent * 4;
    const { q, p } = stand;
    product(D, 0, q[u], q[u + 1], q[u + 2], q[u + 3], -s.q[u], -s.q[u + 1], -s.q[u + 2], s.q[u + 3]);
    vectorOf(D, 0, W, 0);
    const joint = i * 3;
    const lx = (p[joint] - s.p[joint] + went.left + went.yaw * p[joint + 2]) / dt;
    const ly = (p[joint + 1] - s.p[joint + 1]) / dt;
    const lz = (p[joint + 2] - s.p[joint + 2] + went.ahead - went.yaw * p[joint]) / dt;
    const [wx, wy, wz] = [W[0] / dt, (W[1] + went.yaw) / dt, W[2] / dt];
    const spin = Math.hypot(wx, wy, wz);
    const [ax, ay, az] = [lx - b.went[0], ly - b.went[1], lz - b.went[2]];
    if (spin < FAST && Math.hypot(ax, ay, az) < FLING * size) {
      const come = near(THROUGH, dt);
      const [rx, ry, rz] = turned(q, u, b.arm);
      const k = (b.share * come) / b.square;
      const s = b.share * come;
      b.v[0] -= s * (wx - b.spun[0]) + k * (ry * az - rz * ay);
      b.v[1] -= s * (wy - b.spun[1]) + k * (rz * ax - rx * az);
      b.v[2] -= s * (wz - b.spun[2]) + k * (rx * ay - ry * ax);
      for (const [c, w, l] of [[0, wx, ax], [1, wy, ay], [2, wz, az]] as const) [b.spun[c], b.went[c]] = [b.spun[c] + (w - b.spun[c]) * come, b.went[c] + l * come];
    } else { // (a jump of the picture: it goes on from here)
      b.spun.set([wx, wy, wz]);
      b.went.set([lx, ly, lz]);
    }
    const w0 = 2 * Math.PI * b.hz;
    const steps = Math.ceil(dt / STEP);
    const h = dt / steps;
    for (let n = 0; n < steps; n++) for (let c = 0; c < 3; c++) {
      b.v[c] += (-w0 * w0 * b.off[c] - 2 * b.damp * w0 * b.v[c]) * h;
      b.off[c] += b.v[c] * h;
    }
    const far = Math.hypot(b.off[0], b.off[1], b.off[2]);
    if (far > PAST * b.most) for (let c = 0; c < 3; c++) [b.off[c], b.v[c]] = [(b.off[c] * PAST * b.most) / far, b.v[c] * 0.5];
  } else {
    for (const v of [b.off, b.v, b.spun, b.went]) v.fill(0);
  }
  const free = b.open ? smooth(stand.p[i * 3 + 1] / b.open) : 1;
  const by = within(Math.hypot(b.off[0], b.off[1], b.off[2]) / b.most) * amount * free;
  for (let c = 0; c < 3; c++) lay.turn[i * 3 + c] += b.off[c] * by;
}

/** What is seen of a swing `x` times as wide as it may be: all of it at first, and from `GIVES` on less and less, so that it comes to its end and is not stopped there. */
const within = (x: number): number => (x <= GIVES ? 1 : (GIVES + (1 - GIVES) * Math.tanh((x - GIVES) / (1 - GIVES))) / x);

/** The arm `v` as the turn at `o` of `q` has it. */
function turned(q: Float32Array, o: number, v: readonly [number, number, number]): [number, number, number] {
  const [x, y, z] = v;
  const [cx, cy, cz] = [q[o + 1] * z - q[o + 2] * y, q[o + 2] * x - q[o] * z, q[o] * y - q[o + 1] * x];
  return [x + 2 * (q[o + 3] * cx + q[o + 1] * cz - q[o + 2] * cy), y + 2 * (q[o + 3] * cy + q[o + 2] * cx - q[o] * cz), z + 2 * (q[o + 3] * cz + q[o] * cy - q[o + 1] * cx)];
}

/** Keeps the body as it is drawn now, for the next picture to be measured by. */
export function keepSwing(s: Softs, stand: Stand): void {
  s.q.set(stand.q);
  s.p.set(stand.p);
  s.live = true;
}
