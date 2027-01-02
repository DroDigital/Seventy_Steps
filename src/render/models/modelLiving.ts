/**
 * A creature's player with its own life laid over its clips, where it has one (docs/BOSS_MOTION.md: the great adversaries do), and what
 * the game tells that life of it from picture to picture: which way it went by the way it faces, and where who it fights is. Lengths
 * are the model's own (`size` is how tall the body stands, a variant taller than its base). No Three.js.
 */

import type { Entity } from '../../core/ecs';
import { bodyOf } from '../../data/bodies';
import { BORROWER, struckAs } from '../../data/borrowedBlows';
import { motionOf } from '../../data/motion/bossMotion';
import { castOf } from '../../data/motion/casts';
import { THROW } from '../../data/motion/woundTuning';
import type { EntityDef } from '../../data/schema';
import { moveDef } from '../../systems/actions';
import { hoverOf, type Game } from '../../systems/components';
import { heldAt, shownFrame } from '../../systems/heldBlows';
import { stooped } from '../../systems/hurt';
import type { Wound } from './life/hurt';
import { createLife } from './life/modelLife';
import type { InPlace } from './life/place';
import type { Blow } from './modelBlows';
import type { CreatureModel } from './modelFormat';
import type { PartHit } from './modelParts';
import { createModelPlayer, type ModelPlayer, type MoveKind, type PlayInput } from './modelPlayer';
import { createChains, type ChainState, type Placement } from './modelPose';
import { MODELS } from './modelSwitch';

const EYES = 1.45; // metres over its feet: what it looks at on who it fights
export const LEAPT = 4; // metres in one picture: it was put somewhere else, and took no step
const REACTIONS = new Set(['stagger', 'guardBreak', 'parried', 'burst']); // (`burst`: Cthulhu, run down by the Alert: systems/signatures/cthulhu.ts)

interface Placed { x: number; z: number; yaw: number }

/** A creature as it stands at some moment: `alpha` of the way from the simulation's last tick to this; `facing`, of one held at its post, the way the simulation has it face. */
export interface Standing extends Placed { id: Entity; def: EntityDef; y: number; alpha: number; facing?: number; voice?: number }

/** The player of a body `size` metres tall. `seed`: 0 to 1, its own place in its breath and its small stirrings. */
export function livingPlayer(model: CreatureModel, size: number, seed: number): ModelPlayer {
  const motion = MODELS.life ? motionOf(model.id) : undefined;
  return createModelPlayer(model, motion && createLife(model, motion, size, seed));
}

/** And what hangs loose from it, or lies on the ground. */
export const livingChains = (model: CreatureModel, seed: number): ChainState => createChains(model, seed, MODELS.life ? motionOf(model.id)?.lies : undefined, MODELS.life ? motionOf(model.id)?.trails : undefined);

/** How a body went from where it was last drawn, `from`, to where it is drawn now. */
export function movedOf(from: Placed, to: Placed, model: CreatureModel, size: number): PlayInput['moved'] {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  if (Math.hypot(dx, dz) >= LEAPT) return null;
  const [sin, cos] = [Math.sin(to.yaw), Math.cos(to.yaw)];
  const scale = size / model.height;
  return { left: (dx * cos - dz * sin) / scale, ahead: (dx * sin + dz * cos) / scale };
}

/** Where who `id` fights is, from its feet at `at`, by the way it faces; null while it fights nobody. */
export function quarryOf(g: Game, id: Entity, at: Placed & { y: number }, model: CreatureModel, size: number): PlayInput['quarry'] {
  const target = g.ecs.c.brain.get(id)?.target;
  const pos = target === null || target === undefined ? undefined : g.ecs.c.transform.get(target)?.pos;
  if (!pos) return null;
  const [dx, dz] = [pos.x - at.x, pos.z - at.z];
  const [sin, cos] = [Math.sin(at.yaw), Math.cos(at.yaw)];
  const scale = size / model.height;
  return { left: (dx * cos - dz * sin) / scale, up: (pos.y + EYES - at.y) / scale, ahead: (dx * sin + dz * cos) / scale };
}

/** How `id`, if it cannot walk, stands in its place (systems/placed.ts), drawn facing `yaw`, `alpha` of the way from the last tick to this. */
export function inPlace(g: Game, id: Entity, yaw: number, alpha: number): InPlace | undefined {
  const place = g.ecs.c.body.get(id)?.placed;
  return place && { place, faced: yaw, back: (1 - alpha) / 60 };
}

