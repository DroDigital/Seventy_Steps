/**
 * Somebody in the investigator's care, on the way (2026-12-29; docs/IN_YOUR_CARE.md 2.2; data/careWalk.ts). They go in his own footsteps, so that
 * they come wherever he went, and beside him as soon as there is room: to one side, a little behind his shoulder, out of the picture's middle.
 * They step aside before he touches them, wait short of a doorway and never in it, and if all else fails he walks through them. Where a fight
 * is on they keep back. Truly stuck, they are set down on his path where nobody can see it done; and if it can be seen, they go on trying.
 *
 * It moves whoever stands in `g.care`, and runs only then. When they go, and when all of it stands still, is systems/care.ts. No dice are drawn
 * here: whatever is random in a fight is dealt as if they were not there. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { clamp, distXZ, wrapAngle, yawOf, type V3, type XZ } from '../core/geom';
import type { CareSpot } from '../data/careFolk/types';
import { CARE_WALK } from '../data/careWalk';
import { raycast, resolveCapsule } from '../world/colliders';
import { worldLayout } from '../world/placements';
import { placeSpot } from '../world/poiSites';
import type { CareState, Game } from './components';
import { footingSafe } from './falls';
import { clearStep } from './npcSpots';
import { unseen } from './placeFolk';
import { hostId } from './seats';

export interface Stand extends XZ {
  readonly yaw: number;
}

/** A spot of somebody's way in the world (data/careFolk/types.ts `CareSpot`), and which way one looks there; a room by its own name, or by `dungeon/room` where two have it. */
export function spotAt(spot: CareSpot): Stand | undefined {
  if (!spots.has(spot)) spots.set(spot, find(spot));
  return spots.get(spot);
}

const spots = new WeakMap<CareSpot, Stand | undefined>(); // (the world is laid once: it is asked at every step)

function find(spot: CareSpot): Stand | undefined {
  if ('poi' in spot) return placeSpot(spot.poi, spot.spot);
  if ('sign' in spot) {
    const s = worldLayout().signs.find((x) => x.id === spot.sign);
    return s && { x: s.x + spot.off[0], z: s.z + spot.off[1], yaw: s.rest.yaw };
  }
  const [dungeon, room] = spot.room.includes('/') ? spot.room.split('/') : [undefined, spot.room];
  for (const { layout } of worldLayout().dungeons) {
    if (dungeon && layout.def.id !== dungeon) continue;
    const r = layout.rooms.find((x) => x.def.id === room);
    if (r) return { x: r.x + spot.off[0], z: r.z + spot.off[1], yaw: yawOf(-spot.off[0], -spot.off[1]) }; // they look into the room
  }
  return undefined;
}

/** How they are going now: nothing of it is kept in a save. */
interface Gait {
  trail: V3[]; // his footsteps they have not come to yet, the oldest first
  past: V3[]; // ...and his last ones, whether they have come to them or not: where they can be set down
  way: number; // the way he goes
  pace: number; // ...and how fast, m/s, smoothed
  last: XZ | null; // where he was a step ago
  side: 1 | -1; // which side of him they are on
  goal: XZ | null; // where they mean to stand
  next: XZ | null; // ...and what they walk to now to come there
  lead: number; // seconds of his way that their place is ahead of itself, as he walks: so much of it as is free
  rest: number; // metres it is there yet, by the way they go
  speed: number; // m/s they walk at now
  spin: number; // rad/s they turn at now
  settled: XZ | null; // where he was when they came to stand
  look: number; // steps to the next look at the way
  pressed: number; // steps he has been walking into them
  since: number; // seconds since their getting on was last measured...
  was: XZ | null; // ...and from where
  stuck: number; // seconds they have not got on
  foe: V3 | null; // what hunts him, close by
}

const gaits = new WeakMap<Game, Gait>();
const fresh = (): Gait => ({ trail: [], past: [], way: 0, pace: 0, last: null, side: 1, goal: null, next: null, lead: 0, rest: 0, speed: 0, spin: 0, settled: null, look: 0, pressed: 0, since: 0, was: null, stuck: 0, foe: null });
const gaitOf = (g: Game): Gait => gaits.get(g) ?? gaits.set(g, fresh()).get(g)!;

