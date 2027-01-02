/**
 * Hands that are hardly to be seen before they close are warned of by the air (2027-01-02; data/grips.ts `unseen`): "Roll the moment the air moves near you".
 * From `AIR_IN.frames` before a polyp's arms shut, the dust lifts off the ground all round the place where they will, and is drawn in to it, turning as it
 * goes, tighter and thicker to the last. It is the ground's own dust (snow on snow, spray over water) and not the creature's light: what one sees is the air.
 */

import type { Entity } from '../core/ecs';
import { AIR_IN } from '../data/fxMatter';
import { GRIPS } from '../data/grips';
import type { MoveDef } from '../data/moves';
import type { Game } from '../systems/components';
import { groundTone, rand, surfaceAt } from './matterForms';
import type { Particles } from './particles';

const tau = Math.PI * 2;

/** Call it each drawn frame of a creature's move: it draws once a step of the game, and nothing for any other move. */
export function createAirDrawnIn(g: Game, fx: Particles): (id: Entity, move: string, def: MoveDef, frame: number) => void {
  const drawn = new Map<Entity, number>(); // the last frame that was drawn, by who seizes
  return (id, move, def, frame) => {
    if (!def.hit || !Object.hasOwn(GRIPS, move) || !GRIPS[move].unseen) return;
    const left = def.hit.window[0] - Math.floor(frame);
    if (left <= 0 || left > AIR_IN.frames || drawn.get(id) === left) return;
    drawn.set(id, left);
    const body = g.ecs.c.transform.get(id)!;
    const x = body.pos.x + Math.sin(body.yaw) * def.hit.reach;
    const z = body.pos.z + Math.cos(body.yaw) * def.hit.reach;
    const ground = surfaceAt(g, x, z).y;
    const { tone } = groundTone(g, x, ground, z);
    const t = 1 - left / AIR_IN.frames;
    const pieces = Math.round(AIR_IN.pieces[0] + (AIR_IN.pieces[1] - AIR_IN.pieces[0]) * t);
    for (let i = 0; i < pieces; i++) {
      const puff = i % 3 === 0;
      const turn = rand(0, tau);
      const out = (AIR_IN.from[0] + (AIR_IN.from[1] - AIR_IN.from[0]) * t) * rand(0.75, 1.15);
      const from = ground + (i % 2 ? rand(0.05, 0.3) : rand(0.3, AIR_IN.high));
      const life = rand(...AIR_IN.life);
      const [inward, round] = [-out / life, (out * AIR_IN.turns) / life];
      fx.spawn({
        x: x + Math.sin(turn) * out, y: from, z: z + Math.cos(turn) * out,
        vx: Math.sin(turn) * inward + Math.cos(turn) * round, vy: (ground + AIR_IN.to - from) / life, vz: Math.cos(turn) * inward - Math.sin(turn) * round,
        life, hold: 0.55, color: tone.foam, colorEnd: tone.foam,
        ...(puff
          ? { shape: 'wisp' as const, size: rand(...AIR_IN.puff), grow: 0.5, alpha: 0.5, rot: rand(0, tau), thick: Math.random() }
          : { shape: 'streak' as const, size: rand(...AIR_IN.speck), grow: 0.6, alpha: 0.95, stretch: AIR_IN.stretch }),
      });
    }
  };
}
