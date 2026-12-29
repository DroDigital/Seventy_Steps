/**
 * How it is told to whoever had sent one, when somebody was lost out of the investigator's care or given up (2026-12-29; docs/IN_YOUR_CARE.md
 * 3.3): with what was left of them in hand, in one of two ways. The true one strikes the line in the book through, and gives back the voice of whoever
 * had sent one; the kinder one is allowed, and strikes nothing, and the true one can still be said after it. Of somebody given up there is nothing
 * to bring, and only the one way to tell it. The words stand with whoever was in care (data/careFolk/); this lays them into the sender's list. Data only.
 */

import { CARES } from '../careFolk';
import { broughtKey, gaveKey, lostKey } from '../outsideKeys';
import type { Inquiry } from './types';

export const careBackOf = (who: string): readonly Inquiry[] =>
  CARES.filter((c) => c.sender === who).flatMap((c): Inquiry[] => {
    const [truth, kind] = [broughtKey(c.id, 'true'), broughtKey(c.id, 'kind')];
    const { back, deed, leaves } = c.lost;
    const rows: Inquiry[] = [];
    const about = { carries: leaves, held: true as const };
    if (back) rows.push({ ...about, id: `told_${c.id}`, say: back.true.say, then: back.true.then, told: lostKey(c.id), untold: kind, turn: deed, keeps: truth });
    if (back?.kind) {
      const late = back.late ?? back.true;
      rows.push({ ...about, id: `told_after_${c.id}`, say: late.say, then: late.then, told: [lostKey(c.id), kind], turn: deed, keeps: truth });
      rows.push({ ...about, id: `kind_${c.id}`, say: back.kind.say, then: back.kind.then, told: lostKey(c.id), untold: [truth, kind], keeps: kind });
    }
    if (c.gave?.back) rows.push({ held: true, id: `gave_${c.id}`, say: c.gave.back.say, then: c.gave.back.then, told: gaveKey(c.id), turn: c.gave.deed, keeps: truth });
    return rows;
  });
