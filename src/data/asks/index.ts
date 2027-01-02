/**
 * Who can be asked what (2026-12-28; docs/OUTSIDENESS.md 5): one file a person in this folder, gathered here; those who stand at a place keep
 * theirs with the rest of what is theirs (data/placePeople/). Whoever sends one to such a person has the line for it in their own list.
 * Data only.
 */

import { leadsOf, placePerson } from '../placePeople';
import { careBackOf } from './careBack';
import { careOther } from '../careFolk/others';
import { waysBackOf } from './waysBack';
import { AKELEY } from './akeley';
import { AMMI } from './ammi';
import { ASSISTANT } from './assistant';
import { ATAL } from './atal';
import { CARTER } from './carter';
import { COMTE } from './comte';
import { CURTIS } from './curtis';
import { CZANEK } from './czanek';
import { DERBY } from './derby';
import { DERUSSY } from './derussy';
import { DYER } from './dyer';
import { ELWOOD } from './elwood';
import { GILMAN } from './gilman';
import { HERRERO } from './herrero';
import { ILARNEK } from './ilarnek';
import { JOHANSEN } from './johansen';
import { KURANES } from './kuranes';
import { MALONE } from './malone';
import { MAMIE } from './mamie';
import { MANTON } from './manton';
import { MAZUREWICZ } from './mazurewicz';
import { MERLUZZO } from './merluzzo';
import { MORGAN } from './morgan';
import { MUNROE } from './munroe';
import { NASHT } from './nasht';
import { NATHANIEL } from './nathaniel';
import { NEPHEW } from './nephew';
import { OPERATOR } from './operator';
import { PEASLEE } from './peaslee';
import { ROBBER } from './robber';
import { SCULPTOR } from './sculptor';
import { SILVER_KEY } from './silver_key';
import { TALL_MAN } from './tall_man';
import { TALL_MAN_CORNER } from './tall_man_corner';
import { TALL_MAN_COURT } from './tall_man_court';
import { TALL_MAN_HERE } from './tall_man_here';
import { UMR_AT_TAWIL } from './umr_at_tawil';
import { WIDOW } from './widow';
import { WILLETT } from './willett';
import { WILMARTH } from './wilmarth';
import { ZADOK } from './zadok';
import { ZAMACONA } from './zamacona';
import type { Asks } from './types';

/** By the person's id: the fifteen, those behind the lit doors, the tall man, the Guide, the key at the Court. (The demo's build keeps those of its two lands: tools/demo/rules/outside.ts.) */
export const ASKS: Readonly<Record<string, Asks>> = {
  akeley: AKELEY,
  ammi: AMMI,
  assistant: ASSISTANT,
  atal: ATAL,
  carter: CARTER,
  comte: COMTE,
  curtis: CURTIS,
  czanek: CZANEK,
  derby: DERBY,
  derussy: DERUSSY,
  dyer: DYER,
  elwood: ELWOOD,
  gilman: GILMAN,
  herrero: HERRERO,
  ilarnek: ILARNEK,
  johansen: JOHANSEN,
  kuranes: KURANES,
  malone: MALONE,
  mamie: MAMIE,
  manton: MANTON,
  mazurewicz: MAZUREWICZ,
  merluzzo: MERLUZZO,
  morgan: MORGAN,
  munroe: MUNROE,
  nasht: NASHT,
  nathaniel: NATHANIEL,
  nephew: NEPHEW,
  operator: OPERATOR,
  peaslee: PEASLEE,
  robber: ROBBER,
  sculptor: SCULPTOR,
  silver_key: SILVER_KEY,
  tall_man: TALL_MAN,
  tall_man_corner: TALL_MAN_CORNER,
  tall_man_court: TALL_MAN_COURT,
  tall_man_here: TALL_MAN_HERE,
  umr_at_tawil: UMR_AT_TAWIL,
  widow: WIDOW,
  willett: WILLETT,
  wilmarth: WILMARTH,
  zadok: ZADOK,
  zamacona: ZAMACONA,
};

const NOTHING: Asks = { inquiries: [], questions: [] };

/** All that can be asked of somebody, and all they may ask; undefined where there is nothing. */
export function asksOf(who: string): Asks | undefined {
  const own = ASKS[who] ?? placePerson(who)?.asks ?? careOther(who)?.asks;
  const leads = leadsOf(who).flatMap((p) => p.leads.filter((l) => l.by === who).flatMap((l) => l.asks));
  const back = [...waysBackOf(who), ...careBackOf(who)];
  if (!own && !leads.length && !back.length) return undefined;
  const { inquiries, ...rest } = own ?? NOTHING;
  return { ...rest, inquiries: [...leads, ...inquiries, ...back.filter((b) => !b.turn || !inquiries.some((q) => q.turn === b.turn))] }; // (three stand on the list at a time: whom they can send one to goes before what they only know)
}