/** Whoever he went with before, his footsteps are forgotten. */
export const newGait = (g: Game): void => void gaits.set(g, fresh());

/** The foe that hunts him close to them, while there is one: they have left off for it (the view has them stand warily). */
export const careFoe = (g: Game): XZ | null => gaits.get(g)?.foe ?? null;

/** How long they have been trying in vain, in seconds: 0 while they get on. */
export const careStuck = (g: Game): number => gaits.get(g)?.stuck ?? 0;

/** Sets them down at `at`, at once. Whoever calls it has asked whether anybody can see it. */
export function setCare(g: Game, e: Entity, at: Stand): void {
  const tr = g.ecs.c.transform.get(e);
  if (!tr) return;
  tr.pos = { x: at.x, y: g.world.ground(at.x, at.z), z: at.z };
  tr.prev = { ...tr.pos };
  [tr.yaw, tr.prevYaw] = [at.yaw, at.yaw];
  const w = gaitOf(g);
  Object.assign(w, { goal: null, next: null, speed: 0, spin: 0, settled: null, stuck: 0, was: null, since: 0 });
}

/** Whether one can walk straight from `a` to `b`: nothing between, at either shoulder, no step too high, and ground that bears all the way. */
export function clearWay(g: Game, a: XZ, b: XZ, wide = 0.3, rise: number = CARE_WALK.rise): boolean {
  const d = distXZ(a, b);
  if (d < 0.05) return true;
  const n = Math.max(1, Math.ceil(d / CARE_WALK.sample));
  const bank = rise > CARE_WALK.rise; // (a bank is looked along step by step: a straight look from its foot to its top goes through it)
  let y = g.world.ground(a.x, a.z);
  const from = y;
  let was: V3 = { x: a.x, y, z: a.z };
  for (let i = 1; i <= n; i++) {
    const at = { x: a.x + ((b.x - a.x) * i) / n, y: 0, z: a.z + ((b.z - a.z) * i) / n };
    at.y = g.world.ground(at.x, at.z);
    if (Math.abs(at.y - y) > rise) return false;
    if (!footingSafe(g, at, 0.3, 1.8)) return false;
    if (bank && raycast(g.world, { ...was, y: y + 0.5 }, { ...at, y: at.y + 0.5 }) < 1) return false;
    y = at.y;
    was = at;
  }
  if (bank) return true;
  const [px, pz] = [((b.z - a.z) / d) * wide, (-(b.x - a.x) / d) * wide];
  const los = (h: number, k: number): boolean =>
    raycast(g.world, { x: a.x + px * k, y: from + h, z: a.z + pz * k }, { x: b.x + px * k, y: y + h, z: b.z + pz * k }) >= 1;
  return los(0.2, 1) && los(0.2, -1) && los(1.2, 0); // (whatever stands higher than their feet stops them: colliders.ts `pushOut`)
}

/** The same for a way back to one of his footsteps: he has been through there with his own shoulders, and, close to it, up whatever bank it was. */
const onPath = (g: Game, a: XZ, b: XZ): boolean => clearWay(g, a, b, CARE_WALK.slim, distXZ(a, b) <= CARE_WALK.step * 1.6 ? CARE_WALK.climbs : CARE_WALK.rise);

/** Whether `at` is a doorway, or as narrow as one: a wall at both hands of whoever goes through it by `way`. */
export function narrow(g: Game, at: XZ, way: number): boolean {
  const y = g.world.ground(at.x, at.z) + 1.1;
  const wall = (k: number): boolean =>
    raycast(g.world, { x: at.x, y, z: at.z }, { x: at.x - Math.cos(way) * CARE_WALK.door * k, y, z: at.z + Math.sin(way) * CARE_WALK.door * k }) < 1;
  return wall(1) && wall(-1);
}

