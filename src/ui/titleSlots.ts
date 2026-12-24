/**
 * The title's save slots (playtest round 12: one save, in the browser's storage): each slot's line
 * (where the investigator stands, their level, time in the dream, the journey), for choosing one to
 * load or to begin a new game in.
 */

import { story, t } from '../core/i18n';
import type { Key } from '../data/lang';
import { DEFAULT_DIFFICULTY, isDifficulty } from '../data/tuning';
import { levelsOf } from '../systems/levels';
import { peekSave, slotKey, SLOTS, type SaveStore } from '../systems/save';
import { newerSave } from '../systems/saveVersion';
import { playTime } from '../systems/tally';
import { worldLayout } from '../world/placements';
import { realmAt } from '../world/worldMap';
import { plateOf, regionPlate } from './plates';

/** What a slot holds: its line, and whether this build can load it (a newer build's save is kept, not read: round 47; one that is damaged with no backup to mend it from is shown, not shown as empty: 2026-12-08). */
export interface SlotLine {
  readonly line: string;
  readonly loads: boolean;
  /** A picture of the ground it was last left at rest on (ui/plates.ts); none for one that cannot be read. */
  readonly view?: string;
}

/** What slot `slot` holds, in a line; null when it is empty. */
export function slotLine(store: SaveStore | null, slot: number): SlotLine | null {
  const s = store && peekSave(store, slot);
  if (!s) {
    const raw = store?.getItem(slotKey(slot)) ?? null;
    if (raw === null) return null; // empty
    return { line: newerSave(raw) ? t('slot.newer') : t('slot.unreadable'), loads: false };
  }
  const realm = realmAt(s.at.x, s.at.z);
  const where = realm ? story(realm.name) : t('slot.dream');
  const journey = s.cycle ? `  ·  ${t('slot.journey', { n: s.cycle + 1 })}` : '';
  const hard = isDifficulty(s.difficulty) && s.difficulty !== DEFAULT_DIFFICULTY ? `  ·  ${t(`diff.${s.difficulty}.name` as Key).toLowerCase()}` : ''; // the one it was begun at (round 38)
  const sign = signAt(s.sign, realm?.id);
  return { loads: true, view: sign ? plateOf(sign) : realm ? regionPlate(realm.id) : '', line: `${where}  ·  ${t('slot.level', { n: levelsOf(s.levels) + 1 })}  ·  ${playTime(s.tally?.frames ?? 0)}${journey}${hard}` };
}

/** The Elder Sign last rested at, if it is one of the realm the investigator was left in. */
const signAt = (sign: string, realm: string | undefined): string | undefined => worldLayout().signs.find((s) => s.id === sign && s.region === realm)?.id;

/** Every slot's line, first to last. */
export const slotLines = (store: SaveStore | null): (SlotLine | null)[] => Array.from({ length: SLOTS }, (_, k) => slotLine(store, k + 1));

const SEP = '  ·  ';

/** A slot's label as the title lists it: its name, and, for a saved one, what it holds, to stand on a line of its own (a wrap never opens with a "·"). An empty slot is the one line. */
export function slotParts(label: string, held: boolean): [string, string] {
  const [name, ...rest] = label.split(SEP);
  return held ? [name, rest.join(SEP)] : [label, ''];
}
