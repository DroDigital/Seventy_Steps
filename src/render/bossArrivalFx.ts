/**
 * A horror's arrival, as its own body does it (docs/FX_FIDELITY.md, "The other moments"; render only): when its scene bids it come
 * (`BodyAct`, data/cutscenes.ts `does: 'arrive'`), the cues of data/bossArrivalFx.ts, on the marks and the frames of the clip it plays. The
 * frames are the picture's, not the simulation's: the scene holds the world still. One that comes with no act of its own, or with no scene,
 * for it has been met before, has what comes with any of them as it comes into view (render/bossArrival.ts).
 */

import type { Entity } from '../core/ecs';
import type { BodyCue } from '../data/bodyCues';
import { ARRIVAL_FX, COMING_FX, comes } from '../data/bossArrivalFx';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { arrivalSeconds } from './bossArrival';
import { ActCues, type BodyCues } from './bodyCues';
import { hasBody, horrorOf } from './fromBody';
import { markReader } from './models/modelMarks';

export interface BossArrivalFx {
  update(time: number): void;
}

const HZ = 60;
const LASTS = 9; // seconds after which an arrival is over: the longest clip is shorter
const SCENE = 0.5; // seconds a scene may take to bid it come: later there is none

/** Whether what comes about horror `id` as it arrives is drawn from its body, and its scene's own specks are not (render/cinemaBursts.ts). */
export const comesFromBody = (g: Game, id: Entity): boolean => hasBody(id) && Object.hasOwn(ARRIVAL_FX, creatureOf(g, id)?.id ?? '');

export function createBossArrivalFx(g: Game, cues: BodyCues): BossArrivalFx {
  const marked = markReader();
  /** One that is arriving: since when, whose clip's marks are its own, and its cues. */
  interface Coming { from: number; scene: boolean; owner: string; act: ActCues<BodyCue> }
  const live = new Map<Entity, Coming>();
  const roused = new Map<Entity, number>(); // those a scene may yet bid come, and since when
  const bid = new Set<Entity>();
  let now = 0; // the render second

  g.events.on('BossEngaged', ({ entity }) => void roused.set(entity, now));
  g.events.on('BodyAct', ({ entity, act }) => {
    if (act === 'arrive') bid.add(entity);
  });

  const begin = (id: Entity, its: (owner: string) => readonly BodyCue[]): void => {
    const owner = creatureOf(g, id)?.id;
    roused.delete(id);
    if (owner) live.set(id, { from: now, scene: g.cutscene, owner, act: new ActCues(its(owner), (cue) => cues.begin(id, cue, now)) });
  };
  const general = (id: Entity): readonly BodyCue[] => comes(arrivalSeconds(g.ecs.c.body.get(id)?.height ?? 2) * HZ);

  return {
    update(time) {
      now = time;
      for (const id of bid) begin(id, (owner) => ARRIVAL_FX[owner] ?? general(id));
      bid.clear();
      for (const [id, since] of roused) {
        const own = COMING_FX[creatureOf(g, id)?.id ?? ''];
        if (own && (g.cutscene || g.ecs.c.unseen.has(id))) begin(id, () => own); // (its scene bids it do nothing)
        else if (time - since > SCENE && !g.cutscene) begin(id, () => general(id));
      }
      for (const m of marked(time)) {
        const at = live.get(m.id);
        if (at?.owner === m.owner && m.clip === 'arrive') at.act.mark(m.name);
      }
      for (const [id, at] of live) {
        if (time - at.from > LASTS || (at.scene && !g.cutscene) || !g.ecs.c.model.has(id)) live.delete(id); // (a scene passed over takes the rest of it with it)
        else if (hasBody(id) && horrorOf(g, id)) at.act.at((time - at.from) * HZ);
      }
    },
  };
}
