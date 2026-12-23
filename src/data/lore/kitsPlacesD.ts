/**
 * The sizes of the set pieces built in code for Cthulhu, Hastur, Zkauba, the Ancient Ones (2026-12-12; render/lore/shapesPlacesD.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  // R'lyeh (world/places/cthulhu.ts)
  rly_door: { w: 14, d: 3, h: 26 }, // the Great Door: its jambs, lintel and threshold, the leaf shut in it
  rly_monolith: { w: 7, d: 5, h: 80, walk: true }, // the great carven monolith over the citadel (stood beyond the walls)
  rly_block: { w: 5, d: 4, h: 12 }, // a block of the city's masonry, three courses
  rly_angle: { w: 6, d: 8, h: 9 }, // the angle that was acute but behaved as if it were obtuse
  // Carcosa (world/places/hastur.ts)
  car_king: { w: 6, d: 1, h: 18, walk: true }, // the King's effigy over the stage: the Pallid Mask, the tatters
  car_sun: { w: 9, d: 1, h: 18, walk: true }, // one of the twin suns, sinking
  car_blackstar: { w: 3, d: 0.4, h: 6, walk: true }, // a black star risen
  car_blacksun: { w: 6, d: 0.6, h: 12, walk: true }, // the black sun over the lake
  car_towers: { w: 30, d: 8, h: 60, walk: true }, // the towers of Carcosa behind the moon
  car_waves: { w: 26, d: 9, h: 2, walk: true }, // the cloud waves breaking on Hali's shore
  // Yaddith (world/places/zkauba.ts)
  yad_bhole: { w: 4, d: 4, h: 22, round: true, foot: 4.4 }, // a bhole risen through the floor
  yad_envelope: { w: 3, d: 3, h: 9, round: true }, // the light-wave envelope on its dais
  yad_ring: { w: 4, d: 0.36, h: 8, walk: true }, // the ring of light it stands in
  yad_cylinder: { w: 0.9, d: 0.9, h: 7, walk: true }, // a cryptical floating cylinder
  yad_tablets: { w: 1.6, d: 0.45, h: 2.4 }, // a bin of the wizards' tablets
  // the Ancient Ones (world/places/ancients.ts)
  anc_shape: { w: 1.3, d: 1.2, h: 5.6, walk: true }, // a cloaked Shape on its pedestal (the pedestal is the solid)
  anc_sphere: { w: 1.4, d: 1.4, h: 2.8, walk: true, round: true }, // the quasi-sphere
  anc_gate: { w: 18, d: 3, h: 44, walk: true }, // the Ultimate Gate, beyond the back wall
};
