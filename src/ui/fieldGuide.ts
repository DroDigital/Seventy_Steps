/**
 * The Journal's Field Guide: every hint given to this investigator, by the thing it taught, to be read again. The hints
 * are kept in the save (`hint:<id>`, ui/hints.ts), so another save starts with none of them, and a new one is told them as
 * they come up. A hint is read in the words of the language chosen, with the buttons of the device in hand.
 */

import { t } from '../core/i18n';
import { GUIDE, GUIDE_GROUPS, HINT_IDS, hintGiven, type HintId } from '../data/fieldGuide';
import type { Key } from '../data/lang';
import type { Game } from '../systems/components';
import { fill } from './glyphs';
import { GOLD } from './hudKit';
import { button, el, footer, heading, title, type Page } from './menuKit';
import { ACCENT, INK } from './menuParts';

/** The hints this save has been given. */
export const given = (g: Game): HintId[] => HINT_IDS.filter((id) => !!g.overworld && hintGiven(g.overworld.told, id));

/** The words of a hint now: the language chosen, the buttons of the device in hand. */
export const hintText = (id: HintId): string => fill(t(`hint.${id}` as Key));

/** The tab's body: a line to open for each hint given, filed by what it is about. */
export function fieldGuideBody(body: HTMLElement, g: Game, show: (p: Page) => void, back: Page): void {
  const have = given(g);
  el(body, 'div', t('guide.progress', { n: have.length, of: HINT_IDS.length }), `color:${ACCENT};font-size:11px;letter-spacing:2.2px;text-transform:uppercase;padding:0 14px 8px`);
  if (!have.length) el(body, 'div', t('guide.note'), `color:${INK}9e;font-style:italic;padding:4px 14px`);
  for (const group of GUIDE_GROUPS) {
    const some = have.filter((id) => GUIDE[id].group === group);
    if (!some.length) continue;
    heading(body, `${group.toUpperCase()} · ${some.length}`).style.margin = '12px 14px 4px';
    for (const id of some) button(body, GUIDE[id].title, () => show(guidePage(id, () => show(back))));
  }
}

/** One hint, on a page of its own. */
export function guidePage(id: HintId, back: () => void): Page {
  const page: Page = {
    back,
    wide: 660,
    build(p) {
      title(p, GUIDE[id].title.toUpperCase());
      el(p, 'div', GUIDE[id].group.toUpperCase(), `color:${GOLD};font-size:11px;letter-spacing:2.4px;text-align:center;margin:-4px 0 16px`);
      el(p, 'p', hintText(id), `font-size:15.5px;line-height:1.68;color:${INK}ec;margin:0 16px 12px`);
      footer(p, '', back);
    },
  };
  return page;
}
