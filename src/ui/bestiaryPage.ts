/**
 * The journal's Bestiary (round 34; drawn anew on 2026-12-23): every creature beheld, by its tier, its face before its name; beside them
 * the creature itself, in the round, as it stands, walks and strikes (beastView.ts), and at the right the field note on it, how it fights, what
 * hurts it and turns the blow, and where it is met.
 */

import { story, t } from '../core/i18n';
import { HABITS, TIER_NAMES, tierKind, weaknessLine, wherever } from '../data/bestiaryFacts';
import { FIELD_NOTES } from '../data/bestiaryNotes';
import { ENTITIES } from '../data/registry';
import { TIERS, type EntityDef } from '../data/schema';
import type { Game } from '../systems/components';
import { beastIcon, isPictured } from './beastView';
import { empty } from './journalKit';
import { mark, sign } from './leafArt';
import { resources } from './menuChips';
import { box, button, columns, heading, pictured } from './menuParts';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';

/** The creatures beheld, in the order of the roster. */
export const beheld = (g: Pick<Game, 'mind'>): EntityDef[] => ENTITIES.filter((e) => g.mind.seen.has(e.id));

function creatureSpec(e: EntityDef): InspectSpec {
  const weak = weaknessLine(e);
  return {
    kicker: tierKind(e.tier),
    title: story(e.name),
    subtitle: story(e.source),
    art: isPictured(e.id) ? { kind: 'beast', key: e.id } : sign('horror'),
    note: story(FIELD_NOTES[e.id] ?? ''),
    body: (host) => {
      box(host, 'aside', t(HABITS[e.behavior.archetype]));
      if (weak) box(host, 'aside weak', weak);
      box(host, 'aside where', t('beast.metIn', { places: wherever(e) }));
    },
  };
}

/** The tab: the faces and names at the left, the one chosen at the right. */
export function bestiaryTab(p: HTMLElement, g: Game): void {
  const seen = beheld(g);
  resources(p, [{ label: t('beast.beheld'), value: `${seen.length} / ${ENTITIES.length}`, hot: true, mark: 'horror' }]);
  const { split, list } = columns(p);
  if (!seen.length) return empty(split, 'horror', t('beast.nothing'));
  split.classList.add('beasts');
  list.classList.add('emblems');
  for (const tier of TIERS) {
    const some = seen.filter((e) => e.tier === tier);
    if (!some.length) continue;
    heading(list, `${t(TIER_NAMES[tier])} · ${some.length}`);
    for (const e of some) {
      const row = button(list, story(e.name), () => undefined);
      pictured(row, isPictured(e.id) ? beastIcon(e.id, 42) : mark('horror'));
      tagInspect(row, creatureSpec(e));
    }
  }
  createInspector(split, list, creatureSpec(TIERS.flatMap((tier) => seen.filter((e) => e.tier === tier))[0]), true);
}
