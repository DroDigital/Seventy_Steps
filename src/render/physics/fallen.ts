/**
 * The one physics of what has fallen (docs/IMPACT.md): the slain, what is cut from them, broken things and lumps of flesh, in one world of
 * Rapier's, on the picture's side alone. Its ground is the game's (`world.ground`, laid out in tiles under whatever moves), its walls are
 * the game's colliders near it. Whoever walks through what lies there shoulders it aside with no more than a body's strength. It is
 * stepped some 60 times a second by the picture's own clock, held for as long as a killing blow hangs (`hang`), and what lies still is as fast as the ground and costs nothing.
 */

import { ActiveHooks, ColliderDesc, EventQueue, RigidBodyDesc, RigidBodyType, World, type Collider as Shape, type RigidBody } from '@dimforge/rapier3d';
import type { V3 } from '../../core/geom';
import { isAbsent, type Game } from '../../systems/components';
import { isPilot } from '../../systems/seats';
import type { Collider } from '../../world/colliders';
import { waterOver } from '../wading';
import { knock, type KnockMatter } from './knocks';

export const FALLEN = {
  hertz: 60,
  most: 1 / 30, // seconds of falling at the most to a picture: a hitch is not made up for, and under thirty pictures a second the dead fall slower, instead of making each picture slower still (0.1 until 2026-12-30: six steps to a slow picture, which made the next one slower)
  tile: 4, // metres to a tile of ground
  cells: 16, // ...and so many cells each way across it
  reach: 1.2, // metres about a thing in which walls and ground are laid out
  look: 0.12, // seconds between looks for walls and ground
  bears: 0.12, // the share of another's weight from which a thing that moves, or is taken away, lets that other move that lies on it
  touch: 0.05, // metres apart at which one thing still leans on another
  shove: 260, // newtons a man leans on what lies in his way with; a wider body's more, by its breadth squared
  stiff: 5000, // newtons a metre it is shoved with before that
  kneeHigh: 1.1, // metres over a walker's feet above which he does not shove a thing
  great: 0.8, // metres (half) from which a body, like the investigator's own, shoves what already lies still: an ordinary foe steps over it. Fourteen dead with a crowd about them never came to rest, at 8 ms a step (2026-12-30)
  trodden: 3, // ...and so many things at the most are kept from lying still by feet at one time: the rest are stepped over until those lie
  knock: 1.1, // m/s stopped by in one step to be heard
  quiet: 0.14, // seconds before the same thing is heard again
  still: [0.16, 0.9], // m/s and radians/s under which a thing is coming to rest...
  tires: 1.8, // seconds of moving after which it is let come to rest the sooner
  calm: 0.5, // ...and the seconds of that after which it lies still
  many: 4, // so many things move at one time before each tires the sooner, by as much as they are more
  under: 0.25, // metres under the ground at which a thing is lifted out of it
};

/** What falls as one: a body's bones, a cask's staves. */
export interface Thing {
  bodies: RigidBody[];
  matter: KnockMatter;
  /** Before each step of `h` seconds: its own forces. */
  before?(h: number): void;
  /** Bodies of its own that may pass through one another (by their places in `bodies`); absent: none do. */
  passes?(a: number, b: number): boolean;
  /** Its bodies hang together by joints (one of the slain): it passes through another such while both still fall. */
  jointed?: boolean;
  /** Whether it is still coming down, however slowly: it is not let come to rest. */
  up?(): boolean;
  /** How soft it lies (1/s): what flesh and cloth take from its rolling and sliding. */
  soft?(): number;
  /** The body whose fall is the whole thing's (its trunk), by its place. */
  trunk?: number;
}

