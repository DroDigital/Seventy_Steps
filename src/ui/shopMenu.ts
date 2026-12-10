/**
 * A merchant's wares (playtest round 12, Obsidian Veil split layout): wares on the left with unboxed
 * hairline prices paired with a live item inspector on the right and ritual pulse feedback on purchase.
 */

import { story, t } from '../core/i18n';
import { SHOPS, WARES, type WareId } from '../data/wares';
import type { Game } from '../systems/components';
import { buy, canBuy, carried, grantOf, hasRoom, priceOf, stockLeft } from '../systems/trade';
import { fill } from './glyphs';
import { chips, price, resources } from './menuChips';
import { elderAstrolabeSvg } from './menuFx';
import { createScreen, el, footer, option, title, type Page } from './menuKit';
import { BAR_COLOR, createInspector, tagInspect, type InspectSpec } from './signInspector';

export interface ShopMenu {
  readonly open: boolean;
}

export function createShopMenu(g: Game): ShopMenu {
  const screen = createScreen(3, '#050506cc');
  g.events.on('Trade', ({ shop, name }) => {
    const wares = SHOPS[shop] ?? [];
    const specFor = (id: WareId): InspectSpec => {
      const w = WARES[id];
      const left = stockLeft(g, id);
      const c = carried(g, id);
      const ok = canBuy(g, id);
      const why = left === 0 ? t('shop.soldOut') : !hasRoom(g, id) ? t('shop.noRoom') : t('shop.noEchoes');
      return {
        kicker: story(name),
        title: story(w.name),
        subtitle: left === 0 ? t('shop.soldOutChip') : left !== undefined ? t('shop.left', { n: left }) : t('sign.echoes', { n: priceOf(g, id) }),
        bars: c ? [{ label: story(w.name), before: c.have, after: Math.min(c.most, c.have + (ok ? grantOf(id) : 0)), max: c.most, color: BAR_COLOR.might }] : undefined,
        note: fill(story(w.note)),
        warning: ok ? undefined : why,
      };
    };
    const page: Page = {
      wide: 780,
      back: () => screen.close(),
      build(panel) {
        const astro = el(panel, 'div');
        astro.className = 'sanctuary-astrolabe';
        astro.dataset.pin = '';
        astro.innerHTML = elderAstrolabeSvg(120);
        title(panel, story(name).toUpperCase());
        resources(panel, [{ label: t('sign.echoesLabel'), value: g.player.echoes, hot: true }]);
        const split = el(panel, 'div');
        split.className = 'sanctuary-split';
        const list = el(split, 'div');
        for (const id of wares) {
          const w = WARES[id];
          const left = stockLeft(g, id);
          const ok = canBuy(g, id);
          const room = hasRoom(g, id);
          const why = left === 0 ? t('shop.soldOut') : !room ? t('shop.noRoom') : t('shop.noEchoes');
          const c = carried(g, id);
          const b = option(list, left === undefined || left === 0 ? story(w.name) : `${story(w.name)}  ·  ${t('shop.left', { n: left })}`, () => (buy(g, id), screen.pulse?.(), page.redraw?.()), ok, why);
          if (c) chips(b, [{ text: t(`shop.carried.${id as 'oil' | 'rounds' | 'vial'}`, { have: c.have, most: c.most }), tone: 'dim' }]);
          if (left === 0) price(b, t('shop.soldOutChip'), 'max');
          else if (!room) price(b, t('shop.noRoomChip'), 'no');
          else price(b, t('sign.echoes', { n: priceOf(g, id) }), ok ? 'ok' : 'no');
          tagInspect(b, specFor(id));
        }
        if (wares.length) createInspector(split, list, specFor(wares[0]));
        footer(panel, '', () => screen.close());
      },
    };
    screen.show(page);
  });
  return {
    get open() {
      return screen.open;
    },
  };
}
