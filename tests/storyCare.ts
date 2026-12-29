/**
 * Every line of those who can be in the investigator's care (data/careFolk/; docs/IN_YOUR_CARE.md), as it is shown, by who it is: what is said on the
 * way and by whom, what is read and not heard, what is left in one's hand, and how it is told afterwards. tests/storyText.ts holds the translations
 * to it (src/data/lang/story/care/). Who they are, and their ordinary talk, stands with everybody else's.
 */

import { CARES, type Care } from '../src/data/careFolk';
import type { HandedPage } from '../src/data/asks/types';
import { shown, unmarked } from '../src/data/speech';

const said = (ls: readonly string[]): string[] => ls.map((l) => shown(unmarked(l)));
const page = (p: HandedPage | undefined): string[] => (p ? [p.title, ...p.text] : []);

const careText = (c: Care): string[] => {
  const told = [c.lost.back?.true, c.lost.back?.kind, c.lost.back?.late, c.gave?.back];
  return [
    ...Object.values(c.says).flatMap(said),
    ...said(c.waits ?? []),
    ...Object.values(c.others ?? {}).flatMap((o) => [
      o.name,
      ...said(o.lines),
      ...(o.asks?.inquiries ?? []).flatMap((q) => [q.say, ...said(q.then), ...page(q.page)]),
      ...(o.asks?.questions ?? []).flatMap((q) => [...said(q.asks), q.leave ?? '', ...q.replies.flatMap((r) => [r.say, ...said(r.then), ...page(r.page)])]),
    ]),
    ...Object.values(c.reads),
    ...told.flatMap((b) => (b ? [b.say, ...said(b.then)] : [])),
    ...page(c.pays?.page),
    ...page(c.pays?.more?.page),
  ].filter((l) => l.trim() !== '');
};

/** By who it is. */
export const careSources = (): Map<string, string[]> => new Map(CARES.map((c) => [c.id, [...new Set(careText(c))]]));