/** His footsteps, kept as he makes them, in the saddle and out of it. */
function record(g: Game, w: Gait, me: V3, dt: number): void {
  const moved = w.last ? distXZ(me, w.last) : 0;
  if (w.last && moved > CARE_WALK.leap) { // a journey: the way there was none that can be walked after him
    w.trail.length = 0;
    w.past.length = 0;
    w.pace = 0;
  } else if (w.last) {
    w.pace += (moved / dt - w.pace) * Math.min(1, dt * 6);
    if (moved / dt > 0.6) {
      const way = yawOf(me.x - w.last.x, me.z - w.last.z);
      w.way = wrapAngle(w.way + wrapAngle(way - w.way) * Math.min(1, dt * 5));
    }
  }
  w.last = { x: me.x, z: me.z };
  const end = w.trail[w.trail.length - 1];
  if (end && distXZ(end, me) < CARE_WALK.step) return;
  if (footingSafe(g, me, 0.3, 1.8)) {
    w.trail.push({ ...me });
    w.past.push({ ...me });
  }
  if (w.trail.length > CARE_WALK.trail) w.trail.shift();
  if (w.past.length > CARE_WALK.past) w.past.shift();
}

/** The nearest foe that hunts him, or them, close by. */
function hunter(g: Game, me: V3, e: Entity): V3 | null {
  const c = g.ecs.c;
  let best: V3 | null = null;
  for (const [id, br] of c.brain) {
    if (br.state !== 'engage' || (br.target !== g.player.id && br.target !== e && br.target !== g.coop?.seat.id) || c.dead.has(id)) continue;
    const at = c.transform.get(id)?.pos;
    if (at && distXZ(at, me) <= CARE_WALK.foes && (!best || distXZ(at, me) < distXZ(best, me))) best = at;
  }
  return best;
}

/** How much a place at `at` stands in the middle of the picture. */
function inPicture(g: Game, at: XZ): number {
  const cam = g.camera;
  const [dx, dz] = [at.x - cam.pos.x, at.z - cam.pos.z];
  const along = dx * Math.sin(cam.yaw) + dz * Math.cos(cam.yaw);
  if (along < 0) return 0;
  const across = Math.abs(dz * Math.sin(cam.yaw) - dx * Math.cos(cam.yaw));
  return Math.max(0, 1 - across / CARE_WALK.middle) * CARE_WALK.inIt;
}

/** `at`, `d` metres on by the way he goes. */
const ahead = (w: Gait, at: XZ, d: number): XZ => ({ x: at.x + Math.sin(w.way) * d, z: at.z + Math.cos(w.way) * d });

/** Their place beside him now: the best that is free, or null if there is none and they stay on his path. */
function besideHim(g: Game, w: Gait, me: V3): { at: XZ; side: 1 | -1 } | null {
  const all: { at: XZ; side: 1 | -1; cost: number; end: XZ }[] = [];
  for (const p of CARE_WALK.places) {
    for (const side of [w.side, -w.side as 1 | -1]) {
      const a = w.way + side * p.turn;
      const at = { x: me.x + Math.sin(a) * p.off, z: me.z + Math.cos(a) * p.off };
      const cost = p.cost + (side === w.side ? 0 : CARE_WALK.change) + inPicture(g, at);
      all.push({ at, side, cost, end: { x: me.x + Math.sin(a) * (p.off + 0.35), z: me.z + Math.cos(a) * (p.off + 0.35) } });
    }
  }
  const on = w.pace > 0.5 ? w.pace * CARE_WALK.lead : 0; // (and where it will be when he has gone on: a wall that begins there has them fall in behind him in good time)
  const level = (p: XZ): boolean => Math.abs(g.world.ground(p.x, p.z) - me.y) <= CARE_WALK.level; // (not up on the bank that he goes along)
  const free = (x: { at: XZ; end: XZ }): boolean => level(x.at) && clearWay(g, me, x.end, 0.15) && (!on || (level(ahead(w, x.at, on)) && clearWay(g, me, ahead(w, x.at, on), 0.3)));
  return all.sort((a, b) => a.cost - b.cost).find(free) ?? null;
}

