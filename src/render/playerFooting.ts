/**
 * Where his boots stand (2026-12-23; numbers and why in data/gaitTuning.ts `FOOTING`). His clips have his boots where his root is, and the simulation starts him, turns him and stops
 * him at once: so as he kept his face to a foe that went round him his boots turned under him on the ground, a start drew the boot he stood on after him, and a stop slid them both in
 * beneath him. Here each boot is kept in the world. While he goes, one that is down stays where it was set down, turned as it was, as he turns and gathers pace over it, and is back on
 * its stride once it is lifted. While he stands, one too far from its place, or turned too far from it, is picked up and set down there, one and then the other. His body has weight
 * besides: carried on as he is stopped, left behind as he sets off, his knees giving over the boot that stops him and his hips following his boots about.
 *
 * It reads a body and writes it (playerRig.ts), before the ground is put under it; and the legs are solved last of all (`standFast`), from his hips as the easing between two poses has
 * them (poseBlend.ts), so the boots are where they stand whatever is laid over the rest of him. One `Footing` to a figure. Pure but for the joints `standFast` sets.
 */

import * as THREE from 'three';
import { wrapAngle } from '../core/geom';
import { FOOTING as F } from '../data/gaitTuning';
import type { Figure } from './figures';
import { BALL, BOOT, copyLeg, newBody, reachBoots, reachIn, setLegs, strains, type BodyPose, type LegPose } from './playerRig';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

/** A boot in the world: where its ball is (`y` over the floor his clips are made on), how it is turned from upright, and its toes. */
interface Place {
  x: number;
  y: number;
  z: number;
  q: THREE.Quaternion;
  toe: number;
}

interface Boot {
  at: Place; // as it was last drawn...
  v: THREE.Vector3; // ...and how fast it was going, m/s
  held: boolean; // it stands where it was set down: here, turned so
  x: number;
  z: number;
  yaw: number;
  loose: boolean; // it was let go before its stride had done with it, and is not held again until that has lifted it
  spent: boolean; // its stride has done with it: it is not held again until it is before him (as he slows, a boot just lifted behind him is down again in the longer step of a walk)
  step: number; // 0 to 1 through a step he takes standing, -1 when it takes none; how long that is, how high, and where it is to come down off its place (the way he was going; a turn he is making)
  span: number;
  lift: number;
  on: { x: number; z: number; turn: number };
  rest: number; // seconds it has stood
  /** What is left of the difference between where it was and where it goes: `p` metres and `q` a turn, going at `v`, `t` seconds into the `span` it has. */
  off: { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; toe: number; t: number; span: number };
}

export interface Footing {
  was: 'nowhere' | 'carried' | 'moving'; // the last frame he was drawn: not known, standing or going, or in a move
  standing: boolean;
  settling: boolean; // he has just come to a stand: his boots are brought up nearer than they would be
  dt: number;
  x: number; // his root now, and the way he faces
  z: number;
  yaw: number;
  spin: number; // radians a second he turns, steadied
  vx: number; // his pace over the ground, m/s...
  vz: number;
  before: { x: number; z: number }; // ...what it was the frame before, and the most it was of late
  fast: number;
  boots: readonly [Boot, Boot]; // right, left
  carry: { x: number; z: number; vx: number; vz: number }; // his body off his root, metres in the world
  give: { y: number; v: number };
  over: { x: number; z: number; turn: number }; // his hips after his boots
  laid: { on: boolean; go: number; ground: boolean; legs: readonly [LegPose, LegPose] }; // his boots as they stand on the ground this frame
}

const newPlace = (): Place => ({ x: 0, y: 0, z: 0, q: new THREE.Quaternion(), toe: 0 });
const newBoot = (): Boot => ({
  at: newPlace(), v: new THREE.Vector3(), held: false, x: 0, z: 0, yaw: 0, loose: false, spent: false, step: -1, span: 1, lift: 0, on: { x: 0, z: 0, turn: 0 }, rest: 0,
  off: { p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), toe: 0, t: 0, span: 0 },
});
export const newFooting = (): Footing => ({
  was: 'nowhere', standing: true, settling: false, dt: 0, x: 0, z: 0, yaw: 0, spin: 0, vx: 0, vz: 0, before: { x: 0, z: 0 }, fast: 0, boots: [newBoot(), newBoot()],
  carry: { x: 0, z: 0, vx: 0, vz: 0 }, give: { y: 0, v: 0 }, over: { x: 0, z: 0, turn: 0 },
  laid: { on: false, go: 0, ground: false, legs: newBody().legs },
});

