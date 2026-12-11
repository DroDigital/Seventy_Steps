/**
 * The Bestiary (round 34, Obsidian Veil editorial split): every creature beheld by tier on the left
 * paired with a live field-note preview inspector on the right, plus a full reading page on select.
 */

import { FIELD_NOTES } from '../data/bestiaryNotes';
import { HABITS, TIER_NAMES, tierKind, weaknessLine, wherever } from '../data/bestiaryFacts';
import { ENTITIES } from '../data/registry';
import { TIERS, type EntityDef } from '../data/schema';
import { story, t } from '../core/i18n';
import type { Game } from '../systems/components';
import { GOLD } from './hudKit';
import { button, el, footer, heading, title, type Page } from './menuKit';
import { BRIGHT, HAIRLINE, INK, MUTED } from './menuParts';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';

/** The creatures beheld, in the order of the roster. */
export const beheld = (g: Pick<Game, 'mind'>): EntityDef[] => ENTITIES.filter((e) => g.mind.seen.has(e.id));

function creatureSpec(e: EntityDef): InspectSpec {
  const weak = weaknessLine(e);
  const parts = [story(FIELD_NOTES[e.id] ?? ''), t(HABITS[e.behavior.archetype]), weak, t('beast.metIn', { places: wherever(e) })].filter(Boolean);
  return {
    kicker: tierKind(e.tier),
    title: story(e.name),
    subtitle: story(e.source),
    note: parts.join('\n\n'),
  };
}

function entryPage(e: EntityDef, back: () => void): Page {
  return {
    back,
    wide: 680,
    build(p) {
      title(p, story(e.name).toUpperCase());
      el(p, 'div', t('beast.from', { kind: tierKind(e.tier), source: story(e.source) }), `color:${GOLD};font-size:13px;letter-spacing:.03em;text-align:center;margin:-4px 0 16px`);
      el(p, 'p', story(FIELD_NOTES[e.id] ?? ''), `font-size:15px;line-height:1.65;color:${BRIGHT};margin:0 16px 12px`);
      el(p, 'p', t(HABITS[e.behavior.archetype]), `font-size:14px;line-height:1.55;margin:0 16px 8px;color:${INK}`);
      const weak = weaknessLine(e);
      if (weak) el(p, 'p', weak, `font-size:14px;line-height:1.55;margin:0 16px 8px;color:${GOLD}`);
      el(p, 'div', '', `height:1px;margin:12px 16px 12px;background:${HAIRLINE}`);
      el(p, 'p', t('beast.metIn', { places: wherever(e) }), `font-size:13px;line-height:1.5;margin:0 16px 4px;color:${MUTED}`);
      footer(p, '', back);
    },
  };
}

export function bestiaryPage(g: Game, back: () => void, show: (p: Page) => void): Page {
  const page: Page = {
    back,
    wide: 780,
    build(p) {
      const seen = beheld(g);
      title(p, t('beast.title'));
      el(p, 'div', t('journal.beheld', { n: seen.length, of: ENTITIES.length }), `color:${MUTED};font-size:12.5px;letter-spacing:.02em;text-align:center;margin:-4px 0 12px`).dataset.pin = '';
      if (!seen.length) {
        el(p, 'div', t('beast.nothing'), `color:${MUTED};line-height:1.55;text-align:center;padding:24px 16px`);
        footer(p, '', back);
        return;
      }
      const split = el(p, 'div');
      split.className = 'sanctuary-split';
      const list = el(split, 'div');
      for (const tier of TIERS) {
        const listForTier = seen.filter((e) => e.tier === tier);
        if (!listForTier.length) continue;
        heading(list, `${t(TIER_NAMES[tier])} · ${listForTier.length}`).style.margin = '16px 0 8px';
        for (const e of listForTier) {
          const b = button(list, story(e.name), () => show(entryPage(e, () => show(page))));
          tagInspect(b, creatureSpec(e));
        }
      }
      createInspector(split, list, creatureSpec(seen[0]));
      footer(p, '', back);
    },
  };
  return page;
}
