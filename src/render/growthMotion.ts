/**
 * How a limb that has come out of the investigator's clothes lives, once it is out of them (docs/OUTSIDENESS.md 7.1; render/playerGrowth.ts
 * says where each leaves him). The first joints lie inside the cloth on a path given anew each frame, and go with it to the hair: they
 * are what makes it come out of him. The rest are pieces of a fixed length, each swinging on the one above it (softer and
 * later the further down) and lying against the floor, his legs and his lantern. Each joint is drawn toward a shape the limb would hold if it were let: out of the opening,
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
  /** 0..1: how much of the beat is in it, and where in it that is: radians, a whole turn to two of his steps, or to one stroke of the drums (growthPlace.ts `beatOf`). */
  beat: number;
  time: number;
  /** 0..1: it no longer holds itself: it hangs, or lies, as it falls. */
  limp: number;
  /** How the floor slopes: metres of height for each metre along x and z, from the place (`at`) where it is `floor` high. */
  slope: Float32Array;
  at: Float32Array;
  /** A wall it folds before: the way out of it, and how far along that way its face is; no way, no wall. */
  wall: Float32Array;
  /** Where its end is to be, how much it is held there (0: it goes where it likes), the side of that place it comes to it by, and how many metres across the thing is that its end lies round (0: nothing). */
  aim: Float32Array;
  hold: number;
  by: Float32Array;
  round: number;
  /** How hard it goes there, of how it takes hold of a lantern (1): a blow of theirs is over in a few frames. */
  sudden: number;
  /** Metres it goes out of its opening and comes to the thing from its side, at the least: near things are reached in a loop, and not by a stump. */
  bow: number;
}

/** A frame that asks nothing of a limb with `hidden` joints in the cloth and `bodies` things to lie against. */
export const createFrame = (hidden: number, bodies: number): LimbFrame => ({
  path: new Float32Array((hidden + 1) * 3), out: new Float32Array(3), hang: new Float32Array([0, -1, 0]), toward: new Float32Array(3), bodies: new Float32Array(bodies * 8), floor: 0, haste: 0, tense: 0, long: 1, quick: 1,
  beat: 0, time: 0, limp: 0, slope: new Float32Array(2), at: new Float32Array(2), wall: new Float32Array(4), aim: new Float32Array(3), hold: 0, by: new Float32Array([0, 1, 0]), round: 0, sudden: 1, bow: 0,
});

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
  air: [0.5, 0.3], // 1/s and 1/m: what the air it is carried through takes from it, so that a run trails it
  sag: 3, // m/s²: what of its own weight it does not carry
  lag: 0.32, // how much of what the joint above it does of a sudden a joint is left behind by: at 1 it is a rope
  bend: [0.6, 0.45], // radians one free piece may turn from the one before it, at its root and how much more at its end: they are a hand's breadth long, and as thick as a wrist
  jump: 1.3, // metres a joint may be from where it was: beyond this he was set down elsewhere
  rub: 0.75, // the share of its speed along what it lies on that it keeps, a substep
  narrow: [0.35, 0.75, 1.3], // radians its first free pieces may turn from the way out of the opening: a mouth of cloth holds it
  settle: 1.6, // seconds it is let hang before it is first seen
  beat: { nod: 0.7, lean: 0.65, late: 2.4 }, // radians it nods with each of his steps and goes over with each two, at its end; and how much of a turn later its end does than its root
  held: 420, // 1/s², how strongly a joint is drawn to its place on the way to what it holds
  wrap: 0.8, // the share of a limb that goes to what it holds: the rest lies round it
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
  const calm = (1 - 0.65 * f.haste) * (1 - 0.8 * f.tense) * (1 - f.limp);
  // it opens and closes its end by three slow beats that never fall together, and a wave runs down it
  const breath = 0.72 + 0.2 * Math.sin(TAU * t * 0.37 + n.phase * 5) + 0.16 * Math.sin(TAU * t * 0.61 + 1.1);
  const curl = n.curl * u ** n.late * (breath * (1 - 0.7 * f.haste) + 0.5 * f.tense) * (1 - f.limp);
  // ...and it keeps time: a stroke goes down it with each of his steps, a little behind them, and it goes over to one side and to the other with every two
  const struck = f.beat * calm * (0.15 + 0.85 * u);
  const nod = struck * LIMB.beat.nod * Math.sin(2 * f.time - LIMB.beat.late * u);
  const over = struck * LIMB.beat.lean * Math.sin(f.time - 0.8 * LIMB.beat.late * u);
  const run = n.wave * calm * (0.25 + 0.75 * u);
  const bend = curl - n.sway * Math.sin(Math.PI * u) + run * (Math.sin(TAU * (t - 0.75 * u)) + 0.45 * Math.sin(TAU * (1.73 * t - 1.4 * u) + n.phase * 3)) + nod;
  const lean = n.wag * calm * (0.3 + 0.7 * u) * (Math.sin(TAU * (0.57 * t - 0.6 * u) + n.phase * 7) + 0.4 * Math.sin(TAU * (1.21 * t - 1.1 * u) + 2)) + over;
  const [cb, sb, cl, sl] = [Math.cos(bend), Math.sin(bend), Math.cos(lean), Math.sin(lean)];
  want[0] = (x * cb + sx * sb) * cl + ax * sl;
  want[1] = (y * cb + sy * sb) * cl + ay * sl;
  want[2] = (z * cb + sz * sb) * cl + az * sl;
}