const [X, NONE] = [new THREE.Vector3(1, 0, 0), new THREE.Quaternion()];
const [v, qa, qb] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion()];
const FLOOR = BOOT.ground; // the ball of a boot that stands is so high over his root
const about = (yaw: number, out: THREE.Quaternion): THREE.Quaternion => out.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2));
const headingOf = (q: THREE.Quaternion): number => (v.set(0, 0, 1).applyQuaternion(q), Math.atan2(v.x, v.z));

/** What he was doing is no guide to where he is now: set down elsewhere, in a scene, in the saddle, in the air. His boots are in their places when he is next seen to stand. */
export function forget(f: Footing): void {
  f.was = 'nowhere';
  f.laid.on = false;
}

/** Where he is drawn now, his root and the way he faces, `dt` seconds on. Said before he is posed. */
export function goTo(f: Footing, dt: number, x: number, z: number, yaw: number): void {
  if (Math.hypot(x - f.x, z - f.z) > 1.2) forget(f);
  const known = f.was !== 'nowhere' && dt > 0;
  const turned = wrapAngle(yaw - f.yaw);
  f.spin = known ? lerp(f.spin, turned / dt, 1 - Math.exp(-dt * 20)) : 0;
  const [vx, vz] = known ? [(x - f.x) / dt, (z - f.z) / dt] : dt > 0 ? [0, 0] : [f.vx, f.vz];
  [f.before.x, f.before.z] = [f.vx, f.vz];
  f.fast = Math.max(Math.hypot(vx, vz), f.fast * Math.exp(-dt * 3));
  const change = Math.hypot(vx - f.vx, vz - f.vz);
  if (f.was === 'carried' && change < F.carry.journey) {
    const share = Math.hypot(vx, vz) < Math.hypot(f.vx, f.vz) ? F.carry.slowed : F.carry.share;
    f.carry.vx -= share * (vx - f.vx);
    f.carry.vz -= share * (vz - f.vz);
  }
  [f.dt, f.x, f.z, f.yaw, f.vx, f.vz] = [dt, x, z, yaw, vx, vz];
  f.laid.on = false;
}

/** A leg's boot, in the world. */
function seen(l: LegPose, f: Footing, out: Place): Place {
  v.copy(BALL).applyQuaternion(l.foot).add(l.ankle);
  const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
  [out.x, out.y, out.z, out.toe] = [f.x + v.x * c + v.z * s, v.y, f.z - v.x * s + v.z * c, l.toe];
  about(f.yaw, out.q).multiply(l.foot);
  return out;
}

/** A leg given its boot back from the world, its knee turned part of the way with it. */
function given(l: LegPose, p: Place, turned: number, f: Footing): void {
  const [s, c, x, z] = [Math.sin(f.yaw), Math.cos(f.yaw), p.x - f.x, p.z - f.z];
  about(-f.yaw, l.foot).multiply(p.q);
  v.copy(BALL).applyQuaternion(l.foot);
  l.ankle.set(x * c - z * s - v.x, p.y - v.y, x * s + z * c - v.z);
  l.toe = p.toe;
  l.knee.applyQuaternion(about(0.55 * turned, qa));
}

/** The boot is to be at `to` from now on, and comes there from where it was in `span` seconds, going on as it was at first (`v`, m/s). */
function ease(b: Boot, to: Place, span: number, speed?: THREE.Vector3): void {
  const o = b.off;
  o.p.set(b.at.x - to.x, b.at.y - to.y, b.at.z - to.z);
  if (speed) o.v.copy(speed);
  else o.v.set(0, 0, 0);
  o.q.copy(b.at.q).multiply(qa.copy(to.q).invert());
  if (o.q.w < 0) o.q.set(-o.q.x, -o.q.y, -o.q.z, -o.q.w);
  [o.toe, o.t, o.span] = [b.at.toe - to.toe, 0, span];
}

