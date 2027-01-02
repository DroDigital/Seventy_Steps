/**
 * R'lyeh, planted (2027-01-02; docs/FLORA.md, "R'lyeh's planting plan"): the "coast-line of mingled mud, ooze, and weedy Cyclopean masonry" of The Call of Cthulhu, its "titan oozy blocks"; and of Dagon the
 * sea's floor thrown up, "exposing regions which for innumerable millions of years had lain hidden under unfathomable watery depths". All that is here grew in deep water. The weed lies the way the water ran
 * off it, down every slope and out from his house; what stood in the stream is bowed over; what could shut has shut. Their forms: render/planting/forms/rlyeh.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const kelp = (share: number, low = 0.09, high = 0.19): Grown => ({ form: 'kelp', share, tall: [low, high] });
const mussels = (share: number): Grown => ({ form: 'mussels', share, tall: [0.06, 0.1] });
const barnacles = (share: number): Grown => ({ form: 'barnacles', share, tall: [0.045, 0.085] });
const bones = (share: number): Grown => ({ form: 'bones', share, tall: [0.07, 0.11] });
const anemones = (share: number, high = 0.26): Grown => ({ form: 'anemones', share, tall: [0.1, high], few: 0.14 });
const oarweed = (share: number, high = 0.9, thick = 0.62): Grown => ({ form: 'oarweed', share, tall: [0.42, high], thick });
const lilies = (share: number, low = 0.6, high = 1.4, thick = 0.5): Grown => ({ form: 'lilies', share, tall: [low, high], thick });
const pens = (share: number, high = 0.95, thick = 0.36): Grown => ({ form: 'pens', share, tall: [0.34, high], thick });
const worms = (share: number, high = 1.05, thick = 0.5): Grown => ({ form: 'worms', share, tall: [0.34, high], thick });
const open = (share: number): Grown => ({ form: '', share });

const FANS: Group = { form: 'fans', share: 1, tall: [1.2, 2.5], many: [2, 3, 3], spread: 1.5 };
const HOOPS: Group = { form: 'hoops', share: 1, tall: [1.4, 2.7], many: [1, 2, 3], spread: 1.7 };
const PALLS: Group = { form: 'palls', share: 1, tall: [3, 5.6], many: [1, 2, 3], spread: 2.6 }; // (what stands over a man's head in a land that never had a tree)
const GREAT_FANS: Group = { form: 'fans', share: 1, tall: [2.9, 4.6], many: [2, 1, 3], spread: 2.3 };
const VASES: Group = { form: 'vases', share: 1, tall: [0.8, 1.7], many: [2, 3, 5], spread: 0.9 };
const SEA_LILIES: Group = { form: 'sea_lilies', share: 1, tall: [1.6, 2.3], many: [1], spread: 1.3 };

export const RLYEH: Planting = {
  region: 'rlyeh',
  heart: { boss: 'cthulhu', uneven: 16 },
  falls: true,
  lamp: { hue: [0.42, 0.74], share: 0.82 }, // (wet flesh and horn, and little of it green: 2027-01-02)
  bands: { floor: 44, drift: 44, rise: 0.3, one: true },
  places: [
    { // the slabs: bare stone, a crust with the pens in it, bare stone; then the black edge of mussels, the lilies standing out of the weed's rim, and the weed in heaps
      id: 'slabs', weight: 0.5, likes: {},
      floor: [open(0.1), barnacles(0.14), open(0.1), mussels(0.1), bones(0.07), kelp(0.49)],
      drifts: [open(0.1), pens(0.16), open(0.09), lilies(0.29), open(0.1), oarweed(0.26)],
      tall: { share: 0.8, gathered: 36, of: [{ ...PALLS, share: 0.38 }, { ...GREAT_FANS, share: 0.22 }, { ...HOOPS, share: 0.18 }, { ...VASES, share: 0.13 }, { ...SEA_LILIES, share: 0.09 }] },
    },
    { // every slope is combed with it
      id: 'slope', weight: 0.9, likes: { slope: [0.12, 0.22] },
      floor: [kelp(0.5, 0.11, 0.21), open(0.07), kelp(0.3, 0.1, 0.2), mussels(0.13)],
      drifts: [oarweed(0.42, 1), open(0.58)],
      tall: { share: 0.74, gathered: 36, of: [{ ...PALLS, share: 0.46 }, { ...HOOPS, share: 0.24 }, { ...GREAT_FANS, share: 0.22 }, { ...FANS, share: 0.08 }] },
    },
    { // on the heads of it, against the sky: what stood across the stream
      id: 'heads', weight: 1, likes: { high: [6.6, 8] },
      floor: [barnacles(0.24), open(0.2), mussels(0.16), kelp(0.4)],
      drifts: [pens(0.42, 1), open(0.58)],
      tall: { share: 0.6, of: [{ ...GREAT_FANS, share: 0.42 }, { ...PALLS, share: 0.22 }, { ...FANS, share: 0.22 }, { ...HOOPS, share: 0.14 }] },
    },
    { // the hollows that kept the sea longest
      id: 'hollow', weight: 1, likes: { hollow: [0.28, 0.56] },
      floor: [anemones(0.13), mussels(0.21), open(0.14), kelp(0.52)],
      drifts: [open(0.2), lilies(0.44, 0.7, 1.6, 0.66), open(0.14), worms(0.22)],
      tall: { share: 0.74, gathered: 36, of: [{ ...PALLS, share: 0.48 }, { ...VASES, share: 0.24 }, { ...SEA_LILIES, share: 0.16 }, { ...HOOPS, share: 0.12 }] },
    },
    { // "weedy Cyclopean masonry": in every angle of it
      id: 'foot', weight: 1.4, likes: { wall: [0.62, 0.84] },
      floor: [kelp(0.46, 0.11, 0.21), anemones(0.12), mussels(0.15), kelp(0.27)],
      by: { of: 'wall', from: 1, to: 0.62 },
      runs: [
        [oarweed(0.6, 1), open(0.4)],
        [worms(0.55, 1.05, 0.75), open(0.45)],
        [oarweed(0.34), anemones(0.2, 0.34), open(0.46)],
      ],
      tall: { share: 0.34, of: [{ ...PALLS, share: 0.36 }, { ...VASES, share: 0.32 }, { ...FANS, share: 0.32 }] },
    },
    { // where some of it still runs, and nothing could hold
      id: 'runnel', weight: 1.3, likes: { creek: [1.7, 1] },
      floor: [open(0.8), barnacles(0.2)],
    },
    { // along the one way: shells at the stones, and behind them the pens in their ranks
      id: 'verge', weight: 1.7, likes: { road: [-1, 0, 4, 6] },
      floor: [barnacles(0.3), mussels(0.3), kelp(0.3, 0.08, 0.14), barnacles(0.1)],
      by: { of: 'road', from: 0.8, to: 5.8 },
      runs: [
        [open(0.16), pens(0.4, 0.95, 0.5), open(0.14), lilies(0.3, 0.7, 1.3, 0.8)],
        [open(0.3), lilies(0.4, 0.5, 1.1, 0.8), oarweed(0.3)],
      ],
      tall: { share: 0.26, of: [{ ...FANS, share: 0.6 }, { ...GREAT_FANS, share: 0.4, many: [1, 2] }] },
    },
  ],
  glades: { // a round of bare slab with its anemones shut, the lilies bowed about it, and one thing in the midst
    every: 46, share: 0.75, tries: 6, radius: [4.5, 7.5], slope: 0.14, deep: 2.6,
    floor: [barnacles(0.34), anemones(0.22, 0.3), mussels(0.1), open(0.34)],
    rim: [lilies(0.62, 0.8, 1.6, 0.9), open(0.14), pens(0.24, 0.9, 0.6)],
    hearts: [{ ...SEA_LILIES, share: 0.5, tall: [2, 2.5] }, { ...VASES, share: 0.3, tall: [1.5, 2.1], many: [3, 5] }, { ...HOOPS, share: 0.2, tall: [2.2, 3], many: [2] }],
  },
  solids: [{ form: 'abyss_garden', per: 260, many: [1, 1, 2, 3], tall: [1, 2.9], likes: { slope: [0.5, 0.25] } }],
  climbs: {
    up: [
      { on: 'monolith', form: 'tidehang', share: 1, about: true, tall: [1.6, 5.5] }, { on: 'obelisk', form: 'tidehang', share: 1, about: true, tall: [1.6, 5] },
      { on: 'pillar', form: 'tidehang', share: 1, about: true, tall: [1.3, 4.6] }, { on: 'ruin', form: 'tidehang', share: 1, about: true, tall: [1.1, 3.6] },
      { on: 'wall', form: 'tidehang', share: 1, about: true, tall: [0.8, 2] }, { on: 'rock', form: 'tidehang', share: 0.7, about: true, tall: [0.6, 1.5] },
    ],
    down: [],
  },
};
