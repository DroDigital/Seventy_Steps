/**
 * How a great adversary stands and goes, taken from the body as the picture plays it (data/solid/loops.ts says what for): its player with its life laid over
 * its clips (docs/BOSS_MOTION.md) stands a while, then goes each way it goes in its fight, at the speed it goes there, and where its parts' capsules
 * are is read off it. tools/creatures/solid_bake.mjs writes it down; tests/bossSolidPose.test.ts holds that what is written is still so.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { packValues } from '../src/data/hurt/pack';
import { LOOPS_BAKE, WAYS, type LoopData, type Way } from '../src/data/solid/loops';
import { staged } from '../src/data/modelStages';
import { assetAt } from '../src/data/modelAssets';
import { motionOf } from '../src/data/motion/bossMotion';
import { castOf } from '../src/data/motion/casts';
import type { MoveDef, MoveSet } from '../src/data/moves';
import { ENTITIES, type Variant } from '../src/data/registry';
import { gaitOf } from '../src/render/models/life/gait';
import { rigOf } from '../src/render/models/life/rig';
import { livingChains, livingPlayer } from '../src/render/models/modelLiving';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { stoopSeconds, type ModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { boneMatrices, createScratch, type Pose } from '../src/render/models/modelPose';
import { resolveCreature } from '../src/systems/creatures';
import { phaseAttacks } from '../src/systems/fightPhase';
import { hurtShape } from '../src/systems/hurtParts';
import { stepAt } from '../src/systems/travel';
import { bossGame } from './bossHelpers';
import { capsulesDrawn } from './drawnBody';
import { loadedOf } from './lifeRig';

const TICK = 1 / 60;
const BEATS = 24; // points of a loop: a stride of a second is read every 42 ms
const SEED = 0.3; // (which of its kind it is)
const TOL = 0.025; // metres a stored end may stand from where it was seen, for a body up to two metres; as much more as a taller one is taller
const LOOSER = 2; // in a blow, where all of it is quick, so many times that
const SAME = 0.05; // metres within which a later phase's capsule is as it was in the phase before, and is not written again
const EVERY = 2; // frames from one look at a blow to the next
const SETTLES = 75; // frames it stands first: what hangs from it has come to rest
const REACTS = new Set(['stagger', 'guardBreak', 'parried', 'burst']);
const Q = 0.01; // metres a step, for the same

/** A horror in one of its forms, and how it goes about its fight. */
export interface Goer { asset: string; height: number; speed: number; ways: Partial<Record<Way, number>>; phases: number; turns: number; moves: MoveSet; used: readonly (readonly string[])[] }

/** These moves, and all they run on into. */
function led(moves: MoveSet, from: readonly string[]): string[] {
  const all = new Set(from);
  for (const m of all) if (moves[m]?.then) all.add(moves[m].then!);
  return [...all];
}

/** Every body a fight is fought with that has parts to be met at, by its model's file: the ways it goes, and how fast each (systems/tactics.ts `fight`). */
export function goers(): Goer[] {
  const out = new Map<string, Goer>();
  for (const d of ENTITIES) {
    for (const form of [undefined, 'boss', 'eldritch'] as (Variant | undefined)[]) {
      const def = resolveCreature(d.id, form);
      if (!def?.bossScript || (form && !(form === 'boss' ? d.bossVariant : d.eldritchVariant))) continue;
      const phases = def.bossScript.phases.length;
      for (let k = 0; k < phases; k++) {
        const asset = assetAt(def, k);
        if (!asset || out.has(asset) || !hurtShape(asset)) continue;
        const { g, boss } = bossGame(d.id, form, 40);
        const br = g.ecs.c.brain.get(boss)!;
        const { range, strafe, mobile, turnRate } = br.def.params;
        const v = br.speed;
        const ways: Goer['ways'] = {};
        if (mobile && !g.ecs.c.body.get(boss)!.placed) {
          ways.ahead = v;
          if (range[0] > 0) ways.back = v * 0.6;
          if (strafe > 0 || range[0] > 0) ways.left = ways.right = v * Math.max(strafe, 0.5);
        }
        const moves = g.ecs.c.actor.get(boss)!.moves;
        const used = Array.from({ length: phases }, (_, p) => led(moves, phaseAttacks(def, p).map((a) => a.id)));
        out.set(asset, { asset, height: g.ecs.c.body.get(boss)!.height, speed: v, ways, phases, turns: g.ecs.c.body.get(boss)!.post === undefined ? Math.min(2, turnRate) : 0, moves, used });
      }
    }
  }
  return [...out.values()].sort((a, b) => a.asset.localeCompare(b.asset));
}