/** The boot drawn: at `to`, but for what is left of where it was, and (`most`, m/s) no quicker over the ground than a leg swings. */
function draw(b: Boot, to: Place, dt: number, most = Infinity): void {
  const o = b.off;
  const [x, y, z] = [b.at.x, b.at.y, b.at.z];
  o.t += dt;
  const u = o.span > 0 ? Math.min(1, o.t / o.span) : 1;
  const rest = 1 - u * u * u * (10 - 15 * u + 6 * u * u); // from all of it to none, with no jerk at either end
  const on = (u - u * u * u * (6 - 8 * u + 3 * u * u)) * o.span; // where the speed it had takes it, and back
  b.at.x = to.x + o.p.x * rest + o.v.x * on;
  b.at.y = to.y + o.p.y * rest + o.v.y * on;
  b.at.z = to.z + o.p.z * rest + o.v.z * on;
  const far = Math.hypot(b.at.x - x, b.at.z - z);
  if (far > most * dt && dt > 0) (b.at.x = x + ((b.at.x - x) * most * dt) / far, b.at.z = z + ((b.at.z - z) * most * dt) / far);
  b.at.q.copy(qb.copy(NONE).slerp(o.q, rest).multiply(to.q));
  b.at.toe = to.toe + o.toe * rest;
  if (dt > 0) b.v.set((b.at.x - x) / dt, (b.at.y - y) / dt, (b.at.z - z) / dt);
}

/** The boot stands where it is drawn now. */
function hold(b: Boot): void {
  [b.held, b.loose, b.spent, b.step, b.rest] = [true, false, false, -1, 0];
  [b.x, b.z, b.yaw] = [b.at.x, b.at.z, headingOf(b.at.q)];
}

const goal = newPlace();
/** `to` where a boot that is held stands, and turned as it is; the rest of it the pose's. */
function stood(b: Boot, to: Place): Place {
  goal.q.copy(about(wrapAngle(b.yaw - headingOf(to.q)), qa)).multiply(to.q);
  [goal.x, goal.y, goal.z, goal.toe] = [b.x, to.y, b.z, to.toe];
  return goal;
}

/** Where a step comes down: his boot's place in the pose, off it by `on` and turned about him by the turn he is making. */
function bound(b: Boot, to: Place, f: Footing): Place {
  const [s, c, x, z] = [Math.sin(b.on.turn), Math.cos(b.on.turn), to.x - f.x, to.z - f.z];
  goal.q.copy(about(b.on.turn, qa)).multiply(to.q);
  [goal.x, goal.y, goal.z, goal.toe] = [f.x + x * c + z * s + b.on.x, to.y, f.z - x * s + z * c + b.on.z, to.toe];
  return goal;
}

/** How far a boot stands off its place: metres, and radians. */
const offBy = (b: Boot, to: Place): { off: number; yaw: number } => ({ off: Math.hypot(b.at.x - to.x, b.at.z - to.z), yaw: Math.abs(wrapAngle(headingOf(b.at.q) - headingOf(to.q))) });

function setOff(b: Boot, span: number, lift: number): void {
  [b.held, b.loose, b.step, b.span, b.lift] = [false, false, 0, span, lift];
}

const RESTED = 0.05; // seconds a boot stands before it is picked up again
const PLACES = [newPlace(), newPlace()] as const;
const speed = new THREE.Vector3();

/** He has come to a stand, from his stride or a move: a boot in the air comes down, a little on in the way he was going, and stops him; one that is down stands. */
function stopped(f: Footing, pace: { x: number; z: number }): void {
  const went = Math.hypot(pace.x, pace.z);
  const [wx, wz] = went > 0.05 ? [pace.x / went, pace.z / went] : [0, 0];
  f.boots.forEach((b, i) => {
    const to = PLACES[i];
    const { off, yaw } = offBy(b, to);
    if (b.at.y - FLOOR <= F.up && Math.hypot(b.v.x, b.v.z) < 1.2) {
      hold(b);
      return ease(b, stood(b, to), F.stop.seconds[1]);
    }
    const far = clamp((off + 0.3 * yaw) / 0.5, 0, 1);
    const span = lerp(...F.stop.seconds, far);
    const along = (b.at.x - to.x) * wx + (b.at.z - to.z) * wz; // how far on of its place it is already...
    const lead = 0.4 * span * (b.v.x * wx + b.v.z * wz); // ...and by how much more, going as it goes: it is not drawn back as it comes down
    const most = Math.max(along + 0.05, F.stop.reach - (to.x - f.x) * wx - (to.z - f.z) * wz);
    const ahead = went > 1 ? Math.max(Math.min(F.stop.most, F.stop.brake * went), Math.min(along + lead, most)) : 0;
    [b.on.x, b.on.z, b.on.turn] = [wx * ahead, wz * ahead, 0];
    setOff(b, span, Math.max(0, 0.03 - (b.at.y - FLOOR)));
    const land = bound(b, to, f);
    speed.copy(b.v);
    const on = 0.8 * went - (speed.x * wx + speed.z * wz);
    if (on > 0 && along < 0) (speed.x += on * wx, (speed.z += on * wz)); // (one that has just left the ground behind him is thrown forward)
    const left = Math.hypot(b.at.x - land.x, b.at.z - land.z);
    const slow = (2.4 * left) / b.span; // (it slows into its place, and does not go by it)
    const fast = Math.hypot(speed.x, speed.z);
    if (fast > slow) (speed.x *= slow / fast, (speed.z *= slow / fast));
    speed.y = clamp(speed.y, -1, 0.2);
    ease(b, land, b.span, speed);
  });
  f.settling = true;
}

