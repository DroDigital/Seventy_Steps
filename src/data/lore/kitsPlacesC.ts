/**
 * The sizes of the set pieces built in code for Yig, Nug and Yeb, Bokrug, the Other Gods (2026-12-12; render/lore/shapesPlacesC.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  yig_father: { w: 9.8, d: 9.8, h: 26, round: true, foot: 9.4 }, // the Father of Serpents coiled on the Mound's cap, his head 26 m up
  yig_pole: { w: 1.1, d: 0.3, h: 5.2, round: true, foot: 0.3 }, // a medicine pole: its bar's half length, what hangs from it kept over a man's head
  yig_stook: { w: 0.9, d: 0.9, h: 2.5, round: true }, // a shock of corn
  yig_den: { w: 2.6, d: 2, h: 1.9 }, // a den in the red rock
  yig_eye: { w: 1.5, d: 1.5, h: 2.5, round: true }, // an eye of the coil at the gate, in its orbit of scales
  nug_twin: { w: 5.5, d: 6.5, h: 24 }, // a twin enthroned: the throne's steps
  nug_stele: { w: 0.75, d: 0.28, h: 4.4 }, // a stele of the Black Litany
  ib_being: { w: 0.55, d: 0.55, h: 2.2, round: true }, // a being of Ib with its platter
  ib_doom: { w: 1.2, d: 1.2, h: 3.4 }, // the altar of chrysolite and its stone
  hk_eclipse: { w: 12, d: 0.6, h: 24, walk: true }, // the dark moon: hung in the sky
  hk_skystone: { w: 6, d: 1, h: 2.2, walk: true }, // a stone torn loose: `w` out from the axis it turns about
  hk_barzai: { w: 4, d: 0.5, h: 2.4, walk: true }, // Barzai, falling into the sky
};
