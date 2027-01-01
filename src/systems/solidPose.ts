/**
 * The parts of a great adversary as they stand in the investigator's way (solid.ts): the same capsules a blade meets (hurtParts.ts), in the pose it is
 * seen in. A blade finds each where its clip has it, and out of a blow where it mostly is; who walks into it meets it where it is drawn, so here it stands,
 * goes and strikes as the picture has it, with the life that is laid over its clips (data/solid/loops.ts, baked from the living body): its stride goes round by
 * the ground it has covered, and it goes ahead, back or to a side as it does. From one clip to another, into its stoop and out of it, its parts go over in
 * the time the picture takes, where a blade finds them in the new pose at once; and the act of a change of phase is laid over it.
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { wrapAngle } from '../core/geom';
import { staged } from '../data/modelStages';
import { OWN_SPECS } from '../data/bossMoves';
import { capsulesAt, type HurtClip, type HurtShape } from '../data/hurt/shape';
import { LOOP_DATA } from '../data/solid';
import { readLoops, type Loop, type Loops, type Way } from '../data/solid/loops';
import { isLimb, POSING, ROUNDS, SOLID, strikesWith } from '../data/solidTuning';
import { SIM } from '../data/tuning';
import { moveDef } from './actions';
import { aloftLift } from './aloft';
import { hoverOf, type Actor, type Body, type Fight, type Game } from './components';
import { actBegins } from './fightPhase';
import { hurtPose, hurtShape, shapeOf, stand } from './hurtParts';
import { standsAt, turnApart } from './placed';
import { roomOf } from './squeeze';
import { pressCaps } from './squeezeLimbs';
import { seaTimeOf } from './waterFall';

const TRUNK = 0;
/** A part it strikes with. */
export const LIMB = 1;
/** One that is thin enough to be rolled through, too. */
export const THIN = 2;

export interface SolidParts {
  caps: Float32Array; // in the world: seven floats each, two ends and a radius
  n: number;
  kind: Uint8Array; // of each: LIMB, THIN
  x: number; // where the body stands
  y: number;
  z: number;
  yaw: number;
  reach: number; // metres from there past which no part of it is
}

interface Kept extends SolidParts {
  asset: string | undefined;
  shape: HurtShape | null;
  loops: Loops | null;
  pose: Float32Array; // as `caps`, in the body's own frame and its model's metres, with what is left of a change laid on
  plays: string; // what it was last seen in: a clip's name, `stand` or `go`, and the phase whose that is
  off: Float32Array; // what each end was off its new place as that began...
  takes: number; // ...the seconds it goes over in...
  left: number; // ...and those it has yet
  going: boolean;
  way: number; // radians off its front that it goes, to its left
  cycle: number; // where in its stride it is
  round: number; // radians a second that it comes round to its left: what hangs from it takes it up so, and trails
  rests: number; // the frame it was last seen to go in
  x0: number; // where it stood as the step before this one began
  z0: number;
  yaw0: number;
  step: number; // the frame it was last taken on in
  move: string | null; // what it did as it was last posed
  frame: number;
  tall: number; // its height against its model's
}
const kept = new WeakMap<Body, Kept>();
const read = new Map<string, Loops | null>();

/** How a body stands and goes as it is drawn, by its model's file; null where it was never baked (tools/creatures/solid_bake.mjs). */
export function loopsOf(asset: string | undefined): Loops | null {
  if (!asset) return null;
  let l = read.get(asset);
  if (l === undefined) {
    const d = LOOP_DATA[asset];
    const s = hurtShape(asset);
    read.set(asset, (l = d && s ? readLoops(d, s) : null));
  }
  return l;
}

function create(body: Body): Kept {
  const s = shapeOf(body);
  const n = s ? s.radius.length : 1;
  const kind = new Uint8Array(n);
  const tall = s ? body.height / s.height : 1;
  if (s) for (let i = 0; i < n; i++) kind[i] = isLimb(s.parts[s.part[i]], s.radius[i] * tall) ? LIMB | (s.radius[i] * tall <= SOLID.thin ? THIN : 0) : TRUNK;
  return {
    caps: new Float32Array(n * 7), n, kind, x: 0, y: 0, z: 0, yaw: 0, reach: 0, asset: body.hurt, shape: s, loops: loopsOf(body.hurt), pose: new Float32Array(n * 7), plays: '', off: new Float32Array(n * 6),
    takes: 0, left: 0, going: false, way: 0, cycle: 0, round: 0, rests: -9, x0: 0, z0: 0, yaw0: 0, step: -9, move: null, frame: 0, tall,
  };
}

