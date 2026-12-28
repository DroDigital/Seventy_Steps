/**
 * Arms (playtest round 4; drawn anew on 2026-12-23): what the investigator carries, in three tabs. The weapons and the revolver, each with its
 * picture, the one chosen turning in the light beside the list with its blows measured against the one in hand; and the relics and the
 * keepsakes as a collection, a picture for each, those not found yet only a shape and the rumour of where they lie. A tab opened is looked at:
 * its NEW marks are gone when it is next seen, and with the last of them the pause menu's.
 */

import { grouped, story, t } from '../core/i18n';
import { PLAYER_MOVES } from '../data/moves';
import { getRegion } from '../data/regions';
import { RELICS, RELIC_IDS, type RelicId } from '../data/relics';
import { GUN, REINFORCE } from '../data/tuning';
import { WEAPON_IDS, WEAPON_WHERE, WEAPONS, type WeaponId } from '../data/weapons';
import { edgeAt, equip } from '../systems/arms';
import type { Game } from '../systems/components';
import { clearNew, isNew, keenWords, temperOf, weaponFigureList, weaponFigures } from '../systems/finds';
import { falloff, gunEdge } from '../systems/gun';
import { hasKeepsake, keepsakes, keepsakeText, placedKeepsakes } from '../systems/keepsakes';
import { might } from '../systems/levels';
import { owned, relicEffects, slotsOf } from '../systems/relics';
import { icon, item } from './leafArt';
import { chips, count, resources } from './menuChips';
import { button, footer, heading, tabs, title, type Page } from './menuKit';
import { box, columns, pictured, tile, tiles } from './menuParts';
import { BAR_COLOR, createInspector, tagInspect, type InspectSpec } from './signInspector';

const KINDS = ['weapon', 'relic', 'keepsake'] as const;

const bare = (text: string): string => text.replace(/^[\s·]+/u, ''); // a mark after a name, without the dot that parted them on one line

function newDot(b: HTMLElement): void {
  box(b, 'new-dot', t('arms.new'), 'span');
}

/** A weapon's leaf: its blows against those of the one in hand, how soon it lands, how far it reaches and what it costs. */
function weaponLeaf(g: Game, id: WeaponId): InspectSpec {
  const w = WEAPONS[id];
  const [own, hand] = [weaponFigures(g, id), weaponFigures(g, g.player.weapon)];
  const [level, held] = [g.player.reinforced[id], id === g.player.weapon];
  const most = (blow: number): number => Math.max(...g.player.arms.map((a) => (blow ? weaponFigures(g, a).heavy : weaponFigures(g, a).light)), Math.round((w.moves[blow ? 'heavy1' : 'light1']?.hit?.damage ?? 1) * might(g, g.player.id) * edgeAt(REINFORCE.max)));
  return {
    kicker: held ? t('arms.held') : t('arms.carried'),
    title: `${story(w.name)}${level ? ` +${level}` : ''}`,
    art: item(id),
    bars: [
      { label: t('arms.light'), before: hand.light, after: own.light, max: most(0), color: BAR_COLOR.might },
      { label: t('arms.heavy'), before: hand.heavy, after: own.heavy, max: most(1), color: BAR_COLOR.health },
    ],
    chips: weaponFigureList(g, id).slice(2),
    note: [story(w.note), temperOf(id)].filter(Boolean).join('\n'),
  };
}

function gunLeaf(g: Game): InspectSpec {
  const shot = (n: number): number => Math.round(PLAYER_MOVES.shoot.shot.damage * might(g, g.player.id) * gunEdge(n));
  const reach = (n: number): number => GUN.reach.near + n * GUN.level.reach;
  const left = (d: number): number => Math.round(100 * falloff(d, g.player.gun));
  const now = g.player.gun;
  return {
    kicker: t('arms.sidearm'),
    title: `${t('sign.revolver')}${now ? ` +${now}` : ''}`,
    art: item('gun'),
    bars: [
      { label: t('arms.shot'), before: shot(now), after: shot(now), max: shot(GUN.level.max), color: BAR_COLOR.might },
      { label: t('arms.reach'), before: reach(now), after: reach(now), max: reach(GUN.level.max), color: BAR_COLOR.sanity, suffix: ' m' },
    ],
    chips: [{ text: keenWords(GUN.keen), tone: 'dim' }, { text: t('arms.silverWeight', { weight: grouped(GUN.silver.weight, 1), horror: grouped(1 + (GUN.silver.weight - 1) * GUN.silver.horror, 1) }), tone: 'dim' }],
    note: t('arms.falloff', { shot: shot(now), a: left(6), b: left(9), c: left(12) }),
  };
}

