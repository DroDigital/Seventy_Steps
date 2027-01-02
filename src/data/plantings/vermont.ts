/**
 * Vermont, planted (2027-01-01; docs/FLORA.md, "Vermont's planting plan"): the "crowded green hills and endless trickle of brooks" of The Whisperer in Darkness, its "solid, luxuriant masses of forest", its
 * "untainted pastures edged with gay autumnal blossoms", its "precipices of fragrant brier and meadow-grass", and its "curious circles of stones, with the grass around them worn away". One family: what is
 * level, what is a cushion, and white stems by threes. Their forms: render/planting/forms/vermont.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const grass = (share: number, low = 0.26, high = 0.46): Grown => ({ form: 'hillgrass', share, tall: [low, high] });
const copper = (share: number, high = 0.56): Grown => ({ form: 'coppergrass', share, tall: [0.3, high] });
const moss = (share: number, high = 0.18): Grown => ({ form: 'moss', share, tall: [0.105, high] });
const litter = (share: number): Grown => ({ form: 'litter', share, tall: [0.115, 0.175] });
const berries = (share: number): Grown => ({ form: 'bunchberry', share, tall: [0.13, 0.2] });
const firs = (share: number): Grown => ({ form: 'clubmoss', share, tall: [0.12, 0.22] });
const hummocks = (share: number): Grown => ({ form: 'hummock', share, tall: [0.18, 0.36] });
const hayfern = (share: number, low = 0.4, high = 0.66): Grown => ({ form: 'hayfern', share, tall: [low, high] });
const woodfern = (share: number, high = 0.42): Grown => ({ form: 'woodfern', share, tall: [0.24, high] });
const royal = (share: number, high = 1.25): Grown => ({ form: 'royal', share, tall: [0.75, high] });
const asters = (share: number, high = 0.8): Grown => ({ form: 'asters', share, tall: [0.48, high] });
const hobble = (share: number, high = 1.5): Grown => ({ form: 'hobblebush', share, tall: [0.85, high], thick: 0.5 });
/** Young trees in a thicket, each with room about it. */
const young = (form: 'hemlock' | 'beech', share: number, high = 2.7, thick = 0.11): Grown => ({ form, share, tall: [1, high], thick });
const open = (share: number): Grown => ({ form: '', share });

const BIRCHES: Group = { form: 'birches', share: 1, tall: [3, 4.8], many: [1, 3], spread: 1.9 };
const HEMLOCKS: Group = { form: 'hemlock', share: 1, tall: [1.5, 3.4], many: [3, 5, 1], spread: 1.25 };
const BEECHES: Group = { form: 'beech', share: 1, tall: [1.7, 3.4], many: [3, 5], spread: 1.35 };
const JUNIPERS: Group = { form: 'juniper', share: 1, tall: [0.55, 0.95], many: [3, 5, 1], spread: 1.7 };
const HOBBLES: Group = { form: 'hobblebush', share: 1, tall: [1.2, 1.9], many: [3, 5], spread: 1.1 };