const blows = new Map<string, Uint8Array>();
/** Which of the parts of `body` strike in its blow `move`: 1 for each that does. */
export function strikersOf(body: Body, move: string): Uint8Array {
  const key = `${body.hurt} ${move}`;
  let on = blows.get(key);
  if (!on) {
    const s = shapeOf(body);
    const k = s ? body.height / s.height : 1;
    on = new Uint8Array(s ? s.radius.length : 1);
    if (s) for (let i = 0; i < on.length; i++) on[i] = strikesWith(s.parts[s.part[i]], OWN_SPECS[move]?.by, s.parts, s.radius[i] * k) ? 1 : 0;
    blows.set(key, on);
  }
  return on;
}

/** A body with no parts is one upright round, as broad as its circle or as is said of it, from its feet to its top. */
function round(k: Kept, body: Body, x: number, y: number, z: number): void {
  const r = ROUNDS[body.hurt ?? ''] ?? body.radius;
  const c = k.caps;
  c[0] = c[3] = x;
  c[2] = c[5] = z;
  c[1] = y;
  c[4] = y + Math.max(0, body.height - r);
  c[6] = r;
  k.reach = r;
}

let [spare, other] = [new Float32Array(0), new Float32Array(0)];

/** The way a loop is taken from, and how much of the next one beside it: of the ways a body goes, the two its own lies between. */
function between(loops: Loops, at: string, way: number): { near: Loop; far: Loop | undefined; share: number } | undefined {
  const of = (name: Way): Loop | undefined => loops.loops.get(name + at);
  const ahead = of('ahead');
  const side = of(way >= 0 ? 'left' : 'right');
  const back = of('back');
  if (!ahead) return undefined;
  const off = Math.abs(way) / (Math.PI / 2);
  if (!side) return { near: off > 1 && back ? back : ahead, far: undefined, share: 0 };
  if (off <= 1) return { near: ahead, far: side, share: off };
  return back ? { near: side, far: back, share: off - 1 } : { near: side, far: undefined, share: 0 };
}

/** The mark of the phase whose loops a body in `phase` stands and goes by: the last up to it that has its own. */
function stageOf(loops: Loops, phase: number): string {
  for (let p = phase; p > 0; p--) if (loops.loops.has(`stand@${p}`)) return `@${p}`;
  return '';
}

/** Takes a body on by a step: how it has gone since the last one, and how far round its stride that takes it. */
function goOn(k: Kept, now: number, tr: { prev: { x: number; z: number }; prevYaw: number }, phase: number): void {
  const [gx, gz] = [tr.prev.x - k.x0, tr.prev.z - k.z0];
  const turned = wrapAngle(tr.prevYaw - k.yaw0);
  const went = Math.hypot(gx, gz);
  const set = k.step < 0 || went > 3;
  [k.x0, k.z0, k.yaw0] = [tr.prev.x, tr.prev.z, tr.prevYaw];
  k.round += ((set ? 0 : turned * SIM.hz) - k.round) * POSING.rounds;
  const was = k.going;
  k.going = !set && went * SIM.hz > POSING.sets[was ? 1 : 0];
  if (!k.going || !k.loops) return;
  const [s, c] = [Math.sin(tr.prevYaw), Math.cos(tr.prevYaw)];
  const [left, ahead] = [gx * c - gz * s, gx * s + gz * c];
  const way = Math.atan2(left, ahead);
  k.way = was ? wrapAngle(k.way + wrapAngle(way - k.way) * POSING.veers) : way;
  const on = between(k.loops, stageOf(k.loops, phase), k.way);
  if (!on) return;
  const { near, far, share } = on;
  const per = far ? near.per * (1 - share) + far.per * share : near.per;
  if (now > k.rests + POSING.stays) k.cycle = near.first; // (one that stopped a moment only goes on with the foot it was about to lift)
  k.rests = now;
  if (!per || Math.abs(per) < 0.05) return;
  // the ground its feet have gone over: what it turned takes those out at its sides over more of it, or less
  const mids = k.loops.mids;
  let under = went / k.tall;
  if (mids.length) {
    under = 0;
    for (let i = 0; i < mids.length; i += 2) under += Math.hypot(left / k.tall + turned * mids[i + 1], ahead / k.tall - turned * mids[i]);
    under /= mids.length / 2;
  }
  k.cycle += under / per;
  k.cycle -= Math.floor(k.cycle);
}

