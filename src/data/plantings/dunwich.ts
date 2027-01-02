/**
 * Dunwich and its round hills, planted (2027-01-01; docs/FLORA.md, "Dunwich's planting plan"; The Dunwich Horror): "the wild weeds, brambles, and grasses attain a luxuriance not often found in settled
 * regions". All of it grew too high and died standing: grass fallen over its own weight, heaps of bramble along the walls and over the fields, and over them the black spires of what is dead; and where a hill
 * rounds off, nothing. Their forms: render/planting/forms/dunwich.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const fall = (share: number, low = 0.34, high = 0.58): Grown => ({ form: 'fallgrass', share, tall: [low, high] });
const wire = (share: number, high = 0.2): Grown => ({ form: 'wire', share, tall: [0.1, high] });
const litter = (share: number): Grown => ({ form: 'litter', share, tall: [0.07, 0.14] });
const barrow = (share: number, low = 0.7, high = 1.6, thick = 0.15): Grown => ({ form: 'barrow', share, tall: [low, high], thick });
const bracken = (share: number, high = 1.1): Grown => ({ form: 'bracken', share, tall: [0.6, high], thick: 0.46 });
const teasel = (share: number, high = 1.6): Grown => ({ form: 'teasel', share, tall: [1, high], thick: 0.5 });
const dock = (share: number, high = 1.1): Grown => ({ form: 'dock', share, tall: [0.66, high], thick: 0.75 });
const thorn = (share: number, high = 0.95): Grown => ({ form: 'thornapple', share, tall: [0.55, high], thick: 0.5 });
/** The spires by the hundred, thin over the ground, so that what is beyond is seen through them. */
const spires = (share: number, high = 2.2, thick = 0.24): Grown => ({ form: 'mullein', share, tall: [1.1, high], thick });
const open = (share: number): Grown => ({ form: '', share });

const HOGWEED: Group = { form: 'hogweed', share: 1, tall: [2.5, 4.1], many: [3, 5], spread: 1.4 };
const MULLEINS: Group = { form: 'mullein', share: 1, tall: [1.7, 2.9], many: [1, 3, 5], spread: 1.3 };
const SUMACS: Group = { form: 'sumac', share: 1, tall: [1.8, 2.9], many: [3, 5], spread: 1.5 };
const SHOCKS: Group = { form: 'cornshock', share: 1, tall: [1.5, 1.95], many: [3, 5], spread: 2.3 };
const HEAP: Group = { form: 'barrow', share: 1, tall: [1.3, 1.9], many: [1, 2, 3], spread: 1.9 };

