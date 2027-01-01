/**
 * One slain body, falling (docs/IMPACT.md §1): made in the pose and at the speed it had when the blow landed, its muscles holding
 * toward its own way of dying for a moment and giving way joint by joint, then only weight. A blade may part it, then or as it lies (§7): the limb
 * it went through is two from then on, each with the shape, the weight and the speed of its own half, and what hung past the cut goes with the one that came
 * off, a body like the first that may be parted in its turn. It says where each bone of the model is; who draws it is render/models/modelFallen.ts.
 */

import { CoefficientCombineRule, ColliderDesc, JointAxis, JointData, type ImpulseJoint, type RigidBody } from '@dimforge/rapier3d';
import type { V3 } from '../../core/geom';
import { DOLL } from '../../data/dollTuning';
import { cutCapsule, type DollCapsule, type DollPlan } from './dollPlan';
import { looseBody, type Fallen, type Thing } from './fallen';
import type { KnockMatter } from './knocks';
import { alongY, conj, log, mul, norm, quatAt, rotate, solve, type Q, type V } from './turns';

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

/** Where a blade went through it, as the rest pose has it. */
export interface Parted {
  bone: number; // the one it crossed
  at: V; // the middle of the cut, metres
  out: V; // its normal, from what stays to what comes off (unit)
  r: number; // metres, half the breadth of the limb there
  off: Uint8Array; // by bone: 1 for one that comes off (not the one it crossed: that is in both halves)
}

export interface Doll extends Thing {
  readonly plan: DollPlan;
  readonly age: number;
  /** Kilograms of what there is of it. */
  readonly mass: number;
  /** Every bone's place now, into `out`. The bones it has not any more go stiffly with the end they were cut from: the skin there is held by both. */
  places(out: BonePlaces): void;
  /** Parts it where a blade went through; what came off, a body of its own from now on. */
  split(p: Parted): Doll;
  /** A blow of `push` newton-seconds along `dir` (unit) at `at`, on the part `bone` rides on. */
  strike(bone: number, at: V, dir: V, push: number): void;
  /** All of it goes so much faster at once (`v`, m/s), and turns so much about its own middle (`w`, radians/s): what a blade that goes through a limb gives that limb. */
  toss(v: V, w: V): void;
  /** The muscles of the part `bone` rides on, or of all of it, are down to `share`. */
  slack(share: number, bone?: number): void;
  readonly still: boolean;
  /** Where the middle of its trunk is (of what was cut off, of its heaviest part), and how fast that goes. */
  middle(): V;
}

/** A shape of a limb, in that limb's own frame, metres, and the bone it is the flesh of. */
interface Solid extends DollCapsule { bone: number }
interface Held { q: Q; p: V }
interface Motion { v: V3; w: V3 }
interface Joint { child: number; joint: ImpulseJoint; at: V; holds: number; share: number }

/** What a doll is made of and how far it has come. */
interface Limbs {
  bodies: RigidBody[];
  of: number[]; // by limb: the plan's body it was made for (one that was cut through is so in both halves)
  ups: number[]; // the limb it hangs from, or -1
  solids: Solid[][];
  joints: Joint[];
  ride: Int16Array; // by bone: the limb it goes with...
  held: Held[]; // ...and its place against it
  trunk: number;
  limbed: boolean; // it has limbs to be propped on
  age: number;
  /**
   * A clip may press a hand or a belly into the ground, and one that hung or crept lies in it: the physics would throw it out. It begins
   * so far up as it needs, and is drawn sinking back out of that over a moment.
   */
  risen: number;
  up: boolean; // some of its spine still stands
  down: number; // the age at which none did any more
  way?: V; // the way it is leaned on
  legless: boolean; // a leg was cut from under it
}

const AXES = [JointAxis.AngX, JointAxis.AngY, JointAxis.AngZ] as const;
const plus = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const shapeVolume = ({ a, b, r }: DollCapsule): number => Math.PI * r * r * (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + (4 / 3) * r);
const volumeOf = (of: readonly Solid[]): number => of.reduce((s, c) => s + shapeVolume(c), 0);
/** How far a part goes from its own joint. */
const reachOf = (of: readonly Solid[]): number => Math.max(...of.flatMap((c) => [c.a, c.b].map((e) => Math.hypot(...e) + c.r / DOLL.slim)));
const weigh = (of: readonly RigidBody[]): number => of.reduce((s, b) => s + b.mass(), 0);
const turnNow = (b: RigidBody): Q => { const { x, y, z, w } = b.rotation(); return [x, y, z, w]; };
const placeNow = (b: RigidBody): V => { const { x, y, z } = b.translation(); return [x, y, z]; };

