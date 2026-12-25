/**
 * A horror's fall, as its own body does it (docs/FX_FIDELITY.md, "The other moments"; render only): the cues of data/bossFallFx.ts, each on
 * the mark or the frame of its `death` clip that it belongs to (render/bodyCues.ts). What it leaves of itself, its light and its sounds are
 * render/bossDeathFx.ts'.
 */

import type { Entity } from '../core/ecs';
import type { BodyCue } from '../data/bodyCues';
import { FALL_FX } from '../data/bossFallFx';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { ActCues, type BodyCues } from './bodyCues';
import { DeathClock } from './deathClock';
import { drawnFromBody } from './fromBody';
import { markReader } from './models/modelMarks';

export interface BossFallFx {
  update(alpha: number, time: number): void;
}

/** The cues of `id`'s fall, if it is drawn from its body and has any: the flat rings of its death are not drawn then (render/bossDeathFx.ts). */
export const fallOf = (g: Game, id: Entity): readonly BodyCue[] | undefined => {
  const owner = creatureOf(g, id)?.id ?? '';
  return drawnFromBody(g, id) && Object.hasOwn(FALL_FX, owner) ? FALL_FX[owner] : undefined;
};

export function createBossFallFx(g: Game, cues: BodyCues): BossFallFx {
  const c = g.ecs.c;
  const marked = markReader();
  interface Fall { owner: string; frame: number; clock: DeathClock; act: ActCues<BodyCue> }
  const falls = new Map<Entity, Fall>();
  let now = 0; // the render second
  /** A fall begun. What of it goes on for a while goes on by the body's own clock, which its scene slows, and ends with it. */
  const begin = (id: Entity, its: readonly BodyCue[], frame: number): Fall => {
    const clock = new DeathClock();
    const own = (): number | undefined => (falls.get(id)?.clock === clock ? clock.seconds : undefined);
    return { owner: creatureOf(g, id)!.id, frame, clock, act: new ActCues(its, (cue) => cues.begin(id, cue, now, own)) };
  };
  return {
    update(alpha, time) {
      now = time;
      for (const [id, a] of c.actor) {
        const its = a.move === 'death' ? fallOf(g, id) : undefined;
        if (!its) {
          falls.delete(id);
          continue;
        }
        let fall = falls.get(id);
        if (!fall || a.frame < fall.frame) falls.set(id, (fall = begin(id, its, a.frame))); // (a death begun again, in the effects lab)
        fall.frame = a.frame;
        fall.clock.tell(a, alpha, time);
        fall.act.at(a.frame);
      }
      for (const m of marked(time)) {
        const fall = falls.get(m.id);
        if (fall?.owner === m.owner && m.clip === 'death') fall.act.mark(m.name);
      }
      for (const id of falls.keys()) if (!c.actor.has(id)) falls.delete(id);
    },
  };
}