/** One look at the way: where they mean to stand, and what they walk to now. */
function lookAhead(g: Game, w: Gait, me: V3, at: V3): void {
  w.next = null;
  w.goal = null;
  const place = besideHim(g, w, me);
  if (place) {
    w.goal = place.at;
    w.side = place.side;
  }
  // He stands in a doorway, or just through one: they wait short of it, on his path
  if (w.pace < 0.5 && (narrow(g, me, w.way) || (w.goal && narrow(g, w.goal, w.way)))) {
    w.goal = null;
    for (let i = w.trail.length - 2; i >= Math.max(0, w.trail.length - 2 - CARE_WALK.back); i--) {
      const p = w.trail[i];
      if (distXZ(p, me) < 1.6 || narrow(g, p, w.way)) continue;
      w.goal = p;
      break;
    }
    if (!w.goal && distXZ(at, me) < 3 && !narrow(g, at, w.way)) w.goal = { x: at.x, z: at.z }; // already short of it
  }
  const { goal } = w;
  const lead = !goal || distXZ(at, goal) > CARE_WALK.straight || !clearWay(g, at, goal, CARE_WALK.wide) ? undefined
    : w.pace <= 0.5 ? 0 : [CARE_WALK.lead, CARE_WALK.lead / 2].find((s) => clearWay(g, at, ahead(w, goal, w.pace * s), CARE_WALK.wide)); // (never into the corner he goes round)
  if (goal && lead !== undefined) {
    w.next = goal;
    w.lead = lead;
    w.rest = distXZ(at, goal);
    // His older footsteps are behind them now
    while (w.trail.length > 1 && distXZ(w.trail[0], me) > distXZ(at, me)) w.trail.shift();
    return;
  }
  // Along his footsteps: to the farthest of the next few that one can walk straight to
  let near = 0;
  const upTo = Math.min(w.trail.length, 12);
  for (let i = 1; i < upTo; i++) if (distXZ(w.trail[i], at) < distXZ(w.trail[near], at) && distXZ(w.trail[i], at) < 1.6) near = i;
  if (near > 0 && onPath(g, at, w.trail[near])) w.trail.splice(0, near); // (not where it lies near, but on the other side of a wall)
  if (!w.trail.length) return;
  if (w.trail.length > 1 && (distXZ(w.trail[0], at) < 0.35 || (distXZ(w.trail[0], at) < CARE_WALK.passes && onPath(g, at, w.trail[1])))) w.trail.shift();
  let to = 0;
  for (let i = Math.min(CARE_WALK.ahead, w.trail.length - 1); i > 0; i--) {
    if (!clearWay(g, at, w.trail[i], CARE_WALK.wide)) continue;
    to = i;
    break;
  }
  if (to > 0) w.trail.splice(0, to);
  else if (w.stuck >= 1 && !onPath(g, at, w.trail[0])) { // something has come between them and his path as they went beside it: back onto it, where they can
    for (let i = w.past.length - 1; i >= Math.max(0, w.past.length - CARE_WALK.back * 2); i--) {
      if (!onPath(g, at, w.past[i])) continue;
      w.trail = w.past.slice(i);
      break;
    }
  }
  w.next = w.trail[0];
  w.rest = distXZ(at, w.trail[0]) + (w.trail.length - 1) * CARE_WALK.step;
}

/** They come round toward `want`, gathering way and easing off. */
function comeRound(w: Gait, tr: { yaw: number }, want: number, rate: number, dt: number): void {
  const off = wrapAngle(want - tr.yaw);
  const go = clamp(off * 6, -rate, rate);
  w.spin += clamp(go - w.spin, -26 * dt, 26 * dt);
  const by = w.spin * dt;
  tr.yaw = wrapAngle(tr.yaw + (Math.abs(by) > Math.abs(off) && by * off > 0 ? off : by));
}

/** They stand, their last step eased out, and look at `at` if there is anything to look at. */
function standStill(g: Game, w: Gait, tr: { pos: V3; yaw: number }, at: XZ | null, dt: number): void {
  if (w.speed > 0) {
    w.speed = Math.max(0, w.speed - CARE_WALK.gather * 1.6 * dt);
    moveBy(g, w, tr, w.speed * dt, dt);
  }
  if (at && w.speed < 0.4) {
    const want = yawOf(at.x - tr.pos.x, at.z - tr.pos.z);
    const off = Math.abs(wrapAngle(want - tr.yaw));
    if (off > 0.7 || Math.abs(w.spin) > 0.05) comeRound(w, tr, want, CARE_WALK.still, dt); // (not at every step of his to the side)
    if (off < 0.03) w.spin = 0;
  } else w.spin = 0;
}

