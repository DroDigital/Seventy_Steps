/**
 * The journal's Bestiary (round 34; drawn anew on 2026-12-23): every creature beheld, by its tier, its face before its name; beside them
 * the creature itself, in the round, idling (beastView.ts), and at the right the field note on it, how it fights, what
 * hurts it and turns the blow, and where it is met. One that has been seen in its other body too (what a failing mind makes of it, or what was
 * under the first) has a line and a page for that one beside its own.
 */

import { story, t } from '../core/i18n';
import { bringsLine, HABITS, leavesLine, temperLine, TIER_NAMES, tierKind, weaknessLine, wherever } from '../data/bestiaryFacts';
import { FIELD_NOTES } from '../data/bestiaryNotes';
import { ENTITIES, variantOf } from '../data/registry';
import { TIERS, type EntityDef } from '../data/schema';
import { modelled } from '../render/beastStage';
import type { Game } from '../systems/components';
import { attacksOf } from '../systems/creatures';
import { OTHER_BODY } from '../systems/insight';
import { beastIcon, isPictured } from './beastView';
import { empty } from './journalKit';
import { mark, sign } from './leafArt';
import { resources } from './menuChips';
import { box, button, columns, heading, pictured } from './menuParts';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';

/** The creatures beheld, in the order of the roster. */
export const beheld = (g: Pick<Game, 'mind'>): EntityDef[] => ENTITIES.filter((e) => g.mind.seen.has(e.id));

/** A creature in one of its bodies: the key of its picture, and of its other one how it is come to be seen so. */
export interface Shape {
  readonly e: EntityDef;
  readonly key: string;
  readonly how?: string;
}

/** Its own body, and its other once that has been beheld, where that is one of its own to look at. */
export function shapesOf(g: Pick<Game, 'overworld'>, e: EntityDef): Shape[] {
  const [own, key] = [{ e, key: e.id }, `${e.id}#eldritch`];
  if (!e.eldritchVariant?.model || !g.overworld?.told.has(OTHER_BODY + e.id) || !modelled(key)) return [own];
  return [own, { e: variantOf(e, 'eldritch')!, key, how: t(e.variantByPhase ? 'beast.trueForm' : 'beast.failing') }];
}

function creatureSpec({ e, key, how }: Shape): InspectSpec {
  const weak = [weaknessLine(e), temperLine(e)].filter(Boolean).join(' ');
  const brings = bringsLine(attacksOf(e));
  const leaves = leavesLine(e.id);
  return {
    kicker: how ? `${tierKind(e.tier)} · ${how}` : tierKind(e.tier),
    title: story(e.name),
    subtitle: story(e.source),
    art: isPictured(key) ? { kind: 'beast', key } : sign('horror'),
    note: story(FIELD_NOTES[e.id] ?? ''),
    body: (host) => {
      box(host, 'aside', t(HABITS[e.behavior.archetype]));
      if (brings) box(host, 'aside', brings);
      if (weak) box(host, 'aside weak', weak);
      if (e.shunsLight) box(host, 'aside', t('beast.shuns'));
      if (leaves) box(host, 'aside', leaves);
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
    for (const shape of some.flatMap((e) => shapesOf(g, e))) {
      const row = button(list, story(shape.e.name), () => undefined, true, '', shape.how);
      pictured(row, isPictured(shape.key) ? beastIcon(shape.key, 42) : mark('horror'));
      tagInspect(row, creatureSpec(shape));
    }
  }
  createInspector(split, list, creatureSpec(shapesOf(g, TIERS.flatMap((tier) => seen.filter((e) => e.tier === tier))[0])[0]), true);
}