export const DUNWICH: Planting = {
  region: 'dunwich',
  heart: { dungeon: 'sentinel_hill', uneven: 16 },
  bands: { floor: 24, drift: 30, rise: 0.2 },
  lamp: { hue: [0.44, 0.8], share: 0.74 }, // (dead straw has no green to lose by a lamp's gold: it stood grey beside the road that took it)
  places: [
    {
      id: 'verge', weight: 1.55, likes: { road: [-1, 0, 5, 7] },
      floor: [fall(0.76, 0.2, 0.46), litter(0.24)],
      by: { of: 'road', from: 0.5, to: 6.8 },
      runs: [
        [open(0.2), barrow(0.8, 0.6, 1.5, 0.4)],
        [open(0.24), dock(0.14, 0.8), teasel(0.24, 1.3), barrow(0.38, 0.8, 1.5, 0.36)],
        [open(0.2), bracken(0.34, 0.95), { form: 'sumac', share: 0.46, tall: [1.4, 2.2], thick: 0.34 }],
        [open(0.28), thorn(0.12, 0.7), dock(0.24), spires(0.36, 1.9, 0.3)],
      ],
      tall: { share: 0.2, of: [{ ...MULLEINS, share: 0.6 }, { ...SUMACS, share: 0.4 }] },
    },
    { // "the vegetation never came right again. To this day there is something queer and unholy about the growths on and around that fearsome hill." It wilted toward it
      id: 'wilt', weight: 4, likes: { off: [-2, -1, 78, 96] }, toward: true,
      floor: [{ form: 'wiltgrass', share: 0.62, tall: [0.3, 0.5] }, wire(0.18), { form: 'wiltgrass', share: 0.2, tall: [0.22, 0.36] }],
      drifts: [open(0.16), { form: 'wiltbarrow', share: 0.3, tall: [0.7, 1.5], thick: 0.16 }, open(0.1), { form: 'thornapple', share: 0.16, tall: [0.7, 1.3], thick: 0.34 }, open(0.1), spires(0.18, 2.3, 0.12)],
      tall: { share: 0.3, gathered: 22, of: [{ ...HOGWEED, share: 0.6 }, { form: 'thornapple', share: 0.4, tall: [1, 1.6], many: [3, 5], spread: 0.9 }] },
    },
    {
      id: 'field', weight: 0.5, likes: {},
      floor: [fall(0.6), fall(0.4, 0.28, 0.44)],
      drifts: [open(0.1), spires(0.15), teasel(0.13), open(0.08), barrow(0.17), open(0.1), dock(0.14), open(0.05), thorn(0.04), barrow(0.04)],
      tall: { share: 0.72, gathered: 26, of: [{ ...HOGWEED, share: 0.46 }, { ...MULLEINS, share: 0.34 }, { ...SHOCKS, share: 0.1 }, { ...HEAP, share: 0.1 }] },
    },
    {
      id: 'flank', weight: 0.95, likes: { slope: [0.14, 0.3] },
      floor: [fall(0.54), litter(0.14), fall(0.32, 0.3, 0.46)],
      drifts: [open(0.08), bracken(0.32), open(0.06), barrow(0.24), open(0.04), spires(0.14, 1.8), bracken(0.12)],
      tall: { share: 0.5, gathered: 24, of: [{ ...SUMACS, share: 0.5 }, { ...HOGWEED, share: 0.3 }, { ...HEAP, share: 0.2 }] },
    },
    {
      id: 'crown', weight: 1.3, likes: { hollow: [-0.3, -0.75], shade: [0.2, 0.08] },
      floor: [wire(0.7), wire(0.3, 0.3)],
      tall: { share: 0.16, of: [{ ...MULLEINS, share: 0.7, many: [1, 1, 3] }, { form: 'thornapple', share: 0.3, tall: [0.7, 1], many: [3, 5], spread: 0.7 }] },
    },
    { // "a bleak, blasted hillside where no tree, shrub, or grass-blade will grow"
      id: 'hopyard', weight: 7, likes: { high: [14.5, 17], shade: [0.3, 0.12] },
      floor: [open(0.3), wire(0.2, 0.16), open(0.34), wire(0.16, 0.16)],
    },
    {
      id: 'wood', weight: 1.25, likes: { shade: [0.16, 0.42] },
      floor: [litter(0.74), fall(0.26, 0.24, 0.4)],
      drifts: [open(0.16), bracken(0.38, 1.15), open(0.1), barrow(0.2, 0.6, 1.1), open(0.16)],
      tall: { share: 0.16, of: [{ ...HEAP, share: 0.6 }, { ...HOGWEED, share: 0.4 }] },
    },
    {
      id: 'edge', weight: 1.05, likes: { shade: [0.03, 0.1, 0.24, 0.38] },
      floor: [litter(0.4), fall(0.6)],
      drifts: [open(0.12), bracken(0.26), open(0.08), barrow(0.2), open(0.1), { form: 'sumac', share: 0.24, tall: [1.5, 2.6], thick: 0.26 }],
      tall: { share: 0.3, gathered: 22, of: [SUMACS] },
    },
    { // "stretches of marshland that one instinctively dislikes"
      id: 'marsh', weight: 1.35, likes: { high: [7, 6.1], slope: [0.3, 0.16] },
      floor: [{ form: 'blacksedge', share: 1, tall: [0.24, 0.42] }],
      drifts: [open(0.2), { form: 'reedmace', share: 0.3, tall: [1.2, 2], thick: 0.5 }, open(0.16), dock(0.08, 0.9), open(0.1), { form: 'reedmace', share: 0.16, tall: [1.1, 1.7], thick: 0.4 }],
      tall: { share: 0.24, of: [HOGWEED] },
    },
    {
      id: 'wall', weight: 1.35, likes: { wall: [0.24, 0.6] },
      floor: [fall(0.6, 0.28, 0.46), litter(0.4)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [
        [barrow(0.72, 0.7, 1.4, 0.36), open(0.28)],
        [thorn(0.44), open(0.1), dock(0.3), open(0.16)],
        [barrow(0.4, 0.6, 1.1), teasel(0.3, 1.4), open(0.3)],
      ],
      tall: { share: 0.14, of: [{ ...HOGWEED, share: 1 }] },
    },
  ],
  glades: { // where something lay down: the grass pressed in a ring, and the brambles burst outward from it
    every: 62, share: 0.55, tries: 3, radius: [3.6, 5.6], slope: 0.24,
    floor: [fall(0.6, 0.16, 0.26), open(0.4)],
    rim: [barrow(0.5, 0.8, 1.5, 0.4), { form: 'sumac', share: 0.14, tall: [1.6, 2.4], thick: 0.3 }, bracken(0.16), teasel(0.2)],
    deep: 2.4,
    hearts: [{ form: 'laid', share: 1, tall: [0.42, 0.52], many: [1], spread: 0 }],
  },
  groves: [
    { // "The trees of the frequent forest belts seem too large"
      groves: 190, lone: 240, radius: [13, 25], apart: 5,
      kinds: [
        { kind: 'tree', form: 'oak', weight: 0.34, tall: [8.5, 13], stout: 1.5 },
        { kind: 'tree', form: 'elm', weight: 0.2, tall: [9, 13.5], stout: 1.35 },
        { kind: 'pine', form: 'hemlock', weight: 0.26, tall: [9, 14], stout: 1.25 },
        { kind: 'tree', form: 'swamp', weight: 0.2, tall: [7, 10], stout: 1.3 },
      ],
    },
  ],
  climbs: {
    up: [
      { on: 'ruin', form: 'hops', share: 0.85, tall: [0.9, 2.9] },
      { on: 'house', form: 'hops', share: 0.6, tall: [3, 6.5], rich: 0.75 },
      { on: 'wall', form: 'hops', share: 0.42, tall: [0.5, 1] },
      { on: 'tree', form: 'hops', share: 0.24, tall: [1.2, 3.6] },
    ],
    down: [{ form: 'hopstring', share: 0.34, many: 5, long: [0.6, 1.6] }],
  },
  sheds: { form: 'sumac', colours: [[0.42, 0.16, 0.12], [0.55, 0.28, 0.18], [0.32, 0.12, 0.11]], rate: 1.6 },
};
