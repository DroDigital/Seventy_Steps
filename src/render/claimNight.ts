/**
 * What stays of the thing in the night sky (docs/OUTSIDENESS.md 4.4): once it has been seen, a closed bud of the same stuff stands in the
 * southeast through the last part of every night, larger with each stage of the Tall Man's path, and at the last it is not there any more. At
 * each step on that path, and when a seal breaks, it opens for six seconds (`open`). Both are data/claimScene.ts's; this only asks the game how
 * the night and the investigator stand. It keeps out of the way while the scene itself plays. Render only.
 */

import { CLAIM, claimAgainAt, claimRestAt } from '../data/claimScene';
import { phaseOf } from '../systems/clock';
import type { Game } from '../systems/components';
import { claimed, outsideStage } from '../systems/outsideness';
import { rungOf } from './autoQuality';
import type { ClaimSky } from './claimSky';
import { RENDER } from '../data/tuning';
import { worldUniforms } from './worldMaterial';

export interface ClaimNight {
  /** Each drawn frame, after the sky's own. `playing`: its scene has it now; `still`: reduced motion. */
  update(time: number, enclosed: boolean, playing: boolean, still: boolean): void;
  /** It opens, for six seconds, if it is in the sky to be seen; says whether it does. */
  open(time: number): boolean;
  /** The night of the scene goes on: until its turn, what stays is as large as the moon. */
  begun(time: number): void;
}

export function createClaimNight(g: Game, claim: ClaimSky): ClaimNight {
  let from = -Infinity; // when it began to open again
  let night = -1; // the phase the night of the scene was last seen at (-1: another night)
  let mine = false; // whether what is open is this one's doing
  const rest = (time: number) => claimRestAt(phaseOf(time), outsideStage(g), night >= 0);
  const there = (enclosed: boolean): boolean => !!g.overworld && !enclosed && claimed(g);
  return {
    update(time, enclosed, playing, still) {
      if (playing) return;
      const phase = phaseOf(time);
      if (night >= 0) night = phase < night - 0.5 ? -1 : phase; // (the night has turned)
      const bud = there(enclosed) ? rest(time) : null;
      claim.rest(bud, still ? time * CLAIM.still : time);
      const t = time - from;
      const opens = !!bud && t >= 0 && t < CLAIM.again;
      if (opens) claim.update(claimAgainAt(t, bud, still), 0, rungOf({ resolution: worldUniforms.uRes.value.y / RENDER.height }) as 0 | 1 | 2);
      else if (mine) claim.update(null, 0);
      mine = opens;
    },
    open(time) {
      if (!there(false) || rest(time).shown < 0.5) return false;
      from = time;
      return true;
    },
    begun(time) {
      night = phaseOf(time);
    },
  };
}
