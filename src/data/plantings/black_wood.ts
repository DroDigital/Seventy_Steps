/**
 * The Black Wood, planted (2027-01-02; docs/FLORA.md, "the Black Wood's planting plan"): the wood of "the Black Goat of the Woods with a Thousand Young" (The Dunwich Horror, The Whisperer in Darkness), to whom
 * there is "abundance". The wood is a body, and it bears: its ground wears a pelt, its roots stand as ribs, its fruit is bags and lids. All of it lies, sweeps and runs toward her grove, and is thicker the
 * nearer that is. Their forms: render/planting/forms/black_wood.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const pelt = (share: number, low = 0.12, high = 0.23): Grown => ({ form: 'pelt', share, tall: [low, high] });
const fallen = (share: number, low = 0.1, high = 0.18): Grown => ({ form: 'fallen', share, tall: [low, high] });
const sinews = (share: number, high = 0.24): Grown => ({ form: 'sinews', share, tall: [0.13, high], thick: 0.5 });
const clutch = (share: number, high = 0.22): Grown => ({ form: 'clutch', share, tall: [0.1, high], thick: 0.42 });
const bracken = (share: number, high = 1.05, thick = 0.62): Grown => ({ form: 'bracken', share, tall: [0.5, high], thick });
const ribs = (share: number, high = 1.05, thick = 0.24): Grown => ({ form: 'ribs', share, tall: [0.5, high], thick });
const briers = (share: number, high = 1.3, thick = 0.5): Grown => ({ form: 'briers', share, tall: [0.6, high], thick });
const bearers = (share: number, high = 1, thick = 0.27): Grown => ({ form: 'bearers', share, tall: [0.5, high], thick });
const lids = (share: number, high = 0.66, thick = 0.4): Grown => ({ form: 'lids', share, tall: [0.3, high], thick });
const horns = (share: number, high = 0.95, thick = 0.13): Grown => ({ form: 'horns', share, tall: [0.42, high], thick });
const open = (share: number): Grown => ({ form: '', share });

const CAGE: Group = { form: 'cage', share: 1, tall: [1.5, 2.7], many: [1], spread: 2.6 };
const SLOES: Group = { form: 'sloes', share: 1, tall: [1.3, 2.3], many: [2, 3, 5], spread: 1.5 };
const RAMS: Group = { form: 'horns', share: 1, tall: [1.3, 3.6], many: [1, 2, 3], spread: 1.9 };
/** One that a man could walk into: in the lairs, where nothing else stands in its room. */
const GREAT_CAGE: Group = { form: 'cage', share: 1, tall: [3, 4.9], many: [1], spread: 2.6 };

