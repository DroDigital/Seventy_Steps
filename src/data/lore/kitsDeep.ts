/**
 * The sizes of the set pieces built in code for Tsath, the Stairs of Slumber, Ulthar to Kadath, risen R'lyeh, the Mi-Go cities, the Ultimate Void (2026-12-12; render/lore/shapesDeep.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  nk_fungus: { w: 1, d: 1, h: 1.5, round: true, foot: 0.32 }, // 2026-12-23: N'kai's pale fungus, a troop of toadstools (render/growths.ts `TROOP`): solid at its root, its caps brushed by
};
