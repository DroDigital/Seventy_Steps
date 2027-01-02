/**
 * Every good answer there is and what it takes off the page, as rows of a table, out of the data: docs/OUTSIDENESS.md 3.6 holds them, and
 * tests/good.test.ts that it holds these and no others. When it says that they differ, what it prints is what has to stand there.
 */

import { ASKS } from '../src/data/asks';
import type { Reply } from '../src/data/asks/types';
import { goodOf } from '../src/data/good';
import { laidKey, askedKey, replyKey } from '../src/data/outsideKeys';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import { QUESTS } from '../src/data/quests';
import { speakerDef } from '../src/data/speakers';
import { plain } from '../src/data/speech';

const cell = (s: string): string => plain(s).replaceAll('|', '/').replaceAll('\n', ' ').trim();
const row = (who: string, what: string, off: number, beside: string): string => `| ${who} | ${what} | ${off} | ${beside} |`;

export function goodTable(): string[] {
  const rows = new Set<string>(); // (what is asked at two times and kept as one answer stands once)
  const people = [...Object.entries(ASKS).map(([id, asks]) => ({ id, asks })), ...PLACE_PEOPLE];
  for (const { id, asks } of people) {
    const name = speakerDef(id)?.name ?? PLACE_PEOPLE.find((p) => p.id === id)?.name ?? id;
    for (const q of asks.inquiries) if (goodOf(askedKey(id, q.id))) rows.add(row(name, `*${cell(q.say)}*`, goodOf(askedKey(id, q.id)), '(said unasked)'));
    for (const q of asks.questions) {
      const his = q.replies.find((r: Reply) => r.deed);
      for (const r of q.replies) if (goodOf(replyKey(id, q.id, r.id))) rows.add(row(name, `*${cell(r.say)}*`, goodOf(replyKey(id, q.id, r.id)), his ? `*${cell(his.say)}*` : '–'));
    }
  }
  for (const q of Object.values(QUESTS)) for (const { goal } of q.stages) if (goal.kind === 'lay') {
    const wrong = goal.at.filter((l) => l.deed).map((l) => `\`${l.id}\``).join(', ');
    for (const l of goal.at) if (goodOf(laidKey(goal.thing, l.id))) rows.add(row(q.title, `\`${goal.thing}\` set down at \`${l.id}\``, goodOf(laidKey(goal.thing, l.id)), wrong || '–'));
  }
  return [...rows];
}
