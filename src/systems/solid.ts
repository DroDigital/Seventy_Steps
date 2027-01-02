/**
 * Every part of a great adversary is solid to the investigator (the author, 2026-12-31: "Every part of the boss should have collision, so the
 * investigator can't clip through"): its trunk, limbs, neck, tail, wings, coils and ropes, posed as it stands now (solidPose.ts), against his whole
 * upright capsule. What passes over his head does not touch him, and he still walks in under a colossus; what lies on the ground stops his feet.
 * Two things are told apart (docs/BOSS_SOLID.md):
 *  - his own step ends at the skin, or slides along it: it never takes him into a part, nor deeper into one that has come into him;
 *  - a part that comes into him moves him aside, the shortest free way, no faster than SOLID.give and gathering to it, so he is never thrown or shaken.
 * What strikes him is a hit, not a push: from just before a blow is judged until it has met him its limbs do not move him. While nothing can touch him
 * in a dodge he goes through its thin limbs, and stays free of them till he is out. Walls win: a body that has him against one gives him room. And where
 * its parts close about him with no way out, he presses his way through.
 * It holds the host and a companion on their feet (coop.ts); a mount asks for itself (`partsPush`: mountGround.ts). Other creatures keep the old rule
 * (movement.ts `separate`). Nothing here makes an object or an array for a part. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { wrapAngle, yawOf } from '../core/geom';
import { deathOf, modelGone } from '../data/bossDeaths';
import type { HitDef, MoveDef } from '../data/moves';
import { SIM, PLAYER } from '../data/tuning';
import { SOLID } from '../data/solidTuning';
import { resolveCapsule } from '../world/colliders';
import { inWindow, moveDef } from './actions';
import { aloftLift } from './aloft';
import { floorGap } from './bossArena';
import { hoverOf, isAbsent, isUnroused, type ArenaCircle, type Body, type Game, type Transform } from './components';
import { MODEL_PREFIX } from './creatures';
import { awaitsIntroduction } from './npcIntroduction';
import { solidShapeOf } from './hurtParts';
import { LIMB, THIN, TRUNK, solidParts, stepParts, strikersOf, type SolidParts } from './solidPose';
import { pilotOf } from './seats';
import { hasStance } from './stance';

/**
 * Whether a body's parts are solid to the investigator now: one that fights as a horror does, roused, for as long as it is there. As it falls it is till half of it has gone, as it is drawn
 * (2027-01-02: by how its sprite goes, he walked through a great body that was whole still).
 */
export function isSolid(g: Game, id: Entity): boolean {
  if (!g.ecs.c.body.get(id)?.solid || isAbsent(g, id) || isUnroused(g, id) || awaitsIntroduction(g, id)) return false;
  const a = g.ecs.c.actor.get(id);
  if (a?.move !== 'death') return true;
  const death = deathOf((g.ecs.c.model.get(id) ?? '').slice(MODEL_PREFIX.length));
  return modelGone(death, Math.min(1, a.frame / a.moves.death.frames / (death?.body.by ?? 1))) < 0.5;
}

/** What is kept of each who is held off: how fast he is being moved, how long he has pressed and got nowhere, and what has let him in. */
interface Hold {
  pace: number;
  putX: number; // how what came into him last moved him...
  putZ: number;
  torn: boolean; // ...and whether he was put back and forth between two of them: then it is the nearest place that is free of both
  putAt: number; // ...the frame that was in...
  settles: number; // ...and for how many frames yet he does not press back in there
  deep: number; // how deep he still stood in a part as the last step ended
  pressed: number;
  slowed: number; // and for how long something has been in his way at all
  paced: number; // and how long he has gone to and fro within SOLID.paces of (aboutX, aboutZ)
  aboutX: number;
  aboutZ: number;
  out: number; // 0: he is held; 1: thin limbs let him out, where the way leads through them; 2: other limbs do; 3: whatever stands in the way he presses...
  opens: Map<Entity, Uint8Array>; // ...which of each body's those are...
  left: number; // ...for so many frames yet, and till he is clear of it...
  through: boolean; // ...as he was not when the last step ended...
  goX: number; // ...and the way he goes through
  goZ: number;
  seekX: number;
  seekZ: number;
  sought: number; // frames until the nearest free place is looked for again
  free: boolean; // whether there was one
  passed: Map<Entity, Uint8Array>; // the parts of each body that he is on his way through
}
const holds = new WeakMap<Body, Hold>();
/** The frame a body that walked last walked into one of them (tactics.ts: it has come as near as it can). */
const met = new WeakMap<Body, number>();
/** How far a body at rest has lately put somebody round before it as it turned, in metres, and the frame that was counted in. */
const herded = new WeakMap<Body, { far: number; frame: number }>();

const holdOf = (b: Body): Hold => {
  let h = holds.get(b);
  if (!h) holds.set(b, (h = { pace: 0, putX: 0, putZ: 0, torn: false, putAt: -1, settles: 0, deep: 0, pressed: 0, slowed: 0, paced: 0, aboutX: Infinity, aboutZ: 0, out: 0, opens: new Map(), left: 0, through: false, goX: 0, goZ: 0, seekX: 0, seekZ: 0, sought: 0, free: false, passed: new Map() }));
  return h;
};

// the parts about him, gathered from every body near him: seven floats each, whose it is, which of its parts, how deep his step may stand in it
let near = new Float32Array(256 * 7);
let allow = new Float32Array(256);
let whose = new Int32Array(256);
let which = new Int32Array(256);
let kinds = new Uint8Array(256);
let [midX, midZ] = [new Float32Array(256), new Float32Array(256)];
let count = 0;

function room(n: number): void {
  if (n <= allow.length) return;
  const size = n * 2;
  const grow = (a: Float32Array, by: number): Float32Array<ArrayBuffer> => {
    const b = new Float32Array(size * by);
    b.set(a);
    return b;
  };
  near = grow(near, 7);
  allow = grow(allow, 1);
  midX = grow(midX, 1);
  midZ = grow(midZ, 1);
  const [w, i, k] = [new Int32Array(size), new Int32Array(size), new Uint8Array(size)];
  w.set(whose);
  i.set(which);
  k.set(kinds);
  [whose, which, kinds] = [w, i, k];
}

let [outX, outZ] = [0, 0]; // the way out of the part last measured
/**
 * How far across the ground one of `radius` and `height` standing at (x, y, z) must go to be clear of the capsule at `o` of `caps`, and in `outX`,
 * `outZ` which way: from the nearest points of its line and his own upright one. Less than nothing: he is clear of it. One right on its line goes away from (mx, mz).
 */
