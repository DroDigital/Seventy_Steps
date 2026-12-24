/**
 * The card for what has come into the investigator's hands (round 60, Obsidian Veil styling):
 * opens over the held world with an astrolabe watermark, artifact emblem, stat chips, centered
 * editorial choices, and zero bottom disclaimer clutter.
 */

import type { KeepsakeId } from '../data/keepsakes';
import { RELICS, RELIC_IDS, type RelicId } from '../data/relics';
import { WEAPON_IDS, WEAPONS, type WeaponId } from '../data/weapons';
import { equip } from '../systems/arms';
import { story, t } from '../core/i18n';
import type { Game } from '../systems/components';
import { due, free, temperOf, weaponFigureList } from '../systems/finds';
import { keepsakes, keepsakeText, placedKeepsakes } from '../systems/keepsakes';
import type { GameEvents } from '../systems/gameEvents';
import { owned, relicEffects, slotsOf, wear } from '../systems/relics';
import { GOLD } from './hudKit';
import { chips } from './menuChips';
import { elderAstrolabeSvg } from './menuFx';
import { button, createScreen, el, footer, menuOpen, title, type Page } from './menuKit';
import { ACCENT, BRIGHT, INK } from './menuParts';
import { keepsakeGlyph } from './keepsakeGlyphs';
import { effectChips } from './signRelics';
import { relicGlyph } from './relicGlyphs';
import { weaponGlyph } from './weaponGlyphs';

export interface FindCard {
  readonly open: boolean;
  /** Opens the next card waiting, if the investigator is free and it has waited its moment. */
  update(): void;
}

type Found = GameEvents['Found'];

const NUMERALS = ['I', 'II', 'III'];

/** The card's head: astrolabe watermark, emblem, name large, and provenance. */
function head(panel: HTMLElement, mark: SVGSVGElement, name: string, from: string): void {
  const astro = el(panel, 'div');
  astro.className = 'sanctuary-astrolabe';
  astro.dataset.pin = '';
  astro.innerHTML = elderAstrolabeSvg(124);
  const row = el(panel, 'div', '', 'display:flex;align-items:center;justify-content:center;gap:6px;margin:6px 0 4px');
  mark.style.cssText += ';margin-right:10px;width:36px;height:36px';
  row.append(mark);
  el(row, 'div', name, `font-size:23px;letter-spacing:1.8px;color:${BRIGHT};-webkit-text-stroke:.24px currentColor`);
  if (from) el(panel, 'div', from, `text-align:center;color:${GOLD};font-size:12px;letter-spacing:1.2px;margin-bottom:4px`);
}

const sentence = (panel: HTMLElement, text: string, style = ''): HTMLElement => el(panel, 'div', text, `text-align:center;line-height:1.58;padding:0 16px;color:${INK}dc;${style}`);

export function createFindCard(g: Game, busy: () => boolean = () => false): FindCard {
  const screen = createScreen(4, '#050506cc');
  const queue: (Found & { at: number })[] = [];
  g.events.on('Found', (f) => void queue.push({ ...f, at: performance.now() }));

  const weaponPage = (id: WeaponId, from: string | undefined): Page => {
    const w = WEAPONS[id];
    return {
      wide: 640,
      back: () => screen.close(),
      build(panel) {
        title(panel, t('find.weapon'));
        head(panel, weaponGlyph(id, 40), story(w.name), from ? t('find.from', { name: story(from) }) : '');
        sentence(panel, story(w.note), 'font-style:italic;margin:6px 0 10px');
        chips(panel, weaponFigureList(g, id), 'justify-content:center;margin:0 14px 6px');
        const temper = temperOf(id);
        if (temper) sentence(panel, temper, `color:${INK}b5;font-size:13px`);
        const hand = story(WEAPONS[g.player.weapon].name);
        sentence(panel, t('find.inHand', { hand, n: g.player.arms.length, of: WEAPON_IDS.length }), `color:${INK}8c;font-size:12px;margin:10px 0 12px`);
        const acts = el(panel, 'div');
        acts.className = 'pause';
        button(acts, t('find.takeUp'), () => (equip(g, id), g.events.emit('Notice', { text: t('n.inHand', { name: story(w.name).toUpperCase() }) }), screen.close()));
        button(acts, t('find.keep'), () => screen.close());
        footer(panel, '', () => screen.close());
      },
    };
  };

  const relicPage = (id: RelicId, from: string | undefined, worn: boolean): Page => {
    const r = RELICS[id];
    return {
      wide: 640,
      back: () => screen.close(),
      build(panel) {
        title(panel, t('find.relic'));
        head(panel, relicGlyph(id), story(r.name), from ? t('find.leftBy', { name: story(from) }) : '');
        sentence(panel, story(r.note), 'font-style:italic;margin:6px 0 10px');
        if (relicEffects(id).length) effectChips(panel, id, 'justify-content:center;margin:0 14px 6px');
        const slots = slotsOf(g);
        const at = slots.indexOf(id);
        sentence(panel, at >= 0 ? t('find.wornIn', { n: NUMERALS[at]!, of: slots.length }) : t(slots.length > 2 ? 'find.fullThree' : 'find.full'), `color:${ACCENT};margin-top:8px`);
        sentence(panel, t(slots.length > 2 ? 'find.relicNoteThree' : 'find.relicNote', { n: owned(g).length, of: RELIC_IDS.length }), `color:${INK}8c;font-size:12px;margin:6px 0 12px`);
        const acts = el(panel, 'div');
        acts.className = 'pause';
        if (worn && at >= 0) {
          button(acts, t('find.keepWorn'), () => screen.close());
          button(acts, t('find.takeOff'), () => (wear(g, at, null), screen.close()));
        } else button(acts, t('find.understood'), () => screen.close());
        footer(panel, '', () => screen.close());
      },
    };
  };

  const keepsakePage = (id: KeepsakeId, from: string | undefined): Page => ({
    wide: 640,
    back: () => screen.close(),
    build(panel) {
      const k = keepsakeText(id);
      title(panel, t('find.keepsake'));
      head(panel, keepsakeGlyph(id, 40), k.name, from ? t('find.keepsakeAt', { name: story(from) }) : '');
      sentence(panel, k.note, 'font-style:italic;margin:6px 0 10px');
      chips(panel, [{ text: k.gift, tone: 'good' }], 'justify-content:center;margin:0 14px 6px');
      sentence(panel, t('find.keepsakeNote', { n: keepsakes(g).length, of: placedKeepsakes().length }), `color:${INK}8c;font-size:12px;margin:10px 0 12px`);
      const acts = el(panel, 'div');
      acts.className = 'pause';
      button(acts, t('find.understood'), () => screen.close());
      footer(panel, '', () => screen.close());
    },
  });

  return {
    get open() {
      return screen.open;
    },
    update() {
      if (screen.open || menuOpen() || busy() || !free(g)) return;
      const next = due(queue, performance.now());
      if (!next) return;
      queue.shift();
      screen.show(next.kind === 'weapon' ? weaponPage(next.id as WeaponId, next.from) : next.kind === 'keepsake' ? keepsakePage(next.id as KeepsakeId, next.from) : relicPage(next.id as RelicId, next.from, !!next.worn));
    },
  };
}
