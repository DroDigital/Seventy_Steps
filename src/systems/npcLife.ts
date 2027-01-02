/**
 * The people have somewhere to be, and something to do (round 26: everyone stood where they rose, turned to
 * the same sign, all night; round 35: they went between two fixed points, then wandered; round 39: they
 * paced about like a guard, all alike). Now each has the one thing the story gives them (data/npcActs.ts: the
 * professor reads, the old man fishes, the doctor holds a vial to the light), and keeps at it where they
 * are, sitting where the act sits; every minute or so they take a breather, stand, stroll a few paces and
 * look about, and go back to it. In the last hour they stand at their place and do not move, turned to the
 * sign, as if dozing on their feet. Anyone talked with, or with the investigator close by, stands and turns to
 * them, and takes up what they were doing once they have gone. Their bodies are fixed (nothing hunts them,
 * nothing shoves them), so this moves them by hand, never through a wall and never up or down more than a
 * step. Not kept in a save: a load finds them at their places.
 *
 * 2026-12-28: nobody goes on whittling while three ghouls are upon one two steps away. Whoever has a foe that is fighting within WARY.foe of
 * them leaves off, stays where they are and comes round to it; when it is over they look that way a moment longer, and take up what they were
 * at. And those who wait at the places of interest (data/placePeople/) keep to their spot all night: they turn to whoever comes near or speaks
 * where their act `heeds`, and go on through a fight where it is `calm`; one with an act of their own as data/ownActs.ts has it. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { hash2 } from '../core/rng';
import { distXZ, turnToward, wrapAngle, yawOf, type V3, type XZ } from '../core/geom';
import { npcDef } from '../data/npcs';
import { OWN_ACTS } from '../data/ownActs';
import { WARY } from '../data/peopleTuning';
import { waiting } from '../data/placeFolk';
import { SIM } from '../data/tuning';
import { careFoe } from './careWalk';
import { looksAfter } from './companySigns';
import { hourOf, phaseOf, type Hour } from './clock';
import { gazeOf } from './claimStill';
import { isAbsent, type Game } from './components';
import { npcPlace } from './npcs';
import { standing, stoodAt } from './placeFolk';
import { clearStep, placeFor, type Spot } from './npcSpots';
import type { ActKind, Doing } from '../data/npcActs';
import { actFor } from './actFor';

const SPEED = 1.1; // m/s: an unhurried walk
const ACCEL = 1.8; // m/s²: they get up to it, and ease off as they near a turn
const TURN = 2.2; // rad/s, standing
const SPIN = 9; // rad/s²: how soon one who comes round to somebody is up to their pace of turning, and out of it: no snap
const STROLL_TURN = 1.7; // rad/s, walking: a path bends, it does not corner
const HOLD = 4.5; // metres from the investigator within which they stand and face them
const ARRIVE = 0.25;
/** One at a place of their own comes onto it exactly, over a moment (their lean and their chair are made for that very spot). */
function settle(g: Game, tr: { pos: { x: number; y: number; z: number } }, spot: { x: number; z: number }, dt: number): void {
  const k = Math.min(1, dt * 3);
  const [x, z] = [tr.pos.x + (spot.x - tr.pos.x) * k, tr.pos.z + (spot.z - tr.pos.z) * k];
  tr.pos = { x, y: g.world.ground(x, z), z };
}
const BREATHER = 2.8; // metres a breather strolls from the place
const SPELL = [45, 100] as const; // seconds at it between breathers

/** How wide a round each hour allows (metres), and how long they stand at each turn (seconds). */
export const ROUND: Readonly<Record<Hour, { reach: number; pause: readonly [number, number] }>> = {
  gloaming: { reach: 8, pause: [3, 8] },
  deep: { reach: 5, pause: [6, 15] },
  waning: { reach: 0, pause: [20, 40] },
};

