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
  rise: 0.7, // m/s anything goes up at, at the most, in the first moments: nothing here flies
  within: 0.003, // metres two pieces may start within one another and still push
  stand: [0.45, 4, 0.3], // seconds after the break between which what still stands on its end is let fall, and how often it is looked at
  tired: 1.8, // seconds after the last blow from which what still stirs is rubbed to rest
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
  /** Somebody of that breadth walks there, at his feet's place: what he comes against gives way (render/physics/fallen.ts pushes it). */
  meet(feet: V3, r: number): void;
  /** Takes it out of the physics; what lay on it falls. */
  remove(): void;
}

/** How a heap that lies is let go, by its thing. */
const LOOSENS = new WeakMap<Thing, () => void>();
const stir = (f: Fallen, t: Thing): void => {
  const loosen = LOOSENS.get(t);
  if (loosen) loosen();
  else f.rouse(t);
};

/** Lets a thing's pieces fall: `middles` and `turns` where each is now, `yaw` the thing's own turn, `heart` its middle, `ground` how high the floor is there. */
export function letFall(f: Fallen, pieces: readonly Piece[], middles: readonly V3[], turns: readonly Turn[], yaw: number, heart: V3, blow: Push, matter: KnockMatter, kg = Infinity, ground: (x: number, z: number) => number = () => -Infinity): FallingPieces {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const free: number[] = []; // the seconds until each is let go
  const bodies: RigidBody[] = pieces.map((p, i) => {
    const body = f.world.createRigidBody(looseBody(middles[i], turns[i]));
    shapes(f, p, body, s, c, ground(middles[i].x, middles[i].z) - middles[i].y);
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
    const loose = stands[i].over || middles[i].y - stands[i].half > ground(middles[i].x, middles[i].z) + 0.03 ? 1 : 0.1; // (what lies on the floor already has nowhere to turn: it would be driven into it)
    b.setAngvel({
      x: (clamp((ry * blow.dir.z - rz * blow.dir.y) * spin, 6) + lz * tip + any()) * loose,
      y: clamp((rz * blow.dir.x - rx * blow.dir.z) * spin, 6) + any() * 0.5,
      z: (clamp((rx * blow.dir.y - ry * blow.dir.x) * spin, 6) - lx * tip + any()) * loose,
    }, true);
  };
  /**
   * Boards on boards rub: what still stirs some seconds after the last blow is slowed, and what has hardly moved for a while is held all but still.
   * Once all of it is, it is held where it lies, as the ground is (a splinter pinched under a hoop would tremble for ever, and keep the heap awake),
   * until something moves it (`loosen`). It is not put to sleep: a body told to sleep while what it touches is awake, or while a neighbour already
   * sleeps, goes on sinking through its floor although it says that it sleeps (seen on 2026-12-28 in Rapier 0.21).
   */
  const slow = bodies.map(() => 0);
  let [lain, since] = [false, 0]; // (held where it lies; seconds since it was last asked whether anything comes upon it)
  const calmDown = (h: number): void => {
    bodies.forEach((b, i) => rub(b, i, h));
    if (held > 0 || bodies.some((b, i) => (!b.isSleeping() && slow[i] < 0.5) || (age < FALLING.stand[1] && stillStands(i))) || pressed()) return;
    lain = true;
    for (const b of bodies) {
      b.setLinvel({ x: 0, y: 0, z: 0 }, false);
      b.setAngvel({ x: 0, y: 0, z: 0 }, false);
      b.setBodyType(RigidBodyType.Fixed, false);
    }
  };
  /** Lets it move again, and whatever leans on it. */
  const loosen = (): void => {
    if (!lain) return;
    const on = leaning();
    lain = false;
    stirred = Math.min(stirred, FALLING.tired - 0.6);
    slow.fill(0);
    for (const b of bodies) if (b.isValid()) b.setBodyType(RigidBodyType.Dynamic, true);
    for (const t of on) stir(f, t);
  };
  /** The other things that lie on or against its pieces. */
  const leaning = (): Thing[] => [...f.things].filter((t) => t !== thing && t.bodies.some((b) => b.isValid() && gap(b) < FALLING.near && bodies.some((own) => own.isValid() && contact(own, b, 0.02) !== null)));
  /** Whether something else that moves is all but upon it: another heap coming down, one of the slain. */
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
  const rub = (b: RigidBody, i: number, h: number): void => {
    if (b.isSleeping() || !b.isDynamic()) return;
    const [v, w] = [b.linvel(), b.angvel()];
    const [going, turning] = [Math.hypot(v.x, v.y, v.z), Math.hypot(w.x, w.y, w.z)];
    const weary = 1 + 2 * (stirred - FALLING.tired); // (the longer it has been at it the sooner)
    slow[i] = going < 0.25 * weary && turning < 2.5 * weary ? slow[i] + h : 0;
    if (going > 0.6 * weary || turning > 3 * weary) return;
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
    // Outward and the way the blow went; where something holds it up from there, any other way.
    const other = tried[i]++ * (Math.random() - 0.5) * 3;
    const [ax, az] = [p.x - heart.x + blow.dir.x * 0.2, p.z - heart.z + blow.dir.z * 0.2];
    const [ox, oz] = [ax * Math.cos(other) - az * Math.sin(other), ax * Math.sin(other) + az * Math.cos(other)];
    const o = Math.hypot(ox, oz) || 1;
    const over = stands[i].over * (0.9 + Math.random() * 0.5) * Math.min(4, 1 + 0.5 * (tried[i] - 1)); // (the more of it, the more leans on it)
    b.setLinvel({ x: (ox / o) * over * stands[i].half, y: v.y, z: (oz / o) * over * stands[i].half }, true);
    b.setAngvel({ x: (oz / o) * over, y: w.y, z: -(ox / o) * over }, true);
  });
  /** Uneven ground is a sheet with nothing under it (render/physics/fallen.ts `tile`), and a thin board pressed on by others slips through: it is put back on it. */
  const keepUp = (): void => {
    for (const b of bodies) {
      if (b.isSleeping() || !b.isDynamic()) continue;
      const p = b.translation();
      if (p.y > ground(p.x, p.z) + 0.05) continue;
      const floor = sheet(ground, p.x, p.z);
      if (p.y > floor - 0.004) continue;
      const v = b.linvel();
      b.setTranslation({ x: p.x, y: floor + 0.012, z: p.z }, false);
      b.setLinvel({ x: v.x * 0.5, y: Math.max(0, v.y), z: v.z * 0.5 }, false);
    }
  };
  const thing: Thing = {
    bodies, matter,
    up: () => true, // (it comes to rest by itself: `calmDown`)
    passes: (a, b) => rings[a] || rings[b] || within.has(a * bodies.length + b), // (a hoop starts about its staves, and they fall out of it; and what was built into one another is not thrown apart by it)
    before(h) {
      if (lain) {
        since += h;
        if (since < FALLING.asks) return;
        since = 0;
        if (pressed()) loosen();
        return;
      }
      keepUp();
      stirred += h;
      if (stirred > FALLING.tired) calmDown(h);
      if (age > FALLING.stand[1]) return;
      const last = age;
      age += h;
      if (age > FALLING.stand[0] && Math.floor(age / FALLING.stand[2]) !== Math.floor(last / FALLING.stand[2])) topple();
      if (age < 1) for (const b of bodies) {
        const v = b.linvel();
        const k = Math.min(1, (FALLING.fast + 9.81 * age) / Math.max(1e-6, Math.hypot(v.x, v.z)));
        if (v.y > FALLING.rise || k < 1) b.setLinvel({ x: v.x * k, y: Math.min(v.y, FALLING.rise), z: v.z * k }, false);
      }
      free.forEach((t, i) => {
        if (t < 0 || t > age) return;
        free[i] = -1;
        held--;
        letGo(i);
      });
    },
  };
  f.add(thing);
  LOOSENS.set(thing, loosen);
  return {
    thing,
    at(i) {
      return { p: bodies[i].translation(), q: bodies[i].rotation() };
    },
    awake: () => !lain && (held > 0 || bodies.some((b) => b.isValid() && !b.isSleeping())),
    meet({ x, y, z }, r) {
      if (lain && bodies.some((b) => {
        const p = b.translation();
        return p.y > y - 0.5 && p.y < y + Math.max(FALLEN.kneeHigh, r * 2) && Math.hypot(p.x - x, p.z - z) < r + 0.07;
      })) loosen();
    },
    remove() {
      if (!f.things.has(thing)) return; // (all of it was cleared away: render/physics/fallen.ts `clear`)
      const on = leaning();
      f.remove(thing);
      for (const t of on) stir(f, t);
    },
    strike({ at, dir, push }, r) {
      if (!bodies.some((b) => b.isValid() && Math.hypot(b.translation().x - at.x, b.translation().y - at.y, b.translation().z - at.z) <= r)) return;
      loosen();
      stirred = 0;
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
function sheet(ground: (x: number, z: number) => number, x: number, z: number): number {
  const step = FALLEN.tile / FALLEN.cells;
  const [i, j] = [Math.floor(x / step), Math.floor(z / step)];
  const [u, v] = [x / step - i, z / step - j];
  const at = (a: number, b: number): number => ground((i + a) * step, (j + b) * step);
  return Math.min((at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v, ground(x, z) + 0.05);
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
function standing(p: Piece): { half: number; over: number; reach: number } {
  const [min, max] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (const h of p.hulls) for (let k = 0; k < h.length; k++) {
    min[k % 3] = Math.min(min[k % 3], h[k]);
    max[k % 3] = Math.max(max[k % 3], h[k]);
  }
  const [half, foot] = [(max[1] - min[1]) / 2, Math.min(max[0] - min[0], max[2] - min[2]) / 2];
  const reach = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]); // (no further from its middle than its whole diagonal)
  if (p.ring || half < foot * 1.5) return { half, over: 0, reach };
  const far = Math.hypot(half, foot);
  return { half, reach, over: 1.6 * Math.sqrt((2 * 9.81 * (far - half)) / ((4 / 3) * far * far)) };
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
const touching = (a: RigidBody, b: RigidBody): boolean => (contact(a, b, 0) ?? 0) < -FALLING.within;
/** How far two bodies are apart (less than nothing: within one another), if no more than `most`. */
function contact(a: RigidBody, b: RigidBody, most: number): number | null {
  let least: number | null = null;
  for (let i = 0; i < a.numColliders(); i++) for (let j = 0; j < b.numColliders(); j++) {
    const c = a.collider(i).contactCollider(b.collider(j), most);
    if (c && (least === null || c.distance < least)) least = c.distance;
  }
  return least;
}

const clamp = (v: number, m: number): number => Math.max(-m, Math.min(m, v));

/** A piece's solids on its body: a hull to each of its parts, a hoop as eight bars in a round. None reaches under `floor` (from its middle) as it starts: a pale that was let into the ground would stand there for ever. */
function shapes(f: Fallen, p: Piece, body: RigidBody, s: number, c: number, floor: number): void {
  const m = middleOf(p);
  const dense = HEAVY[p.matter] ?? 700;
  const turned = (x: number, y: number, z: number): [number, number, number] => [x * c + z * s, y, z * c - x * s];
  const put = (desc: ColliderDesc, mass: number): void => void f.shape(desc.setMass(Math.max(LEAST, mass)).setFriction(0.72).setRestitution(p.matter === 'iron' ? 0.25 : 0.06), body, true);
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