function depthOf(caps: Float32Array, o: number, x: number, y: number, z: number, radius: number, height: number, mx: number, mz: number): number {
  const reach = caps[o + 6] + radius;
  const ax = caps[o];
  const ay = caps[o + 1];
  const az = caps[o + 2];
  const dx = caps[o + 3] - ax;
  const dy = caps[o + 4] - ay;
  const dz = caps[o + 5] - az;
  const lo = y + radius;
  const hi = Math.max(lo, y + height - radius);
  const flat = dx * dx + dz * dz;
  let t: number;
  if (flat > 1e-8) t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / flat));
  else t = Math.abs(dy) > 1e-6 ? Math.min(1, Math.max(0, (Math.min(hi, Math.max(lo, (lo + hi) / 2)) - ay) / dy)) : 0;
  let py = ay + dy * t;
  if (py < lo || py > hi) { // beside him the line is over his head or under his feet: the nearest is where it comes to his height, or nearest to it
    const end = py < lo ? lo : hi;
    const span = flat + dy * dy;
    let u = span > 1e-12 ? Math.min(1, Math.max(0, ((x - ax) * dx + (end - ay) * dy + (z - az) * dz) / span)) : 0;
    const uy = ay + dy * u;
    if ((py < lo && uy > lo) || (py > hi && uy < hi)) u = (end - ay) / dy;
    t = u;
    py = ay + dy * t;
  }
  const off = py < lo ? lo - py : py > hi ? py - hi : 0;
  if (off >= reach) return -1;
  let nx = x - ax - dx * t;
  let nz = z - az - dz * t;
  let d = Math.hypot(nx, nz);
  const wide = Math.sqrt(reach * reach - off * off);
  const depth = wide - d;
  if (depth <= 0) return depth;
  if (d < 1e-4) {
    [nx, nz] = [x - mx, z - mz];
    if (flat > 1e-8) { // across the limb, not along it
      const k = (nx * dx + nz * dz) / flat;
      [nx, nz] = [nx - dx * k, nz - dz * k];
    }
    d = Math.hypot(nx, nz);
    if (d < 1e-4) [nx, nz, d] = flat > 1e-8 ? [-dz, dx, Math.sqrt(flat)] : [1, 0, 1];
  }
  outX = nx / d;
  outZ = nz / d;
  return depth;
}

/** Gathers the parts of `p` that come within `margin` metres of the way from `a` to `b`, but for those that let him through. */
function gather(id: Entity, p: SolidParts, a: { x: number; y: number; z: number }, b: { x: number; z: number }, radius: number, height: number, margin: number, open: (kind: number, i: number) => boolean): void {
  const caps = p.caps;
  const x0 = Math.min(a.x, b.x) - margin - radius;
  const x1 = Math.max(a.x, b.x) + margin + radius;
  const z0 = Math.min(a.z, b.z) - margin - radius;
  const z1 = Math.max(a.z, b.z) + margin + radius;
  room(count + p.n);
  for (let i = 0; i < p.n; i++) {
    const o = i * 7;
    const r = caps[o + 6];
    if (Math.max(caps[o], caps[o + 3]) + r < x0 || Math.min(caps[o], caps[o + 3]) - r > x1) continue;
    if (Math.max(caps[o + 2], caps[o + 5]) + r < z0 || Math.min(caps[o + 2], caps[o + 5]) - r > z1) continue;
    if (Math.max(caps[o + 1], caps[o + 4]) + r < a.y || Math.min(caps[o + 1], caps[o + 4]) - r > a.y + height) continue;
    if (open(p.kind[i], i)) continue;
    const w = count * 7;
    for (let k = 0; k < 7; k++) near[w + k] = caps[o + k];
    whose[count] = id;
    which[count] = i;
    kinds[count] = p.kind[i];
    midX[count] = p.x;
    midZ[count] = p.z;
    allow[count] = 0;
    count++;
  }
}

/** Whether the part at `o` of those about him is near enough to (x, z) to be measured. */
function beside(o: number, x: number, z: number, radius: number): boolean {
  const reach = near[o + 6] + radius;
  const [ax, bx] = [near[o], near[o + 3]];
  if ((ax < bx ? ax : bx) - reach > x || (ax > bx ? ax : bx) + reach < x) return false;
  const [az, bz] = [near[o + 2], near[o + 5]];
  return (az < bz ? az : bz) - reach <= z && (az > bz ? az : bz) + reach >= z;
}

/** The deepest he stands in what is about him, past what each part is allowed; not in what is of the kind `but`. */
function worst(x: number, y: number, z: number, radius: number, height: number, but = 0): number {
  let deep = 0;
  for (let k = 0; k < count; k++) if (!(kinds[k] & but) && beside(k * 7, x, z, radius)) deep = Math.max(deep, depthOf(near, k * 7, x, y, z, radius, height, midX[k], midZ[k]) - allow[k]);
  return deep;
}

let [atX, atZ] = [0, 0];
/** Moves (atX, atZ) out of what is about it, the deepest part first, till each is no deeper than it may be; answers how deep it still stands. */
function clear(y: number, radius: number, height: number): number {
  let deep = 0;
  for (let i = 0; i < 12; i++) {
    let [k, bx, bz] = [-1, 0, 0];
    deep = 0;
    for (let j = 0; j < count; j++) {
      if (!beside(j * 7, atX, atZ, radius)) continue;
      const over = depthOf(near, j * 7, atX, y, atZ, radius, height, midX[j], midZ[j]) - allow[j];
      if (over > deep) [deep, k, bx, bz] = [over, j, outX, outZ];
    }
    if (k < 0 || deep <= SOLID.skin / 2) return deep;
    atX += bx * (deep + SOLID.skin / 4);
    atZ += bz * (deep + SOLID.skin / 4);
  }
  return worst(atX, y, atZ, radius, height);
}

/** The floors of the fights he is held to by their fog (bossArena.ts `holdInVeil`): past the edge of one there is no way out. */
const floors: ArenaCircle[] = [];
function floorsOf(g: Game): void {
  floors.length = 0;
  for (const [, f] of g.ecs.c.fight) if (f.engaged && f.veiled) floors.push(f.arena);
}

const WALLED = 0.02; // metres a wall may move one who stands at a place for it to be free
let unwalled = false; // as if there were no wall and no edge to the floor: whether its parts alone shut him in
const trial = { x: 0, y: 0, z: 0 };
/** Whether one could stand at (x, z): clear of the parts about him (but for those of the kind `but`), and of the walls. */
function stands(g: Game, x: number, y: number, z: number, radius: number, height: number, but = 0): boolean {
  if (worst(x, y, z, radius, height, but) > SOLID.skin) return false;
  if (unwalled) return true;
  trial.x = x;
  trial.y = y;
  trial.z = z;
  for (const a of floors) if (floorGap(a, trial) + radius > 0) return false;
  resolveCapsule(g.world, trial, radius, height, !!g.overworld);
  return Math.hypot(trial.x - x, trial.z - z) < WALLED;
}

/** How far off the ring `i` is that is looked at for a free place: the further, the further apart. */
const ringAt = (i: number): number => i * SOLID.seek.step * (1 + i * SOLID.seek.spread);

/** The nearest free place about him, for one whom no short push frees. */
function seek(g: Game, h: Hold, at: { x: number; y: number; z: number }, radius: number, height: number): void {
  h.free = false;
  const { steps, ways } = SOLID.seek;
  for (let i = 1; i <= steps; i++) {
    const out = ringAt(i);
    for (let k = 0; k < ways; k++) {
      const a = (k / ways) * Math.PI * 2;
      const x = at.x + Math.sin(a) * out;
      const z = at.z + Math.cos(a) * out;
      if (!stands(g, x, at.y, z, radius, height)) continue;
      [h.seekX, h.seekZ, h.free] = [x, z, true];
      return;
    }
  }
}

