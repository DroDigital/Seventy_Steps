/**
 * What can be asked of people and what they say to it, and all the words of those who wait at the places (data/asks/, data/placePeople/), in
 * German, French and Spanish: a file a person, by their id. (The demo's build keeps those of its two lands: tools/demo/rules/outside.ts.)
 */

import type { ThreeTongues } from '../tongues';
import { CLAPHAM_LEE_TALK } from './clapham_lee';
import { ALICE_TALK } from './alice';
import { SURVEYOR_TALK } from './surveyor';
import { ED_TALK } from './ed';
import { IWANICKI_TALK } from './iwanicki';
import { WARD_TALK } from './ward';
import { ELIZA_TALK } from './eliza';
import { BARNABAS_TALK } from './barnabas';
import { PTH_THYA_TALK } from './pth_thya';
import { LAVINIA_TALK } from './lavinia';
import { OLD_WHATELEY_TALK } from './old_whateley';
import { NOYES_TALK } from './noyes';
import { JAN_MARTENSE_TALK } from './jan_martense';
import { OLD_ONE_TALK } from './old_one';
import { DANFORTH_TALK } from './danforth';
import { KHEPHNES_TALK } from './khephnes';
import { TLA_YUB_TALK } from './tla_yub';
import { GENERAL_TALK } from './general';
import { NURSE_TALK } from './nurse';
import { BARZAI_TALK } from './barzai';
import { PARKER_TALK } from './parker';
import { B67_TALK } from './b67';
import { DE_MARIGNY_TALK } from './de_marigny';
import { ZEBULON_TALK } from './zebulon';
import { EDMUND_TALK } from './edmund';
import { SNGAC_TALK } from './sngac';
import { COREY_TALK } from './corey';
import { LILLIBRIDGE_TALK } from './lillibridge';
import { AKELEY_TALK } from './akeley';
import { AMMI_TALK } from './ammi';
import { ASSISTANT_TALK } from './assistant';
import { ATAL_TALK } from './atal';
import { CARTER_TALK } from './carter';
import { COMTE_TALK } from './comte';
import { CURTIS_TALK } from './curtis';
import { CZANEK_TALK } from './czanek';
import { DERBY_TALK } from './derby';
import { DERUSSY_TALK } from './derussy';
import { DYER_TALK } from './dyer';
import { ELWOOD_TALK } from './elwood';
import { GILMAN_TALK } from './gilman';
import { HERRERO_TALK } from './herrero';
import { ILARNEK_TALK } from './ilarnek';
import { JOHANSEN_TALK } from './johansen';
import { KURANES_TALK } from './kuranes';
import { MALONE_TALK } from './malone';
import { MAMIE_TALK } from './mamie';
import { MANTON_TALK } from './manton';
import { MAZUREWICZ_TALK } from './mazurewicz';
import { MERLUZZO_TALK } from './merluzzo';
import { MORGAN_TALK } from './morgan';
import { MUNROE_TALK } from './munroe';
import { NASHT_TALK } from './nasht';
import { NATHANIEL_TALK } from './nathaniel';
import { NEPHEW_TALK } from './nephew';
import { OPERATOR_TALK } from './operator';
import { PEASLEE_TALK } from './peaslee';
import { ROBBER_TALK } from './robber';
import { SCULPTOR_TALK } from './sculptor';
import { SILVER_KEY_TALK } from './silver_key';
import { TALL_MAN_TALK } from './tall_man';
import { TALL_MAN_CORNER_TALK } from './tall_man_corner';
import { TALL_MAN_COURT_TALK } from './tall_man_court';
import { TALL_MAN_HERE_TALK } from './tall_man_here';
import { UMR_AT_TAWIL_TALK } from './umr_at_tawil';
import { WAYS_BACK_TALK } from './waysBack';
import { WIDOW_TALK } from './widow';
import { WILLETT_TALK } from './willett';
import { WILMARTH_TALK } from './wilmarth';
import { ZADOK_TALK } from './zadok';
import { ZAMACONA_TALK } from './zamacona';

export const TALKS: Readonly<Record<string, ThreeTongues>> = {
  clapham_lee: CLAPHAM_LEE_TALK,
  alice: ALICE_TALK,
  surveyor: SURVEYOR_TALK,
  ed: ED_TALK,
  iwanicki: IWANICKI_TALK,
  ward: WARD_TALK,
  eliza: ELIZA_TALK,
  barnabas: BARNABAS_TALK,
  pth_thya: PTH_THYA_TALK,
  lavinia: LAVINIA_TALK,
  old_whateley: OLD_WHATELEY_TALK,
  noyes: NOYES_TALK,
  jan_martense: JAN_MARTENSE_TALK,
  old_one: OLD_ONE_TALK,
  danforth: DANFORTH_TALK,
  khephnes: KHEPHNES_TALK,
  tla_yub: TLA_YUB_TALK,
  general: GENERAL_TALK,
  nurse: NURSE_TALK,
  barzai: BARZAI_TALK,
  parker: PARKER_TALK,
  b67: B67_TALK,
  de_marigny: DE_MARIGNY_TALK,
  zebulon: ZEBULON_TALK,
  edmund: EDMUND_TALK,
  sngac: SNGAC_TALK,
  corey: COREY_TALK,
  lillibridge: LILLIBRIDGE_TALK,
  akeley: AKELEY_TALK,
  ammi: AMMI_TALK,
  assistant: ASSISTANT_TALK,
  atal: ATAL_TALK,
  carter: CARTER_TALK,
  comte: COMTE_TALK,
  curtis: CURTIS_TALK,
  czanek: CZANEK_TALK,
  derby: DERBY_TALK,
  derussy: DERUSSY_TALK,
  dyer: DYER_TALK,
  elwood: ELWOOD_TALK,
  gilman: GILMAN_TALK,
  herrero: HERRERO_TALK,
  ilarnek: ILARNEK_TALK,
  johansen: JOHANSEN_TALK,
  kuranes: KURANES_TALK,
  malone: MALONE_TALK,
  mamie: MAMIE_TALK,
  manton: MANTON_TALK,
  mazurewicz: MAZUREWICZ_TALK,
  merluzzo: MERLUZZO_TALK,
  morgan: MORGAN_TALK,
  munroe: MUNROE_TALK,
  nasht: NASHT_TALK,
  nathaniel: NATHANIEL_TALK,
  nephew: NEPHEW_TALK,
  operator: OPERATOR_TALK,
  peaslee: PEASLEE_TALK,
  robber: ROBBER_TALK,
  sculptor: SCULPTOR_TALK,
  silver_key: SILVER_KEY_TALK,
  tall_man: TALL_MAN_TALK,
  tall_man_corner: TALL_MAN_CORNER_TALK,
  tall_man_court: TALL_MAN_COURT_TALK,
  tall_man_here: TALL_MAN_HERE_TALK,
  umr_at_tawil: UMR_AT_TAWIL_TALK,
  ways_back: WAYS_BACK_TALK,
  widow: WIDOW_TALK,
  willett: WILLETT_TALK,
  wilmarth: WILMARTH_TALK,
  zadok: ZADOK_TALK,
  zamacona: ZAMACONA_TALK,
};
