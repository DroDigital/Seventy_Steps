/**
 * Every creature's own blows (2026-11-24; data/bossMoveKit.ts): the tables of the bands a horror is met in (data/bossPunish.ts), gathered,
 * and with them the standard enemies' (2026-12-02; data/foeMoves.ts, docs/CREATURE_MODELS.md §10). Each blow is its creature's alone; the
 * library's blows are those of the common foes not yet given their own (and blind Azathoth's, which no other strikes). The allies' are
 * theirs alone too (2026-12-24; data/allyMoves.ts). Pure data.
 */

import { ALLY_MOVES } from './allyMoves.ts'; // (with its ending: tools/demo reads these files as the build begins)
import type { OwnIds, OwnSpec } from './bossMoveKit';
import { DEEP_MOVES } from './bossMovesDeep.ts';
import { DREAM_MOVES } from './bossMovesDream.ts';
import { FIRST_MOVES } from './bossMovesFirst.ts';
import { FOE_MOVES } from './foeMoves.ts';
import { LAST_MOVES } from './bossMovesLast.ts';
import { MIDDLE_MOVES } from './bossMovesMiddle.ts';

export type OwnAttackId = OwnIds<typeof FIRST_MOVES> | OwnIds<typeof MIDDLE_MOVES> | OwnIds<typeof DREAM_MOVES> | OwnIds<typeof DEEP_MOVES> | OwnIds<typeof LAST_MOVES> | OwnIds<typeof FOE_MOVES> | OwnIds<typeof ALLY_MOVES>;

const TABLES: readonly Readonly<Record<string, Readonly<Record<string, OwnSpec>>>>[] = [FIRST_MOVES, MIDDLE_MOVES, DREAM_MOVES, DEEP_MOVES, LAST_MOVES, FOE_MOVES, ALLY_MOVES];

/** Every creature's own blows, by id. */
export const OWN_SPECS: Readonly<Record<string, OwnSpec>> = Object.fromEntries(TABLES.flatMap((t) => Object.values(t).flatMap((blows) => Object.entries(blows))));

/** The creature (its roster id) whose each own blow is. */
export const OWNER: Readonly<Record<string, string>> = Object.fromEntries(TABLES.flatMap((t) => Object.entries(t).flatMap(([who, blows]) => Object.keys(blows).map((id) => [id, who]))));

/** The ids of every creature's own blows. */
export const OWN_IDS = Object.keys(OWN_SPECS) as OwnAttackId[];

/** Whether `id` is a standard enemy's own blow (data/foeMoves.ts): paced by data/foePace.ts, chosen by systems/foeChoice.ts. */
const FOE_IDS = new Set(Object.values(FOE_MOVES).flatMap((b) => Object.keys(b)));
export const isFoeBlow = (id: string): boolean => FOE_IDS.has(id);

/** The library blow an attack is built on (a library blow is its own). */
export const baseOf = (id: string): string => OWN_SPECS[id]?.of ?? id;

/** The blow that runs on into `id`, if one does. */
const leadOf = (id: string): string | undefined => Object.keys(OWN_SPECS).find((k) => OWN_SPECS[k].follow === id && k !== id);

/** How an own blow is met: its own line, else the line of the blow that leads into it (a link). */
export function ownTip(id: string): string | undefined {
  for (let at: string | undefined = id, n = 0; at && n < 8; at = leadOf(at), n++) if (OWN_SPECS[at]?.tip) return OWN_SPECS[at].tip;
  return undefined;
}