/** Where the point `u` (0..1) of a limb's free length is to be while its end holds something: from the opening in one bow to the thing, and round it. Into `want`. */
function heldAt(f: LimbFrame, u: number, root: number, reach: number): void {
  const { path, out, aim, by } = f;
  const k = Math.min(1, f.round > 0 ? u / LIMB.wrap : u);
  const bow = Math.max(f.bow, reach * 0.42);
  const near = Math.max(f.bow, reach * 0.3);
  const [a, b, c, d] = [(1 - k) ** 3, 3 * k * (1 - k) ** 2, 3 * k * k * (1 - k), k ** 3];
  const past = f.round > 0 ? Math.max(0, (u - LIMB.wrap) / (1 - LIMB.wrap)) : 0;
  const turn = past * 4.6;
  const r = f.round * Math.min(1, past * 3);
  const level = Math.sqrt(by[0] * by[0] + by[2] * by[2]) || 1;
  for (let i = 0; i < 3; i++) {
    const at = path[root + i];
    want[i] = a * at + b * (at + out[i] * bow) + (c + d) * aim[i] + c * by[i] * near;
  }
  want[0] += (r * Math.sin(turn) * by[2]) / level;
  want[1] += r * (Math.cos(turn) - 1);
  want[2] -= (r * Math.sin(turn) * by[0]) / level;
}

/** Metres of the way a limb goes to what it holds: its own length has to be that, or it is crumpled up between the two. */
export function wayTo(n: LimbNature, f: LimbFrame): number {
  const root = n.hidden * 3;
  const reach = Math.sqrt((f.aim[0] - f.path[root]) ** 2 + (f.aim[1] - f.path[root + 1]) ** 2 + (f.aim[2] - f.path[root + 2]) ** 2);
  let far = 0;
  let [x, y, z] = [f.path[root], f.path[root + 1], f.path[root + 2]];
  for (let i = 1; i <= 8; i++) {
    heldAt(f, (i / 8) * (f.round > 0 ? LIMB.wrap : 1), root, reach);
    far += Math.sqrt((want[0] - x) ** 2 + (want[1] - y) ** 2 + (want[2] - z) ** 2);
    [x, y, z] = [want[0], want[1], want[2]];
  }
  return far / (f.round > 0 ? LIMB.wrap : 1);
}

/** The way (x, y, z), `l` long, turned no more than `most` from the way (ox, oy, oz), which is 1 long: [x, y, z, how long that is]. */
function within(x: number, y: number, z: number, l: number, ox: number, oy: number, oz: number, most: number): [number, number, number, number] {
  const along = (x * ox + y * oy + z * oz) / l;
  const least = Math.cos(most);
  if (along >= least) return [x, y, z, l];
  const [sx, sy, sz] = [x / l - ox * along, y / l - oy * along, z / l - oz * along];
  const k = Math.sin(most) / (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1);
  return [ox * least + sx * k, oy * least + sy * k, oz * least + sz * k, 1];
}

