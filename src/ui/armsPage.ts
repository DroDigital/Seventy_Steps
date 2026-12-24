/**
 * Arms (playtest round 4, Obsidian Veil editorial split): owned weapons, sidearm, relics, and keepsakes
 * on the left paired with a live right-hand stat & lore inspector (`createInspector`), unboxed NEW dots,
 * and clean zero-clutter footer.
 */

import { story, t } from '../core/i18n';
import { PLAYER_MOVES } from '../data/moves';
import { getRegion } from '../data/regions';
import { RELICS, RELIC_IDS } from '../data/relics';
import { GUN, REINFORCE, SIM } from '../data/tuning';
import { WEAPON_IDS, WEAPON_WHERE, WEAPONS, type WeaponDef } from '../data/weapons';
import { edgeAt, equip } from '../systems/arms';
import type { Game } from '../systems/components';
import { clearNew, isNew } from '../systems/finds';
import { falloff, gunEdge } from '../systems/gun';
import { hasKeepsake, keepsakes, keepsakeText, placedKeepsakes } from '../systems/keepsakes';
import { might } from '../systems/levels';
import { owned, relicEffects, slotsOf } from '../systems/relics';
import { keepsakeGlyph } from './keepsakeGlyphs';
import { chips } from './menuChips';
import { elderAstrolabeSvg } from './menuFx';
import { button, el, footer, heading, title, type Page } from './menuKit';
import { relicGlyph } from './relicGlyphs';
import { BAR_COLOR, createInspector, tagInspect, type InspectSpec } from './signInspector';
import { effectChips } from './signRelics';
import { unfoundGlyph, weaponGlyph } from './weaponGlyphs';

/** A weapon's numbers: its first light and heavy blows (times `k`, the Might bonus), how soon the light one lands, its reach and cost. */
export function weaponStats(w: WeaponDef, k = 1): string {
  const [light, heavy] = [w.moves.light1, w.moves.heavy1];
  const dmg = (m: typeof light): number => Math.round((m?.hit?.damage ?? 0) * k);
  const lands = ((light?.hit?.window[0] ?? 0) / SIM.hz).toFixed(2);
  return t('arms.stats', { light: dmg(light), heavy: dmg(heavy), lands, reach: (light?.hit?.reach ?? 0).toFixed(1), stamina: light?.stamina ?? 0 });
}

function addNewDot(b: HTMLButtonElement): void {
  b.classList.add('sub-row-flex');
  el(b, 'span', t('arms.new')).className = 'new-dot';
}