const CELLS = 4096; // either way, of the net that is laid about him to look for a way out
const BEGUN = CELLS * 2 * CELLS + CELLS; // his own place in it
const acrossOf = (cell: number): number => Math.floor(cell / (2 * CELLS)) - CELLS;
const alongOf = (cell: number): number => (cell % (2 * CELLS)) - CELLS;
const STEPS = [2 * CELLS, -2 * CELLS, 1, -1];

/**
 * Whether the place `begun` is in the open: a way leads from there on foot, clear of all that is about him, to out past `reach` metres from (cx, cz), or over
 * ground too wide to be called a pocket (within the walls of a hall no way may lead further out than a giant's arms). `been` has every place that was looked at.
 */
function inOpen(g: Game, at: { x: number; y: number; z: number }, begun: number, cx: number, cz: number, reach: number, radius: number, height: number, been: Set<number>): boolean {
  const { cell, most } = SOLID.maze;
  const next: number[] = [begun];
  let wide = 0;
  been.add(begun);
  while (next.length) {
    // the furthest out first: where there is a way, it is soon found
    let best = 0;
    let far = -1;
    for (let i = Math.max(0, next.length - 40); i < next.length; i++) {
      const d = (at.x + acrossOf(next[i]) * cell - cx) ** 2 + (at.z + alongOf(next[i]) * cell - cz) ** 2;
      if (d > far) [far, best] = [d, i];
    }
    if (far > reach * reach || ++wide > most) return true;
    const here = next.splice(best, 1)[0];
    for (const by of STEPS) {
      const there = here + by;
      if (been.has(there)) continue;
      been.add(there);
      if (stands(g, at.x + acrossOf(there) * cell, at.y, at.z + alongOf(there) * cell, radius, height)) next.push(there);
    }
  }
  return false;
}

/**
 * The easiest way from where he stands, in a pocket, to the open (round a limb, or over the end of it, before through the thick of it), through the limbs of the kind `but` and nothing else, toward where he presses (goX, goZ):
 * the places it goes by, from the last back to his own. Null: there is none. `shut`: the places of his pocket. `any`: whichever
 * way it lies, for one who has the wall at his back and the horror before him.
 */
function wayOut(g: Game, at: { x: number; y: number; z: number }, goX: number, goZ: number, cx: number, cz: number, reach: number, radius: number, height: number, but: number, shut: Set<number>, any: boolean): number[] | null {
  const { cell, most } = SOLID.maze;
  const cone = any ? -2 : SOLID.maze.cone;
  const came = new Map<number, number>([[BEGUN, BEGUN]]); // each place that was come to, and where from
  const next: number[][] = [[BEGUN]]; // the places yet to be gone on from, by how hard each is to come to: a step, and for each ten centimetres it is within a limb as much again
  for (let hard = 0; hard < next.length && came.size < most; hard++) for (const here of next[hard] ?? []) {
    const [x, z] = [acrossOf(here) * cell, alongOf(here) * cell];
    const on = x * goX + z * goZ;
    if (!shut.has(here) && on > cone * Math.hypot(x, z) && stands(g, at.x + x, at.y, at.z + z, radius, height) && inOpen(g, at, here, cx, cz, reach, radius, height, shut)) {
      const way = [here];
      while (way[way.length - 1] !== BEGUN) way.push(came.get(way[way.length - 1])!);
      return way;
    }
    if (!any && on < -2 * cell) continue; // (not back the way he comes from)
    for (const by of STEPS) {
      const there = here + by;
      if (came.has(there)) continue;
      came.set(there, here);
      const [nx, nz] = [at.x + acrossOf(there) * cell, at.z + alongOf(there) * cell];
      if (stands(g, nx, at.y, nz, radius, height, but)) (next[hard + 1 + Math.ceil(worst(nx, at.y, nz, radius, height) * 10)] ??= []).push(there);
    }
  }
  return null;
}

/** Whether `who` is where the parts of a body are to be met: on his feet, and neither walked, carried nor falling. */
function held(g: Game, who: Entity): boolean {
  const p = g.player;
  if (g.ecs.c.actor.get(who)?.move === 'death' || isAbsent(g, who)) return false;
  if (pilotOf(g, who)?.held) return false; // (one whom a horror has hold of is where its hands have him, and its limbs are about him: grapple.ts)
  if (who !== p.id) return !(g.coop && g.coop.seat.id === who && (g.coop.downed > 0 || g.coop.away > 0 || g.coop.aboard));
  return !g.cutscene && !p.falling && !p.fogPass && !p.gatePass && !p.helm && !p.mount.active;
}

/** Whether a body and one who stands before it are for this to keep apart, not for the old rule of two rounds (movement.ts `separate`). */
export const keptBySolid = (g: Game, who: Entity, id: Entity): boolean => !!g.ecs.c.body.get(id)?.solid && !isUnroused(g, id) && (who === g.player.id || (!!g.coop && who === g.coop.seat.id));

/** Whether `id`'s body is as near to one it goes for as its parts let it (tactics.ts). */
export const hasMet = (g: Game, id: Entity): boolean => {
  const b = g.ecs.c.body.get(id);
  return !!b && g.frame - (met.get(b) ?? -Infinity) <= 2;
};

const bodies: Entity[] = [];

/** Whether one of them is near enough to `id` for it to touch him soon. */
function nears(g: Game, id: Entity): boolean {
  const { transform, body } = g.ecs.c;
  const at = transform.get(id)?.pos;
  const b = body.get(id)!;
  const s = solidShapeOf(b);
  const reach = (s ? (s.reach * b.height) / s.height : b.radius) + SOLID.sees;
  const by = (who: Entity): boolean => {
    const p = transform.get(who)?.pos;
    return !!at && !!p && Math.hypot(p.x - at.x, p.z - at.z) < reach;
  };
  return by(g.player.id) || (!!g.coop && by(g.coop.seat.id));
}

/** One step: what has come into each of them, and what each has walked into (movement.ts, once every body has moved). */
export function solidSystem(g: Game): void {
  bodies.length = 0;
  for (const [id, b] of g.ecs.c.body) if (b.solid && isSolid(g, id)) bodies.push(id);
  if (!bodies.length) return;
  stop(g, g.player.id);
  if (g.coop) stop(g, g.coop.seat.id);
  for (const id of bodies) stepParts(g, id, nears(g, id)); // (only now: what was taken back of its step is no step of its life)
  hold(g, g.player.id);
  if (g.coop) hold(g, g.coop.seat.id);
}

/** What walks, turns or throws itself at one of them comes no further than his skin: by its parts as they were a step ago, where it has gone since. */
function stop(g: Game, who: Entity): void {
  const c = g.ecs.c;
  const tr = c.transform.get(who);
  const b = c.body.get(who);
  if (!tr || !b || !held(g, who)) return;
  const from = Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) > 3 ? tr.pos : tr.prev;
  gatherAll(g, holdOf(b), who, tr, from, b.radius, b.height, SOLID.stays, 'stops');
}

