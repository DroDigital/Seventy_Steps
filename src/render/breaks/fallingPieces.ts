/**
 * The pieces of a broken thing as bodies in the one physics of what has fallen (render/physics/fallen.ts; docs/IMPACT.md §5): each of its own
 * weight and its own shape, held as it was built until what holds it gives, nearest the blow first. The push is the blow's own momentum and
 * no more, shared among what was near it, so that boards tumble and drop. Read with the physics itself, beside the scene: nothing here is
 * asked before that is there.
 */

import { ColliderDesc, RigidBodyType, type RigidBody } from '@dimforge/rapier3d';
import type { V3 } from '../../core/geom';
import { FALLEN, looseBody, type Fallen, type Thing } from '../physics/fallen';
import type { KnockMatter } from '../physics/knocks';
import { volume } from './cut';
import type { Piece } from './comeApart';
import { middleOf, type Turn } from './pieceMesh';

export const FALLING = {
  wave: 0.2, // seconds the parting takes to run a metre from the blow...
  last: 0.34, // ...and at the most until the last joint has gone
  share: 0.28, // metres from the blow at which a piece has a third of the push
  fast: 2.7, // m/s the quickest piece leaves at, at the most
  along: 0.62, // m/s everything goes the blow's own way by, at the most...
  aside: 0.28, // ...and across it
  lean: 0.42, // m/s a piece leans outward by as it is let go: neither a wall of boards nor a ring of staves stands by itself
  turn: 1.1, // radians a second it begins to turn by, at the most
  slack: 0.965, // of its size is a piece's shape, so that neighbours do not start within one another
  rise: 0.7, // m/s anything goes up at, at the most: nothing here flies
  within: 0.003, // metres two pieces may start within one another and still push
  stand: [0.45, 4, 0.3], // seconds after the break between which what still stands on its end is let fall, and how often it is looked at
  tired: 1.8, // seconds after the last blow from which what still stirs is rubbed to rest
  lately: 0.2, // seconds over which it is asked whether a piece goes one way or to and fro...
  steady: 0.6, // ...and the share of its speed that must go one way
  patience: 1.6, // seconds of that, without sinking, before it is rubbed to rest all the same
  sinks: [0.02, 0.1], // m/s downward from which such a piece is on its way over: at first, and once the patience is out (a fall has gathered speed by then)
  falls: 1.5, // seconds a fall is given after that: no board takes longer over it
  high: 0.12, // metres its middle must be above the floor for that
  still: 0.3, // seconds each piece must have been slow before the heap may rest
  near: 0.9, // metres between the middles of a piece and of another thing's body at which they may touch
  stirs: 0.3, // m/s from which another thing's body is said to move
  asks: 0.1, // seconds between two looks at what comes upon a heap that lies
  apart: 6, // metres from its middle beyond which nothing else touches its pieces
  struck: 2, // m/s a blow sends a lying piece off at, at the most
} as const;

/** Kilogrammes to a cubic metre. */
const HEAVY: Partial<Record<KnockMatter, number>> = { wood: 620, pottery: 1100, glass: 2500, iron: 2600 }; // (iron: the hoops are modelled ten times as thick as they are)
const LEAST = 0.06; // kg of the lightest splinter

/** A blow in the world: where, which way, and newton-seconds. */
export interface Push { at: V3; dir: V3; push: number }

export interface FallingPieces {
  readonly thing: Thing;
  /** Where a piece is, and how it is turned. */
  at(piece: number): { p: V3; q: Turn };
  /** Whether anything of it still moves (or waits to be let go). */
  awake(): boolean;
  /** A later blow, or a shot, to what lies within `r` metres of it. */
  strike(push: Push, r: number): void;
}

