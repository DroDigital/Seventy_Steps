/**
 * How a modelled rig rides (docs/MOUNTS.md): its two axles go over the land and the road's own unevenness as their wheels meet it,
 * the hind wheels over what the fore wheels met a wheelbase before, and the body rides on its springs above them, late, rocking and
 * settling. Pure numbers; chariotModel.ts and carModel.ts pose the models by them.
 */

export interface RigSpec {
  /** The wheels' places in the mount's frame: half the track, how far ahead, the radius (tools/mounts/bake_wagon.py, bake_car.py). */
  fore: { x: number; z: number; radius: number };
  hind: { x: number; z: number; radius: number };
  hz: number; // the body on its springs
  damping: number; // of critical: leaf springs rub a little and no more
  travel: number; // metres they give before the axle meets the body
  road: number; // metres a wheel is lifted by the road's unevenness
  stone: number; // and by the odd stone
  stones: number; // metres from one stone to the next, more or less, under each wheel's track
  dive: number; // radians it dips for each m/s² it is slowed by
  lean: number; // radians it leans out of a turn for each m/s² across it
  surge: number; // radians it nods at each pull of the horse
}
export const WAGON: Readonly<RigSpec> = Object.freeze({
  fore: Object.freeze({ x: 0.91, z: 0.52, radius: 0.51 }), hind: Object.freeze({ x: 0.96, z: -1.16, radius: 0.72 }),
  hz: 2.0, damping: 0.2, travel: 0.05, road: 0.0075, stone: 0.02, stones: 9.5, dive: 0.0042, lean: 0.0065, surge: 0.0035,
});
/** The car's dive, its squat and its lean are automobileMotion.ts's, with its gears and its engine: the springs here have the road alone. */
export const CAR: Readonly<RigSpec> = Object.freeze({
  fore: Object.freeze({ x: 0.713, z: 1.254, radius: 0.457 }), hind: Object.freeze({ x: 0.713, z: -1.148, radius: 0.457 }),
  hz: 2.3, damping: 0.3, travel: 0.045, road: 0.006, stone: 0.017, stones: 11, dive: 0, lean: 0, surge: 0,
});

/**
 * Radians a rig that comes round at `yaw` rad/s hangs back from the way its middle goes, so that its hind wheels roll and do not slide:
 * they are `behind` metres back, and follow. Nothing at a stand.
 */