/** What a body's player is told of it as it stands at `d` now, `dt` seconds after it was last posed, at `from`. */
export function playInput(g: Game, d: Standing, from: Placed, model: CreatureModel, time: number, dt: number): PlayInput {
  const a = g.ecs.c.actor.get(d.id);
  const move = a ? moveDef(a) : undefined;
  const kind: MoveKind = !a || a.move === null || !move ? 'carried' : a.move === 'death' ? 'death' : a.move === 'evade' ? 'evade' : REACTIONS.has(a.move) ? 'reaction' : 'attack';
  const stepped = Math.hypot(d.x - from.x, d.z - from.z);
  const { height } = bodyOf(d.def);
  return {
    time, dt, kind, move: !__DEMO__ && kind === 'attack' && model.id === BORROWER && !model.clips.has(a!.move!) ? struckAs(move!) : a?.move ?? null, // (a blow of somebody else's is struck with its own hands: data/borrowedBlows.ts)
    frame: a && move ? Math.min(move.frames, shownFrame(a, d.alpha)) : 0, worries: !!a?.worry, frames: move?.frames ?? 1, window: move?.hit?.window, cast: move && kind === 'attack' ? castOf(move) : null, held: a && move ? heldAt(a, d.alpha) : undefined,
    travelled: stepped < LEAPT ? stepped : 0, // (further in a frame is a move to another place, not a step)
    moved: movedOf(from, d, model, height), quarry: quarryOf(g, d.id, d, model, height), // which way that was, and who it looks at (the life of a great adversary: docs/BOSS_MOTION.md)
    turned: Math.atan2(Math.sin(d.yaw - from.yaw), Math.cos(d.yaw - from.yaw)),
    seed: seedOf(d.id),
    voice: d.voice ?? 0, placed: inPlace(g, d.id, d.yaw, d.alpha),
    aloft: hoverOf(g.ecs.c.brain.get(d.id)) > 0, // it flies where it is: a model with a `fly` loop beats its wings (the Mi-Go on Yuggoth)
    stoop: model.clips.has('stoop') && stooped(g, d.id), // a colossus's head is down (systems/hurt.ts): its model comes down with it
    look: d.facing === undefined ? 0 : Math.atan2(Math.sin(d.facing - d.yaw), Math.cos(d.facing - d.yaw)),
    stage: g.ecs.c.fight.get(d.id)?.phase ?? 0, // its fight's phase: a model with clips for a later one plays them (data/modelStages.ts)
  };
}

/** A body's own place in its breath and its small stirrings, 0 to 1. */
export const seedOf = (id: Entity): number => (id * 0.6180339887) % 1;

type Point = readonly [x: number, y: number, z: number];

/**
 * A blow that met `model`, drawn at `place`, as its life has it: `hit`, the part of it that was nearest, `at` and `out`, in the world, the
 * place on that one's skin and the way it faces. An edge drives what it meets partly the way it goes and partly straight from who
 * strikes; a point and a shot go straight in. Under a blow that passed over the whole of it (the rat is no taller than a boot), it is
 * all of it that was struck.
 */
export function woundOf(model: CreatureModel, place: Placement, blow: Blow, hit: PartHit, at: Point, out: Point): Wound {
  const [sin, cos] = [Math.sin(place.yaw), Math.cos(place.yaw)];
  const its = (x: number, y: number, z: number): Point => [x * cos - z * sin, y, x * sin + z * cos];
  const swept = blow.kind === 'cut' || blow.kind === 'crush' ? THROW.across : 1;
  let [dx, dy, dz] = [blow.dx * swept - blow.ax * (1 - swept), blow.dy * swept, blow.dz * swept - blow.az * (1 - swept)];
  const n = Math.hypot(dx, dy, dz);
  [dx, dy, dz] = n > 1e-3 ? [dx / n, dy / n, dz / n] : [-blow.ax, 0, -blow.az];
  const all = hit.gap > model.height * place.scale; // (it went by above it)
  const spot = its(at[0] - place.x, at[1] - place.y, at[2] - place.z).map((v) => v / place.scale) as unknown as Point;
  return { part: all ? '' : model.parts[hit.part].name, bone: hit.bone, whole: all, at: spot, out: its(...out), way: its(dx, dy, dz), weight: blow.weight, heavy: blow.heavy, kill: blow.kill, kind: blow.kind };
}
