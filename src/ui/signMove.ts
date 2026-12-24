/**
 * The Elder Sign's Arms tab, moving reinforcement: a weapon with levels set into it opens a page of the other weapons,
 * each of which can be given one of them or all it has room for (systems/arms.ts `moveLevels`). Whole, nothing lost or made, but
 * paid for in Echoes (round 61: it was free, and a bare weapon was always better set up by a move than by stones, which went
 * unspent): each level costs `REINFORCE.moveEchoes` Echoes for each star-stone it would cost to set in afresh, so the stones a boss
 * leaves are best set into the weapon they are for.
 */

import { story, t } from '../core/i18n';
import { REINFORCE } from '../data/tuning';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { affordableMoves, movable, moveCost, moveLevels, moveShards } from '../systems/arms';
import type { Game } from '../systems/components';
import { price, resources } from './menuChips';
import { elderAstrolabeSvg } from './menuFx';
import { button, el, footer, heading, option, title, type Page } from './menuKit';

const named = (g: Game, id: WeaponId): string => `${story(WEAPONS[id].name)} +${g.player.reinforced[id]}`;

/** The weapons that have levels to give, and someone to give them to. */
const givers = (g: Game): WeaponId[] => g.player.arms.filter((from) => g.player.arms.some((to) => movable(g, from, to) > 0));

/** The section of the tab: one line for each weapon that can give. Nothing at all with fewer than two weapons or no levels set. */
export function moveSection(panel: HTMLElement, g: Game, pick: (from: WeaponId) => void): void {
  const from = givers(g);
  if (!from.length) {
    if (g.player.arms.length > 1) el(panel, 'div', t('move.none'), 'opacity:.56;font-style:italic;margin:10px 14px 0;font-size:13px');
    return;
  }
  heading(panel, t('move.heading')).style.margin = '12px 14px 4px';
  for (const id of from) button(panel, `${named(g, id)}  ›`, () => pick(id), true, t('move.giver'));
}

/** The page for one weapon's levels: where each may go. `back` returns to the tab, which is drawn again. */
export function movePage(g: Game, from: WeaponId, back: () => void): Page {
  const page: Page = {
    back,
    wide: 700,
    build(p) {
      const astro = el(p, 'div');
      astro.className = 'sanctuary-astrolabe';
      astro.dataset.pin = '';
      astro.innerHTML = elderAstrolabeSvg(120);
      title(p, t('move.title', { name: `${story(WEAPONS[from].name).toUpperCase()} +${g.player.reinforced[from]}` }));
      resources(p, [{ label: t('sign.echoesLabel'), value: g.player.echoes, hot: true }, { label: t('sign.stonesLabel'), value: g.player.stones }]);
      const left = (): void => (g.player.reinforced[from] > 0 && givers(g).includes(from) ? redraw() : back());
      const redraw = (): void => page.redraw?.();
      for (const to of g.player.arms) {
        const room = movable(g, from, to);
        if (to === from) continue;
        const [now, full] = [g.player.reinforced[to], g.player.reinforced[to] >= REINFORCE.max];
        const label = `${story(WEAPONS[to].name)} +${now}${full ? t('move.full') : ''}`;
        heading(p, label).style.margin = '14px 14px 4px';
        for (const n of room > 1 ? [1, room] : room > 0 ? [1] : []) {
          const [cost, shards] = [moveCost(g, to, n), moveShards(g, from, to, n)]; // (2026-11-29: a level made past a fifth asks its shard)
          const ok = affordableMoves(g, from, to, n) === n;
          const want = shards > g.player.shards ? t('sign.noShards', { have: g.player.shards }) : t('move.noEchoes', { cost, have: g.player.echoes });
          const b = option(p, n === 1 ? t('move.one', { a: now, b: now + 1 }) : t('move.many', { n, a: now, b: now + n }), () => (moveLevels(g, from, to, n), left()), ok, want);
          price(b, shards > 0 ? `${t('sign.echoes', { n: cost })} · ${t('sign.shardPrice', { n: shards })}` : t('sign.echoes', { n: cost }), ok ? 'ok' : 'no');
        }
      }
      footer(p, '', back);
    },
  };
  return page;
}