interface Walker {
  home: XZ & { yaw: number }; // beside the sign, as they rose
  spot: Spot; // where they do what they do
  kind: Doing | null; // what, if anything
  doing: boolean; // at it now (the view draws it)
  breather: boolean; // up and strolling, between spells
  left: number; // seconds of the spell left
  goal: XZ | null; // where they are strolling to
  wait: number; // seconds to stand before going on
  look: number; // the way they look while they stand
  pace: number; // m/s now
  spin?: number; // rad/s they are coming round at (`comeRound`)
  wary?: number; // seconds left of looking where the last foe was
  foe?: XZ | null; // the foe they look at now
  by?: XZ | null; // the one that fights close by, whether they leave off for it or not
  stays?: number; // seconds more they face the one they spoke with (data/ownActs.ts)
}

const walkers = new WeakMap<Game, Map<Entity, Walker>>();

export { clearStep };

/** The points of a round about `home`: two, at angles and distances of the person's own, each reachable from the one before; fewer where walls are close. */
export function roundOf(g: Game, id: string, home: XZ, reach: number): XZ[] {
  const out: XZ[] = [];
  let from = home;
  for (let k = 0; k < 2; k++) {
    const a = (hash2(id.length * 31 + k, [...id].reduce((h, c) => h + c.charCodeAt(0), 0), 5) + k * 0.47) * Math.PI * 2;
    for (let r = reach * (0.55 + 0.45 * hash2(k, id.length, 9)); r > 1.2; r -= 0.8) {
      const to = { x: home.x + Math.sin(a) * r, z: home.z + Math.cos(a) * r };
      if (clearStep(g, from, to)) {
        out.push(to);
        from = to;
        break;
      }
    }
  }
  return out;
}

/** A place to stroll to: some metres from where they are, within `reach` of home, with nothing in the way. */
function stroll(g: Game, from: XZ, home: XZ, reach: number): XZ {
  for (let k = 0; k < 8; k++) {
    const [a, r] = [g.rng() * Math.PI * 2, 1.5 + g.rng() * Math.max(0, reach - 1.5)];
    const to = { x: home.x + Math.sin(a) * r, z: home.z + Math.cos(a) * r };
    if (distXZ(to, from) > 2 && clearStep(g, from, to)) return to;
  }
  return { x: home.x, z: home.z };
}

