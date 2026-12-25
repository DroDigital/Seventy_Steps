/**
 * A horror's change of phase, as its own body does it (docs/FX_FIDELITY.md; render only): the cues of data/bossPhaseFx.ts, each let go on
 * the mark of its `phase` clip, or the frame, it belongs to (render/bodyCues.ts).
 */

import type { Entity } from '../core/ecs';
import { PHASE_FX, type PhaseCue } from '../data/bossPhaseFx';
import { clipBase } from '../data/modelStages';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { actBegins } from '../systems/fightPhase';
import type { Fight } from '../systems/fightTypes';
import { ActCues, type BodyCues } from './bodyCues';
import { hasBody } from './fromBody';
import { markReader } from './models/modelMarks';

export interface BossPhaseFx {
  update(time: number): void;
}

const ACT = 420; // frames from a phase's beginning within which a mark is its change's: the longest act is shorter

/** Whether a mark on `clip` is of the change of phase of fight `f`: on its `phase` clip, or, where the change gave it another body, on the move that one opened with. A blow struck soon after it may make the same sound. */
export function ofChange(f: Pick<Fight, 'phasedAt' | 'stood' | 'frames'>, clip: string): boolean {
  const { stood } = f;
  if (!stood || stood.frames !== f.phasedAt) return clip === 'phase';
  return clip === clipBase(stood.opening.move) && f.frames - stood.frames <= stood.opening.frames;
}

export function createBossPhaseFx(g: Game, cues: BodyCues): BossPhaseFx {
  const c = g.ecs.c;
  const marked = markReader();
  const changes = new Map<Entity, { phase: number; since: number; owner: string; act: ActCues<PhaseCue> }>(); // (`since`: the frame of its fight the phase began on)
  let now = 0; // the render second

  /** The change of phase body `id` is in now, if it is in one, and how far into it that is. */
  function changing(id: Entity): { owner: string; act: ActCues<PhaseCue>; frame: number } | undefined {
    const fight = c.fight.get(id);
    if (!fight || fight.phase === 0 || fight.phasedAt === undefined || fight.frames - fight.phasedAt > ACT) return undefined;
    const owner = creatureOf(g, id)?.id;
    const all = owner && PHASE_FX[owner];
    if (!owner || !all || !hasBody(id)) return undefined;
    let change = changes.get(id);
    if (!change || change.phase !== fight.phase || change.since !== fight.phasedAt) { // (a fight begun anew comes to the same phase at another frame)
      const its = all.filter((q) => (q.into ?? 1) === fight.phase);
      changes.set(id, (change = { phase: fight.phase, since: fight.phasedAt, owner, act: new ActCues(its, (cue) => cues.begin(id, cue, now)) }));
    }
    const from = fight.stood?.frames === fight.phasedAt ? fight.phasedAt : actBegins(fight); // (a change of body is its opening move's; any other begins once such a move is over)
    return { owner, act: change.act, frame: fight.frames - from };
  }

  return {
    update(time) {
      now = time;
      for (const m of marked(time)) {
        const at = changing(m.id);
        if (at?.owner === m.owner && ofChange(c.fight.get(m.id)!, m.clip)) at.act.mark(m.name);
      }
      for (const id of c.fight.keys()) { // those that come on a frame of it
        const at = changing(id);
        if (at) at.act.at(at.frame);
      }
      for (const id of changes.keys()) if (!c.fight.get(id)?.phase) changes.delete(id); // (its fight is over, or back to before it began: its cues are to be told again)
    },
  };
}