export function armsPage(g: Game, back: () => void, show: (p: Page) => void): Page {
  let tab = Math.max(0, KINDS.findIndex((k) => (k === 'weapon' ? WEAPON_IDS : k === 'relic' ? RELIC_IDS : placedKeepsakes().map((p) => p.id)).some((id) => isNew(g, k, id)))); // what was found lately is opened on

  /** What the leaf shows while the tab itself is the chosen line: the first thing of it. */
  let first: InspectSpec | undefined;

  function weapons(list: HTMLElement): void {
    heading(list, t('arms.melee', { n: g.player.arms.length, of: WEAPON_IDS.length }));
    for (const id of WEAPON_IDS) {
      if (!g.player.arms.includes(id)) {
        const where = id === 'cane' ? '' : story(WEAPON_WHERE[id]);
        const sealed = button(list, t('arms.unfound'), () => undefined, true, '', where);
        sealed.classList.add('off');
        pictured(sealed, icon(id, true));
        tagInspect(sealed, { kicker: t('arms.unfound'), title: '', art: item(id, true), note: where });
        continue;
      }
      const [level, own] = [g.player.reinforced[id], weaponFigures(g, id)];
      const b = button(list, story(WEAPONS[id].name), () => {
        equip(g, id);
        show(page);
      });
      if (level) count(b, `+${level}`);
      pictured(b, icon(id));
      chips(b, [{ text: t('fig.light', { n: own.light }), tone: 'dim' }, { text: t('fig.heavy', { n: own.heavy }), tone: 'dim' }]);
      if (isNew(g, 'weapon', id)) newDot(b);
      else if (id === g.player.weapon) box(b, 'held', bare(t('arms.inHand')), 'span');
      tagInspect(b, weaponLeaf(g, id));
    }
    heading(list, t('arms.sidearm'));
    const gun = button(list, t('sign.revolver'), () => undefined);
    if (g.player.gun) count(gun, `+${g.player.gun}`);
    pictured(gun, icon('gun'));
    const { ammo, rounds, silver, silvered } = g.player;
    chips(gun, [{ text: t(silvered ? 'arms.loadedSilver' : 'arms.loaded', { ammo, chamber: GUN.chamber, spare: rounds }), tone: 'dim' }, ...(silver > 0 || silvered ? [{ text: t('arms.silver', { n: silver }), tone: 'dim' as const }] : [])]);
    tagInspect(gun, gunLeaf(g));
    first = weaponLeaf(g, g.player.weapon);
  }

  function relics(list: HTMLElement): void {
    const [found, slots] = [owned(g), slotsOf(g)];
    heading(list, t('arms.relics', { n: found.length, of: RELIC_IDS.length, worn: slots.filter(Boolean).length, slots: slots.length }));
    const grid = tiles(list);
    const leaf = (id: RelicId): InspectSpec => (found.includes(id)
      ? { kicker: slots.includes(id) ? t('arms.wornNote') : t('arms.keptNote'), title: story(RELICS[id].name), art: item(id), chips: relicEffects(id).map((e) => ({ text: e.text, tone: e.good ? 'good' : 'bad' })), note: story(RELICS[id].note) }
      : { kicker: t('arms.unfound'), title: '', art: item(id, true), note: t('relic.none') });
    for (const id of [...found, ...RELIC_IDS.filter((r) => !found.includes(r))]) {
      const has = found.includes(id);
      const b = tile(grid, icon(id, !has, 74), has ? story(RELICS[id].name) : '?', () => undefined);
      if (!has) b.classList.add('off');
      if (slots.includes(id)) box(b, 'worn', '', 'i');
      if (isNew(g, 'relic', id)) newDot(b);
      tagInspect(b, leaf(id));
      first ??= leaf(id);
    }
    box(list, 'fine', t(slots.length > 2 ? 'arms.threeWorn' : 'arms.twoWorn')).style.marginTop = '10px';
  }

  function kept(list: HTMLElement): void {
    const placed = placedKeepsakes();
    heading(list, t('arms.keepsakes', { n: keepsakes(g).length, of: placed.length }));
    const grid = tiles(list);
    for (const { id, region } of [...placed].sort((a, b) => Number(hasKeepsake(g, b.id)) - Number(hasKeepsake(g, a.id)))) {
      const [k, has] = [keepsakeText(id), hasKeepsake(g, id)];
      const b = tile(grid, icon(id, !has, 74), has ? k.name : '?', () => undefined);
      if (!has) b.classList.add('off');
      else if (isNew(g, 'keepsake', id)) newDot(b);
      const spec: InspectSpec = has
        ? { kicker: t('arms.keepHeld'), title: k.name, art: item(id), chips: [{ text: k.gift, tone: 'good' }], note: k.note }
        : { kicker: t('arms.unfound'), title: '', art: item(id, true), chips: [{ text: k.gift, tone: 'dim' }], note: t('arms.keepWhere', { region: story(getRegion(region)?.name ?? region) }) };
      tagInspect(b, spec);
      first ??= spec;
    }
    box(list, 'fine', t('arms.keepLie')).style.marginTop = '10px';
  }

  const page: Page = {
    back,
    wide: 1120,
    high: 690,
    build(p) {
      title(p, t('arms.title'));
      const placed = placedKeepsakes();
      resources(p, [
        { label: t('sign.tab.weapons'), value: `${g.player.arms.length} / ${WEAPON_IDS.length}`, hot: tab === 0, mark: 'blade' },
        { label: t('sign.tab.relics'), value: `${owned(g).length} / ${RELIC_IDS.length}`, hot: tab === 1, mark: 'relic' },
        ...(placed.length ? [{ label: t('arms.tab.keepsakes'), value: `${keepsakes(g).length} / ${placed.length}`, hot: tab === 2, mark: 'keepsake' as const }] : []),
      ]);
      tabs(p, [t('sign.tab.weapons'), t('sign.tab.relics'), ...(placed.length ? [t('arms.tab.keepsakes')] : [])], tab, (i) => ((tab = i), page.redraw?.()), page);
      const { split, list } = columns(p);
      first = undefined;
      [weapons, relics, kept][tab]!(list);
      createInspector(split, list, first ?? { kicker: '', title: '' }, false, true);
      clearNew(g, KINDS[tab]!); // looked at: with the last of them the pause menu's mark on Arms is gone
      footer(p, '', back);
    },
  };
  return page;
}
