/**
 * The pages people hand over instead of speaking, or beside it (2026-12-28; data/asks/types.ts `HandedPage`): every one of them there is, by the
 * key that says it has been handed (data/outsideKeys.ts `handedKey`), so that the journal can show it again among the papers. Data only.
 */

import { handedKey } from '../outsideKeys';
import { SPEAKERS } from '../speakers';
import { asksOf } from '.';
import type { HandedPage } from './types';

export interface Handed {
  key: string;
  who: string; // whose hand it is from (data/speakers.ts)
  page: HandedPage;
}

const of = (who: string, page: HandedPage | undefined): Handed[] => (page ? [{ key: handedKey(who, page.title), who, page }] : []);

/** All of them, in the order of the people. One page may be handed over in more ways than one: it stands here once. */
export const HANDED: readonly Handed[] = [
  ...new Map(
    SPEAKERS.flatMap((s) => {
      const asks = asksOf(s.id);
      return [
        ...s.topics.flatMap((t) => of(s.id, t.page)),
        ...[...(asks?.instead ?? []), ...(asks?.remarks ?? []), ...(asks?.inquiries ?? [])].flatMap((q) => of(s.id, q.page)),
        ...(asks?.questions ?? []).flatMap((q) => q.replies.flatMap((r) => of(s.id, r.page))),
      ];
    }).map((h) => [h.key, h] as const),
  ).values(),
];