// what was found as the parts about him were gathered
let [ram, wide, cx, cz, walkX, walkZ, offX, offZ, within] = [SOLID.bears, 0, 0, 0, 0, 0, 0, 0, false];
let [blowX, blowZ, blowFar, blowAt] = [0, 0, Infinity, false]; // the middle of a body that is about to strike him, how far from there its blow comes, and whether it is he that it goes for: he stands before it
let throws = false; // whether one of them throws itself along in a blow of its own
let alive = false; // and whether any that touches him lives...
let giant = false; // ...or is a colossus
let rests = true; // whether all that is at him does nothing: it stands, and its limbs go as they do while it waits

/**
 * Whether he is the one it is after. Whom it is not after it walks on past, and puts out of its way as a part that comes into him does: two who play together
 * held it off each other for as long as one stood in its way, and it struck neither (2027-01-02).
 */
function isAfter(g: Game, id: Entity, who: Entity): boolean {
  const to = g.ecs.c.brain.get(id)?.target ?? null;
  return to === null || to === who || !g.ecs.c.transform.has(to);
}

/**
 * Gathers what is solid to him now of every body near him, `margin` metres about his step. Not the limbs that are about to strike him or that draw him in,
 * nor those he goes through in a dodge, or is let out through. `stage`: `stops`, what of a body's own step or turn goes into him is taken back; `holds`,
 * how what comes into him moves him is found; `looks`, neither.
 */
function gatherAll(g: Game, h: Hold, who: Entity, tr: Transform, from: { x: number; y: number; z: number }, radius: number, height: number, margin: number, stage: 'stops' | 'holds' | 'looks'): void {
  const c = g.ecs.c;
  const a = c.actor.get(who);
  const def = a && moveDef(a);
  const dodging = !!def?.iframes && inWindow(def.iframes, a!.frame);
  const thrown = !!def?.motion && !!def.iframes && a!.frame < def.motion.window[1];
  const y = tr.pos.y;
  count = 0;
  [ram, wide, cx, cz, walkX, walkZ, offX, offZ, within] = [SOLID.bears, 0, 0, 0, 0, 0, 0, 0, false];
  [blowFar, blowAt, throws, alive, giant, rests] = [Infinity, false, false, false, false, true];
  for (const id of bodies) {
    const t = c.transform.get(id)!;
    const body = c.body.get(id)!;
    const whole = solidParts(g, id)!;
    if (Math.hypot(t.pos.x - tr.pos.x, t.pos.z - tr.pos.z) > whole.reach + radius + 1.5) {
      h.passed.delete(id);
      continue;
    }
    const ba = c.actor.get(id);
    const bdef = ba && moveDef(ba);
    const hit = bdef?.hit;
    const goesOn = !!bdef?.then; // (one blow of several: what has struck him goes on past him, and does not drag him round out of the way of the next)
    const strikes = !!hit && ba!.frame >= hit.window[0] - SOLID.lead && (goesOn ? ba!.frame < hit.window[1] + SOLID.trail : ba!.frame < hit.window[1] && !ba!.hits.has(who)) ? strikersOf(body, ba!.move!) : undefined;
    if (hit && ba!.frame < hit.window[1] && !ba!.hits.has(who)) {
      [blowX, blowZ, blowFar] = [t.pos.x, t.pos.z, comesTo(hit, bdef!.motion, ba!.frame) + radius - SOLID.keeps];
      blowAt = Math.abs(wrapAngle(yawOf(tr.pos.x - t.pos.x, tr.pos.z - t.pos.z) - t.yaw)) < SOLID.faces;
    }
    const pull = bdef?.pull && inWindow(bdef.pull.window, ba!.frame) ? bdef.pull : undefined;
    const pulls = !!pull && Math.hypot(t.pos.x - tr.pos.x, t.pos.z - tr.pos.z) > (pull.rim ?? body.radius + 0.8); // (drawn in past its limbs to the heart of it, where they hold him off again: strikes.ts)
    const [stepX, stepZ] = [t.pos.x - t.prev.x, t.pos.z - t.prev.z];
    const step = Math.hypot(stepX, stepZ);
    const flies = !!bdef?.motion && step > 1e-4 && step < 3 && inWindow(bdef.motion.window, ba!.frame);
    throws ||= flies;
    let passed = h.passed.get(id);
    if (!passed || passed.length !== whole.n) h.passed.set(id, (passed = new Uint8Array(whole.n)));
    const now = passed;
    const opens = h.out ? h.opens.get(id) : undefined;
    const stood = (i: number): boolean => depthOf(whole.caps, i * 7, tr.pos.x, y, tr.pos.z, radius, height, whole.x, whole.z) > 0;
    const lets = (kind: number, i: number): boolean => {
      if (strikes?.[i] || (pulls && kind & LIMB)) return true;
      if (opens?.[i]) {
        within ||= stood(i);
        return true;
      }
      if (dodging && (kind & THIN || flies)) { // (a body that throws itself at him goes by over him, all of it)
        now[i] = 1;
        return true;
      }
      if (!now[i]) return false;
      if (thrown && stood(i)) return true;
      now[i] = 0;
      return false;
    };
    const begun = count;
    gather(id, whole, tr.pos, from, radius, height, margin + (step < 3 ? step : 0), lets);
    alive ||= begun < count && ba?.move !== 'death';
    giant ||= begun < count && body.height > SOLID.towers;
    rests &&= begun === count || (!ba?.move && step < 1e-3 && Math.abs(wrapAngle(t.yaw - t.prevYaw)) < 1e-3);
    const coming = stage === 'stops' && flies && !!hit && !dodging && (ba!.frame < hit.window[1] || ba!.hits.has(who)) && hoverOf(c.brain.get(id)) + aloftLift(ba) > 0 && isAfter(g, id, who);
    if (coming && (begun === count || body.radius <= SOLID.ploughs)) comesDown(t, hit.reach, tr.pos);
    if (begun < count && stage === 'stops') {
      if (flies) halted(t, body, begun, from, y, radius, height, body.radius > SOLID.ploughs || ba!.hits.has(who) ? SOLID.ram : 0);
      else if (!hit && ba?.move !== 'death' && !hasStance(g, id) && isAfter(g, id, who)) stopped(g, t, body, begun, from, y, radius, height, step > 1e-4 && step < 3 ? step : 0);
    } else if (begun < count && stage === 'holds') {
      ram = Math.max(ram, flies ? SOLID.ram : body.height > SOLID.towers ? SOLID.strides : 0);
      if (!flies && !ba?.move && hasStance(g, id) && step > 1e-4 && step < 3) [walkX, walkZ] = [stepX / step, stepZ / step];
      const away = Math.hypot(tr.pos.x - t.pos.x, tr.pos.z - t.pos.z);
      if (away > 0.1 && Math.abs(wrapAngle(t.yaw - t.prevYaw)) > 1e-3) [offX, offZ] = [(tr.pos.x - t.pos.x) / away, (tr.pos.z - t.pos.z) / away];
    }
    if (whole.reach > wide) [wide, cx, cz] = [whole.reach, t.pos.x, t.pos.z];
  }
}

