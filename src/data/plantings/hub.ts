/**
 * The university's land, planted (2027-01-01; docs/FLORA.md, "The university's planting plan"): a college's lawns, its hedges and borders, kept until lately, in the last week of October. By the ways the
 * grass is still short, with a hedge or a border along both sides; past them it has seeded; leaves lie in heaps under the elms and along every wall; ivy is on what stands. Their forms:
 * render/planting/forms/hub.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const turf = (share: number): Grown => ({ form: 'turf', share, tall: [0.06, 0.11] });
const seeding = (share: number, low = 0.3, high = 0.52): Grown => ({ form: 'seeding', share, tall: [low, high] });
/** Little bluestem, in bunches: what a hayfield of these parts goes to when nobody cuts it. */
const bunches = (share: number, high = 0.8, thick = 0.36): Grown => ({ form: 'bluestem', share, tall: [0.4, high], thick });
const leaves = (share: number): Grown => ({ form: 'leaves', share, tall: [0.07, 0.16] });
const ivy = (share: number): Grown => ({ form: 'groundivy', share, tall: [0.1, 0.2] });
const heaps = (share: number, high = 0.42): Grown => ({ form: 'leafheap', share, tall: [0.2, high] });
const white = (share: number, high = 0.95): Grown => ({ form: 'asterwhite', share, tall: [0.55, high] });
const blue = (share: number, high = 0.85): Grown => ({ form: 'asterblue', share, tall: [0.5, high] });
const tansy = (share: number, high = 1.05): Grown => ({ form: 'tansy', share, tall: [0.6, high] });
const honesty = (share: number, high = 1): Grown => ({ form: 'honesty', share, tall: [0.6, high], thick: 0.4 });
const open = (share: number): Grown => ({ form: '', share });

const YEWS: Group = { form: 'yew', share: 1, tall: [1.9, 3.3], many: [1, 2, 3], spread: 1.9 };
const BEECHES: Group = { form: 'beechwild', share: 1, tall: [1.9, 3.3], many: [1, 2, 3], spread: 2.3 };
/** Somebody's shapes in yew, mostly one by itself, as high as a man or a little higher (2027-01-02: at four metres, by threes, they stood before the houses). */
const SHAPES: Group = { form: 'topiary', share: 1, tall: [1.7, 2.7], many: [1, 1, 2], spread: 2.2 };
const HIPS: Group = { form: 'hips', share: 1, tall: [1.3, 1.9], many: [3, 5], spread: 1.1 };

