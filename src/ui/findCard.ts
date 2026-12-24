/**
 * The card for what has come into the investigator's hands (round 60; drawn anew on 2026-12-23): it opens over the held world with the
 * thing itself turning in the light before the astrolabe, its name, where it came from, what it does in figures, and what to do with it.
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
import { item, picture, type ShowId } from './leafArt';
import type { Chip } from './menuChips';
import { elderAstrolabeSvg } from './menuFx';
import { button, createScreen, footer, menuOpen, title, type Page } from './menuKit';
import { box, el } from './menuParts';

export interface FindCard {
  readonly open: boolean;
  /** Opens the next card waiting, if the investigator is free and it has waited its moment. */
  update(): void;
}

type Found = GameEvents['Found'];

const NUMERALS = ['I', 'II', 'III'];

const SIZE = { wide: 940, high: 486 } as const;

/** The card's body: the thing itself at the left, before the astrolabe; at the right what kind of find it is, its name and where it was, what is said of it, its figures, and what to do with it (returned: where the choices go). */
function card(panel: HTMLElement, kind: string, id: ShowId, name: string, from: string, note: string, figures: readonly Chip[], more = ''): HTMLElement {
  const body = box(panel, 'found');
  const art = picture(body, item(id));
  const astro = box(art, 'sanctuary-astrolabe');
  astro.innerHTML = elderAstrolabeSvg(330);
  const words = box(body, 'words');
  title(words, name, { kicker: kind, plain: true, small: true });
  if (from) box(words, 'under', from);
  box(words, 'prose', note);
  if (figures.length) {
    const row = box(words, 'row-chips');
    for (const c of figures) el(row, 'span', c.text).className = c.tone ?? '';
  }
  if (more) box(words, 'fine', more);
  return box(words, 'does');
}

export function createFindCard(g: Game, busy: () => boolean = () => false): FindCard {
  const screen = createScreen(4, '#050506cc');
  const queue: (Found & { at: number })[] = [];
  g.events.on('Found', (f) => void queue.push({ ...f, at: performance.now() }));

  const weaponPage = (id: WeaponId, from: string | undefined): Page => {
    const w = WEAPONS[id];
    return {
      ...SIZE,
      back: () => screen.close(),
      build(panel) {
        const acts = card(panel, t('find.weapon'), id, story(w.name), from ? t('find.from', { name: story(from) }) : '', story(w.note), weaponFigureList(g, id), temperOf(id));
        button(acts, t('find.takeUp'), () => (equip(g, id), g.events.emit('Notice', { text: t('n.inHand', { name: story(w.name).toUpperCase() }) }), screen.close()));
        button(acts, t('find.keep'), () => screen.close());
        footer(panel, t('find.inHand', { hand: story(WEAPONS[g.player.weapon].name), n: g.player.arms.length, of: WEAPON_IDS.length }), () => screen.close());
      },
    };
  };

  const relicPage = (id: RelicId, from: string | undefined, worn: boolean): Page => {
    const r = RELICS[id];
    return {
      ...SIZE,
      back: () => screen.close(),
      build(panel) {
        const slots = slotsOf(g);
        const at = slots.indexOf(id);
        const acts = card(panel, t('find.relic'), id, story(r.name), from ? t('find.leftBy', { name: story(from) }) : '', story(r.note), relicEffects(id).map((e) => ({ text: e.text, tone: e.good ? 'good' : 'bad' })), at >= 0 ? t('find.wornIn', { n: NUMERALS[at]!, of: slots.length }) : t(slots.length > 2 ? 'find.fullThree' : 'find.full'));
        if (worn && at >= 0) {
          button(acts, t('find.keepWorn'), () => screen.close());
          button(acts, t('find.takeOff'), () => (wear(g, at, null), screen.close()));
        } else button(acts, t('find.understood'), () => screen.close());
        footer(panel, t(slots.length > 2 ? 'find.relicNoteThree' : 'find.relicNote', { n: owned(g).length, of: RELIC_IDS.length }), () => screen.close());
      },
    };
  };

  const keepsakePage = (id: KeepsakeId, from: string | undefined): Page => ({
    ...SIZE,
    back: () => screen.close(),
    build(panel) {
      const k = keepsakeText(id);
      button(card(panel, t('find.keepsake'), id, k.name, from ? t('find.keepsakeAt', { name: story(from) }) : '', k.note, [{ text: k.gift, tone: 'good' }]), t('find.understood'), () => screen.close());
      footer(panel, t('find.keepsakeNote', { n: keepsakes(g).length, of: placedKeepsakes().length }), () => screen.close());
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
