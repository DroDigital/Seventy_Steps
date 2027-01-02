/**
 * What of his stands in the notebook and in what is read (2027-01-02; docs/OUTSIDENESS.md 6.1 and 6.2; which of it there is: systems/voice.ts and
 * systems/wrongThings.ts). In the margin of a page: the lines of the voice, which stay there; for as long as the notebook is open this once, one
 * line in a hand that is nearly the investigator's; and, for whoever has said no each time, one that is a friend's and is true. In a paper read
 * again: one sentence that is another, in the same print. `between` is pure.
 */

import { story } from '../core/i18n';
import { WHISPERS } from '../data/whispers';
import type { WrongPage } from '../data/wrongs';
import type { Game } from '../systems/components';
import { isMarked, wrongNote } from '../systems/wrongThings';
import { handOf } from './hands';
import { HIS_INK, lookOf } from './hisHand';
import { box, el } from './menuParts';

/** What stands in the margin of a quest's page. */
export function writeMargin(host: HTMLElement, g: Game, quest: string): void {
  const put = (english: string, ink: string): HTMLElement => {
    const line = box(host, 'in-margin', story(english), 'p');
    line.style.color = ink;
    return line;
  };
  for (const m of g.overworld?.influence?.margins ?? []) {
    const w = m.page === quest ? WHISPERS.find((x) => x.id === m.id) : undefined;
    if (w) put(w.say, lookOf(w.id).ink);
  }
  const other = wrongNote(g, quest);
  if (!other) return;
  const line = put(other.says, other.who ? HIS_INK.own : isMarked() ? HIS_INK.marked : HIS_INK.own);
  if (other.who) line.style.fontFamily = handOf(other.who).face;
  else line.classList.add('nearly');
}

/** Which page of the notebook it opens at: the one on which something new stands beside what was written. */
export function opensAt(g: Game): string | null {
  const i = g.overworld?.influence;
  if (!i) return null;
  const last = i.margins.at(-1);
  if (last && !last.read) return last.page;
  return [...g.overworld!.quests.keys()].find((id) => wrongNote(g, id) && i.friend !== id) ?? null;
}

/** Where two readings of a paragraph part and where they are one again, at the ends of words: what is between is not what it was. */
export function between(is: string, seems: string): [before: string, other: string, after: string] {
  const [a, b] = [is.split(/(?<=\s)/), seems.split(/(?<=\s)/)];
  let from = 0;
  while (from < a.length && from < b.length && a[from] === b[from]) from++;
  let end = 0;
  while (end < a.length - from && end < b.length - from && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return [b.slice(0, from).join(''), b.slice(from, b.length - end).join(''), b.slice(b.length - end).join('')];
}

/** A paragraph of a paper, with the sentence in it that is another this once. */
export function writeParagraph(host: HTMLElement, para: string, wrong: WrongPage | null): void {
  const not = !!wrong && para.includes(wrong.is);
  const words = story(not ? para.replace(wrong!.is, wrong!.seems) : para);
  if (!not || !isMarked()) return void el(host, 'p', words);
  const p = el(host, 'p', '');
  const [before, other, after] = between(story(para), words);
  p.append(before);
  el(p, 'span', other).className = 'not-so';
  p.append(after);
}
