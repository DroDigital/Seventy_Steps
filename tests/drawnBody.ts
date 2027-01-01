/**
 * A great adversary's body as the player sees it while the game runs, for tests and measures of what is drawn against what the simulation knows
 * (render/models/modelViews.ts `draw`): its clips, its gait on the ground it covers, the life laid over them, what hangs from it. Asked once after
 * each step of the game.
 */

import type { Entity } from '../src/core/ecs';
import { bodyOf } from '../src/data/bodies';
import { farBones } from '../src/data/hurt/shape';
import { assetAt } from '../src/data/modelAssets';
import { castOf } from '../src/data/motion/casts';
import type { Variant } from '../src/data/registry';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { inPlace, livingChains, livingPlayer, movedOf, quarryOf } from '../src/render/models/modelLiving';
import { beyondOf, pastSill } from '../src/render/models/modelBeyond';
import { morphNames } from '../src/render/models/modelMorphs';
import type { ModelPlayer, MoveKind } from '../src/render/models/modelPlayer';
import { boneMatrices, createScratch, pointOn, type ChainState, type Pose, type PoseScratch } from '../src/render/models/modelPose';
import { moveDef } from '../src/systems/actions';
import { aloftLift } from '../src/systems/aloft';
import { hoverOf, type Game } from '../src/systems/components';
import { resolveCreature } from '../src/systems/creatures';
import { actBegins } from '../src/systems/fightPhase';
import { heldAt, shownFrame } from '../src/systems/heldBlows';
import { stooped } from '../src/systems/hurt';
import { strideOf } from '../src/systems/solidPose';
import { seaTimeOf } from '../src/systems/waterFall';
import { loadedOf } from './lifeRig';

const REACTIONS = new Set(['stagger', 'guardBreak', 'parried', 'burst']);
const TICK = 1 / 60;

interface Caps { all: readonly (readonly number[])[]; part: readonly number[]; far: readonly number[]; hides: readonly { morph: number; caps: readonly number[]; into: number }[] }
const known = new WeakMap<CreatureModel, Caps>();

/** A model's capsules as the bake of its hurt shape reads them (tools/creatures/hurt_bake.mjs): the bone that poses each one's far end, and what a morph puts away. */
function capsOf(model: CreatureModel): Caps {
  let k = known.get(model);
  if (k) return k;
  const all = model.parts.flatMap((p) => p.capsules);
  const part = model.parts.flatMap((p, i) => p.capsules.map(() => i));
  const names = part.map((i) => model.parts[i].name);
  const hides = Object.entries((model.meta.hides ?? {}) as Record<string, { parts: string[]; into: string }>).map(([morph, { parts, into }]) => ({
    morph: morphNames(model).indexOf(morph), caps: names.flatMap((name, i) => (parts.includes(name) ? [i] : [])), into: names.indexOf(into),
  }));
  known.set(model, (k = { all, part, far: farBones(model.bones, all, model.height), hides }));
  return k;
}

const [A, B] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/** Every part's capsules as the bones have them, in the order and by the rules of its hurt shape: seven floats each. What is put away in the pose, or stands past an opening's sill, is a ball in the middle of what holds it. */
export function capsulesDrawn(model: CreatureModel, pose: Pose, mats: Float32Array, scale: number): Float32Array {
  const { all, part, far, hides } = capsOf(model);
  const out = new Float32Array(all.length * 7);
  all.forEach((c, i) => {
    pointOn(mats, 0, c[0], [c[1], c[2], c[3]], A);
    pointOn(mats, 0, far[i], [c[4], c[5], c[6]], B);
    out.set([A.x, A.y, A.z, B.x, B.y, B.z, c[7] * scale], i * 7);
  });
  const away = (i: number, into: number): void => {
    for (let k = 0; k < 6; k++) out[i * 7 + k] = (out[into * 7 + (k % 3)] + out[into * 7 + 3 + (k % 3)]) / 2;
  };
  for (const { morph, caps, into } of hides) if (pose.morph[morph] >= 0.5) for (const i of caps) away(i, into);
  const opening = beyondOf(model);
  if (opening) {
    pointOn(mats, 0, opening.frame, [0, 0, 0], A);
    pointOn(mats, 0, opening.frame, [0, 0, 1], B);
    const long = ((B.x - A.x) ** 2 + (B.y - A.y) ** 2 + (B.z - A.z) ** 2) || 1;
    const deep = (o: number): number => ((out[o] - A.x) * (B.x - A.x) + (out[o + 1] - A.y) * (B.y - A.y) + (out[o + 2] - A.z) * (B.z - A.z)) / long;
    const into = part.indexOf(opening.into);
    all.forEach((_, i) => {
      if (pastSill(opening, opening.parts[part[i]], deep(i * 7)) && pastSill(opening, opening.parts[part[i]], deep(i * 7 + 3))) away(i, into);
    });
  }
  return out;
}