export interface Fallen {
  readonly world: World;
  /** Lets `t` fall: its bodies are already in `world`, their shapes made by `shape`. */
  add(t: Thing): void;
  /** Takes it out of the world, bodies, joints and all. */
  remove(t: Thing): void;
  /** Its bodies are not those they were (a blade has parted it): which is which is read anew. */
  regroup(t: Thing): void;
  /** Whether it has come to rest. */
  lies(t: Thing): boolean;
  /** Lets it, and what lies on it, move again: something struck it, or what held it up is gone. */
  rouse(t: Thing): void;
  /** Gives `body` a shape; `hooked`: its thing says what of itself passes through itself (`passes`). */
  shape(desc: ColliderDesc, body: RigidBody, hooked?: boolean): Shape;
  /** The fallen's own things, for a blade or a shot that comes their way. */
  readonly things: ReadonlySet<Thing>;
  update(time: number): void;
  /** The blow that has just killed hangs for so long, and he who struck it with it: nothing falls until it goes on. */
  hang(seconds: number): void;
  clear(): void;
}

interface Walker { x: number; y: number; z: number; r: number; push: number; /** He is on the move, and not only standing there. */ walks: boolean; /** What lies still gives way to him, too. */ wakes: boolean }

const FEET = 0x0001, LOOSE = 0x0002;
const groups = (is: number, meets: number): number => (is << 16) | meets;
const ON_GROUND = groups(FEET, LOOSE), ON_LOOSE = groups(LOOSE, FEET | LOOSE);

