/**
 * The sizes of the set pieces built in code for the University Library, the Witch House, Sentinel Hill, Y'ha-nthlei, Curwen's catacombs (2026-12-12; render/lore/shapesWakingA.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  // the Witch House's garret
  wa_kez_table: { w: 0.8, d: 0.45, h: 0.78 }, // Gilman's table, the spiky image on it
  wa_kez_cot: { w: 0.45, d: 1.0, h: 0.75 }, // his iron cot
  wa_kez_seep: { w: 0.15, d: 0.15, h: 0.2, walk: true }, // the violet light at the slant's seam: a light alone
  // the Witch House's halls
  wa_kez_lamp: { w: 0.12, d: 0.2, h: 0.5, walk: true }, // an oil lamp on its bracket, high on a wall
  wa_kez_votive: { w: 0.7, d: 0.16, h: 0.9, walk: true }, // Dombrowski's shelf, icon and votive
  // Sentinel Hill's summit
  wa_sen_pillar: { w: 0.62, d: 0.5, h: 4.6, round: true, foot: 0.55 }, // one of the tall rough-hewn pillars of the crown
  wa_sen_pyre: { w: 1.3, d: 1.3, h: 2.6, round: true }, // the May-Eve bonfire
  wa_sen_embers: { w: 0.6, d: 0.6, h: 0.45, round: true, walk: true }, // a rim fire still burning in its ring of stones
  // Y'ha-nthlei's temple
  wa_yh_efflor: { w: 0.5, d: 0.5, h: 3.4, round: true, foot: 0.3 }, // a brachiate efflorescence of leprous coral
  // Curwen's laboratory
  wa_cur_altar: { w: 1.5, d: 1.0, h: 1.3 }, // the altar on its dais, the kylix on it
  wa_cur_brazier: { w: 0.5, d: 0.5, h: 1.6, round: true }, // a bronze tripod brazier, burning
};