/** Whether a boot should be brought to its place, and which: the one that is furthest off. The other must be down, or as good as down when he is far round. */
function steps(f: Footing): void {
  const limit = f.settling ? F.stop : F.turn;
  let [most, next, far] = [1, -1, 0];
  f.boots.forEach((b, i) => {
    if (!b.held || b.rest < RESTED) return;
    const { off, yaw } = offBy(b, PLACES[i]);
    const inside = f.spin * (i ? 1 : -1) > 0.4 ? 1.15 : 1; // the boot on the side he turns to goes first
    const need = Math.max(off / limit.off, yaw / limit.yaw) * inside;
    if (need > most) [most, next, far] = [need, i, clamp(Math.max(off / F.turn.great.off, yaw / F.turn.great.yaw), 0, 1)];
  });
  const other = next < 0 ? undefined : f.boots[1 - next];
  if (!other) {
    if (f.boots.every((b) => b.held && b.rest >= RESTED)) f.settling = false;
    return;
  }
  if (!other.held && other.step < lerp(0.9, 0.55, far)) return;
  const b = f.boots[next];
  [b.on.x, b.on.z, b.on.turn] = [0, 0, clamp(f.spin * F.turn.lead, -F.turn.leads, F.turn.leads)];
  setOff(b, f.settling ? lerp(F.stop.up, F.turn.seconds[1], far * 0.6) : lerp(...F.turn.seconds, far), F.turn.lift * lerp(0.75, 1.15, far));
  ease(b, bound(b, PLACES[next], f), b.span);
}

/** A boot on its way goes round the one he stands on. */
function goRound(b: Boot, other: Boot): void {
  const [x, z] = [b.at.x - other.at.x, b.at.z - other.at.z];
  const d = Math.hypot(x, z);
  if (d >= F.apart || d < 1e-4) return;
  b.at.x += (x / d) * (F.apart - d);
  b.at.z += (z / d) * (F.apart - d);
}

/** A step as he stands, `u` of the way through it: how it is carried over the ground, up on its ball as it leaves it and heel first as it comes down. */
function carried(b: Boot, to: Place): void {
  const u = b.step;
  const arc = Math.sin(Math.PI * Math.min(1, u ** 0.85));
  to.y += b.lift * arc;
  const tip = b.lift > 0 ? (b.lift / F.turn.lift) * (F.heel * Math.sin(Math.PI * clamp(u / 0.55, 0, 1)) - F.toe * Math.sin(Math.PI * clamp((u - 0.55) / 0.45, 0, 1))) : 0;
  if (tip) to.q.multiply(qa.setFromAxisAngle(X, tip));
}

/** One he has left too far behind him comes along: picked up, and set down on its stride. */
function along(b: Boot, to: Place): void {
  [b.held, b.loose, b.lift] = [false, true, F.along.lift];
  ease(b, to, F.along.seconds);
}

/** While he goes: a boot his stride has down is held, one it lifts is let go, and one he has left too far behind him comes along. */
function stride(b: Boot, to: Place, fresh: boolean, f: Footing): Place {
  const up = to.y - FLOOR;
  if ((to.x - f.x) * f.vx + (to.z - f.z) * f.vz > 0) b.spent = false;
  if (b.step >= 0) (setOff(b, b.span, 0), (b.step = -1), ease(b, to, F.along.seconds));
  b.lift = b.loose ? b.lift : 0;
  if (b.held) {
    if (up > F.up) {
      [b.held, b.spent] = [false, true];
      ease(b, to, F.swing);
      return to;
    }
    if (Math.hypot(b.x - to.x, b.z - to.z) > F.most.off) {
      along(b, to);
      return to;
    }
    const heading = headingOf(to.q);
    b.yaw = heading + clamp(wrapAngle(b.yaw - heading), -F.most.turn, F.most.turn); // (further round than that he turns on the ball of it)
    const at = stood(b, to);
    if (fresh) ease(b, at, F.along.seconds);
    return at;
  }
  if (up > F.up) b.loose = false;
  if (fresh) ease(b, to, F.along.seconds);
  return to;
}