/** One step of `d` metres the way they look: along a wall if there is one, and never over an edge. */
function moveBy(g: Game, w: Gait, tr: { pos: V3; yaw: number }, d: number, dt: number): void {
  const to = { x: tr.pos.x + Math.sin(tr.yaw) * d, y: tr.pos.y, z: tr.pos.z + Math.cos(tr.yaw) * d };
  to.y = g.world.ground(to.x, to.z);
  if (g.care?.passing !== true || w.next) {
    resolveCapsule(g.world, to, 0.32, 1.8, !!g.overworld);
    const got = distXZ(to, tr.pos);
    if (got > d * 0.1 && got < d * 0.9) { // a corner taken too close: round it at the pace they have, and not at a stumble
      const by = { x: tr.pos.x + ((to.x - tr.pos.x) / got) * d, y: to.y, z: tr.pos.z + ((to.z - tr.pos.z) / got) * d };
      resolveCapsule(g.world, by, 0.32, 1.8, !!g.overworld);
      const far = distXZ(by, tr.pos);
      if (far > got && far <= d * 1.05) [to.x, to.z] = [by.x, by.z];
    }
  }
  const ground = g.world.ground(to.x, to.z);
  if (Math.abs(ground - g.world.ground(tr.pos.x, tr.pos.z)) > CARE_WALK.rise + 0.15 || !footingSafe(g, { ...to, y: ground }, 0.2, 1.8)) {
    w.speed = Math.min(w.speed, 0.5);
    return;
  }
  const y = tr.pos.y + clamp(ground - tr.pos.y, -CARE_WALK.sinks * dt, CARE_WALK.sinks * dt);
  tr.pos = { x: to.x, y: Math.abs(ground - y) > 0.5 ? ground : y, z: to.z };
}

/** They walk to `to`, `rest` metres off, up to `cap` and slower toward the end of it. `stops`: it is where they mean to stand, and not a point on the way. */
function walkTo(g: Game, w: Gait, tr: { pos: V3; yaw: number }, to: XZ, rest: number, cap: number, with_: number, stops: boolean, dt: number): void {
  const d = distXZ(to, tr.pos);
  const want = d > 0.02 ? yawOf(to.x - tr.pos.x, to.z - tr.pos.z) : tr.yaw;
  const off = Math.abs(wrapAngle(want - tr.yaw));
  comeRound(w, tr, want, CARE_WALK.turn, dt);
  const goes = off > CARE_WALK.aside ? 0 : clamp(with_ + (rest - 0.15) * CARE_WALK.closes, 0.35, cap) * (1 - (stops || d > 1.5 ? 0.45 : 0.8) * Math.min(1, off)); // (a footstep close at hand and to one side is not run round)
  w.speed += clamp(goes - w.speed, -CARE_WALK.gather * 1.4 * dt, CARE_WALK.gather * dt);
  moveBy(g, w, tr, stops ? Math.min(w.speed * dt, d) : w.speed * dt, dt);
}

/** He walks at them: they step out of his way, to the side they are nearer to and where there is room. */
function outOfWay(g: Game, w: Gait, me: V3, at: V3): XZ | null {
  if (w.pace < 0.8) return null;
  const [dx, dz] = [at.x - me.x, at.z - me.z];
  const [sin, cos] = [Math.sin(w.way), Math.cos(w.way)];
  const ahead = dx * sin + dz * cos;
  const across = dz * sin - dx * cos; // (to his right)
  if (ahead < 0.1 || ahead > CARE_WALK.shies || Math.abs(across) > CARE_WALK.berth) return null;
  for (const side of across >= 0 ? [1, -1] : [-1, 1]) {
    const by = CARE_WALK.berth + 0.3 - across * side;
    const to = { x: at.x - cos * side * by, z: at.z + sin * side * by };
    if (clearWay(g, at, to, 0.2)) return to;
  }
  return null;
}

