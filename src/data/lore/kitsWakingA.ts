/**
 * The sizes of the set pieces built in code for the University Library, the Witch House, Sentinel Hill, Y'ha-nthlei, Curwen's catacombs (2026-12-12; render/lore/shapesWakingA.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  // the Witch House's garret
  wa_kez_table: { w: 0.8, d: 0.45, h: 0.78 }, // Gilman's table, the spiky image on it
  wa_kez_cot: { w: 0.45, d: 1.0, h: 0.75 }, // his iron cot
  // Sentinel Hill's summit
  wa_sen_pillar: { w: 0.62, d: 0.5, h: 4.6, round: true, foot: 0.55 }, // one of the tall rough-hewn pillars of the crown
  wa_sen_pyre: { w: 1.3, d: 1.3, h: 2.6, round: true }, // the May-Eve bonfire
  // Y'ha-nthlei's temple
  wa_yh_efflor: { w: 0.5, d: 0.5, h: 3.4, round: true, foot: 0.3 }, // a brachiate efflorescence of leprous coral
  // Curwen's laboratory
  wa_cur_altar: { w: 1.5, d: 1.0, h: 1.3 }, // the altar on its dais, the kylix on it
};