const idleOf = (model: CreatureModel, stage: number): number => staged((n) => model.clips.get(n), 'idle', stage)!.frames;
const median = (of: number[]): number => of.sort((a, b) => a - b)[of.length >> 1];
const HEADING: Record<Way, readonly [left: number, ahead: number]> = { ahead: [0, 1], left: [1, 0], back: [0, -1], right: [-1, 0] };

interface Seen { poses: Float32Array[]; per: number; first: number }

/** A body as the picture has it, and what reads its parts off it: its ends in its own frame, once it has gone `left` and `ahead` more. */
function body(asset: string, size: number): { player: ModelPlayer; at(time: number, left: number, ahead: number, pose: Pose, yaw?: number): Float32Array } {
  const model = loadedOf(asset);
  const chains = livingChains(model, SEED);
  const n = model.bones.length;
  const [scratch, mats] = [createScratch(n), new Float32Array(n * 12)];
  const ends = model.parts.reduce((s, p) => s + p.capsules.length, 0) * 6;
  let [x, z] = [0, 0];
  return {
    player: livingPlayer(model, size, SEED),
    at(time, left, ahead, pose, yaw = 0) {
      x += left;
      z += ahead;
      boneMatrices(model, pose, { x, y: 0, z, yaw, scale: 1 }, scratch, mats, 0, chains, TICK, time);
      const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
      const caps = capsulesDrawn(model, pose, mats, 1);
      const own = new Float32Array(ends);
      for (let i = 0; i < ends / 6; i++) {
        for (const k of [0, 3]) {
          const [dx, dz] = [caps[i * 7 + k] - x, caps[i * 7 + k + 2] - z];
          own[i * 6 + k] = dx * cos - dz * sin;
          own[i * 6 + k + 1] = caps[i * 7 + k + 1];
          own[i * 6 + k + 2] = dx * sin + dz * cos;
        }
      }
      return own;
    },
  };
}

/** How far each end of it is from where it is as it stands, as it comes round where it stands at `rate` radians a second to its left: its tail, its hem, its loose ends left behind. */
function spun(asset: string, size: number, stage: number, rate: number): Float32Array {
  const model = loadedOf(asset);
  const { player, at } = body(asset, size);
  const quarry = { left: 0, up: 1.45 * (model.height / size), ahead: model.radius + 3 };
  let [time, yaw] = [1, 0];
  const mean = (frames: number, turned: number): Float32Array => {
    const sum = new Float32Array(model.parts.reduce((s, p) => s + p.capsules.length, 0) * 6);
    for (let f = 0; f < frames + 90; f++) {
      time += TICK;
      yaw += turned;
      const row = at(time, 0, 0, player.update({ time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, moved: { left: 0, ahead: 0 }, quarry, turned, seed: SEED, voice: 0, stage }), yaw);
      if (f >= 90) for (let i = 0; i < row.length; i++) sum[i] += row[i] / frames; // (once it has come into it)
    }
    return sum;
  };
  const long = idleOf(model, stage);
  const stands = mean(long, 0);
  return mean(long, rate * TICK).map((v, i) => v - stands[i]);
}

/** The body in its fight's phase `stage`, going `way` at `speed` (its own size), or standing: its ends in its own frame, by beat; metres to a turn of its loop, and where in it it set off. */
function watched(asset: string, size: number, stage: number, way: Way | null, speed: number): Seen {
  const model = loadedOf(asset);
  const { player, at } = body(asset, size);
  const ends = model.parts.reduce((s, p) => s + p.capsules.length, 0) * 6;
  const quarry = { left: 0, up: 1.45 * (model.height / size), ahead: model.radius + 3 };
  let time = 1;
  const tick = (left: number, ahead: number): Float32Array => {
    time += TICK;
    return at(time, left, ahead, player.update({ time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: Math.hypot(left, ahead) * (size / model.height), moved: { left, ahead }, quarry, turned: 0, seed: SEED, voice: 0, stage }));
  };
  const mean = (r: Float32Array[]): Float32Array => Float32Array.from({ length: ends }, (_, k) => r.reduce((s, row) => s + row[k], 0) / r.length);
  const middle = (rows: Float32Array[]): Float32Array => Float32Array.from({ length: ends }, (_, k) => median(rows.map((r) => r[k])));
  for (let f = 0; f < SETTLES; f++) tick(0, 0);
  const rows: Float32Array[][] = Array.from({ length: BEATS }, () => []);
  const all: Float32Array[] = [];
  const read = (per: number, from: number): Seen => {
    const poses: Float32Array[] = [];
    for (let b = 0; b < BEATS; b++) poses.push(rows[b].length ? mean(rows[b]) : poses[b - 1] ?? middle(all)); // (a beat it never was seen at, so quick is it: as the one before)
    return { poses, per, first: from };
  };
  const keep = (row: Float32Array, at: number): void => {
    rows[((Math.round(at * BEATS) % BEATS) + BEATS) % BEATS].push(row);
    all.push(row);
  };
  if (!way) { // its standing loop goes round by the clock (modelPlayer.ts): four turns of it, for what its life lays over it goes by others
    const long = idleOf(model, stage);
    for (let f = 0; f < long * 4; f++) {
      const row = tick(0, 0);
      keep(row, ((time + SEED * 2.5) * 60) / long);
    }
    return read(long, 0);
  }
  const step = (speed * (model.height / size)) / 60;
  const [left, ahead] = [HEADING[way][0] * step, HEADING[way][1] * step];
  tick(left, ahead);
  const first = player.state.frame;
  for (let f = 0; f < 150; f++) tick(left, ahead); // (its hem and its tail have come round behind it)
  const from = player.state.frame;
  let f = 0;
  while (f < 2400 && (f < 300 || Math.abs(player.state.frame - from) < 5)) {
    const row = tick(left, ahead);
    keep(row, player.state.frame);
    f++;
  }
  const turns = player.state.frame - from;
  if (Math.abs(turns) < 1) return { poses: [middle(all)], per: 0, first: 0 }; // (nothing of it goes round: a thing that slides)
  const per = (step * f) / turns; // (less than nothing: its stride goes round the other way, as it backs)
  return read(per, (((first - step / per) % 1) + 1) % 1);
}