export function createDoll(f: Fallen, birth: DollBirth): Doll {
  const { plan, scale } = birth;
  const dye = f.dye();
  /** Metres of its middle over the ground at which a part lies, by the plan's bodies. */
  const least = plan.bodies.map((b) => (DOLL.topple.low * Math.max(...b.capsules.map((c) => c.r)) + DOLL.topple.flat * plan.height) * scale);
  const fastest = DOLL.fast[0] + DOLL.fast[1] * Math.sqrt(2 * 9.81 * plan.height * scale);

  /** Gives `body` its shapes and its weight. `slight`: it hangs from something so much heavier that it would spin at a touch. */
  function flesh(body: RigidBody, solids: readonly Solid[], mass: number, slight: boolean): void {
    const k = Math.max(DOLL.girth * plan.height * scale, slight ? DOLL.slight.reach * reachOf(solids) : 0);
    body.setAdditionalMassProperties(mass * 0.001, { x: 0, y: 0, z: 0 }, { x: mass * k * k, y: mass * k * k, z: mass * k * k }, { x: 0, y: 0, z: 0, w: 1 }, true); // (and a shin as thin as it is spins at a touch)
    const volume = volumeOf(solids);
    for (const c of solids) {
      const d: V = [c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]];
      const l = Math.hypot(...d);
      const t = alongY(l > 1e-5 ? [d[0] / l, d[1] / l, d[2] / l] : [0, 1, 0]);
      f.shape((l > 1e-3 ? ColliderDesc.capsule(l / 2, c.r) : ColliderDesc.ball(c.r))
        .setTranslation((c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2, (c.a[2] + c.b[2]) / 2).setRotation({ x: t[0], y: t[1], z: t[2], w: t[3] })
        .setMass((mass * shapeVolume(c)) / volume).setFriction(DOLL.friction).setFrictionCombineRule(CoefficientCombineRule.Min).setRestitution(0), body, mass < DOLL.thin * plan.mass * scale ** 3 ? 'thin' : 'own', dye);
    }
  }

  /** Limb `i`'s turn at its joint from the middle of that joint's range, about its own axes, as the bodies stand. */
  function turnOf(s: Limbs, i: number): V {
    const b = plan.bodies[s.of[i]];
    return log(mul(conj(norm(mul(b.mean, b.axes))), mul(mul(conj(turnNow(s.bodies[s.ups[i]])), turnNow(s.bodies[i])), b.axes)));
  }

  /** The same, as a set of the model's own turns has it. */
  function wanted(s: Limbs, i: number, own: Float32Array): V {
    const b = plan.bodies[s.of[i]];
    const to = plan.bodies[s.of[s.ups[i]]].bone;
    let q: Q = [0, 0, 0, 1];
    for (let k = b.bone; k >= 0 && k !== to; k = birth.parent(k)) q = mul(quatAt(own, k * 4), q);
    return log(mul(conj(norm(mul(b.mean, b.axes))), mul(q, b.axes)));
  }

  /** Hangs limb `i` from the one it hangs from, at `at` in that one's frame: by its joint's own axes and range, which is opened to where it stands (a pose past it is not wrenched back into it). */
  function hang(s: Limbs, i: number, at: V, holds: number, share: number): void {
    const b = plan.bodies[s.of[i]];
    const [x, y, z] = at;
    const joint = f.world.createImpulseJoint(JointData.spherical({ x, y, z }, { x: 0, y: 0, z: 0 }), s.bodies[s.ups[i]], s.bodies[i], false);
    joint.setContactsEnabled(false); // (what hangs together lies in itself at the joint)
    const f1 = norm(mul(b.mean, b.axes));
    joint.setLocalFrame1({ x, y, z }, { x: f1[0], y: f1[1], z: f1[2], w: f1[3] });
    joint.setLocalFrame2({ x: 0, y: 0, z: 0 }, { x: b.axes[0], y: b.axes[1], z: b.axes[2], w: b.axes[3] });
    const here = turnOf(s, i);
    AXES.forEach((axis, k) => f.world.impulseJoints.raw.jointSetLimits(joint.handle, axis as number, Math.min(b.low[k], here[k]), Math.max(b.high[k], here[k])));
    s.joints.push({ child: i, joint, at, holds, share });
  }

  /** The body as it stood when the blow landed. */
  function born(): Limbs {
    const { now, was } = birth;
    const at = (p: BonePlaces, b: number): V => [p.wp[b * 3], p.wp[b * 3 + 1], p.wp[b * 3 + 2]];
    const live = plan.bodies.map((b) => !birth.gone?.(b.bone));
    const place = new Int16Array(plan.bodies.length).fill(-1); // by the plan's body: the limb
    const s: Limbs = { bodies: [], of: [], ups: [], solids: [], joints: [], ride: new Int16Array(birth.bones), held: [], trunk: 0, limbed: false, age: 0, risen: 0, up: true, down: 0, legless: false };
    plan.bodies.forEach((b, i) => {
      if (!live[i]) return;
      const [q, p, o] = [norm(quatAt(now.wq, b.bone * 4)), at(now, b.bone), birth.rest(b.bone)];
      for (const c of b.capsules) for (const e of [c.a, c.b]) {
        const d = rotate(q, [(e[0] - o[0]) * scale, (e[1] - o[1]) * scale, (e[2] - o[2]) * scale]);
        s.risen = Math.max(s.risen, birth.ground(p[0] + d[0], p[2] + d[2]) + c.r * DOLL.slim * scale - (p[1] + d[1]) - DOLL.sunk);
      }
    });
    plan.bodies.forEach((b, i) => {
      if (!live[i]) return;
      const q = norm(quatAt(now.wq, b.bone * 4));
      const p = at(now, b.bone);
      const o = birth.rest(b.bone);
      const desc = looseBody({ x: p[0], y: p[1] + s.risen, z: p[2] }, { x: q[0], y: q[1], z: q[2], w: q[3] });
      desc.setAdditionalSolverIterations(DOLL.passes).setAdditionalPgsIterations(DOLL.eased);
      if (was && birth.dt > 1e-4) {
        const from = at(was, b.bone);
        const v: V = [(p[0] - from[0]) / birth.dt, (p[1] - from[1]) / birth.dt, (p[2] - from[2]) / birth.dt];
        const w = log(mul(q, conj(norm(quatAt(was.wq, b.bone * 4))))).map((x) => x / birth.dt) as V;
        const [kv, kw] = [Math.min(1, DOLL.blow.runs / (Math.hypot(...v) || 1)), Math.min(1, DOLL.blow.turns / (Math.hypot(...w) || 1))];
        desc.setLinvel(v[0] * kv, Math.min(v[1] * kv, 1), v[2] * kv).setAngvel({ x: w[0] * kw, y: w[1] * kw, z: w[2] * kw });
      }
      const body = f.world.createRigidBody(desc);
      const own = (e: V): V => [(e[0] - o[0]) * scale, (e[1] - o[1]) * scale, (e[2] - o[2]) * scale];
      const solids = b.capsules.map((c): Solid => ({ bone: b.bone, a: own(c.a), b: own(c.b), r: c.r * DOLL.slim * scale }));
      flesh(body, solids, b.mass * scale ** 3, b.parent >= 0 && b.mass < plan.bodies[b.parent].mass * DOLL.slight.under);
      place[i] = s.bodies.push(body) - 1;
      s.of.push(i);
      s.solids.push(solids);
    });
    s.ups = s.of.map((i) => (plan.bodies[i].parent < 0 ? -1 : place[plan.bodies[i].parent]));
    s.trunk = Math.max(0, place[plan.trunk]);
    s.limbed = s.bodies.length >= DOLL.topple.limbed;

    /** Where bone `b` is, seen from bone `from`. */
    const held = (b: number, from: number): Held => {
      const back = conj(norm(quatAt(now.wq, from * 4)));
      const [p, o] = [at(now, b), at(now, from)];
      return { q: norm(mul(back, norm(quatAt(now.wq, b * 4)))), p: rotate(back, [p[0] - o[0], p[1] - o[1], p[2] - o[2]]) };
    };
    for (let b = 0; b < birth.bones; b++) {
      let i = plan.ride[b];
      while (i >= 0 && place[i] < 0) i = plan.bodies[i].parent; // (what was cut off before stays at its stump)
      s.ride[b] = Math.max(0, i < 0 ? 0 : place[i]);
      s.held[b] = held(b, plan.bodies[s.of[s.ride[b]]].bone);
    }
    s.bodies.forEach((_, i) => {
      if (s.ups[i] < 0) return;
      const b = plan.bodies[s.of[i]];
      const [lo, hi] = DOLL.muscle.hold;
      hang(s, i, held(b.bone, plan.bodies[s.of[s.ups[i]]].bone).p, (lo + Math.random() * (hi - lo)) * (b.leg ? DOLL.muscle.legs : 1), 1);
    });
    return s;
  }

  /** Lets what is made of these limbs fall. */
  function live(s: Limbs): Doll {
    let slacked = false;
    let grips: number = DOLL.friction;

    /** The muscles, and what a dead joint drags. */
    function hold(): void {
      if (slacked) return;
      let own: Float32Array | null | undefined;
      let any = false;
      for (const j of s.joints) {
        if (!j.joint.isValid()) continue;
        const left = Math.max(0, 1 - s.age / j.holds) * j.share;
        const k = left * left * (3 - 2 * left);
        any ||= k > 0;
        if (k > 0 && own === undefined) own = birth.dying?.(s.age) ?? null;
        const to = k > 0 ? (own ? wanted(s, j.child, own) : turnOf(s, j.child)) : null;
        AXES.forEach((axis, a) => f.world.impulseJoints.raw.jointConfigureMotor(j.joint.handle, axis as number, to ? to[a] : 0, 0, DOLL.muscle.stiff * k, DOLL.muscle.dead + DOLL.muscle.damp * k));
      }
      slacked = !any;
    }

    /** Whether any of its spine is still up. */
    const stands = (): boolean => plan.spine.some((k) => {
      const i = s.of.indexOf(k);
      if (i < 0) return false;
      const c = s.bodies[i].worldCom();
      return c.y - birth.ground(c.x, c.z) > least[k];
    });

    /** What is not down yet is leaned on, the way the blow went or the way it leans already. */
    function lean(h: number): void {
      const body = s.bodies[s.trunk];
      const p = body.worldCom();
      const after = s.legless ? DOLL.topple.legless[0] : DOLL.topple.after;
      s.up &&= s.age < DOLL.topple.until && stands(); // (once down it is let lie)
      if (s.up) s.down = s.age;
      const v = body.linvel();
      const stuck = Math.hypot(v.x, v.z) < DOLL.topple.stuck;
      const propped = s.up && stuck && s.age > DOLL.topple.after && s.limbed;
      const grip = !s.up ? DOLL.limp : propped ? DOLL.topple.slips : DOLL.friction;
      if (grip !== grips) {
        grips = grip;
        s.bodies.forEach((b, i) => {
          if (i === s.trunk) return;
          const of = !s.up && plan.spine.includes(s.of[i]) ? DOLL.friction : grip; // (down, it lies on its spine: what does not slide)
          for (let k = 0; k < b.numColliders(); k++) b.collider(k).setFriction(of);
        });      }
      if (!s.up || s.age < after) return;
      const total = weigh(s.bodies);
      if (!s.way) {
        const mid = s.bodies.reduce((sum, b) => { const c = b.worldCom(); return [sum[0] + (c.x * b.mass()) / total, 0, sum[2] + (c.z * b.mass()) / total] as V; }, [0, 0, 0] as V);
        const feet = s.bodies.filter((b) => b.translation().y - birth.ground(b.translation().x, b.translation().z) < 0.2 * plan.height * scale);
        const on = feet.reduce((sum, b) => [sum[0] + b.translation().x / feet.length, 0, sum[2] + b.translation().z / feet.length] as V, [0, 0, 0] as V);
        const [x, z] = feet.length ? [mid[0] - on[0], mid[2] - on[2]] : [0, 0];
        const l = Math.hypot(x, z);
        const a = Math.random() * 2 * Math.PI;
        s.way = l > 0.03 ? [x / l, 0, z / l] : [Math.sin(a), 0, Math.cos(a)];
      }
      const [first, last] = DOLL.topple.lean;
      const a = Math.max(s.legless ? DOLL.topple.legless[1] : 0, first + (last - first) * ((s.age - after) / (DOLL.topple.until - after)));
      const over = s.bodies.filter((b) => b.worldCom().y >= p.y - 0.02);
      const under = s.bodies.filter((b) => b.worldCom().y < p.y - 0.02);
      if (!under.length) return;
      const J = a * h * Math.min(weigh(over), weigh(under)); // (what is under is pressed the other way as hard: it is tipped over, and not slid along)
      const press = (of: RigidBody[], by: number): void => of.forEach((b) => b.applyImpulse({ x: s.way![0] * by * (b.mass() / weigh(of)), y: 0, z: s.way![2] * by * (b.mass() / weigh(of)) }, true));
      press(over, J);
      press(under, -J);
    }

    /**
     * Nothing of it is ever flung. A part that rises or spins a little too fast is held back alone. But where the solver gave one of them more than any fall could, its answer for
     * all of them is wrong: held back alone, that part was thrown again in the next step by the chest it hangs from, which had got the recoil and went on spinning (seen on 2026-12-31:
     * a penguin's flipper, at 10 m/s, in one fall of some thousands).
     */
    function rein(): void {
      const now = s.bodies.map((b): Motion => ({ v: b.linvel(), w: b.angvel() }));
      if (now.some(({ v }) => Math.hypot(v.x, v.y, v.z) > fastest)) return calmAll(now);
      s.bodies.forEach((b, i) => {
        const { v, w } = now[i];
        const spin = Math.hypot(w.x, w.y, w.z);
        if (v.y > DOLL.up) b.setLinvel({ x: v.x, y: DOLL.up, z: v.z }, true);
        if (spin > DOLL.spins) b.setAngvel({ x: (w.x * DOLL.spins) / spin, y: (w.y * DOLL.spins) / spin, z: (w.z * DOLL.spins) / spin }, true);
      });
    }

    /**
     * Slows what every part does of its own, all by the same share, until none is over what `rein` allows. The way the whole body goes and turns is kept: a joint's pull on one
     * part is its push on the other, so the sum of them is true whatever the solver made of each, and the body comes down as it was coming down. No joint feels either.
     */
    function calmAll(now: readonly Motion[]): void {
      const total = weigh(s.bodies);
      const places = s.bodies.map((b) => b.worldCom());
      const [mid, mean]: [V, V] = [[0, 0, 0], [0, 0, 0]];
      s.bodies.forEach((b, i) => {
        const [share, p, { v }] = [b.mass() / total, places[i], now[i]];
        mid[0] += p.x * share;
        mid[1] += p.y * share;
        mid[2] += p.z * share;
        mean[0] += v.x * share;
        mean[1] += v.y * share;
        mean[2] += v.z * share;
      });
      const arms = places.map((p): V => [p.x - mid[0], p.y - mid[1], p.z - mid[2]]);
      const inertia = [0, 0, 0, 0, 0, 0]; // of the whole as it lies: xx, xy, xz, yy, yz, zz
      const spin: V = [0, 0, 0]; // what its parts turn together, kg m²/s
      s.bodies.forEach((b, i) => {
        const [m, [x, y, z], { v, w }] = [b.mass(), arms[i], now[i]];
        const e = b.effectiveAngularInertia().elements;
        const own = [e[0] + m * (y * y + z * z), e[1] - m * x * y, e[2] - m * x * z, e[3] + m * (x * x + z * z), e[4] - m * y * z, e[5] + m * (x * x + y * y)];
        own.forEach((n, k) => (inertia[k] += n));
        const [px, py, pz] = [m * (v.x - mean[0]), m * (v.y - mean[1]), m * (v.z - mean[2])];
        spin[0] += y * pz - z * py + e[0] * w.x + e[1] * w.y + e[2] * w.z;
        spin[1] += z * px - x * pz + e[1] * w.x + e[3] * w.y + e[4] * w.z;
        spin[2] += x * py - y * px + e[2] * w.x + e[4] * w.y + e[5] * w.z;
      });
      const turned = solve(inertia, spin);
      const held = Math.min(1, DOLL.spins / (Math.hypot(...turned) || 1));
      const turn: V = [turned[0] * held, turned[1] * held, turned[2] * held];
      const along = Math.min(1, fastest / (Math.hypot(...mean) || 1));
      const whole = arms.map(([x, y, z]): V => [mean[0] * along + turn[1] * z - turn[2] * y, mean[1] * along + turn[2] * x - turn[0] * z, mean[2] * along + turn[0] * y - turn[1] * x]);
      const own = now.map(({ v, w }, i): { v: V; w: V } => ({ v: [v.x - whole[i][0], v.y - whole[i][1], v.z - whole[i][2]], w: [w.x - turn[0], w.y - turn[1], w.z - turn[2]] }));
      let left = 1; // the share of its own motion that each part keeps
      own.forEach(({ v, w }, i) => {
        left = Math.min(left, (fastest - Math.hypot(...whole[i])) / (Math.hypot(...v) || 1e-9), (DOLL.spins - Math.hypot(...turn)) / (Math.hypot(...w) || 1e-9));
        if (v[1] > 0) left = Math.min(left, (DOLL.up - whole[i][1]) / v[1]);
      });
      left = Math.max(0, left);
      s.bodies.forEach((b, i) => {
        const [g, { v, w }] = [whole[i], own[i]];
        b.setLinvel({ x: g[0] + v[0] * left, y: Math.min(DOLL.up, g[1] + v[1] * left), z: g[2] + v[2] * left }, true);
        b.setAngvel({ x: turn[0] + w[0] * left, y: turn[1] + w[1] * left, z: turn[2] + w[2] * left }, true);
      });
    }

    /** A point of bone `b` in the rest pose, in the frame of the limb it goes with. */
    const inLimb = (b: number, e: readonly [number, number, number]): V => {
      const [{ q, p }, o] = [s.held[b], birth.rest(b)];
      return plus(p, rotate(q, [(e[0] - o[0]) * scale, (e[1] - o[1]) * scale, (e[2] - o[2]) * scale]));
    };

    /** The shapes of limb `l`, each on its side of the cut; those of the slight bones that only rode on it, where they come off. */
    function shared(l: number, p: Parted): [near: Solid[], far: Solid[]] {
      const [at, out] = [inLimb(p.bone, p.at), rotate(s.held[p.bone].q, p.out)];
      const [near, far]: [Solid[], Solid[]] = [[], []];
      const known = new Set<number>();
      for (const c of s.solids[l]) {
        known.add(c.bone);
        if (c.bone !== p.bone) {
          (p.off[c.bone] ? far : near).push(c);
          continue;
        }
        const [stays, goes] = cutCapsule(c, at, out);
        if (stays) near.push({ ...stays, bone: c.bone });
        if (goes) far.push({ ...goes, bone: c.bone });
      }
      for (let b = 0; b < birth.bones; b++) {
        if (s.ride[b] !== l || known.has(b) || !(b === p.bone || p.off[b])) continue;
        for (const c of plan.slight.get(b) ?? []) {
          const own: DollCapsule = { a: inLimb(b, c.a), b: inLimb(b, c.b), r: Math.max(DOLL.cut.slimmest, c.r * DOLL.slim * scale) };
          const goes = b === p.bone ? cutCapsule(own, at, out)[1] : own;
          if (goes) far.push({ ...goes, bone: b });
        }
      }
      const end = (way: number): Solid => { // (next to nothing of it is left on that side, or it never had a shape: the end of the limb itself)
        const r = Math.max(DOLL.cut.slimmest, 0.6 * p.r * scale);
        const c: V = [at[0] + out[0] * way * r * 0.5, at[1] + out[1] * way * r * 0.5, at[2] + out[2] * way * r * 0.5];
        return { bone: p.bone, a: c, b: c, r };
      };
      return [near.length ? near : [end(-1)], far.length ? far : [end(1)]];
    }

    function split(p: Parted): Doll {
      const l = s.ride[p.bone];
      const [near, far] = shared(l, p);
      if (f.lies(doll)) f.rouse(doll);
      const cut = s.bodies[l];
      const past = (i: number): boolean => { // (whether limb i hangs from the cut one, past the cut)
        for (let k = i; k >= 0; k = s.ups[k]) if (s.ups[k] === l) return p.off[plan.bodies[s.of[k]].bone] > 0;
        return false;
      };
      const goes = s.bodies.map((_, i) => i !== l && past(i));
      const [on, off] = [false, true].map((side) => s.bodies.flatMap((_, i) => (goes[i] === side ? [i] : [])));
      const [stays, there] = [new Map(on.map((i, k) => [i, k])), new Map(off.map((i, k) => [i, k + 1]))]; // where each limb is after it, in the body and in what came off: there the far half of the cut one is the first

      // every bone keeps its place: one that is on the other side goes stiffly with this side's end from now on
      const back = conj(turnNow(cut));
      const from = placeNow(cut);
      const seen = (b: number): Held => {
        const [body, { q, p: at }] = [s.bodies[s.ride[b]], s.held[b]];
        const w = plus(placeNow(body), rotate(turnNow(body), at));
        return { q: norm(mul(back, mul(turnNow(body), q))), p: rotate(back, [w[0] - from[0], w[1] - from[1], w[2] - from[2]]) };
      };
      const [ride, held]: [Int16Array, Held[]] = [new Int16Array(birth.bones), []];
      for (let b = 0; b < birth.bones; b++) {
        const with_ = s.ride[b];
        const here = with_ === l ? s.held[b] : seen(b);
        if (goes[with_]) {
          [ride[b], held[b]] = [there.get(with_)!, s.held[b]];
          [s.ride[b], s.held[b]] = [stays.get(l)!, here];
        } else {
          [ride[b], held[b]] = [0, here];
          s.ride[b] = stays.get(with_)!;
        }
      }

      // the cut limb is two: each with its share of the weight, but heavy enough for what it hangs from and what hangs from it
      const body = f.world.createRigidBody(looseBody(cut.translation(), cut.rotation()).setAdditionalSolverIterations(DOLL.passes).setAdditionalPgsIterations(DOLL.eased));
      const [v, w, c, mass] = [cut.linvel(), cut.angvel(), cut.worldCom(), cut.mass()];
      const bears = (side: boolean): number => DOLL.bears * s.bodies.reduce((sum, b, i) => sum + (s.ups[i] === l && goes[i] === side ? b.mass() : 0), 0);
      const share = volumeOf(far) / (volumeOf(near) + volumeOf(far));
      const over = s.ups[l] < 0 ? 0 : s.bodies[s.ups[l]].mass();
      while (cut.numColliders()) f.world.removeCollider(cut.collider(0), false);
      const stub = Math.max(mass * (1 - share), over / DOLL.ratio, bears(false));
      flesh(cut, near, stub, stub < over * DOLL.slight.under);
      flesh(body, far, Math.max(mass * share, bears(true)), false);
      for (const half of [cut, body]) { // and goes on as that place of the whole went
        half.recomputeMassPropertiesFromColliders();
        const m = half.worldCom();
        const [x, y, z] = [m.x - c.x, m.y - c.y, m.z - c.z];
        half.setLinvel({ x: v.x + w.y * z - w.z * y, y: v.y + w.z * x - w.x * z, z: v.z + w.x * y - w.y * x }, true);
        half.setAngvel(w, true);
      }

      const pick = <T>(of: readonly T[], which: readonly number[]): T[] => which.map((i) => of[i]);
      const other: Limbs = {
        bodies: [body, ...pick(s.bodies, off)], of: [s.of[l], ...pick(s.of, off)], solids: [far, ...pick(s.solids, off)],
        ups: [-1, ...off.map((i) => (s.ups[i] === l ? 0 : there.get(s.ups[i])!))],
        joints: [], ride, held, trunk: 0, limbed: false, age: s.age, risen: s.risen, up: false, down: s.age, legless: false,
      };
      other.trunk = other.bodies.reduce((best, b, i) => (b.mass() > other.bodies[best].mass() ? i : best), 0);
      const joints = s.joints.splice(0);
      for (const j of joints) {
        if (!goes[j.child]) s.joints.push({ ...j, child: stays.get(j.child)! });
        else if (s.ups[j.child] !== l) other.joints.push({ ...j, child: there.get(j.child)!, share: 0 }); // (nothing holds any more in what is off)
        else {
          f.world.removeImpulseJoint(j.joint, true);
          hang(other, there.get(j.child)!, j.at, j.holds, 0);
        }
      }
      if (plan.bodies[s.of[l]].leg && s.up) { // it goes down at once, to the side it has no leg on
        const [mid, m] = [s.bodies[s.trunk].worldCom(), body.worldCom()];
        const level = Math.hypot(m.x - mid.x, m.z - mid.z);
        if (level > 0.03) s.way = [(m.x - mid.x) / level, 0, (m.z - mid.z) / level];
        s.legless = true;
      }
      s.solids[l] = near;
      s.trunk = stays.get(s.trunk) ?? stays.get(l)!;
      s.ups = on.map((i) => (s.ups[i] < 0 ? -1 : stays.get(s.ups[i])!));
      s.of = pick(s.of, on);
      s.solids = pick(s.solids, on);
      s.bodies.splice(0, s.bodies.length, ...pick(s.bodies, on));
      f.regroup(doll);
      return live(other);
    }

    const doll: Doll = {
      plan, bodies: s.bodies, matter: birth.matter,
      get jointed() { return s.bodies.length > 1; },
      get trunk() { return s.trunk; },
      get age() { return s.age; },
      get mass() { return weigh(s.bodies); },
      get still() { return f.lies(doll); },
      passes: (a, b) => plan.passes.has(Math.min(s.of[a], s.of[b]) * 64 + Math.max(s.of[a], s.of[b])),
      up: () => s.up,
      soft: () => (s.up || Math.abs(s.bodies[s.trunk].linvel().y) > DOLL.soft.falls ? 0 : DOLL.soft.drags * Math.min(1, (s.age - s.down) / DOLL.soft.over)),
      before(h) {
        s.age += h;
        if (f.lies(doll)) return;
        hold();
        lean(h);
        rein();
      },
      slack(share, bone) {
        if (bone === undefined) return void s.joints.forEach((j) => (j.share = Math.min(j.share, share)));
        let i = s.ride[bone];
        const limb = new Set<number>();
        for (let n = 0; n < 3 && i >= 0; n++, i = s.ups[i]) limb.add(i); // (the part struck and the two joints above it)
        for (const j of s.joints) if (limb.has(j.child) && j.child !== s.trunk) j.share = Math.min(j.share, share);
      },
      strike(bone, p, dir, push) {
        if (f.lies(doll)) f.rouse(doll);
        const level = Math.hypot(dir[0], dir[2]);
        if (s.age < 0.1 && level > 0.2 && !s.legless) s.way = [dir[0] / level, 0, dir[2] / level];
        let left = Math.min(push, DOLL.blow.whole * weigh(s.bodies));
        for (let i = s.ride[bone], first = true; i >= 0 && left > 0.01; first = false, i = s.ups[i]) {
          const b = s.bodies[i];
          const take = s.ups[i] < 0 ? left : Math.min(left, b.mass() * DOLL.blow.part);
          const J = { x: dir[0] * take, y: (dir[1] > 0 ? dir[1] * DOLL.blow.lift : dir[1]) * take, z: dir[2] * take };
          if (first) b.applyImpulseAtPoint(J, { x: p[0], y: p[1], z: p[2] }, true);
          else b.applyImpulse(J, true);
          left -= take;
        }
      },
      toss(v, w) {
        if (f.lies(doll)) f.rouse(doll);
        const total = weigh(s.bodies);
        const mid = s.bodies.reduce((sum, b) => { const c = b.worldCom(); return plus(sum, [(c.x * b.mass()) / total, (c.y * b.mass()) / total, (c.z * b.mass()) / total]); }, [0, 0, 0] as V);
        for (const b of s.bodies) {
          const [c, had, turns] = [b.worldCom(), b.linvel(), b.angvel()];
          const [x, y, z] = [c.x - mid[0], c.y - mid[1], c.z - mid[2]];
          b.setLinvel({ x: had.x + v[0] + w[1] * z - w[2] * y, y: had.y + v[1] + w[2] * x - w[0] * z, z: had.z + v[2] + w[0] * y - w[1] * x }, true);
          b.setAngvel({ x: turns.x + w[0], y: turns.y + w[1], z: turns.z + w[2] }, true);
        }
      },
      split,
      middle() {
        const { x, y, z } = s.bodies[s.trunk].worldCom();
        return [x, y, z];
      },
      places(out) {
        const sinks = s.risen * Math.max(0, 1 - s.age / DOLL.sinks);
        const [qs, ps] = [s.bodies.map(turnNow), s.bodies.map(placeNow)];
        for (let b = 0; b < birth.bones; b++) {
          const [q, p, h] = [qs[s.ride[b]], ps[s.ride[b]], s.held[b]];
          const d = rotate(q, h.p);
          out.wq.set(norm(mul(q, h.q)), b * 4);
          out.wp[b * 3] = p[0] + d[0];
          out.wp[b * 3 + 1] = p[1] + d[1] - sinks;
          out.wp[b * 3 + 2] = p[2] + d[2];
        }
      },
    };
    f.add(doll);
    return doll;
  }

  return live(born());
}