/** Whether he walks into them, and for how long: after CARE_WALK.pressed steps he goes through them, until he is clear of them again. */
function pressing(g: Game, w: Gait, care: CareState, me: V3, at: V3): void {
  const d = distXZ(me, at);
  if (care.passing) {
    if (d > CARE_WALK.touch + 0.2) delete care.passing;
    return;
  }
  const m = g.ecs.c.mover.get(hostId(g));
  const into = m && d < CARE_WALK.touch && m.vx * (at.x - me.x) + m.vz * (at.z - me.z) > 0.6 * d;
  w.pressed = into ? w.pressed + 1 : 0;
  if (w.pressed < CARE_WALK.pressed) return;
  care.passing = true;
  w.pressed = 0;
}

/** Whether nobody can see what happens to a body at `at`: it is behind something, too far off, or not in the picture at all (which is the same one for two at one screen). */
export function nobodySees(g: Game, at: XZ): boolean {
  const cam = g.camera;
  const off = Math.abs(wrapAngle(yawOf(at.x - cam.pos.x, at.z - cam.pos.z) - cam.yaw));
  return (off > CARE_WALK.picture && distXZ(at, cam.pos) > 1) || unseen(g, { x: at.x, y: g.world.ground(at.x, at.z), z: at.z }, 1.8);
}

/** Whether they get on; and where they do not, they are set down on his path behind him, if nobody can see them go or come. */
function gettingOn(g: Game, w: Gait, care: CareState, me: V3, tr: { pos: V3; yaw: number }, dt: number): void {
  w.since += dt;
  if (w.since < 1) return;
  const got = w.was ? distXZ(w.was, tr.pos) : Infinity;
  [w.since, w.was] = [0, { x: tr.pos.x, z: tr.pos.z }];
  if (got >= CARE_WALK.gain) {
    w.stuck = 0;
    return;
  }
  w.stuck += 1;
  if (w.stuck < CARE_WALK.stuck || !nobodySees(g, tr.pos)) return;
  for (let i = w.past.length - 1; i >= 0; i--) {
    const p = w.past[i];
    if (distXZ(p, me) < CARE_WALK.setDown || distXZ(p, me) >= distXZ(tr.pos, me)) continue;
    if (narrow(g, p, w.way) || !nobodySees(g, p)) continue;
    w.trail = w.past.slice(i + 1);
    setCare(g, care.e, { x: p.x, z: p.z, yaw: yawOf(me.x - p.x, me.z - p.z) });
    return;
  }
}

