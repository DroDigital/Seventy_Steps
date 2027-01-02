/**
 * An ordinary creature that comes down dead (docs/FX_FIDELITY.md, "The other moments"; render only): the ground, or the water, stands up
 * low about it as its body meets it, and not at the blow that killed it, while it stood (a dozen round puffs at its feet, until 2026-12-25).
 * Its model says when: its joints fall, and are stopped. A horror's fall is render/bossFallFx.ts'; one whose body the physics has raises
 * the ground by what it strikes (render/fallenDust.ts), and this is for those it has not.
 */

import type { Entity } from '../core/ecs';
import { FALLEN } from '../data/fxMatter';
import type { Game } from '../systems/components';
import { attackLook, isQuiet } from './attackLook';
import { fallOf } from './bossFallFx';
import { DeathClock } from './deathClock';
import { matterTone, type MatterForms } from './matterForms';
import type { BodyPoints } from './models/bodyPoints';
import { KNOCKS } from './physics/knocks';

export interface FoeFallFx {
  update(alpha: number, time: number): void;
}

const FAR = 60; // metres beyond which none of it is drawn
const JOINTS = [0.05, 0.17, 0.29, 0.41, 0.53, 0.65, 0.77, 0.89]; // those of a body that tell how it goes down

/** The middle of the joints of a body. */
interface Middle { x: number; y: number; z: number }

/** How a body goes down, told picture by picture by the height its joints have over its feet: true each time it is stopped, on its knees and again as the rest of it follows. */
export class ComingDown {
  private from = 0; // the highest it has been since it was last stopped (one that rears up falls from there)
  private last?: { y: number; time: number };
  private falling = false;
  at(y: number, time: number): boolean {
    const dt = this.last ? time - this.last.time : 0;
    if (this.last && dt <= 0) return false;
    const speed = this.last ? (y - this.last.y) / dt : 0;
    this.from = this.last ? Math.max(this.from, y) : y;
    this.last = { y, time };
    if (speed < -FALLEN.fast) this.falling = true;
    if (!this.falling || speed < -FALLEN.slow || y > this.from * FALLEN.low) return false;
    this.falling = false;
    this.from = y;
    return true;
  }
}

export function createFoeFallFx(g: Game, points: BodyPoints, forms: MatterForms): FoeFallFx {
  const c = g.ecs.c;
  const falls = new Map<Entity, { way: ComingDown; clock: DeathClock; frame: number }>();
  const middleOf = (id: Entity): Middle | undefined => {
    const all = JOINTS.map((k) => points.some(id, k));
    const sum = { x: 0, y: 0, z: 0 };
    for (const p of all) {
      if (!p) return undefined;
      sum.x += p.x / all.length;
      sum.y += p.y / all.length;
      sum.z += p.z / all.length;
    }
    return sum;
  };
  return {
    update(alpha, time) {
      const me = c.transform.get(g.player.id)?.pos;
      for (const [id, a] of c.actor) {
        const p = c.transform.get(id)?.pos;
        if (a.move !== 'death' || !p || KNOCKS.of.has(id) || !isQuiet(g, id) || fallOf(g, id) || (me && Math.hypot(p.x - me.x, p.z - me.z) > FAR)) {
          falls.delete(id);
          continue;
        }
        let fall = falls.get(id);
        if (!fall || a.frame < fall.frame) falls.set(id, (fall = { way: new ComingDown(), clock: new DeathClock(), frame: a.frame }));
        fall.frame = a.frame;
        const gone = fall.clock.tell(a, alpha, time); // (as fast as it falls, though a horror's scene slows all the world)
        const middle = middleOf(id);
        const height = points.height(id);
        if (!middle || !height || !fall.way.at(middle.y - p.y, gone)) continue;
        const look = attackLook(g, id);
        forms.crown(middle.x, middle.z, height, FALLEN.hard, { look, tones: [matterTone('dust', look.line)] }, time, middle.y);
      }
      for (const id of falls.keys()) if (!c.actor.has(id)) falls.delete(id);
    },
  };
}
