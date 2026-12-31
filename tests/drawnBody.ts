/**
 * A great adversary's body as the player sees it while the game runs, for tests and measures of what is drawn against what the simulation knows
 * (render/models/modelViews.ts `draw`): its clips, its gait on the ground it covers, the life laid over them, what hangs from it. Asked once after
 * each step of the game.
 */

import type { Entity } from '../src/core/ecs';
import { bodyOf } from '../src/data/bodies';
import { assetAt } from '../src/data/modelAssets';
import { castOf } from '../src/data/motion/casts';
import type { Variant } from '../src/data/registry';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { inPlace, livingChains, livingPlayer, movedOf, quarryOf } from '../src/render/models/modelLiving';
import { capsulesNow } from '../src/render/models/modelParts';
import type { ModelPlayer, MoveKind } from '../src/render/models/modelPlayer';
import { boneMatrices, createScratch, type ChainState, type PoseScratch } from '../src/render/models/modelPose';
import { moveDef } from '../src/systems/actions';
import { hoverOf, type Game } from '../src/systems/components';
import { resolveCreature } from '../src/systems/creatures';
import { actBegins } from '../src/systems/fightPhase';
import { heldAt, shownFrame } from '../src/systems/heldBlows';
import { stooped } from '../src/systems/hurt';
import { loadedOf } from './lifeRig';

const REACTIONS = new Set(['stagger', 'guardBreak', 'parried', 'burst']);
const TICK = 1 / 60;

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
  let time = 1;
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
      time += TICK;
      if (on?.model.id !== asset) {
        const model = loadedOf(asset);
        const n = model.bones.length;
        on = { model, player: livingPlayer(model, height, seed), chains: livingChains(model, seed), scratch: createScratch(n), mats: new Float32Array(n * 12) };
      }
      const { model, player, chains, scratch, mats } = on;
      const at = { x: tr.pos.x, y: tr.pos.y + hoverOf(c.brain.get(e)), z: tr.pos.z, yaw: tr.yaw };
      const from = was ?? at;
      const a = c.actor.get(e);
      const move = a ? moveDef(a) : undefined;
      const kind: MoveKind = !a || a.move === null || !move ? 'carried' : a.move === 'death' ? 'death' : a.move === 'evade' ? 'evade' : REACTIONS.has(a.move) ? 'reaction' : 'attack';
      const stepped = Math.hypot(at.x - from.x, at.z - from.z);
      const pose = player.update({
        time, dt: TICK, kind, move: a?.move ?? null,
        frame: a && move ? Math.min(move.frames, shownFrame(a, 0)) : 0, frames: move?.frames ?? 1, window: move?.hit?.window, cast: move && kind === 'attack' ? castOf(move) : null, held: a && move ? heldAt(a, 0) : undefined,
        travelled: stepped < 4 ? stepped : 0, moved: movedOf(from, at, model, height), quarry: quarryOf(g, e, at, model, height),
        turned: Math.atan2(Math.sin(at.yaw - from.yaw), Math.cos(at.yaw - from.yaw)), seed, voice: 0, placed: inPlace(g, e, tr.yaw, 1),
        aloft: hoverOf(c.brain.get(e)) > 0, stoop: model.clips.has('stoop') && stooped(g, e), stage: fight?.phase ?? 0,
      });
      boneMatrices(model, pose, { ...at, scale: height / model.height }, scratch, mats, 0, chains, TICK, time);
      was = at;
      return capsulesNow(model, mats, height / model.height);
    },
  };
}
