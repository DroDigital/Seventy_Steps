/**
 * One slain body, falling (docs/IMPACT.md §1): made in the pose and at the speed it had when the blow landed, its muscles holding
 * toward its own way of dying for a moment and giving way joint by joint, then only weight. What was cut off is the same body with one
 * joint the less. It says where each bone of the model is; who draws it is render/models/modelFallen.ts.
 */

import { CoefficientCombineRule, ColliderDesc, JointAxis, JointData, type ImpulseJoint, type RigidBody } from '@dimforge/rapier3d';
import { DOLL } from '../../data/dollTuning';
import { looseBody, type Fallen, type Thing } from './fallen';
import { cutAt, type DollBone, type DollPlan } from './dollPlan';
import type { KnockMatter } from './knocks';
import { alongY, conj, log, mul, norm, quatAt, rotate, type Q, type V } from './turns';

/** Every bone's turn (four numbers) and joint (three) in the world, as render/models/modelPose.ts leaves them. */
export interface BonePlaces { wq: Float32Array; wp: Float32Array }

export interface DollBirth {
  plan: DollPlan;
  bones: number; // the model's
  rest: (bone: number) => readonly [number, number, number]; // its joint in the rest pose
  now: BonePlaces;
  was?: BonePlaces; // as it was `dt` seconds before: how fast each part goes
  dt: number;
  scale: number;
  matter: KnockMatter;
  gone?: (bone: number) => boolean; // cut from it before
  /** The turns of its own way of dying, `t` seconds after (four numbers a bone, each against its parent bone), if it has one. */
  dying?: (t: number) => Float32Array | null;
  ground: (x: number, z: number) => number;
  /** The parent of each bone. */
  parent: (bone: number) => number;
}

export interface Doll extends Thing {
  readonly plan: DollPlan;
  readonly age: number;
  /** Every bone's place now, into `out`: `side` 0 the body, 1 what was cut from it (each with the other's bones held stiff to the cut). */
  places(out: BonePlaces, side?: 0 | 1): void;
  /** Lets go of the bones `below` (a cut through the joint they hang by); false if nothing of them is a body, or they hang from nothing. */
  cut(below: ReadonlySet<number>): boolean;
  /** A blow of `push` newton-seconds along `dir` (unit) at `at`, on the part `bone` rides on; `limp`: what of its muscles are left. */
  strike(bone: number, at: V, dir: V, push: number): void;
  /** The muscles of the part `bone` rides on, or of all of it, are down to `share`. */
  slack(share: number, bone?: number): void;
  readonly still: boolean;
  readonly severed: boolean;
  /** Where the middle of the trunk is; and of what was cut off. */
  middle(side?: 0 | 1): V;
}

const AXES = [JointAxis.AngX, JointAxis.AngY, JointAxis.AngZ] as const;