export interface Drawn {
  /** Its parts' capsules as they are drawn after this step, seven floats each, in the shape's own order; undefined for a body with no model. */
  step(): Float32Array | undefined;
}

/** The body of `e`, roster creature `id`, watched from now on. */
export function drawnBody(g: Game, e: Entity, id: string, variant?: Variant): Drawn {
  const def = resolveCreature(id, variant)!;
  const c = g.ecs.c;
  const height = bodyOf(def).height;
  const seed = (e * 0.6180339887) % 1;
  let time = seaTimeOf(g);
  let on: { model: CreatureModel; player: ModelPlayer; chains: ChainState; scratch: PoseScratch; mats: Float32Array } | undefined;
  let was: { x: number; z: number; yaw: number } | undefined;
  g.events.on('BossPhase', ({ entity }) => {
    const f = c.fight.get(entity);
    if (entity === e && f) on?.player.act('phase', time + (actBegins(f) - f.frames) / 60, f.phase);
  });
  return {
    step() {
      const tr = c.transform.get(e);
      const fight = c.fight.get(e);
      const asset = assetAt(def, fight?.phase);
      if (!tr || !asset) return undefined;
      time = seaTimeOf(g);
      if (on?.model.id !== asset) {
        const model = loadedOf(asset);
        const n = model.bones.length;
        on = { model, player: livingPlayer(model, height, seed), chains: livingChains(model, seed), scratch: createScratch(n), mats: new Float32Array(n * 12) };
      }
      const { model, player, chains, scratch, mats } = on;
      const at = { x: tr.pos.x, y: tr.pos.y + hoverOf(c.brain.get(e)) + aloftLift(c.actor.get(e)), z: tr.pos.z, yaw: tr.yaw };
      const from = was ?? at;
      const a = c.actor.get(e);
      const move = a ? moveDef(a) : undefined;
      const kind: MoveKind = !a || a.move === null || !move ? 'carried' : a.move === 'death' ? 'death' : a.move === 'evade' ? 'evade' : REACTIONS.has(a.move) ? 'reaction' : 'attack';
      const stepped = Math.hypot(at.x - from.x, at.z - from.z);
      const pose = player.update({
        time, dt: TICK, kind, move: a?.move ?? null,
        frame: a && move ? Math.min(move.frames, shownFrame(a, 0)) : 0, frames: move?.frames ?? 1, window: move?.hit?.window, cast: move && kind === 'attack' ? castOf(move) : null, held: a && move ? heldAt(a, 0) : undefined,
        stride: strideOf(g, e), travelled: stepped < 4 ? stepped : 0, moved: movedOf(from, at, model, height), quarry: quarryOf(g, e, at, model, height),
        turned: Math.atan2(Math.sin(at.yaw - from.yaw), Math.cos(at.yaw - from.yaw)), seed, voice: 0, placed: inPlace(g, e, tr.yaw, 1),
        aloft: hoverOf(c.brain.get(e)) > 0, stoop: model.clips.has('stoop') && stooped(g, e), stage: fight?.phase ?? 0,
      });
      boneMatrices(model, pose, { ...at, scale: height / model.height }, scratch, mats, 0, chains, TICK, time);
      was = at;
      return capsulesDrawn(model, pose, mats, height / model.height);
    },
  };
}
