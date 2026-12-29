/**
 * How a limb that has come out of the investigator's clothes lives, once it is out of them (docs/OUTSIDENESS.md 7.1; render/playerGrowth.ts
 * says where each leaves him). The first joints lie inside the cloth on a path given anew each frame, and go with it to the hair: they
 * are what makes it come out of him. The rest are weights on a string of fixed lengths, as the creatures' own chains are
 * (models/modelPose.ts `swing`: the same springs, softer and later the further down), but with a floor, his legs and his lantern to
 * lie against, which those know nothing of. Each joint is drawn toward a shape the limb would hold if it were let: out of the opening,
 * falling, and curling up at its end, with slow waves that run down it from the root, no two limbs' at one pace.
 * Pure: no Three.js; places are in the world, in metres. (Written flat, without small arrays: it runs some hundred times a frame.)
 */

/** What a limb is like: fixed for its life. */
export interface LimbNature {
  hidden: number; // joints that lie inside the cloth; the next one stands in the opening
  fall: number; // the share of its free length by which it has turned from the way it came out to the way it hangs
  curl: number; // radians its end is turned up beyond that, when it is at its ease
  sway: number; // radians its middle bends the other way, so that it lies in an S and not in a bow
  late: number; // how late down it the curl comes: 1 evenly, 3 all at its end
  wave: number; // radians, the slow wave that runs down it...
  pace: number; // ...and how many of them a second
  wag: number; // radians from side to side
  firm: number; // 1/s², how strongly its first free joint is drawn to its shape; each below it is drawn less
  phase: number;
}

/** What it is asked for this frame. */
export interface LimbFrame {
  /** Where the hidden joints and the one in the opening are: xyz of each, `hidden + 1` of them. */
  path: Float32Array;
  /** The way it leaves the cloth, the way it hangs once it is out, and the way its curl turns (its end goes toward this): unit vectors. */
  out: Float32Array;
  hang: Float32Array;
  toward: Float32Array;
  /** What it lies against: two ends and a radius at each, eight numbers a body; and the floor's height. */
  bodies: Float32Array;
  floor: number;
  /** 0..1: how hard he is going. It curls less and trails more. */
  haste: number;
  /** 0..1: held still and tight against itself, as before a blow, or when light is on it. */
  tense: number;
  /** Its length now, of its own: it draws itself in when he goes, and is thicker for it. */
  long: number;
  /** How fast it lives now: 1 at its ease. */
  quick: number;
}

export interface LimbState {
  p: Float32Array; // xyz of each joint, and of its end
  v: Float32Array;
  before: Float32Array; // the hidden path as it was the last frame
  bodies: Float32Array;
  clock: number;
  live: boolean;
}

export const LIMB = {
  hz: 120, // substeps a second
  loose: 0.94, // each joint down it is drawn at this share of the one above it
  ease: 0.7, // the share of the damping that would stop it swinging at all: it is muscle, and carried, not a rope that is flung (at 0.4 a walk threw the one at his collar over his hat; at 1 it went along like a handle)
  air: [1.6, 0.6], // 1/s and 1/m: what the air it is carried through takes from it, so that a run trails it
  sag: 1.6, // m/s²: what of its own weight it does not carry
  jump: 1.3, // metres a joint may be from where it was: beyond this he was set down elsewhere
  rub: 0.75, // the share of its speed along what it lies on that it keeps, a substep
  narrow: [0.35, 0.75, 1.3], // radians its first free pieces may turn from the way out of the opening: a mouth of cloth holds it
  settle: 1.6, // seconds it is let hang before it is first seen
} as const;

export const createLimb = (joints: number, hidden: number): LimbState => ({
  p: new Float32Array((joints + 1) * 3), v: new Float32Array((joints + 1) * 3), before: new Float32Array((hidden + 1) * 3), bodies: new Float32Array(0), clock: 0, live: false,
});

const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const TAU = Math.PI * 2;
const want = new Float32Array(3);