/** One step of somebody in care. `goes`: whether anything about them moves now (systems/care.ts `careAwake`); `to`: the spot they walk to on their own (a halt, a point of their way), or null. */
export function stepCare(g: Game, care: CareState, goes: boolean, to: Stand | null, dt: number): void {
  const c = g.ecs.c;
  const tr = c.transform.get(care.e);
  const me = c.transform.get(hostId(g))?.pos;
  if (!tr || !me) return;
  const w = gaitOf(g);
  tr.prev = { ...tr.pos };
  tr.prevYaw = tr.yaw;
  if (!care.asleep) record(g, w, me, dt);
  else {
    w.last = null;
    w.trail.length = 0;
    w.past.length = 0;
  }
  if (care.doing === 'carried') { // on his back: wherever he is
    tr.pos = { ...me };
    tr.yaw = c.transform.get(hostId(g))!.yaw;
    care.passing = true;
    return;
  }
  pressing(g, w, care, me, tr.pos);
  if (--w.look <= 0) {
    w.look = CARE_WALK.look;
    w.foe = goes ? hunter(g, me, care.e) : null;
    w.foe = w.foe && { ...w.foe };
    if (goes && care.doing === 'follows') lookAhead(g, w, me, tr.pos);
  }
  const near = distXZ(me, tr.pos);
  if (!goes) {
    standStill(g, w, tr, care.doing !== 'sits' && near < 6 && !care.asleep ? me : null, dt);
    return;
  }
  if (to) { // a way of their own
    const d = distXZ(to, tr.pos);
    if (d > 0.12) {
      const path = clearWay(g, tr.pos, to) || !w.trail.length ? to : w.trail[w.trail.length - 1];
      walkTo(g, w, tr, path, d, care.drawn?.pace ?? (care.doing === 'leads' ? CARE_WALK.leads : CARE_WALK.pace * 0.75), 0, path === to, dt);
    } else {
      if (care.doing === 'sits') [tr.pos.x, tr.pos.z] = [tr.pos.x + (to.x - tr.pos.x) * Math.min(1, dt * 6), tr.pos.z + (to.z - tr.pos.z) * Math.min(1, dt * 6)];
      w.speed = 0;
      comeRound(w, tr, to.yaw, CARE_WALK.still, dt);
    }
    return;
  }
  if (care.minute !== null) {
    standStill(g, w, tr, null, dt);
    return;
  }
  const aside = care.doing === 'sits' ? null : outOfWay(g, w, me, tr.pos);
  if (aside && !care.passing) {
    w.settled = null;
    walkTo(g, w, tr, aside, distXZ(aside, tr.pos) + 1, CARE_WALK.pace, 0, true, dt);
    return;
  }
  if (care.doing !== 'follows') {
    standStill(g, w, tr, w.foe ?? (near < 7 ? me : null), dt);
    return;
  }
  if (w.foe) { // a fight: they keep back from it, and near enough
    w.settled = null;
    if (near < CARE_WALK.clear) {
      const a = yawOf(tr.pos.x - w.foe.x, tr.pos.z - w.foe.z);
      const back = { x: tr.pos.x + Math.sin(a) * 1.5, z: tr.pos.z + Math.cos(a) * 1.5 };
      if (clearStep(g, tr.pos, back) && clearWay(g, tr.pos, back)) {
        walkTo(g, w, tr, back, 1.5, CARE_WALK.pace, 0, true, dt);
        return;
      }
    }
    if (near < CARE_WALK.keep) {
      standStill(g, w, tr, w.foe, dt);
      return;
    }
  }
  // He stands, and so do they, once they have come to their place; and they stir when he has gone some way, not when he turns about
  if (w.settled) {
    if (w.pace < 0.4 || distXZ(me, w.settled) < CARE_WALK.settled) {
      if (near > CARE_WALK.near * 0.7 && near < 4.5) {
        standStill(g, w, tr, me, dt);
        [w.stuck, w.since, w.was] = [0, 0, null];
        return;
      }
    }
    w.settled = null;
  }
  if (!w.next) {
    standStill(g, w, tr, me, dt);
    gettingOn(g, w, care, me, tr, dt);
    return;
  }
  const there = w.next === w.goal;
  if (!there && w.trail.length > 1 && distXZ(w.next, tr.pos) < CARE_WALK.passes) w.look = Math.min(w.look, 1); // (come to one of his footsteps: to the next, at once)
  if (there && w.pace < 0.4 && distXZ(w.next, tr.pos) < 0.2) {
    w.settled = { x: me.x, z: me.z };
    standStill(g, w, tr, me, dt);
    return;
  }
  // Beside him their place goes on with him: they walk to where it will be, so that they go his way and not at him
  const lead = there ? w.pace * w.lead : 0;
  const aim = ahead(w, w.next, lead);
  const late = there ? (w.next.x - tr.pos.x) * Math.sin(tr.yaw) + (w.next.z - tr.pos.z) * Math.cos(tr.yaw) : w.rest - CARE_WALK.heels; // (on his path they keep off his heels)
  const cap = w.pace <= 1 ? CARE_WALK.pace : near > CARE_WALK.behind ? CARE_WALK.catches : CARE_WALK.hurry;
  walkTo(g, w, tr, aim, late, cap, there || near < CARE_WALK.behind ? w.pace : 0, there ? w.pace <= 0.5 : w.trail.length < 2, dt);
  if (near > 2.6) gettingOn(g, w, care, me, tr, dt);
  else [w.stuck, w.since, w.was] = [0, 0, null];
}