/** Lets a thing's pieces fall: `middles` and `turns` where each is now, `yaw` the thing's own turn, `heart` its middle, `ground` how high the floor is there. */
export function letFall(f: Fallen, pieces: readonly Piece[], middles: readonly V3[], turns: readonly Turn[], yaw: number, heart: V3, blow: Push, matter: KnockMatter, kg = Infinity, ground: (x: number, z: number, y?: number) => number = () => -Infinity): FallingPieces {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const free: number[] = []; // the seconds until each is let go
  const bodies: RigidBody[] = pieces.map((p, i) => {
    const body = f.world.createRigidBody(looseBody(middles[i], turns[i]).setCanSleep(false)); // (it lies when the heap does: one that slept by itself would not be known to lie, and what leans on it would stay up when it goes)
    shapes(f, p, body, s, c, ground(middles[i].x, middles[i].z, middles[i].y) - middles[i].y);
    const d = Math.hypot(middles[i].x - blow.at.x, middles[i].y - blow.at.y, middles[i].z - blow.at.z);
    free.push(blow.push > 0 ? Math.min(FALLING.last, Math.max(0, d - 0.15) * FALLING.wave * (0.6 + Math.random() * 1.1)) : 0);
    body.setBodyType(RigidBodyType.Fixed, false);
    return body;
  });
  // No thing weighs more than one of its kind does, however thick it is modelled.
  const heavy = kg / bodies.reduce((sum, b) => sum + b.mass(), 0);
  if (heavy < 1) for (const b of bodies) {
    for (let k = 0; k < b.numColliders(); k++) b.collider(k).setMass(Math.max(LEAST / 4, b.collider(k).mass() * heavy));
    b.recomputeMassPropertiesFromColliders();
  }
  const weights = bodies.map((_, i) => Math.exp(-Math.hypot(middles[i].x - blow.at.x, middles[i].y - blow.at.y, middles[i].z - blow.at.z) / FALLING.share));
  const all = weights.reduce((a, b) => a + b, 0) || 1;
  const rings = pieces.map((p) => !!p.ring);
  const stands = pieces.map(standing);
  const within = overlapping(bodies, stands.map((q) => q.reach));
  let [age, held, stirred] = [0, bodies.length, 0]; // (seconds since it broke, pieces not yet let go, seconds since the last blow)
  const letGo = (i: number): void => {
    const b = bodies[i];
    b.setBodyType(RigidBodyType.Dynamic, true);
    const m = b.mass();
    const v = Math.min(FALLING.fast, (blow.push * weights[i]) / all / m);
    const [ox, oz] = [middles[i].x - heart.x, middles[i].z - heart.z];
    const o = Math.hypot(ox, oz) || 1;
    // Out from the heart of the thing and the way the blow went, no two alike: what was struck falls in on the rest, what is behind falls away; and it tips over its own foot, far enough not to stand there.
    const lean = rings[i] ? 0.12 : FALLING.lean * Math.random() * Math.min(1, o / 0.2);
    const [along, aside] = [FALLING.along * (0.35 + Math.random() * 0.65), FALLING.aside * (Math.random() - 0.5) * 2];
    const [lx, lz] = [(ox / o) * lean + blow.dir.x * along + blow.dir.z * aside, (oz / o) * lean + blow.dir.z * along - blow.dir.x * aside];
    const tip = Math.max(Math.hypot(lx, lz) / Math.max(0.15, stands[i].half), stands[i].over) / Math.max(0.05, Math.hypot(lx, lz));
    b.setLinvel({ x: blow.dir.x * v + lx, y: blow.dir.y * v * 0.6, z: blow.dir.z * v + lz }, true);
    // It turns about its own middle by how far off that the blow took it, and never quite as its neighbour does.
    const [rx, ry, rz] = [blow.at.x - middles[i].x, blow.at.y - middles[i].y, blow.at.z - middles[i].z];
    const spin = Math.min(5, v * 2.4) / Math.max(0.12, Math.hypot(rx, ry, rz));
    const any = (): number => (Math.random() - 0.5) * 2 * FALLING.turn;
    const loose = stands[i].over || middles[i].y - stands[i].half > ground(middles[i].x, middles[i].z, middles[i].y) + 0.03 ? 1 : 0.1; // (what lies on the floor already has nowhere to turn: it would be driven into it)
    b.setAngvel({
      x: (clamp((ry * blow.dir.z - rz * blow.dir.y) * spin, 6) + lz * tip + any()) * loose,
      y: clamp((rz * blow.dir.x - rx * blow.dir.z) * spin, 6) + any() * 0.5,
      z: (clamp((rx * blow.dir.y - ry * blow.dir.x) * spin, 6) - lx * tip + any()) * loose,
    }, true);
  };
  /**
   * Boards on boards rub: what still trembles some seconds after the last blow is slowed, and what has hardly moved for a while is held all but still
   * (a splinter pinched under a hoop would tremble for ever). What goes one way, however slowly, is let go on: it is a board on its way over, and
   * would else hang in the air. When all of it is slow it may rest (`up`), and the physics makes it as fast as the ground, until a blow, a walker or
   * what it lay on lets it go (render/physics/fallen.ts `rest`, `rouse`).
   */
  const slow = bodies.map(() => 0);
  const course = bodies.map(() => [0, 0, 0, 0, 0, 0]); // how each has gone and turned of late, to and fro taken together
  const calm = (): boolean => held === 0 && bodies.every((b, i) => (b.isSleeping() || slow[i] > FALLING.still) && !(age < FALLING.stand[1] && stillStands(i)));
  let [lain, since] = [false, 0]; // (it was at rest when last asked; seconds since it was asked whether anything comes upon it)
  /** It moves again: as light in the air as it was. */
  const again = (): void => {
    lain = false;
    stirred = Math.min(stirred, FALLING.tired - 0.6);
    slow.fill(0);
    nudged.fill(0);
    for (const c of course) c.fill(0);
    for (const b of bodies) {
      b.setLinearDamping(0.12);
      b.setAngularDamping(0.6);
    }
  };
  /** Whether something that moves is all but upon it: another heap coming down, one of the slain. A lying heap gives under that, which the physics by itself does not ask: to it what lies is ground. */
  const pressed = (): boolean => [...f.things].some((t) => t !== thing && t.bodies.some((b) => {
    if (!b.isValid() || !b.isDynamic() || b.isSleeping()) return false;
    const v = b.linvel();
    return Math.hypot(v.x, v.y, v.z) > FALLING.stirs && gap(b) < FALLING.near;
  }));
  /** Metres from another body's middle to the nearest middle of a piece. */
  const gap = (b: RigidBody): number => {
    const p = b.translation();
    if (Math.hypot(p.x - heart.x, p.z - heart.z) > FALLING.apart) return Infinity;
    return Math.min(...bodies.map((own) => {
      const q = own.translation();
      return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    }));
  };
  const nudged = bodies.map(() => 0); // when each was last sent over, by `stirred`
  const above = (b: RigidBody): number => b.translation().y - ground(b.translation().x, b.translation().z, b.translation().y);
  const rub = (b: RigidBody, i: number, h: number): void => {
    if (b.isSleeping() || !b.isDynamic()) return;
    const [v, w] = [b.linvel(), b.angvel()];
    const [going, turning] = [Math.hypot(v.x, v.y, v.z), Math.hypot(w.x, w.y, w.z)];
    const weary = 1 + 2 * (stirred - FALLING.tired); // (the longer it has been at it the sooner)
    const c = course[i];
    const part = Math.min(1, h / FALLING.lately);
    [v.x, v.y, v.z, w.x, w.y, w.z].forEach((now, k) => { c[k] += (now - c[k]) * part; });
    const steady = Math.hypot(c[0], c[1], c[2]) > FALLING.steady * going || Math.hypot(c[3], c[4], c[5]) > FALLING.steady * turning;
    const over = stirred - Math.max(FALLING.tired, nudged[i]) - FALLING.patience; // seconds since the patience with it was out
    const late = over > 0;
    const sinks = steady && over < FALLING.falls && c[1] < -FALLING.sinks[late ? 1 : 0] && above(b) > FALLING.high; // (a true fall, which the floor ends by itself; what is pinched only creeps)
    slow[i] = going < 0.25 * weary && turning < 2.5 * weary && !sinks ? slow[i] + h : 0;
    if (sinks || (steady && !late) || going > 0.6 * weary || turning > 3 * weary) return;
    const left = (slow[i] > 0.4 ? 0.3 : 0.88) ** (h * 60);
    b.setLinvel({ x: v.x * left, y: v.y * (weary > 4 ? left : 1), z: v.z * left }, false);
    b.setAngvel({ x: w.x * left, y: w.y * left, z: w.z * left }, false);
  };
  const tried = bodies.map(() => 0); // how often each has been let go over already
  /** What stands on its end by itself, held by nothing any more, goes over: a post of a broken crate is no post. */
  const stillStands = (i: number): boolean => !!stands[i].over && bodies[i].isDynamic() && Math.abs(turnedUp(turns[i], bodies[i].rotation())) > 0.8;
  const topple = (): void => bodies.forEach((b, i) => {
    if (!stillStands(i)) return;
    const [v, w] = [b.linvel(), b.angvel()];
    if (Math.hypot(v.x, v.z) > 0.35 || Math.hypot(w.x, w.z) > 0.8) return;
    const p = b.translation();
    // Outward and the way the blow went, a board over its flat side; where something holds it up from there, any other way.
    const other = tried[i]++ * (Math.random() - 0.5) * 3;
    const [ax, az] = [p.x - heart.x + blow.dir.x * 0.2, p.z - heart.z + blow.dir.z * 0.2];
    let [ox, oz] = [ax * Math.cos(other) - az * Math.sin(other), ax * Math.sin(other) + az * Math.cos(other)];
    if (stands[i].thin) {
      const [x, z] = stands[i].thin === 'x' ? [c, -s] : [s, c];
      const [fx, , fz] = turnBy(b.rotation(), x, 0, z);
      const way = ox * fx + oz * fz < 0 ? -1 : 1;
      [ox, oz] = [fx * way, fz * way];
    }
    const o = Math.hypot(ox, oz) || 1;
    const over = stands[i].over * (0.9 + Math.random() * 0.5) * Math.min(4, 1 + 0.5 * (tried[i] - 1)); // (the more of it, the more leans on it)
    const [going, turning] = [{ x: (ox / o) * over * stands[i].half, y: v.y, z: (oz / o) * over * stands[i].half }, { x: (oz / o) * over, y: w.y, z: -(ox / o) * over }];
    b.setLinvel(going, true);
    b.setAngvel(turning, true);
    nudged[i] = stirred;
    course[i] = [going.x, going.y, going.z, turning.x, turning.y, turning.z]; // (that is its way from now on: else it would be rubbed off again as a tremble)
  });
  /** Uneven ground is a sheet with nothing under it (render/physics/fallen.ts `tile`), and a thin board pressed on by others slips through: it is put back on it. */
  const keepUp = (): void => {
    for (const b of bodies) {
      if (b.isSleeping() || !b.isDynamic()) continue;
      const p = b.translation();
      if (p.y > ground(p.x, p.z, p.y) + 0.05) continue;
      const floor = sheet(ground, p.x, p.z, p.y);
      if (p.y > floor - 0.004) continue;
      const v = b.linvel();
      b.setTranslation({ x: p.x, y: floor + 0.012, z: p.z }, false);
      b.setLinvel({ x: v.x * 0.5, y: Math.max(0, v.y), z: v.z * 0.5 }, false);
    }
  };
  /** Boards that press on one another squeeze a splinter out as fast as a shot: nothing here goes faster than it was thrown, but by falling. */
  const hold = (): void => {
    for (const b of bodies) {
      if (b.isSleeping() || !b.isDynamic()) continue;
      const v = b.linvel();
      const k = Math.min(1, FALLING.fast * 1.2 / Math.max(1e-6, Math.hypot(v.x, v.z)));
      if (v.y > FALLING.rise || k < 1) b.setLinvel({ x: v.x * k, y: Math.min(v.y, FALLING.rise), z: v.z * k }, false);
    }
  };
  const thing: Thing = {
    bodies, matter,
    up: () => !calm(),
    passes: (a, b) => rings[a] || rings[b] || within.has(a * bodies.length + b), // (a hoop starts about its staves, and they fall out of it; and what was built into one another is not thrown apart by it)
    before(h) {
      if (held === 0 && f.lies(thing)) {
        lain = true;
        since += h;
        if (since < FALLING.asks) return;
        since = 0;
        if (pressed()) f.rouse(thing);
        return;
      }
      if (lain) again();
      keepUp();
      hold();
      stirred += h;
      if (stirred > FALLING.tired) bodies.forEach((b, i) => rub(b, i, h));
      if (age > FALLING.stand[1]) return;
      const last = age;
      age += h;
      if (age > FALLING.stand[0] && Math.floor(age / FALLING.stand[2]) !== Math.floor(last / FALLING.stand[2])) topple();
      free.forEach((t, i) => {
        if (t < 0 || t > age) return;
        free[i] = -1;
        held--;
        letGo(i);
      });
    },
  };
  f.add(thing);
  return {
    thing,
    at(i) {
      return { p: bodies[i].translation(), q: bodies[i].rotation() };
    },
    awake: () => held > 0 || !f.lies(thing),
    strike({ at, dir, push }, r) {
      if (!bodies.some((b) => b.isValid() && Math.hypot(b.translation().x - at.x, b.translation().y - at.y, b.translation().z - at.z) <= r)) return;
      f.rouse(thing);
      stirred = 0;
      nudged.fill(0);
      for (const b of bodies) {
        if (!b.isValid() || b.isFixed()) continue; // (not yet let go)
        const p = b.translation();
        const d = Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z);
        if (d > r) continue;
        const k = Math.min(FALLING.struck * b.mass(), push * 0.4 * (1 - d / (r * 1.4)));
        b.applyImpulseAtPoint({ x: dir.x * k, y: Math.max(dir.y, 0.12) * k, z: dir.z * k }, { x: p.x + (Math.random() - 0.5) * 0.12, y: p.y + 0.04, z: p.z + (Math.random() - 0.5) * 0.12 }, true);
      }
    },
  };
}

