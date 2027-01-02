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
    const wide = Math.min(AIR_IN.widest, Math.max(1, def.hit.radius / AIR_IN.of));
    const pieces = Math.round((AIR_IN.pieces[0] + (AIR_IN.pieces[1] - AIR_IN.pieces[0]) * t) * wide);
    const B = AIR_IN.billow;
    for (let i = 0; i < pieces; i++) {
      const billow = i % B.one === 0;
      const turn = rand(0, tau);
      const out = (AIR_IN.from[0] + (AIR_IN.from[1] - AIR_IN.from[0]) * t) * wide * rand(0.75, 1.15);
      const from = billow || i % 2 ? rand(0.05, B.low) : rand(B.low, AIR_IN.high);
      const life = rand(...AIR_IN.life);
      const [inward, round] = [-out / life, (out * AIR_IN.turns) / life];
      fx.spawn({
        x: x + Math.sin(turn) * out, y: ground + from, z: z + Math.cos(turn) * out,
        vx: Math.sin(turn) * inward + Math.cos(turn) * round, vy: (billow ? 0.3 : AIR_IN.to - from) / life, vz: Math.cos(turn) * inward - Math.sin(turn) * round,
        life,
        ...(billow
          ? { shape: 'puff' as const, size: rand(...B.size), grow: 0.6, alpha: B.alpha, hold: 0.4, color: tone.foam, colorEnd: tone.body, rot: rand(0, tau), thick: Math.random() }
          : { shape: 'streak' as const, size: rand(...AIR_IN.speck), grow: 0.7, alpha: 0.9, hold: 0.6, color: tone.foam, stretch: AIR_IN.stretch }),
      });
    }
  };
}
