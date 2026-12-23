/**
 * The pause menu's Companion page (2026-11-30, local co-op, Obsidian Veil layout): what a companion is
 * and shares, a way to call one, and to send one home; the companion's controls, and that horrors weigh
 * more with two. Drawn again as the call is answered (ui/coopSession.ts redraws the menu).
 */

import { story, t } from '../core/i18n';
import { WEAPONS } from '../data/weapons';
import type { Game } from '../systems/components';
import type { CoopSession } from './coopSession';
import { fill, fillPad } from './glyphs';
import { GOLD } from './hudKit';
import { elderAstrolabeSvg } from './menuFx';
import type { Page } from './menuKit';
import { ACCENT, BRIGHT, button, el, footer, heading, INK, title } from './menuParts';

export function coopPage(g: Game, coop: CoopSession, back: () => void): Page {
  const page: Page = {
    back: () => (coop.cancel(), back()),
    wide: 680,
    build(p) {
      const astro = el(p, 'div');
      astro.className = 'sanctuary-astrolabe';
      astro.dataset.pin = '';
      astro.innerHTML = elderAstrolabeSvg(120);
      title(p, t('coop.title'));
      const text = (line: string, style = ''): void => void el(p, 'div', line, `max-width:480px;margin:0 auto 12px;text-align:center;line-height:1.58;color:${INK}dc;${style}`);
      text(fill(t('coop.note')));
      const list = el(p, 'div', '', 'margin:10px 0 14px');
      list.className = 'pause';
      if (coop.state === 'here') {
        if (coop.padName) text(t('coop.holds', { pad: coop.padName }), `font-size:12.5px;color:${ACCENT}`);
        if (coop.lost) text(t('coop.lost'), 'color:#e27f70');
        if (g.coop) text(`${t('coop.tag')}  ·  ${story(WEAPONS[g.coop.seat.weapon].name)}`, `font-size:12px;letter-spacing:2px;color:${GOLD}`);
        button(list, t('coop.dismiss'), () => (coop.dismiss(), back()));
      } else if (coop.state === 'waiting') {
        text(coop.free > 0 ? fillPad(t('coop.waiting'), coop.family) : t('coop.noPad'), `letter-spacing:1.2px;color:${BRIGHT}`); // (no button to choose: the second controller's A must not choose it; Back cancels)
      } else button(list, t('coop.call'), () => coop.call());
      heading(p, t('coop.controls')).style.margin = '16px 24px 8px';
      text(fillPad(t('coop.controlsLine'), coop.family), `font-size:13px;color:${INK}cc`);
      text(t('coop.harder'), `font-size:12.5px;color:${INK}96;font-style:italic`);
      footer(p, '', page.back);
    },
  };
  return page;
}