/** The body in its fight's phase `stage` through its move `name`, from standing and alone: its ends in its own frame, every `EVERY` frames. */
export function struck(asset: string, size: number, stage: number, name: string, move: MoveDef, from = 1): Float32Array[] {
  const model = loadedOf(asset);
  const { player, at } = body(asset, size);
  const k = model.height / size;
  const quarry = { left: 0, up: 1.45 * k, ahead: model.radius + 1.5 };
  const reacts = REACTS.has(name);
  let time = from;
  const tick = (input: Partial<PlayInput>, ahead: number): Float32Array => {
    time += TICK;
    quarry.ahead = Math.max(model.radius * 0.5, quarry.ahead - ahead);
    return at(time, 0, ahead, player.update({ time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: Math.abs(ahead) / k, moved: { left: 0, ahead }, quarry, turned: 0, seed: SEED, voice: 0, stage, ...input }));
  };
  for (let f = 0; f < SETTLES; f++) tick({}, 0);
  const rows: Float32Array[] = [];
  for (let f = 0; f <= move.frames; f++) {
    const went = move.motion ? stepAt(move.motion, f) * (move.motion.dir === 'back' ? -1 : 1) * k : 0;
    const row = tick({
      kind: reacts ? 'reaction' : 'attack', move: name, frame: f, frames: move.frames, window: move.hit?.window, cast: reacts ? null : castOf(move),
      stoop: model.clips.has('stoop') && (name === 'stagger' || name === 'parried' || (move.open !== undefined && f >= move.open)),
    }, went);
    if (f % EVERY === 0) rows.push(row);
  }
  return rows;
}

/** Metres the further of capsule `c`'s two ends stands from where it does in another pose. */
const apart = (a: Float32Array, b: Float32Array, c: number): number => Math.max(...[0, 3].map((k) => Math.hypot(a[c * 6 + k] - b[c * 6 + k], a[c * 6 + k + 1] - b[c * 6 + k + 1], a[c * 6 + k + 2] - b[c * 6 + k + 2])));

/** The keys a capsule needs: only where a straight line between two of them would leave what was seen. `ring`: the last goes over into the first; `unit`, how far apart they lie in the clip's own time. */
function keysOf(poses: readonly Float32Array[], c: number, q: number, tol: number, ring: boolean, unit: number): number[] {
  const n = ring && poses.length > 1 ? poses.length : poses.length - 1;
  const o = c * 6;
  const round = (b: number): number[] => Array.from(poses[b % poses.length].subarray(o, o + 6), (v) => Math.round(v / q));
  const times = [0];
  const values = [round(0)];
  const off = [0, 0, 0, 0, 0, 0];
  const holds = (i: number, t: number, a: readonly number[], b: readonly number[]): boolean => {
    for (let m = i + 1; m < t; m++) {
      const u = (m - i) / (t - i);
      const x = poses[m % poses.length];
      for (let k = 0; k < 6; k++) off[k] = (a[k] + (b[k] - a[k]) * u) * q - x[o + k];
      if (off[0] ** 2 + off[1] ** 2 + off[2] ** 2 > tol * tol || off[3] ** 2 + off[4] ** 2 + off[5] ** 2 > tol * tol) return false;
    }
    return true;
  };
  for (let i = 0; i < n;) {
    let j = i + 1;
    for (let t = i + 2; t <= n && holds(i, t, values[values.length - 1], round(t)); t++) j = t;
    times.push(j * unit);
    values.push(round(j));
    i = j;
  }
  return [times.length, ...times, ...values.flat()];
}

