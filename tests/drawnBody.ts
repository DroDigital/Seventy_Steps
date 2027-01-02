/**
 * A great adversary's body as the player sees it while the game runs, for tests and measures of what is drawn against what the simulation knows
 * (render/models/modelViews.ts `draw`): its clips, its gait on the ground it covers, the life laid over them, what hangs from it. Asked once after
 * each step of the game, it draws the pictures that fall in that step at the rate the screen has, and answers where the parts are in the last of them.
 */

import type { Entity } from '../src/core/ecs';
import { bodyOf } from '../src/data/bodies';
import type { Variant } from '../src/data/registry';
import { capsulesDrawn } from '../src/render/models/bodyCapsules';
import { createScratch, type PoseScratch } from '../src/render/models/modelPose';
import { aloftLift } from '../src/systems/aloft';
import { hoverOf, type Game } from '../src/systems/components';
import { resolveCreature } from '../src/systems/creatures';
import { seaTimeOf } from '../src/systems/waterFall';
import { picturesOf } from './asDrawn';

export interface Drawn {
  /** Its parts' capsules as they were last drawn, seven floats each, in the shape's own order; undefined for a body with no model. */
  step(): Float32Array | undefined;
}

/** The body of `e`, roster creature `id`, watched from now on, on a screen of `hz` pictures a second. */
export function drawnBody(g: Game, e: Entity, id: string, variant?: Variant, hz = 60): Drawn {
  const def = resolveCreature(id, variant)!;
  const c = g.ecs.c;
  const { height } = bodyOf(def);
  const pictures = picturesOf(g);
  let scratch: PoseScratch | undefined;
  let mats = new Float32Array(0);
  let caps: Float32Array | undefined;
  let owed = 0; // pictures yet to be drawn, of the time that has gone by
  const draw = (alpha: number): void => {
    const tr = c.transform.get(e)!;
    const post = c.body.get(e)!.post;
    const faces = tr.prevYaw + Math.atan2(Math.sin(tr.yaw - tr.prevYaw), Math.cos(tr.yaw - tr.prevYaw)) * alpha;
    const at = {
      id: e, def, x: tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, y: tr.prev.y + (tr.pos.y - tr.prev.y) * alpha + hoverOf(c.brain.get(e)) + aloftLift(c.actor.get(e)), z: tr.prev.z + (tr.pos.z - tr.prev.z) * alpha,
      yaw: post ?? faces, facing: post === undefined ? undefined : faces, alpha, voice: 0,
    };
    const body = pictures.shown(at, seaTimeOf(g) + alpha / 60, () => undefined); // (main.ts `render`)
    if (!body) return void (caps = undefined);
    const bones = body.model.bones.length;
    if (mats.length !== bones * 12) [scratch, mats] = [createScratch(bones), new Float32Array(bones * 12)];
    body.lay(at.x, at.y, at.z, scratch!, mats);
    caps = capsulesDrawn(body.model, body.pose, mats, height / body.model.height, [body.player.state, body.player.state.act]);
  };
  return {
    step() {
      if (!c.transform.has(e)) return undefined;
      owed += hz / 60;
      const n = Math.floor(owed + 1e-9);
      for (let i = 1; i <= n; i++) draw(Math.min(1, (i - (owed - hz / 60)) / (hz / 60)));
      owed -= n;
      return caps;
    },
  };
}