export const HUB: Planting = {
  region: 'hub',
  bands: { floor: 22, drift: 28, rise: 0.2 },
  view: [0.46, 0.008], // (2027-01-02: asters and tansy to the knee stood between him and the village: it lies over an open meadow, and they frame it)
  places: [
    {
      id: 'verge', weight: 1.5, likes: { road: [-1, 0, 4.8, 6.8] },
      floor: [turf(0.72), leaves(0.28)],
      by: { of: 'road', from: 0.5, to: 6.5 },
      runs: [
        [open(0.38), { form: 'box', share: 0.24, tall: [0.84, 0.95] }, open(0.1), white(0.16), blue(0.12, 0.7)],
        [open(0.28), { form: 'mums', share: 0.2, tall: [0.34, 0.5] }, open(0.06), tansy(0.24, 0.85), { form: 'beech', share: 0.22, tall: [1.05, 1.3] }],
        [open(0.5), heaps(0.22, 0.5), open(0.28)],
        [open(0.38), { form: 'funkia', share: 0.14, tall: [0.28, 0.42] }, { form: 'box', share: 0.24, tall: [0.88, 1] }, honesty(0.24)],
      ],
    },
    {
      id: 'field', weight: 0.5, likes: {},
      floor: [{ ...seeding(0.4, 0.24, 0.44), few: 0.5 }, turf(0.18), leaves(0.12), { ...seeding(0.2, 0.22, 0.38), few: 0.5 }, leaves(0.1)], // (in tussocks, with the old lawn and what fell on it between them)
      drifts: [
        bunches(0.12), { ...blue(0.06), thick: 0.7 }, bunches(0.38, 0.8, 0.42), tansy(0.07), { ...white(0.05), thick: 0.55 }, bunches(0.1, 0.7),
        { form: 'hips', share: 0.06, tall: [0.8, 1.35], thick: 0.34 }, { form: 'beechwild', share: 0.06, tall: [1.3, 2.3], thick: 0.055 }, honesty(0.05), heaps(0.05),
      ],
      tall: { share: 0.46, gathered: 25, of: [{ ...HIPS, share: 0.24 }, { ...BEECHES, share: 0.3 }, { ...YEWS, share: 0.2 }, { ...SHAPES, share: 0.26 }] },
    },
    {
      id: 'kept', weight: 0.9, likes: { road: [-1, 0, 9, 13] },
      floor: [turf(0.62), leaves(0.2), turf(0.18)],
      drifts: [open(0.62), heaps(0.14), open(0.14), { form: 'mums', share: 0.1, tall: [0.35, 0.5] }],
      tall: { share: 0.3, gathered: 22, of: [{ ...SHAPES, share: 0.4 }, { ...YEWS, share: 0.28 }, { ...BEECHES, share: 0.32 }] },
    },
    {
      id: 'elms', weight: 1.25, likes: { shade: [0.16, 0.42] },
      floor: [leaves(0.56), ivy(0.34), { form: 'ringcaps', share: 0.1, tall: [0.09, 0.17] }],
      drifts: [{ form: 'snowberry', share: 0.18, tall: [0.55, 0.95], thick: 0.5 }, open(0.3), heaps(0.26, 0.5), open(0.26)],
      tall: { share: 0.14, of: [{ ...YEWS, share: 1 }] },
    },
    {
      id: 'wall', weight: 1.35, likes: { wall: [0.25, 0.6] },
      floor: [leaves(0.44), ivy(0.4), turf(0.16)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [
        [heaps(0.3, 0.55), { form: 'funkia', share: 0.3, tall: [0.3, 0.46] }, open(0.4)],
        [{ form: 'box', share: 0.3, tall: [0.66, 0.9] }, { form: 'mums', share: 0.32, tall: [0.34, 0.52] }, open(0.38)],
        [honesty(0.3, 0.9), { form: 'funkia', share: 0.26, tall: [0.26, 0.4] }, open(0.44)],
        [{ form: 'hips', share: 0.3, tall: [0.7, 1.15], thick: 0.34 }, heaps(0.3), open(0.4)],
      ],
    },
  ],
  glades: { // a round lawn with a clipped tree in its middle, and the ring that has come up in it: toadstools, where the grass stops being his who mowed it
    every: 56, share: 0.6, tries: 2, radius: [3.8, 6.6], slope: 0.3,
    floor: [turf(1)],
    rings: [
      { wide: 0.74, floor: [turf(0.8), leaves(0.2)] },
      { wide: 0.14, floor: [{ form: 'ringcaps', share: 1, tall: [0.16, 0.3] }] },
      { wide: 0.12, floor: [turf(1)] },
    ],
    rim: [white(0.4, 0.85), blue(0.36, 0.75), { form: 'mums', share: 0.24, tall: [0.36, 0.5] }],
    deep: 1.5,
    hearts: [{ ...SHAPES, share: 0.45, many: [1] }, { ...YEWS, share: 0.3, many: [1] }, { form: 'mums', share: 0.25, tall: [0.42, 0.6], many: [5, 7], spread: 0.7 }],
  },
  groves: [
    { // the college's walks, under elms, a pair and a pair, as along any such college's
      groves: 0, lone: 0, radius: [1, 1], apart: 6, avenue: { off: 3.5, every: 13 },
      kinds: [{ kind: 'tree', form: 'elm', weight: 1, tall: [9, 12.5], stout: 1.1 }],
    },
    {
      groves: 190, lone: 520, radius: [11, 21], apart: 5.4,
      kinds: [
        { kind: 'tree', form: 'elm', weight: 0.5, tall: [7.5, 11.5], stout: 1.15 },
        { kind: 'tree', form: 'oak', weight: 0.3, tall: [6, 9], stout: 1.3 },
        { kind: 'tree', form: 'maple', weight: 0.2, tall: [6, 9] },
      ],
    },
    { // a wood somebody set out with a line: trunk behind trunk, all of an age
      groves: 70, lone: 0, radius: [13, 19], apart: 6.2, rows: true,
      kinds: [{ kind: 'tree', form: 'elm', weight: 1, tall: [9.5, 11.5], stout: 1 }],
    },
  ],
  climbs: {
    up: [
      { on: 'pillar', form: 'ivy', share: 0.8, tall: [1, 4] },
      { on: 'ruin', form: 'ivy', share: 0.85, tall: [0.8, 2.8] },
      { on: 'wall', form: 'ivy', share: 0.7, tall: [0.5, 1.2] },
      { on: 'house', form: 'ivy', share: 0.5, tall: [4, 8], rich: 0.8 },
      { on: 'house', form: 'creeper', share: 0.32, tall: [3.4, 7], rich: 0.7 },
      { on: 'tree', form: 'ivy', share: 0.34, tall: [0.9, 3] },
    ],
    down: [],
  },
  sheds: { form: 'beech', colours: [[0.6, 0.4, 0.24], [0.72, 0.56, 0.3], [0.5, 0.32, 0.2]], rate: 2 },
};
