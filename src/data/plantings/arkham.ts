/**
 * The hills west of Arkham, planted (2027-01-01; docs/FLORA.md, "Arkham's planting plan"; The Colour Out of Space). All of it is laid by how far off the Colour's well is (`heart`): about the court nothing
 * but grey dust; at the rim of that the husks of what grew there, bent to the well, and the dead trunks; then what it has only sickened; and past a hundred and forty metres the country as it always was,
 * too thick, all weeds and briers. Their forms: render/planting/forms/arkham.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const mat = (share: number, low = 0.26, high = 0.5): Grown => ({ form: 'matgrass', share, tall: [low, high] });
const pale = (share: number, low = 0.32, high = 0.46): Grown => ({ form: 'palegrass', share, tall: [low, high] });
const mould = (share: number): Grown => ({ form: 'mould', share, tall: [0.07, 0.15] });
/** What lies about in the dust, here and there: the dust itself is the ground's (written before an `open`, which has the places it leaves). */
const ash = (share: number, few: number): Grown => ({ form: 'ash', share, tall: [0.18, 0.28], few });
const brier = (share: number, low = 0.55, high = 1.1): Grown => ({ form: 'brier', share, tall: [low, high] });
const rod = (share: number, high = 1.15): Grown => ({ form: 'goldenrod', share, tall: [0.6, high] });
const dock = (share: number, high = 0.95): Grown => ({ form: 'burdock', share, tall: [0.5, high] });
const hoods = (share: number, high = 0.5): Grown => ({ form: 'hoods', share, tall: [0.26, high] });
/** Bunches of dead grass, each by itself with the ground bare about it: straw where it is only sick, grey where it has had its life drawn out of it. */
const tufts = (share: number, form: 'paletuft' | 'husktuft' = 'paletuft', low = 0.38, high = 0.84, thick = 0.4): Grown => ({ form, share, tall: [low, high], thick });
const open = (share: number): Grown => ({ form: '', share });

const THICKET: Group = { form: 'thicket', share: 1, tall: [1.8, 3.2], many: [1, 2, 3], spread: 2.3 };
/** The plume and the cane of the meadow, and too much of them: over a man's head. */
const PLUMES: Group = { form: 'goldenrod', share: 1, tall: [1.7, 2.7], many: [3, 5, 7], spread: 1.1 };
const ARCHES: Group = { form: 'brier', share: 1, tall: [1.7, 2.6], many: [1, 2, 3], spread: 1.9 };
const SKUNKS: Group = { form: 'skunk_cabbage', share: 1, tall: [0.75, 1.15], many: [1, 2, 3], spread: 1.2 };
const HOLLYHOCKS: Group = { form: 'hollyhock', share: 1, tall: [1.8, 3.1], many: [3, 5, 7], spread: 0.9 };
const STALKS: Group = { form: 'huskstalk', share: 1, tall: [1.5, 2.9], many: [1, 3, 5], spread: 1 };

