/**
 * Providence and Kingsport, planted (2027-01-02; docs/FLORA.md, "Providence's planting plan"; The Shunned House, The Festival): a hill of old gardens that has come to belong to its dead. What hangs, and
 * what creeps: levels of long grass pale with the first rime, banks between them black with periwinkle, yews like shut doors, weeping elms to the ground, last summer's hydrangeas gone to paper over the
 * fences; and about one house on Benefit Street what should not have grown at all. Their forms: render/planting/forms/providence.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const rime = (share: number, low = 0.28, high = 0.5): Grown => ({ form: 'rime', share, tall: [low, high] });
const close = (share: number): Grown => ({ form: 'close', share, tall: [0.07, 0.13] });
const myrtle = (share: number, high = 0.17): Grown => ({ form: 'myrtle', share, tall: [0.1, high] });
const fallen = (share: number): Grown => ({ form: 'fallen', share, tall: [0.06, 0.12] });
const hydrangea = (share: number, high = 1.3, thick = 0.26): Grown => ({ form: 'hydrangea', share, tall: [0.75, high], thick });
const hellebore = (share: number, high = 0.46, thick = 0.92): Grown => ({ form: 'hellebore', share, tall: [0.28, high], thick });
const weeping = (share: number, high = 1.25): Grown => ({ form: 'pendula', share, tall: [0.8, high], thick: 0.5 });
const immortelle = (share: number, high = 0.8): Grown => ({ form: 'immortelle', share, tall: [0.46, high], thick: 0.7 });
const open = (share: number): Grown => ({ form: '', share });

const YEWS: Group = { form: 'yewflame', share: 1, tall: [2.2, 4.4], many: [1, 2, 3, 5], spread: 1.7 };
const WEEPER: Group = { form: 'weeper', share: 1, tall: [2.9, 4.4], many: [1, 1, 2], spread: 4 };
const HEADS: Group = { form: 'hydrangea', share: 1, tall: [1.1, 1.6], many: [1, 3], spread: 1.5 };
const SWOLLEN: Group = { form: 'ghostweed', share: 1, tall: [1.5, 2.9], many: [3, 5], spread: 1.1 };

export const PROVIDENCE: Planting = {
  region: 'providence',
  heart: { dungeon: 'shunned_cellar', uneven: 14 },
  bands: { floor: 24, drift: 28, rise: 0.24 },
  places: [
    {
      id: 'verge', weight: 1.5, likes: { road: [-1, 0, 4.6, 6.4] },
      floor: [myrtle(0.6, 0.13), close(0.22), fallen(0.18)],
      by: { of: 'road', from: 0.5, to: 6.4 },
      runs: [
        [open(0.34), hydrangea(0.4, 1.15, 0.3), open(0.26)],
        [open(0.16), hellebore(0.24, 0.36), open(0.1), weeping(0.28, 1.1), hydrangea(0.22, 1.3, 0.3)],
        [open(0.4), immortelle(0.3, 0.7), { form: 'yewflame', share: 0.3, tall: [1.3, 1.7], thick: 0.12 }],
        [open(0.2), hellebore(0.26, 0.36), open(0.1), hydrangea(0.3, 1.2, 0.3), open(0.14)],
      ],
    },
    { // "long, queerly pale grass, and nightmarishly misshapen weeds in the high terraced yard where birds never lingered"
      id: 'yard', weight: 4, likes: { off: [-2, -1, 74, 90] }, toward: true,
      floor: [{ form: 'ghostgrass', share: 0.42, tall: [0.44, 0.74] }, open(0.1), { form: 'ghostgrass', share: 0.24, tall: [0.2, 0.34] }, fallen(0.24)],
      drifts: [open(0.16), { form: 'ghostweed', share: 0.3, tall: [0.8, 1.7], thick: 0.3 }, open(0.2), { form: 'ghostweed', share: 0.18, tall: [0.6, 1.2], thick: 0.2 }, open(0.2)],
      tall: { share: 0.4, gathered: 24, of: [SWOLLEN] },
    },
    { // the levels of the old terraces
      id: 'terrace', weight: 0.5, likes: {},
      floor: [rime(0.46), myrtle(0.16), rime(0.3, 0.2, 0.34), close(0.08)],
      drifts: [open(0.16), immortelle(0.18), open(0.12), weeping(0.14), open(0.1), hydrangea(0.12, 1.35, 0.14), open(0.06), hellebore(0.12)],
      tall: { share: 0.62, gathered: 26, of: [{ ...YEWS, share: 0.54 }, { ...WEEPER, share: 0.34 }, { ...HEADS, share: 0.12 }] },
    },
    { // and what holds their banks: dark under the pale
      id: 'bank', weight: 1, likes: { slope: [0.15, 0.3] },
      floor: [myrtle(0.84, 0.2), fallen(0.16)],
      drifts: [open(0.2), hellebore(0.2), open(0.22), weeping(0.16), open(0.22)],
      tall: { share: 0.4, gathered: 24, of: [{ ...YEWS, share: 0.76 }, { ...HEADS, share: 0.24 }] },
    },
    { // where the cold lies at night: white
      id: 'frost', weight: 0.9, likes: { high: [4.5, 3.7], slope: [0.2, 0.1] },
      floor: [{ form: 'hoar', share: 0.8, tall: [0.3, 0.56] }, close(0.2)],
      drifts: [open(0.4), weeping(0.2), open(0.3), immortelle(0.1)],
      tall: { share: 0.36, gathered: 26, of: [{ ...YEWS, share: 0.5 }, { ...WEEPER, share: 0.5 }] },
    },
    {
      id: 'shade', weight: 1.2, likes: { shade: [0.24, 0.5] },
      floor: [myrtle(0.44, 0.18), fallen(0.24), rime(0.24, 0.22, 0.36), close(0.08)],
      drifts: [open(0.26), hellebore(0.24), open(0.2), weeping(0.12), open(0.18)],
      tall: { share: 0.24, of: [{ ...YEWS, share: 1 }] },
    },
    {
      id: 'wall', weight: 1.35, likes: { wall: [0.24, 0.6] },
      floor: [myrtle(0.66, 0.2), fallen(0.34)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [
        [hydrangea(0.64, 1.35, 0.36), open(0.36)],
        [weeping(0.34, 1.15), hellebore(0.36), open(0.3)],
        [hydrangea(0.4, 1.2, 0.36), open(0.24), hellebore(0.36)],
        [{ form: 'yewflame', share: 0.34, tall: [1.3, 2.1], thick: 0.16 }, open(0.1), hellebore(0.3), open(0.26)],
      ],
    },
  ],
  glades: { // somebody's plot: the weeping elm they planted over it, myrtle under that, a ring of Christmas roses, and yews about it
    every: 58, share: 0.62, tries: 3, radius: [4, 6.2], slope: 0.22,
    floor: [myrtle(0.6, 0.13), rime(0.4, 0.16, 0.26)],
    rings: [
      { wide: 0.5, floor: [myrtle(1, 0.15)] },
      { wide: 0.24, floor: [myrtle(1, 0.14)], stand: [hellebore(1, 0.44, 0.9)] },
      { wide: 0.26, floor: [rime(0.7, 0.14, 0.24), fallen(0.3)] },
    ],
    ways: 2,
    rim: [{ form: 'yewflame', share: 0.4, tall: [1.5, 2.6], thick: 0.16 }, hydrangea(0.34, 1.2, 0.3), { form: 'yewflame', share: 0.26, tall: [1.3, 2.2], thick: 0.16 }],
    deep: 2.2,
    hearts: [{ ...WEEPER, tall: [3.2, 4], many: [1] }],
  },
  groves: [
    { // the old elms of the hill's streets
      groves: 0, lone: 0, radius: [1, 1], apart: 6, avenue: { off: 3.2, every: 16 },
      kinds: [{ kind: 'tree', form: 'elm', weight: 0.8, tall: [8.5, 12], stout: 1.2 }, { kind: 'tree', form: 'willow', weight: 0.2, tall: [7, 9.5], stout: 1.2 }],
    },
    {
      groves: 190, lone: 460, radius: [12, 22], apart: 5.4, off: [84, 100],
      kinds: [
        { kind: 'tree', form: 'willow', weight: 0.42, tall: [7, 10.5], stout: 1.3 },
        { kind: 'tree', form: 'elm', weight: 0.36, tall: [8, 12], stout: 1.2 },
        { kind: 'tree', form: 'oak', weight: 0.22, tall: [6.5, 9.5], stout: 1.3 },
      ],
    },
    { // "barren, gnarled, and terrible old trees"
      groves: 300, lone: 900, radius: [9, 15], apart: 4.6, off: [-2, -1, 78, 92],
      kinds: [
        { kind: 'tree', form: 'dead', weight: 0.5, tall: [4.5, 7.5], stout: 1.6 },
        { kind: 'tree', form: 'blasted', weight: 0.3, tall: [4, 6.5], stout: 1.5 },
        { kind: 'tree', form: 'swamp', weight: 0.2, tall: [5, 7], stout: 1.5 },
      ],
    },
  ],
  climbs: {
    up: [
      { on: 'house', form: 'wisteria', share: 0.6, tall: [3.4, 7], rich: 0.7 },
      { on: 'house', form: 'oldbeard', share: 0.28, tall: [2.6, 5.5], rich: 0.5 },
      { on: 'ruin', form: 'oldbeard', share: 0.8, tall: [0.8, 2.8] },
      { on: 'wall', form: 'oldbeard', share: 0.6, tall: [0.5, 1.2] },
      { on: 'pillar', form: 'wisteria', share: 0.7, tall: [1, 3.6] },
      { on: 'tree', form: 'oldbeard', share: 0.2, tall: [1.2, 3.4] },
    ],
    down: [{ form: 'hair', share: 0.42, many: 7, long: [0.7, 2.1] }],
  },
  sheds: { form: 'weeper', colours: [[0.62, 0.58, 0.42], [0.5, 0.46, 0.4], [0.72, 0.7, 0.58]], rate: 2 },
};
