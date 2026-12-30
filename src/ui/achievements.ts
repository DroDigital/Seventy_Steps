/**
 * Achievements as they are earned (playtest round 12; systems/achievements.ts): once a second the
 * dream is looked over, and what it has newly earned is kept with the records, said on the HUD and
 * passed to the desktop shell, which hands it to Steam (round 47: desktop/steam.js). The pause
 * menu's page (drawn anew on 2026-12-23) lists them all, the earned first: a horror's by its face, the others by a sign,
 * how far each has come where it can be counted, and on the leaf beside the list the horror itself, a shape only until it is put down.
 */

import { story, t } from '../core/i18n';
import { ACHIEVEMENT_IDS, ACHIEVEMENTS, type AchievementGoal, type AchievementId } from '../data/achievements';
import type { EndingId } from '../data/endings';
import { goalCount, newlyEarned } from '../systems/achievements';
import type { Game } from '../systems/components';
import { loadRecords, noteAchievements } from '../systems/records';
import type { SaveStore } from '../systems/save';
import { beastIcon, isPictured } from './beastView';
import { desktop } from './desktop';
import { ENDING_SIGNS } from './endingSigns';
import { mark, type LeafArt } from './leafArt';
import { meter, resources } from './menuChips';
import type { Page } from './menuKit';
import { ACCENT, box, button, columns, footer, heading, pictured, title } from './menuParts';
import { plateOf } from './plates';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';
import { SIGNS, type SignName } from './signs';

export function watchAchievements(g: Game, store: SaveStore | null): void {
  let records = loadRecords(store);
  for (const id of records.achievements) void desktop?.achieve?.(id); // Steam is told again of what was earned before (round 47: one earned offline, or before the shell spoke to Steam); it ignores what it has
  setInterval(() => {
    const got = newlyEarned(g, new Set(records.achievements), records.endings.length);
    if (!got.length) return;
    records = noteAchievements(store, got);
    for (const id of got) {
      g.events.emit('Notice', { text: `${story(ACHIEVEMENTS[id].name)} · ${story(ACHIEVEMENTS[id].note)}`, mark: 'laurel' });
      void desktop?.achieve?.(id);
    }
  }, 1000);
}

/** The sign of what is not a horror's fall. */
function signOf(goal: AchievementGoal): SignName {
  if ('reach' in goal) return 'steps';
  if ('signs' in goal) return 'elder';
  if ('seals' in goal) return 'gate';
  if ('ending' in goal) return ENDING_SIGNS[goal.ending as EndingId] ?? 'door';
  if ('endings' in goal) return 'wheel';
  if ('reinforced' in goal) return 'stone';
  if ('level' in goal) return goal.level > 2 ? 'might' : 'body';
  if ('journey' in goal) return 'moon';
  if ('met' in goal) return 'pair';
  if ('places' in goal) return 'chart';
  if ('read' in goal) return 'book';
  if ('beheld' in goal) return 'horror';
  if ('arms' in goal) return 'blade';
  return 'skull';
}

/** Every achievement, the earned ones first; how far the others have come is read from the dream under way. */
export function achievementsPage(store: SaveStore | null, back: () => void, g?: Game): Page {
  return {
    back,
    wide: 1120,
    high: 690,
    build(p) {
      const records = loadRecords(store);
      const held = new Set(records.achievements);
      title(p, t('ach.title'));
      const got = ACHIEVEMENT_IDS.filter((id) => held.has(id));
      resources(p, [{ label: t('ach.earned'), value: `${got.length} / ${ACHIEVEMENT_IDS.length}`, hot: true, mark: 'laurel' }]);
      const { split, list } = columns(p);
      split.classList.add('tall');
      list.classList.add('emblems');
      let first: InspectSpec | undefined;
      const line = (id: AchievementId, won: boolean): void => {
        const { name, note, goal } = ACHIEVEMENTS[id] as { name: string; note: string; goal: AchievementGoal };
        const horror = 'slay' in goal ? goal.slay.find(isPictured) : undefined;
        const counted = g && !won ? goalCount(g, goal, records.endings.length) : null;
        const count = counted && [Math.min(...counted), counted[1]] as const;
        const row = button(list, story(name), () => undefined, true, '', story(note));
        pictured(row, horror ? beastIcon(horror, 42, !won) : mark(signOf(goal)));
        row.classList.toggle('off', !won);
        if (won) box(row, 'held', SIGNS.laurel, 'span');
        else if (count && count[1] > 1) {
          meter(row, count[0] / count[1]);
          box(row, 'held', `${count[0]} / ${count[1]}`, 'span');
        }
        const art: LeafArt = horror ? { kind: 'beast', key: horror, dark: !won } : won && 'reach' in goal ? { kind: 'plate', src: plateOf(goal.reach) } : { kind: 'sign', sign: signOf(goal), won };
        const spec: InspectSpec = {
          kicker: t(won ? 'ach.earned' : 'ach.open'),
          title: story(name),
          art,
          note: story(note),
          bars: count && count[1] > 1 ? [{ label: t('ach.sofar'), before: count[0], after: count[0], max: count[1], color: ACCENT, suffix: ` / ${count[1]}` }] : undefined,
        };
        first ??= spec;
        tagInspect(row, spec);
      };
      if (got.length) heading(list, t('ach.earned'));
      for (const id of got) line(id, true);
      if (got.length < ACHIEVEMENT_IDS.length) heading(list, t('ach.open'));
      for (const id of ACHIEVEMENT_IDS) if (!held.has(id)) line(id, false);
      createInspector(split, list, first!);
      footer(p, '', back);
    },
  };
}
