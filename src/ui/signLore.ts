/**
 * The Elder Sign's Mind section, under the upgrades (round 61: a whole run brings some 170 insight, the Mind's two upgrades cost 14 and no
 * hidden passage wants more than 3, so what was gathered after that had no use): the insight that nothing asks for, offered for Echoes
 * (systems/insight.ts `offerInsight`), all at once or five at a time. What the passages want and the upgrades not yet bought are kept, so an
 * offer never shuts a passage or puts an upgrade out of reach.
 */

import { grouped, t } from '../core/i18n';
import { LORE } from '../data/tuning';
import type { Game } from '../systems/components';
import { insightKept, loreWorth, offerInsight, surplusInsight } from '../systems/insight';
import { price } from './menuChips';
import { button } from './menuKit';
import { box, marked } from './menuParts';
import { SIGNS } from './signs';

const BATCH = 5;

/** The offer: a line for all the surplus, one for five points of it, or, with none, a word on what insight is for once the Mind is grown. `redraw` draws the tab again. */
export function loreSection(panel: HTMLElement, g: Game, redraw: () => void): void {
  const surplus = surplusInsight(g);
  if (surplus <= 0) {
    if (g.mind.insight >= insightKept(g)) box(panel, 'fine', t('lore.note', { n: LORE.echoes })).style.marginTop = '8px';
    return;
  }
  const hint = t('lore.hint', { n: LORE.echoes });
  for (const n of surplus > BATCH ? [surplus, BATCH] : [surplus]) {
    const b = button(panel, t('lore.offer', { n }), () => (offerInsight(g, n), redraw()), true, hint);
    marked(b, SIGNS.insight);
    price(b, t('lore.worth', { n: grouped(loreWorth(n)) }));
  }
}
