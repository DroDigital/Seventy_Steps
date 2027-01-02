/**
 * The Journal's Field Guide: every hint given to this investigator, by the thing it taught, to be read again. The hints
 * are kept in the save (`hint:<id>`, ui/hints.ts), so another save starts with none of them, and a new one is told them as
 * they come up. A hint is read in the words of the language chosen, with the buttons of the device in hand drawn as keys.
 */

import { t } from '../core/i18n';
import { GUIDE, GUIDE_GROUPS, HINT_IDS, hintGiven, type GuideGroup, type HintId } from '../data/fieldGuide';
import type { Key } from '../data/lang';
import { LANTERN_OIL_IDS } from '../data/lanternOils';
import { ENTITIES } from '../data/registry';
import type { Game } from '../systems/components';
import { knowsLanternOil } from '../systems/lanternOil';
import { isPictured } from './beastView';
import { empty } from './journalKit';
import { keyed } from './keyCaps';
import { BOSS_HINTS } from './hints';
import { item, mark, sign, type LeafArt } from './leafArt';
import { resources } from './menuChips';
import { box, button, columns, heading, pictured } from './menuParts';
import { mountPlate, plateOf } from './plates';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';
import type { SignName } from './signs';

/** The hints this save has been given. */
export const given = (g: Game): HintId[] => HINT_IDS.filter((id) => !!g.overworld && hintGiven(g.overworld.told, id));

/** What a hint is called, and what it is filed under, in the language chosen. */
const nameOf = (id: HintId): string => t(`guide.title.${id}` as Key);
const GROUP_KEY: Readonly<Record<GuideGroup, Key>> = { 'Moving and fighting': 'guide.group.fight', 'The mind': 'guide.group.mind', 'The dream': 'guide.group.dream', 'The horrors': 'guide.group.horrors' };

/** The sign each is known by; a hint with none has its group's. */
const SIGN: Readonly<Partial<Record<HintId, SignName>>> = {
  move: 'steps', breath: 'breath', riposte: 'hand', keen: 'blade', grab: 'hand', gun: 'revolver', silver: 'rounds', oil: 'oil', salts: 'salts', bladeOils: 'oiled', lantern: 'lantern', hood: 'lantern', hurt: 'reagent', ails: 'bleed',
  insight: 'insight', passage: 'door', passageCost: 'insight', lore: 'echo', phantom: 'horror',
  lead: 'chart', sign: 'elder', echoes: 'echo', level: 'might', map: 'chart', mount: 'wheel', quest: 'quill', talk: 'pair', door: 'lantern', relic: 'relic', spoils: 'coins', transfer: 'stone', shortcut: 'key',
  shy: 'moon', fog: 'gate', candle: 'light', gate: 'gate', ship: 'tentacle', roots: 'tentacle', spheres: 'key',
};
const GROUP_SIGN: Readonly<Record<GuideGroup, SignName>> = { 'Moving and fighting': 'blade', 'The mind': 'moon', 'The dream': 'time', 'The horrors': 'skull' };
const signOf = (id: HintId): SignName => SIGN[id] ?? GROUP_SIGN[GUIDE[id].group];

/** What a hint is about, shown: the thing itself where there is one, its horror (a shape until it has been seen), or its sign. */
const ART: Readonly<Partial<Record<HintId, LeafArt>>> = {
  move: { kind: 'figure', weapon: 'cane' }, fight: item('cane'), riposte: { kind: 'figure', weapon: 'cane', frame: 'bust' }, keen: item('razor'), gun: item('gun'), silver: item('silver'), oil: item('oil'), salts: item('verdigris'), bladeOils: item('aconite'), hood: { kind: 'lantern', shows: 'hood' }, hurt: item('reagent'),
  mind: item('laudanum'), lore: item('echo'), echoes: item('echo'), transfer: item('star_stone'), talk: { kind: 'person', id: 'peaslee' }, door: { kind: 'person', id: 'herrero' },
  sign: { kind: 'plate', src: plateOf('hub_quad') }, mount: { kind: 'plate', src: mountPlate('grey') },
};
const HORROR = new Map(Object.entries(BOSS_HINTS).map(([boss, id]) => [id, boss]));
function artOf(g: Game, id: HintId): LeafArt {
  if (id === 'lantern') return { kind: 'lantern', shows: 'oils', oils: LANTERN_OIL_IDS.filter((o) => knowsLanternOil(g, o)) }; // (each flame that has been seen)
  if (id === 'shy') { // (one of them that this investigator has met)
    const some = ENTITIES.filter((e) => e.shunsLight && isPictured(e.id)), met = some.find((e) => g.mind.seen.has(e.id));
    if (some.length) return { kind: 'beast', key: (met ?? some[0]!).id, dark: !met };
  }
  const boss = HORROR.get(id);
  return boss && isPictured(boss) ? { kind: 'beast', key: boss, dark: !g.mind.seen.has(boss) } : ART[id] ?? sign(signOf(id));
}

/** The tab: a line for each hint given, filed by what it is about; the hint itself at the right. */
export function fieldGuideTab(p: HTMLElement, g: Game): void {
  const have = given(g);
  resources(p, [{ label: t('guide.learned'), value: `${have.length} / ${HINT_IDS.length}`, hot: true, mark: 'quill' }]);
  const { split, list } = columns(p);
  let first: InspectSpec | undefined;
  for (const group of GUIDE_GROUPS) {
    const some = have.filter((id) => GUIDE[id].group === group);
    if (!some.length) continue;
    heading(list, `${t(GROUP_KEY[group])} · ${some.length}`);
    for (const id of some) {
      const row = button(list, nameOf(id), () => undefined);
      pictured(row, mark(signOf(id)));
      const spec: InspectSpec = { kicker: t(GROUP_KEY[group]), title: nameOf(id), art: artOf(g, id), body: (host) => keyed(box(host, 'note'), t(`hint.${id}` as Key)) };
      first ??= spec;
      tagInspect(row, spec);
    }
  }
  if (first) createInspector(split, list, first);
  else empty(split, 'light', t('guide.note'));
}
