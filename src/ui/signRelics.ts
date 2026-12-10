/**
 * The Elder Sign's Relics tab: the two slots and what each holds, and for each a page of the relics found to put in it
 * (systems/relics.ts). A relic worn in the other slot changes places with the one chosen; what is not worn does nothing.
 * Round 52: each relic's effects are figures, green for a gift and red for a price, in place of a paragraph of rules and a line of words.
 */

import { story, t } from '../core/i18n';
import { RELICS, type RelicId } from '../data/relics';
import type { Game } from '../systems/components';
import { clearNew } from '../systems/finds';
import { owned, relicEffects, slotsOf, wear } from '../systems/relics';
import { chips } from './menuChips';
import { elderAstrolabeSvg } from './menuFx';
import { button, el, footer, heading, title, type Page } from './menuKit';
import { relicGlyph } from './relicGlyphs';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';

const NUMERALS = ['I', 'II', 'III'];

/** A relic's effects as coloured figures. */
export const effectChips = (parent: HTMLElement, id: RelicId, style = ''): void =>
  chips(parent, relicEffects(id).map((e) => ({ text: e.text, tone: e.good ? 'good' : 'bad' })), style);

const relicSpec = (kicker: string, id: RelicId): InspectSpec => ({
  kicker,
  title: story(RELICS[id].name),
  chips: relicEffects(id).map((e) => ({ text: e.text, tone: e.good ? 'good' : 'bad' })),
  note: story(RELICS[id].note),
});

/** The tab's body: a line to choose for each slot, and what is kept besides. `pick` opens the page for a slot. */
export function relicsTab(panel: HTMLElement, g: Game, pick: (slot: number) => void): void {
  const [found, slots] = [owned(g), slotsOf(g)];
  clearNew(g, 'relic'); // looked at, here at the Elder Sign where they are changed (round 60)
  heading(panel, t('relic.worn', { n: slots.filter(Boolean).length, of: slots.length })).style.marginTop = '0';
  slots.forEach((id, slot) => {
    const b = button(panel, t('relic.slot', { n: NUMERALS[slot]!, name: id ? story(RELICS[id].name) : t('relic.empty') }), () => pick(slot), true, id ? story(RELICS[id].note) : t('relic.nothingHere'));
    if (id) {
      effectChips(b, id);
      b.prepend(relicGlyph(id));
      tagInspect(b, relicSpec(t('relic.title', { n: NUMERALS[slot]! }), id));
    } else {
      tagInspect(b, {
        kicker: t('relic.title', { n: NUMERALS[slot]! }),
        title: t('relic.empty'),
        note: t('relic.nothingHere'),
      });
    }
  });
  const kept = found.filter((id) => !slots.includes(id));
  if (kept.length) el(panel, 'div', t('relic.kept', { list: kept.map((id) => story(RELICS[id].name)).join(', ') }), 'opacity:.66;font-size:12.5px;line-height:1.5;padding:8px 14px 0');
  if (!found.length) el(panel, 'div', t('relic.none'), 'opacity:.66;font-style:italic;padding:8px 14px 0;font-size:13px');
}

/** The page for one slot: nothing, or any relic found, paired with a live Relic Inspector. */
export function slotPage(g: Game, slot: number, back: () => void): Page {
  const page: Page = {
    back,
    wide: 760,
    build(p) {
      const astro = el(p, 'div');
      astro.className = 'sanctuary-astrolabe';
      astro.dataset.pin = '';
      astro.innerHTML = elderAstrolabeSvg(120);
      const kicker = t('relic.title', { n: NUMERALS[slot]! });
      title(p, kicker);
      const split = el(p, 'div');
      split.className = 'sanctuary-split';
      const list = el(split, 'div');
      const slots = slotsOf(g);
      const choose = (id: Parameters<typeof wear>[2]): void => void (wear(g, slot, id), back());
      const emptySpec: InspectSpec = { kicker, title: t('relic.wearNothing'), note: t('relic.takeOff') };
      const noneBtn = button(list, `${t('relic.wearNothing')}${slots[slot] === null ? t('relic.asItIs') : ''}`, () => choose(null));
      tagInspect(noneBtn, emptySpec);
      const all = owned(g);
      for (const id of all) {
        const at = slots.indexOf(id);
        const here = at === slot ? t('relic.wornHere') : at >= 0 ? t('relic.wornIn', { n: NUMERALS[at]! }) : '';
        const b = button(list, `${story(RELICS[id].name)}${here}`, () => choose(id));
        effectChips(b, id);
        b.prepend(relicGlyph(id));
        tagInspect(b, relicSpec(kicker, id));
      }
      const firstId = slots[slot] ?? all[0] ?? null;
      createInspector(split, list, firstId ? relicSpec(kicker, firstId) : emptySpec);
      footer(p, '', back);
    },
  };
  return page;
}
