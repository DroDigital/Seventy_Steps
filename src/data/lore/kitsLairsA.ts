/**
 * The sizes of the set pieces built in code for Munoz's rooms, the castle's cellars, the Outsider's crypt, the old churchyard, the deserted house, the tomb in the swamp, the Shunned House (2026-12-12; render/lore/shapesLairsA.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  // Munoz's rooms ("Cool Air"): the engine and its absorber, the bath of ice, the rimed coil bank, his desk, the coal room's boiler
  mun_engine: { w: 3.2, d: 1.3, h: 4.6 },
  mun_bath: { w: 1.05, d: 0.55, h: 1.15 },
  mun_coil: { w: 1.6, d: 0.3, h: 4.2 },
  mun_pipes: { w: 0.84, d: 0.3, h: 2.9 },
  mun_desk: { w: 0.95, d: 0.5, h: 1.3 },
  mun_boiler: { w: 0.9, d: 0.9, h: 3.0, round: true },
  mun_coal: { w: 1.3, d: 1.0, h: 0.7, walk: true },
  // the castle's cellars ("The Alchemist"): the athanor, the table of the work, the gold spilt on the flags
  alc_athanor: { w: 2.5, d: 1.2, h: 5.0 },
  alc_table: { w: 1.6, d: 0.55, h: 1.2 },
  alc_gold: { w: 0.7, d: 0.5, h: 0.5, walk: true },
  // the Outsider's crypt: the gilded arch and its glass, the feast thrown down, a branched candlestick
  out_arch: { w: 2.4, d: 0.4, h: 5.0 },
  out_feast: { w: 2.0, d: 0.8, h: 1.6 },
  out_candelabrum: { w: 0.45, d: 0.45, h: 2.3, round: true },
  // the old churchyard ("The Hound"): the opened grave, the great slate, the museum's daemon and its mummy
  hnd_grave: { w: 2.6, d: 1.6, h: 1.4 },
  hnd_stone: { w: 1.4, d: 0.4, h: 4.6 },
  hnd_daemon: { w: 1.6, d: 0.95, h: 3.2 },
  hnd_case: { w: 0.6, d: 0.5, h: 2.3 },
  // the deserted house ("The Unnamable"): the attic window and its shutter, the horned bones, the furniture under its sheets
  unn_window: { w: 1.8, d: 0.3, h: 3.2 },
  unn_horned: { w: 0.9, d: 0.6, h: 0.5, walk: true },
  unn_sheeted: { w: 0.9, d: 0.6, h: 1.4 },
  // the tomb in the swamp (Randolph Carter's statement): the telephone, the electric lantern and tools, the breach, the lifted slab
  swp_telephone: { w: 0.6, d: 0.5, h: 1.1 },
  swp_lantern: { w: 0.7, d: 0.5, h: 0.5, walk: true },
  swp_breach: { w: 3.0, d: 1.5, h: 5.0 },
  swp_slab: { w: 1.2, d: 0.8, h: 1.6 },
  // the Shunned House: the form in nitre, the vigil's camp, the carboys of acid, the dug pit, the white fungi
  shn_form: { w: 1.2, d: 0.6, h: 0.2, walk: true },
  shn_vigil: { w: 2.0, d: 1.0, h: 1.4 },
  shn_carboys: { w: 1.2, d: 0.8, h: 0.9 },
  shn_pit: { w: 1.8, d: 1.4, h: 2.2 },
  shn_fungi: { w: 0.5, d: 0.5, h: 0.4, walk: true, round: true },
};
