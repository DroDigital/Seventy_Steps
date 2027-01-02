/**
 * Those who wait (2026-12-28; docs/THOSE_WHO_WAIT.md): the people and beings who stand at the places of interest, one file each in this
 * folder (types.ts says what is in one), in the order of the lands. Data only.
 */

import type { Deed } from '../deedTypes';
import type { Errand } from '../errands';
import type { QuestDef } from '../quests';
import { ED } from './ed';
import { CLAPHAM_LEE } from './clapham_lee';
import { WARD } from './ward';
import { LAVINIA } from './lavinia';
import { ALICE } from './alice';
import { ELIZA } from './eliza';
import { OLD_WHATELEY } from './old_whateley';
import { IWANICKI } from './iwanicki';
import { BARNABAS } from './barnabas';
import { NOYES } from './noyes';
import { JAN_MARTENSE } from './jan_martense';
import { PTH_THYA } from './pth_thya';
import { SURVEYOR } from './surveyor';
import { OLD_ONE } from './old_one';
import { GENERAL } from './general';
import { DANFORTH } from './danforth';
import { KHEPHNES } from './khephnes';
import { TLA_YUB } from './tla_yub';
import { NURSE } from './nurse';
import { BARZAI } from './barzai';
import { PARKER } from './parker';
import { B67 } from './b67';
import { DE_MARIGNY } from './de_marigny';
import { ZEBULON } from './zebulon';
import { EDMUND } from './edmund';
import { SNGAC } from './sngac';
import { COREY } from './corey';
import { LILLIBRIDGE } from './lillibridge';
import type { Company, PlacePerson } from './types';

export type { Company, PlacePerson, Standing } from './types';

/** All of them, by the lands' order. (The demo's build keeps those of its two lands: tools/demo/rules/outside.ts.) */
export const PLACE_PEOPLE: readonly PlacePerson[] = [CLAPHAM_LEE, ALICE, SURVEYOR, ED, IWANICKI, WARD, ELIZA, BARNABAS, PTH_THYA, LAVINIA, OLD_WHATELEY, NOYES, JAN_MARTENSE, OLD_ONE, DANFORTH, KHEPHNES, TLA_YUB, GENERAL, NURSE, BARZAI, PARKER, B67, DE_MARIGNY, ZEBULON, EDMUND, SNGAC, COREY, LILLIBRIDGE];

/** One of them by their id. */
export const placePerson = (id: string): PlacePerson | undefined => PLACE_PEOPLE.find((p) => p.id === id);

/** Who else is in their pictures, and one of these by their id. */
export const PLACE_COMPANY: readonly Company[] = PLACE_PEOPLE.flatMap((p) => p.company ?? []);
export const placeCompany = (id: string): Company | undefined => PLACE_COMPANY.find((c) => c.id === id);
/** Whether somebody stands at a place of interest, with a quest of their own or beside one who has: their words are kept in these files, as performed. */
export const isPlaceFolk = (id: string): boolean => !!placePerson(id) || !!placeCompany(id);

/** Those whom somebody sends one to. */
export const leadsOf = (who: string): readonly PlacePerson[] => PLACE_PEOPLE.filter((p) => p.leads.some((l) => l.by === who));

/** Their quests, by id, the things found and carried for them, and the deeds that can only be done with them. */
export const PLACE_QUESTS: Readonly<Record<string, QuestDef>> = Object.fromEntries(PLACE_PEOPLE.map((p) => [p.quest, p.tale]));
export const PLACE_THINGS: Readonly<Record<string, Errand>> = Object.assign({}, ...PLACE_PEOPLE.map((p) => p.things ?? {}));
export const PLACE_DEEDS: Readonly<Record<string, Deed>> = Object.assign({}, ...PLACE_PEOPLE.map((p) => p.deeds ?? {}));