/** Poses a body as it is now, in its own frame: what it plays, what is left of what it played before, and the act of its change of phase. */
function pose(g: Game, e: Entity, k: Kept, s: HurtShape, a: Actor | undefined, fight: Fight | undefined): void {
  const { clip, name, frame } = hurtPose(g, e, s);
  const def = a ? moveDef(a) : undefined;
  const carried = !a || a.move === null || a.move === 'evade' || !def || name === 'idle' || name === 'walk' || name === 'run' || name === '';
  const stoops = name === 'stoop';
  const loops = carried && !stoops && name !== 'fly' ? k.loops : null;
  const phase = fight?.phase ?? 0;
  const act = fight?.phasedAt !== undefined && phase > 0 ? staged((n) => s.clips.get(n), 'phase', phase) : undefined;
  const acted = act ? fight!.frames - actBegins(fight!) : 0;
  const acting = !!act && acted >= 0 && acted < act.frames && a?.move !== 'death';
  const swap = s.swaps?.[phase] ?? s.swap;
  const stage = acting && swap !== undefined && acted < swap ? phase - 1 : phase; // (till its act gives it its new shape it goes as in the phase before)
  let plays = name;
  const blow = k.loops && a?.move && a.move !== 'evade' && a.move !== 'death' && def ? staged((n) => k.loops!.loops.get(n), a.move, stage) : undefined;
  if (blow) { // (its stoop as it recovers is in it)
    plays = a!.move!;
    capsulesAt(k.loops!.shape, blow, a!.frame, spare);
  } else if (loops) {
    const at = stageOf(loops, stage);
    const on = k.going && a?.move !== 'evade' ? between(loops, at, k.way) : undefined;
    plays = (on ? 'go' : 'stand') + at;
    if (on) {
      capsulesAt(loops.shape, on.near, k.cycle * loops.beats, spare);
      if (on.far && on.share > 0.02) {
        capsulesAt(loops.shape, on.far, k.cycle * loops.beats, other);
        for (let i = 0; i < k.n * 7; i++) spare[i] += (other[i] - spare[i]) * on.share;
      }
    } else {
      const stand = loops.loops.get(`stand${at}`)!;
      const clock = (seaTimeOf(g) + ((e * 0.6180339887) % 1) * 2.5) * SIM.hz; // (as the picture has it: render/models/modelPlayer.ts, each of a kind at a place of its own in it)
      capsulesAt(loops.shape, stand, ((clock / stand.per) % 1) * loops.beats, spare);
    }
  } else capsulesAt(s, clip, frame, spare);
  if (k.loops && Math.abs(k.round) > 0.05 && !stoops) trail(k, k.loops, stageOf(k.loops, stage));
  if (acting) overlay(s, act!, acted, swap !== undefined && acted >= swap, acted / SIM.hz, k.n);

  if (k.plays !== plays || (blow && a!.frame < k.frame)) { // (or the same blow again)
    if (k.plays) {
      for (let i = 0; i < k.n; i++) for (let w = 0; w < 6; w++) k.off[i * 6 + w] = k.pose[i * 7 + w] - spare[i * 7 + w];
      const stoop = k.loops?.stoop[phase] ?? k.loops?.stoop[0];
      const strikes = !carried && def?.hit ? (Math.max(1, def.hit.window[0] - a!.frame) / SIM.hz) * POSING.before : Infinity;
      k.takes = stoops && !blow && stoop ? stoop[0] * POSING.bows : k.plays === 'stoop' && stoop ? stoop[1] * POSING.bows : Math.min(strikes, Math.min(POSING.over[1], Math.max(POSING.over[0], POSING.man * Math.sqrt((s.height * k.tall) / 1.8))));
      k.left = k.takes;
    }
    k.plays = plays;
  }
  if (k.left > 0) {
    const t = k.left / k.takes;
    const w = t * t * (3 - 2 * t);
    for (let i = 0; i < k.n; i++) for (let j = 0; j < 6; j++) spare[i * 7 + j] += k.off[i * 6 + j] * w;
  }
  k.pose.set(spare.subarray(0, k.n * 7));
  k.move = a?.move ?? null;
  k.frame = a?.frame ?? 0;
}

/** What a body that comes round leaves behind it, its tail, its hem, its loose ends, as far as it comes round so fast: laid over the pose in `spare`. */
function trail(k: Kept, loops: Loops, at: string): void {
  const by = loops.loops.get((k.round > 0 ? 'roundL' : 'roundR') + at);
  if (!by) return;
  capsulesAt(loops.shape, by, 0, other);
  const w = Math.min(POSING.most, Math.abs(k.round) / by.per);
  for (let i = 0; i < k.n; i++) for (let j = 0; j < 6; j++) spare[i * 7 + j] += other[i * 7 + j] * w;
}

