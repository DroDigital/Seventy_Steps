/**
 * The pause menu's Companion page (2026-11-30, local co-op, Obsidian Veil layout): what a companion is
 * and shares, a way to call one, and to send one home; the companion's controls, and that horrors weigh
 * more with two. Drawn again as the call is answered (ui/coopSession.ts redraws the menu).
 */

import { story, t } from '../core/i18n';
import { WEAPONS } from '../data/weapons';
import type { Game } from '../systems/components';
import type { CoopSession } from './coopSession';
import { fill } from './glyphs';
import { GOLD } from './hudKit';
import type { Page } from './menuKit';
import { ACCENT, BRIGHT, button, el, footer, heading, INK, MUTED, title } from './menuParts';

export function coopPage(g: Game, coop: CoopSession, back: () => void): Page {
  const page: Page = {
    back: () => (coop.cancel(), back()),
    wide: 680,
    build(p) {
      title(p, t('coop.title'));
      const text = (line: string, style = ''): void => void el(p, 'div', line, `max-width:480px;margin:0 auto 12px;text-align:center;line-height:1.58;color:${INK};${style}`);
      text(fill(t('coop.note')));
      const list = el(p, 'div', '', 'margin:12px 0 16px');
      list.className = 'pause';
      if (coop.state === 'here') {
        if (coop.padName) text(t('coop.holds', { pad: coop.padName }), `font-size:13px;color:${ACCENT}`);
        if (coop.lost) text(t('coop.lost'), 'color:#e27f70');
        if (g.coop) text(`${t('coop.tag')}  ·  ${story(WEAPONS[g.coop.seat.weapon].name)}`, `font-size:13px;letter-spacing:.04em;color:${GOLD}`);
        button(list, t('coop.dismiss'), () => (coop.dismiss(), back()));
      } else if (coop.state === 'waiting') {
        text(coop.free > 0 ? t('coop.waiting') : t('coop.noPad'), `letter-spacing:.03em;color:${BRIGHT}`); // (no button to choose: the second controller's A must not choose it; Back cancels)
      } else button(list, t('coop.call'), () => coop.call());
      heading(p, t('coop.controls')).style.margin = '20px 24px 8px';
      text(t('coop.controlsLine'), `font-size:13px;color:${INK}`);
      text(t('coop.harder'), `font-size:13px;color:${MUTED}`);
      footer(p, '', page.back);
    },
  };
  return page;
}