/** The way the piece of a limb `u` (0..1) of its free length down it would lie: into `want`. */
function shapeAt(n: LimbNature, f: LimbFrame, u: number, clock: number): void {
  const [o, h, w] = [f.out, f.hang, f.toward];
  const k = smooth(u / n.fall);
  let x = o[0] + (h[0] - o[0]) * k;
  let y = o[1] + (h[1] - o[1]) * k;
  let z = o[2] + (h[2] - o[2]) * k;
  let l = Math.sqrt(x * x + y * y + z * z) || 1;
  [x, y, z] = [x / l, y / l, z / l];
  // the plane it curls in: the way it goes, and the way its end is to turn, at right angles
  const along = w[0] * x + w[1] * y + w[2] * z;
  let [sx, sy, sz] = [w[0] - x * along, w[1] - y * along, w[2] - z * along];
  l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
  [sx, sy, sz] = [sx / l, sy / l, sz / l];
  const [ax, ay, az] = [y * sz - z * sy, z * sx - x * sz, x * sy - y * sx]; // across that plane
  const t = clock * n.pace + n.phase;
  const calm = (1 - 0.65 * f.haste) * (1 - 0.8 * f.tense);
  // it opens and closes its end by three slow beats that never fall together, and a wave runs down it
  const breath = 0.72 + 0.2 * Math.sin(TAU * t * 0.37 + n.phase * 5) + 0.16 * Math.sin(TAU * t * 0.61 + 1.1);
  const curl = n.curl * u ** n.late * (breath * (1 - 0.7 * f.haste) + 0.5 * f.tense);
  const run = n.wave * calm * (0.25 + 0.75 * u);
  const bend = curl - n.sway * Math.sin(Math.PI * u) + run * (Math.sin(TAU * (t - 0.75 * u)) + 0.45 * Math.sin(TAU * (1.73 * t - 1.4 * u) + n.phase * 3));
  const lean = n.wag * calm * (0.3 + 0.7 * u) * (Math.sin(TAU * (0.57 * t - 0.6 * u) + n.phase * 7) + 0.4 * Math.sin(TAU * (1.21 * t - 1.1 * u) + 2));
  const [cb, sb, cl, sl] = [Math.cos(bend), Math.sin(bend), Math.cos(lean), Math.sin(lean)];
  want[0] = (x * cb + sx * sb) * cl + ax * sl;
  want[1] = (y * cb + sy * sb) * cl + ay * sl;
  want[2] = (z * cb + sz * sb) * cl + az * sl;
}

/** Puts joint `i` out of whatever it is in, and takes from it the speed it had into that. */
function clear(s: LimbState, i: number, radius: number, bodies: Float32Array, floor: number): void {
  const { p, v } = s;
  const a = i * 3;
  for (let b = 0; b < bodies.length; b += 8) {
    const [ux, uy, uz] = [bodies[b + 4] - bodies[b], bodies[b + 5] - bodies[b + 1], bodies[b + 6] - bodies[b + 2]];
    let t = ((p[a] - bodies[b]) * ux + (p[a + 1] - bodies[b + 1]) * uy + (p[a + 2] - bodies[b + 2]) * uz) / (ux * ux + uy * uy + uz * uz + 1e-9);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const [x, y, z] = [p[a] - bodies[b] - ux * t, p[a + 1] - bodies[b + 1] - uy * t, p[a + 2] - bodies[b + 2] - uz * t];
    const r = bodies[b + 3] + (bodies[b + 7] - bodies[b + 3]) * t + radius;
    const d = Math.sqrt(x * x + y * y + z * z);
    if (d >= r || d < 1e-6) continue;
    const [nx, ny, nz] = [x / d, y / d, z / d];
    p[a] += nx * (r - d);
    p[a + 1] += ny * (r - d);
    p[a + 2] += nz * (r - d);
    const into = v[a] * nx + v[a + 1] * ny + v[a + 2] * nz;
    if (into >= 0) continue;
    v[a] = (v[a] - nx * into) * LIMB.rub;
    v[a + 1] = (v[a + 1] - ny * into) * LIMB.rub;
    v[a + 2] = (v[a + 2] - nz * into) * LIMB.rub;
  }
  if (p[a + 1] >= floor + radius) return;
  p[a + 1] = floor + radius;
  if (v[a + 1] < 0) v[a + 1] = 0;
  v[a] *= LIMB.rub;
  v[a + 2] *= LIMB.rub;
}