/** Lays what an act does, from the pose it goes from (once it has given the body its new shape: to the one it goes to), over the pose in `spare`. */
function overlay(s: HurtShape, act: HurtClip, frame: number, swapped: boolean, age: number, n: number): void {
  const w = Math.min(1, age / POSING.act[0], (act.frames - frame) / SIM.hz / POSING.act[1]);
  capsulesAt(s, act, frame, other);
  for (let i = 0; i < n * 7; i++) spare[i] += other[i] * w;
  capsulesAt(s, act, swapped ? act.frames : 0, other);
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) spare[i * 7 + j] -= other[i * 7 + j] * w;
  for (let i = 0; i < n; i++) spare[i * 7 + 6] = s.radius[i];
}

/** Takes the parts of `e` on by a step; once a frame, when every body has moved (solid.ts). */
export function stepParts(g: Game, e: Entity): void {
  const body = g.ecs.c.body.get(e);
  const tr = g.ecs.c.transform.get(e);
  if (!body || !tr) return;
  let k = kept.get(body);
  if (!k || k.asset !== body.hurt) {
    const was = k;
    kept.set(body, (k = create(body)));
    if (was) Object.assign(k, { x0: was.x0, z0: was.z0, yaw0: was.yaw0, step: was.step, cycle: was.cycle }); // (its phase gave it another body: it goes on where it was)
  }
  if (!k.shape || k.step === g.frame) return;
  if (g.frame > k.step + 2) [k.step, k.plays, k.left] = [-9, '', 0]; // (out of sight, or long unasked: it has no pose to come out of)
  const fight = g.ecs.c.fight.get(e);
  goOn(k, g.frame, tr, fight?.phase ?? 0);
  k.step = g.frame;
  k.left = Math.max(0, k.left - 1 / SIM.hz);
  ready(k.n);
  pose(g, e, k, k.shape, g.ecs.c.actor.get(e), fight);
}

function ready(n: number): void {
  if (spare.length >= n * 7) return;
  spare = new Float32Array(n * 7);
  other = new Float32Array(n * 7);
}

/** Where in its stride a body that goes is, for the picture to go by too (render/models/modelPlayer.ts `stride`); undefined for one that stands, or is not followed here. */
export function strideOf(g: Game, e: Entity): number | undefined {
  const body = g.ecs.c.body.get(e);
  const k = body?.solid ? kept.get(body) : undefined;
  return k?.going && k.loops && g.frame <= k.step + 2 ? k.cycle : undefined;
}

/** How the parts of `e` stand now; the arrays are the body's own, read them before it is asked again. Null for a thing with no body. */
export function solidParts(g: Game, e: Entity): SolidParts | null {
  const body = g.ecs.c.body.get(e);
  const tr = g.ecs.c.transform.get(e);
  if (!body || !tr) return null;
  let k = kept.get(body);
  if (!k || k.asset !== body.hurt || g.frame > k.step + 2) {
    stepParts(g, e);
    k = kept.get(body)!;
  }
  const y = tr.pos.y + hoverOf(g.ecs.c.brain.get(e)) + aloftLift(g.ecs.c.actor.get(e));
  const s = k.shape;
  if (!s) {
    round(k, body, tr.pos.x, y, tr.pos.z);
    [k.x, k.y, k.z, k.yaw] = [tr.pos.x, y, tr.pos.z, tr.yaw];
    return k;
  }
  const a = g.ecs.c.actor.get(e);
  if (k.move !== (a?.move ?? null) || k.frame !== (a?.frame ?? 0)) {
    ready(k.n);
    pose(g, e, k, s, a, g.ecs.c.fight.get(e));
  }
  const at = standsAt(body, tr);
  k.caps.set(k.pose);
  const walls = roomOf(body);
  if (walls) pressCaps(s, body.squeeze!, k.caps, walls, !!k.move && k.move !== 'death' && k.move !== 'evade', k.tall);
  if (body.placed) turnApart(body, s, k.caps, at.yaw);
  stand(k.caps, k.n, at.x, y, at.z, at.yaw, k.tall);
  [k.x, k.y, k.z, k.yaw] = [at.x, y, at.z, at.yaw];
  k.reach = s.reach * k.tall + POSING.trails * k.tall;
  return k;
}
