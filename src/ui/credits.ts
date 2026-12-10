/**
 * The credits (playtest round 12; data/credits.ts, Obsidian Veil): a page whose names roll slowly up
 * through the mist from the title, the pause menu, and after an ending.
 */

import { story, t } from '../core/i18n';
import { CREDITS } from '../data/credits';
import { GAME_NAME } from '../data/intro';
import { GOLD } from './hudKit';
import { elderAstrolabeSvg } from './menuFx';
import { el, footer, title, type Page } from './menuKit';
import { ACCENT, BRIGHT, INK } from './menuParts';

const SPEED = 22; // px a second

export function creditsPage(back: () => void, _label = t('keys.back')): Page {
  return {
    back,
    wide: 680,
    build(panel) {
      const astro = el(panel, 'div');
      astro.className = 'sanctuary-astrolabe';
      astro.dataset.pin = '';
      astro.innerHTML = elderAstrolabeSvg(124);
      title(panel, GAME_NAME.toUpperCase());
      const roll = el(panel, 'div', '', 'height:350px;overflow:hidden;text-align:center;-webkit-mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent)');
      const names = el(roll, 'div', '', 'padding:300px 0 40px');
      for (const b of CREDITS) {
        const dim = b.quiet ? `color:${INK}96;font-size:11.5px;` : `color:${INK}e6;font-size:15px;`;
        if (b.heading) el(names, 'div', story(b.heading), `color:${b.quiet ? `${ACCENT}bb` : GOLD};font-size:${b.quiet ? '10' : '11.5'}px;letter-spacing:3.4px;text-transform:uppercase;margin-top:${b.quiet ? '34' : '28'}px`);
        b.lines.forEach((line, i) => el(names, 'div', story(line), b.title && i === 0 ? `font-size:24px;letter-spacing:6px;color:${BRIGHT};-webkit-text-stroke:.24px currentColor;margin:10px 12px 22px;line-height:1.5` : `${dim}margin:${b.quiet ? '4' : '6'}px 12px;line-height:1.55`));
      }
      const start = performance.now();
      const tick = (): void => {
        if (!roll.isConnected) return; // the page is gone: so is the roll
        roll.scrollTop = ((performance.now() - start) / 1000) * SPEED;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      footer(panel, '', back);
    },
  };
}
