/**
 * The pause menu's Companion page (2026-11-30, local co-op; drawn anew on 2026-12-23): what a companion is
 * and shares, a way to call one, and to send one home; the buttons of the companion's controller, and that horrors weigh
 * more with two. Beside it stands the companion, in the paler coat, only a shape until one is there. Drawn again as the call is
 * answered (ui/coopSession.ts redraws the menu).
 */

import { story, t } from '../core/i18n';
import { WEAPONS } from '../data/weapons';
import type { Game } from '../systems/components';
import type { CoopSession } from './coopSession';
import { fillPad } from './glyphs';
import { keyed } from './keyCaps';
import { picture } from './leafArt';
import type { Page } from './menuKit';
import { box, button, el, footer, heading, title } from './menuParts';

/** The buttons, each as printed on its pad, and what it does: the line of them taken apart at its dots, a button named by its act or by the cross's arrow. */
export const padKeys = (line: string): readonly (readonly [cap: string, does: string])[] =>
  line.split(' · ').map((part) => {
    const [, cap, does] = /^(\{\w+\}|\S+ [←→↑↓])\s+(.+)$/u.exec(part) ?? ['', '', part];
    return [cap!, does!];
  });

export function coopPage(g: Game, coop: CoopSession, back: () => void): Page {
  const page: Page = {
    back: () => (coop.cancel(), back()),
    wide: 1120,
    high: 690,
    build(p) {
      title(p, t('coop.title'));
      const body = box(p, 'companion');
      const words = box(body, 'words');
      keyed(box(words, 'prose'), t('coop.note'));
      if (coop.state === 'here') {
        const weapon = g.coop ? ` ${t('coop.tag')}  ·  ${story(WEAPONS[g.coop.seat.weapon].name)}` : '';
        if (coop.lost) box(words, 'lost', t('coop.lost'));
        else if (coop.padName || weapon) box(words, 'fine', [weapon.trim(), coop.padName && t('coop.holds', { pad: coop.padName })].filter(Boolean).join('  ·  '));
        button(words, t('coop.dismiss'), () => (coop.dismiss(), back()));
      } else if (coop.state === 'waiting') {
        box(words, 'waits', coop.free > 0 ? fillPad(t('coop.waiting'), coop.family) : t('coop.noPad')); // (no button to choose: the second controller's A must not choose it; Back cancels)
      } else button(words, t('coop.call'), () => coop.call());
      heading(words, t('coop.controls'));
      const keys = box(words, 'pad-keys');
      for (const [cap, does] of padKeys(t('coop.controlsLine'))) {
        const one = box(keys, '');
        if (cap) box(one, 'pad', fillPad(cap, coop.family), 'kbd');
        else el(one, 'span');
        el(one, 'span', does);
      }
      box(words, 'fine', t('coop.harder'));
      const here = coop.state === 'here';
      picture(body, { kind: 'figure', who: 'companion', weapon: g.coop?.seat.weapon ?? g.player.weapon, dark: !here });
      footer(p, '', page.back);
    },
  };
  return page;
}