export const BLACK_WOOD: Planting = {
  region: 'black_wood',
  heart: { boss: 'shub_niggurath', uneven: 14 },
  bands: { floor: 30, drift: 30, rise: 0.32, one: true },
  places: [
    { // the open wood: its pelt, with the horns in it; then leaves, and the bracken in those; what swells between the two
      id: 'wood', weight: 0.5, likes: {}, toward: true,
      floor: [pelt(0.3), sinews(0.1), fallen(0.34), clutch(0.05), pelt(0.21)],
      drifts: [horns(0.17), open(0.13), briers(0.1), bracken(0.32), lids(0.08), ribs(0.14), open(0.06)],
      tall: { share: 0.5, gathered: 38, of: [{ ...SLOES, share: 0.54 }, { ...CAGE, share: 0.18 }, { ...RAMS, share: 0.28 }] },
    },
    { // under the trees, where the leaves of every year lie as they fell
      id: 'shade', weight: 0.85, likes: { shade: [0.2, 0.5] }, toward: true,
      floor: [fallen(0.44, 0.11, 0.21), sinews(0.18), clutch(0.06), fallen(0.2), pelt(0.12)],
      drifts: [bracken(0.4), open(0.14), lids(0.16), bearers(0.2), open(0.1)],
      tall: { share: 0.34, gathered: 38, of: [{ ...SLOES, share: 0.7 }, { ...CAGE, share: 0.15 }, { ...RAMS, share: 0.15 }] },
    },
    { // "knee-deep": the hollows they have blown into
      id: 'hollow', weight: 1, likes: { hollow: [0.24, 0.46] }, toward: true,
      floor: [fallen(0.7, 0.17, 0.34), sinews(0.16, 0.3), clutch(0.14, 0.27)],
      drifts: [bracken(0.34, 1.2), bearers(0.36, 1.15, 0.34), open(0.1), lids(0.2)],
      tall: { share: 0.3, of: [{ ...SLOES, share: 1 }] },
    },
    { // the slopes: roots over roots, and the ribs of what lies under
      id: 'slope', weight: 0.95, likes: { slope: [0.17, 0.28] }, toward: true,
      floor: [sinews(0.34, 0.3), pelt(0.34), fallen(0.16), pelt(0.16)],
      drifts: [ribs(0.32, 1.1, 0.3), open(0.18), briers(0.3), open(0.2)],
      tall: { share: 0.4, gathered: 38, of: [{ ...CAGE, share: 0.4 }, { ...SLOES, share: 0.36 }, { ...RAMS, share: 0.24 }] },
    },
    { // the heads, against the sky: pelt, and horns in it
      id: 'heads', weight: 1, likes: { high: [7.4, 9] }, toward: true,
      floor: [pelt(0.62, 0.14, 0.27), open(0.06), pelt(0.2), fallen(0.12)],
      drifts: [horns(0.46, 1.2, 0.16), open(0.24), briers(0.16), open(0.14)],
      tall: { share: 0.5, of: [{ ...RAMS, share: 0.8 }, { ...CAGE, share: 0.2 }] },
    },
    { // about her grove: nothing but what runs to it, and lies with its head that way
      id: 'court', weight: 1.25, likes: { off: [96, 66] }, toward: true,
      floor: [sinews(0.34, 0.32), pelt(0.34, 0.13, 0.25), clutch(0.08, 0.26), pelt(0.24)],
      drifts: [ribs(0.3, 1.2, 0.3), horns(0.24, 1.2), bearers(0.24, 1.1), open(0.22)],
      tall: { share: 0.56, of: [{ ...CAGE, share: 0.62, tall: [1.8, 3] }, { ...RAMS, share: 0.38 }] },
    },
    { // against what was built here
      id: 'foot', weight: 1.35, likes: { wall: [0.52, 0.74] }, toward: true,
      floor: [fallen(0.4, 0.14, 0.26), clutch(0.14), pelt(0.3), sinews(0.16)],
      by: { of: 'wall', from: 1, to: 0.52 },
      runs: [
        [briers(0.6, 1.5, 0.7), open(0.4)],
        [lids(0.34), bracken(0.66)],
        [bearers(0.44, 1, 0.4), open(0.16), bracken(0.4)],
      ],
    },
    { // along the way in
      id: 'verge', weight: 1.7, likes: { road: [-1, 0, 4, 6] }, toward: true,
      floor: [fallen(0.3, 0.08, 0.13), pelt(0.34, 0.1, 0.18), sinews(0.2, 0.18), fallen(0.16)],
      by: { of: 'road', from: 0.8, to: 5.8 },
      runs: [
        [open(0.18), horns(0.34, 0.9, 0.24), open(0.06), bracken(0.42)],
        [open(0.26), briers(0.4, 1.2), bracken(0.34)],
        [open(0.2), lids(0.3, 0.7, 0.55), ribs(0.5, 1.1, 0.3)],
      ],
    },
  ],
  glades: { // where a beast has lain: its pelt pressed round, ribs and bracken about it
    every: 48, share: 0.72, tries: 6, radius: [4, 6.5], slope: 0.17, deep: 2.5,
    floor: [pelt(0.6, 0.1, 0.16), clutch(0.1), pelt(0.3, 0.1, 0.16)],
    rim: [ribs(0.3, 1.3, 0.4), bracken(0.42, 1.1, 0.8), lids(0.28, 0.8, 0.6)],
    hearts: [{ ...GREAT_CAGE, share: 0.6 }, { ...RAMS, share: 0.22, tall: [2.2, 4], many: [2, 3] }, { ...SLOES, share: 0.18, tall: [2, 2.6], many: [3] }],
  },
  groves: [
    { groves: 0, lone: 0, radius: [1, 1], apart: 6, avenue: { off: 3.8, every: 7.5 }, kinds: [{ kind: 'tree', form: 'sinew', weight: 1, tall: [8, 11], stout: 1.5 }] }, // "close as ribs": pair by pair down the way in
    {
      groves: 330, lone: 360, radius: [13, 27], apart: 4.1,
      kinds: [
        { kind: 'tree', form: 'sinew', weight: 0.46, tall: [7, 11.5], stout: 1.2 },
        { kind: 'pine', form: 'hemlock', weight: 0.24, tall: [9, 15] },
        { kind: 'tree', form: 'dead', weight: 0.14, tall: [6, 10], stout: 1.2 },
        { kind: 'tree', form: 'swamp', weight: 0.16, tall: [6, 9.5], stout: 1.2 },
      ],
    },
  ],
  solids: [{ form: 'black_roots', per: 230, many: [1, 1, 2], tall: [0.9, 1.9], likes: { slope: [0.5, 0.25] } }],
  climbs: {
    up: [
      { on: 'tree', form: 'mane', share: 0.62, tall: [1.2, 4.2] }, { on: 'monolith', form: 'mane', share: 0.85, about: true, tall: [1.2, 4] },
      { on: 'pillar', form: 'mane', share: 0.8, about: true, tall: [1, 3.6] }, { on: 'ruin', form: 'mane', share: 0.75, tall: [0.9, 3] },
      { on: 'wall', form: 'mane', share: 0.6, tall: [0.7, 1.8] }, { on: 'rock', form: 'mane', share: 0.4, tall: [0.6, 1.4] },
    ],
    down: [{ form: 'beards', share: 0.7, many: 7, long: [0.6, 2.6] }],
  },
};