export function createFallen(g: Game): Fallen {
  const world = new World({ x: 0, y: -9.81, z: 0 });
  world.integrationParameters.numSolverIterations = 4;
  world.integrationParameters.maxCcdSubsteps = 2;
  const unheard = new EventQueue(true); // nobody reads it: but without one Rapier never asks `hooks` (seen on 2026-12-28, in its source)
  const things = new Set<Thing>();
  const owner = new Map<number, { thing: Thing; i: number }>(); // by a body's handle
  const tiles = new Map<string, Shape>();
  const walls = new Map<Collider, Shape>();
  const calm = new Map<Thing, { still: number; awake: number }>(); // the seconds each has been coming to rest, and moving
  /**
   * Bodies that lay in one another when the later of them began to fall, by their handles: a foe slain where another lies already stands in it.
   * Pressed apart they would be thrown metres high, so each such pair passes through until it has come apart of itself; all the rest of them meets as it should.
   */
  const through = new Map<number, Set<number>>();
  /**
   * What has come to rest: as fast as the ground, so that the next falls onto it and lies there. It is not put to sleep instead: a body told to
   * sleep while what it touches is awake, or a neighbour already sleeps, goes on sinking through its floor and says that it sleeps (seen on 2026-12-28
   * in Rapier 0.21: a third of the lumps torn from four of the slain on one spot). Two bodies of joints that both still fall pass through one another:
   * one squeezed between the floor and the other tears at its own joints and is flung (the same day, at 200 m/s).
   */
  const set = new Set<Thing>();
  const trodden = new Set<Thing>(); // what lay still until a foot moved it, and does not lie yet
  const heard = new Map<number, number>(); // when each body was last heard
  let [time, looked, clock, hangs] = [-1, -Infinity, 0, -Infinity]; // (`hangs`: until when nothing moves)

  const hooks = {
    filterContactPair(_a: number, _b: number, a: number, b: number): number | null {
      if (through.get(a)?.has(b) || through.get(b)?.has(a)) return null;
      const [p, q] = [owner.get(a), owner.get(b)];
      if (p && q && p.thing !== q.thing && p.thing.jointed && q.thing.jointed && !set.has(p.thing) && !set.has(q.thing)) return null;
      return p && q && p.thing === q.thing && p.thing.passes?.(p.i, q.i) ? null : 1;
    },
    filterIntersectionPair: () => false,
  };

  const reaches = new Map<number, number>(); // by a body's handle: how far any of its shapes goes from its middle
  function reach(b: RigidBody): number {
    let r = reaches.get(b.handle);
    if (r !== undefined) return r;
    r = 0;
    const p = b.translation();
    for (let i = 0; i < b.numColliders(); i++) {
      const s = b.collider(i);
      const q = s.translation();
      const shape = s.shape as { radius?: number; halfHeight?: number; halfExtents?: V3; vertices?: Float32Array };
      let own = (shape.radius ?? 0) + (shape.halfHeight ?? 0) + (shape.halfExtents ? Math.hypot(shape.halfExtents.x, shape.halfExtents.y, shape.halfExtents.z) : 0);
      for (let k = 0; k < (shape.vertices?.length ?? 0); k += 3) own = Math.max(own, Math.hypot(shape.vertices![k], shape.vertices![k + 1], shape.vertices![k + 2]));
      r = Math.max(r, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) + own);
    }
    reaches.set(b.handle, r);
    return r;
  }
  /** Whether two bodies are near enough to touch: asked before their shapes are, which is dear (two heaps of limbs are thousands of pairs). */
  const near = (a: RigidBody, b: RigidBody): boolean => {
    const [p, q] = [a.translation(), b.translation()];
    return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) <= reach(a) + reach(b) + FALLEN.touch;
  };

  const inEachOther = (a: RigidBody, b: RigidBody): boolean => {
    if (!near(a, b)) return false;
    for (let i = 0; i < a.numColliders(); i++) for (let j = 0; j < b.numColliders(); j++) if (a.collider(i).intersectsShape(b.collider(j).shape, b.collider(j).translation(), b.collider(j).rotation())) return true;
    return false;
  };

  /** Finds what `t`, about to fall, stands in. */
  function overlaps(t: Thing): void {
    for (const o of things) for (const a of o === t ? [] : t.bodies) {
      if (!a.isValid()) continue;
      for (const b of o.bodies) {
        if (!b.isValid() || !inEachOther(a, b)) continue;
        const known = through.get(a.handle) ?? new Set<number>();
        through.set(a.handle, known.add(b.handle));
      }
    }
  }

  /** Those that have come apart meet from now on. */
  function part(): void {
    for (const [a, those] of through) {
      const one = world.getRigidBody(a);
      for (const b of those) {
        const other = world.getRigidBody(b);
        if (!one || !other || !owner.has(a) || !owner.has(b) || !inEachOther(one, other)) those.delete(b);
      }
      if (!those.size) through.delete(a);
    }
  }

  const lies = (t: Thing): boolean => set.has(t) || t.bodies.every((b) => !b.isValid() || b.isSleeping());

  /** Whether two bodies touch, or all but. */
  const leans = (a: RigidBody, b: RigidBody): boolean => {
    if (!near(a, b)) return false;
    for (let i = 0; i < a.numColliders(); i++) for (let j = 0; j < b.numColliders(); j++) if (a.collider(i).contactCollider(b.collider(j), FALLEN.touch)) return true;
    return false;
  };

  /** Whether something that still moves lies against it, or holds it up. */
  const jostled = (t: Thing): boolean => t.bodies.some((b) => {
    let moved = false;
    for (let i = 0; i < b.numColliders() && !moved; i++) world.contactPairsWith(b.collider(i), (c) => {
      const o = c.parent();
      if (!o || !o.isDynamic() || o.isSleeping() || owner.get(o.handle)?.thing === t) return;
      const v = o.linvel();
      moved ||= Math.hypot(v.x, v.y, v.z) > FALLEN.still[0];
    });
    return moved;
  });

  function rest(t: Thing): void {
    if (t.jointed) overlaps(t); // (what still falls through it goes on through)
    else if (jostled(t)) return;
    set.add(t);
    calm.delete(t);
    trodden.delete(t);
    for (const b of t.bodies) {
      if (!b.isValid()) continue;
      b.setLinvel({ x: 0, y: 0, z: 0 }, false);
      b.setAngvel({ x: 0, y: 0, z: 0 }, false);
      b.setBodyType(RigidBodyType.Fixed, false);
    }
  }

  /** Lets it move again and what lies on it, not what it lies on (a whole heap would come alive under one step or one blow); `gone`: it is taken away, so whatever leans on it falls. */
  function rouse(t: Thing, gone = false): void {
    const c = calm.get(t);
    if (!set.delete(t)) {
      if (c) c.still = 0; // (it is as tired as it was: struck at every second, one of the dead at his feet moved for ten)
      for (const b of t.bodies) if (b.isValid()) b.wakeUp();
      return;
    }
    calm.set(t, { still: 0, awake: FALLEN.tires }); // (it has lain once: it lies again sooner than what has yet to fall)
    for (const b of t.bodies) if (b.isValid()) b.setBodyType(RigidBodyType.Dynamic, true);
    const mine = weight(t);
    for (const o of things) {
      if (o === t || !lies(o) || mine < FALLEN.bears * weight(o)) continue; // (a lump of flesh, thrown or cleared away, is nothing to the body that lies on it)
      const by = !gone && o.jointed && o.bodies[o.trunk ?? 0]?.isValid() ? [o.bodies[o.trunk ?? 0]] : o.bodies; // (one of the dead is moved by what its trunk lies on: entangled limbs are in every heap. Of what goes for good it feels every limb: a leg that lay over it would hang in the air)
      const over = (a: RigidBody, b: RigidBody): boolean => (gone && !o.jointed) || b.translation().y > a.translation().y + 0.05; // (boards lean on what goes from any side)
      if (!by.some((b) => b.isValid() && t.bodies.some((a) => a.isValid() && over(a, b) && leans(a, b)))) continue;
      if (trodden.has(t)) trodden.add(o); // (it counts among those that feet have moved)
      rouse(o);
    }
  }

  const weight = (t: Thing): number => t.bodies.reduce((sum, b) => sum + (b.isValid() ? b.mass() : 0), 0);

  function tile(i: number, j: number): Shape {
    const n = FALLEN.cells;
    const heights = new Float32Array((n + 1) * (n + 1));
    const [x0, z0, step] = [i * FALLEN.tile, j * FALLEN.tile, FALLEN.tile / n];
    let [low, high] = [Infinity, -Infinity];
    for (let c = 0; c <= n; c++) for (let r = 0; r <= n; r++) { // (columns along x, rows along z)
      const y = g.world.ground(x0 + c * step, z0 + r * step);
      heights[r + c * (n + 1)] = y;
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
    const desc = high - low < 1e-4
      ? ColliderDesc.cuboid(FALLEN.tile / 2, 0.5, FALLEN.tile / 2).setTranslation(x0 + FALLEN.tile / 2, low - 0.5, z0 + FALLEN.tile / 2) // (a built floor is level: a slab of it, which nothing small falls through)
      : ColliderDesc.heightfield(n, n, heights, { x: FALLEN.tile, y: 1, z: FALLEN.tile }).setTranslation(x0 + FALLEN.tile / 2, 0, z0 + FALLEN.tile / 2);
    return world.createCollider(desc.setFriction(0.9).setCollisionGroups(ON_GROUND));
  }

  function wall(c: Collider): Shape {
    const desc = c.kind === 'box'
      ? ColliderDesc.cuboid((c.max.x - c.min.x) / 2, (c.max.y - c.min.y) / 2, (c.max.z - c.min.z) / 2).setTranslation((c.max.x + c.min.x) / 2, (c.max.y + c.min.y) / 2, (c.max.z + c.min.z) / 2)
      : c.kind === 'cylinder'
        ? ColliderDesc.cylinder((c.y1 - c.y0) / 2, c.radius).setTranslation(c.x, (c.y0 + c.y1) / 2, c.z)
        : ColliderDesc.cuboid(c.hx, (c.y1 - c.y0) / 2, c.hz).setTranslation(c.x, (c.y0 + c.y1) / 2, c.z).setRotation({ x: 0, y: Math.sin(c.yaw / 2), z: 0, w: Math.cos(c.yaw / 2) });
    return world.createCollider(desc.setFriction(0.7).setCollisionGroups(ON_GROUND));
  }

  /** Lays out the ground and the walls about whatever moves, and takes up what nothing is near. */
  function layOut(): void {
    const [wantTiles, wantWalls] = [new Set<string>(), new Set<Collider>()];
    for (const t of things) for (const b of t.bodies) {
      if (!b.isValid()) continue;
      const p = b.translation();
      const v = b.linvel();
      const r = FALLEN.reach + 0.2 * Math.hypot(v.x, v.z);
      for (let i = Math.floor((p.x - r) / FALLEN.tile); i <= Math.floor((p.x + r) / FALLEN.tile); i++)
        for (let j = Math.floor((p.z - r) / FALLEN.tile); j <= Math.floor((p.z + r) / FALLEN.tile); j++) wantTiles.add(`${i},${j}`);
      if (b.isSleeping() && t.trunk !== undefined && b !== t.bodies[t.trunk]) continue;
      for (const list of [g.world.colliders, g.world.near?.(p.x - r, p.z - r, p.x + r, p.z + r) ?? []]) for (const c of list) {
        if (c.fall || g.world.off.has(c) || wantWalls.has(c)) continue;
        const near = c.kind === 'box'
          ? p.x > c.min.x - r && p.x < c.max.x + r && p.z > c.min.z - r && p.z < c.max.z + r && p.y > c.min.y - r && p.y < c.max.y + r
          : p.y > c.y0 - r && p.y < c.y1 + r && Math.hypot(p.x - c.x, p.z - c.z) < r + (c.kind === 'cylinder' ? c.radius : Math.hypot(c.hx, c.hz));
        if (near) wantWalls.add(c);
      }
    }
    for (const key of wantTiles) if (!tiles.has(key)) tiles.set(key, tile(...(key.split(',').map(Number) as [number, number])));
    for (const c of wantWalls) if (!walls.has(c)) walls.set(c, wall(c));
    for (const [key, s] of tiles) if (!wantTiles.has(key)) (world.removeCollider(s, false), tiles.delete(key));
    for (const [c, s] of walls) if (!wantWalls.has(c)) {
      if (g.world.off.has(c)) for (const t of [...set]) if (t.bodies.some((b) => b.isValid() && b.numColliders() > 0 && s.contactCollider(b.collider(0), FALLEN.touch))) rouse(t, true); // (a wall gone from the world lets go of what leaned on it)
      world.removeCollider(s, g.world.off.has(c));
      walls.delete(c);
    }
  }

  /** Those who walk near any of it. */
  function walkers(): Walker[] {
    const out: Walker[] = [];
    const { transform, body, actor, phantom } = g.ecs.c;
    for (const [id, a] of actor) {
      if (isAbsent(g, id) || phantom.has(id) || a.move === 'death') continue; // (what a failing mind sees is not there to shoulder anything)
      const [t, b] = [transform.get(id), body.get(id)];
      if (t && b) out.push({ x: t.pos.x, y: t.pos.y, z: t.pos.z, r: b.radius, wakes: b.radius >= FALLEN.great || isPilot(g, id), walks: Math.hypot(t.pos.x - t.prev.x, t.pos.z - t.prev.z) > 0.004, push: FALLEN.shove * Math.max(0.3, (b.radius / 0.35) ** 2) });
    }
    return out;
  }

  function shoulder(b: RigidBody, p: V3, about: readonly Walker[], h: number): void {
    for (const w of about) {
      const [dx, dz] = [p.x - w.x, p.z - w.z];
      const d = Math.hypot(dx, dz);
      const into = w.r + 0.12 - d;
      if (into <= 0 || p.y < w.y - 0.5 || p.y > w.y + Math.max(FALLEN.kneeHigh, w.r * 2)) continue;
      const v = b.linvel();
      const [ux, uz] = d > 1e-4 ? [dx / d, dz / d] : [1, 0];
      const going = v.x * ux + v.z * uz;
      const f = Math.min(w.push, FALLEN.stiff * into) * Math.max(0, 1 - going / 2.2); // (and no faster than he walks)
      const most = b.mass() * 2.2 / h;
      const k = Math.min(f, most) * h;
      const whose = owner.get(b.handle)?.thing;
      const rests = whose && set.has(whose);
      if (!w.wakes && whose?.jointed && !whose.up?.()) continue; // (one of the dead that is down is stepped over: a crowd's feet would keep it from ever lying still)
      if ((b.isSleeping() || rests) && (into < 0.05 || !w.walks)) continue; // (he who stands still wakes nothing: a board pinned between him and a wall would twitch for ever)
      if (rests) {
        if (!w.wakes || trodden.size >= FALLEN.trodden) continue;
        trodden.add(whose);
        rouse(whose);
      }
      b.applyImpulse({ x: ux * k, y: 0, z: uz * k }, true);
    }
  }

  /** What hardly moves any more is slowed, and then lies still: on uneven ground, or over its own limbs, a thing would rock for ever. The longer it has been at it the sooner. */
  function settle(dt: number): void {
    const tires = FALLEN.tires * Math.min(1, FALLEN.many / Math.max(1, calm.size));
    for (const t of things) {
      if (set.has(t) || t.up?.()) continue;
      let quick = 0;
      let [awake, mass] = [false, 0];
      for (const b of t.bodies) {
        if (!b.isValid()) continue;
        if (!b.isSleeping()) awake = true;
        const [v, w, m] = [b.linvel(), b.angvel(), b.mass()];
        mass += m;
        quick += m * Math.max(Math.hypot(v.x, v.y, v.z) / FALLEN.still[0], Math.hypot(w.x, w.y, w.z) / FALLEN.still[1]);
      }
      if (!awake) {
        calm.delete(t);
        continue;
      }
      const c = calm.get(t) ?? { still: 0, awake: 0 };
      calm.set(t, c);
      c.awake += dt;
      const tired = Math.max(0, c.awake - tires);
      c.still = quick / (mass || 1) > 1 + 2 * tired ? 0 : c.still + dt;
      const k = c.still / FALLEN.calm + 0.35 * tired;
      const soft = t.soft?.() ?? 0;
      for (const b of t.bodies) {
        if (!b.isValid()) continue;
        b.setLinearDamping(0.12 + soft + 5 * Math.min(1, c.still / FALLEN.calm)); // (never thick air for what still falls)
        b.setAngularDamping(0.6 + 1.5 * soft + 9 * Math.min(1.5, k));
      }
      if (c.still >= FALLEN.calm) rest(t);
    }
  }

  const regroup = (t: Thing): void => {
    t.bodies.forEach((b, i) => {
      owner.set(b.handle, { thing: t, i });
      reaches.delete(b.handle);
    });
    const c = calm.get(t);
    if (c) c.still = 0; // (parted, it is as tired as it was)
    looked = -Infinity;
  };

  return {
    world, things, regroup,
    add(t) {
      overlaps(t);
      things.add(t);
      regroup(t);
    },
    remove(t) {
      if (!things.has(t)) return;
      if (set.has(t)) rouse(t, true); // (what lies on it falls)
      things.delete(t);
      trodden.delete(t);
      calm.delete(t);
      for (const b of t.bodies) {
        owner.delete(b.handle);
        heard.delete(b.handle);
        reaches.delete(b.handle);
        if (b.isValid()) world.removeRigidBody(b);
      }
    },
    lies,
    rouse,
    shape: (desc, body, hooked = false) => world.createCollider(desc.setCollisionGroups(ON_LOOSE).setActiveHooks(hooked ? ActiveHooks.FILTER_CONTACT_PAIRS : ActiveHooks.NONE), body),
    update(now) {
      const dt = time < 0 ? 0 : Math.min(FALLEN.most, Math.max(0, now - time));
      time = now;
      if (!things.size || dt <= 0 || now < hangs) return;
      clock += dt;
      if (clock - looked > FALLEN.look) {
        looked = clock;
        layOut();
        part();
      }
      const about = walkers().filter((w) => [...things].some((t) => { const p = t.bodies[t.trunk ?? 0]; if (!p?.isValid()) return false; const q = p.translation(); return Math.hypot(q.x - w.x, q.z - w.z) < 6 + w.r; }));
      const wakers = about.some((w) => w.wakes && w.walks);
      const steps = Math.max(1, Math.ceil(dt * FALLEN.hertz - 0.1));
      const h = dt / steps;
      world.timestep = h;
      const was = new Map<number, { x: number; y: number; z: number }>();
      for (let s = 0; s < steps; s++) {
        was.clear();
        for (const t of things) {
          t.before?.(h);
          if (set.has(t) && (trodden.size >= FALLEN.trodden || !wakers)) continue; // (it lies, and nobody is there to move it)
          for (const b of t.bodies) {
            if (!b.isValid()) continue;
            const p = b.translation();
            if (about.length) shoulder(b, p, about, h);
            if (b.isSleeping() || set.has(t)) continue;
            const sea = waterOver(g, p.x, p.z);
            if (sea !== null && p.y < sea) { // in the water: it is nearly borne, and goes slowly
              const v = b.linvel();
              const k = Math.min(1, (sea - p.y) / 0.3) * b.mass() * h;
              b.applyImpulse({ x: -v.x * 2.5 * k, y: (9.0 - v.y * 4) * k, z: -v.z * 2.5 * k }, false);
            }
            was.set(b.handle, b.linvel());
          }
        }
        world.step(unheard, hooks);
        for (const t of things) t.bodies.forEach((b, i) => {
          if (!b.isValid()) return;
          const v0 = was.get(b.handle);
          if (!v0) return;
          const v = b.linvel();
          const p = b.translation();
          const floor = g.world.ground(p.x, p.z);
          if (p.y < floor - FALLEN.under) { // (it got under the ground: up out of it, and still)
            const up = floor + 0.05 - p.y;
            for (const o of t.trunk === undefined ? [b] : t.bodies) { // (a body hangs together: one hand of it lifted alone would tear at the rest, and throw it)
              if (!o.isValid()) continue;
              const q = o.translation();
              o.setTranslation({ x: q.x, y: q.y + up, z: q.z }, true);
              o.setLinvel({ x: 0, y: 0, z: 0 }, true);
            }
            return;
          }
          const stopped = Math.hypot(v.x - v0.x, v.y - v0.y + 9.81 * h, v.z - v0.z);
          const speed = Math.hypot(v0.x, v0.y, v0.z);
          if (stopped < FALLEN.knock || speed < FALLEN.knock || clock - (heard.get(b.handle) ?? -1) < FALLEN.quiet) return;
          heard.set(b.handle, clock);
          knock({ time: now, at: { x: p.x, y: p.y, z: p.z }, speed: Math.min(speed, stopped), mass: b.mass(), matter: t.matter, whole: i === t.trunk });
        });
      }
      settle(dt);
    },
    hang: (seconds) => void (hangs = Math.max(hangs, time + seconds)),
    clear() {
      hangs = -Infinity;
      for (const t of [...things]) this.remove(t);
      for (const s of tiles.values()) world.removeCollider(s, false);
      for (const s of walls.values()) world.removeCollider(s, false);
      tiles.clear();
      walls.clear();
    },
  };
}

/** A body in the fallen's world at `at`, turned by `q`. */
export const looseBody = (at: V3, q: { x: number; y: number; z: number; w: number }): RigidBodyDesc =>
  RigidBodyDesc.dynamic().setTranslation(at.x, at.y, at.z).setRotation(q).setCcdEnabled(true).setCanSleep(true).setLinearDamping(0.12).setAngularDamping(0.6); // (the air, and what is soft in everything: without it a thing rocks for ever)