/** How far from a body's middle, as it stands now, the blow it is about comes: with what of its own way it has yet to go till it is over. */
function comesTo(hit: HitDef, motion: MoveDef['motion'], frame: number): number {
  const on = motion && motion.dir !== 'back' ? Math.max(0, Math.min(motion.window[1], hit.window[1]) - Math.max(frame, motion.window[0])) : 0;
  return hit.reach + hit.radius + (on ? (motion!.distance * on) / (motion!.window[1] - motion!.window[0]) : 0);
}

function hold(g: Game, who: Entity): void {
  const c = g.ecs.c;
  const tr = c.transform.get(who);
  const b = c.body.get(who);
  if (!tr || !b || !held(g, who)) return;
  const h = holdOf(b);
  let from: { x: number; y: number; z: number } = tr.prev;
  if (Math.hypot(tr.pos.x - from.x, tr.pos.z - from.z) > 3) from = tr.pos; // set down elsewhere: not a step
  const [radius, height] = [b.radius, b.height];
  const y = tr.pos.y;
  if (h.out && h.through) { // he slips through what lets him out at a good pace, and does not wade in it
    tr.pos.x += h.goX * SOLID.give;
    tr.pos.z += h.goZ * SOLID.give;
    resolveCapsule(g.world, tr.pos, radius, height, who === g.player.id && !!g.overworld);
  }
  gatherAll(g, h, who, tr, from, radius, height, SOLID.stays, 'holds');
  h.through = within;
  if (h.out && --h.left <= 0 && !within) { // he stands clear of it: it holds him again
    h.out = 0;
    h.opens.clear();
  }
  if (!count) {
    h.pace = h.pressed = h.slowed = h.paced = h.sought = h.deep = 0;
    return;
  }

  // his own step: no deeper into any part than the part has come into him
  for (let k = 0; k < count; k++) allow[k] = Math.max(0, depthOf(near, k * 7, from.x, y, from.z, radius, height, midX[k], midZ[k]));
  [atX, atZ] = [tr.pos.x, tr.pos.z];
  if (from !== tr.pos) {
    const [wantX, wantZ] = [tr.pos.x - from.x, tr.pos.z - from.z];
    const gains = clear(y, radius, height) > SOLID.skin ? 0 : (atX - from.x) * wantX + (atZ - from.z) * wantZ;
    const again = h.settles > 0 && (atX - from.x) * h.putX + (atZ - from.z) * h.putZ < -0.3 * Math.hypot(atX - from.x, atZ - from.z) * Math.hypot(h.putX, h.putZ); // (and back in where it has just had him out of, not along it)
    if (gains <= (again ? SOLID.regains : SOLID.gains) * (wantX * wantX + wantZ * wantZ)) [atX, atZ] = [from.x, from.z]; // (he leans on it, and stands: in the nook of two of its parts each step went along one and back along the other, and he shuddered, 2027-01-02)
  }
  tr.pos.x = atX;
  tr.pos.z = atZ;
  const [steppedX, steppedZ] = [atX, atZ];

  // and what has come into him moves him
  let deep = 0;
  for (let k = 0; k < count; k++) {
    deep = Math.max(deep, allow[k]);
    allow[k] = 0;
  }
  h.settles = Math.max(0, h.settles - 1);
  if (deep > SOLID.skin) push(g, h, who, tr, from, radius, height, deep);
  else {
    h.pace = Math.max(0, h.pace - SOLID.ramp);
    h.sought = 0;
    h.torn = false;
  }
  const [px, pz] = [tr.pos.x, tr.pos.z];
  const put = Math.hypot(px - steppedX, pz - steppedZ);
  if (put > SOLID.skin) [h.putX, h.putZ, h.putAt] = [px - steppedX, pz - steppedZ, g.frame];
  if (put > SOLID.skin && put < SOLID.stirs) h.settles = SOLID.settles;
  resolveCapsule(g.world, tr.pos, radius, height, who === g.player.id && !!g.overworld);
  if (Math.hypot(tr.pos.x - px, tr.pos.z - pz) > 1e-4 && worst(tr.pos.x, y, tr.pos.z, radius, height) > SOLID.meets) giveRoom(g, tr, y, radius, height);
  h.deep = worst(tr.pos.x, y, tr.pos.z, radius, height);
  press(g, h, who, tr, from, radius, height);
}

/**
 * A body that throws itself at him in a blow comes no further than his skin till the blow has met him: a lunge went by him at point-blank range, and struck the air
 * behind him. A great one bears him before it, as fast as `bears` says.
 */
function halted(t: Transform, body: Body, first: number, at: { x: number; z: number }, y: number, radius: number, height: number, bears: number): void {
  if (body.placed || body.fixed) return;
  let [deep, nx, nz] = [SOLID.skin, 0, 0];
  for (let k = first; k < count; k++) {
    const d = depthOf(near, k * 7, at.x, y, at.z, radius, height, midX[k], midZ[k]);
    if (d > deep) [deep, nx, nz] = [d, outX, outZ];
  }
  const [sx, sz] = [t.pos.x - t.prev.x, t.pos.z - t.prev.z];
  const into = sx * nx + sz * nz;
  const back = Math.min(deep, into - bears);
  if (back <= 1e-4) return;
  const [hx, hz] = [at.x - t.prev.x, at.z - t.prev.z];
  if ((sx * hx + sz * hz) / (Math.hypot(sx, sz) * Math.hypot(hx, hz) || 1) > Math.cos(SOLID.faces)) { // it came for him, and stops where it has him: put off to the side along his skin it went round him, and bit at nothing
    t.pos.x -= (sx * back) / into;
    t.pos.z -= (sz * back) / into;
    return;
  }
  t.pos.x -= nx * back;
  t.pos.z -= nz * back;
}

/**
 * One that throws itself at him through the air, over his head, goes no further than to have him under its blow, and when it has struck him it is down, and does not fly on: who stood close
 * under the Haunter as it stooped had it pass over him, and come down behind him on nothing (2027-01-02).
 */
function comesDown(t: Transform, reach: number, at: { x: number; z: number }): void {
  const [was, now] = [Math.hypot(at.x - t.prev.x, at.z - t.prev.z), Math.hypot(at.x - t.pos.x, at.z - t.pos.z)];
  const [x, z] = [t.pos.x - t.prev.x, t.pos.z - t.prev.z];
  const past = x * (at.x - t.pos.x) + z * (at.z - t.pos.z) < 0; // (it is over him already, or beyond)
  if (x * (at.x - t.prev.x) + z * (at.z - t.prev.z) <= 0 || (now >= reach && !past)) return;
  const share = was <= reach ? 0 : Math.min(1, (was - reach) / Math.hypot(x, z));
  t.pos.x = t.prev.x + x * share;
  t.pos.z = t.prev.z + z * share;
}

/**
 * A body that walks at him walks no further than his skin: what of its step went into him is taken back. Nor does it turn a part against him once he is
 * before it: it stands turned as it is, and does not herd him round with the side of its head; behind it he is put aside no faster than he can be moved,
 * and it comes round as slowly.
 */