export function armsPage(g: Game, back: () => void, show: (p: Page) => void): Page {
  const page: Page = {
    back,
    wide: 820,
    build(p) {
      const astro = el(p, 'div');
      astro.className = 'sanctuary-astrolabe';
      astro.dataset.pin = '';
      astro.innerHTML = elderAstrolabeSvg(124);
      title(p, t('arms.title'));

      const split = el(p, 'div');
      split.className = 'sanctuary-split';
      const list = el(split, 'div');

      const m = might(g, g.player.id);
      const specForWeapon = (id: (typeof WEAPON_IDS)[number]): InspectSpec => {
        const w = WEAPONS[id];
        const lvl = g.player.reinforced[id];
        const k = m * edgeAt(lvl);
        const light = Math.round((w.moves.light1?.hit?.damage ?? 0) * k);
        const heavy = Math.round((w.moves.heavy1?.hit?.damage ?? 0) * k);
        const maxK = m * edgeAt(REINFORCE.max);
        return {
          kicker: t('arms.melee', { n: g.player.arms.length, of: WEAPON_IDS.length }),
          title: `${story(w.name)}${lvl ? ` +${lvl}` : ''}`,
          subtitle: id === g.player.weapon ? t('arms.inHand').replace(/^\s*·\s*/, '') : undefined,
          bars: [
            { label: 'Light', before: light, after: light, max: Math.max(light, Math.round((w.moves.light1?.hit?.damage ?? 1) * maxK)), color: BAR_COLOR.might },
            { label: 'Heavy', before: heavy, after: heavy, max: Math.max(heavy, Math.round((w.moves.heavy1?.hit?.damage ?? 1) * maxK)), color: BAR_COLOR.health },
          ],
          note: `${story(w.note)}\n${weaponStats(w, k)}`,
        };
      };

      heading(list, t('arms.melee', { n: g.player.arms.length, of: WEAPON_IDS.length })).style.margin = '0 0 4px';
      for (const id of WEAPON_IDS) {
        if (!g.player.arms.includes(id)) {
          const where = id === 'cane' ? '' : story(WEAPON_WHERE[id]);
          const sealed = button(list, t('arms.unfound'), () => undefined, true, '', where);
          sealed.prepend(unfoundGlyph());
          sealed.style.opacity = '.58';
          tagInspect(sealed, { kicker: t('arms.title'), title: t('arms.unfound'), note: where });
          continue;
        }
        const w = WEAPONS[id];
        const level = g.player.reinforced[id];
        const b = button(list, `${story(w.name)}${level ? ` +${level}` : ''}${id === g.player.weapon ? t('arms.inHand') : ''}`, () => {
          equip(g, id);
          show(page);
        });
        b.prepend(weaponGlyph(id));
        if (isNew(g, 'weapon', id)) addNewDot(b);
        tagInspect(b, specForWeapon(id));
      }

      heading(list, t('arms.sidearm')).style.margin = '14px 0 4px';
      const shot = Math.round(PLAYER_MOVES.shoot.shot.damage * m * gunEdge(g.player.gun));
      const shotMax = Math.round(PLAYER_MOVES.shoot.shot.damage * m * gunEdge(GUN.level.max));
      const left = (d: number): number => Math.round(100 * falloff(d, g.player.gun));
      const gunBtn = button(list, t('arms.gun', { level: g.player.gun ? ` +${g.player.gun}` : '', ammo: g.player.ammo, chamber: GUN.chamber, spare: g.player.rounds }), () => undefined);
      tagInspect(gunBtn, {
        kicker: t('arms.sidearm'),
        title: `${t('sign.revolver')}${g.player.gun ? ` +${g.player.gun}` : ''}`,
        bars: [
          { label: t('sign.revolver'), before: shot, after: shot, max: Math.max(shot, shotMax), color: BAR_COLOR.might },
          { label: 'Reach', before: GUN.reach.near + g.player.gun * GUN.level.reach, after: GUN.reach.near + g.player.gun * GUN.level.reach, max: GUN.reach.near + GUN.level.max * GUN.level.reach, color: BAR_COLOR.sanity, suffix: ' m' },
        ],
        note: t('arms.falloff', { shot, a: left(6), b: left(9), c: left(12) }),
      });

      const [found, slots] = [owned(g), slotsOf(g)];
      heading(list, t('arms.relics', { n: found.length, of: RELIC_IDS.length, worn: slots.filter(Boolean).length, slots: slots.length })).style.margin = '14px 0 4px';
      for (const id of found) {
        const at = slots.indexOf(id);
        const b = button(list, `${story(RELICS[id].name)}${at >= 0 ? t('arms.worn') : t('arms.kept')}`, () => undefined);
        b.prepend(relicGlyph(id));
        if (isNew(g, 'relic', id)) addNewDot(b);
        effectChips(b, id);
        tagInspect(b, {
          kicker: t('sign.tab.relics'),
          title: story(RELICS[id].name),
          subtitle: at >= 0 ? t('arms.wornNote') : t('arms.keptNote'),
          chips: relicEffects(id).map((e) => ({ text: e.text, tone: e.good ? 'good' : 'bad' })),
          note: story(RELICS[id].note),
        });
      }
      const unfound = RELIC_IDS.length - found.length;
      if (unfound > 0) el(list, 'div', unfound === 1 ? t('arms.oneMore') : t('arms.more', { n: unfound }), 'padding:4px 14px 0;opacity:.62;font-style:italic;font-size:13px');

      const placed = placedKeepsakes();
      if (placed.length) {
        heading(list, t('arms.keepsakes', { n: keepsakes(g).length, of: placed.length })).style.margin = '14px 0 4px';
        for (const { id, region } of placed) {
          const k = keepsakeText(id);
          const held = hasKeepsake(g, id);
          const where = t('arms.keepWhere', { region: story(getRegion(region)?.name ?? region) });
          const b = button(list, held ? k.name : t('arms.unfound'), () => undefined);
          b.prepend(held ? keepsakeGlyph(id) : unfoundGlyph());
          if (!held) b.style.opacity = '.58';
          else if (isNew(g, 'keepsake', id)) addNewDot(b);
          chips(b, [{ text: k.gift, tone: held ? 'good' : 'dim' }]);
          tagInspect(b, {
            kicker: t('find.keepsake'),
            title: held ? k.name : t('arms.unfound'),
            chips: [{ text: k.gift, tone: held ? 'good' : 'dim' }],
            note: held ? `${k.note}\n${t('arms.keepHeld')}` : where,
          });
        }
      }

      createInspector(split, list, specForWeapon(g.player.weapon));
      clearNew(g); // seen now: the pause menu's mark on Arms is gone
      footer(p, '', back);
    },
  };
  return page;
}