const between = (g: Game, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * g.rng();

/** Whether `e` is at their act now (and so keeps to it while spoken with: npcs.ts does not turn them). */
export const atAct = (g: Game, e: Entity): boolean => g.care?.e !== e && !!walkers.get(g)?.get(e)?.doing;

/** Whether `e` lives a round of its own (its turning is its own: npcs.ts leaves it, but for the one being talked with). */
export const managed = (g: Game, e: Entity): boolean => g.care?.e === e || !!walkers.get(g)?.has(e);

/** Where `e` does what they do, and what, if they have a place of their own (the view stands their chair or post there). */
export const postOf = (g: Game, e: Entity): Spot | null => {
  if (g.care?.e === e) return null; // on their feet beside the investigator, or at a halt of the way (care.ts)
  const w = walkers.get(g)?.get(e);
  return w && w.kind !== null && actFor(g.ecs.c.npc.get(e) ?? '', g)?.post ? w.spot : null;
};

/** Somebody whose place is another one now (sitsAway.ts): found at it from the next step on, as if the world were made around them. */
export const reseat = (g: Game, e: Entity): void => void walkers.get(g)?.delete(e);

/** What `e` is doing now of the people's acts, if they are at it (the view sits them down, or lifts the book). */
export const actOf = (g: Game, e: Entity): ActKind | null => {
  if (g.care?.e === e) return null; // (whoever draws them asks systems/care.ts what they are at)
  const w = walkers.get(g)?.get(e);
  return w?.doing && w.kind !== 'still' && w.kind !== 'own' ? w.kind : null;
};

/** Where the foe is that `e` has left off for and looks at, while there is one (the view has them stand warily: render/personActs/). */
export const waryOf = (g: Game, e: Entity): XZ | null => {
  if (g.care?.e === e) return careFoe(g);
  const w = walkers.get(g)?.get(e);
  return w?.wary ? w.foe ?? null : null;
};

/** Where the nearest that fights is, close by one who waits: for those who are `calm`, and have an answer of their own to it (render/personActs/). */
export const foeBy = (g: Game, e: Entity): XZ | null => walkers.get(g)?.get(e)?.by ?? null;

/** The foes that are fighting now, whoever it is they fight. */
function fighting(g: Game): V3[] {
  const c = g.ecs.c;
  const out: V3[] = [];
  for (const [f, br] of c.brain) {
    if (br.state !== 'engage' || c.combatant.get(f)?.faction !== 'enemy' || c.phantom.has(f) || isAbsent(g, f) || (c.health.get(f)?.hp ?? 0) <= 0) continue;
    const pos = c.transform.get(f)?.pos;
    if (pos) out.push(pos);
  }
  return out;
}

/** The nearest of `foes` within WARY.foe of `at`. */
const nearestFoe = (foes: readonly V3[], at: XZ): V3 | null =>
  foes.reduce<V3 | null>((best, f) => (distXZ(f, at) <= WARY.foe && (!best || distXZ(f, at) < distXZ(best, at)) ? f : best), null);

/** They come round toward `want`, gathering way and easing off, never faster than `rate`. */
function comeRound(w: Walker, tr: { yaw: number }, want: number, rate: number, dt: number): void {
  const off = wrapAngle(want - tr.yaw);
  const go = Math.max(-rate, Math.min(rate, off * 3.2));
  const spin = w.spin ?? 0;
  w.spin = spin + Math.max(-SPIN * dt, Math.min(SPIN * dt, go - spin));
  tr.yaw = wrapAngle(tr.yaw + (Math.abs(w.spin * dt) > Math.abs(off) && w.spin * off > 0 ? off : w.spin * dt));
}

/** Whether they have left off for a fight close by, or for a moment after one: they stand where they are and look that way. */
function wary(w: Walker, tr: { pos: V3; prev: V3; yaw: number; prevYaw: number }, foe: XZ | null, dt: number): boolean {
  if (foe) [w.foe, w.wary] = [{ x: foe.x, z: foe.z }, WARY.settle];
  else w.wary = Math.max(0, (w.wary ?? 0) - dt);
  if (!w.wary || !w.foe) {
    w.foe = null;
    return false;
  }
  [w.doing, w.pace] = [false, 0];
  tr.prev = { ...tr.pos };
  tr.prevYaw = tr.yaw;
  comeRound(w, tr, yawOf(w.foe.x - tr.pos.x, w.foe.z - tr.pos.z), WARY.turn, dt);
  return true;
}

/** One step of somebody who waits at a place: at their spot, and at what they are at, unless somebody has come whom they heed. */
function wait(g: Game, e: Entity, id: string, table: Map<Entity, Walker>, foes: readonly V3[], me: V3, dt: number): void {
  const tr = g.ecs.c.transform.get(e);
  const act = actFor(id, g);
  if (!tr || !act?.post) return;
  const spot = { x: act.post.x, z: act.post.z, yaw: act.post.yaw };
  const w = table.get(e) ?? table.set(e, { home: spot, spot, kind: act.kind, doing: true, breather: false, left: 0, goal: null, wait: 0, look: spot.yaw, pace: 0 }).get(e)!;
  w.by = nearestFoe(foes, tr.pos);
  if (wary(w, tr, act.calm ? null : w.by, dt)) return;
  const spoken = g.player.listening === e;
  const own = act.kind === 'own' ? OWN_ACTS[id]?.[stoodAt(g, id)?.n ?? 0] : undefined; // one with an act of their own may come round only to one who speaks with them, and at their own pace
  if (own?.comes) w.stays = spoken ? own.stays : Math.max(0, (w.stays ?? 0) - dt);
  const near = own ? !!own.comes && (spoken || !!w.stays) : !!act.heeds && (spoken || distXZ(tr.pos, me) < HOLD || looksAfter(g, e) !== null);
  tr.prev = { ...tr.pos };
  tr.prevYaw = tr.yaw;
  comeRound(w, tr, near ? yawOf(me.x - tr.pos.x, me.z - tr.pos.z) : spot.yaw, own?.comes || (spoken ? WARY.turn : TURN), dt);
  w.doing = !near && Math.abs(wrapAngle(spot.yaw - tr.yaw)) < 0.25;
}

/** One step: each person who is not being spoken with lives their hour. */
export function npcLife(g: Game, dt: number): void {
  if (!g.overworld) return;
  const c = g.ecs.c;
  const table = walkers.get(g) ?? walkers.set(g, new Map()).get(g)!;
  const hour = hourOf(phaseOf(g.frame / SIM.hz));
  const me = c.transform.get(g.player.id)!.pos;
  const foes = fighting(g);
  for (const [e, id] of standing(g)) if (g.care?.e !== e) wait(g, e, id, table, foes, me, dt);
  for (const [e, id] of c.npc) {
    if (waiting(id) || g.care?.e === e) continue; // (one in the investigator's care goes with him: care.ts)
    const def = npcDef(id);
    const tr = c.transform.get(e);
    if (!tr || !def || def.creature) continue;
    let w = table.get(e);
    if (!w) {
      const place = npcPlace(def);
      if (!place) continue;
      const doing = placeFor(id, place, g);
      const spot = doing?.spot ?? place;
      if (doing) { // they are found at it (not walked to it: the world is made around them)
        tr.pos = { x: spot.x, y: g.world.ground(spot.x, spot.z), z: spot.z };
        tr.prev = { ...tr.pos };
        tr.yaw = tr.prevYaw = spot.yaw;
      }
      table.set(e, (w = { home: place, spot, kind: doing?.kind ?? null, doing: false, breather: false, left: between(g, SPELL), goal: null, wait: doing ? 0 : between(g, [1, 6]), look: spot.yaw, pace: 0 }));
    }
    const act = actFor(id, g);
    const gaze = act?.post ? null : gazeOf(g, e, tr.yaw);
    if (gaze !== null) { // the thing in the night sky comes up: they leave off, and look to the southeast (claimStill.ts, 2027-01-02)
      [w.doing, w.pace] = [false, 0];
      tr.prev = { ...tr.pos };
      tr.prevYaw = tr.yaw;
      tr.yaw = gaze;
      continue;
    }
    const after = looksAfter(g, e);
    if (after !== null) { // he has stood by them, and walks off: they look after him, and only then go on with what they were at (companySigns.ts, 2027-01-02)
      [w.doing, w.pace] = [false, 0];
      tr.prev = { ...tr.pos };
      tr.prevYaw = tr.yaw;
      tr.yaw = turnToward(tr.yaw, after, TURN * dt);
      continue;
    }
    if (wary(w, tr, act?.calm ? null : nearestFoe(foes, tr.pos), dt)) continue; // (nobody at a sign is `calm`, but one who is away from theirs: data/sitsAway.ts)
    const posted = !!act?.post; // one with a place of their own keeps to it all night, and never strolls off
    const busy = (hour !== 'waning' || posted) && w.kind !== null; // the last hour is dozing on their feet, whatever they do
    const at = busy && !w.breather && distXZ(tr.pos, w.spot) <= ARRIVE + 0.1;
    const near = (!at || !!act?.heeds) && (g.player.listening === e || distXZ(tr.pos, me) < HOLD); // one at their act stays at it: no turning to the one beside them, nor to the one talking with them
    w.doing = false;
    if (near || w.wait > 0) w.pace = 0;
    if (near) { // they stand, and turn to the one beside them (npcs.ts does it faster for one being talked with)
      tr.prev = { ...tr.pos };
      tr.prevYaw = tr.yaw;
      if (g.player.listening !== e) tr.yaw = turnToward(tr.yaw, yawOf(me.x - tr.pos.x, me.z - tr.pos.z), TURN * dt);
      continue;
    }
    const reach = busy ? BREATHER : ROUND[hour].reach;
    tr.prev = { ...tr.pos };
    tr.prevYaw = tr.yaw;
    if (busy && !w.breather) { // at their place, at it
      if (distXZ(tr.pos, w.spot) > ARRIVE + 0.1) w.goal = w.spot; // (back to it, from a breather or a talk)
      else {
        w.goal = null;
        w.pace = 0;
        if (posted) settle(g, tr, w.spot, dt); // (2026-12-11: one with a post or a chair stopped short of it, within ARRIVE, and leant on the air)
        tr.yaw = turnToward(tr.yaw, w.spot.yaw, TURN * dt);
        w.doing = Math.abs(wrapAngle(w.spot.yaw - tr.yaw)) < 0.25;
        if (w.doing && !posted && !(g.player.listening === e) && (w.left -= dt) <= 0) [w.breather, w.left, w.wait] = [true, between(g, SPELL), 0];
        continue;
      }
    }
    if (w.wait > 0) {
      w.wait -= dt;
      w.pace = 0;
      const face = hour === 'waning' && distXZ(tr.pos, w.home) < 1 ? w.home.yaw : w.look;
      tr.yaw = turnToward(tr.yaw, face, TURN * dt);
      if (w.wait <= 0 && w.breather && !w.goal && g.rng() < 0.5) w.breather = false; // sometimes that is all the breather was
      continue;
    }
    if (!w.goal || (reach === 0 && distXZ(w.goal, w.home) > 0.01)) w.goal = reach > 0 ? (busy && !w.breather ? w.spot : stroll(g, tr.pos, busy ? w.spot : w.home, reach)) : { x: w.home.x, z: w.home.z };
    const d = distXZ(tr.pos, w.goal);
    if (d <= ARRIVE) {
      const back = busy && w.goal === w.spot;
      if (back) w.breather = false; // home again: at it
      w.goal = null;
      w.pace = 0;
      w.wait = back ? 0 : (g.rng() < 0.35 ? between(g, [0.2, 1.2]) : between(g, busy ? [2, 5] : ROUND[hour].pause)) + 0.01; // sometimes only a breath, and on
      w.look = tr.yaw + (g.rng() - 0.5) * 2.4; // at a stop, they look about
      if (busy && w.breather && !back && g.rng() < 0.5) w.goal = w.spot; // (the way back)
      continue;
    }
    const want = yawOf(w.goal.x - tr.pos.x, w.goal.z - tr.pos.z);
    const off = Math.abs(wrapAngle(want - tr.yaw));
    tr.yaw = turnToward(tr.yaw, want, (off > 1 ? TURN : STROLL_TURN) * dt);
    if (off > 1) { // turned away from where they mean to go: they turn where they stand first
      w.pace = 0;
      continue;
    }
    w.pace = Math.min(SPEED * (1 - 0.5 * Math.min(1, off)), w.pace + ACCEL * dt, 0.3 + d * 1.5); // up to a walk, slower through a bend, and down toward the stop
    const step = Math.min(d, w.pace * dt);
    const next = { x: tr.pos.x + Math.sin(tr.yaw) * step, z: tr.pos.z + Math.cos(tr.yaw) * step }; // along the way they face, so the path curves
    const [centre, far] = busy ? [w.spot, BREATHER + 1] : [w.home, reach + 1];
    if (!clearStep(g, tr.pos, next) || distXZ(next, centre) > Math.max(far, distXZ(tr.pos, centre))) { // never farther from their place than their hour allows (or than they are, going back)
      w.goal = null; // something is in the way: somewhere else
      w.wait = 1;
      continue;
    }
    tr.pos = { x: next.x, y: g.world.ground(next.x, next.z), z: next.z };
  }
}
