/**
 * Who can be asked what (2026-12-28; docs/OUTSIDENESS.md 5): one file a person in this folder, gathered here; those who stand at a place keep
 * theirs with the rest of what is theirs (data/placePeople/). Whoever sends one to such a person has the line for it in their own list.
 * Data only.
 */

import { leadsOf, placePerson } from '../placePeople';
import { GILMAN } from './gilman';
import { KURANES } from './kuranes';
import { MORGAN } from './morgan';
import { PEASLEE } from './peaslee';
import { waysBackOf } from './waysBack';
import { WILLETT } from './willett';
import { WILMARTH } from './wilmarth';
import { ZADOK } from './zadok';
import type { Asks } from './types';

/** By the person's id: the fifteen, those behind the lit doors, the tall man. (The demo's build keeps those of its two lands: tools/demo/rules/outside.ts.) */
export const ASKS: Readonly<Record<string, Asks>> = {
  gilman: GILMAN,
  kuranes: KURANES,
  morgan: MORGAN,
  peaslee: PEASLEE,
  willett: WILLETT,
  wilmarth: WILMARTH,
  zadok: ZADOK,
};

const NOTHING: Asks = { inquiries: [], questions: [] };

/** All that can be asked of somebody, and all they may ask; undefined where there is nothing. */
export function asksOf(who: string): Asks | undefined {
  const own = ASKS[who] ?? placePerson(who)?.asks;
  const leads = leadsOf(who).flatMap((p) => p.leads.filter((l) => l.by === who).flatMap((l) => l.asks));
  const back = waysBackOf(who);
  if (!own && !leads.length && !back.length) return undefined;
  const { inquiries, ...rest } = own ?? NOTHING;
  return { ...rest, inquiries: [...leads, ...inquiries, ...back.filter((b) => !inquiries.some((q) => q.turn === b.turn))] }; // (three stand on the list at a time: whom they can send one to goes before what they only know)
}
