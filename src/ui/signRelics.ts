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
import { icon, item, mark } from './leafArt';
import { chips } from './menuChips';
import { button, footer, heading, title, type Page } from './menuKit';
import { box, columns, pictured } from './menuParts';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';

const NUMERALS = ['I', 'II', 'III'];

/** A relic's effects as coloured figures. */
export const effectChips = (parent: HTMLElement, id: RelicId, style = ''): void =>
  chips(parent, relicEffects(id).map((e) => ({ text: e.text, tone: e.good ? 'good' : 'bad' })), style);

export const relicSpec = (kicker: string, id: RelicId): InspectSpec => ({
  kicker,
  title: story(RELICS[id].name),
  art: item(id),
  chips: relicEffects(id).map((e) => ({ text: e.text, tone: e.good ? 'good' : 'bad' })),
  note: story(RELICS[id].note),
});

/** The tab's body: a line to choose for each slot, and what is kept besides. `pick` opens the page for a slot. */
export function relicsTab(panel: HTMLElement, g: Game, pick: (slot: number, id?: RelicId) => void): void {
  const [found, slots] = [owned(g), slotsOf(g)];
  clearNew(g, 'relic'); // looked at, here at the Elder Sign where they are changed (round 60)
  heading(panel, t('relic.worn', { n: slots.filter(Boolean).length, of: slots.length }));
  slots.forEach((id, slot) => {
    const kicker = t('relic.title', { n: NUMERALS[slot]! });
    const b = button(panel, id ? story(RELICS[id].name) : t('relic.empty'), () => pick(slot), true, id ? '' : t('relic.nothingHere'));
    if (!id) b.classList.add('dim');
    pictured(b, id ? icon(id) : mark('relic'));
    if (id) effectChips(b, id);
    box(b, 'go', '›', 'span');
    tagInspect(b, id ? relicSpec(kicker, id) : { kicker, title: t('relic.empty'), art: { kind: 'sign', sign: 'relic' }, note: t('relic.nothingHere') });
  });
  const kept = found.filter((id) => !slots.includes(id));
  if (kept.length) heading(panel, t('relic.keptHead'));
  for (const id of kept) { // one kept is put on from here too: its page opens on it, for the slot that is empty, or else the first
    const b = button(panel, story(RELICS[id].name), () => pick(Math.max(0, slots.indexOf(null)), id));
    pictured(b, icon(id));
    effectChips(b, id);
    box(b, 'go', '›', 'span');
    tagInspect(b, relicSpec(t('arms.keptNote'), id));
  }
  if (!found.length) box(panel, 'fine', t('relic.none')).style.marginTop = '14px';
}

/** The page for one slot: nothing, or any relic found, the one chosen shown at the right. `on` is the relic it opens on. */
export function slotPage(g: Game, slot: number, back: () => void, on?: RelicId): Page {
  const page: Page = {
    back,
    focus: on ? 1 + owned(g).indexOf(on) : 0,
    wide: 1120,
    high: 690,
    build(p) {
      const kicker = t('relic.title', { n: NUMERALS[slot]! });
      title(p, kicker, { kicker: t('sign.elderSign') });
      const { split, list } = columns(p);
      const slots = slotsOf(g);
      const choose = (id: Parameters<typeof wear>[2]): void => void (wear(g, slot, id), back());
      const emptySpec: InspectSpec = { kicker, title: t('relic.wearNothing'), art: { kind: 'sign', sign: 'relic' }, note: t('relic.takeOff') };
      const noneBtn = button(list, t('relic.wearNothing'), () => choose(null));
      if (slots[slot] === null) box(noneBtn, 'of', t('relic.asItIs').replace(/^[\s·]+/u, ''), 'span');
      pictured(noneBtn, mark('relic'));
      tagInspect(noneBtn, emptySpec);
      const all = owned(g);
      for (const id of all) {
        const at = slots.indexOf(id);
        const here = at === slot ? t('relic.wornHere') : at >= 0 ? t('relic.wornIn', { n: NUMERALS[at]! }) : '';
        const b = button(list, story(RELICS[id].name), () => choose(id));
        if (here) box(b, 'of', here.replace(/^[\s·]+/u, ''), 'span');
        pictured(b, icon(id));
        effectChips(b, id);
        tagInspect(b, relicSpec(kicker, id));
      }
      const firstId = slots[slot] ?? all[0] ?? null;
      createInspector(split, list, firstId ? relicSpec(kicker, firstId) : emptySpec);
      footer(p, '', back);
    },
  };
  return page;
}