/** His body behind his root or before it, his knees' give, and his hips after his boots: laid on what is above his boots. */
function weigh(b: BodyPose, f: Footing): void {
  const { dt } = f;
  const [k, g] = [F.carry.rate, F.give.rate];
  const fade = Math.exp(-k * dt);
  for (const [at, going] of [['x', 'vx'], ['z', 'vz']] as const) {
    const push = (f.carry[going] + k * f.carry[at]) * dt;
    [f.carry[at], f.carry[going]] = [(f.carry[at] + push) * fade, (f.carry[going] - k * push) * fade];
  }
  const sink = (f.give.v + g * f.give.y) * dt;
  [f.give.y, f.give.v] = [(f.give.y + sink) * Math.exp(-g * dt), (f.give.v - g * sink) * Math.exp(-g * dt)];
  let [x, z, turn] = [0, 0, 0];
  let [sx, sz, sy] = [0, 0, 0];
  f.boots.forEach((boot, i) => {
    const to = PLACES[i];
    turn += 0.5 * wrapAngle(headingOf(boot.at.q) - headingOf(to.q));
    if (!f.standing) return;
    x += 0.5 * (boot.at.x - to.x);
    z += 0.5 * (boot.at.z - to.z);
    if (boot.step < 0) return;
    const other = f.boots[1 - i];
    const d = Math.hypot(other.at.x - boot.at.x, other.at.z - boot.at.z) || 1;
    const on = Math.sin(Math.PI * clamp(boot.step, 0, 1)) * Math.min(1, boot.lift / F.turn.lift);
    sx += (F.shift.side * on * (other.at.x - boot.at.x)) / d;
    sz += (F.shift.side * on * (other.at.z - boot.at.z)) / d;
    sy -= F.shift.down * on;
  });
  const ease1 = 1 - Math.exp(-F.over.rate * dt);
  f.over.x += (F.over.share * x - f.over.x) * ease1;
  f.over.z += (F.over.share * z - f.over.z) * ease1;
  f.over.turn += (clamp(f.standing ? turn : 0.4 * turn, -F.over.most, F.over.most) - f.over.turn) * ease1;
  const m = Math.hypot(f.carry.x, f.carry.z);
  const held = m > 1e-6 ? (F.carry.most * Math.tanh(m / F.carry.most)) / m : 0;
  const [wx, wz] = [f.carry.x * held + f.over.x + sx, f.carry.z * held + f.over.z + sz];
  const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
  b.hips.x += wx * c - wz * s;
  b.hips.z += wx * s + wz * c;
  b.hips.y += f.give.y + sy;
  b.body.premultiply(about(F.over.hips * f.over.turn, qa));
  b.torso.premultiply(about(F.over.waist * f.over.turn, qa));
}