export const VERMONT: Planting = {
  region: 'vermont',
  bands: { floor: 26, drift: 46, rise: 0.1 },
  places: [
    { // the old sheep pastures, gone to hay-scented fern: a pale sea, with the junipers in it like rocks
      id: 'pasture', weight: 0.5, likes: {},
      floor: [grass(0.34), copper(0.2), grass(0.2, 0.3, 0.5), moss(0.12), copper(0.08), berries(0.06)],
      drifts: [open(0.16), hayfern(0.34), open(0.1), hayfern(0.2, 0.36, 0.56), { form: 'goldenrod', share: 0.1, tall: [0.6, 0.95] }, open(0.1)],
      tall: { share: 0.44, gathered: 40, of: [{ ...JUNIPERS, share: 0.4 }, { ...BIRCHES, share: 0.34 }, { ...HEMLOCKS, share: 0.14 }, { ...BEECHES, share: 0.12 }] },
    },
    { // "precipices of fragrant brier and meadow-grass"
      id: 'steep', weight: 0.95, likes: { slope: [0.3, 0.5] },
      floor: [grass(0.55, 0.3, 0.5), hummocks(0.2), grass(0.25)],
      drifts: [{ form: 'brier', share: 0.3, tall: [0.6, 1.15], thick: 0.6 }, open(0.16), hayfern(0.3, 0.4, 0.62), young('hemlock', 0.14, 2.4, 0.09), open(0.1)],
      tall: { share: 0.12, of: [{ ...HEMLOCKS, share: 0.6 }, { ...JUNIPERS, share: 0.4 }] },
    },
    { // "crowded green precipices": where nothing can be mown or grazed, and what takes root hangs
      id: 'precipice', weight: 1.32, likes: { slope: [0.52, 0.72] },
      floor: [hummocks(0.36), grass(0.26, 0.34, 0.54), copper(0.16), moss(0.22, 0.22)],
      drifts: [woodfern(0.34, 0.5), { form: 'brier', share: 0.2, tall: [0.6, 1.1], thick: 0.6 }, hayfern(0.26, 0.4, 0.62), young('hemlock', 0.12, 2.2, 0.08), open(0.08)],
      tall: { share: 0.14, of: [{ ...HEMLOCKS, share: 0.7 }, { ...HOBBLES, share: 0.3 }] },
    },
    { // where the boughs end: "edged with gay autumnal blossoms"
      id: 'hem', weight: 1.02, likes: { shade: [0.01, 0.05, 0.16, 0.26] },
      floor: [grass(0.4), litter(0.35), berries(0.25)],
      drifts: [asters(0.32), { form: 'goldenrod', share: 0.13, tall: [0.65, 1] }, royal(0.2), young('beech', 0.12), { form: 'blueasters', share: 0.09, tall: [0.45, 0.7] }, hayfern(0.14)],
      tall: { share: 0.42, of: [{ ...BEECHES, share: 0.32 }, { ...HOBBLES, share: 0.22 }, { ...BIRCHES, share: 0.46 }] },
    },
    { // "solid, luxuriant masses of forest"
      id: 'wood', weight: 1.25, likes: { shade: [0.14, 0.34] },
      floor: [moss(0.3, 0.2), litter(0.2), berries(0.14), hummocks(0.14), firs(0.12), litter(0.1)],
      drifts: [woodfern(0.28), young('hemlock', 0.16), woodfern(0.12), hobble(0.15), open(0.05), young('beech', 0.13), hayfern(0.11, 0.34, 0.54)],
      tall: { share: 0.44, of: [{ ...HEMLOCKS, share: 0.46 }, { ...BEECHES, share: 0.28 }, { ...HOBBLES, share: 0.12 }, { ...BIRCHES, share: 0.14 }] },
    },
    { // "the endless trickle of brooks": one hears them, and sees the tussocks that stand in them
      id: 'spring', weight: 1.34, likes: { hollow: [0.55, 1] },
      floor: [moss(0.46, 0.22), hummocks(0.34), berries(0.2)],
      drifts: [{ form: 'tussock', share: 0.44, tall: [0.6, 1.05], thick: 0.6 }, royal(0.3, 1.3), { form: 'tussock', share: 0.26, tall: [0.5, 0.85], thick: 0.5 }],
      tall: { share: 0.2, of: [{ ...HEMLOCKS, share: 0.5 }, { ...HOBBLES, share: 0.5 }] },
    },
    {
      id: 'wall', weight: 1.36, likes: { wall: [0.3, 0.62] },
      floor: [moss(0.45), berries(0.25), litter(0.3)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [[woodfern(0.5), open(0.2), asters(0.3)], [open(0.3), hayfern(0.7, 0.38, 0.56)], [{ form: 'brier', share: 0.5, tall: [0.55, 0.95], thick: 0.6 }, open(0.5)]],
    },
    { // what frames a road: low, then level ferns, then shrubs in their shelves
      id: 'verge', weight: 1.5, likes: { road: [-1, 0, 5, 7] },
      floor: [litter(0.4), moss(0.34), grass(0.26, 0.2, 0.34)],
      by: { of: 'road', from: 0.5, to: 6.5 },
      runs: [
        [open(0.2), hayfern(0.38, 0.36, 0.56), { ...hobble(0.42, 1.6), thick: 0.62 }], // (the hobblebush four metres from the road: nearer, it filled the lens of who walks there)
        [open(0.24), asters(0.34), royal(0.42)],
        [open(0.2), woodfern(0.4, 0.46), open(0.1), asters(0.3)],
        [open(0.2), hayfern(0.5), { form: 'goldenrod', share: 0.3, tall: [0.65, 1] }],
      ],
      tall: { share: 0.34, of: [{ ...BEECHES, share: 0.4 }, { ...BIRCHES, share: 0.3 }, { ...HEMLOCKS, share: 0.3 }] },
    },
  ],
  glades: { // the "curious circles", worn bare by what comes there
    every: 48, share: 0.5, radius: [4.2, 7], slope: 0.26,
    floor: [open(0.34), moss(0.3, 0.12), open(0.16), litter(0.2)],
    rim: [hayfern(0.4, 0.44, 0.7), asters(0.3, 0.85), royal(0.3)],
    deep: 3.2,
    hearts: [{ ...BIRCHES, share: 0.55, many: [3] }, { ...BEECHES, share: 0.25 }, { ...JUNIPERS, share: 0.2 }],
  },
  groves: {
    groves: 400, lone: 320, radius: [15, 29], apart: 4,
    kinds: [
      { kind: 'pine', form: 'hemlock', weight: 0.42, tall: [8, 14] },
      { kind: 'tree', form: 'birch', weight: 0.3, tall: [7, 11] },
      { kind: 'tree', form: 'maple', weight: 0.18, tall: [6.5, 10], stout: 1.2 },
      { kind: 'pine', form: 'spruce', weight: 0.1, tall: [7, 12] },
    ],
  },
  solids: [{ form: 'nurse_log', per: 130, tall: [0.8, 1.25], likes: { shade: [0.06, 0.3], slope: [-1, 0, 0.35, 0.5] } }],
  climbs: {
    up: [
      { on: 'tree', form: 'sleeve', share: 0.6, tall: [0.6, 2.4] },
      { on: 'rock', form: 'sleeve', share: 0.55, tall: [0.4, 1.4] },
      { on: 'wall', form: 'sleeve', share: 0.55, tall: [0.4, 0.9] },
      { on: 'ruin', form: 'creeper', share: 0.7, tall: [0.8, 2.8] },
      { on: 'house', form: 'creeper', share: 0.6, tall: [1.6, 4.8] },
      { on: 'pillar', form: 'creeper', share: 0.6, tall: [1, 3] },
    ],
    down: [{ form: 'beard', share: 0.6, many: 10, long: [0.3, 1] }],
  },
  sheds: { form: 'birches', colours: [[0.75, 0.58, 0.28], [0.78, 0.6, 0.42], [0.6, 0.36, 0.26]], rate: 2 },
};
