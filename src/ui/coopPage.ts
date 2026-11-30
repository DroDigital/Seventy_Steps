/**
 * The pause menu's Companion page (2026-11-30, local co-op): what a companion is and shares, a way to call one (then: press A or Start on
 * the second controller), and to send one home; the companion's controls, and that the horrors weigh more with two. Drawn again as the
 * call is answered (ui/coopSession.ts redraws the menu).
 */

import { story, t } from '../core/i18n';
import { WEAPONS } from '../data/weapons';
import type { Game } from '../systems/components';
import type { CoopSession } from './coopSession';
import { fill } from './glyphs';
import type { Page } from './menuKit';
import { button, el, footer, heading, INK, title } from './menuParts';

export function coopPage(g: Game, coop: CoopSession, back: () => void): Page {
  const page: Page = {
    back: () => (coop.cancel(), back()),
    build(p) {
      title(p, t('coop.title'));
      const text = (line: string, style = ''): void => void el(p, 'div', line, `max-width:440px;margin:0 auto 10px;line-height:1.5;color:${INK};${style}`);
      text(fill(t('coop.note')));
      const list = el(p, 'div');
      list.className = 'pause';
      if (coop.state === 'here') {
        if (coop.padName) text(t('coop.holds', { pad: coop.padName }), 'font-size:12px;opacity:.75');
        if (coop.lost) text(t('coop.lost'), 'color:#e27f70');
        if (g.coop) text(`${t('coop.tag')} · ${story(WEAPONS[g.coop.seat.weapon].name)}`, 'font-size:12px;letter-spacing:2px;opacity:.75');
        button(list, t('coop.dismiss'), () => (coop.dismiss(), back()));
      } else if (coop.state === 'waiting') {
        text(coop.free > 0 ? t('coop.waiting') : t('coop.noPad'), 'letter-spacing:1px'); // (no button to choose: the second controller's A must not choose it; Back cancels)
      } else button(list, t('coop.call'), () => coop.call());
      heading(p, t('coop.controls'));
      text(t('coop.controlsLine'), 'font-size:12px;opacity:.8');
      text(t('coop.harder'), 'font-size:12px;opacity:.65;font-style:italic');
      footer(p, '', page.back);
    },
  };
  return page;
}
