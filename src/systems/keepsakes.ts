/**
 * The keepsakes found and what they change (2026-11-29; data/keepsakes.ts): each lies at a secret of the land, is taken by walking to
 * it, is kept among what was told (`keep:<id>`: the save holds it), and works from then on, with nothing to wear or choose. This module
 * reads what is held (`keepSum` for what adds, `keepScale` for what multiplies) and the limits they move: the relics worn at once, the
 * rounds and flasks carried. Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { isKeepsake, keepKey, KEEPSAKE_IDS, KEEPSAKES, type Keepsake, type KeepsakeId } from '../data/keepsakes';
import { POIS } from '../data/pois';
import { RELIC_SLOTS } from '../data/relics';
import { GUN, OIL } from '../data/tuning';
import type { Game } from './components';

type Held = Pick<Game, 'overworld'>;
type Sum = 'slots' | 'rounds' | 'oil';
type Scale = 'lantern' | 'survey' | 'sprint' | 'noise' | 'prices';

export const hasKeepsake = (g: Held, id: KeepsakeId): boolean => !!g.overworld?.told.has(keepKey(id));

/** The keepsakes found, in the table's order. */
export const keepsakes = (g: Held): KeepsakeId[] => KEEPSAKE_IDS.filter((id) => hasKeepsake(g, id));

/** What the keepsakes found add together. */
export const keepSum = (g: Held, k: Sum): number => keepsakes(g).reduce((n, id) => n + ((KEEPSAKES[id] as Keepsake)[k] ?? 0), 0);

/** What the keepsakes found multiply by together (1: none found that does). */
export const keepScale = (g: Held, k: Scale): number => keepsakes(g).reduce((n, id) => n * ((KEEPSAKES[id] as Keepsake)[k] ?? 1), 1);

/** The share of the Echoes carried that stays with the investigator through a fall (the greatest of those held; 0: all are dropped). */
export const echoesKept = (g: Held): number => keepsakes(g).reduce((n, id) => Math.max(n, (KEEPSAKES[id] as Keepsake).kept ?? 0), 0);

/** Relics worn at once. */
export const relicSlots = (g: Held): number => RELIC_SLOTS + keepSum(g, 'slots');
/** The most spare rounds carried beyond a full cylinder. */
export const roundsCarry = (g: Held): number => GUN.carry + keepSum(g, 'rounds');
/** The most flasks of lamp oil carried. */
export const oilCarry = (g: Held): number => OIL.carry + keepSum(g, 'oil');

/** The keepsakes that lie somewhere in this edition of the game (the demo keeps only its own realms' secrets), and where. */
export const placedKeepsakes = (): { id: KeepsakeId; region: string }[] =>
  KEEPSAKE_IDS.flatMap((id) => POIS.filter((p) => p.keep === id).slice(0, 1).map((p) => ({ id, region: p.region })));

/** A keepsake's name, its line and what it does, in the language chosen. */
export const keepsakeText = (id: KeepsakeId): { name: string; note: string; gift: string } => ({ name: t(`keep.${id}`), note: t(`keep.${id}.note`), gift: t(`keep.${id}.gift`) });

/** A keepsake taken up: it is theirs for good, marked new, and says so (the card opens when they are free: ui/findCard.ts). False if it is none, or held already. */
export function grantKeepsake(g: Game, id: string): boolean {
  const told = g.overworld?.told;
  if (!told || !isKeepsake(id) || told.has(keepKey(id))) return false;
  told.add(keepKey(id));
  told.add(`new:keepsake:${id}`); // (systems/finds.ts `markNew`, written here so that finds.ts need not be imported: it imports the arms)
  g.events.emit('Notice', { text: t('n.keepsake', { name: t(`keep.${id}`) }), mark: 'keepsake' });
  g.events.emit('Found', { kind: 'keepsake', id, from: POIS.find((p) => p.keep === id)?.name });
  return true;
}