function stopped(g: Game, t: Transform, body: Body, first: number, at: { x: number; z: number }, y: number, radius: number, height: number, step: number): void {
  let [deep, nx, nz, off] = [SOLID.meets, 0, 0, Infinity];
  for (let k = first; k < count; k++) {
    const d = depthOf(near, k * 7, at.x, y, at.z, radius, height, midX[k], midZ[k]);
    off = Math.min(off, -d);
    if (d > deep) [deep, nx, nz] = [d, outX, outZ];
  }
  if (off < SOLID.stays && g.frame - (met.get(body) ?? -Infinity) <= 2) met.set(body, g.frame); // (it has come up to him, and stands: it does not try him again at every step, and shuffle)
  if (!nx && !nz) return;
  if (step && !body.placed) {
    const into = (t.pos.x - t.prev.x) * nx + (t.pos.z - t.prev.z) * nz;
    if (into > 1e-5) {
      const back = Math.min(deep, into);
      t.pos.x -= nx * back;
      t.pos.z -= nz * back;
      met.set(body, g.frame);
    }
  }
  if (body.post !== undefined) return; // (it stands as it was set down, whichever way its head turns)
  const turn = wrapAngle(t.yaw - t.prevYaw);
  const [ax, az] = [at.x - t.pos.x, at.z - t.pos.z];
  const into = turn * (az * nx - ax * nz); // metres a frame that what touches him goes toward him as it turns
  if (into <= 1e-5) return;
  let h = herded.get(body);
  if (!h) herded.set(body, (h = { far: 0, frame: g.frame }));
  h.far = Math.max(0, h.far - (g.frame - h.frame) * SOLID.herdsOn);
  h.frame = g.frame;
  const most = Math.abs(wrapAngle(yawOf(ax, az) - t.yaw)) < SOLID.faces ? 0 : Math.min(SOLID.herds * Math.max(0.3, 1 - deep), Math.max(0, SOLID.herdsFor - h.far));
  if (into > most) t.yaw = t.prevYaw + (turn * most) / into;
  h.far += Math.min(into, most);
}

/**
 * Whether one at (x, z), before a body that is about to strike him, comes clear of what is in him straight back from its middle, within `SOLID.back` times
 * as far as the shortest way (`far`): in `outX`, `outZ` the way.
 */
function backFrom(x: number, y: number, z: number, radius: number, height: number, far: number): boolean {
  const d = Math.hypot(x - blowX, z - blowZ);
  if (d < 0.1) return false;
  const [ux, uz] = [(x - blowX) / d, (z - blowZ) / d];
  const most = far * SOLID.back + SOLID.skin;
  for (let s = far; s <= most; s += Math.max(0.02, far / 2)) {
    if (worst(x + ux * s, y, z + uz * s, radius, height) > SOLID.skin) continue;
    [outX, outZ] = [ux * s, uz * s];
    return true;
  }
  return false;
}

/** Moves him out of what has come into him, the shortest free way: no faster than his pace, which gathers from frame to frame. */
function push(g: Game, h: Hold, who: Entity, tr: Transform, from: { x: number; y: number; z: number }, radius: number, height: number, deep: number): void {
  const y = tr.pos.y;
  const [borne, onX, onZ, awayX, awayZ] = [ram, walkX, walkZ, offX, offZ];
  [atX, atZ] = [tr.pos.x, tr.pos.z];
  let left = clear(y, radius, height);
  for (let i = 0; i < 4 && left <= SOLID.jammed; i++) { // the short way may lead into a wall: then along it, if that frees him too
    [trial.x, trial.y, trial.z] = [atX, y, atZ];
    resolveCapsule(g.world, trial, radius, height, who === g.player.id && !!g.overworld);
    if (Math.hypot(trial.x - atX, trial.z - atZ) < WALLED) break;
    if (i === 3) left = Infinity;
    else {
      [atX, atZ] = [trial.x, trial.z];
      left = clear(y, radius, height);
    }
  }
  if (h.putAt === g.frame - 1 && !giant && (atX - tr.pos.x) * h.putX + (atZ - tr.pos.z) * h.putZ < -0.5 * Math.hypot(atX - tr.pos.x, atZ - tr.pos.z) * Math.hypot(h.putX, h.putZ)) h.torn = true; // (out of the one hand into the other, and back; the feet of a colossus are set down one after the other, and he goes on between them)
  if (h.torn || left > SOLID.jammed) { // between two of them, or one and a wall, or with one all about him
    if (--h.sought <= 0) {
      h.sought = SOLID.seek.every;
      gatherAll(g, h, who, tr, from, radius, height, ringAt(SOLID.seek.steps), 'looks');
      floorsOf(g);
      seek(g, h, tr.pos, radius, height);
    }
    if (!h.free) {
      h.pace = 0;
      return;
    }
    [atX, atZ] = [h.seekX, h.seekZ];
    left = 0;
  } else h.sought = 0;
  let [dx, dz] = [atX - tr.pos.x, atZ - tr.pos.z];
  const far = Math.hypot(dx, dz);
  if (far < 1e-5) return;
  if ((onX || onZ) && (dx * onX + dz * onZ) / far > 0.5) { // a leg that walks on at him: he comes round it
    const side = dx * onZ - dz * onX >= 0 ? 1 : -1;
    dx += onZ * side * far * SOLID.aside;
    dz -= onX * side * far * SOLID.aside;
  }
  const outward = blowAt && backFrom(tr.pos.x, y, tr.pos.z, radius, height, far);
  if (outward) { // one whose blow is on its way bears him back before it, and does not put him round to its side, where the blow would go by him
    dx = outX;
    dz = outZ;
  } else if (awayX || awayZ) { // a body that turns: he is put off from it, out of the way of what goes by, and not carried round with it between two of its limbs; but where the way out leads in under it he goes that way
    const off = far * (blowFar < Infinity ? SOLID.slips : 1) * Math.min(1, 1 + (dx * awayX + dz * awayZ) / Math.hypot(dx, dz)); // (one that comes round for a blow: he slides out along the limb and past the end of it, or it would push him round before it and never have him before its face)
    dx += awayX * off;
    dz += awayZ * off;
  }
  const against = -((tr.pos.x - from.x) * dx + (tr.pos.z - from.z) * dz) / (dx * dx + dz * dz); // (what he walks against it does not hold him in it)
  if (against > 0 && from !== tr.pos) [tr.pos.x, tr.pos.z] = [tr.pos.x + dx * against, tr.pos.z + dz * against];
  const sudden = h.deep <= 0 && deep > 1.5 * borne; // it did not come to where he is, it is there: a limb that has struck and is a body again, one he was let into. He is eased out of it, and not with a jolt
  const comes = sudden ? 0 : Math.min(borne, Math.max(0, deep - h.deep)); // how fast it comes into him: he is borne before it at that pace, and gathers his own on top
  const haste = 1 + SOLID.deeper * Math.min(1, deep);
  h.pace = Math.min(Math.max(SOLID.give * haste, h.pace - SOLID.ramp), h.pace + SOLID.ramp * haste);
  const go = throws ? h.pace + comes : Math.min(!alive ? SOLID.give : rests ? SOLID.idles : SOLID.most, h.pace + comes); // (what falls dead on him does not carry him along with it: it has him out from under it at a run)
  const k = Math.min(1, go / Math.hypot(dx, dz));
  const was = Math.hypot(tr.pos.x - blowX, tr.pos.z - blowZ);
  const now = Math.hypot(tr.pos.x + dx * k - blowX, tr.pos.z + dz * k - blowZ);
  if (now <= blowFar || now <= was || was < 0.1) {
    tr.pos.x += dx * k;
    tr.pos.z += dz * k;
    return;
  }
  // The limbs of one that draws back for its blow do not put him out of its reach before it is struck: he goes round before them instead, the way he is pushed already.
  const [ox, oz] = [(tr.pos.x - blowX) / was, (tr.pos.z - blowZ) / was];
  const side = dx * oz - dz * ox >= 0 ? 1 : -1;
  const round = Math.min(go, Math.max(deep, Math.abs(dx * oz - dz * ox)));
  tr.pos.x += oz * side * round;
  tr.pos.z -= ox * side * round;
  const far2 = Math.hypot(tr.pos.x - blowX, tr.pos.z - blowZ);
  const to = Math.min(1, Math.max(was, blowFar) / far2); // (round it, and no further off)
  tr.pos.x = blowX + (tr.pos.x - blowX) * to;
  tr.pos.z = blowZ + (tr.pos.z - blowZ) * to;
}