export const ARKHAM: Planting = {
  region: 'arkham',
  heart: { boss: 'colour_out_of_space', uneven: 15 },
  bands: { floor: 18, drift: 25, rise: 0.22 },
  places: [
    {
      id: 'verge', weight: 1.5, likes: { road: [-1, 0, 4.6, 6.6] },
      floor: [mat(0.8, 0.14, 0.34), mould(0.2)],
      by: { of: 'road', from: 0.5, to: 6.5 },
      runs: [
        [open(0.3), brier(0.7, 0.6, 1.1)],
        [open(0.26), dock(0.22, 0.75), rod(0.52, 1.05)],
        [open(0.5), hoods(0.2, 0.42), brier(0.3, 0.5, 0.9)],
        [open(0.24), rod(0.26, 0.8), brier(0.5)],
      ],
    },
    { id: 'ash', weight: 9, likes: { off: [84, 76] }, floor: [ash(0.3, 0.1), open(0.16), ash(0.14, 0.34), open(0.4)] },
    {
      id: 'husk', weight: 7, likes: { off: [70, 80, 96, 106] }, toward: true,
      floor: [ash(0.2, 0.16), open(0.14), { form: 'huskgrass', share: 0.5, tall: [0.14, 0.3], few: 0.55 }, open(0.04), ash(0.12, 0.34), open(0.01)],
      drifts: [open(0.1), tufts(0.28, 'husktuft'), { form: 'huskbrier', share: 0.14, tall: [0.5, 1.05] }, open(0.12), tufts(0.22, 'husktuft', 0.34, 0.72, 0.3), { form: 'huskrod', share: 0.14, tall: [0.5, 0.95] }],
      tall: { share: 0.5, gathered: 20, of: [STALKS] },
    },
    {
      id: 'sick', weight: 5, likes: { off: [94, 104, 136, 150] }, toward: true,
      floor: [{ ...pale(0.46, 0.22, 0.38), few: 0.72 }, mould(0.2), { ...pale(0.34, 0.2, 0.32), few: 0.72 }, mould(0.04)],
      drifts: [open(0.06), tufts(0.2), { form: 'swollenbrier', share: 0.18, tall: [0.6, 1.15], thick: 0.55 }, open(0.06), { form: 'greyaster', share: 0.18, tall: [0.5, 0.9] }, tufts(0.16), { form: 'crookrod', share: 0.16, tall: [0.6, 1.1] }],
      tall: { share: 0.5, gathered: 20, of: [{ ...HOLLYHOCKS, share: 0.7 }, { form: 'swollenbrier', share: 0.3, tall: [1.4, 2.3], many: [1, 2, 3], spread: 1.7 }] },
    },
    {
      id: 'meadow', weight: 0.5, likes: {},
      floor: [mat(0.72), mould(0.06), mat(0.22, 0.2, 0.34)],
      drifts: [open(0.08), rod(0.2), tufts(0.14), brier(0.22, 0.6, 1.2), open(0.06), dock(0.12), tufts(0.12), rod(0.06, 0.9)],
      tall: { share: 0.6, gathered: 22, of: [{ ...THICKET, share: 0.42 }, { ...PLUMES, share: 0.34 }, { ...ARCHES, share: 0.24 }] },
    },
    {
      id: 'eaves', weight: 1, likes: { shade: [0.04, 0.12, 0.3, 0.44] },
      floor: [mould(0.44), mat(0.56, 0.2, 0.36)],
      drifts: [hoods(0.24), open(0.14), dock(0.22), open(0.1), brier(0.3)],
      tall: { share: 0.44, gathered: 20, of: [{ ...SKUNKS, share: 0.3 }, { ...THICKET, share: 0.45 }, { ...PLUMES, share: 0.25 }] },
    },
    {
      id: 'wood', weight: 1.25, likes: { shade: [0.3, 0.46] },
      floor: [mould(0.86), mat(0.14, 0.16, 0.28)],
      drifts: [hoods(0.36, 0.56), open(0.3), brier(0.16, 0.4, 0.8), open(0.18)],
      tall: { share: 0.22, of: [SKUNKS] },
    },
    {
      id: 'wall', weight: 1.35, likes: { wall: [0.25, 0.6] },
      floor: [mat(0.6, 0.2, 0.4), mould(0.4)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [
        [dock(0.44, 0.8), open(0.56)],
        [brier(0.5, 0.5, 0.95), rod(0.26, 0.9), open(0.24)],
        [open(0.4), rod(0.4, 0.9), open(0.2)],
      ],
    },
    {
      id: 'bank', weight: 1.7, likes: { over: [1.7, 1.1] },
      floor: [mould(0.5), mat(0.5, 0.2, 0.4)],
      by: { of: 'over', from: -0.35, to: 1.5 },
      runs: [
        [{ form: 'tussock', share: 0.66, tall: [0.55, 1] }, hoods(0.34)],
        [{ form: 'tussock', share: 0.4, tall: [0.5, 0.9] }, open(0.24), hoods(0.36)],
      ],
    },
  ],
  glades: {
    every: 54, share: 0.6, radius: [2.8, 4.4], slope: 0.34, off: [150, 158],
    floor: [mould(1)],
    rim: [hoods(0.6, 0.55), brier(0.4, 0.5, 0.9)],
    deep: 1.6,
    hearts: [{ ...SKUNKS, many: [3], spread: 1 }],
  },
  groves: [
    { // "The trees grew too thickly, and their trunks were too big for any healthy New England wood"
      groves: 480, lone: 1000, radius: [12, 23], apart: 4.8, off: [132, 156],
      kinds: [
        { kind: 'tree', form: 'oak', weight: 0.6, tall: [7, 11], stout: 1.9 },
        { kind: 'tree', form: 'elm', weight: 0.25, tall: [7, 10], stout: 1.6 },
        { kind: 'tree', form: 'willow', weight: 0.15, tall: [6, 9], stout: 1.6 },
      ],
    },
    { // Nahum's orchard, tree behind tree as he set them, with what came to it: "the fruit was coming out grey and dwarfed and tasteless"
      groves: 300, lone: 0, radius: [11, 17], apart: 5, rows: true, off: [80, 86, 112, 122],
      kinds: [{ kind: 'tree', form: 'apple', weight: 1, tall: [3, 4.4], stout: 1.6 }],
    },
    { // "sickly and stunted, and many dead trunks stood or lay rotting at the rim"
      groves: 620, lone: 900, radius: [8, 14], apart: 4.6, off: [72, 82, 104, 128],
      kinds: [
        { kind: 'tree', form: 'dead', weight: 0.55, tall: [3.4, 7.5], stout: 1.3 },
        { kind: 'tree', form: 'blasted', weight: 0.45, tall: [3, 6.5], stout: 1.4 },
      ],
    },
  ],
  climbs: {
    up: [
      { on: 'ruin', form: 'bittersweet', share: 0.8, tall: [0.8, 2.6] },
      { on: 'wall', form: 'bittersweet', share: 0.55, tall: [0.5, 1.2] },
      { on: 'house', form: 'bittersweet', share: 0.3, tall: [3, 6.5], rich: 0.6 },
      { on: 'house', form: 'bittersweet', share: 0.3, tall: [1.6, 4.4] },
      { on: 'pillar', form: 'bittersweet', share: 0.7, tall: [1, 3] },
      { on: 'tree', form: 'bittersweet', share: 0.4, tall: [1.2, 3.6] },
    ],
    down: [{ form: 'grapevine', share: 0.34, many: 3, long: [1, 2.3] }],
  },
};