/** Puts joint `i` out of whatever it is in. Whether it was in anything. */
function clear(s: LimbState, i: number, radius: number, f: LimbFrame): boolean {
  const { bodies, p } = s;
  const { wall } = f;
  const a = i * 3;
  let met = false;
  for (let b = 0; b < bodies.length; b += 8) {
    const ux = bodies[b + 4] - bodies[b];
    const uy = bodies[b + 5] - bodies[b + 1];
    const uz = bodies[b + 6] - bodies[b + 2];
    let t = ((p[a] - bodies[b]) * ux + (p[a + 1] - bodies[b + 1]) * uy + (p[a + 2] - bodies[b + 2]) * uz) / (ux * ux + uy * uy + uz * uz + 1e-9);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const x = p[a] - bodies[b] - ux * t;
    const y = p[a + 1] - bodies[b + 1] - uy * t;
    const z = p[a + 2] - bodies[b + 2] - uz * t;
    const r = bodies[b + 3] + (bodies[b + 7] - bodies[b + 3]) * t + radius;
    const d = Math.sqrt(x * x + y * y + z * z);
    if (d >= r || d < 1e-6) continue;
    p[a] += (x / d) * (r - d);
    p[a + 1] += (y / d) * (r - d);
    p[a + 2] += (z / d) * (r - d);
    met = true;
  }
  if (wall[0] || wall[2]) { // folded before a wall, and never in it
    const deep = wall[3] + radius - p[a] * wall[0] - p[a + 1] * wall[1] - p[a + 2] * wall[2];
    if (deep > 0) {
      for (let k = 0; k < 3; k++) p[a + k] += wall[k] * deep;
      met = true;
    }
  }
  const floor = f.floor + (p[a] - f.at[0]) * f.slope[0] + (p[a + 2] - f.at[1]) * f.slope[1];
  if (p[a + 1] >= floor + radius) return met;
  p[a + 1] = floor + radius;
  return true;
}