/** A body that has him against a wall gives him room, if it can move at all. */
function giveRoom(g: Game, tr: Transform, y: number, radius: number, height: number): void {
  let [deep, k, nx, nz] = [0, -1, 0, 0];
  for (let j = 0; j < count; j++) {
    const d = depthOf(near, j * 7, tr.pos.x, y, tr.pos.z, radius, height, midX[j], midZ[j]);
    if (d > deep) [deep, k, nx, nz] = [d, j, outX, outZ];
  }
  if (k < 0) return;
  const c = g.ecs.c;
  const b = c.body.get(whose[k])!;
  if (b.placed || b.fixed) return;
  const by = Math.min(deep, SOLID.yields);
  const p = c.transform.get(whose[k])!.pos;
  p.x -= nx * by;
  p.z -= nz * by;
  resolveCapsule(g.world, p, b.radius, b.height);
}

/** Whether the ground he stands on is about to be struck, or burns: a limb that shuts him in there is not to hold him till it does. */
function isMarked(g: Game, at: { x: number; z: number }, radius: number): boolean {
  const c = g.ecs.c;
  const on = (e: Entity, r: number): boolean => {
    const p = c.transform.get(e)?.pos;
    return !!p && Math.hypot(p.x - at.x, p.z - at.z) < r + radius;
  };
  for (const [e, m] of c.mark) if (m.faction === 'enemy' && on(e, m.radius)) return true;
  for (const [e, z] of c.hazard) if (z.faction === 'enemy' && on(e, z.radius)) return true;
  return false;
}

/**
 * Whether he presses and gets nowhere, on foot or in a dodge: where no way leads out from among its parts, and the walls and the edge of the floor about him, it lets him through until
 * he is clear of it. Neither the walk nor the roll need be all one way: who tries every side of a pocket one after another is as much shut in as one who leans on one (`paced`).
 */
function press(g: Game, h: Hold, who: Entity, tr: Transform, from: { x: number; y: number; z: number }, radius: number, height: number): void {
  const a = g.ecs.c.actor.get(who);
  const m = g.ecs.c.mover.get(who);
  const def = a && moveDef(a);
  const rolls = !!def?.motion && !!def.iframes;
  if (!a || !m || (a.move !== null && !rolls)) { // (he strikes, drinks, or reels: he is not on his way out, nor has he given it up)
    h.pressed = Math.max(0, h.pressed - 1);
    return;
  }
  if (rolls && !inWindow(def.motion!.window, a.frame)) return; // (getting up again)
  const back = rolls && def.motion!.dir !== 'input';
  const [vx, vz] = !rolls ? [m.vx, m.vz] : back ? [-Math.sin(tr.yaw), -Math.cos(tr.yaw)] : [a.dir.x, a.dir.z];
  const pace = Math.hypot(vx, vz);
  const want = rolls ? PLAYER.walkSpeed / SIM.hz : pace / SIM.hz;
  if (pace < 1e-4 || want < PLAYER.walkSpeed / SIM.hz / 4) {
    h.pressed = h.slowed = h.paced = 0;
    return;
  }
  const [goX, goZ] = [vx / pace, vz / pace];
  const went = (tr.pos.x - from.x) * goX + (tr.pos.z - from.z) * goZ;
  h.pressed = went < want * 0.25 ? h.pressed + 1 : Math.max(0, h.pressed - 2);
  if (Math.hypot(tr.pos.x - h.aboutX, tr.pos.z - h.aboutZ) > SOLID.paces) [h.aboutX, h.aboutZ, h.paced] = [tr.pos.x, tr.pos.z, 0];
  h.paced++;
  h.slowed = went < want * 0.9 ? h.slowed + 1 : Math.max(0, h.slowed - 1);
  if (h.out === 0 && h.slowed >= SOLID.waitsMarked && isMarked(g, tr.pos, radius)) { // (there may be another way out, and no time for it)
    gatherAll(g, h, who, tr, from, radius, height, SOLID.leaves, 'looks');
    [h.goX, h.goZ] = [goX, goZ];
    const at = (tr.pos.x - cx) * goX + (tr.pos.z - cz) * goZ < -0.7 * Math.hypot(tr.pos.x - cx, tr.pos.z - cz); // (one who presses in at its middle is not on his way out of anything; one who goes round it may be)
    if (!at && ahead(g, h, tr.pos, THIN, SOLID.leaves, radius, height)) {
      [h.out, h.left, h.pressed, h.paced, h.slowed] = [1, SOLID.lets, 0, 0, 0];
      return;
    }
  }
  if (h.pressed < SOLID.waits && h.paced < SOLID.pacesFor) return;
  h.pressed = 0;
  h.paced = Math.min(h.paced, SOLID.pacesFor - SOLID.asks);
  gatherAll(g, h, who, tr, from, radius, height, wide * 2, 'looks');
  const inward = (tr.pos.x - cx) * goX + (tr.pos.z - cz) * goZ <= 0;
  [h.goX, h.goZ] = [goX, goZ];
  floorsOf(g);
  const pocket = new Set<number>();
  if ((inward || h.out === 0) && inOpen(g, tr.pos, BEGUN, cx, cz, wide + radius, radius, height, pocket)) return; // (one who presses in at it in the open is let through nothing)
  if (inward && !walledIn(g, tr.pos, radius, height)) return; // (nor in a nook of its own limbs, which he walks out of as he came; but with a wall at his back, the way out may lead past it)
  h.paced = 0;
  h.left = SOLID.lets;
  if (inward && h.out) return; // (a way out is open to him already, and he presses in at its middle: that is no way out, and it does not give way there too)
  const begins = h.out + 1;
  for (const any of [false, true]) { // (toward where he presses, whatever stands there, before the thinnest limb elsewhere, for he does not know of it; that, for one who presses at a wall)
    for (h.out = begins; h.out <= 3; h.out++) { // by the thinnest that lets him out: between two ropes, and not through a foot; and through its thickest at the last
      if (h.out === 3 && inward && !any) break; // (but for one who presses in at it every limb elsewhere comes before its trunk: with a pillar behind him he walked into the middle of Ghatanothoa, six metres deep, and stood there for four seconds, 2027-01-02)
      const kind = h.out === 1 ? THIN : h.out === 2 ? LIMB : LIMB | TRUNK;
      const way = wayOut(g, tr.pos, goX, goZ, cx, cz, wide + radius, radius, height, kind, pocket, any);
      if (way && opened(g, h, tr.pos, way, kind, radius, height)) return;
    }
  }
  h.out = 3; // (or straight on, whatever stands there)
  ahead(g, h, tr.pos, 0, wide * 2, radius, height);
}

