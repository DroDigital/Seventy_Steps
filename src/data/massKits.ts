/**
 * The sizes of the pieces that the masses of a planted land are built of (2027-01-02; data/plantings.ts `Mass`; world/massForms.ts stands them, render/masses/ draws them): `w` and `d` half extents (a round
 * one's radius is `w`), `h` its height, as data/setKits.ts has the others. Data only.
 */

import type { SetKit } from './setKits';

export const MASS_KITS: Readonly<Record<string, SetKit>> = {
  pk_crag: { w: 3, d: 3, h: 11, round: true }, // a needle of naked rock
  pk_adrift: { w: 2, d: 2, h: 12, walk: true }, // what has come loose of its top, going up
  pk_cairn: { w: 0.8, d: 0.8, h: 1.9, round: true }, // a cairn whose last stones do not lie on it
  pk_ice: { w: 1, d: 1, h: 3.4, round: true }, // ice that grew upward
  pk_rib: { w: 0.3, d: 0.3, h: 4.6, round: true }, // a cloud-ship's rib
  pk_keel: { w: 0.35, d: 7, h: 0.9 }, // and its keel, with the post of its bow
  pk_step: { w: 2.3, d: 0.8, h: 3 }, // one of the steps cut for a greater stride than ours
  pk_loose: { w: 2, d: 5, h: 6, walk: true }, // and those that go on with nothing under them
  lt_prism: { w: 0.8, d: 0.8, h: 5, round: true }, // a six-sided column
  lt_lean: { w: 0.6, d: 0.6, h: 7, round: true }, // a pillar that falls, and has not fallen (`v`: by how many degrees)
  lt_drums: { w: 0.6, d: 3, h: 5, walk: true }, // the drums of one that broke, hung where they were
  lt_shards: { w: 3.6, d: 3.6, h: 4, walk: true }, // a prism burst, and its pieces an arm's length from each other
  lt_arch: { w: 3.4, d: 0.6, h: 4, walk: true }, // an arch's stones, apart from each other
};