export function createDoll(f: Fallen, birth: DollBirth): Doll {
  const { plan, now, was, scale } = birth;
  const at = (p: BonePlaces, b: number): V => [p.wp[b * 3], p.wp[b * 3 + 1], p.wp[b * 3 + 2]];
  const live = plan.bodies.map((b) => !birth.gone?.(b.bone));
  const place = new Int16Array(plan.bodies.length).fill(-1); // by the plan's body: its place among the doll's
  const bodies: RigidBody[] = [];
  const parts: number[] = []; // and back
  // A clip may press a hand or a belly into the ground, and one that hung or crept lies in it: the physics would throw it out. It begins
  // as far up as it needs, and is drawn sinking back out of that over a moment.
  let risen = 0;
  plan.bodies.forEach((b, i) => {
    if (!live[i]) return;
    const [q, p, o] = [norm(quatAt(now.wq, b.bone * 4)), at(now, b.bone), birth.rest(b.bone)];
    for (const c of b.capsules) for (const e of [c.a, c.b]) {
      const d = rotate(q, [(e[0] - o[0]) * scale, (e[1] - o[1]) * scale, (e[2] - o[2]) * scale]);
      risen = Math.max(risen, birth.ground(p[0] + d[0], p[2] + d[2]) + c.r * DOLL.slim * scale - (p[1] + d[1]) - DOLL.sunk);
    }
  });
  plan.bodies.forEach((b, i) => {
    if (!live[i]) return;
    const q = norm(quatAt(now.wq, b.bone * 4));
    const p = at(now, b.bone);
    const desc = looseBody({ x: p[0], y: p[1] + risen, z: p[2] }, { x: q[0], y: q[1], z: q[2], w: q[3] });
    desc.setAdditionalSolverIterations(DOLL.passes).setAdditionalPgsIterations(DOLL.eased);
    const m = b.mass * scale ** 3;
    const light = b.parent >= 0 && b.mass < plan.bodies[b.parent].mass * DOLL.slight.under;
    const k = Math.max(DOLL.girth * plan.height, light ? DOLL.slight.reach * reachOf(b, birth.rest(b.bone)) : 0) * scale;
    desc.setAdditionalMassProperties(m * 0.001, { x: 0, y: 0, z: 0 }, { x: m * k * k, y: m * k * k, z: m * k * k }, { x: 0, y: 0, z: 0, w: 1 }); // (and a shin as thin as it is spins at a touch)
    if (was && birth.dt > 1e-4) {
      const from = at(was, b.bone);
      const v: V = [(p[0] - from[0]) / birth.dt, (p[1] - from[1]) / birth.dt, (p[2] - from[2]) / birth.dt];
      const w = log(mul(q, conj(norm(quatAt(was.wq, b.bone * 4))))).map((x) => x / birth.dt) as V;
      const [kv, kw] = [Math.min(1, DOLL.blow.runs / (Math.hypot(...v) || 1)), Math.min(1, DOLL.blow.turns / (Math.hypot(...w) || 1))];
      desc.setLinvel(v[0] * kv, Math.min(v[1] * kv, 1), v[2] * kv).setAngvel({ x: w[0] * kw, y: w[1] * kw, z: w[2] * kw });
    }
    const body = f.world.createRigidBody(desc);
    const o = birth.rest(b.bone);
    const volume = b.capsules.reduce((s, c) => s + shapeVolume(c.a, c.b, c.r * DOLL.slim), 0);
    for (const c of b.capsules) {
      const [ax, ay, az] = [(c.a[0] - o[0]) * scale, (c.a[1] - o[1]) * scale, (c.a[2] - o[2]) * scale];
      const [bx, by, bz] = [(c.b[0] - o[0]) * scale, (c.b[1] - o[1]) * scale, (c.b[2] - o[2]) * scale];
      const l = Math.hypot(bx - ax, by - ay, bz - az);
      const r = c.r * DOLL.slim * scale;
      const d: V = l > 1e-5 ? [(bx - ax) / l, (by - ay) / l, (bz - az) / l] : [0, 1, 0];
      const t = alongY(d);
      f.shape((l > 1e-3 ? ColliderDesc.capsule(l / 2, r) : ColliderDesc.ball(r))
        .setTranslation((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2).setRotation({ x: t[0], y: t[1], z: t[2], w: t[3] })
        .setMass((b.mass * scale ** 3 * shapeVolume(c.a, c.b, c.r * DOLL.slim)) / volume).setFriction(DOLL.friction).setFrictionCombineRule(CoefficientCombineRule.Min).setRestitution(0), body, true);
    }
    place[i] = bodies.length;
    bodies.push(body);
    parts.push(i);
  });

  const now0: BonePlaces = { wq: now.wq.slice(), wp: now.wp.slice() }; // as it was at the blow
  /** Where bone `b` was then, seen from bone `from`. */
  const held = (b: number, from: number): [Q, V] => {
    const back = conj(norm(quatAt(now0.wq, from * 4)));
    const [p, o] = [at(now0, b), at(now0, from)];
    return [norm(mul(back, norm(quatAt(now0.wq, b * 4)))), rotate(back, [p[0] - o[0], p[1] - o[1], p[2] - o[2]])];
  };

  // what rides: each bone's place against the body it goes with, as it was at the blow
  const ride = new Int16Array(birth.bones);
  const [heldQ, heldP]: [Q[], V[]] = [[], []];
  for (let b = 0; b < birth.bones; b++) {
    let i = plan.ride[b];
    while (i >= 0 && place[i] < 0) i = plan.bodies[i].parent; // (what was cut off before stays at its stump)
    ride[b] = Math.max(0, i < 0 ? 0 : place[i]);
    [heldQ[b], heldP[b]] = held(b, plan.bodies[parts[ride[b]]].bone);
  }

  interface Joint { child: number; joint: ImpulseJoint; holds: number; share: number }
  const joints: Joint[] = [];
  const parentOf = (i: number): number => { // the doll's body that body i hangs from
    const up = plan.bodies[parts[i]].parent;
    return up < 0 ? -1 : place[up];
  };
  bodies.forEach((body, i) => {
    const up = parentOf(i);
    if (up < 0) return;
    const b = plan.bodies[parts[i]];
    const back = conj(norm(quatAt(now.wq, plan.bodies[parts[up]].bone * 4)));
    const [p, o] = [at(now, b.bone), at(now, plan.bodies[parts[up]].bone)];
    const a = rotate(back, [p[0] - o[0], p[1] - o[1], p[2] - o[2]]);
    const joint = f.world.createImpulseJoint(JointData.spherical({ x: a[0], y: a[1], z: a[2] }, { x: 0, y: 0, z: 0 }), bodies[up], body, false);
    joint.setContactsEnabled(false); // (what hangs together lies in itself at the joint)
    const f1 = norm(mul(b.mean, b.axes));
    joint.setLocalFrame1({ x: a[0], y: a[1], z: a[2] }, { x: f1[0], y: f1[1], z: f1[2], w: f1[3] });
    joint.setLocalFrame2({ x: 0, y: 0, z: 0 }, { x: b.axes[0], y: b.axes[1], z: b.axes[2], w: b.axes[3] });
    const here = turnOf(i, up); // (a pose past its joint's range is not wrenched back into it: the range is opened to it)
    AXES.forEach((axis, k) => f.world.impulseJoints.raw.jointSetLimits(joint.handle, axis as number, Math.min(b.low[k], here[k]), Math.max(b.high[k], here[k])));
    const [lo, hi] = DOLL.muscle.hold;
    joints.push({ child: i, joint, holds: (lo + Math.random() * (hi - lo)) * (b.leg ? DOLL.muscle.legs : 1), share: 1 });
  });

  /** The joint's turn from its middle, about its own axes, as the bodies stand. */
  function turnOf(i: number, up: number): V {
    const b = plan.bodies[parts[i]];
    const [p, c] = [bodies[up].rotation(), bodies[i].rotation()];
    return log(mul(conj(norm(mul(b.mean, b.axes))), mul(mul(conj([p.x, p.y, p.z, p.w]), [c.x, c.y, c.z, c.w]), b.axes)));
  }
  /** The same, as a set of the model's own turns has it. */
  function wanted(i: number, up: number, own: Float32Array): V {
    const b = plan.bodies[parts[i]];
    const to = plan.bodies[parts[up]].bone;
    let q: Q = [0, 0, 0, 1];
    for (let k = b.bone; k >= 0 && k !== to; k = birth.parent(k)) q = mul(quatAt(own, k * 4), q);
    return log(mul(conj(norm(mul(b.mean, b.axes))), mul(q, b.axes)));
  }

  let age = 0;
  let severedAt = -1; // the doll's body at whose joint it was cut
  let stump: { q: Q; p: V } | undefined; // that joint, from the body that kept it
  const off = new Uint8Array(birth.bones); // which bones went with what was cut off
  const away = new Uint8Array(bodies.length); // which bodies went with what was cut off
  let slacked = false;

  /** The muscles, and what a dead joint drags. */
  function hold(): void {
    if (slacked) return;
    const own = birth.dying?.(age) ?? null;
    let any = false;
    for (const j of joints) {
      if (!j.joint.isValid()) continue;
      const left = Math.max(0, 1 - age / j.holds) * j.share;
      const k = left * left * (3 - 2 * left);
      any ||= k > 0;
      const to = k > 0 ? (own ? wanted(j.child, parentOf(j.child), own) : turnOf(j.child, parentOf(j.child))) : null;
      AXES.forEach((axis, a) => f.world.impulseJoints.raw.jointConfigureMotor(j.joint.handle, axis as number, to ? to[a] : 0, 0, DOLL.muscle.stiff * k, DOLL.muscle.dead + DOLL.muscle.damp * k));
    }
    slacked = !any;
  }

  // what is not down yet is leaned on, the way the blow went or the way it leans already
  const least = plan.bodies.map((b) => (DOLL.topple.low * Math.max(...b.capsules.map((c) => c.r)) + DOLL.topple.flat * plan.height) * scale); // metres of its middle over the ground at which a part lies
  /** Whether any of its spine is still up. */
  const stands = (): boolean => plan.spine.some((k) => {
    const i = place[k];
    if (i < 0 || away[i]) return false;
    const c = bodies[i].worldCom();
    return c.y - birth.ground(c.x, c.z) > least[k];
  });
  const total = bodies.reduce((s, b) => s + b.mass(), 0);
  let up = true;
  let down = 0; // when it was down
  let grips: number = DOLL.friction;
  let way: V | undefined;
  function lean(h: number): void {
    const body = bodies[Math.max(0, place[plan.trunk])];
    const p = body.worldCom();
    up &&= age < DOLL.topple.until && stands(); // (once down it is let lie)
    if (up) down = age;
    const v = body.linvel();
    const stuck = Math.hypot(v.x, v.z) < DOLL.topple.stuck;
    const propped = up && stuck && age > DOLL.topple.after && doll.bodies.length >= DOLL.topple.limbed;
    const grip = !up ? DOLL.limp : propped ? DOLL.topple.slips : DOLL.friction;
    if (grip !== grips) {
      grips = grip;
      bodies.forEach((b, i) => {
        if (i === doll.trunk) return;
        const of = !up && plan.spine.includes(parts[i]) ? DOLL.friction : grip; // (down, it lies on its spine: what does not slide)
        for (let k = 0; k < b.numColliders(); k++) b.collider(k).setFriction(of);
      });
    }
    if (!up || age < DOLL.topple.after) return;
    if (!way) {
      const mid = bodies.reduce((s, b) => { const c = b.worldCom(); return [s[0] + (c.x * b.mass()) / total, 0, s[2] + (c.z * b.mass()) / total] as V; }, [0, 0, 0] as V);
      const feet = bodies.filter((b) => b.translation().y - birth.ground(b.translation().x, b.translation().z) < 0.2 * plan.height * scale);
      const on = feet.reduce((s, b) => [s[0] + b.translation().x / feet.length, 0, s[2] + b.translation().z / feet.length] as V, [0, 0, 0] as V);
      const [x, z] = feet.length ? [mid[0] - on[0], mid[2] - on[2]] : [0, 0];
      const l = Math.hypot(x, z);
      const a = Math.random() * 2 * Math.PI;
      way = l > 0.03 ? [x / l, 0, z / l] : [Math.sin(a), 0, Math.cos(a)];
    }
    const a = DOLL.topple.lean[0] + (DOLL.topple.lean[1] - DOLL.topple.lean[0]) * ((age - DOLL.topple.after) / (DOLL.topple.until - DOLL.topple.after));
    const over = bodies.filter((b) => b.worldCom().y >= p.y - 0.02);
    const under = bodies.filter((b) => b.worldCom().y < p.y - 0.02);
    const weighs = (of: RigidBody[]): number => of.reduce((s, b) => s + b.mass(), 0);
    if (!under.length) return;
    const J = a * h * Math.min(weighs(over), weighs(under)); // (what is under is pressed the other way as hard: it is tipped over, and not slid along)
    const press = (of: RigidBody[], by: number): void => of.forEach((b) => b.applyImpulse({ x: way![0] * by * (b.mass() / weighs(of)), y: 0, z: way![2] * by * (b.mass() / weighs(of)) }, true));
    press(over, J);
    press(under, -J);
  }

  const fastest = DOLL.fast[0] + DOLL.fast[1] * Math.sqrt(2 * 9.81 * plan.height * scale);
  /** Nothing of it is ever flung. */
  function rein(): void {
    for (const b of bodies) {
      const [v, w] = [b.linvel(), b.angvel()];
      const [fast, spin] = [Math.hypot(v.x, v.y, v.z), Math.hypot(w.x, w.y, w.z)];
      const k = Math.min(1, fastest / (fast || 1));
      if (k < 1 || v.y > DOLL.up) b.setLinvel({ x: v.x * k, y: Math.min(DOLL.up, v.y * k), z: v.z * k }, true);
      if (spin > DOLL.spins) b.setAngvel({ x: (w.x * DOLL.spins) / spin, y: (w.y * DOLL.spins) / spin, z: (w.z * DOLL.spins) / spin }, true);
    }
  }

  const doll: Doll = {
    plan, bodies, matter: birth.matter, jointed: true, trunk: Math.max(0, place[plan.trunk]),
    get age() { return age; },
    get severed() { return severedAt >= 0; },
    get still() { return f.lies(doll); },
    passes: (a, b) => {
      const [i, j] = a < b ? [parts[a], parts[b]] : [parts[b], parts[a]];
      return plan.passes.has(i * 64 + j) && away[a] === away[b];
    },
    up: () => up,
    soft: () => (up || Math.abs(bodies[Math.max(0, place[plan.trunk])].linvel().y) > DOLL.soft.falls ? 0 : DOLL.soft.drags * Math.min(1, (age - down) / DOLL.soft.over)),
    before(h) {
      age += h;
      hold();
      lean(h);
      rein();
    },
    slack(share, bone) {
      if (bone === undefined) return void joints.forEach((j) => (j.share = Math.min(j.share, share)));
      let i = ride[bone];
      const limb = new Set<number>();
      for (let n = 0; n < 3 && i >= 0; n++, i = parentOf(i)) limb.add(i); // (the part struck and the two joints above it)
      for (const j of joints) if (limb.has(j.child) && j.child !== doll.trunk) j.share = Math.min(j.share, share);
    },
    strike(bone, p, dir, push) {
      if (f.lies(doll)) f.rouse(doll);
      const level = Math.hypot(dir[0], dir[2]);
      if (age < 0.1 && level > 0.2) way = [dir[0] / level, 0, dir[2] / level];
      let i = ride[bone];
      let left = Math.min(push, DOLL.blow.whole * bodies.reduce((s, b) => s + b.mass(), 0));
      for (let first = true; i >= 0 && left > 0.01; first = false, i = parentOf(i)) {
        const b = bodies[i];
        const take = parentOf(i) < 0 ? left : Math.min(left, b.mass() * DOLL.blow.part);
        const J = { x: dir[0] * take, y: (dir[1] > 0 ? dir[1] * DOLL.blow.lift : dir[1]) * take, z: dir[2] * take };
        if (first) b.applyImpulseAtPoint(J, { x: p[0], y: p[1], z: p[2] }, true);
        else b.applyImpulse(J, true);
        left -= take;
      }
    },
    cut(below) {
      const top = cutAt(plan, below);
      let i = top ? place[plan.bodies.indexOf(top)] : -1;
      if (severedAt >= 0 || i < 0 || parentOf(i) < 0) return false;
      const j = joints.find((x) => x.child === i);
      if (!j) return false;
      const up = parentOf(i);
      const [p, c] = [bodies[up].rotation(), bodies[i].rotation()];
      const [o, t] = [bodies[up].translation(), bodies[i].translation()];
      const back = conj([p.x, p.y, p.z, p.w]);
      stump = { q: mul(back, [c.x, c.y, c.z, c.w]), p: rotate(back, [t.x - o.x, t.y - o.y, t.z - o.z]) };
      if (f.lies(doll)) f.rouse(doll);
      f.world.removeImpulseJoint(j.joint, true);
      severedAt = i;
      for (i = 0; i < bodies.length; i++) for (let k = i; k >= 0; k = parentOf(k)) if (k === severedAt) away[i] = 1;
      for (let b = 0; b < birth.bones; b++) {
        off[b] = below.has(b) ? 1 : 0;
        if (off[b] === away[ride[b]]) continue; // (a small bone at the cut, that rode on the other side of it)
        ride[b] = off[b] ? severedAt : up;
        [heldQ[b], heldP[b]] = held(b, plan.bodies[parts[ride[b]]].bone);
      }
      for (const x of joints) if (away[x.child]) x.share = 0; // (nothing holds in what is off)
      return true;
    },
    middle(side = 0) {
      const b = bodies[side && severedAt >= 0 ? severedAt : doll.trunk!];
      const p = b.worldCom();
      return [p.x, p.y, p.z];
    },
    places(out, side = 0) {
      const qs: Q[] = [];
      const up0 = risen * Math.max(0, 1 - age / DOLL.sinks);
      const ps: V[] = [];
      bodies.forEach((b, i) => {
        const [r, t] = [b.rotation(), b.translation()];
        qs[i] = [r.x, r.y, r.z, r.w];
        ps[i] = [t.x, t.y - up0, t.z];
      });
      let [cq, cp]: [Q, V] = [[0, 0, 0, 1], [0, 0, 0]]; // the cut's place, from the side that is drawn
      if (severedAt >= 0) {
        const up = parentOf(severedAt);
        if (side === 0) {
          cq = mul(qs[up], stump!.q);
          const d = rotate(qs[up], stump!.p);
          cp = [ps[up][0] + d[0], ps[up][1] + d[1], ps[up][2] + d[2]];
        } else [cq, cp] = [qs[severedAt], ps[severedAt]];
      }
      for (let b = 0; b < birth.bones; b++) {
        const i = ride[b];
        let [q, p] = [qs[i], ps[i]];
        let [hq, hp] = [heldQ[b], heldP[b]];
        if (severedAt >= 0 && off[b] !== side) { // the other side's bones go stiffly with the cut: what skin is shared between them closes there
          [q, p] = [cq, cp];
          [hq, hp] = held(b, plan.bodies[parts[severedAt]].bone);
        }
        const turn = norm(mul(q, hq));
        const d = rotate(q, hp);
        out.wq.set(turn, b * 4);
        out.wp[b * 3] = p[0] + d[0];
        out.wp[b * 3 + 1] = p[1] + d[1];
        out.wp[b * 3 + 2] = p[2] + d[2];
      }
    },
  };
  f.add(doll);
  return doll;
}

/** How far a part goes from its own joint. */
const reachOf = (b: DollBone, o: readonly [number, number, number]): number => Math.max(...b.capsules.flatMap((c) => [c.a, c.b].map((e) => Math.hypot(e[0] - o[0], e[1] - o[1], e[2] - o[2]) + c.r)));
const shapeVolume = (a: V, b: V, r: number): number => Math.PI * r * r * (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + (4 / 3) * r);
