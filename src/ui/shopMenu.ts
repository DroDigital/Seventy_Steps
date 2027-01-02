/**
 * A merchant's wares (playtest round 12; drawn anew on 2026-12-23): the wares at the left, each with its picture, how many are carried and its
 * price; the ware chosen turning in the light at the right, with what carrying more of it comes to; and the mist's answer to a purchase.
 */

import { grouped, story, t } from '../core/i18n';
import { isBladeOil } from '../data/bladeOils';
import { isLanternOil } from '../data/lanternOils';
import { isSalt } from '../data/salts';
import { SHOPS, WARES, type WareId } from '../data/wares';
import type { Game } from '../systems/components';
import { lanternOilName, lanternOilNote } from '../systems/lanternOil';
import { saltName, saltNote } from '../systems/salts';
import { buy, canBuy, carried, grantOf, hasRoom, priceOf, stockLeft } from '../systems/trade';
import { icon, item } from './leafArt';
import { beside, chips, price, resources } from './menuChips';
import { createScreen, footer, option, title, type Page } from './menuKit';
import { columns, pictured } from './menuParts';
import { BAR_COLOR, createInspector, tagInspect, type InspectSpec } from './signInspector';

export interface ShopMenu {
  readonly open: boolean;
}

export function createShopMenu(g: Game): ShopMenu {
  const screen = createScreen(3, '#050506cc');
  g.events.on('Trade', ({ shop, name }) => {
    const wares = SHOPS[shop] ?? [];
    const nameOf = (id: WareId): string => (isSalt(id) ? saltName(g, id) : isLanternOil(id) ? lanternOilName(g, id) : story(WARES[id].name)); // (a salt goes by its look until one has been burnt, and so does an oil for the lantern)
    const specFor = (id: WareId): InspectSpec => {
      const w = WARES[id];
      const left = stockLeft(g, id);
      const c = carried(g, id);
      const ok = canBuy(g, id);
      const why = left === 0 ? t('shop.soldOut') : !hasRoom(g, id) ? t('shop.noRoom') : t('shop.noEchoes');
      const ware = nameOf(id);
      return {
        kicker: story(name),
        title: ware,
        subtitle: left === 0 ? undefined : `${t('sign.echoes', { n: grouped(priceOf(g, id)) })}${left !== undefined ? `  ·  ${t('shop.left', { n: left })}` : ''}`,
        art: item(id),
        bars: c ? [{ label: ware, before: c.have, after: Math.min(c.most, c.have + (ok ? grantOf(g, id) : 0)), max: c.most, color: BAR_COLOR.might }] : undefined,
        note: isSalt(id) ? saltNote(g, id) : isLanternOil(id) ? lanternOilNote(g, id) : story(w.note),
        warning: ok ? undefined : why,
      };
    };
    const page: Page = {
      wide: 1120,
      high: 690,
      back: () => screen.close(),
      build(panel) {
        title(panel, story(name));
        resources(panel, [{ label: t('sign.echoesLabel'), value: g.player.echoes, hot: true, mark: 'echo' }]);
        const { split, list } = columns(panel);
        for (const id of wares) {
          const left = stockLeft(g, id);
          const ok = canBuy(g, id);
          const room = hasRoom(g, id);
          const why = left === 0 ? t('shop.soldOut') : !room ? t('shop.noRoom') : t('shop.noEchoes');
          const c = carried(g, id);
          const b = option(list, nameOf(id), () => (buy(g, id), screen.pulse?.(), page.redraw?.()), ok, why);
          if (left) beside(b, t('shop.left', { n: left }));
          pictured(b, icon(id));
          if (c) chips(b, [{ text: t(`shop.carried.${isSalt(id) ? 'salt' : isBladeOil(id) ? 'bladeOil' : isLanternOil(id) ? 'oil' : (id as 'oil' | 'rounds' | 'silver' | 'vial')}`, { have: c.have, most: c.most }), tone: 'dim' }]);
          if (left === 0) price(b, t('shop.soldOutChip'), 'max');
          else if (!room) price(b, t('shop.noRoomChip'), 'no');
          else price(b, t('sign.echoes', { n: grouped(priceOf(g, id)) }), ok ? 'ok' : 'no');
          tagInspect(b, specFor(id));
        }
        if (wares.length) createInspector(split, list, specFor(wares[0]), false, true);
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