/** How high the ground is as the physics has it: level or sloping between the corners of its cells. */
function sheet(ground: (x: number, z: number, y?: number) => number, x: number, z: number, y: number): number {
  const step = FALLEN.tile / FALLEN.cells;
  const [i, j] = [Math.floor(x / step), Math.floor(z / step)];
  const [u, v] = [x / step - i, z / step - j];
  const at = (a: number, b: number): number => ground((i + a) * step, (j + b) * step, y);
  return Math.min((at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v, ground(x, z, y) + 0.05);
}

/** How far a piece's own upright, as it stood under `from`, still points up under `q`: 1 as it stood, 0 lying. */
function turnedUp(from: Turn, q: Turn): number {
  // The piece's own axis that was up: from⁻¹ on (0, 1, 0); and that under q.
  const [x, y, z] = turnBy({ x: -from.x, y: -from.y, z: -from.z, w: from.w }, 0, 1, 0);
  return turnBy(q, x, y, z)[1];
}
function turnBy(q: Turn, x: number, y: number, z: number): [number, number, number] {
  const [tx, ty, tz] = [2 * (q.y * z - q.z * y), 2 * (q.z * x - q.x * z), 2 * (q.x * y - q.y * x)];
  return [x + q.w * tx + q.y * tz - q.z * ty, y + q.w * ty + q.z * tx - q.x * tz, z + q.w * tz + q.x * ty - q.y * tx];
}

/** Half a piece's height, and the turning (radians a second) that carries it over its own foot. */
function standing(p: Piece): { half: number; over: number; reach: number; thin?: 'x' | 'z' } {
  const [min, max] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (const h of p.hulls) for (let k = 0; k < h.length; k++) {
    min[k % 3] = Math.min(min[k % 3], h[k]);
    max[k % 3] = Math.max(max[k % 3], h[k]);
  }
  const [half, foot] = [(max[1] - min[1]) / 2, Math.min(max[0] - min[0], max[2] - min[2]) / 2];
  const reach = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]); // (no further from its middle than its whole diagonal)
  if (p.ring || half < foot * 1.5) return { half, over: 0, reach };
  const far = Math.hypot(half, foot);
  const [wide, deep] = [max[0] - min[0], max[2] - min[2]];
  return { half, reach, thin: wide * 1.6 < deep ? 'x' : deep * 1.6 < wide ? 'z' : undefined, over: 1.6 * Math.sqrt((2 * 9.81 * (far - half)) / ((4 / 3) * far * far)) };
}

