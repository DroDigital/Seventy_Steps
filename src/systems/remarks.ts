/**
 * What people say of their own accord (2026-12-28; docs/OUTSIDENESS.md 5 and 8, data/asks/types.ts `Remark`): what they have noticed about the
 * investigator, what they have heard of his doings, what came of an answer he gave, or the giving of the one thing of theirs. Each is said once,
 * before what is on their mind (npcs.ts `talk`), one at a meeting, never the first time one meets them, and never of what was only just done
 * before their eyes: nobody has had time to think it over. What one meeting is, meetings.ts says. Pure: no Three.js.
 */

import { asksOf } from '../data/asks';
import type { Remark } from '../data/asks/types';
import { handedKey, heardKey, tokenKey } from '../data/outsideKeys';
import type { Game } from './components';
import { stands } from './conditions';
import { firstMeeting, sameMeeting, wordWith } from './meetings';
import { standBy } from './outsideness';

/** What `who` says of their own accord now, if anything: it is said, and kept as said, with what they hand over. Call it once as a talk begins. */
export function remarkNow(g: Game, who: string): Remark | null {
  const ow = g.overworld;
  if (!ow || firstMeeting(g, who) || sameMeeting(g, who)) return null;
  const r = asksOf(who)?.remarks?.find((x) => !ow.told.has(heardKey(who, x.id)) && stands(g, x, who));
  if (!r) return null;
  ow.told.add(heardKey(who, r.id));
  if (r.page) ow.told.add(handedKey(who, r.page.title));
  if (r.token) {
    ow.told.add(tokenKey(who));
    standBy(g, who);
  }
  wordWith(g, who);
  return r;
}