/** What a body's loops are made from besides its model, in short: it has changed when its life, one of its blows or its pace has. */
export function madeFrom({ asset, height, ways, phases, turns, moves, used }: Goer): string {
  const blows = Object.entries(moves).map(([name, { frames, hit, motion, open, then }]) => [name, frames, hit?.window, motion, open, then]);
  return createHash('sha256').update(new TextEncoder().encode(JSON.stringify([motionOf(asset), height, ways, phases, turns, blows, used]))).digest('hex').slice(0, 16);
}

/** The model's own mark. */
export const modelHash = (asset: string): string => createHash('sha256').update(readFileSync(`public/creatures/models/${asset}.s7m`)).digest('hex').slice(0, 16);

export function bakeLoops(goer: Goer): LoopData {
  const { asset, height, ways, phases, turns, moves, used } = goer;
  const model = loadedOf(asset);
  const much = Math.max(1, model.height / 2);
  const [q, tol] = [Q * much, TOL * much];
  const motion = motionOf(asset);
  const out: number[] = [];
  const clips: Record<string, readonly [number, number]> = {};
  const goes: Record<string, readonly [number, number, number]> = {};
  const stoop: Record<string, readonly [number, number]> = {};
  const count = model.parts.reduce((s, p) => s + p.capsules.length, 0);
  const last = new Map<string, Float32Array[][]>(); // of each clip, capsule by capsule, the poses it stands by: the phase's own, or those of one before it
  const write = (name: string, poses: Float32Array[], loose: number, ring: boolean, unit: number): void => {
    const was = last.get(name);
    const now: Float32Array[][] = [];
    for (let c = 0; c < count; c++) {
      const as = was?.[c].length === poses.length && was[c].every((p, f) => apart(p, poses[f], c) <= SAME * much) ? was[c] : undefined;
      if (as) out.push(0);
      else out.push(...keysOf(poses, c, q, tol * loose, ring, unit));
      now.push(as ?? poses);
    }
    last.set(name, now);
  };
  for (let stage = 0; stage < phases; stage++) {
    const own = (name: string): boolean => model.clips.has(stage ? `${name}@${stage}` : name);
    const fresh = !stage || !!motion?.later?.some((l) => l.from === stage) || own('idle') || own('walk') || own('run');
    const tag = stage ? `@${stage}` : '';
    for (const [name, def] of Object.entries(moves)) { // (as it strikes, and as it reels: from standing. A stage's own where it stands otherwise, or strikes that blow otherwise)
      const clip = [name, model.borrows[name], REACTS.has(name) ? 'stagger' : undefined].find((n) => n && staged((x) => model.clips.get(x), n, stage));
      if (!clip || name === 'death' || name === 'evade' || def.frames < 2) continue;
      if (stage && !REACTS.has(name) && !used.slice(stage).some((u) => u.includes(name))) continue;
      if (!fresh && !own(clip)) continue;
      const poses = struck(asset, height, stage, name, def);
      clips[name + tag] = [(poses.length - 1) * EVERY, out.length];
      write(name, poses, LOOSER, false, EVERY);
    }
    if (!fresh) continue; // (it stands and goes as in the phase before)
    const put = (name: string, seen: Seen, speed: number): void => {
      clips[name + tag] = [seen.poses.length === 1 ? 0 : seen.poses.length, out.length];
      if (seen.per) goes[name + tag] = [Math.round(seen.per * 1000) / 1000, Math.round(seen.first * 1000) / 1000, Math.round(speed * (model.height / height) * 1000) / 1000];
      write(name, seen.poses, 1, true, 1);
    };
    put('stand', watched(asset, height, stage, null, 0), 0);
    for (const way of WAYS) if (ways[way]) put(way, watched(asset, height, stage, way, ways[way]!), ways[way]!);
    if (turns) for (const way of [1, -1]) put(way > 0 ? 'roundL' : 'roundR', { poses: [spun(asset, height, stage, turns * way)], per: turns, first: 0 }, 0);
    const down = staged((n) => model.clips.get(n), 'stoop', stage);
    if (down) stoop[stage] = stoopSeconds(down).map((s) => Math.round(s * 100) / 100) as [number, number];
  }
  const walk = model.clips.get('walk');
  const mids = motion && walk ? gaitOf(model, rigOf(model, motion), walk, true).feet.flatMap(({ mid }) => mid.map((v) => Math.round(v * 100) / 100)) : [];
  return { id: asset, v: LOOPS_BAKE, hash: modelHash(asset), from: madeFrom(goer), q, beats: BEATS, mids, stoop, goes, clips, size: out.length, data: packValues(out) };
}