export function trailing(speed: number, yaw: number, behind: number): number {
  return Math.min(1, speed / 2) * Math.atan2(behind * yaw, Math.max(speed, 3));
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** The stone in the `cell`th stretch of `side`'s track: how many metres along it lies, and how high it stands of the rig's own (0.4..1). */
function stoneOf(rig: Readonly<RigSpec>, cell: number, side: number): { at: number; high: number } {
  return { at: (cell + 0.2 + 0.6 * hash(cell * 2 + side) - (side > 0 ? 0 : 0.43)) * rig.stones, high: 0.4 + 0.6 * hash(cell * 3 + side + 7) };
}
const cellOf = (rig: Readonly<RigSpec>, d: number, side: number): number => Math.floor(d / rig.stones + (side > 0 ? 0 : 0.43));

/** How high (0.4..1) the stone is that a wheel on `side` goes over between `from` and `to` metres, or 0: what the ear is told of the very stones `roadLift` lifts the picture by. */
export function stoneMet(rig: Readonly<RigSpec>, from: number, to: number, side: number): number {
  for (let cell = cellOf(rig, from, side); cell <= cellOf(rig, to, side); cell++) {
    const { at, high } = stoneOf(rig, cell, side);
    if (at > from && at <= to) return high;
  }
  return 0;
}

/** Metres the road lifts a wheel that has rolled `d` metres on `side` (1 left, -1 right): the same place lifts whatever passes it alike. */
export function roadLift(rig: Readonly<RigSpec>, d: number, side: number): number {
  const s = side > 0 ? 0 : 2.4;
  const rough = Math.sin(d * 3.1 + s) * 0.45 + Math.sin(d * 7.3 + s * 1.9) * 0.35 + Math.sin(d * 12.7 + s * 3.1) * 0.2;
  const { at, high } = stoneOf(rig, cellOf(rig, d, side), side);
  return rig.road * rough + rig.stone * high * Math.exp(-(((d - at) / 0.15) ** 2));
}

export interface RigRide {
  dt: number;
  /** Metres gone (the middle of the rig), and the metres a second it goes at now. */
  distance: number;
  speed: number;
  /** Radians a second it comes round at, to the left positive. */
  yaw: number;
  /** Gait cycles ridden: the horse's pull comes and goes with its stride. */
  cycle: number;
  /** The land under each wheel, metres from the rig's own height. */
  land: { fl: number; fr: number; hl: number; hr: number };
}
export interface RigPose {
  /** The box: metres up, radians nose down, radians tipped (its left side up). */
  heave: number; pitch: number; roll: number;
  fore: { y: number; roll: number };
  hind: { y: number; roll: number };
  /** Radians each wheel has turned. */
  spin: { fl: number; fr: number; hl: number; hr: number };
  /** Radians the singletree is drawn about: the near shoulder's pull, then the off one's. */
  tree: number;
}
interface Sprung { at: number; v: number }
export interface RigMotion { readonly rig: Readonly<RigSpec>; accel: number; speed: number; last: number; heave: Sprung; pitch: Sprung; roll: Sprung; pose: RigPose }

export const createRigMotion = (rig: Readonly<RigSpec>): RigMotion => ({
  rig, accel: 0, speed: 0, last: Number.NaN, heave: { at: 0, v: 0 }, pitch: { at: 0, v: 0 }, roll: { at: 0, v: 0 },
  pose: { heave: 0, pitch: 0, roll: 0, fore: { y: 0, roll: 0 }, hind: { y: 0, roll: 0 }, spin: { fl: 0, fr: 0, hl: 0, hr: 0 }, tree: 0 },
});

function give(rig: Readonly<RigSpec>, s: Sprung, target: number, h: number, most: number): void {
  const w = 2 * Math.PI * rig.hz;
  s.v += (-w * w * (s.at - target) - 2 * rig.damping * w * s.v) * h;
  s.at += s.v * h;
  const off = s.at - target;
  if (Math.abs(off) > most) { s.at = target + Math.sign(off) * most; s.v *= 0.3; }
}

export function stepRig(m: RigMotion, r: RigRide): RigPose {
  const { rig } = m;
  const base = rig.fore.z - rig.hind.z;
  const dt = clamp(r.dt, 0, 0.1);
  const p = m.pose;
  if (dt > 0) m.accel += (clamp((r.speed - m.speed) / dt, -18, 12) - m.accel) * Math.min(1, dt * 9);
  m.speed = r.speed;
  const going = clamp(r.speed / 1.5, 0, 1);
  const fresh = Number.isNaN(m.last);
  if (fresh) m.last = r.distance;
  let gone = r.distance - m.last;
  if (Math.abs(gone) > 5) gone = 0; // the count came round
  const from = r.distance - gone;
  m.last = r.distance;
  const steps = Math.max(1, Math.ceil(dt * 240));
  const lateral = clamp(r.speed * r.yaw, -9, 9); // m/s² toward the left
  for (let i = 1; i <= steps; i++) {
    const d = from + (gone * i) / steps;
    // how high each wheel's foot stands: the land, and the road over it (a wheel at rest stands where it stopped)
    const fl = r.land.fl + roadLift(rig, d + base, 1), fr = r.land.fr + roadLift(rig, d + base, -1);
    const hl = r.land.hl + roadLift(rig, d, 1), hr = r.land.hr + roadLift(rig, d, -1);
    p.fore.y = (fl + fr) / 2;
    p.hind.y = (hl + hr) / 2;
    p.fore.roll = Math.atan2(fl - fr, rig.fore.x * 2);
    p.hind.roll = Math.atan2(hl - hr, rig.hind.x * 2);
    const surge = Math.sin(4 * Math.PI * r.cycle) * going;
    // the box is hung over the middle of its wheelbase; it dips as the horse sets back and leans out of a turn
    const heave = (p.fore.y + p.hind.y) / 2;
    const pitch = -Math.atan2(p.fore.y - p.hind.y, base) + clamp(-m.accel * rig.dive, -0.035, 0.05) + rig.surge * surge;
    const roll = (p.fore.roll + p.hind.roll) / 2 - lateral * rig.lean;
    if (fresh) { Object.assign(m.heave, { at: heave, v: 0 }); Object.assign(m.pitch, { at: pitch, v: 0 }); Object.assign(m.roll, { at: roll, v: 0 }); }
    if (!dt) break;
    give(rig, m.heave, heave, dt / steps, rig.travel);
    give(rig, m.pitch, pitch, dt / steps, 0.045);
    give(rig, m.roll, roll, dt / steps, 0.045);
  }
  p.heave = m.heave.at; p.pitch = m.pitch.at; p.roll = m.roll.at;
  // each wheel rolls its own way: the outer ones farther in a turn
  const turned = r.yaw * dt;
  for (const [key, w, side] of [['fl', rig.fore, 1], ['fr', rig.fore, -1], ['hl', rig.hind, 1], ['hr', rig.hind, -1]] as const) p.spin[key] = (p.spin[key] + (gone - turned * w.x * side) / w.radius) % (Math.PI * 2);
  p.tree += (0.075 * going * Math.sin(2 * Math.PI * r.cycle) - p.tree) * Math.min(1, dt * 12);
  return p;
}