/** Whether it is a wall, or the edge of the floor, that shuts him in with its parts: without them he would stand in the open. */
function walledIn(g: Game, at: { x: number; y: number; z: number }, radius: number, height: number): boolean {
  unwalled = true;
  const open = inOpen(g, at, BEGUN, cx, cz, wide + radius, radius, height, new Set());
  unwalled = false;
  return open;
}

/** Lets him by what stands straight ahead where he presses, for so many metres, or only by what of it is of `kind`; false where there is nothing. */
function ahead(g: Game, h: Hold, at: { x: number; y: number; z: number }, kind: number, far: number, radius: number, height: number): boolean {
  let any = false;
  for (let k = 0; k < count; k++) {
    if (kind && !(kinds[k] & kind)) continue;
    for (let d = 0; d <= far; d += radius / 2) {
      if (depthOf(near, k * 7, at.x + h.goX * d, at.y, at.z + h.goZ * d, radius * 1.25, height, midX[k], midZ[k]) <= 0) continue;
      letBy(g, h, k);
      any = true;
      break;
    }
  }
  return any;
}

const letBy = (g: Game, h: Hold, k: number): void => {
  const n = solidParts(g, whose[k])!.n;
  let on = h.opens.get(whose[k]);
  if (!on || on.length !== n) h.opens.set(whose[k], (on = new Uint8Array(n)));
  on[which[k]] = 1;
};

/** Opens to him the limbs of the kind `kind` that the way `way` leads through, and nothing else, and sends him past the first of them; false where it leads through none. */
function opened(g: Game, h: Hold, at: { x: number; y: number; z: number }, way: readonly number[], kind: number, radius: number, height: number): boolean {
  const { cell } = SOLID.maze;
  let [through, past, to] = [false, false, way[0]];
  for (let i = way.length - 1; i >= 0; i--) {
    const [x, z] = [at.x + acrossOf(way[i]) * cell, at.z + alongOf(way[i]) * cell];
    let clear = true;
    for (let k = 0; k < count; k++) {
      if (!(kinds[k] & kind) || depthOf(near, k * 7, x, at.y, z, radius * 1.25, height, midX[k], midZ[k]) <= 0) continue;
      letBy(g, h, k);
      [clear, through] = [false, true];
    }
    if (clear && through && !past) [past, to] = [true, way[i]];
  }
  const far = Math.hypot(acrossOf(to), alongOf(to));
  if (!through || far === 0) return false;
  [h.goX, h.goZ] = [acrossOf(to) / far, alongOf(to) / far];
  return true;
}

/**
 * How far (x, y, z) is within the parts of `id` for one of `radius` and `height` there, and the way out, for one that is held otherwise than here (a
 * mount: mountGround.ts). Null: clear of it.
 */
export function partsPush(g: Game, id: Entity, x: number, y: number, z: number, radius: number, height: number): { x: number; z: number } | null {
  const p = solidParts(g, id);
  if (!p || Math.hypot(p.x - x, p.z - z) > p.reach + radius) return null;
  trial.x = x;
  trial.y = y;
  trial.z = z;
  count = 0;
  gather(id, p, trial, trial, radius, height, 1, () => false);
  [atX, atZ] = [x, z];
  clear(y, radius, height);
  return Math.hypot(atX - x, atZ - z) > SOLID.skin ? { x: atX - x, z: atZ - z } : null;
}

/** Metres from the middle of `id` at which one who comes straight at it from `at` meets its skin now; 0 where nothing is in his way. */
export function standOff(g: Game, id: Entity, at: { x: number; y: number; z: number }, radius: number = PLAYER.radius, height: number = PLAYER.height): number {
  const p = solidParts(g, id);
  if (!p) return 0;
  let [ux, uz] = [at.x - p.x, at.z - p.z];
  const d = Math.hypot(ux, uz);
  if (d < 1e-4) return 0;
  ux /= d;
  uz /= d;
  const [lo, hi] = [at.y + radius, at.y + height - radius];
  let far = 0;
  for (let i = 0; i < p.n; i++) {
    const o = i * 7;
    const near2 = (p.caps[o + 6] + radius) ** 2;
    for (let s = 0; s <= 4; s++) {
      const t = s / 4;
      const x = p.caps[o] + (p.caps[o + 3] - p.caps[o]) * t - p.x;
      const y = p.caps[o + 1] + (p.caps[o + 4] - p.caps[o + 1]) * t;
      const z = p.caps[o + 2] + (p.caps[o + 5] - p.caps[o + 2]) * t - p.z;
      const off = y < lo ? lo - y : y > hi ? y - hi : 0;
      const side = x * uz - z * ux;
      const wide = near2 - off * off - side * side;
      if (wide > 0) far = Math.max(far, x * ux + z * uz + Math.sqrt(wide));
    }
  }
  return far;
}

/**
 * How far off one who fights it counts as to a body that chooses its blow, or comes on: from its middle, as its blows are measured, but where its parts keep
 * him further out before it than its circle would (a head held low, a skirt of arms), as much nearer as they do. So a blow made for one who stands against
 * it is still struck at one who stands against its skin, and it does not walk on at him for ever. Only there: further off than `SOLID.leans` metres from its
 * skin he counts as what he is, for its blows come no further than they did (2027-01-02: the horror of Martin's Beach held its rope out before it, took one who
 * stood two metres from that for one within its reach, came no nearer, and swept the air for as long as he stood there).
 */
export function fightDistance(g: Game, id: Entity, who: Entity): number {
  const c = g.ecs.c;
  const [t, w, b] = [c.transform.get(id)!, c.transform.get(who)!, c.body.get(id)];
  const [dx, dz] = [w.pos.x - t.pos.x, w.pos.z - t.pos.z];
  const d = Math.hypot(dx, dz);
  const wide = (b?.radius ?? 0) + PLAYER.radius;
  if (!b?.solid || d <= wide || !keptBySolid(g, who, id) || Math.abs(wrapAngle(yawOf(dx, dz) - t.yaw)) > SOLID.front) return d;
  const skin = standOff(g, id, w.pos);
  const at = Math.min(1, Math.max(0, 1 - (d - skin) / SOLID.leans));
  return skin > wide ? Math.max(wide, d - (skin - wide) * at) : d;
}