/** One step of `h` seconds, `u` of the way through a frame. Each piece swings on the one above it, and nothing runs back up: so nothing in it can feed itself. */
function substep(s: LimbState, n: LimbNature, f: LimbFrame, step: number, radius: readonly number[], h: number, u: number): void {
  const { p, v, before } = s;
  const joints = radius.length;
  const root = n.hidden * 3;
  const free = joints - n.hidden;
  let [px, py, pz] = [p[root], p[root + 1], p[root + 2]]; // where the joint above was
  for (let i = 0; i <= n.hidden * 3 + 2; i++) p[i] = before[i] + (f.path[i] - before[i]) * u;
  // how fast the joint above goes, and by how much that has changed
  let [gx, gy, gz] = [(p[root] - px) / h, (p[root + 1] - py) / h, (p[root + 2] - pz) / h];
  let [jx, jy, jz] = [gx - v[root], gy - v[root + 1], gz - v[root + 2]];
  [v[root], v[root + 1], v[root + 2]] = [gx, gy, gz];
  const reach = f.hold > 0 ? Math.sqrt((f.aim[0] - f.path[root]) ** 2 + (f.aim[1] - f.path[root + 1]) ** 2 + (f.aim[2] - f.path[root + 2]) ** 2) : 0;
  const lag = LIMB.lag * (1 - 0.6 * f.tense) * (1 - f.hold);
  for (let i = n.hidden + 1; i <= joints; i++) {
    const [a, b, down] = [i * 3, i * 3 - 3, i - n.hidden - 1];
    // its piece, as it lay: from the joint above it, and how fast it turned on that (`v`)
    const [qx, qy, qz] = [p[a] - px, p[a + 1] - py, p[a + 2] - pz];
    [px, py, pz] = [p[a], p[a + 1], p[a + 2]];
    shapeAt(n, f, (down + 0.5) / free, s.clock);
    let g = n.firm * LIMB.loose ** down * (1 + f.tense) * (1 - 0.93 * f.limp);
    let c = 2 * LIMB.ease * Math.sqrt(g) * (1 + 1.2 * f.tense) + 3 * f.limp;
    let [wx, wy, wz] = [want[0] * step, want[1] * step, want[2] * step];
    if (f.hold > 0) { // drawn to its place on the way to what it holds
      heldAt(f, (down + 1) / free, root, reach);
      wx += (want[0] - p[b] - wx) * f.hold;
      wy += (want[1] - p[b + 1] - wy) * f.hold;
      wz += (want[2] - p[b + 2] - wz) * f.hold;
      const held = LIMB.held * f.sudden;
      g += (held - g) * f.hold;
      c += (2 * Math.sqrt(held) - c) * f.hold;
    }
    // it is left behind by what the joint above it does of a sudden, and held back by the air
    const [ax, ay, az] = [gx + v[a], gy + v[a + 1], gz + v[a + 2]];
    const air = (LIMB.air[0] + LIMB.air[1] * Math.sqrt(ax * ax + ay * ay + az * az)) * (1 - f.hold);
    let vx = v[a] - lag * jx + h * (g * (wx - qx) - c * v[a] - air * ax);
    let vy = v[a + 1] - lag * jy + h * (g * (wy - qy) - c * v[a + 1] - air * ay - LIMB.sag * (1 - f.hold) - 8 * f.limp);
    let vz = v[a + 2] - lag * jz + h * (g * (wz - qz) - c * v[a + 2] - air * az);
    let [x, y, z] = [qx + h * vx, qy + h * vy, qz + h * vz];
    let l = Math.sqrt(x * x + y * y + z * z) || 1;
    if (down < LIMB.narrow.length) [x, y, z, l] = within(x, y, z, l, f.out[0], f.out[1], f.out[2], LIMB.narrow[down]); // the first pieces keep to the opening they came out of
    p[a] = p[b] + (x / l) * step;
    p[a + 1] = p[b + 1] + (y / l) * step;
    p[a + 2] = p[b + 2] + (z / l) * step;
    const met = clear(s, i, radius[Math.min(joints - 1, i)], f);
    [x, y, z] = [p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]];
    l = Math.sqrt(x * x + y * y + z * z) || 1; // (put aside, it may have been drawn out: it keeps its length)
    if (down >= LIMB.narrow.length) { // it is flesh, and as thick as a wrist: it bends, and never folds
      const d = b - 3;
      [x, y, z, l] = within(x, y, z, l, (p[b] - p[d]) / step, (p[b + 1] - p[d + 1]) / step, (p[b + 2] - p[d + 2]) / step, LIMB.bend[0] + LIMB.bend[1] * (down / free));
    }
    p[a] = p[b] + (x / l) * step;
    p[a + 1] = p[b + 1] + (y / l) * step;
    p[a + 2] = p[b + 2] + (z / l) * step;
    // what it did turn; and whatever has kept it from its way may take speed from it, and never gives it any
    const most = Math.sqrt(vx * vx + vy * vy + vz * vz) * (met ? LIMB.rub : 1);
    [vx, vy, vz] = [(p[a] - p[b] - qx) / h, (p[a + 1] - p[b + 1] - qy) / h, (p[a + 2] - p[b + 2] - qz) / h];
    const fast = Math.sqrt(vx * vx + vy * vy + vz * vz);
    const k = fast > most ? most / fast : 1;
    [jx, jy, jz] = [jx + vx * k - v[a], jy + vy * k - v[a + 1], jz + vz * k - v[a + 2]];
    [v[a], v[a + 1], v[a + 2]] = [vx * k, vy * k, vz * k];
    [gx, gy, gz] = [gx + v[a], gy + v[a + 1], gz + v[a + 2]];
  }
}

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
    for (let i = 0; i < LIMB.settle * 60; i++) substep(s, n, f, step, radius, 1 / 60, 1);
    return;
  }
  if (dt <= 0) { // a blow's stop holds it as it is; but he settles by a few centimetres even then, and it goes with him
    const [x, y, z] = [f.path[root] - s.before[root], f.path[root + 1] - s.before[root + 1], f.path[root + 2] - s.before[root + 2]];
    for (let i = 0; i < s.p.length; i += 3) {
      s.p[i] += x;
      s.p[i + 1] += y;
      s.p[i + 2] += z;
    }
    for (let i = 0; i < root + 3; i++) s.p[i] = s.before[i] = f.path[i];
    s.bodies.set(f.bodies);
    return;
  }
  const steps = Math.max(1, Math.ceil(dt * LIMB.hz - 1e-6));
  for (let k = 1; k <= steps; k++) {
    s.clock += (dt / steps) * f.quick;
    for (let i = 0; i < s.bodies.length; i++) s.bodies[i] += (f.bodies[i] - s.bodies[i]) / (steps - k + 1);
    substep(s, n, f, step, radius, dt / steps, k / steps);
  }
  s.before.set(f.path);
}
