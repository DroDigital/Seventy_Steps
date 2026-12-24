/**
 * The Elder Sign's Arms tab, moving reinforcement: a weapon with levels set into it opens a page of the other weapons,
 * each of which can be given one of them or all it has room for (systems/arms.ts `moveLevels`). Whole, nothing lost or made, but
 * paid for in Echoes (round 61: it was free, and a bare weapon was always better set up by a move than by stones, which went
 * unspent): each level costs `REINFORCE.moveEchoes` Echoes for each star-stone it would cost to set in afresh, so the stones a boss
 * leaves are best set into the weapon they are for.
 */

import { grouped, story, t } from '../core/i18n';
import { REINFORCE } from '../data/tuning';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { affordableMoves, movable, moveCost, moveLevels, moveShards } from '../systems/arms';
import type { Game } from '../systems/components';
import { icon, item } from './leafArt';
import { count, price, resources } from './menuChips';
import { button, footer, heading, option, title, type Page } from './menuKit';
import { box, columns, pictured } from './menuParts';
import { createInspector, tagInspect, weaponInspect } from './signInspector';

const named = (g: Game, id: WeaponId): string => `${story(WEAPONS[id].name)} +${g.player.reinforced[id]}`;

/** The weapons that have levels to give, and someone to give them to. */
const givers = (g: Game): WeaponId[] => g.player.arms.filter((from) => g.player.arms.some((to) => movable(g, from, to) > 0));

/** The section of the tab: one line for each weapon that can give. Nothing at all with fewer than two weapons or no levels set. */
export function moveSection(panel: HTMLElement, g: Game, pick: (from: WeaponId) => void): void {
  const from = givers(g);
  if (!from.length) {
    if (g.player.arms.length > 1) box(panel, 'fine', t('move.none')).style.marginTop = '14px';
    return;
  }
  heading(panel, t('move.heading'));
  for (const id of from) {
    const b = button(panel, story(WEAPONS[id].name), () => pick(id), true, t('move.giver'));
    count(b, `+${g.player.reinforced[id]}`);
    pictured(b, icon(id));
    box(b, 'go', '›', 'span');
    tagInspect(b, { ...weaponInspect(g, id, g.player.reinforced[id], false), kicker: t('move.heading') });
  }
}

/** The page for one weapon's levels: where each may go. `back` returns to the tab, which is drawn again. */
export function movePage(g: Game, from: WeaponId, back: () => void): Page {
  const page: Page = {
    back,
    wide: 1120,
    high: 690,
    build(p) {
      title(p, named(g, from), { kicker: t('move.heading') });
      resources(p, [{ label: t('sign.echoesLabel'), value: g.player.echoes, hot: true, mark: 'echo' }, { label: t('sign.shardsLabel'), value: g.player.shards, mark: 'shard' }]);
      const left = (): void => (g.player.reinforced[from] > 0 && givers(g).includes(from) ? redraw() : back());
      const redraw = (): void => page.redraw?.();
      const { split, list } = columns(p);
      const others = g.player.arms.filter((to) => to !== from);
      for (const to of others) {
        const room = movable(g, from, to);
        const [now, full] = [g.player.reinforced[to], g.player.reinforced[to] >= REINFORCE.max];
        heading(list, `${story(WEAPONS[to].name)} +${now}${full ? t('move.full').replace(/^\s+/u, '  ') : ''}`);
        for (const n of room > 1 ? [1, room] : room > 0 ? [1] : []) {
          const [cost, shards] = [moveCost(g, to, n), moveShards(g, from, to, n)]; // (2026-11-29: a level made past a fifth asks its shard)
          const ok = affordableMoves(g, from, to, n) === n;
          const want = shards > g.player.shards ? t('sign.noShards', { have: g.player.shards }) : t('move.noEchoes', { cost: grouped(cost), have: grouped(g.player.echoes) });
          const b = option(list, n === 1 ? t('move.one', { a: now, b: now + 1 }) : t('move.many', { n, a: now, b: now + n }), () => (moveLevels(g, from, to, n), left()), ok, want);
          pictured(b, icon(to));
          price(b, shards > 0 ? `${t('sign.echoes', { n: grouped(cost) })} · ${t('sign.shardPrice', { n: shards })}` : t('sign.echoes', { n: grouped(cost) }), ok ? 'ok' : 'no');
          tagInspect(b, { ...weaponInspect(g, to, now, true, now + n), kicker: t('move.heading') });
        }
      }
      createInspector(split, list, { kicker: t('move.heading'), title: named(g, from), art: item(from), note: t('move.giver') });
      footer(p, '', back);
    },
  };
  return page;
}