/** The pairs of pieces whose shapes start within one another by more than a hair (a board let into a post), both ways about. */
function overlapping(bodies: readonly RigidBody[], reaches: readonly number[]): Set<number> {
  const out = new Set<number>();
  const reach = bodies.map((b, i) => ({ ...b.translation(), r: reaches[i] }));
  for (let a = 0; a < bodies.length; a++) for (let b = a + 1; b < bodies.length; b++) {
    const [p, q] = [reach[a], reach[b]];
    if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > p.r + q.r || !touching(bodies[a], bodies[b])) continue;
    out.add(a * bodies.length + b);
    out.add(b * bodies.length + a);
  }
  return out;
}
function touching(a: RigidBody, b: RigidBody): boolean {
  for (let i = 0; i < a.numColliders(); i++) for (let j = 0; j < b.numColliders(); j++) {
    const c = a.collider(i).contactCollider(b.collider(j), 0);
    if (c && c.distance < -FALLING.within) return true;
  }
  return false;
}

const clamp = (v: number, m: number): number => Math.max(-m, Math.min(m, v));

/** A piece's solids on its body: a hull to each of its parts, a hoop as eight bars in a round. None reaches under `floor` (from its middle) as it starts: a pale that was let into the ground would stand there for ever. */
function shapes(f: Fallen, p: Piece, body: RigidBody, s: number, c: number, floor: number): void {
  const m = middleOf(p);
  const dense = HEAVY[p.matter] ?? 700;
  const turned = (x: number, y: number, z: number): [number, number, number] => [x * c + z * s, y, z * c - x * s];
  const put = (desc: ColliderDesc, mass: number): void => void f.shape(desc.setMass(Math.max(LEAST, mass)).setFriction(0.72).setRestitution(p.matter === 'iron' ? 0.25 : 0.06), body, 'own');
  if (p.ring) {
    const { axis, r, wide } = p.ring;
    const N = 8;
    const half2 = Math.atan2(s, c) / 2;
    const [ys, yc] = [Math.sin(half2), Math.cos(half2)];
    const half = [0.012, 0.012, 0.012];
    half[axis] = wide / 2;
    const [u, v] = [0, 1, 2].filter((a) => a !== axis);
    half[v] = r * Math.tan(Math.PI / N);
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      const at = [0, 0, 0];
      at[u] = Math.cos(a) * r * 0.97;
      at[v] = Math.sin(a) * r * 0.97;
      // Turned about the hoop's axis, so that the bar lies along the round, and then as the thing stands.
      const q = [0, 0, 0, Math.cos(a / 2)];
      q[axis] = Math.sin(a / 2) * (axis === 1 ? -1 : 1);
      const rot = { x: yc * q[0] + ys * q[2], y: yc * q[1] + ys * q[3], z: yc * q[2] - ys * q[0], w: yc * q[3] - ys * q[1] };
      const [x, y, z] = turned(at[0], at[1], at[2]);
      put(ColliderDesc.cuboid(half[0], half[1], half[2]).setTranslation(x, y, z).setRotation(rot), (2 * Math.PI * r * wide * 0.005 * 7800) / N);
    }
    return;
  }
  p.hulls.forEach((h, i) => {
    const pts = new Float32Array(h.length);
    const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (let k = 0; k < h.length; k += 3) {
      const q = turned((h[k] - m[0]) * FALLING.slack, (h[k + 1] - m[1]) * FALLING.slack, (h[k + 2] - m[2]) * FALLING.slack);
      q[1] = Math.max(q[1], Math.min(0, floor + 0.004));
      pts.set(q, k);
      for (let a = 0; a < 3; a++) {
        lo[a] = Math.min(lo[a], q[a]);
        hi[a] = Math.max(hi[a], q[a]);
      }
    }
    const room = Math.abs(volume(p.parts[i]?.tris ?? []));
    const box = (hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]);
    const mass = dense * Math.min(room > box * 0.02 ? room : box * 0.12, box);
    const thin = Math.min(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) < 0.004;
    const desc = thin ? null : ColliderDesc.convexHull(pts);
    put(desc ?? ColliderDesc.cuboid(...([0, 1, 2].map((a) => Math.max(0.006, (hi[a] - lo[a]) / 2)) as [number, number, number])).setTranslation((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), mass);
  });
}