function substep(s: LimbState, n: LimbNature, f: LimbFrame, step: number, radius: readonly number[], h: number, u: number, moved: Float32Array): void {
  const { p, v, before } = s;
  const joints = radius.length;
  for (let i = 0; i <= n.hidden; i++) for (let k = 0; k < 3; k++) {
    const at = before[i * 3 + k] + (f.path[i * 3 + k] - before[i * 3 + k]) * u;
    v[i * 3 + k] = (at - p[i * 3 + k]) / h;
    p[i * 3 + k] = at;
  }
  const free = joints - n.hidden;
  for (let i = n.hidden + 1; i <= joints; i++) {
    const [a, b, down] = [i * 3, i * 3 - 3, i - n.hidden - 1];
    shapeAt(n, f, (down + 0.5) / free, s.clock);
    const g = n.firm * LIMB.loose ** down * (1 + f.tense);
    const c = 2 * LIMB.ease * Math.sqrt(g) * (1 + 1.2 * f.tense);
    const speed = Math.sqrt(v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2]);
    const air = LIMB.air[0] + LIMB.air[1] * speed;
    for (let k = 0; k < 3; k++) v[a + k] += h * (g * (p[b + k] + want[k] * step - p[a + k]) - c * (v[a + k] - v[b + k]) - air * v[a + k]);
    v[a + 1] -= h * LIMB.sag;
    for (let k = 0; k < 3; k++) {
      moved[a + k] = p[a + k];
      p[a + k] += h * v[a + k];
    }
    // the first pieces keep to the opening they came out of
    let [x, y, z] = [p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]];
    let l = Math.sqrt(x * x + y * y + z * z) || 1;
    if (down < LIMB.narrow.length) {
      const most = LIMB.narrow[down];
      const c0 = (x * f.out[0] + y * f.out[1] + z * f.out[2]) / l;
      if (c0 < Math.cos(most)) {
        const [ox, oy, oz] = [x / l - f.out[0] * c0, y / l - f.out[1] * c0, z / l - f.out[2] * c0];
        const m = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
        [x, y, z] = [f.out[0] * Math.cos(most) + (ox / m) * Math.sin(most), f.out[1] * Math.cos(most) + (oy / m) * Math.sin(most), f.out[2] * Math.cos(most) + (oz / m) * Math.sin(most)];
        l = 1;
      }
    }
    p[a] = p[b] + (x / l) * step;
    p[a + 1] = p[b + 1] + (y / l) * step;
    p[a + 2] = p[b + 2] + (z / l) * step;
    clear(s, i, radius[Math.min(joints - 1, i)], s.bodies, f.floor);
    // (put aside, it may have been drawn out: it keeps its length)
    [x, y, z] = [p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]];
    l = step / (Math.sqrt(x * x + y * y + z * z) || 1);
    p[a] = p[b] + x * l;
    p[a + 1] = p[b + 1] + y * l;
    p[a + 2] = p[b + 2] + z * l;
    for (let k = 0; k < 3; k++) v[a + k] = (p[a + k] - moved[a + k]) / h;
  }
}

const moved = new Float32Array(96);

/** One frame of `dt` seconds. `piece`: the length of one, drawn neither in nor out; `radius`: how thick it is about each joint. */
export function stepLimb(s: LimbState, n: LimbNature, f: LimbFrame, piece: number, radius: readonly number[], dt: number): void {
  const step = piece * f.long;
  if (s.bodies.length !== f.bodies.length) {
    s.bodies = f.bodies.slice();
    s.live = false;
  }
  const root = n.hidden * 3;
  const far = Math.hypot(f.path[root] - s.before[root], f.path[root + 1] - s.before[root + 1], f.path[root + 2] - s.before[root + 2]);
  if (!s.live || far > LIMB.jump || dt > 0.5) { // he is seen for the first time, or stands somewhere else: it has hung there already
    s.before.set(f.path);
    s.bodies.set(f.bodies);
    s.v.fill(0);
    for (let i = 0; i <= radius.length; i++) for (let k = 0; k < 3; k++) s.p[i * 3 + k] = i <= n.hidden ? f.path[i * 3 + k] : s.p[i * 3 - 3 + k] + (f.out[k] * 0.6 + f.hang[k] * 0.4) * step;
    s.live = true;
    for (let i = 0; i < LIMB.settle * 60; i++) substep(s, n, f, step, radius, 1 / 60, 1, moved);
    return;
  }
  if (dt <= 0) return;
  const steps = Math.max(1, Math.ceil(dt * LIMB.hz - 1e-6));
  for (let k = 1; k <= steps; k++) {
    s.clock += (dt / steps) * f.quick;
    for (let i = 0; i < s.bodies.length; i++) s.bodies[i] += (f.bodies[i] - s.bodies[i]) / (steps - k + 1);
    substep(s, n, f, step, radius, dt / steps, k / steps, moved);
  }
  s.before.set(f.path);
}