/** His boots kept where they stand, for a pose of him standing (`standing`) or going, and his body over them. */
export function tread(b: BodyPose, f: Footing, standing: boolean): void {
  b.legs.forEach((l, i) => seen(l, f, PLACES[i]));
  const quick = F.quick.least + F.quick.by * f.fast;
  if (f.was === 'nowhere') {
    f.boots.forEach((boot, i) => {
      const { x, y, z, q, toe } = PLACES[i];
      [boot.at.x, boot.at.y, boot.at.z, boot.at.toe, boot.off.span] = [x, y, z, toe, 0];
      boot.at.q.copy(q);
      boot.v.set(0, 0, 0);
      if (y - FLOOR < F.down) hold(boot);
      else [boot.held, boot.loose, boot.step] = [false, false, -1];
    });
    Object.assign(f.carry, { x: 0, z: 0, vx: 0, vz: 0 });
    Object.assign(f.over, { x: 0, z: 0, turn: 0 });
    Object.assign(f.give, { y: 0, v: 0 });
    [f.settling, f.was, f.standing] = [false, 'carried', standing];
    return;
  }
  const fresh = f.was !== 'carried' || standing !== f.standing;
  if (f.was === 'moving') (Object.assign(f.carry, { x: 0, z: 0, vx: 0, vz: 0 }), Object.assign(f.over, { x: 0, z: 0, turn: 0 }), Object.assign(f.give, { y: 0, v: 0 }));
  if (fresh && standing) {
    const { x: px, z: pz } = f.was === 'carried' ? f.before : { x: 0, z: 0 }; // (the pace he has just lost)
    stopped(f, { x: px, z: pz });
    f.give.v -= F.give.push * Math.hypot(px, pz);
  }
  [f.was, f.standing] = ['carried', standing];
  if (standing) steps(f);
  f.boots.forEach((boot, i) => {
    const to = PLACES[i];
    if (standing) {
      if (boot.step >= 0) {
        boot.step += f.dt / boot.span;
        if (boot.step >= 1) {
          draw(boot, bound(boot, to, f), f.dt);
          hold(boot);
          ease(boot, stood(boot, to), 0);
          return;
        }
        const at = bound(boot, to, f);
        carried(boot, at);
        const [x, z] = [at.x, at.z];
        draw(boot, at, f.dt, quick);
        goRound(boot, f.boots[1 - i]);
        const far = Math.max(0, Math.hypot(boot.at.x - x, boot.at.z - z) - 0.01);
        boot.at.y = Math.max(boot.at.y, FLOOR + Math.min(F.clear.most, F.clear.by * far) * smoothstep(boot.step, 0, 0.35)); // (it is not set down before it is where it goes)
        return;
      }
      const up = to.y - FLOOR;
      if (boot.held && up > F.up) (([boot.held, boot.loose] = [false, false]), ease(boot, to, F.swing)); // (his stance itself changes: the boots are stepped into it, playerRig.ts `stepInto`)
      if (boot.held) {
        boot.rest += f.dt;
        draw(boot, stood(boot, to), f.dt);
      } else {
        draw(boot, to, f.dt);
        if (up < F.down) (hold(boot), ease(boot, stood(boot, to), 0.1));
      }
      return;
    }
    const at = stride(boot, to, fresh, f);
    if (boot.lift > 0) at.y += boot.lift * Math.sin(Math.PI * Math.min(1, boot.off.t / Math.max(boot.off.span, 1e-3)));
    draw(boot, at, f.dt, boot.held ? Infinity : quick);
    if (boot.held) boot.rest += f.dt;
    else if (!boot.loose && !boot.spent && to.y - FLOOR < F.down) (hold(boot), ease(boot, stood(boot, to), 0.1));
  });
  weigh(b, f);
  const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
  b.legs.forEach((l, i) => {
    const boot = f.boots[i];
    const { at } = boot;
    given(l, at, wrapAngle(headingOf(at.q) - headingOf(PLACES[i].q)), f);
    if (boot.held && !standing && strains(b, i as 0 | 1) > F.most.draws) along(boot, PLACES[i]); // (he goes on, and does not go down for it)
    l.aloft = !boot.held && !standing;
    const by = l.aloft ? reachIn(b, i as 0 | 1) : null;
    if (by) [at.x, at.y, at.z] = [at.x + by.x * c + by.z * s, at.y + by.y, at.z - by.x * s + by.z * c]; // (and that is where it is, to go on from and to be set down)
  });
}

/** His boots as a move has them: where he comes to a stand, or sets off, from. */
export function noteBoots(b: BodyPose, f: Footing): void {
  const known = f.was !== 'nowhere' && f.dt > 0;
  f.boots.forEach((boot, i) => {
    const { x, y, z } = boot.at;
    seen(b.legs[i], f, boot.at);
    if (known) boot.v.set((boot.at.x - x) / f.dt, (boot.at.y - y) / f.dt, (boot.at.z - z) / f.dt);
    else boot.v.set(0, 0, 0);
    [boot.held, boot.loose, boot.step, boot.off.span] = [false, false, -1, 0];
  });
  f.was = 'moving';
}

/** His boots as they stand on the ground, kept for `standFast`: `go` of the way into his stride. */
export function keepBoots(b: BodyPose, f: Footing, go: number, ground: boolean): void {
  b.legs.forEach((l, i) => copyLeg(l, f.laid.legs[i]));
  [f.laid.on, f.laid.go, f.laid.ground] = [true, go, ground];
}

const whole = newBody();

/** His legs solved from where his hips now are to where his boots stand: the last thing done to his pose. */
export function standFast(fig: Figure, f: Footing): void {
  if (!f.laid.on) return;
  whole.hips.copy(fig.body.position);
  whole.body.copy(fig.body.quaternion);
  whole.legs.forEach((l, i) => copyLeg(f.laid.legs[i], l));
  reachBoots(whole, f.laid.ground, f.laid.go);
  fig.body.position.copy(whole.hips);
  setLegs(fig, whole);
}
