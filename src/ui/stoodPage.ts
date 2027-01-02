/**
 * The page *Those I stood by* (2027-01-02; docs/OUTSIDENESS.md 8.1): another leaf of the same notebook as the ways out of the dream and the page that
 * he does not remember writing (waysOut.ts, bookPage.ts), and as long. That one is ink and a stroke of the pen. This one is a soft pencil, and has
 * things on it: beside each name something small that is theirs (stoodMarks.ts), a stalk that he has pressed between two leaves, and at the foot, on
 * a slip that is cut out of a printed page and pinned on, how far it has brought him, with what that gives and takes in two lines of his own. Whoever
 * he has wronged since is struck through with one line. What stands on it is systems/stoodPage.ts's; how it looks, stoodCss.ts's.
 */

import { keyLayout } from '../core/bindings';
import { t } from '../core/i18n';
import type { Game } from '../systems/components';
import { followUntold } from '../systems/confide';
import { NAMED, stoodPage, type StoodLine, type StoodPage } from '../systems/stoodPage';
import { captionSize } from './captions';
import { handOf, OWN } from './hands';
import type { Page } from './menuKit';
import { box, el, footer, title } from './menuParts';
import { markOf, pencilFilter } from './stoodMarks';
import { typeset } from './typeset';
import { pen } from './waysOut';

const LAST = 3; // names seen of it in the journal's list, with what stands at its foot
const LEAN = [-5, 3, -2, 6, -7, 2, 4, -4]; // degrees: no two of the things in the margin stand alike

function writeLine(leaf: HTMLElement, line: StoodLine, at: number): void {
  const p = box(leaf, line.struck ? 'who struck' : 'who');
  const thing = box(p, 'thing', '', 'span');
  thing.innerHTML = markOf(line.mark, LEAN[at % LEAN.length]);
  const name = box(p, 'name', '', 'p');
  el(name, line.struck ? 's' : 'span', line.name);
  if (line.struck) Object.assign(box(name, '', '', 'span'), { role: 'img', ariaLabel: t('stood.gone') }); // (for whoever has the page read to them: the stroke is not heard)
  for (const text of line.text) el(p, 'p', text);
}

/** The leaf itself: whole, or as it lies in the journal (`choose` missing), where only the last names on it and its foot are seen. Null where there is nobody on it. */
export function writeStood(host: HTMLElement, g: Game, choose?: () => void): StoodPage | null {
  const page = stoodPage(g);
  if (!page) return null;
  const hand = handOf(OWN);
  const leaf = box(host, choose ? 'ways stood' : 'ways stood small');
  Object.assign(leaf.style, { fontFamily: hand.face, fontSize: captionSize((choose ? 16 : 13.5) * hand.size) });
  box(leaf, 'pencils').innerHTML = `<svg width="0" height="0" aria-hidden="true"><defs>${pencilFilter('pencil')}</defs></svg>`;
  box(leaf, 'stalk');
  const from = choose ? 0 : Math.max(0, page.lines.length - LAST);
  page.lines.slice(from).forEach((line, i) => writeLine(leaf, line, from + i));
  if (!page.step && !page.foot.length) return page;
  const foot = box(leaf, 'stoodfoot');
  if (page.step) box(foot, 'slip', page.step);
  for (const line of page.foot) el(foot, 'p', line);
  if (page.untold) {
    const [before = '', name = '', after = ''] = page.untold.text.split(NAMED);
    const p = el(foot, 'p');
    p.append(typeset(before));
    if (choose) pen(p, name, page.untold.led, choose);
    else el(p, 'u', name);
    p.append(typeset(after));
  }
  return page;
}

/** The page held open. */
export function openStood(g: Game, back: () => void): Page {
  const page: Page = {
    back,
    wide: 760,
    high: 690,
    atEnd: true, // (whom he stood by last, and the foot)
    get backKeys() { return [keyLayout.journal]; },
    build(p) {
      title(p, t('stood.title'), { kicker: t('journal.title') });
      const written = writeStood(p, g, () => {
        followUntold(g);
        page.redraw?.();
      });
      footer(p, written?.untold ? t('ways.hint') : '\u00a0', back);
    },
  };
  return page;
}
